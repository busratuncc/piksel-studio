import { describe, expect, it } from 'vitest'
import { assetPresets, newAssetVariant, newTextOverlay } from './assetStudio'
import { assessPlacementSafety, placementSafetyReport } from './placementSafetyReport'

const square = newAssetVariant(assetPresets[0], 'square')
const text = { ...square, overlay: { ...newTextOverlay(), text: 'Başlık' } }
describe('placement safety report', () => {
  it('keeps unmeasured outputs distinct from outputs inside the guide', () => {
    expect(assessPlacementSafety(1000, 1000, square, undefined, null).status).toBe('unmeasured')
    const result = assessPlacementSafety(1000, 1000, text, undefined, { x: 100, y: 100, width: 200, height: 50 })
    expect(result.status).toBe('ready')
    expect(result.textInside).toBe(1)
    expect(result.subjectVisible).toBeNull()
  })
  it('separates subject cropping from the visible portion outside the guide', () => {
    const result = assessPlacementSafety(2000, 1000, { ...square, x: 0 }, { x: 0.4, y: 0, width: 0.2, height: 0.2 }, null)
    expect(result.status).toBe('attention')
    expect(result.subjectVisible).toBeCloseTo(0.5)
    expect(result.issues).toContain('subject-cropped')
    expect(result.issues).toContain('subject-outside')
  })
  it('reports missing text measurements and invalid output dimensions', () => {
    expect(assessPlacementSafety(1000, 1000, text, undefined, null).issues).toEqual(['text-layout'])
    expect(assessPlacementSafety(1000, 1000, { ...square, width: 0 }, undefined, null).issues).toEqual(['invalid'])
  })
  it('exports source identity, guide settings and accurate status totals', () => {
    const outputs = [assessPlacementSafety(1000, 1000, square, undefined, null),
      assessPlacementSafety(1000, 1000, text, undefined, { x: 0, y: 0, width: 50, height: 50 })]
    const report = placementSafetyReport('a'.repeat(64), 1000, 1000, outputs)
    expect(report.version).toBe(1)
    expect(report.source.sha256).toBe('a'.repeat(64))
    expect(report.summary).toEqual({ ready: 0, attention: 1, unmeasured: 1 })
    expect(report.outputs[0].settings.preset).toBe('balanced')
  })
})
