import { useState } from 'react'
import { Scan } from 'lucide-react'
import type { AssetVariant } from './assetStudio'
import { cropImpact } from './cropImpact'
import './cropImpact.css'

export function CropImpactMap({ image, a, b, labelA, labelB, en }: {
  image: HTMLImageElement; a: AssetVariant; b: AssetVariant; labelA: string; labelB: string; en: boolean
}) {
  const [open, setOpen] = useState(false)
  const width = image.naturalWidth, height = image.naturalHeight
  const impact = open ? cropImpact(width, height, a, b) : null
  const percent = (n: number) => (n * 100).toLocaleString(en ? 'en-US' : 'tr-TR', { maximumFractionDigits: 1 }) + '%'
  return <details className="crop-impact-map" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><Scan size={16}/> {en ? 'Crop impact map' : 'Kırpma etki haritası'}</summary>
    {open && (impact ? <div className="crop-impact-body">
      <p>{en ? 'Both crop boundaries are shown on the same source image.' : 'İki kırpmanın sınırları aynı kaynak görsel üzerinde gösterilir.'}</p>
      <div className="crop-impact-image">
        <img src={image.src} alt={en ? 'Source image for crop comparison' : 'Kırpma karşılaştırması için kaynak görsel'}/>
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <rect {...impact.first} className="crop-impact-a" vectorEffect="non-scaling-stroke"/>
          <rect {...impact.second} className="crop-impact-b" vectorEffect="non-scaling-stroke"/>
          {impact.intersection && <rect {...impact.intersection} className="crop-impact-shared"/>}
        </svg>
      </div>
      <div className="crop-impact-legend">
        <span><i className="crop-key-a"/> A · {labelA}</span><span><i className="crop-key-b"/> B · {labelB}</span>
        <span><i className="crop-key-shared"/> {en ? 'Shared area' : 'Ortak alan'}</span>
      </div>
      <div className="crop-impact-metrics">
        <div><small>{en ? 'A covered by B' : 'A alanının B ile ortak kısmı'}</small><b>{percent(impact.retainedA)}</b></div>
        <div><small>{en ? 'B covered by A' : 'B alanının A ile ortak kısmı'}</small><b>{percent(impact.retainedB)}</b></div>
        <div><small>{en ? 'Intersection / union' : 'Kesişim / birleşim'}</small><b>{percent(impact.overlap)}</b></div>
        <div><small>{en ? 'Center shift / source diagonal' : 'Merkez kayması / kaynak köşegeni'}</small><b>{percent(impact.shift)}</b></div>
      </div>
      <small>{en ? 'Measurements use crop rectangles in source pixels. Text overlays are excluded.' : 'Ölçümler kaynak pikselindeki kırpma dikdörtgenlerine dayanır. Metin katmanları dahil değildir.'}</small>
    </div> : <p role="status">{en ? 'Crop geometry is unavailable.' : 'Kırpma geometrisi hesaplanamadı.'}</p>)}
  </details>
}
