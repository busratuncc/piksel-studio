import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, ImagePlus, LoaderCircle, Plus, Save, Trash2 } from 'lucide-react'
import { api } from './api'
import type { Project } from './types'
import { assetCrop, assetPresets, assetRecipeSignature, newAssetVariant, validVariantSize, validateAssetRecipe, type AssetRecipe, type AssetVariant } from './assetStudio'
import { usePreferences } from './preferences'
import './assetStudio.css'

type Source = { image: HTMLImageElement; url: string; name: string; hash: string }
const defaults = () => assetPresets.slice(0, 3).map((preset, i) => newAssetVariant(preset, 'preset-' + i))

function draw(canvas: HTMLCanvasElement, image: HTMLImageElement, variant: AssetVariant, preview: boolean) {
  if (!validVariantSize(variant.width, variant.height)) return false
  const crop = assetCrop(image.naturalWidth, image.naturalHeight, variant)
  if (!crop) return false
  const scale = preview ? Math.min(1, 480 / Math.max(variant.width, variant.height)) : 1
  canvas.width = Math.max(1, Math.round(variant.width * scale))
  canvas.height = Math.max(1, Math.round(variant.height * scale))
  const context = canvas.getContext('2d')
  if (!context) return false
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height)
  return true
}

export function AssetStudioPage({ onSaved, notify }: {
  onSaved: () => Promise<void>; notify: (message: string, type?: 'success' | 'error') => void
}) {
  const { id = '' } = useParams()
  const en = usePreferences().language === 'en'
  const [project, setProject] = useState<Project>()
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [file, setFile] = useState<File>()
  const [source, setSource] = useState<Source>()
  const [reading, setReading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [variants, setVariants] = useState<AssetVariant[]>(defaults)
  const [selected, setSelected] = useState('preset-0')
  const [guide, setGuide] = useState(true)
  const canvas = useRef<HTMLCanvasElement>(null)
  const active = variants.find(item => item.id === selected)
  useEffect(() => {
    let live = true
    setLoading(true); setFailed(false); setProject(undefined); setFile(undefined); setSource(undefined); setError('')
    api.getProject(id).then(found => {
      if (!live) return
      if (!found) { setFailed(true); return }
      setProject(found)
      const next = found.assetRecipe?.variants ?? defaults()
      setVariants(next); setSelected(next[0].id)
    }).catch(() => { if (live) setFailed(true) }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id])
  useEffect(() => {
    let live = true
    let url = ''
    setSource(undefined); setReading(false)
    if (!file) return
    const load = async () => {
      setReading(true); setError('')
      try {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) throw new Error(en ? 'Choose a PNG, JPEG or WebP up to 20 MB.' : 'En fazla 20 MB boyutunda PNG, JPEG veya WebP seç.')
        if (!crypto.subtle) throw new Error(en ? 'HTTPS or localhost is required.' : 'HTTPS veya localhost gerekli.')
        const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
        if (!live) return
        url = URL.createObjectURL(file)
        const image = new Image()
        image.src = url
        await image.decode()
        if (!live) return
        if (image.naturalWidth * image.naturalHeight > 50_000_000) throw new Error(en ? 'Source exceeds 50 megapixels.' : 'Kaynak görsel 50 megapikseli aşıyor.')
        const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
        setSource({ image, url, name: file.name, hash })
      } catch (reason) { if (live) setError(reason instanceof Error ? reason.message : (en ? 'Image could not be read.' : 'Görsel okunamadı.')) }
      finally { if (live) setReading(false) }
    }
    void load()
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [file, en])
  useEffect(() => {
    if (canvas.current && source && active) draw(canvas.current, source.image, active, true)
  }, [source, active])
  const update = (patch: Partial<AssetVariant>) => setVariants(current => current.map(item => item.id === selected ? { ...item, ...patch } : item))
  const add = () => {
    if (variants.length >= 8) return
    const next = newAssetVariant({ name: en ? 'Custom' : 'Özel', width: 1080, height: 1080 }, crypto.randomUUID())
    setVariants(current => [...current, next]); setSelected(next.id)
  }
  const remove = () => {
    if (variants.length <= 1) return
    const next = variants.filter(item => item.id !== selected)
    setVariants(next); setSelected(next[0].id)
  }
  const save = async () => {
    if (!source || !project) return
    const recipe: AssetRecipe = { sourceName: source.name, sourceHash: source.hash, variants, updatedAt: new Date().toISOString() }
    if (!validateAssetRecipe(recipe)) { setError(en ? 'Check names and dimensions.' : 'Adları ve boyutları kontrol et.'); return }
    if (project.assetRecipe && project.assetRecipe.sourceHash !== source.hash &&
      !window.confirm(en ? 'Replace the saved source fingerprint with this image?' : 'Kayıtlı kaynak parmak izi bu görselle değiştirilsin mi?')) return
    setSaving(true); setError('')
    try {
      const next = await api.saveAssetRecipe(id, recipe, assetRecipeSignature(project.assetRecipe))
      setProject(next); notify(en ? 'Asset recipe saved.' : 'Görsel reçetesi kaydedildi.')
      void onSaved().catch(() => notify(en ? 'Project list could not refresh.' : 'Proje listesi yenilenemedi.', 'error'))
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Kaydedilemedi.') }
    finally { setSaving(false) }
  }
  const download = () => {
    if (!source || !active) return
    try {
      const output = document.createElement('canvas')
      if (!draw(output, source.image, active, false)) throw new Error(en ? 'Invalid output dimensions.' : 'Çıktı boyutları geçersiz.')
      output.toBlob(blob => {
        if (!blob) { setError(en ? 'PNG export failed.' : 'PNG oluşturulamadı.'); return }
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a'); link.href = url; link.download = 'asset-' + active.width + 'x' + active.height + '.png'; link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }, 'image/png')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'PNG oluşturulamadı.') }
  }
  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={22}/></div>
  if (failed || !project) return <div className="page-content" role="alert">{en ? 'Project could not be loaded.' : 'Proje yüklenemedi.'}</div>
  const crop = source && active ? assetCrop(source.image.naturalWidth, source.image.naturalHeight, active) : null
  const sizeValid = !!active && validVariantSize(active.width, active.height)
  return <main className="page-content asset-studio">
    <Link className="back-link" to={'/projects/' + encodeURIComponent(id)}><ArrowLeft size={16}/> {en ? 'Back to project' : 'Projeye dön'} · {project.name}</Link>
    <header className="asset-hero"><span><ImagePlus size={24}/></span><div><div className="eyebrow">PIKSEL STUDIO</div>
      <h1>{en ? 'Asset studio' : 'Görsel Varyant Stüdyosu'}</h1><p>{en ? 'Prepare multiple crops from one local image.' : 'Tek bir yerel görselden farklı boyutlarda çıktılar hazırla.'}</p></div></header>
    <section className="panel asset-panel"><h2>{en ? 'Source image' : 'Kaynak görsel'}</h2>
      <label className="asset-file">{en ? 'Choose image' : 'Görsel seç'}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={saving} onChange={event => { setFile(event.target.files?.[0]); event.target.value = '' }}/></label>
      <small>{en ? 'PNG, JPEG or WebP up to 20 MB. The filename, fingerprint and crop settings are saved to the project.' : 'PNG, JPEG veya WebP, en fazla 20 MB. Projeye dosya adı, parmak izi ve kırpma ayarları kaydedilir.'}</small>
      {project.assetRecipe && <p>{en ? 'Saved source' : 'Kayıtlı kaynak'} · {project.assetRecipe.sourceName}</p>}
      {reading && <p role="status"><LoaderCircle className="spin" size={16}/> {en ? 'Reading image…' : 'Görsel okunuyor…'}</p>}
      {source && <p role="status">{source.name} · {source.image.naturalWidth} × {source.image.naturalHeight}
        {project.assetRecipe && project.assetRecipe.sourceHash !== source.hash && <b> · {en ? 'Source differs from saved image' : 'Kayıtlı kaynaktan farklı'}</b>}</p>}
    </section>
    {error && <p className="storyboard-error" role="alert">{error}</p>}
    <section className="panel asset-panel"><div className="asset-head"><h2>{en ? 'Output variants' : 'Çıktı varyantları'}</h2>
      <button className="button button-quiet" disabled={variants.length >= 8 || saving} onClick={add}><Plus size={14}/> {en ? 'Add custom' : 'Özel ekle'}</button></div>
      <div className="asset-tabs">{variants.map(item => <button key={item.id} aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>{item.name} · {item.width}×{item.height}</button>)}</div>
      {active && <div className="asset-layout"><fieldset className="asset-fields" disabled={saving}>
        <label>{en ? 'Name' : 'Ad'}<input maxLength={80} value={active.name} onChange={event => update({ name: event.target.value })}/></label>
        <div className="asset-size"><label>{en ? 'Width' : 'Genişlik'}<input type="number" min={64} max={4096} value={active.width} onChange={event => update({ width: Number(event.target.value) })}/></label>
          <label>{en ? 'Height' : 'Yükseklik'}<input type="number" min={64} max={4096} value={active.height} onChange={event => update({ height: Number(event.target.value) })}/></label></div>
        <label>{en ? 'Horizontal focus' : 'Yatay odak'}<input type="range" min={0} max={1} step={0.01} value={active.x} onChange={event => update({ x: Number(event.target.value) })}/></label>
        <label>{en ? 'Vertical focus' : 'Dikey odak'}<input type="range" min={0} max={1} step={0.01} value={active.y} onChange={event => update({ y: Number(event.target.value) })}/></label>
        <label>{en ? 'Zoom' : 'Yakınlaştırma'} · {active.zoom.toFixed(2)}×<input type="range" min={1} max={3} step={0.05} value={active.zoom} onChange={event => update({ zoom: Number(event.target.value) })}/></label>
        <button className="button button-quiet" disabled={variants.length <= 1} onClick={remove}><Trash2 size={14}/> {en ? 'Remove variant' : 'Varyantı kaldır'}</button>
      </fieldset>
      <div className="asset-previews">
        {source && crop && <>
          <p>{en ? 'Click the source to move the crop focus.' : 'Kırpma odağını taşımak için kaynak görsele dokun.'}</p>
          <div className="asset-source" onPointerDown={event => {
            const rect = event.currentTarget.getBoundingClientRect()
            update({ x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) })
          }}><img src={source.url} alt={en ? 'Source image' : 'Kaynak görsel'} draggable={false}/>
            <span className="asset-crop" style={{ left: (crop.x / source.image.naturalWidth * 100) + '%', top: (crop.y / source.image.naturalHeight * 100) + '%',
              width: (crop.width / source.image.naturalWidth * 100) + '%', height: (crop.height / source.image.naturalHeight * 100) + '%' }}/></div>
          <label className="asset-guide-toggle"><input type="checkbox" checked={guide} onChange={event => setGuide(event.target.checked)}/> {en ? 'Show 10% safe-area guide' : '%10 güvenli alan kılavuzu'}</label>
        </>}
        {source && sizeValid && <div className="asset-output"><canvas ref={canvas}/>{guide && <span/>}</div>}
        {!sizeValid && <p role="alert">{en ? 'Dimensions must be 64–4096 px and at most 16 MP.' : 'Boyutlar 64–4096 px ve en fazla 16 MP olmalı.'}</p>}
      </div></div>}
      <div className="asset-actions"><button className="button button-quiet" disabled={!source || !sizeValid} onClick={download}><Download size={15}/> PNG</button>
        <button className="button button-primary" disabled={!source || saving} onClick={() => void save()}><Save size={15}/> {en ? 'Save recipe' : 'Reçeteyi kaydet'}</button></div>
    </section>
  </main>
}
