import type { TextPlacement } from './subjectTextPlacement'
import type { CropRect } from './sharedCropGuide'

export type SafetyInsets = { top: number; right: number; bottom: number; left: number }
export const safetyPresets = {
  balanced: { top: 8, right: 8, bottom: 8, left: 8 },
  portrait: { top: 12, right: 8, bottom: 20, left: 8 },
  wide: { top: 10, right: 12, bottom: 10, left: 12 },
}
export type SafetyPreset = keyof typeof safetyPresets | 'custom'

// Insets are percentages of the output. Leave at least 10% on each axis.
export function validSafetyInsets(i: SafetyInsets) {
  return [i.top, i.right, i.bottom, i.left].every(n => Number.isFinite(n) && n >= 0 && n <= 45)
    && i.top + i.bottom <= 90 && i.left + i.right <= 90
}
export function safetyRect(width: number, height: number, i: SafetyInsets): CropRect | null {
  if (![width, height].every(n => Number.isFinite(n) && n > 0) || !validSafetyInsets(i)) return null
  return { x: width * i.left / 100, y: height * i.top / 100,
    width: width * (100 - i.left - i.right) / 100, height: height * (100 - i.top - i.bottom) / 100 }
}
export function rectCoverage(rect: CropRect, within: CropRect) {
  if (![rect.x, rect.y, rect.width, rect.height, within.x, within.y, within.width, within.height].every(Number.isFinite)
    || rect.width <= 0 || rect.height <= 0 || within.width <= 0 || within.height <= 0) return null
  const w = Math.max(0, Math.min(rect.x + rect.width, within.x + within.width) - Math.max(rect.x, within.x))
  const h = Math.max(0, Math.min(rect.y + rect.height, within.y + within.height) - Math.max(rect.y, within.y))
  return Math.max(0, Math.min(1, w * h / (rect.width * rect.height)))
}
export type PlacementCandidate = { placement: TextPlacement; box: CropRect }
export function suggestSafeTextPlacement(current: CropRect, safe: CropRect, candidates: PlacementCandidate[], subject?: CropRect | null) {
  const coverage = rectCoverage(current, safe)
  if (coverage === null) return null
  const overlap = (box: CropRect) => subject ? rectCoverage(subject, box) ?? 0 : 0
  const currentOverlap = overlap(current)
  let best: { placement: TextPlacement; coverage: number; distance: number } | null = null
  for (const candidate of candidates) {
    const next = rectCoverage(candidate.box, safe)
    if (next === null || next <= coverage + 1e-8 || overlap(candidate.box) > currentOverlap + 1e-8) continue
    const distance = Math.hypot(candidate.box.x - current.x, candidate.box.y - current.y) / Math.max(safe.width, safe.height)
    if (!best || next > best.coverage + 1e-8 || (Math.abs(next - best.coverage) <= 1e-8 && distance < best.distance))
      best = { placement: candidate.placement, coverage: next, distance }
  }
  return best
}
