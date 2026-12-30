import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, CalendarDays, Check, CheckCircle2, CircleAlert, ClipboardCheck, Clock3, ExternalLink, FilePlus2, History, LoaderCircle, MessageSquareText, Send, Sparkles } from 'lucide-react'
import { api } from './api'
import { localDateAfter } from './feedbackUtils'
import type { Project } from './types'
import { reviewDueLabel, reviewStatuses, type ReviewRound, type ReviewStatus } from './reviewUtils'

const statusStyle = (status: ReviewStatus) => status === 'Onaylandı' ? 'approved' : status === 'Revizyon istendi' ? 'revision' : status === 'İncelemede' ? 'active' : 'draft'
const statusIcon = (status: ReviewStatus) => status === 'Onaylandı' ? CheckCircle2 : status === 'Revizyon istendi' ? CircleAlert : status === 'İncelemede' ? Clock3 : ClipboardCheck
const formatDate = (value: string) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${value}T00:00:00`))

export function ReviewStudio({ projects }: { projects: Project[] }) {
  const [params] = useSearchParams()
  const [projectId, setProjectId] = useState(params.get('project') ?? projects[0]?.id ?? '')
  const [rounds, setRounds] = useState<ReviewRound[]>([])
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [dueDate, setDueDate] = useState(() => localDateAfter(3))
  const [activeDecision, setActiveDecision] = useState<{ id: string; status: ReviewStatus } | null>(null)
  const [decisionNote, setDecisionNote] = useState('')
  const [filter, setFilter] = useState<ReviewStatus | 'Tümü'>('Tümü')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const project = projects.find(item => item.id === projectId)
  const counts = useMemo(() => reviewStatuses.map(status => ({ status, count: rounds.filter(round => round.status === status).length })), [rounds])
  const visible = useMemo(() => rounds.filter(round => filter === 'Tümü' || round.status === filter), [rounds, filter])

  useEffect(() => { if (!projects.some(item => item.id === projectId) && projects[0]) setProjectId(projects[0].id) }, [projects, projectId])
  useEffect(() => {
    let live = true
    if (!project) { setRounds([]); return }
    setLoading(true); setError('')
    api.getReviewRounds(project.id).then(result => { if (live) setRounds(result) }).catch(() => { if (live) setError('İnceleme turları yüklenemedi.') }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [project?.id])

  const createRound = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!project) return
    setSaving(true); setError(''); setNotice('')
    try { setRounds(await api.createReviewRound({ projectId: project.id, title, deliverableUrl: url, dueDate })); setTitle(''); setUrl(''); setDueDate(localDateAfter(3)); setNotice('Yeni müşteri inceleme turu oluşturuldu.') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'İnceleme turu oluşturulamadı.') }
    finally { setSaving(false) }
  }
  const transition = async () => {
    if (!project || !activeDecision) return
    setSaving(true); setError(''); setNotice('')
    try { setRounds(await api.transitionReviewRound(project.id, activeDecision.id, activeDecision.status, decisionNote)); setActiveDecision(null); setDecisionNote(''); setNotice(`İnceleme durumu “${activeDecision.status}” olarak kaydedildi.`) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Karar kaydedilemedi.') }
    finally { setSaving(false) }
  }

  return <div className="page-content review-page">
    <section className="review-hero"><div><span className="review-kicker"><Sparkles size={13}/> YARATICI İŞ BİRLİĞİ</span><h1>İyi fikir, net<br/><em>bir onay süreci.</em></h1><p>Müşteriye giden her teslimi, karar tarihini ve revizyon notunu proje içinde düzenli tut.</p></div><div className="review-hero-art"><span><Send size={26}/></span><i/><b/></div></section>
    <section className="review-project panel"><div className="review-project-mark"><ClipboardCheck size={16}/></div><label htmlFor="review-project">Proje</label><select id="review-project" value={projectId} onChange={event => { setProjectId(event.target.value); setActiveDecision(null); setError(''); setNotice('') }} disabled={!projects.length}>{projects.map(item => <option key={item.id} value={item.id}>{item.name} · {item.client}</option>)}</select><span><History size={13}/>{rounds.length} inceleme turu</span></section>
    {error && <div className="review-message error" role="alert">{error}</div>}{notice && !error && <div className="review-message" role="status">{notice}</div>}
    <section className="review-stats">{counts.map(({ status, count }) => { const Icon = statusIcon(status); return <button type="button" key={status} className={`review-stat ${filter === status ? 'active' : ''}`} onClick={() => setFilter(filter === status ? 'Tümü' : status)}><span className={`review-stat-icon ${statusStyle(status)}`}><Icon size={15}/></span><b>{count.toString().padStart(2, '0')}</b><small>{status}</small></button> })}</section>
    <section className="review-create panel"><div className="review-create-heading"><div><span className="eyebrow">YENİ GERİ BİLDİRİM DÖNGÜSÜ</span><h2>Müşteriye teslim gönder</h2><p>Tur başlat, dosyayı ve beklentiyi aynı yerde tut.</p></div><span><FilePlus2 size={17}/></span></div><form onSubmit={event => void createRound(event)}><label>İnceleme başlığı<input value={title} onChange={event => setTitle(event.target.value)} placeholder="Örn. Marka kimliği · İlk sunum" minLength={4} maxLength={90} required/></label><label>Teslim bağlantısı <small>(incelemeyi başlatmak için gerekli)</small><input type="url" value={url} onChange={event => setUrl(event.target.value)} placeholder="https://..."/></label><label>Geri bildirim son tarihi<input type="date" value={dueDate} min={localDateAfter(0)} onChange={event => setDueDate(event.target.value)} required/></label><button className="button button-primary" type="submit" disabled={saving || !project}>{saving ? <LoaderCircle size={14} className="spin"/> : <FilePlus2 size={14}/>} İnceleme turu oluştur</button></form></section>
    <div className="review-list-heading"><div><span className="eyebrow">PROJE KAYDI</span><h2>İnceleme turları</h2></div><div className="review-filter">{(['Tümü', ...reviewStatuses] as Array<ReviewStatus | 'Tümü'>).map(status => <button type="button" key={status} className={filter === status ? 'active' : ''} onClick={() => setFilter(status)}>{status}</button>)}</div></div>
    {loading ? <div className="panel review-empty"><LoaderCircle size={18} className="spin"/> İnceleme geçmişi yükleniyor</div> : visible.length ? <div className="review-round-list">{visible.map(round => { const Icon = statusIcon(round.status); const due = reviewDueLabel(round.dueDate); return <article className="review-round panel" key={round.id}><div className="review-round-top"><span className={`review-status ${statusStyle(round.status)}`}><Icon size={12}/>{round.status}</span><span className={`review-due ${due.urgency}`}><CalendarDays size={12}/>{formatDate(round.dueDate)} · {due.label}</span></div><h3>{round.title}</h3><div className="review-round-meta">{round.deliverableUrl ? <a href={round.deliverableUrl} target="_blank" rel="noreferrer">Teslim dosyasını aç <ExternalLink size={12}/></a> : <span className="review-no-link">İnceleme bağlantısı henüz eklenmedi</span>}<span>Oluşturuldu {new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short'}).format(new Date(round.createdAt))}</span></div>
      {round.note && <div className={`review-last-note ${round.status === 'Revizyon istendi' ? 'revision' : ''}`}><MessageSquareText size={13}/><p><b>{round.status === 'Revizyon istendi' ? 'Revizyon notu' : 'Karar notu'}</b>{round.note}</p></div>}
      {activeDecision?.id === round.id && <div className="review-decision-editor"><label htmlFor={`decision-${round.id}`}>{activeDecision.status === 'Revizyon istendi' ? 'Nelerin değişmesi gerektiğini yaz' : 'Karar notu · isteğe bağlı'}</label><textarea id={`decision-${round.id}`} rows={2} value={decisionNote} onChange={event => setDecisionNote(event.target.value)} maxLength={500} placeholder="Kararı ve sonraki adımı kısaca açıkla"/><div><small>{decisionNote.length}/500</small><button type="button" className="button button-primary" onClick={() => void transition()} disabled={saving}>{saving ? <LoaderCircle size={13} className="spin"/> : <Check size={13}/>} Kararı kaydet</button><button type="button" className="button button-quiet" onClick={() => { setActiveDecision(null); setDecisionNote('') }}>Vazgeç</button></div></div>}
      {activeDecision?.id !== round.id && <div className="review-round-actions">{round.status === 'Taslak' && <button type="button" className="button button-primary" onClick={() => { setError(''); setActiveDecision({id:round.id,status:'İncelemede'});setDecisionNote('') }}><Send size={13}/> İncelemeye gönder</button>}{round.status === 'İncelemede' && <><button type="button" className="button button-primary" onClick={() => { setError(''); setActiveDecision({id:round.id,status:'Onaylandı'});setDecisionNote('') }}><Check size={13}/> Onaylandı</button><button type="button" className="button button-quiet review-revision-action" onClick={() => { setError(''); setActiveDecision({id:round.id,status:'Revizyon istendi'});setDecisionNote('') }}><MessageSquareText size={13}/> Revizyon iste</button></>}{round.status === 'Revizyon istendi' && <button type="button" className="button button-primary" onClick={() => { setError(''); setActiveDecision({id:round.id,status:'İncelemede'});setDecisionNote('') }}><ArrowRight size={13}/> Yeni sürümü tekrar gönder</button>}{round.status === 'Onaylandı' && <span className="review-closed"><CheckCircle2 size={14}/> Bu teslim onaylandı</span>}</div>}
      <details className="review-activity"><summary><History size={12}/> Karar geçmişi <span>{round.activity.length}</span></summary><div>{round.activity.slice().reverse().map(activity => <p key={activity.id}><i className={statusStyle(activity.to)}/><span><b>{activity.from ? `${activity.from} → ${activity.to}` : 'İnceleme turu oluşturuldu'}</b>{activity.note && <small>{activity.note}</small>}<time>{new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(activity.at))}</time></span></p>)}</div></details>
    </article> })}</div> : <div className="panel review-empty"><span><ClipboardCheck size={22}/></span><b>{filter === 'Tümü' ? 'Henüz bir inceleme turu yok.' : `${filter} durumunda tur bulunmuyor.`}</b><p>Yukarıdan ilk teslimini ekle; onaylar ve revizyon kararları burada biriksin.</p></div>}
  </div>
}
