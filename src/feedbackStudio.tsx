import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowDownToLine, ArrowRight, Check, CheckCheck, CircleAlert, CircleHelp, LoaderCircle, MessageSquareQuote, Plus, Sparkles, ThumbsUp } from 'lucide-react'
import { api } from './api'
import { feedbackTaskTitle, localDateAfter, validateFeedback, type FeedbackEntry, type FeedbackKind } from './feedbackUtils'
import type { Project, TaskPriority } from './types'

const kinds: FeedbackKind[] = ['Revizyon', 'Soru', 'Onay', 'Risk']
const kindIcon = (kind: FeedbackKind) => kind === 'Revizyon' ? <Sparkles size={13}/> : kind === 'Soru' ? <CircleHelp size={13}/> : kind === 'Onay' ? <ThumbsUp size={13}/> : <CircleAlert size={13}/>

export function FeedbackStudio({ projects, userInitials, notify, onTasksChanged }: { projects: Project[]; userInitials: string; notify: (message: string, type?: 'success' | 'error') => void; onTasksChanged: () => Promise<void> }) {
  const [params] = useSearchParams()
  const [projectId, setProjectId] = useState(params.get('project') ?? projects[0]?.id ?? '')
  const [entries, setEntries] = useState<FeedbackEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [quote, setQuote] = useState('')
  const [kind, setKind] = useState<FeedbackKind>('Revizyon')
  const [nextStep, setNextStep] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('Orta')
  const [filter, setFilter] = useState<'Tümü' | FeedbackKind>('Tümü')
  const [saving, setSaving] = useState(false)
  const [workingId, setWorkingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { if (!projects.some(project => project.id === projectId)) setProjectId(projects[0]?.id ?? '') }, [projects, projectId])
  useEffect(() => { let active = true; if (!projectId) { setEntries([]); return } setLoading(true); api.getFeedback(projectId).then(items => { if (active) setEntries(items) }).catch(() => { if (active) notify('Geri bildirimler yüklenemedi.', 'error') }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [projectId, notify])
  const project = projects.find(item => item.id === projectId)
  const filtered = useMemo(() => entries.filter(entry => filter === 'Tümü' || entry.kind === filter), [entries, filter])
  const newCount = entries.filter(entry => entry.status === 'Yeni').length
  const taskCount = entries.filter(entry => entry.status === 'Göreve aktarıldı').length
  const resolvedCount = entries.filter(entry => entry.status === 'Karara bağlandı').length

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError('')
    const validation = validateFeedback({ quote, nextStep, kind })
    if (validation) { setError(validation); return }
    if (!projectId) { setError('Önce bir proje seç.'); return }
    setSaving(true)
    try { const item = await api.createFeedback({ projectId, quote, kind, nextStep, priority }); setEntries(items => [item, ...items]); setQuote(''); setNextStep(''); setKind('Revizyon'); setPriority('Orta'); notify('Geri bildirim kaydedildi, proje geçmişine eklendi.') }
    catch { setError('Geri bildirim kaydedilemedi. Tekrar deneyebilirsin.') }
    finally { setSaving(false) }
  }
  const closeApproval = async (entry: FeedbackEntry) => {
    setWorkingId(entry.id)
    try { const result = await api.resolveFeedback(entry.id); setEntries(items => items.map(item => item.id === entry.id ? result : item)); notify('Onay kararı proje geçmişine kaydedildi.') }
    catch { notify('Karar kaydedilemedi. Tekrar deneyebilirsin.', 'error') }
    finally { setWorkingId(null) }
  }
  const convertToTask = async (entry: FeedbackEntry) => {
    if (!project) return
    setWorkingId(entry.id)
    try {
      const result = await api.convertFeedbackToTask(entry.id, { title: feedbackTaskTitle(entry), description: `Müşteri notu: “${entry.quote}”\n\nPlanlanan adım: ${entry.nextStep}`, status: 'Yapılacak', assignee: userInitials, due: localDateAfter(3), priority: entry.priority, labels: [entry.kind === 'Soru' ? 'İçerik' : 'İnceleme'] })
      setEntries(items => items.map(item => item.id === entry.id ? result.feedback : item)); await onTasksChanged(); notify(`“${result.feedback.nextStep}” adımı ${project.name} görev panosuna eklendi.`)
    } catch { notify('Görev oluşturulamadı. Geri bildirim kaydı korunuyor.', 'error') }
    finally { setWorkingId(null) }
  }

  return <div className="page-content feedback-page">
    <section className="feedback-hero"><div><span className="feedback-kicker"><MessageSquareQuote size={14}/> YARATICI İŞİN DEVAMI</span><h1>Yorumu al,<br/><em>karara dönüştür.</em></h1><p>Müşteri notlarını projeye bağla. Ne istendiği, kim tarafından nasıl aksiyona dönüştürüldüğü kaybolmasın.</p></div><div className="feedback-hero-art" aria-hidden="true"><span className="feedback-art-ring ring-a"/><span className="feedback-art-ring ring-b"/><MessageSquareQuote size={34}/><i/><b/></div></section>
    <div className="feedback-project-bar"><label htmlFor="feedback-project">Aktif proje</label><select id="feedback-project" value={projectId} onChange={event => setProjectId(event.target.value)} disabled={!projects.length}><option value="">Proje seç</option>{projects.map(item => <option key={item.id} value={item.id}>{item.name} · {item.client}</option>)}</select><span>{project?.category ?? 'Proje bulunamadı'}</span></div>
    {project && <>
      <section className="feedback-metrics"><div><span>TOPLAM NOT</span><b>{entries.length.toString().padStart(2,'0')}</b><small>Bu projede</small></div><div><span>YENİ</span><b>{newCount.toString().padStart(2,'0')}</b><small>Karar bekliyor</small></div><div><span>GÖREVE AKTARILAN</span><b>{taskCount.toString().padStart(2,'0')}</b><small>İş planında</small></div><div><span>KAPANAN KARAR</span><b>{resolvedCount.toString().padStart(2,'0')}</b><small>Onaylandı</small></div></section>
      <div className="feedback-layout"><form className="panel feedback-form" onSubmit={event => void submit(event)} noValidate><div className="feedback-form-head"><span><Plus size={16}/></span><div><div className="eyebrow">YENİ BİR NOT</div><h2>Geri bildirimi kaydet</h2><p>Orijinal yorumu ve üzerinde anlaşılan adımı birlikte tut.</p></div></div>
        <div className="form-field"><label htmlFor="feedback-quote">Müşteri yorumu <span>*</span></label><textarea id="feedback-quote" value={quote} maxLength={500} rows={5} onChange={event => setQuote(event.target.value)} placeholder="Müşterinin söylediği veya yazdığı notu buraya ekle..."/><div className="field-foot"><span>En az 8 karakter</span><span>{quote.length}/500</span></div></div>
        <fieldset className="feedback-kind-picker"><legend>Notun türü</legend><div>{kinds.map(item => <button type="button" key={item} className={kind === item ? `selected kind-${item.toLocaleLowerCase('tr-TR')}` : ''} aria-pressed={kind === item} onClick={() => setKind(item)}>{kindIcon(item)}{item}</button>)}</div></fieldset>
        <div className="form-field"><label htmlFor="feedback-next-step">{kind === 'Onay' ? 'Karar notu' : 'Üzerinde anlaşılan adım'} <span>*</span></label><input id="feedback-next-step" value={nextStep} maxLength={180} onChange={event => setNextStep(event.target.value)} placeholder={kind === 'Onay' ? 'Örn. Ana görsel ve başlık onaylandı' : 'Örn. İkinci ambalaj yönünü hazırla'}/></div>
        {kind !== 'Onay' && <div className="form-field"><label htmlFor="feedback-priority">Görev önceliği</label><select id="feedback-priority" value={priority} onChange={event => setPriority(event.target.value as TaskPriority)}><option>Düşük</option><option>Orta</option><option>Yüksek</option><option>Acil</option></select></div>}
        {error && <p className="feedback-form-error" role="alert">{error}</p>}<button className="button button-primary feedback-submit" disabled={saving || !projectId}>{saving ? <LoaderCircle className="spin" size={15}/> : <Plus size={15}/>} Geri bildirimi kaydet</button><p className="feedback-privacy-note">Bu alan ekip içi proje kaydıdır. Müşteriye otomatik mesaj gönderilmez.</p>
      </form>
      <section className="feedback-list-section"><div className="feedback-list-head"><div><div className="eyebrow">PROJE HAFIZASI</div><h2>{project.name} <span>{entries.length}</span></h2><p>Notlar kararlarına ve görevlerine bağlı kalır.</p></div><div className="feedback-filter-row" role="group" aria-label="Geri bildirimi türe göre filtrele">{(['Tümü', ...kinds] as const).map(item => <button type="button" className={filter === item ? 'active' : ''} key={item} onClick={() => setFilter(item)}>{item}</button>)}</div></div>
        {loading ? <div className="feedback-empty"><LoaderCircle className="spin" size={19}/> Kayıtlar yükleniyor</div> : filtered.length ? <div className="feedback-entry-list">{filtered.map(entry => <article className={`feedback-entry feedback-${entry.kind.toLocaleLowerCase('tr-TR')}`} key={entry.id}><div className="feedback-entry-meta"><span className="feedback-kind-pill">{kindIcon(entry.kind)}{entry.kind}</span><span>{new Date(entry.createdAt).toLocaleDateString('tr-TR',{day:'numeric',month:'short',year:'numeric'})}</span><span className={`feedback-status-pill status-${entry.status==='Yeni'?'new':entry.status==='Karara bağlandı'?'resolved':'tasked'}`}>{entry.status}</span></div><blockquote>{entry.quote}</blockquote><div className="feedback-next-step"><span>{entry.kind==='Onay'?'KARAR NOTU':'AKSİYON'}</span><b>{entry.nextStep}</b></div><div className="feedback-entry-footer">{entry.kind !== 'Onay' && <span className={`feedback-priority priority-${entry.priority.toLocaleLowerCase('tr-TR')}`}>{entry.priority} öncelik</span>}{entry.status === 'Yeni' && (entry.kind === 'Onay' ? <button type="button" className="feedback-action-button" disabled={workingId===entry.id} onClick={() => void closeApproval(entry)}>{workingId===entry.id?<LoaderCircle className="spin" size={13}/>:<Check size={13}/>} Kararı kapat</button> : <button type="button" className="feedback-action-button" disabled={workingId===entry.id} onClick={() => void convertToTask(entry)}>{workingId===entry.id?<LoaderCircle className="spin" size={13}/>:<ArrowDownToLine size={13}/>} Göreve dönüştür</button>)}{entry.status==='Göreve aktarıldı'&&<span className="feedback-task-linked"><CheckCheck size={13}/> Görev panosuna bağlı</span>}</div></article>)}</div> : <div className="feedback-empty"><span><MessageSquareQuote size={23}/></span><b>{filter==='Tümü'?'Henüz geri bildirim eklenmemiş.':`${filter} türünde bir kayıt yok.`}</b><small>Bir müşteri notu ekleyerek proje karar geçmişini oluşturmaya başla.</small><button type="button" onClick={() => setFilter('Tümü')}>Tüm notları gör <ArrowRight size={13}/></button></div>}
      </section></div>
    </>}
    {!project && <div className="panel feedback-no-project"><MessageSquareQuote size={22}/><b>Önce bir proje oluştur</b><span>Geri bildirimleri bir projeye bağlamak için proje kaydına ihtiyaç var.</span></div>}
  </div>
}
