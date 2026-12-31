import { describe, expect, it } from 'vitest'
import { assetCrop, assetPresets, assetRecipeSignature, newAssetVariant, validVariantSize, validateAssetRecipe, type AssetRecipe } from './assetStudio'

const variant = () => newAssetVariant(assetPresets[0], 'square')
const recipe = (): AssetRecipe => ({ sourceName: 'photo.png', sourceHash: 'a'.repeat(64), updatedAt: '2027-01-01T00:00:00Z', variants: [variant()] })

describe('asset studio', () => {
  it('crops to the requested ratio and clamps the focus to image bounds', () => {
    const left = assetCrop(2000, 1000, { ...variant(), x: 0 })!
    expect(left.x).toBeCloseTo(0)
    expect(left.y).toBeCloseTo(0)
    expect(left.width).toBeCloseTo(1000)
    expect(left.height).toBeCloseTo(1000)
    const right = assetCrop(2000, 1000, { ...variant(), x: 1, zoom: 2 })!
    expect(right.x).toBeCloseTo(1500)
    expect(right.y).toBeCloseTo(250)
    expect(right.width).toBeCloseTo(500)
    expect(right.height).toBeCloseTo(500)
    expect(assetCrop(0, 1000, variant())).toBeNull()
    const crop = assetCrop(1200, 1800, newAssetVariant(assetPresets[1], 'portrait'))!
    expect(crop.width / crop.height).toBeCloseTo(1080 / 1920)
  })
  it('validates bounds and detects recipe changes', () => {
    const initial = recipe()
    expect(validateAssetRecipe(initial)).toBe(true)
    expect(validVariantSize(4096, 4096)).toBe(false)
    expect(validateAssetRecipe({ ...initial, variants: [{ ...variant(), x: 2 }] })).toBe(false)
    expect(validateAssetRecipe({ ...initial, variants: [variant(), variant()] })).toBe(false)
    expect(assetRecipeSignature(initial)).not.toBe(assetRecipeSignature({ ...initial, variants: [{ ...variant(), zoom: 2 }] }))
  })
})
