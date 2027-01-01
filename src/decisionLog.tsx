import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AlertTriangle, ArrowLeft, Check, CircleHelp, Clock3, FileDiff, GitBranch, LoaderCircle, Plus, RotateCcw, Sparkles, X } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from './api'
import { usePreferences } from './preferences'
import type { Project, ProjectDecision, ProjectDecisionKind, ProjectDecisionStatus } from './types'
import { getDecisionImpact } from './decisionImpact'
import { DecisionEvidenceEditor, DecisionEvidencePicker, type EvidenceLinks } from './DecisionEvidenceLinks'
import type { ConceptBranch } from './creativeUtils'
import { DecisionCheckpointPanel } from './DecisionCheckpointPanel'
import { readConceptDecisionDraft } from './conceptSensitivity'

type Props = { notify: (message: string, type?: 'success' | 'error') => void }
type FormDraft = EvidenceLinks & { title: string; kind: ProjectDecisionKind; context: string; impact: string; owner: string; affectedTaskIds: string[] }
const emptyDraft = (): FormDraft => ({ title: '', kind: 'Kapsam', context: '', impact: '', owner: '', affectedTaskIds: [], experimentIds: [] })

export function DecisionLogPage({ notify }: Props) {
  const { id = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { language } = usePreferences()
  const en = language === 'en'
  const [project, setProject] = useState<Project>()
  const [items, setItems] = useState<ProjectDecision[]>([])
  const [branches, setBranches] = useState<ConceptBranch[]>([])
  const [draft, setDraft] = useState<FormDraft>(() => emptyDraft())
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [changing, setChanging] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [imported, setImported] = useState(false)
  const requestedDecision = new URLSearchParams(location.search).get('decision')

  useEffect(() => {
    if (loading || !requestedDecision || !items.some(item => item.id === requestedDecision)) return
    const element = document.getElementById(`decision-card-${requestedDecision}`)
    element?.scrollIntoView({ block: 'start' })
  }, [loading, requestedDecision, items])

  useEffect(() => {
    const incoming = readConceptDecisionDraft(location.state, id)
    if (!incoming) return
    setDraft({ ...emptyDraft(), title: incoming.title, context: incoming.context, kind: 'Yaratıcı yön', conceptBranchId: incoming.conceptBranchId })
    setImported(true)
    navigate(location.pathname + location.search + location.hash, { replace: true, state: null })
  }, [id, location.state, location.pathname, location.search, location.hash, navigate])
  const t = en ? {
    back: 'Back to project', eyebrow: 'PROJECT HISTORY', title: 'Decision log', sub: 'Keep the reason, owner, and work affected by each important change together.', add: 'Log a decision', addHint: 'A useful record gives future teammates the missing context.', titleLabel: 'Decision or change', titlePlaceholder: 'e.g. Add a second packaging size', kind: 'Change type', context: 'Why are we considering this?', contextHint: 'Capture the request, evidence, or constraint that led here.', impact: 'What work or outcome changes?', impactHint: 'Describe what needs to be revisited, added, or removed.', owner: 'Decision owner', ownerHint: 'Person or role responsible for closing this decision.', tasks: 'Affected tasks', noTasks: 'No open tasks to link yet.', impactPreview: 'Potential impact chain', impactedCount: 'tasks may be affected', dueSoon: 'Due within 7 days', blocked: 'Waiting on a prerequisite', downstream: 'Downstream task', save: 'Record decision', saving: 'Saving...', evaluating: 'Under review', accepted: 'Accepted', rejected: 'Declined', empty: 'No decisions have been recorded yet.', emptyHint: 'Start with a scope change, creative direction, schedule, or budget decision.', required: 'Please check the required fields and try again.', kinds: { 'Kapsam': 'Scope', 'Yaratıcı yön': 'Creative direction', 'Zamanlama': 'Schedule', 'Bütçe': 'Budget' }, statuses: { 'Değerlendiriliyor': 'Under review', 'Kabul edildi': 'Accepted', 'Reddedildi': 'Declined' }, update: 'Update decision', impactLabel: 'Impact', contextLabel: 'Context', linked: 'linked tasks', prompt: 'Keep the project compass current when a decision changes the agreed goal or scope.'
  } : {
    back: 'Projeye dön', eyebrow: 'PROJE GEÇMİŞİ', title: 'Karar günlüğü', sub: 'Önemli değişikliklerin gerekçesini, sorumlusunu ve etkilediği işleri birlikte tut.', add: 'Karar kaydı ekle', addHint: 'İyi bir kayıt, sonradan projeye katılan kişilere eksik bağlamı verir.', titleLabel: 'Karar veya değişiklik', titlePlaceholder: 'Örn. İkinci ambalaj boyutu eklensin', kind: 'Değişiklik türü', context: 'Bunu neden değerlendiriyoruz?', contextHint: 'Talebi, kanıtı veya bu kararı gündeme getiren koşulu yaz.', impact: 'Hangi iş veya sonuç değişiyor?', impactHint: 'Yeniden ele alınacak, eklenecek veya kapsamdan çıkacak işi anlat.', owner: 'Karar sorumlusu', ownerHint: 'Kararı sonuçlandıracak kişiyi veya rolü yaz.', tasks: 'Etkilenen görevler', noTasks: 'Bağlanabilecek açık görev yok.', impactPreview: 'Olası etki zinciri', impactedCount: 'görev etkilenebilir', dueSoon: '7 gün içinde teslim', blocked: 'Ön koşul bekliyor', downstream: 'Bağlı devam işi', save: 'Kararı kaydet', saving: 'Kaydediliyor...', evaluating: 'Değerlendiriliyor', accepted: 'Kabul edildi', rejected: 'Reddedildi', empty: 'Henüz karar kaydı yok.', emptyHint: 'Kapsam, yaratıcı yön, zamanlama veya bütçeyle ilgili bir değişiklikle başlayabilirsin.', required: 'Zorunlu alanları kontrol edip tekrar dene.', kinds: { 'Kapsam': 'Kapsam', 'Yaratıcı yön': 'Yaratıcı yön', 'Zamanlama': 'Zamanlama', 'Bütçe': 'Bütçe' }, statuses: { 'Değerlendiriliyor': 'Değerlendiriliyor', 'Kabul edildi': 'Kabul edildi', 'Reddedildi': 'Reddedildi' }, update: 'Kararı güncelle', impactLabel: 'Etkisi', contextLabel: 'Arka plan', linked: 'bağlı görev', prompt: 'Karar, anlaşılan hedefi veya kapsamı değiştiriyorsa proje pusulasını da güncel tut.'
  }

  useEffect(() => {
    let live = true
    setLoading(true)
    Promise.all([api.getProject(id), api.getProjectDecisions(id), api.getCreativeBriefs()]).then(async ([nextProject, nextItems, briefs]) => {
      const nextBranches = (await Promise.all(briefs.filter(brief => brief.brandMemory?.projectId === id).map(brief => api.getConceptBranches(brief.id)))).flat()
      if (live) { setProject(nextProject); setItems(nextItems); setBranches(nextBranches) }
    }).catch(() => { if (live) setError(en ? 'Project could not be loaded.' : 'Proje yüklenemedi.') }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, en])
  const tasks = useMemo(() => project?.tasks.filter(task => task.status !== 'Tamamlandı') ?? [], [project])
  const refreshEvidence = async () => {
    try {
      const [nextProject, nextItems, briefs] = await Promise.all([api.getProject(id), api.getProjectDecisions(id), api.getCreativeBriefs()])
      const nextBranches = (await Promise.all(briefs.filter(brief => brief.brandMemory?.projectId === id).map(brief => api.getConceptBranches(brief.id)))).flat()
      setProject(nextProject); setItems(nextItems); setBranches(nextBranches)
    } catch {
      notify(en ? 'Evidence could not be refreshed.' : 'Dayanaklar yenilenemedi.', 'error')
    }
  }
  const impactTasks = useMemo(() => project ? getDecisionImpact(project, draft.affectedTaskIds) : [], [project, draft.affectedTaskIds])
  const updateDraft = <K extends keyof FormDraft>(key: K, value: FormDraft[K]) => setDraft(current => ({ ...current, [key]: value }))
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setSaving(true)
    try {
      setItems(await api.createProjectDecision({ projectId: id, ...draft }))
      setDraft(emptyDraft())
      setImported(false)
      notify(en ? 'Decision added to the project log.' : 'Karar proje günlüğüne eklendi.')
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : t.required
      setError(message); notify(message, 'error')
    } finally { setSaving(false) }
  }
  const updateStatus = async (decision: ProjectDecision, status: ProjectDecisionStatus) => {
    setChanging(decision.id)
    try { setItems(await api.updateProjectDecisionStatus(id, decision.id, status)); notify(en ? 'Decision status updated.' : 'Karar durumu güncellendi.') }
    catch { notify(en ? 'Could not update decision.' : 'Karar güncellenemedi.', 'error') }
    finally { setChanging(null) }
  }
  const taskTitle = (taskId: string) => project?.tasks.find(task => task.id === taskId)?.title ?? (en ? 'Task removed' : 'Görev kaldırılmış')
  const formatDate = (date: string) => new Intl.DateTimeFormat(en ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date))

  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={23}/>{en ? 'Loading project...' : 'Proje açılıyor...'}</div>
  if (!project) return <div className="page-content"><Link to="/projects" className="back-link"><ArrowLeft size={16}/>{t.back}</Link><div className="panel charter-error"><CircleHelp size={20}/><p>{error || (en ? 'Project not found.' : 'Proje bulunamadı.')}</p></div></div>
  return <main className="page-content decision-page">
    <Link to={`/projects/${project.id}`} className="back-link"><ArrowLeft size={16}/>{t.back} · {project.name}</Link>
    <header className={`decision-hero ${project.color}`}><span><FileDiff size={22}/></span><div><div className="eyebrow">{t.eyebrow} · {project.client}</div><h1>{t.title}</h1><p>{t.sub}</p></div><div className="decision-count"><b>{items.length.toString().padStart(2, '0')}</b><small>{en ? 'recorded' : 'kayıt'}</small></div></header>
    <div className="decision-layout"><form className="panel decision-form" onSubmit={submit} noValidate><div className="decision-form-head"><div className="decision-icon"><Plus size={17}/></div><div><h2>{t.add}</h2><p>{t.addHint}</p></div></div>
      {imported && <p className="decision-draft-notice" role="status">{en ? 'Comparison transferred as a draft. Review the context and add an owner and impact before saving.' : 'Karşılaştırma taslağa aktarıldı. Arka planı inceleyip sorumlu ve etki bilgilerini ekleyerek kaydet.'}</p>}
      <label className="decision-field"><span>{t.titleLabel}</span><input required maxLength={100} value={draft.title} onChange={event => updateDraft('title', event.target.value)} placeholder={t.titlePlaceholder}/></label>
      <div className="decision-field-grid"><label className="decision-field"><span>{t.kind}</span><select value={draft.kind} onChange={event => updateDraft('kind', event.target.value as ProjectDecisionKind)}>{(['Kapsam', 'Yaratıcı yön', 'Zamanlama', 'Bütçe'] as const).map(kind => <option key={kind} value={kind}>{t.kinds[kind]}</option>)}</select></label><label className="decision-field"><span>{t.owner}</span><input required maxLength={80} value={draft.owner} onChange={event => updateDraft('owner', event.target.value)} placeholder={t.ownerHint}/></label></div>
      <label className="decision-field"><span>{t.context}</span><textarea required rows={3} maxLength={500} value={draft.context} onChange={event => updateDraft('context', event.target.value)} placeholder={t.contextHint}/></label>
      <label className="decision-field"><span>{t.impact}</span><textarea required rows={3} maxLength={500} value={draft.impact} onChange={event => updateDraft('impact', event.target.value)} placeholder={t.impactHint}/></label>
      <DecisionEvidencePicker branches={branches} experiments={project.creativeExperiments ?? []} value={draft} onChange={links => setDraft(current => ({ ...current, ...links }))}/>
      <fieldset className="decision-task-picker"><legend>{t.tasks}</legend>{tasks.length ? tasks.map(task => <label key={task.id}><input type="checkbox" checked={draft.affectedTaskIds.includes(task.id)} onChange={event => updateDraft('affectedTaskIds', event.target.checked ? [...draft.affectedTaskIds, task.id] : draft.affectedTaskIds.filter(id => id !== task.id))}/><span>{task.title}</span><small>{task.status}</small></label>) : <p>{t.noTasks}</p>}</fieldset>
      {impactTasks.length > 0 && <section className="decision-impact-preview"><header><GitBranch size={14}/><b>{t.impactPreview}</b><small>{impactTasks.length} {t.impactedCount}</small></header>{impactTasks.map(entry => <div className={`decision-impact-row ${entry.timeSensitive ? 'time-sensitive' : ''}`} key={entry.task.id}><span className="decision-impact-depth" aria-label={entry.isSelected ? t.tasks : t.downstream}>{entry.isSelected ? <Check size={11}/> : <GitBranch size={11}/>}</span><span className="decision-impact-name"><b>{entry.task.title}</b><small>{entry.isSelected ? t.tasks : t.downstream} · {entry.task.assignee}</small></span><span className="decision-impact-signals">{entry.blocked && <i><GitBranch size={10}/>{t.blocked}</i>}{entry.timeSensitive && <i><AlertTriangle size={10}/>{t.dueSoon}</i>}</span></div>)}</section>}
      {error && <div className="form-error" role="alert"><CircleHelp size={15}/>{error}</div>}<button className="button button-primary decision-submit" disabled={saving}>{saving ? <><LoaderCircle size={15} className="spin"/>{t.saving}</> : <><Plus size={15}/>{t.save}</>}</button>
    </form>
    <section className="decision-records"><div className="decision-list-head"><div><div className="eyebrow">{t.eyebrow}</div><h2>{en ? 'Project decisions' : 'Proje kararları'}</h2></div><span>{items.length} {en ? 'total' : 'toplam'}</span></div>{items.length ? <div className="decision-list">{items.map(item => <article id={`decision-card-${item.id}`} className={`panel decision-card decision-${item.status === 'Kabul edildi' ? 'accepted' : item.status === 'Reddedildi' ? 'rejected' : 'pending'}`} key={item.id}><div className="decision-card-top"><span className="decision-kind">{t.kinds[item.kind]}</span><span className={`decision-status ${item.status === 'Kabul edildi' ? 'accepted' : item.status === 'Reddedildi' ? 'rejected' : ''}`}>{item.status === 'Kabul edildi' ? <Check size={12}/> : item.status === 'Reddedildi' ? <X size={12}/> : <Clock3 size={12}/>} {t.statuses[item.status]}</span></div><h3>{item.title}</h3><div className="decision-meta"><span>{item.owner}</span><time>{formatDate(item.createdAt)}</time></div><div className="decision-copy"><b>{t.contextLabel}</b><p>{item.context}</p></div><div className="decision-copy"><b>{t.impactLabel}</b><p>{item.impact}</p></div>{item.affectedTaskIds.length > 0 && <div className="decision-linked-tasks">{item.affectedTaskIds.map(taskId => <span key={taskId}><Check size={11}/>{taskTitle(taskId)}</span>)}</div>}<DecisionCheckpointPanel item={item} project={project} branches={branches} onSaved={setItems} onRefresh={refreshEvidence} notify={notify}/><DecisionEvidenceEditor item={item} branches={branches} experiments={project.creativeExperiments ?? []} onSaved={setItems} notify={notify}/><div className="decision-card-actions">{item.status !== 'Kabul edildi' && <button type="button" disabled={changing === item.id} onClick={() => void updateStatus(item, 'Kabul edildi')}><Check size={13}/>{t.accepted}</button>}{item.status !== 'Reddedildi' && <button type="button" disabled={changing === item.id} onClick={() => void updateStatus(item, 'Reddedildi')}><X size={13}/>{t.rejected}</button>}{item.status !== 'Değerlendiriliyor' && <button type="button" disabled={changing === item.id} onClick={() => void updateStatus(item, 'Değerlendiriliyor')}><RotateCcw size={13}/>{t.evaluating}</button>}</div></article>)}</div> : <div className="panel decision-empty"><span><Sparkles size={20}/></span><h3>{t.empty}</h3><p>{t.emptyHint}</p></div>}
      <Link className="decision-charter-link" to={`/projects/${project.id}/charter`}><Sparkles size={16}/><span>{t.prompt}</span><ArrowLeft size={14}/></Link>
    </section></div>
  </main>
}
