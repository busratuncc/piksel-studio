import { useEffect, useRef, useState } from 'react'
import { Download, FileImage } from 'lucide-react'
import type { AssetVariant } from './assetStudio'
import { drawAsset } from './assetRender'
import { annotationReportEntries, wrapReportText } from './annotationReport'
import './annotationReport.css'

function paintReport(canvas: HTMLCanvasElement, image: HTMLImageElement, variant: AssetVariant, hash: string, resolved: boolean, en: boolean) {
  const { entries } = annotationReportEntries(variant, hash, resolved)
  if (!entries.length) return false
  const ctx = canvas.getContext('2d')
  if (!ctx) return false
  ctx.font = '18px Arial'
  const lines = entries.map(({ annotation }) => wrapReportText(annotation.note, 960, text => ctx.measureText(text).width))
  const legendTop = 730
  const height = legendTop + lines.reduce((sum, row) => sum + 40 + row.length * 24, 0) + 24
  const preview = document.createElement('canvas')
  if (!drawAsset(preview, image, variant, true, 1200)) return false
  canvas.width = 1080; canvas.height = height
  ctx.fillStyle = '#f4f4ed'; ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#292d24'; ctx.font = 'bold 25px Arial'
  ctx.fillText('Piksel Studio · ' + (en ? 'Point feedback' : 'Noktasal geri bildirim'), 40, 36)
  ctx.font = '18px Arial'
  const title = wrapReportText(variant.name, 990, text => ctx.measureText(text).width)[0] ?? ''
  ctx.fillText(title + ' · ' + variant.width + ' × ' + variant.height + ' px', 40, 64, 1000)
  ctx.font = '13px Arial'; ctx.fillText('SHA-256: ' + hash, 40, 88)
  const scale = Math.min(1000 / preview.width, 600 / preview.height)
  const w = preview.width * scale, h = preview.height * scale
  const x = (1080 - w) / 2, y = 106 + (600 - h) / 2
  ctx.fillStyle = '#e1e4d5'; ctx.fillRect(40, 106, 1000, 600)
  ctx.drawImage(preview, x, y, w, h)
  preview.width = 1; preview.height = 1
  for (const { number, annotation } of entries) {
    const px = x + annotation.x * w, py = y + annotation.y * h
    ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2)
    ctx.fillStyle = annotation.resolved ? '#52733d' : '#8d4b2b'; ctx.fill()
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke()
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(String(number), px, py)
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#292d24'; ctx.font = 'bold 20px Arial'
  ctx.fillText(en ? 'Feedback' : 'Geri bildirimler', 40, legendTop + 16)
  let top = legendTop + 36
  entries.forEach(({ number, annotation }, index) => {
    ctx.font = 'bold 16px Arial'; ctx.fillStyle = '#42502e'
    ctx.fillText('#' + number + ' · ' + (annotation.resolved ? (en ? 'Resolved' : 'Çözüldü') : (en ? 'Open' : 'Açık')) +
      ' · ' + Math.round(annotation.x * 100) + '%, ' + Math.round(annotation.y * 100) + '%', 40, top + 16)
    ctx.font = '18px Arial'; ctx.fillStyle = '#292d24'
    lines[index].forEach((line, i) => ctx.fillText(line, 40, top + 40 + i * 24))
    top += 40 + lines[index].length * 24
  })
  return true
}

export function AnnotationReportExporter({ variant, image, sourceHash, en }: {
  variant: AssetVariant; image: HTMLImageElement; sourceHash: string; en: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [open, setOpen] = useState(false)
  const [resolved, setResolved] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const report = annotationReportEntries(variant, sourceHash, resolved)
  useEffect(() => {
    if (!open || !canvas.current) return
    setError('')
    try { setReady(paintReport(canvas.current, image, variant, sourceHash, resolved, en)) }
    catch { setReady(false); setError(en ? 'Report could not be rendered.' : 'Rapor oluşturulamadı.') }
  }, [open, image, variant, sourceHash, resolved, en])
  const download = () => {
    if (!canvas.current || !ready) return
    canvas.current.toBlob(blob => {
      if (!blob) { setError(en ? 'PNG export failed.' : 'PNG dışa aktarılamadı.'); return }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a'); link.href = url; link.download = 'piksel-point-feedback.png'; link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }
  return <details className="annotation-report" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><FileImage size={15}/> {en ? 'Share point feedback report' : 'Noktasal geri bildirim raporu paylaş'}</summary>
    {open && <div className="annotation-report-body">
      <p>{en ? 'The PNG includes the preview and current point notes. Outdated points are excluded.' : 'PNG, önizlemeyi ve güncel nokta notlarını içerir. Eski noktalar dışarıda bırakılır.'}</p>
      <label><input type="checkbox" checked={resolved} onChange={event => setResolved(event.target.checked)}/>
        {en ? 'Include resolved points' : 'Çözülen noktaları ekle'}</label>
      <small>{report.entries.length} {en ? 'included' : 'dahil'} · {report.stale} {en ? 'outdated excluded' : 'eski hariç'}
        {report.resolved > 0 && (' · ' + report.resolved + (en ? ' resolved excluded' : ' çözülen hariç'))}</small>
      {!ready && <p role="status">{error || (en ? 'No report available. Check the preview and current points.' : 'Rapor yok. Önizlemeyi ve güncel noktaları kontrol et.')}</p>}
      <canvas ref={canvas} hidden={!ready} role="img" aria-label={en ? 'Point feedback report preview' : 'Noktasal geri bildirim raporu önizlemesi'}/>
      <button type="button" className="button button-secondary" disabled={!ready} onClick={download}>
        <Download size={14}/> {en ? 'Download PNG with notes' : 'Notlarla PNG indir'}</button>
      {error && ready && <p role="alert">{error}</p>}
    </div>}
  </details>
}
