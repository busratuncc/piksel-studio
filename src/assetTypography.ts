import { contrastRatio } from './contrastUtils'
import type { TextOverlay } from './assetStudio'

const families: Record<TextOverlay['font'], string> = {
  sans: 'Arial, sans-serif', serif: 'Georgia, serif', mono: '"Courier New", monospace'
}
export const overlayFont = (font: TextOverlay['font'], size: number) => '700 ' + size + 'px ' + families[font]
export const overlayPanelColor = (panel: TextOverlay['panel'], custom?: string) => panel === 'dark' ? '#141414' : panel === 'light' ? '#FFFFFF' : panel === 'custom' ? custom ?? '#141414' : null
type Measure = (text: string, size: number, font: TextOverlay['font']) => number

function wrap(text: string, width: number, size: number, font: TextOverlay['font'], measure: Measure) {
  const lines: string[] = []
  for (const paragraph of text.trim().split(/\r?\n/u)) {
    let line = ''
    for (const word of paragraph.trim().split(/\s+/u).filter(Boolean)) {
      const combined = line ? line + ' ' + word : word
      if (measure(combined, size, font) <= width) { line = combined; continue }
      if (line) { lines.push(line); line = '' }
      for (const char of Array.from(word)) {
        if (line && measure(line + char, size, font) > width) { lines.push(line); line = '' }
        line += char
      }
    }
    lines.push(line)
  }
  return lines
}

export function layoutOverlay(overlay: TextOverlay, width: number, height: number, measure: Measure) {
  const unit = Math.min(width, height)
  const margin = unit * 0.08
  const padding = overlay.panel === 'none' ? 0 : unit * 0.025
  const maxWidth = width - 2 * (margin + padding)
  const maxHeight = height - 2 * (margin + padding)
  const candidate = (size: number) => {
    const lines = wrap(overlay.text, maxWidth, size, overlay.font, measure)
    const lineHeight = size * 1.2
    const textWidth = Math.max(0, ...lines.map(line => measure(line, size, overlay.font)))
    return { size, lines, lineHeight, textWidth, fits: lines.length <= 4 && lines.length * lineHeight <= maxHeight && textWidth <= maxWidth }
  }
  let result = candidate(unit * overlay.size / 100)
  if (!result.fits) {
    let low = unit * 0.02, high = unit * overlay.size / 100
    result = candidate(low)
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2
      const next = candidate(mid)
      if (next.fits) { result = next; low = mid } else high = mid
    }
  }
  const boxWidth = result.textWidth + 2 * padding
  const boxHeight = result.lines.length * result.lineHeight + 2 * padding
  const boxX = overlay.align === 'left' ? margin : overlay.align === 'right' ? width - margin - boxWidth : (width - boxWidth) / 2
  const boxY = overlay.position === 'top' ? margin : overlay.position === 'bottom' ? height - margin - boxHeight : (height - boxHeight) / 2
  const textX = overlay.align === 'left' ? boxX + padding : overlay.align === 'right' ? boxX + boxWidth - padding : width / 2
  const panelColor = overlayPanelColor(overlay.panel, overlay.panelColor)
  return { ...result, boxX, boxY, boxWidth, boxHeight, textX, textY: boxY + padding, panelColor,
    contrast: panelColor ? contrastRatio(overlay.color, panelColor) : null }
}

export function browserOverlayLayout(overlay: TextOverlay, width: number, height: number) {
  const context = document.createElement('canvas').getContext('2d')
  if (!context) return null
  return layoutOverlay(overlay, width, height, (text, size, font) => {
    context.font = overlayFont(font, size)
    return context.measureText(text).width
  })
}

export function paintOverlay(context: CanvasRenderingContext2D, overlay: TextOverlay, width: number, height: number) {
  const layout = layoutOverlay(overlay, width, height, (text, size, font) => {
    context.font = overlayFont(font, size)
    return context.measureText(text).width
  })
  if (!layout.fits) return false
  context.save()
  context.scale(context.canvas.width / width, context.canvas.height / height)
  if (layout.panelColor) {
    context.fillStyle = layout.panelColor
    context.fillRect(layout.boxX, layout.boxY, layout.boxWidth, layout.boxHeight)
  }
  context.font = overlayFont(overlay.font, layout.size)
  context.fillStyle = overlay.color
  context.textAlign = overlay.align
  context.textBaseline = 'top'
  layout.lines.forEach((line, index) => context.fillText(line, layout.textX, layout.textY + index * layout.lineHeight))
  context.restore()
  return true
}
