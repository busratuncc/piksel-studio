import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarClock, Check, Clock3, FileText, Image, Lightbulb, LoaderCircle, MessageSquareQuote, Sparkles } from 'lucide-react'
import { api } from './api'
import type { Project } from './types'
import { buildProjectTimeline, timelineDateLabel, type TimelineCategory } from './timelineUtils'
import type { ConceptBranch } from './creativeUtils'

const categories: Array<TimelineCategory | 'Tümü'> = ['Tümü', 'Fikir', 'Karar', 'Görsel', 'Müşteri', 'İş planı']
const icons = { Fikir: Lightbulb, Karar: Check, Görsel: Image, Müşteri: MessageSquareQuote, 'İş planı': FileText }

export function TimelineStudio({ projects }: { projects: Project[] }) {
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '')
  const [filter, setFilter] = useState<TimelineCategory | 'Tümü'>('Tümü')
  const [events, setEvents] = useState<ReturnType<typeof buildProjectTimeline>>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const project = projects.find(item => item.id === projectId)

  useEffect(() => { if (!projects.some(item => item.id === projectId) && projects[0]) setProjectId(projects[0].id) }, [projects, projectId])
  useEffect(() => {
    let live = true
    if (!project) { setEvents([]); return }
    setLoading(true); setError('')
    Promise.all([api.getCreativeBriefs(), api.getReferences(project.id), api.getFeedback(project.id), api.getReviewRounds(project.id)]).then(async ([allBriefs, references, feedback, reviews]) => {
      const briefs = allBriefs.filter(brief => brief.brandMemory?.projectId === project.id)
      const branchSets = await Promise.all(briefs.map(brief => api.getConceptBranches(brief.id)))
      if (live) setEvents(buildProjectTimeline({ project, briefs, references, feedback, reviews, branches: branchSets.flat() as ConceptBranch[] }))
    }).catch(() => { if (live) setError('Proje geçmişi yüklenemedi. Yeniden deneyebilirsin.') }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [project?.id, project?.tasks])

  const visible = useMemo(() => events.filter(event => filter === 'Tümü' || event.category === filter), [events, filter])
  const grouped = useMemo(() => visible.reduce<Array<{ label: string; items: typeof visible }>>((groups, event) => {
    const label = timelineDateLabel(event.at)
    const group = groups.find(item => item.label === label)
    if (group) group.items.push(event); else groups.push({ label, items: [event] })
    return groups
  }, []), [visible])
  const counts = useMemo(() => categories.slice(1).map(category => ({ category, count: events.filter(event => event.category === category).length })), [events])

  return <div className="page-content timeline-page">
    <section className="timeline-hero"><div><span className="timeline-kicker"><Sparkles size={13}/> PROJE HAFIZASI</span><h1>Her fikrin bir<br/><em>iz bıraksın.</em></h1><p>Brief’ten karara, referanstan teslimata kadar projede neler olduğunu tek akışta takip et.</p></div><div className="timeline-hero-art"><div className="timeline-orbit orbit-one"/><div className="timeline-orbit orbit-two"/><span><Clock3 size={30}/></span><i/><b/></div></section>
    <section className="timeline-controls panel"><label htmlFor="timeline-project">Proje geçmişi</label><select id="timeline-project" value={projectId} onChange={event => setProjectId(event.target.value)} disabled={!projects.length}>{projects.map(item => <option key={item.id} value={item.id}>{item.name} · {item.client}</option>)}</select><span className="timeline-total"><CalendarClock size={14}/>{events.length} kayıt</span></section>
    <section className="timeline-stats">{counts.map(({ category, count }) => { const Icon = icons[category as TimelineCategory]; return <button type="button" key={category} className={`timeline-stat ${filter === category ? 'selected' : ''}`} onClick={() => setFilter(filter === category ? 'Tümü' : category)}><span><Icon size={15}/></span><b>{count.toString().padStart(2, '0')}</b><small>{category}</small></button> })}</section>
    <div className="timeline-filter" role="group" aria-label="Zaman çizelgesi filtresi">{categories.map(category => <button type="button" key={category} className={filter === category ? 'active' : ''} onClick={() => setFilter(category)}>{category}</button>)}</div>
    {loading ? <div className="panel timeline-empty"><LoaderCircle className="spin" size={20}/> Proje geçmişi hazırlanıyor</div> : error ? <div className="panel timeline-empty">{error}</div> : grouped.length ? <div className="timeline-stream">{grouped.map(group => <section className="timeline-day" key={group.label}><h2>{group.label}</h2><div className="timeline-events">{group.items.map(event => { const Icon = icons[event.category]; return <article className="timeline-event" key={event.id}><span className={`timeline-event-icon ${event.category === 'Karar' ? 'decision' : ''}`}><Icon size={15}/></span><div className="timeline-event-copy"><div><span className="timeline-event-category">{event.category}</span><time dateTime={event.at}>{new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(new Date(event.at))}</time></div><h3>{event.title}</h3><p>{event.detail}</p><Link to={event.href}>İlgili alana git <ArrowRight size={12}/></Link></div></article> })}</div></section>)}</div> : <div className="panel timeline-empty"><span><Clock3 size={20}/></span><b>{filter === 'Tümü' ? 'Bu projede henüz bir geçmiş kaydı yok.' : `${filter} kategorisinde kayıt yok.`}</b><p>Fikir Atölyesi’nde brief kaydet, referans ekle veya görev panosunda çalışmaya başla.</p><Link to="/idea-studio">Fikir Atölyesi’ne git <ArrowRight size={13}/></Link></div>}
    <footer className="timeline-footnote"><FileText size={13}/> Proje geçmişi, uygulamada kaydedilen fikir ve çalışma etkinliklerinden oluşur.</footer>
  </div>
}
