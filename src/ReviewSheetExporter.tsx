import { useEffect, useRef, useState } from 'react'
import { Download, LayoutGrid } from 'lucide-react'
import type { AssetVariant } from './assetStudio'
import { drawAsset } from './assetRender'
import { contactSheetLayout, contactSheetVariants, sheetReviewLabel } from './assetContactSheet'
import './assetContactSheet.css'

function fitLine(context: CanvasRenderingContext2D, text: string, width: number) {
  const chars = Array.from(text.replace(/\s+/gu, ' ').trim())
  if (context.measureText(chars.join('')).width <= width) return chars.join('')
  while (chars.length && context.measureText(chars.join('') + '…').width > width) chars.pop()
  return chars.join('') + '…'
}

function noteLines(context: CanvasRenderingContext2D, text: string, width: number) {
  const chars = Array.from(text.replace(/\s+/gu, ' ').trim())
  const lines: string[] = []
  let line = ''
  for (let i = 0; i < chars.length; i++) {
    if (line && context.measureText(line + chars[i]).width > width) {
      if (lines.length === 2) { lines.push(fitLine(context, line + chars.slice(i).join(''), width)); return lines }
      lines.push(line.trimEnd()); line = ''
    }
    line += chars[i]
  }
  if (line) lines.push(line.trim())
  return lines
}

function paintSheet(canvas: HTMLCanvasElement, image: HTMLImageElement, variants: AssetVariant[], hash: string, notes: boolean, en: boolean) {
  const layout = contactSheetLayout(variants.length, notes)
  if (!layout) return false
  canvas.width = layout.width; canvas.height = layout.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return false
  ctx.fillStyle = '#f2f2ea'; ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#292d24'; ctx.font = 'bold 24px Arial'
  ctx.fillText('Piksel Studio · ' + (en ? 'Variant review' : 'Varyant değerlendirmesi'), 24, 34)
  ctx.font = '13px Arial'
  ctx.fillText((en ? 'Source SHA-256: ' : 'Kaynak SHA-256: ') + hash, 24, 60)
  for (const [index, variant] of variants.entries()) {
    const tile = layout.tiles[index]
    const preview = document.createElement('canvas')
    if (!drawAsset(preview, image, variant, true)) return false
    ctx.fillStyle = '#fff'; ctx.fillRect(tile.x, tile.y, tile.width, tile.height)
    const boxW = tile.width - 20, boxH = 244
    const scale = Math.min(boxW / preview.width, boxH / preview.height)
    const w = preview.width * scale, h = preview.height * scale
    ctx.fillStyle = '#e5e7db'; ctx.fillRect(tile.x + 10, tile.y + 10, boxW, boxH)
    ctx.drawImage(preview, tile.x + 10 + (boxW - w) / 2, tile.y + 10 + (boxH - h) / 2, w, h)
    ctx.fillStyle = '#292d24'; ctx.font = 'bold 17px Arial'
    ctx.fillText(fitLine(ctx, variant.name, boxW), tile.x + 10, tile.y + 276)
    ctx.font = '13px Arial'
    ctx.fillText(variant.width + ' × ' + variant.height + ' px · ' + sheetReviewLabel(variant, hash, en), tile.x + 10, tile.y + 298)
    if (notes) {
      ctx.font = '14px Arial'
      const note = variant.review?.note.trim() || ''
      ctx.fillText(en ? 'Review note' : 'Değerlendirme notu', tile.x + 10, tile.y + 329)
      noteLines(ctx, note, boxW).forEach((line, i) => ctx.fillText(line, tile.x + 10, tile.y + 348 + i * 17))
    }
    preview.width = 1; preview.height = 1
  }
  return true
}

export function AssetContactSheet({ variants, image, sourceHash, en, disabled }: {
  variants: AssetVariant[]; image: HTMLImageElement; sourceHash: string; en: boolean; disabled: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [open, setOpen] = useState(false)
  const [shortlist, setShortlist] = useState(false)
  const [notes, setNotes] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const items = contactSheetVariants(variants, sourceHash, shortlist)
  useEffect(() => {
    if (!open || !canvas.current) return
    setError('')
    try { setReady(paintSheet(canvas.current, image, items, sourceHash, notes, en)) }
    catch { setReady(false); setError(en ? 'Sheet could not be rendered.' : 'Pano oluşturulamadı.') }
  }, [open, image, variants, sourceHash, shortlist, notes, en])
  const download = () => {
    if (!canvas.current || !ready || disabled) return
    canvas.current.toBlob(blob => {
      if (!blob) { setError(en ? 'PNG export failed.' : 'PNG dışa aktarılamadı.'); return }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a'); link.href = url; link.download = 'piksel-variant-review.png'; link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }
  return <details className="asset-contact-sheet" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><LayoutGrid size={16}/> {en ? 'Shareable review sheet' : 'Paylaşılabilir değerlendirme panosu'}</summary>
    {open && <div className="contact-sheet-body">
      <p>{en ? 'Preview a PNG containing the selected outputs. Review notes are private by default.' : 'Çıktıları içeren PNG panosunu önizle. Değerlendirme notları varsayılan olarak eklenmez.'}</p>
      <label><input type="checkbox" checked={shortlist} onChange={event => setShortlist(event.target.checked)}/>
        {en ? 'Current shortlist only' : 'Yalnızca güncel seçki'}</label>
      <label><input type="checkbox" checked={notes} onChange={event => setNotes(event.target.checked)}/>
        {en ? 'Include review notes in the shared image' : 'Değerlendirme notlarını paylaşılan görsele ekle'}</label>
      {!ready && <p role="status">{error || (items.length ? (en ? 'A variant could not be rendered. Check dimensions and text.' : 'Bir varyant çizilemedi. Boyutları ve metni kontrol et.') : (en ? 'No current shortlisted variants.' : 'Güncel seçkide varyant yok.'))}</p>}
      <canvas ref={canvas} className="contact-sheet-preview" role="img" aria-label={en ? 'Review sheet preview' : 'Değerlendirme panosu önizlemesi'} hidden={!ready}/>
      <button type="button" className="button button-secondary" disabled={!ready || disabled} onClick={download}><Download size={15}/> PNG</button>
    </div>}
  </details>
}
