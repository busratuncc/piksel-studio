import { describe, expect, it } from 'vitest'
import { archiveAssetRecipe, maxAssetHistory, restoreAssetSettings, validAssetHistory } from './assetHistory'
import { assetPresets, newAssetVariant, newTextOverlay, type AssetRecipe } from './assetStudio'
import { createAnnotation } from './visualAnnotations'

const variant = newAssetVariant(assetPresets[0], 'square')
const recipe: AssetRecipe = { sourceName: 'photo.png', sourceHash: 'a'.repeat(64), variants: [variant], updatedAt: '2027-01-01T00:00:00Z' }
const at = '2027-01-02T00:00:00Z'

describe('visual version history', () => {
  it('archives visual changes, ignores metadata-only saves and bounds history', () => {
    const metadata = { ...recipe, updatedAt: at, variants: [{ ...variant, review: { shortlisted: false, note: 'Not', signature: '' } }] }
    expect(archiveAssetRecipe([], recipe, metadata, 'unused', at)).toEqual([])
    let history = archiveAssetRecipe([], undefined, recipe, 'first', at)
    for (let i = 0; i < 7; i++) {
      history = archiveAssetRecipe(history, { ...recipe, variants: [{ ...variant, x: i / 10 }] },
        { ...recipe, variants: [{ ...variant, x: (i + 1) / 10 }] }, String(i), at)
    }
    expect(history).toHaveLength(maxAssetHistory)
    expect(history[0].id).toBe('6')
    expect(validAssetHistory(history)).toBe(true)
    expect(validAssetHistory([...history, history[0]])).toBe(false)
  })
  it('restores visual settings while retaining target identity and feedback', () => {
    const point = createAnnotation('point', 0.2, 0.3, 'Başlığı büyüt', variant, recipe.sourceHash)!
    const target = { ...variant, id: 'target', zoom: 2, annotations: [point], accessibility: { description: 'Açıklama', decorative: false, signature: '' } }
    const old = { ...variant, overlay: { ...newTextOverlay(), text: 'Başlık' } }
    const restored = restoreAssetSettings(target, old)
    expect(restored.id).toBe('target')
    expect(restored.annotations).toEqual([point])
    expect(restored.accessibility).toEqual(target.accessibility)
    expect(restored.zoom).toBe(1)
    expect(restored.overlay).toEqual(old.overlay)
    expect(restored.overlay).not.toBe(old.overlay)
  })
})
