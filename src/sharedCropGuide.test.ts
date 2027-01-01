import { describe, expect, it } from 'vitest'
import { assetPresets, newAssetVariant } from './assetStudio'
import { sharedCropExport, sharedCropGuide, suggestSharedCropFocus } from './sharedCropGuide'
import { subjectVisibility } from './subjectCrop'

const square = newAssetVariant(assetPresets[0], 'square')
const second = { ...square, id: 'second' }

describe('shared crop guide', () => {
  it('projects the common source rectangle into every output', () => {
    const guide = sharedCropGuide(1000, 1000, [square, { ...second, zoom: 2 }])!
    expect(guide.shared?.x).toBeCloseTo(250)
    expect(guide.shared?.y).toBeCloseTo(250)
    expect(guide.shared?.width).toBeCloseTo(500)
    expect(guide.shared?.height).toBeCloseTo(500)
    expect(guide.sourceRegion?.width).toBeCloseTo(0.5)
    expect(guide.outputs[0].region?.x).toBeCloseTo(0.25)
    expect(guide.outputs[1].region?.width).toBeCloseTo(1)
    expect(guide.outputs[1].region?.x).toBeCloseTo(0)
  })
  it('uses all selected crops and reports an empty intersection', () => {
    const variants = [{ ...square, x: 0 }, { ...second, x: 1 }, { ...square, id: 'third' }]
    expect(sharedCropGuide(2000, 1000, variants)?.shared).toBeNull()
    expect(sharedCropExport(2000, 1000, 'a'.repeat(64), variants)).toBeNull()
  })
  it('exports source and output coordinates and rejects invalid inputs', () => {
    const data = sharedCropExport(1000, 1000, 'a'.repeat(64), [square, second])!
    expect(data.source.sha256).toBe('a'.repeat(64))
    expect(data.outputs).toHaveLength(2)
    expect(data.outputs[0].region?.width).toBeCloseTo(1)
    expect(sharedCropGuide(1000, 1000, [square])).toBeNull()
    expect(sharedCropGuide(1000, 1000, [square, square])).toBeNull()
    expect(sharedCropGuide(1000, 1000, [square, { ...second, width: 0 }])).toBeNull()
  })
})

describe('shared focus suggestions', () => {
  it('improves disjoint crops without changing the input or zoom', () => {
    const variants = [{ ...square, x: 0 }, { ...second, x: 1 }]
    const suggestion = suggestSharedCropFocus(2000, 1000, variants)!
    expect(suggestion.before).toBe(0)
    expect(suggestion.after).toBeCloseTo(0.5)
    expect(suggestion.focus.x).toBeCloseTo(0.5)
    expect(variants.map(v => v.x)).toEqual([0, 1])
    expect(variants.map(v => v.zoom)).toEqual([1, 1])
  })
  it('preserves each output’s existing marked subject visibility', () => {
    const variants = [{ ...square, x: 0.2 }, { ...second, x: 0.4 }]
    const subject = { x: 0.01, y: 0.3, width: 0.08, height: 0.2 }
    const suggestion = suggestSharedCropFocus(2000, 1000, variants, subject)!
    expect(suggestion).toBeTruthy()
    for (const variant of variants) {
      const before = subjectVisibility(2000, 1000, variant, subject)!
      const after = subjectVisibility(2000, 1000, { ...variant, ...suggestion.focus }, subject)!
      expect(after + 1e-8).toBeGreaterThanOrEqual(before)
    }
  })
  it('does not suggest changes without improvement or with an invalid subject', () => {
    expect(suggestSharedCropFocus(1000, 1000, [square, second])).toBeNull()
    expect(suggestSharedCropFocus(2000, 1000, [{ ...square, x: 0 }, { ...second, x: 1 }],
      { x: 0, y: 0, width: 2, height: 1 })).toBeNull()
  })
})
