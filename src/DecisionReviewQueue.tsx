import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ClipboardCheck, RefreshCw } from 'lucide-react'
import { api } from './api'
import { buildDecisionReviewQueue, type ReviewQueueItem } from './decisionReviewQueueLogic'
import type { Project } from './types'
import type { ConceptBranch } from './creativeUtils'
import type { ProjectDecision } from './types'
import { usePreferences } from './preferences'
import './decisionReviewQueue.css'

export function DecisionReviewQueue({ project }: { project: Project }) {
  const en = usePreferences().language === 'en'
  const [data, setData] = useState<{ decisions: ProjectDecision[]; branches: ConceptBranch[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    let live = true; setLoading(true); setFailed(false)
    void (async () => {
      try {
        const [decisions, briefs] = await Promise.all([api.getProjectDecisions(project.id), api.getCreativeBriefs()])
        const branches = (await Promise.all(briefs.filter(brief => brief.brandMemory?.projectId === project.id)
          .map(brief => api.getConceptBranches(brief.id)))).flat()
        if (live) setData({ decisions, branches })
      } catch { if (live) setFailed(true) } finally { if (live) setLoading(false) }
    })()
    return () => { live = false }
  }, [project.id, project.updatedAt, revision])
  const queue = useMemo(() => data ? buildDecisionReviewQueue(project, data.decisions, data.branches) : [], [project, data])
  const labels: Record<ReviewQueueItem['reason'], [string, string]> = {
    missing: ['Eksik bağlantı', 'Missing link'], changed: ['Dayanak değişti', 'Evidence changed'], unreviewed: ['İnceleme bekliyor', 'Awaiting review'],
  }
  return <section className="panel decision-review-queue">
    <header><span className="queue-icon"><ClipboardCheck size={19}/></span><div><div className="eyebrow">{en ? 'DECISION REVIEW' : 'KARAR İNCELEMESİ'}</div>
      <h2>{en ? 'Evidence review queue' : 'Dayanak inceleme kuyruğu'}</h2></div>
      <button type="button" disabled={loading} onClick={() => setRevision(n => n + 1)} aria-label={en ? 'Refresh review queue' : 'İnceleme kuyruğunu yenile'}><RefreshCw size={15}/></button></header>
    {loading ? <p>{en ? 'Loading reviews…' : 'İncelemeler yükleniyor…'}</p> : failed ? <p role="alert">{en ? 'Could not load the queue. Refresh to retry.' : 'Kuyruk yüklenemedi. Yenileyerek tekrar dene.'}</p>
      : !queue.length ? <p>{en ? 'No linked decisions need review.' : 'İnceleme bekleyen bağlı karar yok.'}</p> : <>
        <button className="queue-toggle" type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
          {queue.length} {en ? 'decisions to review' : 'karar inceleme bekliyor'} · {expanded ? (en ? 'Hide' : 'Gizle') : (en ? 'Show' : 'Göster')}</button>
        {expanded && <ul>{queue.map(item => <li key={item.id}><Link to={`/projects/${encodeURIComponent(project.id)}/decisions?decision=${encodeURIComponent(item.id)}`}>
          <span className={`queue-reason queue-${item.reason}`}>{labels[item.reason][en ? 1 : 0]}</span>
          <b>{item.title}</b><small>{item.count} {en ? 'records' : 'kayıt'}</small><ArrowUpRight size={15}/></Link></li>)}</ul>}
      </>}
    <small>{en ? 'Includes reviewed decisions whose evidence changed, and linked decisions awaiting their first review.' : 'Dayanağı değişen kararları ve ilk incelemesini bekleyen bağlı kararları içerir.'}</small>
  </section>
}
