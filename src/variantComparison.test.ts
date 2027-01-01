import { describe, expect, it } from 'vitest'
import { assetPresets, newAssetVariant, newTextOverlay } from './assetStudio'
import { compareVariantSettings } from './variantComparison'

const variant = () => newAssetVariant(assetPresets[0], 'a')
describe('variant comparison', () => {
  it('ignores identity and review metadata and reports only visual setting differences', () => {
    const a = variant()
    expect(compareVariantSettings(a, { ...a, id: 'b', name: 'Other' })).toEqual([])
    const rows = compareVariantSettings(a, { ...a, width: 1920, height: 1080, x: 0.25, zoom: 2 })
    expect(rows.map(row => row.key)).toEqual(['size', 'x', 'zoom'])
    expect(rows[0].right).toBe('1920 × 1080 px')
  })
  it('compares text styling only when there is meaningful overlay text', () => {
    const a = variant()
    expect(compareVariantSettings(a, { ...a, overlay: newTextOverlay() })).toEqual([])
    const rows = compareVariantSettings(a, { ...a, overlay: { ...newTextOverlay(), text: 'Merhaba' } }, true)
    expect(rows.find(row => row.key === 'text')).toMatchObject({ label: 'Text', left: '—', right: 'Merhaba' })
    expect(rows.some(row => row.key === 'font')).toBe(true)
  })
  it('does not report unused custom panel colors', () => {
    const a = { ...variant(), overlay: { ...newTextOverlay(), text: 'Kahve', panelColor: '#123456' } }
    expect(compareVariantSettings(a, { ...a, overlay: { ...a.overlay, panelColor: '#654321' } })).toEqual([])
  })
})
