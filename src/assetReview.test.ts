import { describe, expect, it } from 'vitest'
import { assetPresets, assetRecipeSignature, newAssetVariant, newTextOverlay, validateAssetRecipe } from './assetStudio'
import { exportVariantSettings, isCurrentReview, reviewedShortlist, visualSignature } from './assetReview'

const hash = 'a'.repeat(64)
const variant = () => newAssetVariant(assetPresets[0], 'square')
const reviewed = () => {
  const item = variant()
  return { ...item, review: { shortlisted: true, note: 'Ekip içi not', signature: visualSignature(item, hash) } }
}
describe('variant review', () => {
  it('invalidates a selection when the image, crop or typography changes', () => {
    const item = reviewed()
    expect(isCurrentReview(item, hash)).toBe(true)
    expect(isCurrentReview(item, 'b'.repeat(64))).toBe(false)
    expect(isCurrentReview({ ...item, zoom: 2 }, hash)).toBe(false)
    expect(isCurrentReview({ ...item, overlay: { ...newTextOverlay(), text: 'Yeni' } }, hash)).toBe(false)
    expect(reviewedShortlist([{ ...item, zoom: 2 }], hash).stale).toHaveLength(1)
    expect(reviewedShortlist([item], hash).selected[0].index).toBe(0)
  })
  it('keeps review notes in the recipe and excludes them from package settings', () => {
    const item = reviewed()
    const recipe = { sourceName: 'a.png', sourceHash: hash, updatedAt: '2027-01-01T00:00:00Z', variants: [item] }
    expect(validateAssetRecipe(recipe)).toBe(true)
    expect(validateAssetRecipe({ ...recipe, variants: [{ ...item, review: { ...item.review, note: 'x'.repeat(301) } }] })).toBe(false)
    expect(assetRecipeSignature(recipe)).not.toBe(assetRecipeSignature({ ...recipe, variants: [{ ...item, review: { ...item.review, note: 'Yeni not' } }] }))
    expect(exportVariantSettings(item)).not.toHaveProperty('review')
  })
})
