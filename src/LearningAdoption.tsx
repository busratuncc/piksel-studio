import { useState, type FormEvent } from 'react'
import { ArrowUpRight, BookOpenCheck, Link2, LoaderCircle, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from './api'
import { localDateAfter } from './feedbackUtils'
import { findLearningAdoptions } from './learningTasks'
import { localDateKey } from './taskUtils'
import { usePreferences } from './preferences'
import type { LearningSource, Project, StudioLearning } from './types'
import './learningAdoption.css'

type Notify = (message: string, type?: 'success' | 'error') => void

export function LearningAdoption({ learning, projects, initials, onAdopted, notify }: { learning: StudioLearning; projects: Project[]; initials: string; onAdopted: () => Promise<unknown>; notify: Notify }) {
  const { language } = usePreferences(); const tr = language === 'tr'
  const [open, setOpen] = useState(false); const [target, setTarget] = useState('')
  const [assignee, setAssignee] = useState(initials); const [due, setDue] = useState(() => localDateAfter(7))
  const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  const adoptions = findLearningAdoptions(projects, learning.projectId)
  const targets = projects.filter(project => project.id !== learning.projectId && !adoptions.some(item => item.projectId === project.id))
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      await api.adoptStudioLearning(learning.projectId, target, assignee.trim().toUpperCase(), due)
      await onAdopted(); setOpen(false); setTarget(''); notify(tr ? 'Öğrenim hedef projeye görev olarak eklendi.' : 'Learning added to the target project as a task.')
    } catch (reason) { setError(tr && reason instanceof Error ? reason.message : tr ? 'Öğrenim eklenemedi.' : 'Could not add this learning. Check the project and task details.') }
    finally { setBusy(false) }
  }
  return <div className="learning-adoption"><div className="learning-adoption-heading"><span><Link2 size={14}/>{tr ? 'Kullanıldığı projeler' : 'Adopted in projects'}</span><b>{adoptions.length}</b></div>
    {adoptions.length ? <ul>{adoptions.map(item => <li key={`${item.projectId}:${item.taskId}`}><Link to={`/projects/${item.projectId}/board`}><span><b>{item.projectName}</b><small>{item.title} · {item.archived ? (tr ? 'Arşivde' : 'Archived') : item.status}</small></span><ArrowUpRight size={13}/></Link></li>)}</ul> : <p>{tr ? 'Henüz başka bir projeye aktarılmadı.' : 'No project has adopted this learning yet.'}</p>}
    <button type="button" className="button button-quiet" disabled={!targets.length || busy} onClick={() => { setOpen(!open); setError('') }} aria-expanded={open}><Plus size={14}/>{tr ? 'Projeye görev ekle' : 'Add to project'}</button>
    {open && <form onSubmit={event => void submit(event)}><label>{tr ? 'Hedef proje' : 'Target project'}<select required value={target} onChange={event => setTarget(event.target.value)}><option value="">{tr ? 'Proje seç' : 'Choose project'}</option>{targets.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
      <label>{tr ? 'Sorumlu baş harfleri' : 'Assignee initials'}<input required minLength={2} maxLength={4} pattern="[A-Z0-9]{2,4}" value={assignee} onChange={event => setAssignee(event.target.value.toUpperCase())}/></label>
      <label>{tr ? 'Teslim tarihi' : 'Due date'}<input required type="date" min={localDateKey(new Date())} value={due} onChange={event => setDue(event.target.value)}/></label>
      {error && <p role="alert">{error}</p>}<button className="button button-primary" disabled={busy || !target}>{busy && <LoaderCircle className="spin" size={14}/>} {tr ? 'Görevi oluştur' : 'Create task'}</button>
    </form>}
  </div>
}

export function LearningSourceNote({ source }: { source: LearningSource }) {
  const { language } = usePreferences(); const tr = language === 'tr'
  return <aside className="learning-source-note"><b><BookOpenCheck size={15}/> {tr ? 'Stüdyo öğreniminden' : 'From studio learning'}</b>
    <Link to={`/projects/${source.projectId}/retrospective`}>{source.projectName} <ArrowUpRight size={13}/></Link><p>{source.lesson}</p>
    <small>{tr ? 'Kaydedilen deneme' : 'Recorded experiment'} · {source.experiment}</small>
  </aside>
}
