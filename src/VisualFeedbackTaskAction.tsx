import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import type { AssetVariant, VisualAnnotation } from './assetStudio'
import type { Project, VisualTaskSource } from './types'
import { annotationFingerprint, findVisualTask, savedVisualPoint } from './visualFeedbackTasks'
import { localDateKey } from './taskUtils'
import { usePreferences } from './preferences'

export function VisualFeedbackTaskAction({ project, variant, point, hash, userInitials, onCreate }: {
  project: Project; variant: AssetVariant; point: VisualAnnotation; hash: string; userInitials: string
  onCreate: (fingerprint: string, assignee: string, due: string) => Promise<void>
}) {
  const en = usePreferences().language === 'en'
  const [open, setOpen] = useState(false)
  const [assignee, setAssignee] = useState(userInitials)
  const [due, setDue] = useState(localDateKey(new Date()))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const linked = findVisualTask(project, variant.id, point.id)
  const saved = savedVisualPoint(project, variant, point, hash)
  if (linked) return <Link className="visual-task-link" to={`/projects/${encodeURIComponent(project.id)}/board`}>
    <ClipboardList size={13}/> {en ? 'Linked task' : 'Bağlı görev'} · {linked.task.title} {linked.archived && (en ? '(archived)' : '(arşivde)')}</Link>
  if (point.resolved) return null
  const create = async () => {
    setBusy(true); setError('')
    try { await onCreate(annotationFingerprint(point), assignee, due); setOpen(false) }
    catch (reason) { setError(reason instanceof Error ? reason.message : (en ? 'Task could not be created.' : 'Görev oluşturulamadı.')) }
    finally { setBusy(false) }
  }
  return <div className="visual-task-action">
    {!saved && <small>{en ? 'Save and review this point before creating a task.' : 'Görev açmadan önce noktayı inceleyip reçeteyi kaydet.'}</small>}
    {!open ? <button type="button" className="button button-quiet" disabled={!saved} onClick={() => setOpen(true)}>
      <ClipboardList size={13}/> {en ? 'Create task' : 'Görev oluştur'}</button> : <>
      <label>{en ? 'Assignee' : 'Sorumlu'}<input maxLength={40} value={assignee} onChange={event => setAssignee(event.target.value)}/></label>
      <label>{en ? 'Due date' : 'Teslim tarihi'}<input type="date" value={due} onChange={event => setDue(event.target.value)}/></label>
      <div className="annotation-actions">
        <button type="button" className="button button-secondary" disabled={busy || !saved || !assignee.trim() || !due} onClick={() => void create()}>
          {en ? 'Create task' : 'Görevi oluştur'}</button>
        <button type="button" disabled={busy} onClick={() => setOpen(false)}>{en ? 'Cancel' : 'Vazgeç'}</button>
      </div>
    </>}
    {error && <small role="alert">{error}</small>}
  </div>
}

export function VisualTaskSourceNote({ projectId, source }: { projectId: string; source: VisualTaskSource }) {
  const en = usePreferences().language === 'en'
  const query = new URLSearchParams({ variant: source.variantId, point: source.annotationId })
  return <section className="visual-task-source">
    <b>{en ? 'Visual feedback source' : 'Görsel geri bildirim kaynağı'} · {source.variantName}</b>
    <p>{source.note}</p>
    <small>{Math.round(source.x * 100)}%, {Math.round(source.y * 100)}%</small>
    <Link to={`/projects/${encodeURIComponent(projectId)}/assets?${query}`}>
      {en ? 'Open visual source' : 'Görsel kaynağı aç'}</Link>
    <small>{en ? 'Select the source image locally to inspect the point.' : 'Noktayı incelemek için kaynak görseli cihazından seç.'}</small>
  </section>
}
