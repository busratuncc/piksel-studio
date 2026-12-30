import { useEffect, useState, type FormEvent } from 'react'
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarClock, History, LoaderCircle, RotateCcw } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { api } from './api'
import { buildDeliveryScenario, latestActiveScenario, scenarioSignature, type DeliveryScenario } from './deliveryScenario'
import { usePreferences } from './preferences'
import type { Project } from './types'
import './deliveryScenario.css'

export function DeliveryScenarioPage({ onApplied, notify }: { onApplied: () => Promise<unknown>; notify: (message: string, type?: 'success' | 'error') => void }) {
  const { id = '' } = useParams(); const { language } = usePreferences(); const tr = language === 'tr'
  const [project, setProject] = useState<Project>(); const [loading, setLoading] = useState(true)
  const [root, setRoot] = useState(''); const [delay, setDelay] = useState(3)
  const [scenario, setScenario] = useState<DeliveryScenario | null>(null); const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  const [undoConfirm, setUndoConfirm] = useState('')
  useEffect(() => {
    let live = true; setLoading(true); setScenario(null); setConfirm(false); setUndoConfirm(''); setRoot(''); setError('')
    api.getProject(id).then(value => { if (live) setProject(value) }).catch(() => { if (live) { setProject(undefined); setError(tr ? 'Proje yüklenemedi.' : 'Could not load project.') } }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, tr])
  const preview = (event: FormEvent) => {
    event.preventDefault(); setError(''); setConfirm(false); setScenario(null)
    if (!project) return
    try { setScenario(buildDeliveryScenario(project, root, delay)) }
    catch (reason) { setError(tr && reason instanceof Error ? reason.message : 'Could not calculate the scenario. Check the task dates.') }
  }
  const apply = async () => {
    if (!scenario || !project || !confirm) return
    setBusy(true); setError('')
    try {
      const updated = await api.applyDeliveryScenario(id, root, delay, scenario.signature)
      setProject(updated); setScenario(null); setConfirm(false); setUndoConfirm('')
      notify(tr ? 'Teslim senaryosu uygulandı.' : 'Delivery scenario applied.')
      try { await onApplied() } catch { notify(tr ? 'Senaryo uygulandı. Genel görünümü yenilemek gerekebilir.' : 'Scenario applied. The overview may need a refresh.', 'error') }
    } catch (reason) {
      setScenario(null); setConfirm(false)
      setError(tr && reason instanceof Error ? reason.message : 'Could not apply the scenario. Refresh and try again.')
      try { setProject(await api.getProject(id)) } catch { /* Keep the error visible. */ }
    } finally { setBusy(false) }
  }
  const undo = async () => {
    if (!undoConfirm) return
    setBusy(true); setError('')
    try {
      const updated = await api.undoDeliveryScenario(id, undoConfirm)
      setProject(updated); setUndoConfirm(''); setScenario(null); setConfirm(false)
      notify(tr ? 'Teslim senaryosu geri alındı.' : 'Delivery scenario reverted.')
      try { await onApplied() } catch { notify(tr ? 'Geri alındı. Genel görünümü yenilemek gerekebilir.' : 'Reverted. The overview may need a refresh.', 'error') }
    } catch (reason) {
      setUndoConfirm(''); setError(tr && reason instanceof Error ? reason.message : 'Could not revert. Refresh the project and try again.')
      try { setProject(await api.getProject(id)) } catch { /* Keep the error visible. */ }
    } finally { setBusy(false) }
  }
  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={22}/></div>
  if (!project) return <div className="page-content"><Link className="back-link" to="/projects"><ArrowLeft size={16}/>{tr ? 'Projelere dön' : 'Back to projects'}</Link><p role="alert">{error || (tr ? 'Proje bulunamadı.' : 'Project not found.')}</p></div>
  const openTasks = project.tasks.filter(task => task.status !== 'Tamamlandı')
  const active = latestActiveScenario(project.scenarioHistory)
  const canUndo = Boolean(active && active.signatureAfter === scenarioSignature(project))
  return <div className="page-content scenario-page"><Link className="back-link" to={`/projects/${id}`}><ArrowLeft size={16}/>{tr ? 'Projeye dön' : 'Back to project'} · {project.name}</Link>
    <header className="scenario-hero"><span><CalendarClock size={22}/></span><div><div className="eyebrow">{tr ? 'PLANLAMA LABORATUVARI' : 'PLANNING LAB'}</div><h1>{tr ? 'Teslim senaryosu' : 'Delivery scenario'}</h1><p>{tr ? 'Bir görev gecikirse bağlı işlerin tarihleri nasıl değişir, önceden gör.' : 'Explore how a task delay shifts dependent work before changing the schedule.'}</p></div></header>
    <form className="panel scenario-form" onSubmit={preview}><label>{tr ? 'Gecikecek görev' : 'Task to delay'}<select required value={root} onChange={event => { setRoot(event.target.value); setScenario(null); setConfirm(false) }}><option value="">{tr ? 'Açık görev seç' : 'Choose an open task'}</option>{openTasks.map(task => <option key={task.id} value={task.id}>{task.title} · {task.due}</option>)}</select></label>
      <label>{tr ? 'Gecikme (takvim günü)' : 'Delay (calendar days)'}<input type="number" required min={1} max={30} step={1} value={delay} onChange={event => { setDelay(Number(event.target.value)); setScenario(null); setConfirm(false) }}/></label>
      <button className="button button-primary" disabled={!root || busy}>{tr ? 'Senaryoyu hesapla' : 'Calculate scenario'} <ArrowRight size={15}/></button>
      <small>{tr ? 'Açık bağlı görevler aynı gün sayısı kadar kaydırılır. Tamamlanan görevler sabit kalır.' : 'Open dependent tasks shift by the same number of days. Completed tasks stay fixed.'}</small>
    </form>
    {error && <p role="alert" className="scenario-error">{error}</p>}
    {scenario && <section className="panel scenario-results"><div className="scenario-result-head"><div><div className="eyebrow">{tr ? 'ETKİ ÖNİZLEMESİ' : 'IMPACT PREVIEW'}</div><h2>{scenario.changes.length} {tr ? 'etkilenen görev' : 'affected tasks'}</h2></div><span className={scenario.exceedsDeadline ? 'scenario-warning' : 'scenario-ok'}>{scenario.exceedsDeadline && <AlertTriangle size={14}/>} {scenario.exceedsDeadline ? tr ? 'Proje teslimi aşılıyor' : 'Past project deadline' : tr ? 'Teslim sınırı içinde' : 'Within deadline'}</span></div>
      <p>{tr ? 'Son etkilenen tarih' : 'Latest affected date'} · <b>{scenario.latestDue}</b> / {tr ? 'Proje teslimi' : 'Project deadline'} · <b>{project.deadline}</b></p>
      <ul>{scenario.changes.map(change => <li key={change.taskId}><span><b>{change.title}</b><small>{change.downstream ? tr ? 'Bağlı görev' : 'Dependent task' : tr ? 'Başlangıç görevi' : 'Selected task'}</small></span><span>{change.before} <ArrowRight size={13}/> <b>{change.after}</b></span></li>)}</ul>
      {confirm ? <div className="scenario-confirm"><p>{tr ? 'Görevlerin teslim, başlangıç ve varsa anımsatma tarihleri kaydırılacak. Proje teslim tarihi değişmeyecek.' : 'Task due dates, start dates and reminders will shift. The project deadline stays unchanged.'}</p><button className="button button-quiet" disabled={busy} onClick={() => setConfirm(false)}>{tr ? 'Vazgeç' : 'Cancel'}</button><button className="button button-primary" disabled={busy} onClick={() => void apply()}>{busy ? <LoaderCircle className="spin" size={14}/> : tr ? 'Değişiklikleri uygula' : 'Apply changes'}</button></div> : <button className="button button-secondary" onClick={() => setConfirm(true)}>{tr ? 'Uygulamak için gözden geçir' : 'Review before applying'}</button>}
    </section>}
    <section className="panel scenario-results scenario-history"><div className="scenario-result-head"><div><div className="eyebrow">{tr ? 'PLAN DEĞİŞİKLİKLERİ' : 'SCHEDULE CHANGES'}</div><h2><History size={17}/> {tr ? 'Senaryo geçmişi' : 'Scenario history'}</h2></div></div>
      {!project.scenarioHistory?.length ? <p>{tr ? 'Henüz uygulanmış senaryo yok.' : 'No scenarios have been applied yet.'}</p> : <ul>{project.scenarioHistory.map(entry => <li key={entry.id}><span><b>{entry.rootTitle} · +{entry.delay} {tr ? 'gün' : 'days'}</b><small>{new Date(entry.appliedAt).toLocaleString(tr ? 'tr-TR' : 'en-US')} · {entry.tasks.length} {tr ? 'görev' : 'tasks'} · {entry.revertedAt ? tr ? 'Geri alındı' : 'Reverted' : tr ? 'Uygulandı' : 'Applied'}</small></span>
        {active?.id === entry.id && <button className="button button-quiet" disabled={busy || !canUndo} onClick={() => setUndoConfirm(entry.id)}><RotateCcw size={14}/> {tr ? 'Geri al' : 'Undo'}</button>}
        <details><summary>{tr ? 'Tarih değişikliklerini göster' : 'Show date changes'}</summary>{entry.tasks.map(task => <p key={task.taskId}><b>{task.title}</b> · {task.before.due} → {task.after.due}</p>)}</details></li>)}</ul>}
      {active && !canUndo && <p className="scenario-warning">{tr ? 'Görev planı sonradan değiştiği için geri alma kilitlendi.' : 'Undo is locked because the schedule changed after this scenario.'}</p>}
      {undoConfirm && <div className="scenario-confirm"><p>{tr ? 'Son senaryonun görev tarihleri önceki değerlerine döndürülsün mü?' : 'Restore task dates from the last applied scenario?'}</p><button className="button button-quiet" disabled={busy} onClick={() => setUndoConfirm('')}>{tr ? 'Vazgeç' : 'Cancel'}</button><button className="button button-primary" disabled={busy || !canUndo} onClick={() => void undo()}>{busy ? <LoaderCircle className="spin" size={14}/> : tr ? 'Geri almayı onayla' : 'Confirm undo'}</button></div>}
    </section>
  </div>
}
