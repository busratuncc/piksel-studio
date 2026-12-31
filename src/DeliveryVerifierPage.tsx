import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, FileCheck2, FolderOpen, LoaderCircle, Upload } from 'lucide-react'
import { api } from './api'
import type { Project } from './types'
import { compareDeliveryAssets, deliveryComparisonReport, hashDeliveryFiles, manifestSignature, validateDeliveryManifest, type DeliveryAsset, type DeliveryManifest } from './deliveryManifest'
import { usePreferences } from './preferences'
import './deliveryVerifier.css'

export function DeliveryVerifierPage({ onSaved, notify }: {
  onSaved: () => Promise<void>; notify: (message: string, type?: 'success' | 'error') => void
}) {
  const { id = '' } = useParams()
  const en = usePreferences().language === 'en'
  const [project, setProject] = useState<Project>()
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [assets, setAssets] = useState<DeliveryAsset[]>()
  const [imported, setImported] = useState<DeliveryManifest>()
  const [useImported, setUseImported] = useState(false)
  const [historyIndex, setHistoryIndex] = useState<number | null>(null)
  const [label, setLabel] = useState('')
  const generation = useRef(0)
  const reference = useImported ? imported : historyIndex !== null ? project?.deliveryHistory?.[historyIndex] : project?.deliveryManifest
  const comparingSaved = !assets && (useImported || historyIndex !== null) && !!project?.deliveryManifest
  const target = assets ?? (comparingSaved ? project?.deliveryManifest?.assets : undefined)
  const targetLabel = assets ? (en ? 'Local scan' : 'Yerel tarama') : project?.deliveryManifest?.label ?? ''
  const comparison = useMemo(() => reference && target ? compareDeliveryAssets(reference.assets, target) : [], [reference, target])
  useEffect(() => {
    let live = true
    generation.current++
    setLoading(true); setFailed(false); setProject(undefined); setAssets(undefined); setImported(undefined)
    setUseImported(false); setHistoryIndex(null); setLabel(''); setError(''); setBusy(false); setSaving(false)
    api.getProject(id).then(found => { if (live) { if (found) setProject(found); else setFailed(true) } })
      .catch(() => { if (live) setFailed(true) }).finally(() => { if (live) setLoading(false) })
    return () => { live = false; generation.current++ }
  }, [id])
  const scan = async (files: FileList | null) => {
    if (!files?.length) return
    const token = ++generation.current
    setBusy(true); setError(''); setAssets(undefined)
    try {
      const result = await hashDeliveryFiles(Array.from(files))
      if (token === generation.current) setAssets(result)
    } catch (reason) {
      if (token === generation.current) setError(reason instanceof Error ? reason.message : 'Dosyalar okunamadı.')
    } finally { if (token === generation.current) setBusy(false) }
  }
  const importReference = async (file?: File) => {
    if (!file) return
    setError('')
    try {
      if (file.size > 1024 * 1024) throw new Error('Manifest dosyası en fazla 1 MB olabilir.')
      const parsed: unknown = JSON.parse(await file.text())
      if (!validateDeliveryManifest(parsed)) throw new Error(en ? 'Invalid delivery manifest.' : 'Teslim manifesti geçersiz.')
      setImported(parsed); setUseImported(true); setHistoryIndex(null)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Manifest okunamadı.') }
  }
  const persist = async (manifest: DeliveryManifest) => {
    if (!project) return
    setSaving(true); setError('')
    try {
      const next = await api.saveDeliveryManifest(id, manifest, manifestSignature(project.deliveryManifest))
      setProject(next); setUseImported(false); setHistoryIndex(null)
      notify(en ? 'Delivery baseline saved.' : 'Teslim referansı kaydedildi.')
      void onSaved().catch(() => notify(en ? 'Project list could not refresh.' : 'Proje listesi yenilenemedi.', 'error'))
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Kaydedilemedi.') }
    finally { setSaving(false) }
  }
  const save = () => {
    if (!assets?.length || !project || !label.trim()) return
    if (project.deliveryManifest && !window.confirm(en ? 'Save a new reference version? The current version will move to history.' : 'Yeni referans sürümü kaydedilsin mi? Güncel sürüm geçmişe taşınacak.')) return
    void persist({ format: 'piksel-delivery', version: 1, label: label.trim(), createdAt: new Date().toISOString(), assets })
  }
  const restore = () => {
    if (historyIndex === null || !reference) return
    if (!window.confirm(en ? 'Restore this version as the current reference?' : 'Bu sürüm güncel referans olarak geri yüklensin mi?')) return
    void persist({ ...reference, createdAt: new Date().toISOString() })
  }
  const downloadReport = () => {
    if (!reference || !target) return
    const report = deliveryComparisonReport(reference, target, targetLabel, en)
    const url = URL.createObjectURL(new Blob([report], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'piksel-delivery-report.txt'; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const download = () => {
    if (!reference) return
    const url = URL.createObjectURL(new Blob([JSON.stringify(reference, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a'); link.href = url; link.download = 'piksel-delivery.json'; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={22}/></div>
  if (failed || !project) return <div className="page-content" role="alert">{en ? 'Project could not be loaded.' : 'Proje yüklenemedi.'}</div>
  const statuses = { same: en ? 'Unchanged' : 'Aynı', changed: en ? 'Changed' : 'Değişmiş', missing: en ? 'Missing' : 'Eksik', extra: en ? 'Extra' : 'Yeni' }
  return <main className="page-content delivery-verifier">
    <Link className="back-link" to={'/projects/' + encodeURIComponent(id)}><ArrowLeft size={16}/> {en ? 'Back to project' : 'Projeye dön'} · {project.name}</Link>
    <header className="verifier-hero"><span><FileCheck2 size={24}/></span><div><div className="eyebrow">PIKSEL STUDIO</div>
      <h1>{en ? 'Delivery verifier' : 'Teslim doğrulayıcı'}</h1><p>{en ? 'Compare delivery files using SHA-256 fingerprints.' : 'Teslim dosyalarını SHA-256 parmak izleriyle karşılaştır.'}</p></div></header>
    <section className="panel verifier-panel"><h2>{en ? '1. Select delivery files' : '1. Teslim dosyalarını seç'}</h2>
      <p>{en ? 'Files are hashed on this device. Saving shares file paths, sizes and hashes with the project. File contents are never uploaded.' : 'Dosyalar bu cihazda hesaplanır. Kaydederken yollar, boyutlar ve özetler projeyle paylaşılır. Dosya içerikleri yüklenmez.'}</p>
      <div className="verifier-actions">
        <label className="button button-quiet"><Upload size={15}/> {en ? 'Select files' : 'Dosya seç'}<input type="file" multiple disabled={busy || saving} onChange={event => { void scan(event.target.files); event.target.value = '' }}/></label>
        <label className="button button-quiet"><FolderOpen size={15}/> {en ? 'Select folder' : 'Klasör seç'}<input type="file" multiple ref={node => { if (node) node.setAttribute('webkitdirectory', '') }} disabled={busy || saving} onChange={event => { void scan(event.target.files); event.target.value = '' }}/></label>
      </div>
      <small>{en ? 'Up to 200 files, 100 MB each. Folder paths include the selected root folder.' : 'En fazla 200 dosya, dosya başına 100 MB. Klasör yolları seçilen kök klasörü içerir.'}</small>
      {busy && <p role="status"><LoaderCircle className="spin" size={16}/> {en ? 'Computing fingerprints…' : 'Parmak izleri hesaplanıyor…'}</p>}
      {assets && <p role="status">{assets.length} {en ? 'files scanned' : 'dosya tarandı'} · {(assets.reduce((sum, item) => sum + item.bytes, 0) / 1024 / 1024).toFixed(2)} MB</p>}
      {assets && <button className="button button-quiet" disabled={saving} onClick={() => setAssets(undefined)}>{en ? 'Clear local scan' : 'Yerel taramayı temizle'}</button>}
    </section>
    <section className="panel verifier-panel"><h2>{en ? '2. Reference manifest' : '2. Referans manifesti'}</h2>
      <p>{reference ? reference.label + ' · ' + new Date(reference.createdAt).toLocaleString(en ? 'en' : 'tr') : (en ? 'No reference saved yet.' : 'Henüz referans kaydedilmedi.')}</p>
      <div className="verifier-actions">
        <label className="button button-quiet"><Upload size={15}/> {en ? 'Import JSON' : 'JSON içe aktar'}<input type="file" accept=".json,application/json" disabled={saving} onChange={event => { void importReference(event.target.files?.[0]); event.target.value = '' }}/></label>
        <button className="button button-quiet" disabled={!reference} onClick={download}><Download size={15}/> JSON</button>
        <label className="verifier-version">{en ? 'Reference version' : 'Referans sürümü'}
          <select value={useImported ? 'imported' : historyIndex !== null ? String(historyIndex) : 'current'} disabled={saving}
            onChange={event => {
              const value = event.target.value
              setUseImported(value === 'imported'); setHistoryIndex(value !== 'current' && value !== 'imported' ? Number(value) : null)
            }}>
            <option value="current">{en ? 'Current project version' : 'Güncel proje sürümü'}</option>
            {project.deliveryHistory?.map((entry, index) => <option key={index} value={index}>{entry.label} · {new Date(entry.createdAt).toLocaleDateString(en ? 'en' : 'tr')}</option>)}
            {imported && <option value="imported">{en ? 'Imported reference' : 'İçe aktarılan referans'}</option>}
          </select></label>
        {historyIndex !== null && <button className="button button-quiet" disabled={saving} onClick={restore}>{en ? 'Restore version' : 'Sürümü geri yükle'}</button>}
      </div>
      <small>{en ? 'The five most recent previous versions are retained. Select an older version to compare it with the current version or a local scan.' : 'Son beş eski sürüm saklanır. Eski sürümü güncel sürümle veya yerel taramayla karşılaştırabilirsin.'}</small>
      <div className="verifier-save"><label>{en ? 'New baseline label' : 'Yeni referans adı'}<input maxLength={100} value={label} placeholder={en ? 'e.g. Final delivery v1' : 'Örn. Son teslim v1'} onChange={event => setLabel(event.target.value)}/></label>
        <button className="button button-primary" disabled={!assets?.length || !label.trim() || busy || saving} onClick={save}>{en ? 'Save scan as reference' : 'Taramayı referans olarak kaydet'}</button></div>
    </section>
    {error && <p className="storyboard-error" role="alert">{error}</p>}
    {(assets || comparingSaved) && <section className="panel verifier-panel"><div className="verifier-result-head"><h2>{en ? '3. Verification results' : '3. Doğrulama sonuçları'}</h2>
      {reference && target && <button className="button button-quiet" onClick={downloadReport}><Download size={15}/> {en ? 'Report' : 'Rapor'}</button>}</div>
      {reference && target ? <>
        <p>{reference.label} → {targetLabel}</p>
        <div className="verifier-summary">{(Object.keys(statuses) as Array<keyof typeof statuses>).map(status => <span key={status}>{statuses[status]} <b>{comparison.filter(row => row.status === status).length}</b></span>)}</div>
        <div className="verifier-rows">{comparison.map(row => <div key={row.path}><span>{row.path}</span><b data-status={row.status}>{statuses[row.status]}</b></div>)}</div>
      </> : <><p>{en ? 'Save or import a reference to compare.' : 'Karşılaştırmak için referans kaydet veya içe aktar.'}</p>
        <div className="verifier-rows">{assets?.map(asset => <div key={asset.path}><span>{asset.path}</span><small>{asset.bytes} B</small></div>)}</div></>}
    </section>}
  </main>
}
