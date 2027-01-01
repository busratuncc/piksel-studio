import type { AssetVariant } from './assetStudio'
import { isCurrentReview } from './assetReview'

export function contactSheetLayout(count: number, includeNotes: boolean) {
  if (!Number.isInteger(count) || count < 1 || count > 8) return null
  const columns = count === 1 ? 1 : 2
  const rows = Math.ceil(count / columns)
  const margin = 24, gap = 16, header = 88, footer = 32
  const tileWidth = 520, tileHeight = includeNotes ? 400 : 328
  return { width: margin * 2 + columns * tileWidth + (columns - 1) * gap,
    height: header + rows * tileHeight + (rows - 1) * gap + footer,
    tiles: Array.from({ length: count }, (_, index) => ({
      x: margin + index % columns * (tileWidth + gap),
      y: header + Math.floor(index / columns) * (tileHeight + gap),
      width: tileWidth, height: tileHeight,
    })) }
}

export function contactSheetVariants(variants: AssetVariant[], hash: string, shortlistOnly: boolean) {
  return shortlistOnly ? variants.filter(item => item.review?.shortlisted && isCurrentReview(item, hash)) : variants
}

export function sheetReviewLabel(variant: AssetVariant, hash: string, en: boolean) {
  if (!variant.review?.shortlisted) return en ? 'Not shortlisted' : 'Seçkide değil'
  return isCurrentReview(variant, hash) ? (en ? 'Shortlisted' : 'Seçkide') : (en ? 'Review outdated' : 'İnceleme eski')
}
