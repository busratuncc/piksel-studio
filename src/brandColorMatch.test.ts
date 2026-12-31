import { describe, expect, it } from 'vitest'
import { assetPresets, assetRecipeSignature, newAssetVariant, newTextOverlay, validTextOverlay, validateAssetRecipe } from './assetStudio'
import { applyBrandColors, brandTextOptions, normalizeBrandPalette, overlayUsesBrandColors } from './brandColorMatch'
import { layoutOverlay } from './assetTypography'

describe('brand color matching', () => {
  it('normalizes valid palette colors and ranks text by contrast', () => {
    const palette = normalizeBrandPalette([' #123abc ', '#123ABC', 'red', '#FFFFFF'])
    expect(palette).toEqual(['#123ABC', '#FFFFFF'])
    const options = brandTextOptions('#123ABC', palette)
    expect(options[0].color).toBe('#FFFFFF')
    expect(options[0].brand).toBe(true)
    expect(options[0].contrast).toBeGreaterThan(4.5)
    expect(options[options.length - 1].contrast).toBe(1)
  })
  it('applies custom colors without changing text or placement', () => {
    const overlay = { ...newTextOverlay(), text: 'Merhaba', position: 'top' as const }
    const next = applyBrandColors(overlay, '#FFFFFF', '#123ABC')
    expect(next).toMatchObject({ text: 'Merhaba', position: 'top', panel: 'custom', panelColor: '#123ABC' })
    expect(overlayUsesBrandColors(next, ['#123ABC'])).toEqual({ text: false, panel: true })
    expect(validTextOverlay({ ...next, panelColor: 'invalid' })).toBe(false)
    const layout = layoutOverlay(next, 1080, 1080, (text, size) => text.length * size / 2)
    expect(layout.panelColor).toBe('#123ABC')
    expect(layout.contrast).toBeGreaterThan(4.5)
  })
  it('persists custom panel colors in validated recipes and signatures', () => {
    const variant = newAssetVariant(assetPresets[0], 'a')
    const recipe = { sourceName: 'a.png', sourceHash: 'a'.repeat(64), updatedAt: '2027-01-01T00:00:00Z', variants: [variant] }
    const updated = { ...recipe, variants: [{ ...variant, overlay: applyBrandColors(newTextOverlay(), '#FFFFFF', '#123ABC') }] }
    expect(validateAssetRecipe(updated)).toBe(true)
    expect(assetRecipeSignature(updated)).not.toBe(assetRecipeSignature(recipe))
    expect(validateAssetRecipe({ ...updated, variants: [{ ...variant, overlay: { ...updated.variants[0].overlay, panelColor: undefined } }] })).toBe(false)
  })
})
