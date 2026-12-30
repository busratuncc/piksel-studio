import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, Cloud, CloudDownload, CloudUpload, History, LoaderCircle, LogOut, RefreshCw, ShieldCheck } from 'lucide-react'
import { api } from './api'
import { CloudError, getCloudHistory, getCloudWorkspace, logoutCloud, putCloudWorkspace, readCloudSession, requestCloudCode, restoreCloudRevision, storeCloudSession, verifyCloudCode, type CloudHistoryItem, type CloudSession, type CloudWorkspace } from './cloudSync'
import { usePreferences } from './preferences'
import { saveWorkspaceSnapshot } from './workspaceHistory'
import './backupHistory.css'

export function CloudSyncPanel({ onRestored }: { onRestored?: () => Promise<unknown> | unknown }) {
  const { language } = usePreferences(); const tr = language === 'tr'
  const [session, setSession] = useState<CloudSession | null>(() => readCloudSession())
  const [email, setEmail] = useState(''); const [code, setCode] = useState(''); const [challenge, setChallenge] = useState('')
  const [remote, setRemote] = useState<CloudWorkspace | null>(null)
  const [history, setHistory] = useState<CloudHistoryItem[]>([])
  const [selectedRevision, setSelectedRevision] = useState<number | null>(null)
  const [confirm, setConfirm] = useState<'upload' | 'download' | null>(null)
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('')
  const fail = (cause: unknown) => {
    if (cause instanceof CloudError && cause.status === 401) { storeCloudSession(null); setSession(null); setRemote(null); setHistory([]); setSelectedRevision(null) }
    setError(cause instanceof CloudError ? cause.message : (tr ? 'Bulut servisine ulaşılamadı. Sunucu yapılandırmasını ve bağlantıyı kontrol et.' : 'Could not reach the cloud service. Check the server configuration and connection.'))
  }
  useEffect(() => {
    if (!session) return
    let active = true
    void Promise.all([getCloudWorkspace(session.token), getCloudHistory(session.token)]).then(([value, versions]) => { if (active) { setRemote(value); setHistory(versions) } }).catch(cause => { if (active) { if (cause instanceof CloudError && cause.status === 401) { storeCloudSession(null); setSession(null) } setError(tr ? 'Bulut oturumu veya bağlantısı doğrulanamadı.' : 'Could not verify the cloud session or connection.') } })
    return () => { active = false }
  }, [session, tr])
  const sendCode = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(''); setMessage(''); try { const result = await requestCloudCode(email.trim()); if (!result.challengeId) throw new Error('invalid'); setChallenge(result.challengeId); setCode(''); setMessage(tr ? 'Doğrulama kodu e-posta adresine gönderildi.' : 'Verification code sent to your email.') } catch (cause) { fail(cause) } finally { setBusy(false) } }
  const verify = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(''); try { const next = await verifyCloudCode(challenge, code); if (!next.token || !next.email) throw new Error('invalid'); storeCloudSession(next); setSession(next); setChallenge(''); setCode(''); setMessage(tr ? 'Bulut oturumu açıldı.' : 'Cloud session started.') } catch (cause) { fail(cause) } finally { setBusy(false) } }
  const refresh = async () => { if (!session) return; setBusy(true); setError(''); setMessage(''); setConfirm(null); setSelectedRevision(null); try { const [workspace, versions] = await Promise.all([getCloudWorkspace(session.token), getCloudHistory(session.token)]); setRemote(workspace); setHistory(versions) } catch (cause) { setRemote(null); fail(cause) } finally { setBusy(false) } }
  const sync = async () => {
    if (!session || !remote || !confirm) return
    setBusy(true); setError(''); setMessage('')
    try {
      if (confirm === 'upload') {
        const backup = await api.getWorkspaceBackup(); const result = await putCloudWorkspace(session.token, remote.revision, backup)
        setRemote({ revision: result.revision, updatedAt: result.updatedAt, backup }); setMessage(tr ? 'Yerel çalışma alanı buluta gönderildi.' : 'Local workspace uploaded to the cloud.')
        try { setHistory(await getCloudHistory(session.token)) } catch { setHistory([]) }
      } else {
        const latest = await getCloudWorkspace(session.token)
        if (latest.revision !== remote.revision || !latest.backup) { setRemote(latest); setConfirm(null); setError(tr ? 'Bulut sürümü değişti. Yeni sürümü inceleyip tekrar onayla.' : 'The cloud revision changed. Review it and confirm again.'); return }
        let safety = true
        try { await saveWorkspaceSnapshot(await api.getWorkspaceBackup(), 'before-restore') } catch { safety = false }
        await api.restoreWorkspaceBackup(latest.backup); await onRestored?.()
        setMessage((tr ? 'Bulut çalışma alanı cihaza geri yüklendi.' : 'Cloud workspace restored to this device.') + (safety ? '' : tr ? ' Yerel güvenlik kopyası alınamadı.' : ' A local safety copy could not be made.'))
      }
      setConfirm(null)
    } catch (cause) { setConfirm(null); if (cause instanceof CloudError && cause.status === 409) { setRemote(null); setError(tr ? 'Bulutta daha yeni bir sürüm var. Durumu yenileyip tekrar karar ver.' : 'A newer cloud revision exists. Refresh the status and decide again.') } else fail(cause) } finally { setBusy(false) }
  }
  const restoreVersion = async () => {
    if (!session || !remote || selectedRevision === null) return
    setBusy(true); setError(''); setMessage('')
    try {
      const result = await restoreCloudRevision(session.token, remote.revision, selectedRevision)
      setRemote(null); setSelectedRevision(null)
      setMessage(tr ? `Geçmiş sürüm bulutta ${result.revision} numarasıyla geri getirildi. Cihazdaki veriler değişmedi.` : `The past version was restored as cloud revision ${result.revision}. Device data is unchanged.`)
      const [workspace, versions] = await Promise.all([getCloudWorkspace(session.token), getCloudHistory(session.token)])
      setRemote(workspace); setHistory(versions)
    } catch (cause) {
      setSelectedRevision(null); setRemote(null)
      if (cause instanceof CloudError && cause.status === 409) setError(tr ? 'Bulut sürümü değişti. Durumu yenileyip tekrar seç.' : 'The cloud revision changed. Refresh and select again.')
      else fail(cause)
    } finally { setBusy(false) }
  }
  const signOut = async () => { if (!session) return; setBusy(true); let revoked = true; try { await logoutCloud(session.token) } catch { revoked = false } storeCloudSession(null); setSession(null); setRemote(null); setHistory([]); setSelectedRevision(null); setConfirm(null); setChallenge(''); setError(''); setMessage(revoked ? (tr ? 'Bulut oturumu kapatıldı.' : 'Cloud session ended.') : (tr ? 'Yerel oturum kapatıldı. Sunucu oturumu süre bitimine kadar geçerli kalabilir.' : 'Local session cleared. The server session may remain valid until expiry.')); setBusy(false) }

  return <section className="panel backup-history-panel cloud-sync-panel" aria-labelledby="cloud-sync-title">
    <div className="backup-history-heading"><span className="backup-history-icon"><Cloud size={18}/></span><div><div className="eyebrow">{tr ? 'CİHAZLAR ARASI' : 'ACROSS DEVICES'}</div><h2 id="cloud-sync-title">{tr ? 'Bulut eşitleme' : 'Cloud sync'}</h2></div></div>
    <p className="backup-history-description">{tr ? 'E-posta koduyla giriş yap; ilk doğrulamada bulut hesabın oluşturulur. Çalışma alanı yalnızca sen onayladığında gönderilir veya geri yüklenir.' : 'Sign in with an email code. Your cloud account is created on first verification. Your workspace is uploaded or restored only after you confirm.'}</p>
    {error && <div className="backup-history-alert" role="alert"><AlertCircle size={15}/>{error}</div>}
    {message && <div className="backup-history-status" role="status"><ShieldCheck size={15}/>{message}</div>}
    {!session ? challenge ? <form className="cloud-sync-form" onSubmit={verify}><label htmlFor="cloud-code">{tr ? 'E-posta doğrulama kodu' : 'Email verification code'}</label><input id="cloud-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={event=>setCode(event.target.value.replace(/\D/g,'').slice(0,6))} required/><button className="button button-primary" disabled={busy || code.length !== 6}>{busy ? <LoaderCircle className="spin" size={14}/> : tr ? 'Doğrula' : 'Verify'}</button><button type="button" className="button button-quiet" disabled={busy} onClick={()=>{setChallenge('');setCode('');setMessage('');setError('')}}>{tr ? 'E-postayı değiştir' : 'Change email'}</button></form> : <form className="cloud-sync-form" onSubmit={sendCode}><label htmlFor="cloud-email">{tr ? 'Bulut hesabı e-postası' : 'Cloud account email'}</label><input id="cloud-email" type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} required/><button className="button button-primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={14}/> : tr ? 'Kod gönder' : 'Send code'}</button></form> : <>
      <div className="cloud-sync-account"><span>{session.email}</span><button type="button" className="button button-quiet" disabled={busy} onClick={()=>void signOut()}><LogOut size={14}/> {tr ? 'Buluttan çık' : 'Sign out of cloud'}</button></div>
      <div className="cloud-sync-account"><span>{remote ? remote.revision ? `${tr ? 'Bulut sürümü' : 'Cloud revision'} ${remote.revision} · ${remote.updatedAt ? new Date(remote.updatedAt).toLocaleString(tr ? 'tr-TR' : 'en-US') : ''}` : (tr ? 'Bulutta henüz yedek yok.' : 'No cloud backup yet.') : (tr ? 'Bulut durumu bekleniyor.' : 'Cloud status unavailable.')}</span><button type="button" className="button button-quiet" disabled={busy} onClick={()=>void refresh()}><RefreshCw size={14}/> {tr ? 'Yenile' : 'Refresh'}</button></div>
      <div className="cloud-sync-actions"><button type="button" className="button button-secondary" disabled={busy || !remote} onClick={()=>{setConfirm('upload');setSelectedRevision(null);setError('');setMessage('')}}><CloudUpload size={15}/> {tr ? 'Buluta gönder' : 'Upload to cloud'}</button><button type="button" className="button button-secondary" disabled={busy || !remote?.backup} onClick={()=>{setConfirm('download');setSelectedRevision(null);setError('');setMessage('')}}><CloudDownload size={15}/> {tr ? 'Cihaza indir' : 'Restore to device'}</button></div>
      {confirm && <div className="backup-history-confirm"><div><b>{confirm === 'upload' ? (tr ? 'Yerel veriler buluta gönderilsin mi?' : 'Upload local data?') : (tr ? 'Bulut verileri cihaza yüklensin mi?' : 'Restore cloud data?')}</b><small>{confirm === 'upload' ? (tr ? 'Buluttaki mevcut sürüm bu cihazdaki çalışma alanıyla değiştirilir.' : 'The current cloud revision will be replaced by this device’s workspace.') : (tr ? 'Bu cihazdaki çalışma alanı bulut sürümüyle değiştirilir.' : 'This device’s workspace will be replaced by the cloud revision.')}</small></div><button type="button" className="button button-quiet" disabled={busy} onClick={()=>setConfirm(null)}>{tr ? 'Vazgeç' : 'Cancel'}</button><button type="button" className="button button-primary" disabled={busy} onClick={()=>void sync()}>{busy ? <LoaderCircle className="spin" size={14}/> : tr ? 'Onayla' : 'Confirm'}</button></div>}
      <div className="cloud-history" aria-label={tr ? 'Bulut sürüm geçmişi' : 'Cloud revision history'}>
        <h3><History size={16}/> {tr ? 'Bulut sürüm geçmişi' : 'Cloud revision history'}</h3>
        {history.length === 0 ? <p>{tr ? 'Önceki sürümler yeni yüklemelerden sonra burada görünür.' : 'Previous revisions appear here after subsequent uploads.'}</p> : history.map(item => <div className="cloud-sync-account" key={item.revision}><span>{tr ? 'Sürüm' : 'Revision'} {item.revision} · {item.projectCount} {tr ? 'proje' : 'projects'}{item.updatedAt ? ` · ${new Date(item.updatedAt).toLocaleString(tr ? 'tr-TR' : 'en-US')}` : ''}</span><button type="button" className="button button-quiet" disabled={busy || !remote} onClick={()=>{setSelectedRevision(item.revision);setConfirm(null);setError('');setMessage('')}}>{tr ? 'Geri getir' : 'Restore'}</button></div>)}
        {selectedRevision !== null && <div className="backup-history-confirm"><div><b>{tr ? `${selectedRevision} numaralı sürüm geri getirilsin mi?` : `Restore revision ${selectedRevision}?`}</b><small>{tr ? 'Bulutta yeni bir sürüm oluşturulur. Cihazdaki veriler değişmez.' : 'A new cloud revision is created. Device data stays unchanged.'}</small></div><button type="button" className="button button-quiet" disabled={busy} onClick={()=>setSelectedRevision(null)}>{tr ? 'Vazgeç' : 'Cancel'}</button><button type="button" className="button button-primary" disabled={busy} onClick={()=>void restoreVersion()}>{busy ? <LoaderCircle className="spin" size={14}/> : tr ? 'Onayla' : 'Confirm'}</button></div>}
      </div>
    </>}
  </section>
}
