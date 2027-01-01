import { visualSignature } from './assetReview'
import type { AssetAccessibility, AssetVariant } from './assetStudio'

export const emptyAccessibility = (): AssetAccessibility => ({ description: '', decorative: false, signature: '' })
export function accessibilitySignature(variant: AssetVariant, sourceHash: string) {
  const entry = variant.accessibility ?? emptyAccessibility()
  return JSON.stringify([visualSignature(variant, sourceHash), entry.decorative, entry.description.trim()])
}
export function validAccessibilityText(entry: AssetAccessibility) {
  return entry.description.length <= 300 && (entry.decorative || entry.description.trim().length >= 8)
}
export function accessibilityStatus(variant: AssetVariant, sourceHash: string) {
  const entry = variant.accessibility
  if (!entry || (!entry.decorative && !entry.description.trim())) return 'missing' as const
  if (!entry.signature || !validAccessibilityText(entry)) return 'draft' as const
  return entry.signature === accessibilitySignature(variant, sourceHash) ? 'reviewed' as const : 'stale' as const
}
export function reviewAccessibility(variant: AssetVariant, sourceHash: string): AssetAccessibility | null {
  const entry = variant.accessibility
  if (!entry || !validAccessibilityText(entry)) return null
  return { ...entry, description: entry.description.trim(), signature: accessibilitySignature(variant, sourceHash) }
}
export function accessibilityExport(items: Array<{ variant: AssetVariant; file: string }>, sourceHash: string) {
  return { format: 'piksel-asset-accessibility', version: 1, outputs: items.map(({ variant, file }) => {
    const status = accessibilityStatus(variant, sourceHash)
    const entry = variant.accessibility
    return { file, status, decorative: status === 'reviewed' ? entry!.decorative : null,
      altText: status === 'reviewed' ? (entry!.decorative ? '' : entry!.description.trim()) : null }
  }) }
}
