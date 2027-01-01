import { useMemo, useState } from 'react'
import { Download, Layers } from 'lucide-react'
import type { AssetVariant, SubjectRegion } from './assetStudio'
import { sharedCropExport, sharedCropGuide, suggestSharedCropFocus, type CropRect } from './sharedCropGuide'
import './sharedCropGuide.css'

const colors = ['#df783d', '#639b43', '#498ac1', '#a16db2', '#b28b32', '#d15c78', '#418d8e', '#765c48']

export function SharedCropGuidePanel({ image, hash, variants, en, subject, disabled, onApplyFocus }: {
  image: HTMLImageElement; hash: string; variants: AssetVariant[]; en: boolean; subject?: SubjectRegion
  disabled: boolean; onApplyFocus: (ids: string[], focus: { x: number; y: number }) => void
}) {
  const [excluded, setExcluded] = useState<string[]>([])
  const [preview, setPreview] = useState(false)
  const [applied, setApplied] = useState(false)
  const selected = useMemo(() => variants.filter(item => !excluded.includes(item.id)), [variants, excluded])
  const width = image.naturalWidth, height = image.naturalHeight
  const guide = sharedCropGuide(width, height, selected)
  const suggestion = useMemo(() => suggestSharedCropFocus(width, height, selected, subject), [width, height, selected, subject])
  const number = (n: number) => (n * 100).toLocaleString(en ? 'en-US' : 'tr-TR', { maximumFractionDigits: 1 }) + '%'
  const coordinates = (rect: CropRect) => [rect.x, rect.y, rect.width, rect.height].map(number).join(' · ')
  const download = () => {
    const data = sharedCropExport(width, height, hash, selected)
    if (!data) return
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a'); link.href = url; link.download = 'piksel-shared-crop-guide.json'; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <details className="panel shared-crop-guide">
    <summary><Layers size={17}/> {en ? 'Shared crop area' : 'Ortak kırpma alanı'}</summary>
    <div className="shared-crop-body">
      <p>{en ? 'Choose at least two outputs to find the source area visible in every crop.' : 'Her kırpmada görünen kaynak alanını bulmak için en az iki çıktı seç.'}</p>
      <div className="shared-crop-options">{variants.map((item, index) => <label key={item.id}>
        <input type="checkbox" checked={!excluded.includes(item.id)} onChange={event => {
          const checked = event.currentTarget.checked
          setPreview(false); setApplied(false)
          setExcluded(current => checked ? current.filter(id => id !== item.id) : [...current, item.id])
        }}/><i style={{ background: colors[index % colors.length] }}/>{item.name || item.id} · {item.width}×{item.height}</label>)}</div>
      {selected.length < 2 ? <p role="status">{en ? 'Select at least two variants.' : 'En az iki varyant seç.'}</p>
        : !guide ? <p role="status">{en ? 'Check variant dimensions and crop settings.' : 'Varyant boyutlarını ve kırpma ayarlarını kontrol et.'}</p>
        : <>
          <div className="shared-crop-image">
            <img src={image.src} alt={en ? 'Source with selected crop boundaries' : 'Seçili kırpma sınırlarıyla kaynak görsel'}/>
            <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
              {guide.outputs.map(({ variant, crop }) => <rect key={variant.id} {...crop} fill="none"
                stroke={colors[variants.findIndex(item => item.id === variant.id) % colors.length]} strokeWidth={3}
                vectorEffect="non-scaling-stroke"/>)}
              {guide.shared && <rect {...guide.shared} fill="rgba(74,170,180,.38)" stroke="#328995" strokeWidth={2} vectorEffect="non-scaling-stroke"/>}
              {preview && suggestion && <rect {...suggestion.shared} fill="rgba(224,165,58,.28)" stroke="#d49b32" strokeWidth={3} strokeDasharray="7 4" vectorEffect="non-scaling-stroke"/>}
            </svg>
          </div>
          {guide.sourceRegion ? <>
            <div className="shared-crop-result"><b>{en ? 'Shared source area' : 'Ortak kaynak alanı'}</b>
              <span>{en ? 'X · Y · Width · Height' : 'X · Y · Genişlik · Yükseklik'} · {coordinates(guide.sourceRegion)}</span></div>
            <div className="shared-crop-outputs">{guide.outputs.map(({ variant, region }) => region && <div key={variant.id}>
              <b>{variant.name}</b><span>{coordinates(region)}</span></div>)}</div>
            <button type="button" className="button button-secondary" onClick={download}><Download size={15}/> JSON</button>
          </> : <p role="status">{en ? 'These crops have no shared area. Adjust the focus or select fewer variants.' : 'Bu kırpmaların ortak alanı yok. Odağı değiştir veya daha az varyant seç.'}</p>}
          {suggestion && <div className="shared-crop-result">
            <b>{en ? 'Suggested shared focus' : 'Önerilen ortak odak'}</b>
            <span>{number(suggestion.before)} → {number(suggestion.after)} · X {number(suggestion.focus.x)} · Y {number(suggestion.focus.y)}</span>
            <small>{en ? 'Keeps zoom and dimensions unchanged. Marked subject visibility cannot decrease in any selected output.' : 'Yakınlaştırma ve boyutlar korunur. İşaretli konu varsa hiçbir seçili çıktıda görünürlüğü azalmaz.'}</small>
            <div className="shared-crop-actions">
              <button type="button" className="button button-secondary" disabled={disabled} aria-pressed={preview} onClick={() => { setPreview(!preview); setApplied(false) }}>
                {preview ? (en ? 'Hide preview' : 'Önizlemeyi kapat') : (en ? 'Preview suggestion' : 'Öneriyi önizle')}
              </button>
              <button type="button" className="button button-primary" disabled={disabled || !preview} onClick={() => {
                onApplyFocus(selected.map(item => item.id), suggestion.focus); setPreview(false); setApplied(true)
              }}>{en ? 'Apply to selected' : 'Seçililere uygula'}</button>
            </div>
          </div>}
          {applied && <p role="status">{en ? 'Focus updated in the draft. Save the recipe to keep it.' : 'Taslak odakları güncellendi. Korumak için reçeteyi kaydet.'}</p>}
          {preview && suggestion && <small>{en ? 'Dashed amber marks the proposed shared area.' : 'Kesikli kehribar çizgi önerilen ortak alanı gösterir.'}</small>}
        </>}
      <small>{en ? 'Blue marks the shared area. Coordinates are percentages of each image, measured from the top-left. Text overlays are not included.' : 'Mavi alan ortak bölgeyi gösterir. Koordinatlar sol üstten başlayan görsel yüzdeleridir. Metin katmanları hesaba katılmaz.'}</small>
    </div>
  </details>
}
