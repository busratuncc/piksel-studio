import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { Crosshair, Scan } from 'lucide-react'
import { validVariantSize, type AssetVariant, type SubjectRegion } from './assetStudio'
import { regionFromPoints, subjectVisibility, suggestSubjectCrop } from './subjectCrop'
import { browserOverlayLayout } from './assetTypography'
import { projectedSubject, suggestTextPlacement, type TextPlacement } from './subjectTextPlacement'

export function SubjectGuardPanel({ url, width, height, region, variants, disabled, en, onChange, onOptimize, onPlace }: {
  url: string; width: number; height: number; region?: SubjectRegion; variants: AssetVariant[]; disabled: boolean; en: boolean
    onChange: (region?: SubjectRegion) => void; onOptimize: (id?: string) => void
  onPlace: (id: string, placement: TextPlacement) => void
}) {
  const [marking, setMarking] = useState(false)
  const [draft, setDraft] = useState<SubjectRegion>()
  const start = useRef<{ x: number; y: number }>()
  const point = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) }
  }
  const shown = draft ?? region
  const checks = useMemo(() => region ? variants.map(variant => {
    const visible = subjectVisibility(width, height, variant, region)
    const suggestion = suggestSubjectCrop(width, height, variant, region)
    const subject = projectedSubject(width, height, variant, region)
    const layout = subject && variant.overlay?.text.trim() && validVariantSize(variant.width, variant.height)
      ? browserOverlayLayout(variant.overlay, variant.width, variant.height) : null
    const text = subject && layout?.fits && variant.overlay
      ? suggestTextPlacement(subject, layout, variant.width, variant.height) : null
    return { variant, visible, suggestion, text, atRisk: visible !== null && visible < 1 - 1e-8 }
  }) : [], [region, variants, width, height])
  const fixable = checks.filter(item => item.atRisk && item.suggestion)
  const update = (key: keyof SubjectRegion, value: number) => {
    if (!region || !Number.isFinite(value)) return
    const next = { ...region }
    const max = key === 'x' ? 1 - region.width : key === 'y' ? 1 - region.height : key === 'width' ? 1 - region.x : 1 - region.y
    next[key] = Math.max(key === 'width' || key === 'height' ? 0.01 : 0, Math.min(max, value / 100))
    onChange(next)
  }
  const fields: Array<[keyof SubjectRegion, string]> = [['x', 'X'], ['y', 'Y'], ['width', en ? 'Width' : 'Genişlik'], ['height', en ? 'Height' : 'Yükseklik']]
  return <section className="panel asset-panel subject-panel">
    <div className="asset-head"><div><h2><Scan size={17}/> {en ? 'Subject protection' : 'Konu alanı koruması'}</h2>
      <p>{en ? 'Mark the area that should remain inside each crop.' : 'Her kırpmada kadraj içinde kalmasını istediğin alanı işaretle.'}</p></div>
      {region && <button className="button button-quiet" disabled={disabled} onClick={() => { setMarking(false); setDraft(undefined); onChange(undefined) }}>{en ? 'Clear' : 'Temizle'}</button>}
    </div>
    <button className="button button-quiet subject-mark" disabled={disabled} aria-pressed={marking}
      onClick={() => { setMarking(value => !value); start.current = undefined; setDraft(undefined) }}><Crosshair size={15}/> {marking ? (en ? 'Cancel marking' : 'İşaretlemeyi iptal et') : (en ? 'Draw protected area' : 'Korunacak alanı çiz')}</button>
    <div className={'subject-image' + (marking ? ' marking' : '')}
      onPointerDown={event => {
        if (!marking || disabled) return
        start.current = point(event); event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => { if (marking && start.current) setDraft(regionFromPoints(start.current, point(event)) ?? undefined) }}
      onPointerUp={event => {
        if (!marking || !start.current) return
        const next = regionFromPoints(start.current, point(event))
        if (next) { onChange(next); setMarking(false) }
        start.current = undefined; setDraft(undefined)
      }}
      onPointerCancel={() => { start.current = undefined; setDraft(undefined) }}>
      <img src={url} alt={en ? 'Source for marking' : 'Alan işaretleme kaynağı'} draggable={false}/>
      {shown && <span className="subject-region" style={{ left: shown.x * 100 + '%', top: shown.y * 100 + '%',
        width: shown.width * 100 + '%', height: shown.height * 100 + '%' }}/>}
    </div>
    {marking && <small>{en ? 'Drag across the image to mark a rectangle.' : 'Dikdörtgen çizmek için görsel üzerinde sürükle.'}</small>}
    {region ? <>
      <div className="subject-fields">{fields.map(([key, label]) => <label key={key}>{label} · %
        <input type="number" min={key === 'width' || key === 'height' ? 1 : 0} max={100} step={1} disabled={disabled}
          value={Math.round(region[key] * 10000) / 100} onChange={event => update(key, Number(event.target.value))}/></label>)}</div>
      <div className="subject-checks">{checks.map(({ variant, visible, suggestion, atRisk, text }) => <div key={variant.id}>
        <b>{variant.name}</b><span data-risk={atRisk}>{visible === null ? '—' : (visible * 100).toFixed(1) + '%'}</span>
        {atRisk && (suggestion ? <button className="button button-quiet" disabled={disabled} onClick={() => onOptimize(variant.id)}>{en ? 'Adjust crop' : 'Kırpmayı düzelt'}</button>
          : <small>{en ? 'Cannot fully fit this format' : 'Bu formata tamamen sığmıyor'}</small>)}
        {text && text.current > 1e-8 && <>
          <small className="subject-text-warning">{en ? 'Text covers' : 'Metin örtüşmesi'} · {(text.current * 100).toFixed(1)}%</small>
          {text.suggestion ? <button className="button button-quiet" disabled={disabled} onClick={() => onPlace(variant.id, text.suggestion!.placement)}>
            {en ? 'Move text' : 'Metni taşı'} · {(text.suggestion.overlap * 100).toFixed(1)}%</button>
            : <small>{en ? 'No better preset position' : 'Daha iyi hazır konum yok'}</small>}
        </>}
      </div>)}</div>
      {!!fixable.length && <button className="button button-quiet subject-mark" disabled={disabled} onClick={() => onOptimize()}>{en ? 'Adjust all feasible crops' : 'Düzeltilebilen tüm kırpmaları düzelt'}</button>}
      <small>{en ? 'Crop coverage is measured on the marked area. Text overlap uses the visible subject and the text bounding box.' : 'Kırpma yüzdesi işaretli alanı ölçer. Metin örtüşmesi, görünür konu ile metnin sınır kutusunu karşılaştırır.'}</small>
    </> : <small>{en ? 'Draw a region to check crop coverage, or start with a centered area.' : 'Kapsamı kontrol etmek için alan çiz veya ortalanmış bir alanla başla.'}
      {' '}<button type="button" disabled={disabled} onClick={() => onChange({ x: 0.25, y: 0.25, width: 0.5, height: 0.5 })}>{en ? 'Start centered' : 'Ortadan başla'}</button></small>}
  </section>
}
