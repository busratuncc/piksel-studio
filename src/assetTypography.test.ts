import { describe, expect, it } from 'vitest'
import { assetPresets, assetRecipeSignature, newAssetVariant, newTextOverlay, validateAssetRecipe, validTextOverlay } from './assetStudio'
import { layoutOverlay } from './assetTypography'

const measure = (text: string, size: number) => Array.from(text).length * size * 0.6
describe('asset typography', () => {
  it('places a fitted panel within the safe margin and reports contrast', () => {
    const overlay = { ...newTextOverlay(), text: 'Yeni koleksiyon', align: 'right' as const, position: 'top' as const }
    const layout = layoutOverlay(overlay, 1080, 1080, measure)
    expect(layout.fits).toBe(true)
    expect(layout.boxY).toBeCloseTo(86.4)
    expect(layout.boxX + layout.boxWidth).toBeCloseTo(1080 - 86.4)
    expect(layout.contrast).toBeGreaterThan(4.5)
  })
  it('wraps and shrinks text, and signals overflow when it cannot fit', () => {
    const overlay = { ...newTextOverlay(), text: 'Bir koleksiyon hikâyesi '.repeat(5).trim(), size: 14 }
    const layout = layoutOverlay(overlay, 1200, 628, measure)
    expect(layout.fits).toBe(true)
    expect(layout.lines.length).toBeLessThanOrEqual(4)
    expect(layout.size).toBeLessThan(628 * 0.14)
    expect(layoutOverlay(overlay, 100, 100, text => text.length * 1000).fits).toBe(false)
    expect(layoutOverlay({ ...overlay, panel: 'none' }, 1200, 628, measure).contrast).toBeNull()
  })
  it('validates overlays and includes them in recipe signatures', () => {
    const variant = newAssetVariant(assetPresets[0], 'a')
    const recipe = { sourceName: 'a.png', sourceHash: 'a'.repeat(64), updatedAt: '2027-01-01T00:00:00Z', variants: [variant] }
    expect(validateAssetRecipe(recipe)).toBe(true)
    expect(validTextOverlay({ ...newTextOverlay(), color: 'red' })).toBe(false)
    const updated = { ...recipe, variants: [{ ...variant, overlay: { ...newTextOverlay(), text: 'Merhaba' } }] }
    expect(validateAssetRecipe(updated)).toBe(true)
    expect(assetRecipeSignature(updated)).not.toBe(assetRecipeSignature(recipe))
  })
})
