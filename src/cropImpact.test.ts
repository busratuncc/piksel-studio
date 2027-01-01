import { describe, expect, it } from 'vitest'
import { assetPresets, newAssetVariant } from './assetStudio'
import { cropImpact } from './cropImpact'

const square = newAssetVariant(assetPresets[0], 'square')

describe('crop impact map', () => {
  it('measures nested crops and preserves directional coverage', () => {
    const result = cropImpact(1000, 1000, square, { ...square, zoom: 2 })!
    expect(result.retainedA).toBeCloseTo(0.25)
    expect(result.retainedB).toBeCloseTo(1)
    expect(result.overlap).toBeCloseTo(0.25)
    expect(result.shift).toBeCloseTo(0)
    const reversed = cropImpact(1000, 1000, { ...square, zoom: 2 }, square)!
    expect(reversed.retainedA).toBeCloseTo(result.retainedB)
    expect(reversed.overlap).toBeCloseTo(result.overlap)
  })
  it('handles disjoint crops and clamped focus at source edges', () => {
    const result = cropImpact(2000, 1000, { ...square, x: 0 }, { ...square, x: 1 })!
    expect(result.first.x).toBe(0)
    expect(result.second.x).toBeCloseTo(1000)
    expect(result.intersection).toBeNull()
    expect(result.overlap).toBe(0)
    expect(result.shift).toBeCloseTo(1000 / Math.hypot(2000, 1000))
  })
  it('reports partial overlap and rejects invalid source dimensions', () => {
    const result = cropImpact(2000, 1000, { ...square, x: 0.375 }, { ...square, x: 0.625 })!
    expect(result.intersection?.width).toBe(500)
    expect(result.retainedA).toBeCloseTo(0.5)
    expect(result.overlap).toBeCloseTo(1 / 3)
    expect(cropImpact(0, 1000, square, square)).toBeNull()
  })
})
