import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, GitFork, Link2, LoaderCircle, Search } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api } from './api'
import { buildCreativeTrace, traceNeighbors, type CreativeTrace, type TraceKind } from './creativeTrace'
import { usePreferences } from './preferences'
import './creativeTrace.css'

const kinds: TraceKind[] = ['concept', 'experiment', 'decision', 'feedback', 'task']
const labels: Record<TraceKind, [string, string]> = { concept: ['Konsept', 'Concept'], experiment: ['Deneme', 'Experiment'], decision: ['Karar', 'Decision'], feedback: ['Geri bildirim', 'Feedback'], task: ['Görev', 'Task'] }

export function CreativeTracePage() {
  const { id = '' } = useParams(); const { language } = usePreferences(); const tr = language === 'tr'
  const [params, setParams] = useSearchParams(); const [trace, setTrace] = useState<CreativeTrace | null>(null)
  const [name, setName] = useState(''); const [loading, setLoading] = useState(true); const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState(''); const [filter, setFilter] = useState<TraceKind | 'all'>('all'); const [reload, setReload] = useState(0)
  useEffect(() => {
    let live = true; setLoading(true); setFailed(false); setTrace(null)
    void (async () => {
      try {
        const [project, briefs, decisions, feedback] = await Promise.all([api.getProject(id), api.getCreativeBriefs(), api.getProjectDecisions(id), api.getFeedback(id)])
        if (!project) throw new Error('missing')
        const linked = briefs.filter(brief => brief.brandMemory?.projectId === id)
        const branches = (await Promise.all(linked.map(brief => api.getConceptBranches(brief.id)))).flat()
        if (live) { setName(project.name); setTrace(buildCreativeTrace({ project, briefs: linked, branches, decisions, feedback })) }
      } catch { if (live) setFailed(true) } finally { if (live) setLoading(false) }
    })()
    return () => { live = false }
  }, [id, reload])
  const visible = useMemo(() => (trace?.nodes ?? []).filter(node => (filter === 'all' || node.kind === filter) && `${node.title} ${node.detail}`.toLocaleLowerCase(tr ? 'tr-TR' : 'en-US').includes(query.trim().toLocaleLowerCase(tr ? 'tr-TR' : 'en-US'))), [trace, filter, query, tr])
  const selected = trace?.nodes.find(node => node.id === params.get('node')) ?? visible[0]
  const neighbors = trace && selected ? traceNeighbors(trace, selected.id) : []
  const select = (nodeId: string) => { const next = new URLSearchParams(params); next.set('node', nodeId); setParams(next) }
  const label = (kind: TraceKind) => labels[kind][tr ? 0 : 1]
  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={23}/></div>
  return <main className="page-content trace-page"><Link className="back-link" to={`/projects/${id}`}><ArrowLeft size={16}/>{tr ? 'Projeye dön' : 'Back to project'}</Link>
    <header className="trace-hero"><span><GitFork size={22}/></span><div><div className="eyebrow">{name}</div><h1>{tr ? 'Yaratıcı karar haritası' : 'Creative decision map'}</h1><p>{tr ? 'Fikirlerden görevlere uzanan kayıtlı ilişkileri incele.' : 'Explore recorded relationships from ideas to tasks.'}</p></div></header>
    {failed ? <div className="panel trace-empty" role="alert"><p>{tr ? 'Proje kayıtları yüklenemedi.' : 'Could not load project records.'}</p><button className="button button-secondary" onClick={() => setReload(value => value + 1)}>{tr ? 'Tekrar dene' : 'Retry'}</button></div> : trace && <>
      <div className="trace-toolbar"><label><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder={tr ? 'Kayıtlarda ara' : 'Search records'}/></label><select aria-label={tr ? 'Kayıt türü' : 'Record type'} value={filter} onChange={event => setFilter(event.target.value as TraceKind | 'all')}><option value="all">{tr ? 'Tüm türler' : 'All types'}</option>{kinds.map(kind => <option key={kind} value={kind}>{label(kind)}</option>)}</select></div>
      <div className="trace-layout"><section className="panel trace-list"><h2>{tr ? 'Kayıtlar' : 'Records'} · {visible.length}</h2>{visible.length ? visible.map(node => <button key={node.id} className={selected?.id === node.id ? 'selected' : ''} onClick={() => select(node.id)} aria-pressed={selected?.id === node.id}><small>{label(node.kind)}</small><b>{node.title}</b><span>{node.status}</span></button>) : <p>{tr ? 'Eşleşen kayıt yok.' : 'No matching records.'}</p>}</section>
        <section className="panel trace-detail">{selected ? <><div className="eyebrow">{label(selected.kind)}</div><h2>{selected.title}</h2><span className="trace-status">{selected.status}</span><p>{selected.detail}</p><Link className="button button-secondary" to={selected.href}>{tr ? 'Kaynak ekranı aç' : 'Open source screen'} <ArrowRight size={14}/></Link>
          <h3><Link2 size={16}/> {tr ? 'Bağlantılı kayıtlar' : 'Connected records'}</h3>{neighbors.length ? <div className="trace-neighbors">{neighbors.map(({ node, relation, outgoing }) => <button key={`${relation}:${node.id}`} onClick={() => select(node.id)}><span><small>{label(node.kind)} · {outgoing ? (tr ? 'İleri bağlantı' : 'Outgoing') : (tr ? 'Gelen bağlantı' : 'Incoming')}</small><b>{node.title}</b></span><ArrowRight size={14}/></button>)}</div> : <p>{tr ? 'Bu kayıt için bağlantı bulunmuyor.' : 'No links recorded for this item.'}</p>}
        </> : <p>{tr ? 'İncelemek için bir kayıt seç.' : 'Choose a record to inspect.'}</p>}</section></div>
      <p className="trace-note">{tr ? 'Konsept ve deneme eşleşmesi tekil başlığa dayanır. Kararların konsept, deneme ve görev bağlantıları kayıt kimlikleriyle izlenir. Yalnızca projeye bağlı brief’ler gösterilir.' : 'Concept-to-experiment links use unique titles. Decision links use concept, experiment and task IDs. Only briefs explicitly linked to this project are shown.'}</p>
    </>}
  </main>
}
