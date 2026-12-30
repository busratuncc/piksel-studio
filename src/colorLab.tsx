import { useEffect, useState } from 'react'
import { Check, CheckCircle2, ClipboardCopy, Download, Eye, LoaderCircle, Palette, Pipette, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react'
import { api } from './api'
import { contrastRatio, parseHexColor, suggestTextColor } from './contrastUtils'
import type { Project } from './types'
import { ColorVisionPreview } from './ColorVisionPreview'

const DEFAULT_BACKGROUND = '#F4F1E8'
const DEFAULT_TEXT = '#30352D'
const normalizeHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : null
type ColorToken = { name: string; value: string }
const makeTokens = (background: string, foreground: string, colors: string[]): ColorToken[] => {
  const tokens: ColorToken[] = [{ name: 'color-surface', value: background }, { name: 'color-text', value: foreground }]
  const remaining = [...new Set(colors.map(color => color.toUpperCase()))].filter(color => color !== background && color !== foreground)
  remaining.forEach((value, index) => tokens.push({ name: `color-brand-${String(index + 1).padStart(2, '0')}`, value }))
  return tokens
}
const cssFromTokens = (tokens: ColorToken[]) => `:root {\n${tokens.map(token => `  --${token.name}: ${token.value};`).join('\n')}\n}`
const jsonFromTokens = (tokens: ColorToken[]) => JSON.stringify({ colors: Object.fromEntries(tokens.map(token => [token.name, token.value])) }, null, 2)

export function ColorLab({ projects, notify }: { projects: Project[]; notify: (message: string, type?: 'success' | 'error') => void }) {
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '')
  const [background, setBackground] = useState(DEFAULT_BACKGROUND)
  const [textColor, setTextColor] = useState(DEFAULT_TEXT)
  const [palette, setPalette] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  useEffect(() => { if (!projects.some(project => project.id === projectId)) setProjectId(projects[0]?.id ?? '') }, [projects, projectId])
  useEffect(() => {
    let active = true
    if (!projectId) { setPalette([]); return }
    setLoading(true); setSaved(false)
    api.getBrandMemory(projectId).then(memory => {
      if (!active) return
      const colors = (memory?.palette ?? []).map(normalizeHex).filter((color): color is string => Boolean(color))
      setPalette(colors)
      setBackground(colors[0] ?? DEFAULT_BACKGROUND)
      setTextColor(colors[1] ?? suggestTextColor(colors[0] ?? DEFAULT_BACKGROUND))
    }).catch(() => { if (active) notify('Proje renkleri yüklenemedi.', 'error') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [projectId, notify])
  const project = projects.find(item => item.id === projectId)
  const ratio = contrastRatio(background, textColor) ?? 1
  const aaNormal = ratio >= 4.5; const aaLarge = ratio >= 3; const aaaNormal = ratio >= 7
  const tokens = makeTokens(background, textColor, palette)
  const cssTokens = cssFromTokens(tokens)
  const jsonTokens = jsonFromTokens(tokens)
  const setBackgroundHex = (value: string) => { const hex = normalizeHex(value); if (hex) { setBackground(hex); setSaved(false) } }
  const setTextHex = (value: string) => { const hex = normalizeHex(value); if (hex) { setTextColor(hex); setSaved(false) } }
  const savePair = async () => {
    if (!projectId || !parseHexColor(background) || !parseHexColor(textColor)) return
    setSaving(true)
    try {
      const current = await api.getBrandMemory(projectId)
      const paletteColors = [background, textColor, ...(current?.palette ?? []).filter(color => ![background, textColor].includes(color.toUpperCase()))]
      await api.saveBrandMemory({ projectId, promise: current?.promise ?? '', voiceWords: current?.voiceWords ?? [], avoidWords: current?.avoidWords ?? [], palette: [...new Set(paletteColors)] })
      setPalette([...new Set(paletteColors)]); setSaved(true); notify('Bu renk eşleşmesi proje marka hafızasına kaydedildi.')
    } catch { notify('Renk eşleşmesi kaydedilemedi. Tekrar deneyebilirsin.', 'error') }
    finally { setSaving(false) }
  }
  const copyTokens = async () => { try { await navigator.clipboard.writeText(cssTokens); setCopied(true); window.setTimeout(() => setCopied(false), 2200); notify('CSS renk değişkenleri panoya kopyalandı.') } catch { notify('Panoya kopyalanamadı. CSS çıktısını seçip kopyalayabilirsin.', 'error') } }
  const downloadTokens = (content: string, extension: 'css' | 'json', mime: string) => {
    const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${project?.name.toLocaleLowerCase('tr-TR').replace(/[^a-z0-9]+/g, '-') ?? 'piksel'}-renk-tokenlari.${extension}`; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <div className="page-content color-lab-page">
    <section className="color-lab-hero"><div><span className="color-lab-kicker"><Eye size={14}/> ERİŞİLEBİLİR GÖRSEL TASARIM</span><h1>Renk iyi görünür.<br/><em>Metin de okunur.</em></h1><p>Proje paletini dene, metin ve arka plan kontrastını ölç, kullanılabilir kombinasyonu marka hafızana ekle.</p></div><div className="color-lab-hero-mark"><span/><span/><span/><Palette size={25}/></div></section>
    <div className="color-lab-project"><label htmlFor="color-project">Proje</label><select id="color-project" value={projectId} onChange={event => setProjectId(event.target.value)} disabled={!projects.length}><option value="">Proje seç</option>{projects.map(item => <option value={item.id} key={item.id}>{item.name} · {item.client}</option>)}</select><span>{project?.category ?? '—'}</span></div>
    {project ? <div className="color-lab-layout"><section className="panel color-lab-controls"><div className="color-lab-panel-title"><span><Pipette size={16}/></span><div><div className="eyebrow">EŞLEŞMEYİ AYARLA</div><h2>Renk seçimi</h2></div></div>
      <label className="color-control-row"><span><i className="color-role-dot bg-dot"/>Arka plan</span><div><input aria-label="Arka plan rengi" type="color" value={background} onChange={event => setBackgroundHex(event.target.value)}/><input aria-label="Arka plan HEX kodu" value={background} maxLength={7} onChange={event => setBackgroundHex(event.target.value)} /></div></label>
      <label className="color-control-row"><span><i className="color-role-dot text-dot"/>Metin</span><div><input aria-label="Metin rengi" type="color" value={textColor} onChange={event => setTextHex(event.target.value)}/><input aria-label="Metin HEX kodu" value={textColor} maxLength={7} onChange={event => setTextHex(event.target.value)} /></div></label>
      <div className="color-palette-select"><div className="eyebrow">PROJE MARKA PALETİ</div>{loading ? <span className="color-palette-loading"><LoaderCircle className="spin" size={14}/> Renkler yükleniyor</span> : palette.length ? <div>{palette.map(color=><div className="color-swatch-row" key={color}><span style={{backgroundColor:color}}/><b>{color}</b><button type="button" onClick={()=>setBackgroundHex(color)}>Arka plan</button><button type="button" onClick={()=>setTextHex(color)}>Metin</button></div>)}</div> : <p>Bu projenin marka hafızasında renk paleti henüz yok. Renkleri aşağıdaki örnekten seçebilir veya kendin girebilirsin.</p>}</div>
      <div className="color-preset-row"><span>Örnek palet</span>{['#F4F1E8','#30352D','#E2B879','#6A7D67','#C0644B'].map(color=><button type="button" key={color} aria-label={`${color} arka plan rengini seç`} title={color} style={{backgroundColor:color}} onClick={()=>setBackgroundHex(color)}/>)}</div>
      <button className="button button-primary color-save-button" type="button" onClick={()=>void savePair()} disabled={saving || !projectId || loading}>{saving?<LoaderCircle className="spin" size={15}/>:saved?<Check size={15}/>:<ShieldCheck size={15}/>} {saved?'Palete kaydedildi':'Eşleşmeyi marka hafızasına kaydet'}</button>
    </section>
    <section className="color-lab-preview-column"><article className="panel color-sample-card"><div className="color-sample-top"><div><div className="eyebrow">CANLI ÖNİZLEME · {project.name.toLocaleUpperCase('tr-TR')}</div><span className={`color-contrast-state ${aaNormal?'pass':'fail'}`}>{aaNormal?<CheckCircle2 size={13}/>:<RefreshCw size={13}/>} {aaNormal?'Metin okunabilir':'Kontrastı artır'}</span></div><div className="color-ratio"><b>{ratio.toFixed(2)}:1</b><span>kontrast oranı</span></div></div><div className="color-live-preview" style={{backgroundColor:background,color:textColor}}><span className="color-preview-eyebrow" style={{color:textColor}}>PIKSEL STUDIO · {project.category.toLocaleUpperCase('tr-TR')}</span><h2 style={{color:textColor}}>İyi fikirler,<br/><em style={{color:textColor}}>iyi hissettirir.</em></h2><p style={{color:textColor}}>Renkler ve tipografi, herkesin okuyabileceği bir deneyime dönüşsün.</p><button style={{backgroundColor:textColor,color:background}}>Projeyi keşfet <span>↗</span></button></div></article>
      <ColorVisionPreview background={background} textColor={textColor} palette={palette}/><article className="panel contrast-report"><div className="contrast-report-head"><div><div className="eyebrow">WCAG 2.2 KONTRAST KONTROLÜ</div><h3>Erişilebilirlik ölçümü</h3></div><span className="contrast-ratio-pill">{ratio.toFixed(2)} : 1</span></div><div className="contrast-level-list"><div className={aaNormal?'is-pass':'is-fail'}><span>{aaNormal?<CheckCircle2 size={14}/>:<RefreshCw size={13}/>} AA · Normal metin</span><b>{aaNormal?'Geçti':'Yetersiz'} <small>4.5:1</small></b></div><div className={aaLarge?'is-pass':'is-fail'}><span>{aaLarge?<CheckCircle2 size={14}/>:<RefreshCw size={13}/>} AA · Büyük metin</span><b>{aaLarge?'Geçti':'Yetersiz'} <small>3:1</small></b></div><div className={aaaNormal?'is-pass':'is-fail'}><span>{aaaNormal?<CheckCircle2 size={14}/>:<RefreshCw size={13}/>} AAA · Normal metin</span><b>{aaaNormal?'Geçti':'Yetersiz'} <small>7:1</small></b></div></div><div className="contrast-recommendation"><span><Sparkles size={14}/></span><div><b>Bu arka plan için okunaklı öneri</b><p>{suggestTextColor(background)} metin rengiyle <strong>{(contrastRatio(background,suggestTextColor(background))??0).toFixed(2)}:1</strong> oran elde edersin.</p></div><button type="button" onClick={()=>setTextHex(suggestTextColor(background))}>Uygula</button></div><p className="contrast-method-note">Hesaplama WCAG bağıl parlaklık formülünü kullanır. Büyük metin 18 pt veya 14 pt kalın ve üstü olarak değerlendirilir.</p></article>
      <article className="panel token-export-card"><div className="token-export-head"><div><div className="eyebrow">GELİŞTİRİCİYE TESLİM</div><h3>Tasarım tokenları</h3><p>Bu projede seçilen renkleri CSS ve JSON olarak kullan.</p></div><span>{tokens.length} renk</span></div><div className="token-export-list">{tokens.map(token=><div key={token.name}><i style={{backgroundColor:token.value}}/><code>--{token.name}</code><b>{token.value}</b></div>)}</div><pre className="token-css-preview"><code>{cssTokens}</code></pre><div className="token-export-actions"><button type="button" className="button button-quiet" onClick={()=>void copyTokens()}>{copied?<Check size={13}/>:<ClipboardCopy size={13}/>} {copied?'Kopyalandı':'CSS kopyala'}</button><button type="button" className="button button-quiet" onClick={()=>downloadTokens(cssTokens,'css','text/css')}><Download size={13}/> CSS indir</button><button type="button" className="button button-primary" onClick={()=>downloadTokens(jsonTokens,'json','application/json')}><Download size={13}/> JSON indir</button></div></article>
    </section></div> : <div className="panel color-empty"><Palette size={22}/><b>Önce bir proje oluştur</b><span>Proje paletini analiz etmek için bir proje seç.</span></div>}
  </div>
}
