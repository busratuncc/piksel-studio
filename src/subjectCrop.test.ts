import { describe, expect, it } from 'vitest'
import { assetPresets, assetRecipeSignature, newAssetVariant, validateAssetRecipe, validSubjectRegion } from './assetStudio'
import { regionFromPoints, subjectVisibility, suggestSubjectCrop } from './subjectCrop'

const square = () => newAssetVariant(assetPresets[0], 'square')
describe('subject crop protection', () => {
  it('normalizes dragged rectangles and rejects invalid regions', () => {
    expect(regionFromPoints({ x: 0.8, y: 0.9 }, { x: 0.2, y: 0.1 })).toMatchObject({ x: 0.2, y: 0.1 })
    expect(regionFromPoints({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 })).toBeNull()
    expect(validSubjectRegion({ x: 0.8, y: 0, width: 0.3, height: 0.2 })).toBe(false)
  })
  it('measures partial coverage and recovers a subject near the edge', () => {
    const region = { x: 0.8, y: 0.3, width: 0.18, height: 0.3 }
    expect(subjectVisibility(2000, 1000, square(), region)).toBe(0)
    const suggestion = suggestSubjectCrop(2000, 1000, square(), region)!
    expect(subjectVisibility(2000, 1000, { ...square(), ...suggestion }, region)).toBeCloseTo(1)
  })
  it('reduces zoom only when necessary and reports impossible aspect ratios', () => {
    const region = { x: 0.25, y: 0.25, width: 0.5, height: 0.5 }
    const suggestion = suggestSubjectCrop(1000, 1000, { ...square(), zoom: 3 }, region)!
    expect(suggestion.zoom).toBeCloseTo(2)
    expect(subjectVisibility(1000, 1000, { ...square(), ...suggestion }, region)).toBeCloseTo(1)
    expect(suggestSubjectCrop(2000, 1000, square(), { x: 0, y: 0, width: 1, height: 1 })).toBeNull()
  })
  it('validates and fingerprints the saved region', () => {
    const recipe = { sourceName: 'a.png', sourceHash: 'a'.repeat(64), updatedAt: '2027-01-01T00:00:00Z', variants: [square()] }
    const next = { ...recipe, subjectRegion: { x: 0.2, y: 0.2, width: 0.4, height: 0.4 } }
    expect(validateAssetRecipe(next)).toBe(true)
    expect(assetRecipeSignature(next)).not.toBe(assetRecipeSignature(recipe))
    expect(validateAssetRecipe({ ...next, subjectRegion: { ...next.subjectRegion, width: 2 } })).toBe(false)
  })
})
