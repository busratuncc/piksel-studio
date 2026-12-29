import { useEffect, useState } from 'react'
import { AlertCircle, ChevronDown, Download, History, LoaderCircle, Plus, RotateCcw, ShieldCheck, Trash2, X } from 'lucide-react'
import { api } from './api'
import { usePreferences } from './preferences'
import { deleteWorkspaceSnapshot, getWorkspaceSnapshot, listWorkspaceSnapshots, saveWorkspaceSnapshot, type SnapshotInfo, type SnapshotReason } from './workspaceHistory'
import './backupHistory.css'

type PendingAction = { kind: 'restore' | 'delete'; item: SnapshotInfo }

export function BackupHistoryPanel({ onRestored }: { onRestored?: () => Promise<unknown> | unknown }) {
  const { language } = usePreferences()
  const tr = language === 'tr'
  const [items, setItems] = useState<SnapshotInfo[]>([])
  const [action, setAction] = useState<PendingAction | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [safetyFailed, setSafetyFailed] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const reload = async () => { const next = await listWorkspaceSnapshots(); setItems(next); setLoaded(true) }
  useEffect(() => {
    let active = true
    const load = () => { void listWorkspaceSnapshots().then(next => { if (active) { setItems(next); setLoaded(true) } }).catch(() => { if (active) { setLoaded(true); setError(tr ? 'Yerel yedek geçmişi açılamadı.' : 'Local backup history is unavailable.') } }) }
    load(); window.addEventListener('piksel-workspace-history-changed', load); window.addEventListener('focus', load)
    return () => { active = false; window.removeEventListener('piksel-workspace-history-changed', load); window.removeEventListener('focus', load) }
  }, [tr])

  const create = async () => { setBusy(true); setError(''); setMessage(''); try { await saveWorkspaceSnapshot(await api.getWorkspaceBackup(), 'manual'); await reload(); setMessage(tr ? 'Yerel yedek oluşturuldu.' : 'Local backup created.') } catch { setError(tr ? 'Yedek oluşturulamadı. Tarayıcı depolamasını kontrol et veya JSON yedeği indir.' : 'Could not create a backup. Check browser storage or download a JSON backup.') } finally { setBusy(false) } }
  const choose = (kind: PendingAction['kind'], item: SnapshotInfo) => { setAction({ kind, item }); setSafetyFailed(false); setError(''); setMessage('') }
  const restore = async (skipSafety = false) => {
    if (!action || action.kind !== 'restore') return
    setBusy(true); setError('')
    try {
      const snapshot = await getWorkspaceSnapshot(action.item.id)
      if (!snapshot) throw new Error('missing')
      if (!skipSafety) {
        try { await saveWorkspaceSnapshot(await api.getWorkspaceBackup(), 'before-restore') }
        catch { setSafetyFailed(true); setError(tr ? 'Güvenlik kopyası oluşturulamadı. İstersen kopya olmadan devam edebilirsin.' : 'Could not create a safety copy. You can choose to continue without one.'); return }
      }
      await api.restoreWorkspaceBackup(snapshot.backup); await onRestored?.(); await reload()
      setAction(null); setSafetyFailed(false); setMessage(tr ? 'Yedek geri yüklendi.' : 'Backup restored.')
    } catch { setError(tr ? 'Yedek geri yüklenemedi.' : 'Could not restore the backup.') } finally { setBusy(false) }
  }
  const remove = async () => { if (!action || action.kind !== 'delete') return; setBusy(true); setError(''); try { await deleteWorkspaceSnapshot(action.item.id); await reload(); setAction(null); setMessage(tr ? 'Yerel yedek silindi.' : 'Local backup deleted.') } catch { setError(tr ? 'Yedek silinemedi.' : 'Could not delete the backup.') } finally { setBusy(false) } }
  const download = async (item: SnapshotInfo) => { setError(''); try { const snapshot = await getWorkspaceSnapshot(item.id); if (!snapshot) throw new Error('missing'); const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot.backup, null, 2)], { type: 'application/json;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = `piksel-studio-${item.day}-${item.reason}.json`; document.body.append(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); setMessage(tr ? 'Yedek dosyası indirildi.' : 'Backup file downloaded.') } catch { setError(tr ? 'Yedek indirilemedi.' : 'Could not download the backup.') } }
  const reasonLabel = (reason: SnapshotReason) => reason === 'daily' ? (tr ? 'Günlük' : 'Daily') : reason === 'manual' ? (tr ? 'Elle oluşturuldu' : 'Manual') : (tr ? 'Geri yükleme öncesi' : 'Before restore')
  const dateLabel = (date: string) => new Intl.DateTimeFormat(tr ? 'tr-TR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date))

  return <section className="panel backup-history-panel" aria-labelledby="backup-history-title">
    <div className="backup-history-heading"><span className="backup-history-icon"><History size={18}/></span><div><div className="eyebrow">{tr ? 'VERİ KORUMA' : 'DATA PROTECTION'}</div><h2 id="backup-history-title">{tr ? 'Yedek geçmişi' : 'Backup history'}</h2></div><button type="button" className="button button-secondary" onClick={()=>void create()} disabled={busy}>{busy ? <LoaderCircle className="spin" size={14}/> : <Plus size={14}/>} {tr ? 'Yedek oluştur' : 'Create backup'}</button></div>
    <p className="backup-history-description">{tr ? 'Uygulama açıldığında günde bir yerel kopya alınır. Son 7 günlük, 5 elle oluşturulan ve 3 geri yükleme öncesi kopya saklanır. Kopyalar bu cihazda kalır.' : 'A local copy is made once per day when the app opens. The latest 7 daily, 5 manual and 3 pre-restore copies are kept on this device.'}</p>
    {error && <div className="backup-history-alert" role="alert"><AlertCircle size={15}/>{error}<button type="button" onClick={()=>setError('')} aria-label={tr ? 'Uyarıyı kapat' : 'Dismiss'}><X size={14}/></button></div>}
    {message && <div className="backup-history-status" role="status"><ShieldCheck size={15}/>{message}<button type="button" onClick={()=>setMessage('')} aria-label={tr ? 'Bildirimi kapat' : 'Dismiss'}><X size={14}/></button></div>}
    {action && <div className="backup-history-confirm"><div><b>{action.kind === 'restore' ? (tr ? 'Bu yedek geri yüklensin mi?' : 'Restore this backup?') : (tr ? 'Bu yerel yedek silinsin mi?' : 'Delete this local backup?')}</b><small>{dateLabel(action.item.createdAt)} · {reasonLabel(action.item.reason)}. {action.kind === 'restore' ? (tr ? 'Mevcut stüdyo verileri değişir. Önce bir güvenlik kopyası alınır.' : 'Current studio data will be replaced. A safety copy is made first.') : (tr ? 'Silinen kopya geri getirilemez.' : 'The deleted copy cannot be recovered.')}</small></div><button type="button" className="button button-quiet" disabled={busy} onClick={()=>{setAction(null);setSafetyFailed(false);setError('')}}>{tr ? 'Vazgeç' : 'Cancel'}</button><button type="button" className={`button ${action.kind === 'delete' ? 'button-danger' : 'button-primary'}`} disabled={busy} onClick={()=>void (action.kind === 'delete' ? remove() : restore(safetyFailed))}>{safetyFailed && action.kind === 'restore' ? (tr ? 'Kopyasız devam et' : 'Continue without copy') : action.kind === 'restore' ? (tr ? 'Geri yükle' : 'Restore') : (tr ? 'Sil' : 'Delete')}</button></div>}
    {!loaded ? <div className="backup-history-empty"><LoaderCircle className="spin" size={15}/> {tr ? 'Geçmiş yükleniyor' : 'Loading history'}</div> : !items.length ? <div className="backup-history-empty">{tr ? 'Henüz yerel yedek yok.' : 'No local backups yet.'}</div> : <div className="backup-history-list">{(expanded ? items : items.slice(0, 5)).map(item => <div className="backup-history-row" key={item.id}><span className="backup-history-dot"/><div><b>{dateLabel(item.createdAt)}</b><small>{reasonLabel(item.reason)} · {item.projectCount} {tr ? 'proje' : 'projects'} · {item.recordCount} {tr ? 'kayıt' : 'records'}</small></div><div className="backup-history-actions"><button type="button" title={tr ? 'İndir' : 'Download'} aria-label={tr ? 'Yedeği indir' : 'Download backup'} disabled={busy} onClick={()=>void download(item)}><Download size={15}/></button><button type="button" title={tr ? 'Geri yükle' : 'Restore'} aria-label={tr ? 'Yedeği geri yükle' : 'Restore backup'} disabled={busy} onClick={()=>choose('restore',item)}><RotateCcw size={15}/></button><button type="button" title={tr ? 'Sil' : 'Delete'} aria-label={tr ? 'Yedeği sil' : 'Delete backup'} disabled={busy} onClick={()=>choose('delete',item)}><Trash2 size={15}/></button></div></div>)}</div>}
    {items.length > 5 && <button type="button" className="backup-history-expand" onClick={()=>setExpanded(value=>!value)}>{expanded ? (tr ? 'Daha az göster' : 'Show less') : (tr ? `Tümünü göster (${items.length})` : `Show all (${items.length})`)} <ChevronDown size={14}/></button>}
  </section>
}
