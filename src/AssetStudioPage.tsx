import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Download, ImagePlus, LoaderCircle, Plus, Save, Trash2 } from 'lucide-react'
import { api } from './api'
import type { Project } from './types'
import { assetCrop, assetPresets, assetRecipeSignature, newAssetVariant, newTextOverlay, validVariantSize, validateAssetRecipe, type AssetRecipe, type AssetVariant, type SubjectRegion } from './assetStudio'
import { assetPreflight, createStoredZip, maxPackageBytes, variantFilename } from './assetPackage'
import { browserOverlayLayout } from './assetTypography'
import { drawAsset } from './assetRender'
import { exportVariantSettings, reviewedShortlist } from './assetReview'
import { VariantReviewPanel } from './VariantReviewPanel'
import { SubjectGuardPanel } from './SubjectGuardPanel'
import { subjectVisibility, suggestSubjectCrop } from './subjectCrop'
import type { TextPlacement } from './subjectTextPlacement'
import { OverlayFields } from './OverlayFields'
import { BrandPalettePanel } from './BrandPalettePanel'
import { applyBrandColors } from './brandColorMatch'
import type { DeliveryManifest } from './deliveryManifest'
import { usePreferences } from './preferences'
import { AssetAccessibilityPanel, accessibilityLabel } from './AssetAccessibilityPanel'
import { accessibilityExport, accessibilityStatus } from './assetAccessibility'
import { VisualAnnotationPanel } from './VisualAnnotationPanel'
import { AssetVersionBrowser } from './AssetVersionBrowser'
import { SharedCropGuidePanel } from './SharedCropGuidePanel'
import { PlacementSafetyPanel } from './PlacementSafetyPanel'
import { PlacementSafetyReportPanel } from './PlacementSafetyReportPanel'
import { restoreAssetSettings } from './assetHistory'
import './assetStudio.css'

type Source = { image: HTMLImageElement; url: string; name: string; hash: string }
const defaults = () => assetPresets.slice(0, 3).map((preset, i) => newAssetVariant(preset, 'preset-' + i))
const pngBlob = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) =>
  canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG oluşturulamadı.')), 'image/png'))
function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a'); link.href = url; link.download = name; link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function AssetStudioPage({ onSaved, notify, userInitials }: {
  onSaved: () => Promise<void>; notify: (message: string, type?: 'success' | 'error') => void; userInitials: string
}) {
  const { id = '' } = useParams()
  const [searchParams] = useSearchParams()
  const requestedVariant = searchParams.get('variant')
  const requestedPoint = searchParams.get('point') ?? undefined
  const en = usePreferences().language === 'en'
  const [project, setProject] = useState<Project>()
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [file, setFile] = useState<File>()
  const [source, setSource] = useState<Source>()
  const [subjectRegion, setSubjectRegion] = useState<SubjectRegion>()
  const sourceHashRef = useRef('')
  const [reading, setReading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [exportCount, setExportCount] = useState(0)
  const exportToken = useRef(0)
  const [error, setError] = useState('')
  const [variants, setVariants] = useState<AssetVariant[]>(defaults)
  const [selected, setSelected] = useState('preset-0')
  const [guide, setGuide] = useState(true)
  const canvas = useRef<HTMLCanvasElement>(null)
  const active = variants.find(item => item.id === selected)
  const textLayouts = useMemo(() => new Map(variants.map(item => [item.id,
    item.overlay?.text.trim() && validVariantSize(item.width, item.height) ? browserOverlayLayout(item.overlay, item.width, item.height) : undefined
  ])), [variants])
  const textFits = (item: AssetVariant) => !item.overlay?.text.trim() || textLayouts.get(item.id)?.fits === true
  const activeTextLayout = active ? textLayouts.get(active.id) : undefined
  useEffect(() => () => { exportToken.current++ }, [id])
  useEffect(() => {
    let live = true
    setLoading(true); setFailed(false); setProject(undefined); setFile(undefined); setSource(undefined); setError(''); setProgress(null)
    setSubjectRegion(undefined); sourceHashRef.current = ''
    api.getProject(id).then(found => {
      if (!live) return
      if (!found) { setFailed(true); return }
      setProject(found)
      setSubjectRegion(found.assetRecipe?.subjectRegion); sourceHashRef.current = found.assetRecipe?.sourceHash ?? ''
      const next = found.assetRecipe?.variants ?? defaults()
      setVariants(next); setSelected(next.find(item => item.id === requestedVariant)?.id ?? next[0].id)
    }).catch(() => { if (live) setFailed(true) }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, requestedVariant])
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
        if (sourceHashRef.current && sourceHashRef.current !== hash) setSubjectRegion(undefined)
        sourceHashRef.current = hash
        setSource({ image, url, name: file.name, hash })
      } catch (reason) { if (live) setError(reason instanceof Error ? reason.message : (en ? 'Image could not be read.' : 'Görsel okunamadı.')) }
      finally { if (live) setReading(false) }
    }
    void load()
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [file, en])
  useEffect(() => {
    if (canvas.current && source && active) drawAsset(canvas.current, source.image, active, true)
  }, [source, active])
  const update = (patch: Partial<AssetVariant>) => setVariants(current => current.map(item => item.id === selected ? { ...item, ...patch } : item))
  const applyPalette = (foreground: string, background: string, all: boolean) => {
    setVariants(current => current.map(item => (all ? !!item.overlay : item.id === selected)
      ? { ...item, overlay: applyBrandColors(item.overlay ?? newTextOverlay(), foreground, background) } : item))
    notify(en ? 'Brand colors applied to the draft.' : 'Marka renkleri taslağa uygulandı.')
  }
  const optimizeSubject = (variantId?: string) => {
    if (!source || !subjectRegion) return
    setVariants(current => current.map(variant => {
      if (variantId && variant.id !== variantId) return variant
      const width = source.image.naturalWidth, height = source.image.naturalHeight
      if ((subjectVisibility(width, height, variant, subjectRegion) ?? 1) >= 1 - 1e-8) return variant
      const suggestion = suggestSubjectCrop(width, height, variant, subjectRegion)
      return suggestion ? { ...variant, ...suggestion } : variant
    }))
  }
  const placeSubjectText = (variantId: string, placement: TextPlacement) => {
    setVariants(current => current.map(variant => variant.id === variantId && variant.overlay
      ? { ...variant, overlay: { ...variant.overlay, ...placement } } : variant))
    notify(en ? 'Text position updated in the draft.' : 'Metin konumu taslakta güncellendi.')
  }
  const createPointTask = async (variantId: string, pointId: string, fingerprint: string, assignee: string, due: string) => {
    const next = await api.createVisualFeedbackTask(id, variantId, pointId, fingerprint, assignee, due)
    setProject(next)
    notify(en ? 'Feedback task created.' : 'Geri bildirim görevi oluşturuldu.')
    void onSaved().catch(() => notify(en ? 'Project list could not refresh.' : 'Proje listesi yenilenemedi.', 'error'))
  }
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
    const recipe: AssetRecipe = { sourceName: source.name, sourceHash: source.hash, variants, subjectRegion, updatedAt: new Date().toISOString() }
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
      if (!drawAsset(output, source.image, active, false)) throw new Error(en ? 'Invalid output dimensions.' : 'Çıktı boyutları geçersiz.')
      output.toBlob(blob => {
        if (!blob) { setError(en ? 'PNG export failed.' : 'PNG oluşturulamadı.'); return }
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a'); link.href = url; link.download = 'asset-' + active.width + 'x' + active.height + '.png'; link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }, 'image/png')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'PNG oluşturulamadı.') }
  }
  const exportPackage = async (onlyShortlist = false) => {
    if (!source || saving) return
    const shortlist = reviewedShortlist(variants, source.hash)
    if (onlyShortlist && (shortlist.stale.length || !shortlist.selected.length)) return
    const items = onlyShortlist ? shortlist.selected : variants.map((variant, index) => ({ variant, index }))
    if (!items.every(({ variant }) => assetPreflight(source.image.naturalWidth, source.image.naturalHeight, variant) && textFits(variant))) return
    const token = ++exportToken.current
    setProgress(0); setExportCount(items.length); setError('')
    try {
      const entries: Array<{ name: string; data: Uint8Array }> = []
      const assets: DeliveryManifest['assets'] = []
      const outputs = []
      let size = 0
      for (const [position, { index, variant }] of items.entries()) {
        if (token !== exportToken.current) return
        const output = document.createElement('canvas')
        if (!drawAsset(output, source.image, variant, false)) throw new Error('PNG oluşturulamadı.')
        const blob = await pngBlob(output)
        output.width = 1; output.height = 1
        if (token !== exportToken.current) return
        const data = new Uint8Array(await blob.arrayBuffer())
        const digest = await crypto.subtle.digest('SHA-256', data)
        if (token !== exportToken.current) return
        size += data.length
        if (size > maxPackageBytes - 1024 * 1024) throw new Error(en ? 'Package exceeds 150 MB.' : 'Paket 150 MB sınırını aşıyor.')
        const name = variantFilename(variant, index)
        const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
        entries.push({ name, data }); assets.push({ path: name, bytes: data.length, sha256 })
        outputs.push({ file: name, variant: exportVariantSettings(variant),
          ...assetPreflight(source.image.naturalWidth, source.image.naturalHeight, variant) })
        setProgress(position + 1)
      }
      const createdAt = new Date().toISOString()
      const manifest: DeliveryManifest = { format: 'piksel-delivery', version: 1, label: 'Piksel Studio PNG', createdAt, assets }
      const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value, null, 2))
      entries.push({ name: 'delivery-manifest.json', data: encode(manifest) })
      entries.push({ name: 'asset-recipe.json', data: encode({ format: 'piksel-asset-package', version: 1, createdAt,
        source: { name: source.name, sha256: source.hash, width: source.image.naturalWidth, height: source.image.naturalHeight }, subjectRegion, outputs }) })
      entries.push({ name: 'asset-accessibility.json', data: encode(accessibilityExport(items.map(({ variant, index }) =>
        ({ variant, file: variantFilename(variant, index) })), source.hash)) })
      const zip = createStoredZip(entries)
      if (token !== exportToken.current) return
      downloadBlob(zip, onlyShortlist ? 'piksel-visual-shortlist.zip' : 'piksel-visual-package.zip')
      notify(en ? 'ZIP package prepared.' : 'ZIP paketi hazırlandı.')
    } catch (reason) {
      if (token === exportToken.current) setError(reason instanceof Error ? reason.message : 'ZIP oluşturulamadı.')
    } finally { if (token === exportToken.current) setProgress(null) }
  }
  const cancelPackage = () => {
    exportToken.current++
    setProgress(null)
    notify(en ? 'Package export cancelled.' : 'Paket dışa aktarma iptal edildi.')
  }
  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={22}/></div>
  if (failed || !project) return <div className="page-content" role="alert">{en ? 'Project could not be loaded.' : 'Proje yüklenemedi.'}</div>
  const crop = source && active ? assetCrop(source.image.naturalWidth, source.image.naturalHeight, active) : null
  const sizeValid = !!active && validVariantSize(active.width, active.height)
  const exporting = progress !== null
  const packageValid = variants.every(item => validVariantSize(item.width, item.height) && textFits(item))
  const shortlist = source ? reviewedShortlist(variants, source.hash) : undefined
  const shortlistReady = !!source && !!shortlist && shortlist.selected.every(({ variant }) =>
    !!assetPreflight(source.image.naturalWidth, source.image.naturalHeight, variant) && textFits(variant))
  return <main className="page-content asset-studio">
    <Link className="back-link" to={'/projects/' + encodeURIComponent(id)}><ArrowLeft size={16}/> {en ? 'Back to project' : 'Projeye dön'} · {project.name}</Link>
    <header className="asset-hero"><span><ImagePlus size={24}/></span><div><div className="eyebrow">PIKSEL STUDIO</div>
      <h1>{en ? 'Asset studio' : 'Görsel Varyant Stüdyosu'}</h1><p>{en ? 'Prepare multiple crops from one local image.' : 'Tek bir yerel görselden farklı boyutlarda çıktılar hazırla.'}</p></div></header>
    <section className="panel asset-panel"><h2>{en ? 'Source image' : 'Kaynak görsel'}</h2>
      <label className="asset-file">{en ? 'Choose image' : 'Görsel seç'}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={saving || exporting} onChange={event => { setFile(event.target.files?.[0]); event.target.value = '' }}/></label>
      <small>{en ? 'PNG, JPEG or WebP up to 20 MB. The filename, fingerprint and crop settings are saved to the project.' : 'PNG, JPEG veya WebP, en fazla 20 MB. Projeye dosya adı, parmak izi ve kırpma ayarları kaydedilir.'}</small>
      {project.assetRecipe && <p>{en ? 'Saved source' : 'Kayıtlı kaynak'} · {project.assetRecipe.sourceName}</p>}
      {reading && <p role="status"><LoaderCircle className="spin" size={16}/> {en ? 'Reading image…' : 'Görsel okunuyor…'}</p>}
      {source && <p role="status">{source.name} · {source.image.naturalWidth} × {source.image.naturalHeight}
        {project.assetRecipe && project.assetRecipe.sourceHash !== source.hash && <b> · {en ? 'Source differs from saved image' : 'Kayıtlı kaynaktan farklı'}</b>}</p>}
    </section>
    {error && <p className="storyboard-error" role="alert">{error}</p>}
    {!!project.assetHistory?.length && <AssetVersionBrowser history={project.assetHistory} variants={variants} selected={selected}
      source={source} disabled={saving || exporting} en={en} onRestore={(targetId, archived) => {
        setVariants(current => current.map(item => item.id === targetId ? restoreAssetSettings(item, archived) : item))
        setSelected(targetId)
      }}/>}
    <BrandPalettePanel projectId={id} variants={variants} selected={selected} disabled={saving || exporting} en={en} onApply={applyPalette}/>
    {source && <SharedCropGuidePanel key={source.hash} image={source.image} hash={source.hash} variants={variants} en={en}
      subject={subjectRegion} disabled={saving || exporting} onApplyFocus={(ids, focus) => {
        setVariants(current => current.map(item => ids.includes(item.id) ? { ...item, ...focus } : item))
      }}/>}
    {source && <SubjectGuardPanel key={source.hash} url={source.url} width={source.image.naturalWidth} height={source.image.naturalHeight}
      region={subjectRegion} variants={variants} disabled={saving || exporting} en={en} onChange={setSubjectRegion} onOptimize={optimizeSubject} onPlace={placeSubjectText}/>}
    <section id="asset-variant-editor" className="panel asset-panel"><div className="asset-head"><h2>{en ? 'Output variants' : 'Çıktı varyantları'}</h2>
      <button className="button button-quiet" disabled={variants.length >= 8 || saving || exporting} onClick={add}><Plus size={14}/> {en ? 'Add custom' : 'Özel ekle'}</button></div>
      <div className="asset-tabs">{variants.map(item => <button key={item.id} aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>{item.name} · {item.width}×{item.height}</button>)}</div>
      {active && <div className="asset-layout"><fieldset className="asset-fields" disabled={saving || exporting}>
        <label>{en ? 'Name' : 'Ad'}<input maxLength={80} value={active.name} onChange={event => update({ name: event.target.value })}/></label>
        <div className="asset-size"><label>{en ? 'Width' : 'Genişlik'}<input type="number" min={64} max={4096} value={active.width} onChange={event => update({ width: Number(event.target.value) })}/></label>
          <label>{en ? 'Height' : 'Yükseklik'}<input type="number" min={64} max={4096} value={active.height} onChange={event => update({ height: Number(event.target.value) })}/></label></div>
        <label>{en ? 'Horizontal focus' : 'Yatay odak'}<input type="range" min={0} max={1} step={0.01} value={active.x} onChange={event => update({ x: Number(event.target.value) })}/></label>
        <label>{en ? 'Vertical focus' : 'Dikey odak'}<input type="range" min={0} max={1} step={0.01} value={active.y} onChange={event => update({ y: Number(event.target.value) })}/></label>
        <label>{en ? 'Zoom' : 'Yakınlaştırma'} · {active.zoom.toFixed(2)}×<input type="range" min={1} max={3} step={0.05} value={active.zoom} onChange={event => update({ zoom: Number(event.target.value) })}/></label>
        <OverlayFields overlay={active.overlay} onChange={overlay => update({ overlay })} en={en}/>
        {source && <AssetAccessibilityPanel variant={active} sourceHash={source.hash} en={en} onChange={accessibility => update({ accessibility })}/>}
        {source && <VisualAnnotationPanel key={active.id + ':' + source.hash} variant={active} image={source.image}
          sourceHash={source.hash} en={en} onChange={annotations => update({ annotations })} project={project}
          userInitials={userInitials} focusedPoint={requestedPoint}
          onCreateTask={(pointId, fingerprint, assignee, due) => createPointTask(active.id, pointId, fingerprint, assignee, due)}/>}
        <button className="button button-quiet" disabled={variants.length <= 1} onClick={remove}><Trash2 size={14}/> {en ? 'Remove variant' : 'Varyantı kaldır'}</button>
      </fieldset>
      <div className="asset-previews">
        {source && crop && <>
          <p>{en ? 'Click the source to move the crop focus.' : 'Kırpma odağını taşımak için kaynak görsele dokun.'}</p>
          <div className="asset-source" onPointerDown={event => {
            if (saving || exporting) return
            const rect = event.currentTarget.getBoundingClientRect()
            update({ x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) })
          }}><img src={source.url} alt={en ? 'Source image' : 'Kaynak görsel'} draggable={false}/>
            <span className="asset-crop" style={{ left: (crop.x / source.image.naturalWidth * 100) + '%', top: (crop.y / source.image.naturalHeight * 100) + '%',
              width: (crop.width / source.image.naturalWidth * 100) + '%', height: (crop.height / source.image.naturalHeight * 100) + '%' }}/></div>
          <label className="asset-guide-toggle"><input type="checkbox" checked={guide} onChange={event => setGuide(event.target.checked)}/> {en ? 'Show 10% safe-area guide' : '%10 güvenli alan kılavuzu'}</label>
        </>}
        {source && sizeValid && <div className="asset-output"><canvas ref={canvas}/>{guide && <span/>}</div>}
        {!sizeValid && <p role="alert">{en ? 'Dimensions must be 64–4096 px and at most 16 MP.' : 'Boyutlar 64–4096 px ve en fazla 16 MP olmalı.'}</p>}
        {active.overlay?.text.trim() && !textFits(active) && <p role="alert">{en ? 'Text does not fit. Shorten it or increase the canvas size.' : 'Metin sığmıyor. Metni kısalt veya çıktı boyutunu artır.'}</p>}
        {activeTextLayout && <p>{en ? 'Text contrast' : 'Metin kontrastı'} · {activeTextLayout.contrast === null
          ? (en ? 'Depends on image background' : 'Görselin arka planına bağlı') : activeTextLayout.contrast.toFixed(2) + ':1'}
          {activeTextLayout.contrast !== null && activeTextLayout.contrast < 4.5 && (en ? ' · Low contrast' : ' · Düşük kontrast')}</p>}
      </div></div>}
      <div className="asset-actions"><button className="button button-quiet" disabled={!source || !sizeValid || !active || !textFits(active) || exporting} onClick={download}><Download size={15}/> PNG</button>
        <button className="button button-primary" disabled={!source || saving || exporting} onClick={() => void save()}><Save size={15}/> {en ? 'Save recipe' : 'Reçeteyi kaydet'}</button></div>
    </section>
    {source && active && <PlacementSafetyPanel key={source.hash} image={source.image} variant={active} subject={subjectRegion}
      disabled={saving || exporting} en={en} onSettings={placementSafety => update({ placementSafety })} onPlace={placement => {
        if (active.overlay) update({ overlay: { ...active.overlay, ...placement } })
      }}/>}
    {source && <PlacementSafetyReportPanel image={source.image} hash={source.hash} variants={variants} subject={subjectRegion} en={en}
      onSelect={variantId => {
        setSelected(variantId)
        document.getElementById('asset-variant-editor')?.scrollIntoView({ block: 'start' })
      }}/>}
    {source && <section className="panel asset-panel">
      <div className="asset-head"><h2>{en ? 'Export preflight' : 'Çıktı ön kontrolü'}</h2>
        <button className="button button-primary" disabled={saving || exporting || !packageValid} onClick={() => void exportPackage()}><Download size={15}/> ZIP</button></div>
      <small>{en ? 'Checks upscaling and accessibility status. ZIP includes PNGs, crop settings, accessibility metadata and a SHA-256 manifest. Maximum 150 MB.' : 'Büyütme ve erişilebilirlik durumunu kontrol eder. ZIP, PNG, kırpma ayarları, erişilebilirlik bilgileri ve SHA-256 manifestini içerir. Üst sınır 150 MB.'}</small>
      <div className="asset-preflight">{variants.map(item => {
        const check = assetPreflight(source.image.naturalWidth, source.image.naturalHeight, item)
        return <div key={item.id}><button type="button" onClick={() => setSelected(item.id)}>{item.name} · {item.width}×{item.height}</button>
          <span>{en ? 'Accessibility' : 'Erişilebilirlik'} · {accessibilityLabel(accessibilityStatus(item, source.hash), en)}</span>
          {!textFits(item) && <span data-quality="invalid">{en ? 'Text overflow' : 'Metin sığmıyor'}</span>}
          <span data-quality={check?.quality ?? 'invalid'}>{!check ? (en ? 'Invalid size' : 'Geçersiz boyut') : check.quality === 'native'
            ? (en ? 'No upscaling' : 'Büyütme yok') : (en ? 'Upscaling' : 'Büyütme') + ' ' + check.scale.toFixed(2) + '×'}</span></div>
      })}</div>
      {exporting && <div className="asset-actions"><span role="status">{progress} / {exportCount} PNG</span>
        <button className="button button-quiet" onClick={cancelPackage}>{en ? 'Cancel' : 'İptal'}</button></div>}
    </section>}
    {source && <VariantReviewPanel variants={variants} image={source.image} sourceHash={source.hash} selected={selected}
      disabled={saving || exporting} exportReady={shortlistReady} en={en}
      onSelect={variantId => { setSelected(variantId); document.getElementById('asset-variant-editor')?.scrollIntoView({ block: 'start' }) }}
      onReview={(variantId, review) => setVariants(current => current.map(item => item.id === variantId ? { ...item, review } : item))}
      onExport={() => void exportPackage(true)}/>}
  </main>
}
