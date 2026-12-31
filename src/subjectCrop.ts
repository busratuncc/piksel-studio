import { assetCrop, validSubjectRegion, type AssetVariant, type SubjectRegion } from './assetStudio'

export function regionFromPoints(a: { x: number; y: number }, b: { x: number; y: number }): SubjectRegion | null {
  const clamp = (n: number) => Math.max(0, Math.min(1, n))
  const x = Math.min(clamp(a.x), clamp(b.x)), y = Math.min(clamp(a.y), clamp(b.y))
  const region = { x, y, width: Math.max(clamp(a.x), clamp(b.x)) - x, height: Math.max(clamp(a.y), clamp(b.y)) - y }
  return validSubjectRegion(region) ? region : null
}

export function subjectVisibility(width: number, height: number, variant: AssetVariant, region: SubjectRegion) {
  if (!validSubjectRegion(region)) return null
  const crop = assetCrop(width, height, variant)
  if (!crop) return null
  const left = Math.max(crop.x, region.x * width), top = Math.max(crop.y, region.y * height)
  const right = Math.min(crop.x + crop.width, (region.x + region.width) * width)
  const bottom = Math.min(crop.y + crop.height, (region.y + region.height) * height)
  return Math.max(0, Math.min(1, Math.max(0, right - left) * Math.max(0, bottom - top) / (region.width * width * region.height * height)))
}

export function suggestSubjectCrop(width: number, height: number, variant: AssetVariant, region: SubjectRegion) {
  if (!validSubjectRegion(region)) return null
  const base = assetCrop(width, height, { ...variant, x: 0.5, y: 0.5, zoom: 1 })
  if (!base) return null
  const maxZoom = Math.min(3, base.width / (region.width * width), base.height / (region.height * height))
  if (maxZoom < 1 - 1e-9) return null
  const zoom = Math.max(1, Math.floor(Math.min(variant.zoom, maxZoom) * 20 + 1e-9) / 20)
  const next = { x: region.x + region.width / 2, y: region.y + region.height / 2, zoom }
  return (subjectVisibility(width, height, { ...variant, ...next }, region) ?? 0) >= 1 - 1e-8 ? next : null
}
