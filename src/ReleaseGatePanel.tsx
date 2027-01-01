import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronDown, RefreshCw, ShieldCheck } from 'lucide-react'
import { api } from './api'
import { buildReleaseGate, type GateStatus } from './releaseGate'
import type { Project, ProjectDecision } from './types'
import type { QualityCheck } from './qaUtils'
import type { ReviewRound } from './reviewUtils'
import { usePreferences } from './preferences'
import './releaseGate.css'

const labels: Record<GateStatus, [string, string]> = {
  ready: ['Hazır', 'Ready'], attention: ['İlgilenilmeli', 'Needs attention'], untracked: ['Kayıt yok', 'Untracked'],
}

export function ReleaseGatePanel({ project }: { project: Project }) {
  const en = usePreferences().language === 'en'
  const [records, setRecords] = useState<{ checks: QualityCheck[]; reviews: ReviewRound[]; decisions: ProjectDecision[] }>()
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let live = true
    setLoading(true); setFailed(false)
    Promise.all([api.peekQualityChecks(project.id), api.getReviewRounds(project.id), api.getProjectDecisions(project.id)])
      .then(([checks, reviews, decisions]) => { if (live) setRecords({ checks, reviews, decisions }) })
      .catch(() => { if (live) setFailed(true) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [project.id, project.updatedAt, revision])
  const rows = useMemo(() => records ? buildReleaseGate({ project, ...records, en }) : [], [project, records, en])
  return <section className="panel release-gate">
    <header>
      <span className="release-gate-icon"><ShieldCheck size={20}/></span>
      <div><div className="eyebrow">{en ? 'DELIVERY CONTROL' : 'TESLİM KONTROLÜ'}</div><h2>{en ? 'Delivery gate' : 'Teslim kapısı'}</h2></div>
      <button type="button" className="release-gate-refresh" disabled={loading} onClick={() => setRevision(n => n + 1)} aria-label={en ? 'Refresh delivery gate' : 'Teslim kontrolünü yenile'}><RefreshCw size={15}/></button>
    </header>
    {loading ? <p>{en ? 'Loading delivery records…' : 'Teslim kayıtları yükleniyor…'}</p>
      : failed ? <p role="alert">{en ? 'Records could not be loaded. Refresh to retry.' : 'Kayıtlar yüklenemedi. Yenileyerek tekrar dene.'}</p>
      : <>
        <div className="release-gate-summary">
          {(['ready', 'attention', 'untracked'] as const).map(status => <span key={status} className={`gate-${status}`}><b>{rows.filter(row => row.status === status).length}</b> {labels[status][en ? 1 : 0]}</span>)}
        </div>
        <button type="button" className="release-gate-toggle" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
          {expanded ? (en ? 'Hide details' : 'Detayları gizle') : (en ? 'View checks' : 'Kontrolleri gör')} <ChevronDown size={15} className={expanded ? 'rotated' : ''}/>
        </button>
        {expanded && <ul>{rows.map(row => <li key={row.id}><Link to={row.href}>
          <span className={`gate-${row.status}`}>{labels[row.status][en ? 1 : 0]}</span>
          <span className="release-gate-row"><b>{row.title}</b><small>{row.detail}</small></span><ArrowUpRight size={15}/>
        </Link></li>)}</ul>}
        <small className="release-gate-note">{en ? 'Based on saved records. Some checks may not apply to every project. A saved reference does not confirm file integrity.' : 'Kayıtlı verilere dayanır. Bazı kontroller her projeye uygun olmayabilir. Referans kaydı dosya bütünlüğünü doğrulamaz.'}</small>
      </>}
  </section>
}
