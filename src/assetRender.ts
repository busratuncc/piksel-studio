import { assetCrop, validVariantSize, type AssetVariant } from './assetStudio'
import { paintOverlay } from './assetTypography'

export function drawAsset(canvas: HTMLCanvasElement, image: HTMLImageElement, variant: AssetVariant, preview: boolean) {
  if (!validVariantSize(variant.width, variant.height)) return false
  const crop = assetCrop(image.naturalWidth, image.naturalHeight, variant)
  if (!crop) return false
  const scale = preview ? Math.min(1, 480 / Math.max(variant.width, variant.height)) : 1
  canvas.width = Math.max(1, Math.round(variant.width * scale))
  canvas.height = Math.max(1, Math.round(variant.height * scale))
  const context = canvas.getContext('2d')
  if (!context) return false
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height)
  if (variant.overlay?.text.trim() && !paintOverlay(context, variant.overlay, variant.width, variant.height)) return false
  return true
}
