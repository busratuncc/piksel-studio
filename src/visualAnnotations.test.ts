import { describe, expect, it } from 'vitest'
import { assetPresets, assetRecipeSignature, newAssetVariant, validAnnotations, validateAssetRecipe } from './assetStudio'
import { annotationIsCurrent, createAnnotation } from './visualAnnotations'

const variant = newAssetVariant(assetPresets[0], 'square')
const hash = 'a'.repeat(64)

describe('visual point feedback', () => {
  it('validates points and trims feedback', () => {
    const point = createAnnotation('p1', 0.25, 0.75, '  Metni büyüt  ', variant, hash)!
    expect(point).toMatchObject({ x: 0.25, y: 0.75, note: 'Metni büyüt', resolved: false })
    expect(createAnnotation('p2', -0.1, 0.5, 'Not', variant, hash)).toBeNull()
    expect(createAnnotation('p2', 0.1, 0.5, ' ', variant, hash)).toBeNull()
    expect(validAnnotations([point, point])).toBe(false)
  })
  it('marks points stale when the source or visual settings change', () => {
    const point = createAnnotation('p1', 0.25, 0.75, 'Metni büyüt', variant, hash)!
    expect(annotationIsCurrent(point, variant, hash)).toBe(true)
    expect(annotationIsCurrent(point, { ...variant, zoom: 2 }, hash)).toBe(false)
    expect(annotationIsCurrent(point, variant, 'b'.repeat(64))).toBe(false)
  })
  it('persists validated points and detects feedback changes in the recipe', () => {
    const point = createAnnotation('p1', 0.25, 0.75, 'Metni büyüt', variant, hash)!
    const recipe = { sourceName: 'image.png', sourceHash: hash, updatedAt: '2027-01-01T00:00:00Z',
      variants: [{ ...variant, annotations: [point] }] }
    expect(validateAssetRecipe(recipe)).toBe(true)
    expect(validateAssetRecipe({ ...recipe, variants: [{ ...variant, annotations: [{ ...point, x: 2 }] }] })).toBe(false)
    expect(assetRecipeSignature(recipe)).not.toBe(assetRecipeSignature({ ...recipe,
      variants: [{ ...variant, annotations: [{ ...point, resolved: true }] }] }))
  })
})
