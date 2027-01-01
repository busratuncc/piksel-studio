import type { AssetVariant, VisualAnnotation } from './assetStudio'
import { visualSignature } from './assetReview'

export function annotationIsCurrent(annotation: VisualAnnotation, variant: AssetVariant, sourceHash: string) {
  return annotation.signature === visualSignature(variant, sourceHash)
}
export function createAnnotation(id: string, x: number, y: number, note: string, variant: AssetVariant, sourceHash: string): VisualAnnotation | null {
  if (!id || id.length > 80 || !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1 ||
    note.trim().length < 2 || note.trim().length > 200) return null
  return { id, x, y, note: note.trim(), resolved: false, signature: visualSignature(variant, sourceHash) }
}
