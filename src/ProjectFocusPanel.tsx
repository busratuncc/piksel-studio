import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, LoaderCircle, RefreshCw } from 'lucide-react'
import { api } from './api'
import { buildProjectFocus, type FocusReason } from './projectFocus'
import type { Project, ProjectDecision } from './types'
import type { FeedbackEntry } from './feedbackUtils'
import type { ReviewRound } from './reviewUtils'
import { usePreferences } from './preferences'
import { CompletionImpactPanel } from './CompletionImpactPanel'
import './projectFocus.css'

const reasons: Record<FocusReason, [string, string]> = {
  overdue: ['Süresi geçti', 'Overdue'], unblock: ['Bağlı işleri açar', 'Unblocks other work'],
  'missing-dependency': ['Eksik ön koşulu kontrol et', 'Check missing prerequisite'],
  revision: ['Revizyon bekliyor', 'Revision requested'], feedback: ['Yeni geri bildirim', 'New feedback'],
  decision: ['Karar bekliyor', 'Decision pending'], today: ['Bugün teslim', 'Due today'],
  review: ['İnceleme sürüyor', 'Review in progress'], urgent: ['Acil görev', 'Urgent task'],
  soon: ['Teslim yaklaşıyor', 'Due soon'], open: ['Açık görev', 'Open task']
}
const kinds = { task: ['Görev', 'Task'], review: ['Müşteri incelemesi', 'Client review'], feedback: ['Geri bildirim', 'Feedback'], decision: ['Karar', 'Decision'] }

export function ProjectFocusPanel({ project }: { project: Project }) {
  const en = usePreferences().language === 'en'
  const [records, setRecords] = useState<{ decisions: ProjectDecision[]; reviews: ReviewRound[]; feedback: FeedbackEntry[] }>()
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    let live = true
    setLoading(true); setFailed(false)
    Promise.all([api.getProjectDecisions(project.id), api.getReviewRounds(project.id), api.getFeedback(project.id)])
      .then(([decisions, reviews, feedback]) => { if (live) setRecords({ decisions, reviews, feedback }) })
      .catch(() => { if (live) setFailed(true) }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [project.id, project.updatedAt, revision])
  const actions = useMemo(() => records ? buildProjectFocus({ project, ...records }) : [], [project, records])
  const formatDate = (date: string) => {
    const parsed = new Date(`${date}T12:00:00`)
    return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString(en ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'short' })
  }
  return <section className="panel project-focus">
    <header><span className="project-focus-icon"><Compass size={20}/></span><div><div className="eyebrow">{en ? 'PROJECT FOCUS' : 'PROJE ODAĞI'}</div>
      <h2>{en ? 'Next actions' : 'Sıradaki adımlar'}</h2>
      <p>{en ? 'A prioritized view of open work, decisions and reviews.' : 'Açık işler, kararlar ve incelemeler önem sırasıyla burada.'}</p></div>
      <button className="project-focus-refresh" type="button" disabled={loading} onClick={() => setRevision(value => value + 1)} aria-label={en ? 'Refresh actions' : 'Adımları yenile'}><RefreshCw size={15}/></button>
    </header>
    {loading ? <p className="project-focus-empty"><LoaderCircle className="spin" size={15}/> {en ? 'Loading actions…' : 'Adımlar yükleniyor…'}</p>
      : failed ? <p role="alert">{en ? 'Could not load actions. Use refresh to retry.' : 'Adımlar yüklenemedi. Yenileyerek tekrar dene.'}</p>
      : actions.length ? <>
        <ol>{(expanded ? actions : actions.slice(0, 5)).map(action => <li key={action.id}><Link to={action.href}>
          <span className="project-focus-rank">{reasons[action.reason][en ? 1 : 0]}</span>
          <span className="project-focus-title"><b>{action.title}</b><small>{kinds[action.kind][en ? 1 : 0]}{action.due ? ` · ${formatDate(action.due)}` : ''}</small>
            {action.related.length > 0 && <small>{en ? 'Unblocks' : 'Açacağı işler'} · {action.related.join(', ')}</small>}</span>
          <ArrowRight size={15}/>
        </Link></li>)}</ol>
        {actions.length > 5 && <button className="project-focus-more" type="button" onClick={() => setExpanded(value => !value)}>
          {expanded ? (en ? 'Show less' : 'Daha az göster') : (en ? `Show all ${actions.length}` : `${actions.length} adımın tümünü göster`)}</button>}
      </> : <p className="project-focus-empty">{en ? 'No open actions found.' : 'Açık adım bulunmuyor.'}</p>}
    <small className="project-focus-note">{en ? 'Ordering considers deadlines, prerequisites, revision requests and pending decisions.' : 'Sıralama teslim tarihlerini, ön koşulları, revizyonları ve bekleyen kararları dikkate alır.'}</small>
    <CompletionImpactPanel project={project}/>
  </section>
}
