import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { Check, CheckCheck, Circle, ClipboardCheck, LoaderCircle, Plus, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { api } from './api'
import type { Project } from './types'
import { getQualityProgress, qualityCategories, validateQualityCheck, type QualityCategory, type QualityCheck } from './qaUtils'

export function QualityStudio({ projects }: { projects: Project[] }) {
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '')
  const [checks, setChecks] = useState<QualityCheck[]>([])
  const [category, setCategory] = useState<QualityCategory | 'Tümü'>('Tümü')
  const [draftCategory, setDraftCategory] = useState<QualityCategory>('Teslim')
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const project = projects.find(item => item.id === projectId)
  const progress = useMemo(() => getQualityProgress(checks), [checks])
  const visible = useMemo(() => checks.filter(check => category === 'Tümü' || check.category === category), [checks, category])
  const categoryCounts = useMemo(() => qualityCategories.map(item => ({ name: item, total: checks.filter(check => check.category === item).length, done: checks.filter(check => check.category === item && check.completed).length })), [checks])

  useEffect(() => { if (!projects.some(item => item.id === projectId) && projects[0]) setProjectId(projects[0].id) }, [projects, projectId])
  useEffect(() => {
    let live = true
    if (!project) { setChecks([]); return }
    setLoading(true); setError('')
    api.getQualityChecks(project.id).then(result => { if (live) setChecks(result) }).catch(() => { if (live) setError('Kontrol listesi yüklenemedi. Yeniden deneyebilirsin.') }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [project?.id])

  const changeCheck = async (id: string) => {
    if (!project) return
    setSaving(true); setNotice('')
    try { setChecks(await api.toggleQualityCheck(project.id, id)); setError(''); setNotice('Kontrol listesi güncellendi.') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Değişiklik kaydedilemedi.') }
    finally { setSaving(false) }
  }
  const addCheck = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const validation = validateQualityCheck({ title })
    if (validation) { setError(validation); setNotice(''); return }
    if (!project) return
    setSaving(true); setError(''); setNotice('')
    try { setChecks(await api.addQualityCheck({ projectId: project.id, title, category: draftCategory })); setTitle(''); setCategory('Tümü'); setNotice('Özel kontrol maddesi eklendi.') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Madde eklenemedi.') }
    finally { setSaving(false) }
  }
  const deleteCheck = async (id: string) => {
    if (!project) return
    setSaving(true)
    try { setChecks(await api.deleteQualityCheck(project.id, id)); setNotice('Özel kontrol maddesi silindi.') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Madde silinemedi.') }
    finally { setSaving(false) }
  }

  return <div className="page-content quality-page">
    <section className="quality-hero"><div className="quality-hero-copy"><span className="quality-kicker"><Sparkles size={13}/> SON BAKIŞ, GÜÇLÜ TESLİM</span><h1>İçine sinen işi<br/><em>güvenle teslim et.</em></h1><p>Her projede marka uyumundan erişilebilirliğe kadar önemli noktaları birlikte gözden geçir.</p></div><div className="quality-seal" style={{ '--quality-progress': `${progress.percent}%` } as CSSProperties}><div><ShieldCheck size={24}/><b>{progress.percent}%</b><small>hazır</small></div></div></section>
    <section className="quality-project-row panel"><div className="quality-project-icon"><ClipboardCheck size={16}/></div><label htmlFor="quality-project">Kontrol edilen proje</label><select id="quality-project" value={projectId} onChange={event => { setProjectId(event.target.value); setNotice(''); setError('') }} disabled={!projects.length}>{projects.map(item => <option key={item.id} value={item.id}>{item.name} · {item.client}</option>)}</select><span className="quality-save-state" aria-live="polite">{saving ? <><LoaderCircle size={12} className="spin"/> Kaydediliyor</> : <><Check size={12}/> Otomatik kaydedilir</>}</span></section>
    {error && <div className="quality-message error" role="alert">{error}</div>}{notice && !error && <div className="quality-message" role="status">{notice}</div>}
    <section className="quality-overview"><article className="quality-overview-card"><span className="quality-overview-icon"><CheckCheck size={16}/></span><div><b>{progress.completed}<small> / {progress.total}</small></b><span>Tamamlanan kontrol</span></div></article><article className="quality-overview-card"><span className="quality-overview-icon open"><Circle size={15}/></span><div><b>{progress.remaining}</b><span>Kalan kontrol</span></div></article><article className="quality-overview-card"><span className="quality-overview-icon"><ShieldCheck size={16}/></span><div><b>{progress.percent === 100 ? 'Hazır' : 'Devam ediyor'}</b><span>Teslim durumu</span></div></article></section>
    <div className="quality-layout"><section className="quality-checklist panel"><div className="quality-section-head"><div><span className="eyebrow">PROJEYE ÖZEL GÖZDEN GEÇİRME</span><h2>Kalite kontrol listesi</h2></div><span>{visible.length} madde</span></div><div className="quality-categories">{[['Tümü', checks.length, progress.completed] as const, ...categoryCounts.map(item => [item.name, item.total, item.done] as const)].map(([name, total, done]) => <button type="button" key={name} className={category === name ? 'active' : ''} onClick={() => setCategory(name as QualityCategory | 'Tümü')}>{name}<span>{done}/{total}</span></button>)}</div>
      {loading ? <div className="quality-loading"><LoaderCircle className="spin" size={18}/> Liste hazırlanıyor</div> : visible.length ? <div className="quality-check-list">{visible.map(check => <article className={`quality-check ${check.completed ? 'completed' : ''}`} key={check.id}><button type="button" className="quality-toggle" aria-label={`${check.completed ? 'Tamamlandı işaretini kaldır' : 'Tamamlandı olarak işaretle'}: ${check.title}`} aria-pressed={check.completed} onClick={() => void changeCheck(check.id)} disabled={saving}>{check.completed ? <Check size={15}/> : <Circle size={15}/>}</button><div className="quality-check-copy"><b>{check.title}</b><span>{check.category}{check.custom && <i>Özel madde</i>}</span></div>{check.custom && <button type="button" className="quality-delete" aria-label={`Sil: ${check.title}`} onClick={() => void deleteCheck(check.id)} disabled={saving}><Trash2 size={14}/></button>}</article>)}</div> : <div className="quality-no-results">Bu kategoride kontrol maddesi bulunmuyor.</div>}
      <div className="quality-progress"><div><span>Genel ilerleme</span><b>{progress.completed} / {progress.total}</b></div><div className="quality-progress-track"><span style={{ width: `${progress.percent}%` }}/></div></div>
    </section><aside className="quality-side"><form className="quality-add panel" onSubmit={event => void addCheck(event)}><div className="quality-section-head"><div><span className="eyebrow">KENDİ KONTROLÜN</span><h2>Madde ekle</h2></div><span className="quality-add-icon"><Plus size={15}/></span></div><label htmlFor="quality-title">Kontrol maddesi</label><input id="quality-title" value={title} onChange={event => setTitle(event.target.value)} placeholder="Örn. Sunum kapağı onaylandı" minLength={5} maxLength={100} required/><div className="quality-char-count">{title.trim().length}/100 · En az 5 karakter</div><label htmlFor="quality-category">Kategori</label><select id="quality-category" value={draftCategory} onChange={event => setDraftCategory(event.target.value as QualityCategory)}>{qualityCategories.map(item => <option key={item} value={item}>{item}</option>)}</select><button className="button button-primary quality-add-button" type="submit" disabled={saving || !project}><Plus size={14}/> Kontrol ekle</button></form><div className="quality-category-guide panel"><div className="eyebrow">KONTROL ALANLARI</div><h3>İyi iş, iyi teslim.</h3><p>Kontroller teslim sorumluluğunu netleştirsin ve son dakika sürprizlerini azaltsın.</p><div>{categoryCounts.map(item => <button type="button" key={item.name} onClick={() => setCategory(item.name)}><span><i className={`quality-dot color-${item.name.replace(/ı|İ/g, 'i').toLowerCase()}`}/>{item.name}</span><b>{item.done}/{item.total}</b></button>)}</div></div></aside></div>
  </div>
}
