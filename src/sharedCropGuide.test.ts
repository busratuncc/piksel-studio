import { describe, expect, it } from 'vitest'
import { assetPresets, newAssetVariant } from './assetStudio'
import { sharedCropExport, sharedCropGuide } from './sharedCropGuide'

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
