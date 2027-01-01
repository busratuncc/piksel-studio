import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import type { AssetVariant, VariantReview } from './assetStudio'
import { drawAsset } from './assetRender'
import { assetPreflight } from './assetPackage'
import { isCurrentReview, visualSignature } from './assetReview'
import { compareVariantSettings } from './variantComparison'
import { CropImpactMap } from './CropImpactMap'
import './variantComparison.css'

function ComparisonPreview({ image, variant, sourceHash, en, disabled, onEdit, onReview }: {
  image: HTMLImageElement; variant: AssetVariant; sourceHash: string; en: boolean; disabled: boolean
  onEdit: () => void; onReview: (review: VariantReview) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { setFailed(!canvas.current || !drawAsset(canvas.current, image, variant, true)) }, [image, variant])
  const check = assetPreflight(image.naturalWidth, image.naturalHeight, variant)
  const selected = !!variant.review?.shortlisted && isCurrentReview(variant, sourceHash)
  return <article className="comparison-preview">
    <b>{variant.name} · {variant.width} × {variant.height}</b>
    <div className="comparison-canvas"><canvas ref={canvas} role="img" aria-label={variant.name}/></div>
    {failed && <small role="status">{en ? 'Preview unavailable.' : 'Önizleme oluşturulamadı.'}</small>}
    {check && <small>{en ? 'Scale from crop' : 'Kırpmadan ölçekleme'} · {check.scale.toFixed(2)}×</small>}
    <div className="comparison-actions">
      <button type="button" className="button button-quiet" disabled={disabled} onClick={onEdit}>{en ? 'Edit' : 'Düzenle'}</button>
      <button type="button" className="button button-secondary" disabled={disabled || selected} onClick={() =>
        onReview({ shortlisted: true, note: variant.review?.note ?? '', signature: visualSignature(variant, sourceHash) })}>
        {selected ? (en ? 'In shortlist' : 'Seçkide') : variant.review?.shortlisted ? (en ? 'Confirm changes' : 'Değişikliği onayla') : (en ? 'Add to shortlist' : 'Seçkiye ekle')}</button>
    </div>
  </article>
}

export function VariantComparisonPanel({ variants, image, sourceHash, en, disabled, onSelect, onReview }: {
  variants: AssetVariant[]; image: HTMLImageElement; sourceHash: string; en: boolean; disabled: boolean
  onSelect: (id: string) => void; onReview: (id: string, review: VariantReview) => void
}) {
  const [open, setOpen] = useState(false)
  const [pair, setPair] = useState<[string, string]>(['', ''])
  const left = variants.find(item => item.id === pair[0]) ?? variants[0]
  const right = variants.find(item => item.id === pair[1] && item.id !== left?.id) ?? variants.find(item => item.id !== left?.id)
  if (!left || !right) return null
  const rows = open ? compareVariantSettings(left, right, en) : []
  const select = (side: 0 | 1, id: string) => {
    if (side === 0) setPair(id === right.id ? [right.id, left.id] : [id, right.id])
    else setPair(id === left.id ? [right.id, left.id] : [left.id, id])
  }
  return <details className="variant-comparison" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><ArrowLeftRight size={16}/> {en ? 'Compare two variants' : 'İki varyantı karşılaştır'}</summary>
    {open && <>
      <div className="comparison-selectors">{([0, 1] as const).map(side => <label key={side}>{side === 0 ? 'A' : 'B'}
        <select value={side === 0 ? left.id : right.id} disabled={disabled} onChange={event => select(side, event.target.value)}>
          {variants.map(item => <option key={item.id} value={item.id}>{item.name} · {item.width}×{item.height}</option>)}
        </select></label>)}
        <button type="button" className="button button-quiet" disabled={disabled} onClick={() => setPair([right.id, left.id])}>
          <ArrowLeftRight size={14}/> {en ? 'Swap' : 'Yer değiştir'}</button></div>
      <div className="comparison-previews">{[left, right].map(item => <ComparisonPreview key={item.id} image={image} variant={item}
        sourceHash={sourceHash} en={en} disabled={disabled} onEdit={() => onSelect(item.id)} onReview={review => onReview(item.id, review)}/>)}</div>
      <CropImpactMap image={image} a={left} b={right} labelA={left.name} labelB={right.name} en={en}/>
      <h3>{en ? 'Setting differences' : 'Ayar farklılıkları'}</h3>
      {rows.length ? <div className="comparison-rows">{rows.map(row => <div key={row.key}>
        <b>{row.label}</b><span><small>A</small> {row.left}</span><span><small>B</small> {row.right}</span>
      </div>)}</div> : <p>{en ? 'No differences in the compared settings.' : 'Karşılaştırılan ayarlarda fark yok.'}</p>}
      <small>{en ? 'Previews preserve each output’s aspect ratio. Shortlisting keeps other selections.' : 'Önizlemeler çıktı oranlarını korur. Seçkiye eklemek diğer seçimleri korur.'}</small>
    </>}
  </details>
}
