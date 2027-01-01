import { useEffect, useRef, useState } from 'react'
import { Check, Download, Images } from 'lucide-react'
import type { AssetVariant, VariantReview } from './assetStudio'
import { drawAsset } from './assetRender'
import { isCurrentReview, reviewedShortlist, visualSignature } from './assetReview'
import { VariantComparisonPanel } from './VariantComparisonPanel'
import { AssetContactSheet } from './ReviewSheetExporter'

function Thumbnail({ image, variant, en }: { image: HTMLImageElement; variant: AssetVariant; en: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    setFailed(!canvas.current || !drawAsset(canvas.current, image, variant, true))
  }, [image, variant])
  return <div className="variant-thumb"><canvas ref={canvas} aria-label={variant.name}/>
    {failed && <small>{en ? 'Preview unavailable.' : 'Önizleme oluşturulamadı.'}</small>}</div>
}

export function VariantReviewPanel({ variants, image, sourceHash, selected, disabled, en, exportReady, onSelect, onReview, onExport }: {
  variants: AssetVariant[]; image: HTMLImageElement; sourceHash: string; selected: string; disabled: boolean; en: boolean; exportReady: boolean
  onSelect: (id: string) => void; onReview: (id: string, review: VariantReview) => void; onExport: () => void
}) {
  const shortlist = reviewedShortlist(variants, sourceHash)
  return <section className="panel asset-panel variant-review">
    <div className="asset-head"><div><h2><Images size={17}/> {en ? 'Variant review board' : 'Varyant seçim panosu'}</h2>
      <p>{en ? 'Compare previews and record your shortlist.' : 'Önizlemeleri karşılaştır ve seçkini oluştur.'}</p></div>
      <button className="button button-primary" disabled={disabled || !exportReady || !shortlist.selected.length || !!shortlist.stale.length}
        onClick={onExport}><Download size={14}/> {en ? 'Shortlist ZIP' : 'Seçki ZIP'}</button></div>
    {!!shortlist.stale.length && <p role="status">{en ? 'Some shortlisted variants changed. Confirm them again before exporting.' : 'Seçkideki bazı varyantlar değişti. Dışa aktarmadan önce yeniden onayla.'}</p>}
    <VariantComparisonPanel variants={variants} image={image} sourceHash={sourceHash} en={en} disabled={disabled} onSelect={onSelect} onReview={onReview}/>
    <AssetContactSheet variants={variants} image={image} sourceHash={sourceHash} en={en} disabled={disabled}/>
    <div className="variant-review-grid">{variants.map(variant => {
      const review = variant.review
      const current = isCurrentReview(variant, sourceHash)
      const mark = () => onReview(variant.id, { shortlisted: true, note: review?.note ?? '', signature: visualSignature(variant, sourceHash) })
      return <article key={variant.id} className="variant-review-card" data-selected={selected === variant.id}>
        <Thumbnail image={image} variant={variant} en={en}/>
        <div className="variant-review-title"><b>{variant.name}</b><small>{variant.width} × {variant.height}</small></div>
        <label>{en ? 'Review note' : 'Değerlendirme notu'}<textarea maxLength={300} rows={2} disabled={disabled}
          value={review?.note ?? ''} onChange={event => onReview(variant.id, { shortlisted: review?.shortlisted ?? false,
            signature: review?.signature ?? '', note: event.target.value })}/></label>
        <div className="variant-review-actions">
          <button className="button button-quiet" disabled={disabled} onClick={() => onSelect(variant.id)}>{en ? 'Edit' : 'Düzenle'}</button>
          {review?.shortlisted && current ? <button className="button button-quiet" disabled={disabled}
            onClick={() => onReview(variant.id, { ...review, shortlisted: false })}><Check size={14}/> {en ? 'Remove from shortlist' : 'Seçkiden çıkar'}</button>
            : <button className="button button-quiet" disabled={disabled} onClick={mark}>
              {review?.shortlisted ? (en ? 'Confirm changes' : 'Değişikliği onayla') : (en ? 'Shortlist' : 'Seçkiye ekle')}</button>}
          {review?.shortlisted && !current && <button className="button button-quiet" disabled={disabled}
            onClick={() => onReview(variant.id, { ...review, shortlisted: false })}>{en ? 'Remove' : 'Çıkar'}</button>}
        </div>
      </article>
    })}</div>
    <small>{shortlist.selected.length} {en ? 'confirmed selections' : 'onaylı seçim'} · {en ? 'Save the recipe to retain notes and selections.' : 'Notları ve seçimleri saklamak için reçeteyi kaydet.'}</small>
  </section>
}
