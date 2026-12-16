import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowUpRight, Brush, Check, Image, Layers3, LoaderCircle, Palette, Plus, Search, Type, Waves } from 'lucide-react'
import { api } from './api'
import { validateReference, type ReferenceCategory, type ReferenceDraft, type ReferenceItem } from './referenceUtils'
import type { Project } from './types'

const categories: ReferenceCategory[] = ['Renk', 'Tipografi', 'Kompozisyon', 'Doku', 'Hareket']
const categoryIcon = (category: ReferenceCategory) => category === 'Renk' ? <Palette size={13}/> : category === 'Tipografi' ? <Type size={13}/> : category === 'Kompozisyon' ? <Layers3 size={13}/> : category === 'Doku' ? <Brush size={13}/> : <Waves size={13}/>

function ReferenceImage({ item }: { item: ReferenceItem }) {
  const [failed, setFailed] = useState(false)
  return failed ? <div className="reference-image-fallback"><Image size={22}/><span>Görsel açılamadı</span></div> : <img src={item.imageUrl} alt={item.title} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)}/>
}

export function ReferenceBoard({ projects, notify }: { projects: Project[]; notify: (message: string, type?: 'success' | 'error') => void }) {
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '')
  const [items, setItems] = useState<ReferenceItem[]>([])
  const [loading, setLoading] = useState(false)
  const [title, setTitle] = useState(''); const [imageUrl, setImageUrl] = useState(''); const [sourceUrl, setSourceUrl] = useState(''); const [category, setCategory] = useState<ReferenceCategory>('Kompozisyon'); const [reason, setReason] = useState(''); const [tags, setTags] = useState('')
  const [filter, setFilter] = useState<'Tümü' | ReferenceCategory>('Tümü'); const [search, setSearch] = useState(''); const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  useEffect(() => { if (!projects.some(project => project.id === projectId)) setProjectId(projects[0]?.id ?? '') }, [projects, projectId])
  useEffect(() => { let active = true; if (!projectId) { setItems([]); return } setLoading(true); api.getReferences(projectId).then(references => { if (active) setItems(references) }).catch(() => { if (active) notify('Referanslar yüklenemedi.', 'error') }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [projectId, notify])
  const project = projects.find(item => item.id === projectId)
  const visibleItems = useMemo(() => items.filter(item => (filter === 'Tümü' || item.category === filter) && `${item.title} ${item.reason} ${item.tags.join(' ')}`.toLocaleLowerCase('tr-TR').includes(search.toLocaleLowerCase('tr-TR'))), [items, filter, search])
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError('')
    const draft: ReferenceDraft = { projectId, title, imageUrl, sourceUrl, category, reason, tags: tags.split(',').map(tag => tag.trim()).filter(Boolean) }
    const issue = validateReference(draft)
    if (issue) { setError(issue); return }
    setSaving(true)
    try { const item = await api.createReference(draft); setItems(current => [item, ...current]); setTitle(''); setImageUrl(''); setSourceUrl(''); setReason(''); setTags(''); notify('Referans panoya eklendi.') }
    catch { setError('Referans kaydedilemedi. Projeyi ve bağlantıları kontrol et.') }
    finally { setSaving(false) }
  }
  return <div className="page-content reference-page">
    <section className="reference-hero"><div className="reference-hero-copy"><span className="reference-kicker"><Palette size={14}/> PİKSEL GÖRSEL ARAŞTIRMA</span><h1>Gördüğün şeyi<br/><em>neden sevdiğini</em> kaydet.</h1><p>İlham görsellerini proje bağlamında topla. Her referansa bir gerekçe ekle, panonu ekibinle birlikte anlamlı tut.</p><div className="reference-hero-stats"><span>{items.length.toString().padStart(2,'0')} referans</span><span>·</span><span>{project?.name ?? 'Proje seçilmedi'}</span></div></div><div className="reference-hero-stack" aria-hidden="true"><div className="ref-stack-card card-back"><span/><span/></div><div className="ref-stack-card card-mid"><i/><b/></div><div className="ref-stack-card card-front"><span>GÖRSEL<br/>ARAŞTIRMA</span><Palette size={18}/></div></div></section>
    <div className="reference-project-bar"><label htmlFor="reference-project">Proje panosu</label><select id="reference-project" value={projectId} onChange={event => setProjectId(event.target.value)} disabled={!projects.length}><option value="">Proje seç</option>{projects.map(item => <option key={item.id} value={item.id}>{item.name} · {item.client}</option>)}</select><span>{project?.category ?? '—'}</span></div>
    {project ? <div className="reference-layout"><form className="panel reference-form" onSubmit={event => void submit(event)} noValidate><div className="reference-form-heading"><span><Plus size={16}/></span><div><div className="eyebrow">PANONA EKLE</div><h2>Yeni referans</h2><p>Görsel bağlantısını ve fikrini ekle.</p></div></div>
      <div className="form-field"><label htmlFor="reference-title">Referans adı <span>*</span></label><input id="reference-title" value={title} maxLength={80} onChange={event => setTitle(event.target.value)} placeholder="Örn. Doğal ışık ve ham seramik"/></div>
      <div className="form-field"><label htmlFor="reference-image">Görsel URL’si <span>*</span></label><input id="reference-image" type="url" value={imageUrl} onChange={event => setImageUrl(event.target.value)} placeholder="https://..."/><small className="reference-help">Doğrudan görsel bağlantısı ekle. Görsel bu sayfada önizlenir.</small></div>
      <div className="form-field"><label htmlFor="reference-source">Kaynak sayfa <span className="optional">İsteğe bağlı</span></label><input id="reference-source" type="url" value={sourceUrl} onChange={event => setSourceUrl(event.target.value)} placeholder="https://..."/></div>
      <fieldset className="reference-category-picker"><legend>Bu referans neyi anlatıyor?</legend><div>{categories.map(value => <button type="button" key={value} aria-pressed={category === value} className={category === value ? 'selected' : ''} onClick={() => setCategory(value)}>{categoryIcon(value)}{value}</button>)}</div></fieldset>
      <div className="form-field"><label htmlFor="reference-reason">Projeye neden uyuyor? <span>*</span></label><textarea id="reference-reason" value={reason} maxLength={180} rows={3} onChange={event => setReason(event.target.value)} placeholder="Doku, ışık, tipografi veya his olarak neyi örnek alıyoruz?"/><div className="field-foot"><span>En az 10 karakter</span><span>{reason.length}/180</span></div></div>
      <div className="form-field"><label htmlFor="reference-tags">Etiketler <span className="optional">Virgülle ayır</span></label><input id="reference-tags" value={tags} onChange={event => setTags(event.target.value)} placeholder="sıcak, editoryal, minimal"/></div>
      {error && <p className="reference-error" role="alert">{error}</p>}<button className="button button-primary reference-submit" disabled={saving || !projectId}>{saving ? <LoaderCircle className="spin" size={14}/> : <Plus size={14}/>} Panoya kaydet</button><small className="reference-footnote">Referansları kullanırken kaynak ve kullanım haklarını kontrol et.</small>
    </form>
    <section className="reference-canvas"><div className="reference-board-heading"><div><div className="eyebrow">{project.name.toLocaleUpperCase('tr-TR')} · GÖRSEL KEŞİF</div><h2>Referans panosu <span>{items.length}</span></h2><p>Her görsel, bir tasarım kararının izini taşıyor.</p></div></div>
      <div className="reference-toolbar"><div className="reference-search"><Search size={14}/><input aria-label="Referans ara" value={search} onChange={event => setSearch(event.target.value)} placeholder="Başlık, not veya etiket ara"/></div><div className="reference-filters" role="group" aria-label="Kategoriye göre filtrele">{(['Tümü', ...categories] as const).map(value => <button key={value} type="button" className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{value}</button>)}</div></div>
      {loading ? <div className="reference-empty"><LoaderCircle className="spin" size={18}/> Pano yükleniyor</div> : visibleItems.length ? <div className="reference-grid">{visibleItems.map((item, index) => <article className="reference-card" key={item.id}><div className={`reference-thumb reference-thumb-${index%5}`}><ReferenceImage item={item}/><span className="reference-category-badge">{categoryIcon(item.category)}{item.category}</span></div><div className="reference-card-body"><div className="reference-card-title"><h3>{item.title}</h3><time>{new Date(item.createdAt).toLocaleDateString('tr-TR',{day:'numeric',month:'short'})}</time></div><p>{item.reason}</p>{item.tags.length>0&&<div className="reference-tag-list">{item.tags.map(tag=><span key={tag}>#{tag}</span>)}</div>}{item.sourceUrl&&<a className="reference-source-link" href={item.sourceUrl} target="_blank" rel="noreferrer">Kaynak sayfayı aç <ArrowUpRight size={12}/></a>}</div></article>)}</div> : <div className="reference-empty"><span><Image size={22}/></span><b>{search||filter!=='Tümü'?'Bu aramayla eşleşen referans yok.':'Pano henüz boş.'}</b><small>İlk referansını ekle, ardından kategoriler ve etiketlerle bul.</small>{(search||filter!=='Tümü')&&<button type="button" onClick={()=>{setSearch('');setFilter('Tümü')}}><Check size={13}/> Filtreleri temizle</button>}</div>}
    </section></div> : <div className="panel reference-empty"><Image size={22}/><b>Önce bir proje oluştur</b><small>Referanslarını proje bağlamında saklamak için bir proje seç.</small></div>}
  </div>
}
