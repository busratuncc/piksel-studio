import { useEffect, useMemo, useRef } from 'react'
import { ShieldCheck } from 'lucide-react'
import { overlayAlignments, overlayPositions, validVariantSize, type AssetVariant, type SubjectRegion } from './assetStudio'
import { browserOverlayLayout } from './assetTypography'
import { drawAsset } from './assetRender'
import { projectedSubject, type TextPlacement } from './subjectTextPlacement'
import { rectCoverage, safetyPresets, safetyRect, suggestSafeTextPlacement, type PlacementSafetySettings, type SafetyInsets, type SafetyPreset } from './placementSafety'
import type { CropRect } from './sharedCropGuide'
import './placementSafety.css'

const initial = (): PlacementSafetySettings => ({ preset: 'balanced', insets: { ...safetyPresets.balanced } })
const boxFromLayout = (layout: NonNullable<ReturnType<typeof browserOverlayLayout>>): CropRect =>
  ({ x: layout.boxX, y: layout.boxY, width: layout.boxWidth, height: layout.boxHeight })

export function PlacementSafetyPanel({ image, variant, subject, disabled, en, onPlace, onSettings }: {
  image: HTMLImageElement; variant: AssetVariant; subject?: SubjectRegion; disabled: boolean; en: boolean
  onPlace: (placement: TextPlacement) => void
  onSettings: (settings?: PlacementSafetySettings) => void
}) {
  const config = variant.placementSafety ?? initial()
  const canvas = useRef<HTMLCanvasElement>(null)
  const valid = validVariantSize(variant.width, variant.height)
  const safe = safetyRect(variant.width, variant.height, config.insets)
  useEffect(() => {
    if (canvas.current && valid) drawAsset(canvas.current, image, variant, true, 600)
  }, [image, variant, valid])
  const analysis = useMemo(() => {
    if (!valid || !safe) return null
    const projected = subject ? projectedSubject(image.naturalWidth, image.naturalHeight, variant, subject) : null
    const overlay = variant.overlay
    const layout = overlay?.text.trim() ? browserOverlayLayout(overlay, variant.width, variant.height) : null
    const box = layout?.fits ? boxFromLayout(layout) : null
    const candidates = overlay && box ? overlayAlignments.flatMap(align => overlayPositions.flatMap(position => {
      const next = browserOverlayLayout({ ...overlay, align, position }, variant.width, variant.height)
      return next?.fits ? [{ placement: { align, position }, box: boxFromLayout(next) }] : []
    })) : []
    return { projected, box, textCoverage: box ? rectCoverage(box, safe) : null,
      subjectCoverage: projected ? rectCoverage(projected, safe) : null,
      suggestion: box ? suggestSafeTextPlacement(box, safe, candidates, projected) : null }
  }, [valid, safe?.x, safe?.y, safe?.width, safe?.height, image, variant, subject]) // eslint-disable-line react-hooks/exhaustive-deps
  const update = (next: PlacementSafetySettings) => onSettings(next)
  const labels: Record<keyof SafetyInsets, string> = en
    ? { top: 'Top', right: 'Right', bottom: 'Bottom', left: 'Left' }
    : { top: 'Üst', right: 'Sağ', bottom: 'Alt', left: 'Sol' }
  const percent = (n: number) => (n * 100).toLocaleString(en ? 'en-US' : 'tr-TR', { maximumFractionDigits: 1 }) + '%'
  const rect = (r: CropRect, props: { stroke: string; fill: string }) =>
    <rect {...r} {...props} strokeWidth={2} vectorEffect="non-scaling-stroke"/>
  return <details className="panel placement-safety">
    <summary><ShieldCheck size={17}/> {en ? 'Placement safe area' : 'Yerleşim güvenli alanı'} · {variant.name}</summary>
    <div className="placement-safety-body">
      <p>{en ? 'Check how much of the text and visible subject falls inside a configurable safe area.' : 'Metnin ve görünür konunun ayarlanabilir güvenli alanda ne kadar kaldığını kontrol et.'}</p>
      <label>{en ? 'Guide preset' : 'Kılavuz seçimi'}<select value={config.preset} disabled={disabled} onChange={event => {
        const preset = event.target.value as SafetyPreset
        update({ preset, insets: preset === 'custom' ? config.insets : { ...safetyPresets[preset] } })
      }}>
        <option value="balanced">{en ? 'Balanced' : 'Dengeli'}</option>
        <option value="portrait">{en ? 'Portrait with bottom space' : 'Alt boşluklu dikey'}</option>
        <option value="wide">{en ? 'Wide' : 'Geniş'}</option>
        <option value="custom">{en ? 'Custom' : 'Özel'}</option>
      </select></label>
      <div className="placement-safety-fields">{(Object.keys(labels) as Array<keyof SafetyInsets>).map(side =>
        <label key={side}>{labels[side]} · %<input type="number" min={0} max={45} step={1} disabled={disabled} value={config.insets[side]}
          onChange={event => {
            const value = Number(event.target.value)
            if (Number.isFinite(value)) update({ preset: 'custom', insets: { ...config.insets, [side]: Math.max(0, Math.min(45, value)) } })
          }}/></label>)}</div>
      {variant.placementSafety && <button type="button" className="button button-secondary" disabled={disabled}
        onClick={() => onSettings(undefined)}>{en ? 'Reset to default' : 'Varsayılana dön'}</button>}
      {valid && safe && analysis ? <>
        <div className="placement-safety-preview">
          <canvas ref={canvas} aria-label={en ? 'Output preview' : 'Çıktı önizlemesi'}/>
          <svg viewBox={`0 0 ${variant.width} ${variant.height}`} preserveAspectRatio="none" aria-hidden="true">
            <path d={`M0 0 H${variant.width} V${variant.height} H0 Z M${safe.x} ${safe.y} h${safe.width} v${safe.height} h-${safe.width} Z`} fill="rgba(20,20,20,.45)" fillRule="evenodd"/>
            {rect(safe, { stroke: '#74bb75', fill: 'none' })}
            {analysis.projected && rect(analysis.projected, { stroke: '#ec9c45', fill: 'none' })}
            {analysis.box && rect(analysis.box, { stroke: '#62a9f0', fill: 'none' })}
          </svg>
        </div>
        <small>{en ? 'Green · safe area / Blue · text bounds / Orange · visible subject' : 'Yeşil · güvenli alan / Mavi · metin sınırı / Turuncu · görünür konu'}</small>
        <div className="placement-safety-results">
          <span>{en ? 'Text inside' : 'Alan içindeki metin'} · {analysis.textCoverage === null ? '—' : percent(analysis.textCoverage)}</span>
          <span>{en ? 'Visible subject inside' : 'Alan içindeki görünür konu'} · {analysis.subjectCoverage === null ? '—' : percent(analysis.subjectCoverage)}</span>
        </div>
        {analysis.suggestion && <button type="button" className="button button-secondary" disabled={disabled} onClick={() => onPlace(analysis.suggestion!.placement)}>
          {en ? 'Move text to improve coverage' : 'Metni daha güvenli konuma taşı'} · {percent(analysis.suggestion.coverage)}
        </button>}
        {analysis.suggestion && <small>{en ? 'The suggested position does not increase overlap with the visible subject.' : 'Önerilen konum görünür konuyla örtüşmeyi artırmaz.'}</small>}
      </> : <p role="status">{en ? 'Check the output dimensions.' : 'Çıktı boyutlarını kontrol et.'}</p>}
      <small>{en ? 'Save the recipe to keep these guides for this variant. Guides are excluded from exported images and packages.' : 'Bu varyantın kılavuzunu korumak için reçeteyi kaydet. Kılavuzlar dışa aktarılan görsellere ve paketlere eklenmez.'}</small>
    </div>
  </details>
}
