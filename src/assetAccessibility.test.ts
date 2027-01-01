import { describe, expect, it } from 'vitest'
import { accessibilityExport, accessibilityStatus, emptyAccessibility, reviewAccessibility } from './assetAccessibility'
import { assetPresets, assetRecipeSignature, newAssetVariant, validateAssetRecipe, type AssetVariant } from './assetStudio'

const hash = 'a'.repeat(64)
const variant = (): AssetVariant => newAssetVariant(assetPresets[0], 'square')
const reviewed = (): AssetVariant => {
  const item = { ...variant(), accessibility: { ...emptyAccessibility(), description: 'Masada bir fincan kahve.' } }
  return { ...item, accessibility: reviewAccessibility(item, hash)! }
}

describe('asset accessibility', () => {
  it('requires meaningful text or an explicit decorative review', () => {
    expect(accessibilityStatus(variant(), hash)).toBe('missing')
    const draft = { ...variant(), accessibility: { ...emptyAccessibility(), description: 'Kısa' } }
    expect(reviewAccessibility(draft, hash)).toBeNull()
    const decorative = { ...variant(), accessibility: { ...emptyAccessibility(), decorative: true } }
    expect(reviewAccessibility(decorative, hash)).not.toBeNull()
    expect(accessibilityStatus(reviewed(), hash)).toBe('reviewed')
  })
  it('invalidates reviews on crop, source and description changes', () => {
    const item = reviewed()
    expect(accessibilityStatus({ ...item, zoom: 2 }, hash)).toBe('stale')
    expect(accessibilityStatus(item, 'b'.repeat(64))).toBe('stale')
    expect(accessibilityStatus({ ...item, accessibility: { ...item.accessibility!, description: 'Başka bir açıklama.' } }, hash)).toBe('stale')
  })
  it('exports only reviewed text and marks decorative images with empty alt text', () => {
    const item = reviewed()
    const decorative = { ...variant(), accessibility: { ...emptyAccessibility(), decorative: true } }
    decorative.accessibility = reviewAccessibility(decorative, hash)!
    const outputs = accessibilityExport([
      { variant: item, file: 'one.png' }, { variant: { ...item, zoom: 2 }, file: 'two.png' },
      { variant: decorative, file: 'three.png' },
    ], hash).outputs
    expect(outputs[0].altText).toBe('Masada bir fincan kahve.')
    expect(outputs[1]).toMatchObject({ status: 'stale', altText: null })
    expect(outputs[2]).toMatchObject({ decorative: true, altText: '' })
  })
  it('validates and includes accessibility edits in recipe signatures', () => {
    const recipe = { sourceName: 'photo.png', sourceHash: hash, updatedAt: '2027-01-01T00:00:00Z', variants: [variant()] }
    const next = { ...recipe, variants: [reviewed()] }
    expect(validateAssetRecipe(next)).toBe(true)
    expect(assetRecipeSignature(next)).not.toBe(assetRecipeSignature(recipe))
    expect(validateAssetRecipe({ ...next, variants: [{ ...reviewed(), accessibility: { ...emptyAccessibility(), description: 'x'.repeat(301) } }] })).toBe(false)
  })
})
