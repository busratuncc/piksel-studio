import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Check, CircleHelp, Compass, LoaderCircle, Save, Sparkles, Star } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { api } from './api'
import { usePreferences } from './preferences'
import type { Project, ProjectCharter, ProjectDecision, ProjectRetrospective } from './types'

type Draft = Omit<ProjectRetrospective, 'updatedAt'>
type Props = { notify: (message: string, type?: 'success' | 'error') => void }
const blank = (projectId: string): Draft => ({ projectId, outcomeRating: 3, outcomeSummary: '', wins: '', friction: '', lesson: '', nextExperiment: '' })

export function ProjectRetrospectivePage({ notify }: Props) {
  const { id = '' } = useParams()
  const { language } = usePreferences()
  const en = language === 'en'
  const [project, setProject] = useState<Project>()
  const [charter, setCharter] = useState<ProjectCharter>()
  const [decisions, setDecisions] = useState<ProjectDecision[]>([])
  const [draft, setDraft] = useState<Draft>(() => blank(id))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const c = en ? {
    back: 'Back to project', eyebrow: 'STUDIO LEARNING', title: 'Project retrospective', subtitle: 'Close the loop while the work is fresh. Capture what the team should carry into the next project.', rating: 'How close did we get to the intended outcome?', low: 'Missed the mark', high: 'Exceeded expectations', outcome: 'What actually happened?', outcomeHint: 'Use evidence or a concrete result, not only impressions.', wins: 'What worked especially well?', winsHint: 'Name a decision, habit, or collaboration that helped.', friction: 'Where did we lose time or clarity?', frictionHint: 'Describe the process friction without assigning blame.', lesson: 'What should we remember next time?', lessonHint: 'Write one reusable learning for future projects.', experiment: 'What should we try in the next project?', experimentHint: 'Turn the learning into one practical experiment.', save: 'Save retrospective', saving: 'Saving...', success: 'Retrospective saved to the project.', failed: 'Could not save the retrospective. Try again.', original: 'Original success signal', noCharter: 'No project compass has been saved yet.', decisions: 'Decisions recorded', tasks: 'Tasks completed', reflection: 'A useful close-out is specific, kind, and actionable.'
  } : {
    back: 'Projeye dön', eyebrow: 'STÜDYO ÖĞRENİMİ', title: 'Proje kapanış değerlendirmesi', subtitle: 'İş tazeyken döngüyü kapat. Ekibin sonraki projeye taşıması gerekenleri kaydet.', rating: 'Başlangıçtaki sonuca ne kadar yaklaştık?', low: 'Hedefin gerisinde', high: 'Beklentiyi aştı', outcome: 'Gerçekte ne oldu?', outcomeHint: 'Yalnızca izlenim değil, kanıt veya somut sonuç yaz.', wins: 'Özellikle ne iyi çalıştı?', winsHint: 'İşe yarayan bir karar, alışkanlık veya ekip çalışmasını belirt.', friction: 'Nerede zaman veya netlik kaybettik?', frictionHint: 'Süreçteki zorlanmayı, kişileri suçlamadan anlat.', lesson: 'Bir dahaki sefere neyi hatırlayalım?', lessonHint: 'Gelecek projelerde kullanılabilecek bir öğrenim yaz.', experiment: 'Sonraki projede neyi deneyelim?', experimentHint: 'Öğrenimi uygulanabilir küçük bir denemeye çevir.', save: 'Kapanış notlarını kaydet', saving: 'Kaydediliyor...', success: 'Proje kapanış değerlendirmesi kaydedildi.', failed: 'Değerlendirme kaydedilemedi. Tekrar deneyin.', original: 'Başlangıçtaki başarı ölçütü', noCharter: 'Henüz proje pusulası kaydedilmemiş.', decisions: 'Kaydedilen karar', tasks: 'Tamamlanan görev', reflection: 'İyi bir kapanış notu somut, yapıcı ve uygulanabilir olur.'
  }

  useEffect(() => {
    let live = true
    setLoading(true)
    Promise.all([api.getProject(id), api.getProjectCharter(id), api.getProjectRetrospective(id), api.getProjectDecisions(id)]).then(([found, originalCharter, saved, projectDecisions]) => {
      if (!live) return
      setProject(found); setCharter(originalCharter); setDecisions(projectDecisions)
      if (saved) setDraft({ projectId: saved.projectId, outcomeRating: saved.outcomeRating, outcomeSummary: saved.outcomeSummary, wins: saved.wins, friction: saved.friction, lesson: saved.lesson, nextExperiment: saved.nextExperiment })
    }).catch(() => { if (live) setError(en ? 'Project could not be loaded.' : 'Proje yüklenemedi.') }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, en])

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft(current => ({ ...current, [key]: value }))
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setSaving(true)
    try { await api.saveProjectRetrospective(draft); notify(c.success) }
    catch (reason) { const message = reason instanceof Error ? reason.message : c.failed; setError(message); notify(c.failed, 'error') }
    finally { setSaving(false) }
  }
  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={23}/>{en ? 'Loading project...' : 'Proje açılıyor...'}</div>
  if (!project) return <div className="page-content"><Link to="/projects" className="back-link"><ArrowLeft size={16}/>{c.back}</Link><div className="panel charter-error"><CircleHelp size={20}/><p>{error || (en ? 'Project not found.' : 'Proje bulunamadı.')}</p></div></div>
  const complete = project.tasks.filter(task => task.status === 'Tamamlandı').length
  const progress = project.tasks.length ? Math.round(complete / project.tasks.length * 100) : 0
  const fields: Array<{ key: 'outcomeSummary' | 'wins' | 'friction' | 'lesson' | 'nextExperiment'; title: string; hint: string; wide?: boolean }> = [
    { key: 'outcomeSummary', title: c.outcome, hint: c.outcomeHint, wide: true },
    { key: 'wins', title: c.wins, hint: c.winsHint },
    { key: 'friction', title: c.friction, hint: c.frictionHint },
    { key: 'lesson', title: c.lesson, hint: c.lessonHint },
    { key: 'nextExperiment', title: c.experiment, hint: c.experimentHint },
  ]
  return <main className="page-content retrospective-page">
    <Link to={`/projects/${project.id}`} className="back-link"><ArrowLeft size={16}/>{c.back} · {project.name}</Link>
    <header className={`retrospective-hero ${project.color}`}><span className="retrospective-mark"><Sparkles size={21}/></span><div><div className="eyebrow">{c.eyebrow} · {project.client}</div><h1>{c.title}</h1><p>{c.subtitle}</p></div><div className="retrospective-progress"><b>{progress}%</b><small>{en ? 'tasks completed' : 'görev tamamlandı'}</small><div><i style={{ width: `${progress}%` }}/></div></div></header>
    <div className="retrospective-layout"><form className="panel retrospective-form" onSubmit={submit} noValidate><section className="retrospective-rating"><div><span className="eyebrow">01 · {c.eyebrow}</span><h2>{c.rating}</h2></div><div className="retrospective-stars" role="radiogroup" aria-label={c.rating}>{([1, 2, 3, 4, 5] as const).map(value => <button type="button" role="radio" aria-checked={draft.outcomeRating === value} aria-label={`${value} / 5`} key={value} onClick={() => update('outcomeRating', value)} className={value <= draft.outcomeRating ? 'selected' : ''}><Star size={20} fill={value <= draft.outcomeRating ? 'currentColor' : 'none'}/></button>)}</div><div className="retrospective-scale"><span>{c.low}</span><span>{c.high}</span></div></section>
      <div className="retrospective-fields">{fields.map((field, index) => <label className={`retrospective-field ${field.wide ? 'wide' : ''}`} key={field.key}><span><i>{String(index + 2).padStart(2, '0')}</i>{field.title}</span><textarea rows={field.wide ? 4 : 3} maxLength={field.wide ? 600 : 420} value={draft[field.key]} onChange={event => update(field.key, event.target.value)} placeholder={field.hint}/><small>{draft[field.key].length}/{field.wide ? 600 : 420}</small></label>)}</div>
      {error && <div className="form-error" role="alert"><CircleHelp size={15}/>{error}</div>}<footer className="retrospective-footer"><span>{c.reflection}</span><button className="button button-primary" disabled={saving}>{saving ? <><LoaderCircle className="spin" size={15}/>{c.saving}</> : <><Save size={15}/>{c.save}</>}</button></footer>
    </form><aside className="retrospective-aside"><section className="panel retrospective-compass"><div className="eyebrow">{c.original}</div><span className="retrospective-compass-icon"><Compass size={17}/></span>{charter ? <><h2>{charter.successMeasure}</h2><p>{charter.objective}</p></> : <p>{c.noCharter}</p>}</section><section className="retrospective-stat-grid"><div className="panel"><span>{c.tasks}</span><b>{complete}<i>/{project.tasks.length}</i></b></div><div className="panel"><span>{c.decisions}</span><b>{decisions.filter(item => item.status === 'Kabul edildi').length}<i>/{decisions.length}</i></b></div></section><section className="retrospective-reminder"><Check size={15}/><span>{c.reflection}</span></section></aside></div>
  </main>
}
