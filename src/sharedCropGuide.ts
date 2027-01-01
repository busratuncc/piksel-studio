import { assetCrop, validSubjectRegion, validVariantSize, type AssetVariant, type SubjectRegion } from './assetStudio'
import { subjectVisibility } from './subjectCrop'

export type CropRect = { x: number; y: number; width: number; height: number }
export function sharedCropGuide(width: number, height: number, variants: AssetVariant[]) {
  if (variants.length < 2 || variants.length > 8 || new Set(variants.map(v => v.id)).size !== variants.length ||
    !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null
  const crops: Array<{ variant: AssetVariant; crop: CropRect }> = []
  for (const variant of variants) {
    if (!validVariantSize(variant.width, variant.height) || variant.x < 0 || variant.x > 1 ||
      variant.y < 0 || variant.y > 1 || variant.zoom < 1 || variant.zoom > 3) return null
    const crop = assetCrop(width, height, variant)
    if (!crop || crop.width <= 0 || crop.height <= 0) return null
    crops.push({ variant, crop })
  }
  const x = Math.max(...crops.map(item => item.crop.x)), y = Math.max(...crops.map(item => item.crop.y))
  const right = Math.min(...crops.map(item => item.crop.x + item.crop.width))
  const bottom = Math.min(...crops.map(item => item.crop.y + item.crop.height))
  const epsilon = Math.max(width, height) * 1e-10
  const shared = right - x > epsilon && bottom - y > epsilon ? { x, y, width: right - x, height: bottom - y } : null
  const normalize = (rect: CropRect, base: CropRect): CropRect => ({
    x: (rect.x - base.x) / base.width, y: (rect.y - base.y) / base.height,
    width: rect.width / base.width, height: rect.height / base.height,
  })
  return { shared, sourceRegion: shared ? normalize(shared, { x: 0, y: 0, width, height }) : null,
    outputs: crops.map(({ variant, crop }) => ({ variant, crop, region: shared ? normalize(shared, crop) : null })) }
}

export function sharedCropExport(width: number, height: number, hash: string, variants: AssetVariant[]) {
  const guide = sharedCropGuide(width, height, variants)
  if (!guide?.shared) return null
  return { format: 'piksel-shared-crop-guide', version: 1, source: { sha256: hash, width, height },
    sourceRegion: guide.sourceRegion, outputs: guide.outputs.map(({ variant, crop, region }) => ({
      id: variant.id, name: variant.name, width: variant.width, height: variant.height, crop, region,
    })) }
}

// Explore common focal points on the same 1% grid as the editor's focus controls.
export function suggestSharedCropFocus(width: number, height: number, variants: AssetVariant[], subject?: SubjectRegion) {
  const baseline = sharedCropGuide(width, height, variants)
  if (!baseline || (subject && !validSubjectRegion(subject))) return null
  const fraction = (rect: CropRect | null) => rect ? rect.width * rect.height / (width * height) : 0
  const before = fraction(baseline.shared)
  const visibility = subject ? variants.map(v => subjectVisibility(width, height, v, subject) ?? 0) : []
  const grid = (values: number[]) => [...new Set(values.filter(Number.isFinite).map(n => Math.round(Math.max(0, Math.min(1, n)) * 100) / 100))]
  const xs = grid([0.5, ...variants.map(v => v.x), ...baseline.outputs.map(o => (o.crop.x + o.crop.width / 2) / width),
    ...(subject ? [subject.x + subject.width / 2] : [])])
  const ys = grid([0.5, ...variants.map(v => v.y), ...baseline.outputs.map(o => (o.crop.y + o.crop.height / 2) / height),
    ...(subject ? [subject.y + subject.height / 2] : [])])
  let best: { focus: { x: number; y: number }; after: number; movement: number; shared: CropRect } | null = null
  for (const x of xs) for (const y of ys) {
    const next = variants.map(v => ({ ...v, x, y }))
    if (subject && next.some((v, i) => (subjectVisibility(width, height, v, subject) ?? 0) + 1e-8 < visibility[i])) continue
    const guide = sharedCropGuide(width, height, next)
    const after = fraction(guide?.shared ?? null)
    if (!guide?.shared || after <= before + 1e-8) continue
    const movement = variants.reduce((sum, v) => sum + Math.hypot(v.x - x, v.y - y), 0)
    if (!best || after > best.after + 1e-8 || (Math.abs(after - best.after) <= 1e-8 && movement < best.movement)) {
      best = { focus: { x, y }, after, movement, shared: guide.shared }
    }
  }
  return best ? { ...best, before } : null
}
