import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, BookOpenCheck, CircleHelp, LoaderCircle, Search, Sparkles, Star } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from './api'
import { usePreferences } from './preferences'
import type { Project, StudioLearning } from './types'
import { LearningAdoption } from './LearningAdoption'

export function PlaybookPage({ projects, initials, onAdopted, notify }: { projects: Project[]; initials: string; onAdopted: () => Promise<unknown>; notify: (message: string, type?: 'success' | 'error') => void }) {
  const { language } = usePreferences()
  const en = language === 'en'
  const [params, setParams] = useSearchParams()
  const [items, setItems] = useState<StudioLearning[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const category = params.get('category') || 'all'
  const text = en ? {
    eyebrow: 'STUDIO KNOWLEDGE', title: 'Learning playbook', intro: 'The best ideas leave a trace. Bring practical lessons from completed work into what the studio makes next.', search: 'Search lessons, experiments, projects...', all: 'All project types', lesson: 'LESSON TO CARRY FORWARD', experiment: 'NEXT EXPERIMENT', context: 'WHAT WE LEARNED', open: 'Open project reflection', count: 'lessons saved', average: 'average outcome score', projects: 'project types', empty: 'No matching learnings yet', emptyText: 'Complete a project retrospective to start building the studio playbook.', error: 'Could not load the studio playbook.', rating: 'Outcome', noExperiment: 'No next experiment recorded.', noLesson: 'No reusable learning recorded.', updated: 'Updated', newProject: 'Start a project with this in mind'
  } : {
    eyebrow: 'STÜDYO BİLGİSİ', title: 'Öğrenim arşivi', intro: 'İyi fikirler iz bırakır. Tamamlanan işlerden çıkan uygulanabilir öğrenimleri stüdyonun sonraki işlerine taşı.', search: 'Öğrenim, deneme veya projede ara...', all: 'Tüm proje türleri', lesson: 'SONRAKİ İŞE TAŞINACAK ÖĞRENİM', experiment: 'SONRAKİ DENEME', context: 'PROJEDEN ÇIKANLAR', open: 'Proje değerlendirmesini aç', count: 'kaydedilen öğrenim', average: 'ortalama sonuç puanı', projects: 'proje türü', empty: 'Eşleşen öğrenim bulunamadı', emptyText: 'Stüdyo öğrenim arşivini başlatmak için bir proje kapanış değerlendirmesi ekle.', error: 'Stüdyo öğrenim arşivi yüklenemedi.', rating: 'Sonuç', noExperiment: 'Sonraki deneme kaydedilmemiş.', noLesson: 'Tekrar kullanılabilir bir öğrenim kaydedilmemiş.', updated: 'Güncellendi', newProject: 'Bunu düşünerek proje başlat'
  }
  useEffect(() => {
    let live = true
    api.getStudioLearnings().then(result => { if (live) setItems(result) }).catch(() => { if (live) setFailed(true) }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [])
  const categories = useMemo(() => [...new Set(items.map(item => item.category))].sort((a, b) => a.localeCompare(b)), [items])
  const visible = useMemo(() => items.filter(item => {
    if (category !== 'all' && item.category !== category) return false
    const haystack = `${item.projectName} ${item.client} ${item.category} ${item.retrospective.lesson} ${item.retrospective.nextExperiment} ${item.retrospective.wins} ${item.retrospective.friction}`.toLocaleLowerCase(en ? 'en-US' : 'tr-TR')
    return haystack.includes(query.toLocaleLowerCase(en ? 'en-US' : 'tr-TR'))
  }), [items, category, query, en])
  const avg = items.length ? (items.reduce((sum, item) => sum + item.retrospective.outcomeRating, 0) / items.length).toFixed(1) : '—'
  const selectCategory = (value: string) => { const next = new URLSearchParams(params); if (value === 'all') next.delete('category'); else next.set('category', value); setParams(next, { replace: true }) }
  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={23}/>{en ? 'Gathering studio learnings...' : 'Stüdyo öğrenimleri toplanıyor...'}</div>
  if (failed) return <main className="page-content"><div className="panel charter-error"><CircleHelp size={20}/><p>{text.error}</p></div></main>
  return <main className="page-content playbook-page">
    <header className="playbook-hero"><div className="playbook-hero-copy"><span className="playbook-mark"><BookOpenCheck size={21}/></span><div><div className="eyebrow">{text.eyebrow}</div><h1>{text.title}</h1><p>{text.intro}</p></div></div><div className="playbook-stats"><div><b>{items.length}</b><span>{text.count}</span></div><div><b><Star size={14} fill="currentColor"/>{avg}</b><span>{text.average}</span></div><div><b>{categories.length}</b><span>{text.projects}</span></div></div></header>
    <section className="playbook-toolbar"><label className="playbook-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder={text.search}/></label><label className="playbook-category"><span>{en ? 'Project type' : 'Proje türü'}</span><select value={category} onChange={event => selectCategory(event.target.value)}><option value="all">{text.all}</option>{categories.map(item => <option key={item} value={item}>{item}</option>)}</select></label></section>
    {visible.length ? <section className="playbook-grid">{visible.map(item => <article className="panel playbook-card" key={item.projectId}><header className="playbook-card-head"><div className="playbook-project-label"><span className={`project-dot ${item.color}`}/><div><b>{item.projectName}</b><small>{item.client} · {item.category}</small></div></div><span className="playbook-score"><Star size={12} fill="currentColor"/>{item.retrospective.outcomeRating}/5</span></header><div className="playbook-note"><span>{text.lesson}</span><p>{item.retrospective.lesson || text.noLesson}</p></div><div className="playbook-experiment"><span><Sparkles size={12}/>{text.experiment}</span><p>{item.retrospective.nextExperiment || text.noExperiment}</p></div><div className="playbook-context"><div><span>{text.context}</span><p>{item.retrospective.wins}</p></div><div><span>{en ? 'Friction to avoid' : 'Dikkat edilecek nokta'}</span><p>{item.retrospective.friction}</p></div></div><LearningAdoption learning={item} projects={projects} initials={initials} onAdopted={onAdopted} notify={notify}/><footer className="playbook-card-footer"><small>{text.updated} {new Intl.DateTimeFormat(en ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'short' }).format(new Date(item.updatedAt))}</small><Link to={`/projects/${item.projectId}/retrospective`}>{text.open}<ArrowUpRight size={13}/></Link></footer></article>)}</section> : <div className="panel playbook-empty"><span><BookOpenCheck size={20}/></span><h2>{text.empty}</h2><p>{text.emptyText}</p><Link to="/projects/new" className="button button-primary">{text.newProject}<ArrowRight size={15}/></Link></div>}
  </main>
}
