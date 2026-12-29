import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleHelp, Compass, LoaderCircle, Save, Sparkles } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { api } from './api'
import { usePreferences } from './preferences'
import type { Project, ProjectCharter } from './types'

type Draft = Omit<ProjectCharter, 'updatedAt'>
type Props = { notify: (message: string, type?: 'success' | 'error') => void }
const blank = (projectId: string): Draft => ({ projectId, objective: '', audience: '', successMeasure: '', deliverables: '', constraints: '', decisionMaker: '' })

export function ProjectCharterPage({ notify }: Props) {
  const { id = '' } = useParams()
  const { language } = usePreferences()
  const en = language === 'en'
  const [project, setProject] = useState<Project>()
  const [draft, setDraft] = useState<Draft>(() => blank(id))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const text = en ? {
    back: 'Back to project', eyebrow: 'PROJECT FOUNDATION', title: 'Project compass', subtitle: 'Keep the intent visible while the work evolves. A clear charter helps the team make better day-to-day decisions.', purpose: 'Why are we making this?', purposeHint: 'Describe the change or outcome this project should create.', audience: 'Who is it for?', audienceHint: 'Name the people, customers, or community this work serves.', measure: 'How will we know it worked?', measureHint: 'Choose an observable outcome or signal of success.', deliverables: 'What will we deliver?', deliverablesHint: 'List the concrete outputs that are in scope.', constraints: 'What should we keep in mind?', constraintsHint: 'Capture timing, budget, technical, brand, or accessibility limits.', owner: 'Who makes the final call?', ownerHint: 'Name a decision-maker or their role.', required: 'Required', optional: 'Optional', save: 'Save project compass', saving: 'Saving...', saved: 'Project compass saved', loadError: 'Could not load this project. Try again.', saveError: 'Could not save changes. Try again.', guide: 'A useful compass stays concise', guideCopy: 'Write enough context to guide choices, then revisit it when the scope or audience changes.', savedAt: 'Last saved', goal: 'Project intent', scope: 'Scope & guardrails', decisions: 'Decision owner'
  } : {
    back: 'Projeye dön', eyebrow: 'PROJE TEMELİ', title: 'Proje pusulası', subtitle: 'İş ilerlerken çıkış noktasını görünür tut. Net bir pusula, ekibin günlük kararlarını kolaylaştırır.', purpose: 'Bu projeyi neden yapıyoruz?', purposeHint: 'Bu çalışmanın yaratacağı değişimi veya sonucu anlat.', audience: 'Kimin için yapıyoruz?', audienceHint: 'İşin hizmet ettiği kişileri, müşterileri veya topluluğu tanımla.', measure: 'İşe yaradığını nasıl anlayacağız?', measureHint: 'Gözlemlenebilir bir sonuç veya başarı sinyali seç.', deliverables: 'Neleri teslim edeceğiz?', deliverablesHint: 'Kapsama giren somut çıktıları listele.', constraints: 'Neleri göz önünde tutmalıyız?', constraintsHint: 'Zaman, bütçe, teknik, marka veya erişilebilirlik sınırlarını yaz.', owner: 'Son kararı kim verecek?', ownerHint: 'Karar vericiyi veya rolünü belirt.', required: 'Zorunlu', optional: 'İsteğe bağlı', save: 'Pusulayı kaydet', saving: 'Kaydediliyor...', saved: 'Proje pusulası kaydedildi', loadError: 'Proje yüklenemedi. Tekrar deneyin.', saveError: 'Değişiklikler kaydedilemedi. Tekrar deneyin.', guide: 'İyi bir pusula kısa ve net kalır', guideCopy: 'Kararlara yön verecek kadar bağlam ekle. Kapsam veya hedef kitle değişince yeniden gözden geçir.', savedAt: 'Son kayıt', goal: 'Projenin amacı', scope: 'Kapsam ve sınırlar', decisions: 'Karar sorumlusu'
  }

  useEffect(() => {
    let live = true
    setLoading(true)
    Promise.all([api.getProject(id), api.getProjectCharter(id)]).then(([found, charter]) => {
      if (!live) return
      setProject(found)
      setDraft(charter ? { projectId: charter.projectId, objective: charter.objective, audience: charter.audience, successMeasure: charter.successMeasure, deliverables: charter.deliverables, constraints: charter.constraints, decisionMaker: charter.decisionMaker } : blank(id))
    }).catch(() => { if (live) setError(text.loadError) }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, text.loadError])

  const update = (key: keyof Draft, value: string) => setDraft(current => ({ ...current, [key]: value }))
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await api.saveProjectCharter(draft)
      notify(text.saved)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : text.saveError)
      notify(text.saveError, 'error')
    } finally { setSaving(false) }
  }

  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={23}/>{en ? 'Loading project...' : 'Proje açılıyor...'}</div>
  if (!project) return <div className="page-content"><Link to="/projects" className="back-link"><ArrowLeft size={16}/>{text.back}</Link><div className="panel charter-error"><CircleHelp size={20}/><p>{error || text.loadError}</p></div></div>
  const fields: Array<{ key: keyof Draft; label: string; hint: string; required?: boolean; wide?: boolean }> = [
    { key: 'objective', label: text.purpose, hint: text.purposeHint, required: true, wide: true },
    { key: 'audience', label: text.audience, hint: text.audienceHint, required: true },
    { key: 'successMeasure', label: text.measure, hint: text.measureHint, required: true },
    { key: 'deliverables', label: text.deliverables, hint: text.deliverablesHint },
    { key: 'constraints', label: text.constraints, hint: text.constraintsHint },
    { key: 'decisionMaker', label: text.owner, hint: text.ownerHint },
  ]
  const filled = [draft.objective, draft.audience, draft.successMeasure].filter(value => value.trim()).length
  return <main className="page-content charter-page">
    <Link to={`/projects/${project.id}`} className="back-link"><ArrowLeft size={16}/>{text.back} · {project.name}</Link>
    <header className={`charter-hero ${project.color}`}><span className="charter-hero-mark"><Compass size={23}/></span><div><div className="eyebrow">{text.eyebrow} · {project.client}</div><h1>{text.title}</h1><p>{text.subtitle}</p></div><div className="charter-progress"><b>{filled}/3</b><span>{en ? 'core prompts' : 'temel soru'}</span><div><i style={{ width: `${filled / 3 * 100}%` }}/></div></div></header>
    <div className="charter-layout"><form className="panel charter-form" onSubmit={submit} noValidate><div className="charter-section-heading"><span><Sparkles size={16}/></span><div><h2>{text.goal}</h2><p>{en ? 'Start with the change you want to create.' : 'Önce yaratmak istediğin değişimi netleştir.'}</p></div></div><div className="charter-fields">{fields.map(field => <label className={`charter-field ${field.wide ? 'wide' : ''}`} key={field.key}><span>{field.label}<i>{field.required ? text.required : text.optional}</i></span><textarea value={draft[field.key]} onChange={event => update(field.key, event.target.value)} rows={field.wide ? 4 : 3} maxLength={field.key === 'objective' ? 600 : 360} placeholder={field.hint} required={field.required}/><small>{draft[field.key].length}/{field.key === 'objective' ? 600 : 360}</small></label>)}</div>{error && <div className="form-error" role="alert"><CircleHelp size={15}/>{error}</div>}<div className="charter-form-footer"><span>{en ? 'Saved to this project and available to the whole workspace.' : 'Bu projeye kaydedilir ve çalışma alanında erişilebilir.'}</span><button className="button button-primary" disabled={saving}>{saving ? <><LoaderCircle className="spin" size={15}/>{text.saving}</> : <><Save size={15}/>{text.save}<ArrowRight size={14}/></>}</button></div></form>
      <aside className="charter-aside"><section className="panel charter-guide"><div className="eyebrow">{text.scope}</div><h2>{text.guide}</h2><p>{text.guideCopy}</p><div className="charter-guide-rule"><Check size={15}/><span>{en ? 'Objective, audience, and success signal are required before saving.' : 'Kaydetmeden önce amaç, hedef kitle ve başarı sinyalini netleştir.'}</span></div></section><section className="charter-aside-project"><span className={`project-dot ${project.color}`}/><div><b>{project.name}</b><small>{project.category} · {en ? 'Due' : 'Teslim'} {new Intl.DateTimeFormat(en ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'short' }).format(new Date(`${project.deadline}T00:00:00`))}</small></div><ArrowRight size={15}/></section></aside>
    </div>
  </main>
}
