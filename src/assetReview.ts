import type { AssetVariant } from './assetStudio'

export function visualSignature(variant: AssetVariant, sourceHash: string) {
  const o = variant.overlay
  return JSON.stringify([sourceHash, variant.name, variant.width, variant.height, variant.x, variant.y, variant.zoom,
    o ? [o.text, o.font, o.align, o.position, o.size, o.color, o.panel, o.panelColor ?? ''] : null])
}
export function isCurrentReview(variant: AssetVariant, sourceHash: string) {
  return !!variant.review && variant.review.signature === visualSignature(variant, sourceHash)
}
export function reviewedShortlist(variants: AssetVariant[], sourceHash: string) {
  const selected = variants.map((variant, index) => ({ variant, index })).filter(item => item.variant.review?.shortlisted)
  return { selected: selected.filter(item => isCurrentReview(item.variant, sourceHash)),
    stale: selected.filter(item => !isCurrentReview(item.variant, sourceHash)) }
}
export function exportVariantSettings(variant: AssetVariant): Omit<AssetVariant, 'review'> {
  const { id, name, width, height, x, y, zoom, overlay } = variant
  return { id, name, width, height, x, y, zoom, overlay }
}
