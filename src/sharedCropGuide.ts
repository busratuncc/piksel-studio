import { assetCrop, validVariantSize, type AssetVariant } from './assetStudio'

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
