import { assetCrop, type AssetVariant } from './assetStudio'

type Rect = { x: number; y: number; width: number; height: number }
const area = (rect: Rect) => rect.width * rect.height

export function cropImpact(width: number, height: number, a: AssetVariant, b: AssetVariant) {
  const first = assetCrop(width, height, a), second = assetCrop(width, height, b)
  if (!first || !second || !area(first) || !area(second)) return null
  const x = Math.max(first.x, second.x), y = Math.max(first.y, second.y)
  const w = Math.max(0, Math.min(first.x + first.width, second.x + second.width) - x)
  const h = Math.max(0, Math.min(first.y + first.height, second.y + second.height) - y)
  // Touching edges can differ by a floating-point rounding error.
  const epsilon = Math.max(width, height) * 1e-10
  const intersection = w > epsilon && h > epsilon ? { x, y, width: w, height: h } : null
  const shared = intersection ? area(intersection) : 0
  const shift = Math.hypot(first.x + first.width / 2 - second.x - second.width / 2,
    first.y + first.height / 2 - second.y - second.height / 2) / Math.hypot(width, height)
  return { first, second, intersection, retainedA: shared / area(first), retainedB: shared / area(second),
    overlap: shared / (area(first) + area(second) - shared), shift }
}
