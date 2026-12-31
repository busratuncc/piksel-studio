import { assetCrop, overlayAlignments, overlayPositions, validSubjectRegion, type AssetVariant, type SubjectRegion, type TextOverlay } from './assetStudio'

type Rect = { x: number; y: number; width: number; height: number }
type TextBox = { boxX: number; boxY: number; boxWidth: number; boxHeight: number }
export type TextPlacement = Pick<TextOverlay, 'align' | 'position'>

export function projectedSubject(width: number, height: number, variant: AssetVariant, region: SubjectRegion): Rect | null {
  if (!validSubjectRegion(region)) return null
  const crop = assetCrop(width, height, variant)
  if (!crop) return null
  const left = Math.max(crop.x, region.x * width), top = Math.max(crop.y, region.y * height)
  const right = Math.min(crop.x + crop.width, (region.x + region.width) * width)
  const bottom = Math.min(crop.y + crop.height, (region.y + region.height) * height)
  if (right <= left || bottom <= top) return null
  return { x: (left - crop.x) / crop.width * variant.width, y: (top - crop.y) / crop.height * variant.height,
    width: (right - left) / crop.width * variant.width, height: (bottom - top) / crop.height * variant.height }
}

export function subjectTextOverlap(subject: Rect, box: TextBox) {
  if (subject.width <= 0 || subject.height <= 0) return 0
  const width = Math.max(0, Math.min(subject.x + subject.width, box.boxX + box.boxWidth) - Math.max(subject.x, box.boxX))
  const height = Math.max(0, Math.min(subject.y + subject.height, box.boxY + box.boxHeight) - Math.max(subject.y, box.boxY))
  return Math.max(0, Math.min(1, width * height / (subject.width * subject.height)))
}

export function suggestTextPlacement(subject: Rect, box: TextBox, width: number, height: number) {
  const current = subjectTextOverlap(subject, box)
  const margin = Math.min(width, height) * 0.08
  let best: { placement: TextPlacement; overlap: number; distance: number } | null = null
  for (const align of overlayAlignments) for (const position of overlayPositions) {
    const x = align === 'left' ? margin : align === 'right' ? width - margin - box.boxWidth : (width - box.boxWidth) / 2
    const y = position === 'top' ? margin : position === 'bottom' ? height - margin - box.boxHeight : (height - box.boxHeight) / 2
    const overlap = subjectTextOverlap(subject, { ...box, boxX: x, boxY: y })
    const distance = Math.hypot((x - box.boxX) / width, (y - box.boxY) / height)
    if (!best || overlap < best.overlap - 1e-8 || (Math.abs(overlap - best.overlap) <= 1e-8 && distance < best.distance)) {
      best = { placement: { align, position }, overlap, distance }
    }
  }
  return { current, suggestion: best && best.overlap < current - 1e-8 ? best : null }
}
