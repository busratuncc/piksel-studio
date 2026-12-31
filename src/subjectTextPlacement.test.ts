import { describe, expect, it } from 'vitest'
import { assetPresets, newAssetVariant, newTextOverlay } from './assetStudio'
import { layoutOverlay } from './assetTypography'
import { projectedSubject, subjectTextOverlap, suggestTextPlacement } from './subjectTextPlacement'

const variant = () => newAssetVariant(assetPresets[0], 'square')
const measure = (text: string, size: number) => text.length * size * 0.6
describe('subject text placement', () => {
  it('projects only the visible part of a subject into output coordinates', () => {
    const subject = projectedSubject(2000, 1000, variant(), { x: 0.2, y: 0.2, width: 0.2, height: 0.4 })!
    expect(subject.x).toBeCloseTo(0)
    expect(subject.width).toBeCloseTo(324)
    expect(subject.y).toBeCloseTo(216)
    expect(projectedSubject(2000, 1000, variant(), { x: 0, y: 0, width: 0.1, height: 0.1 })).toBeNull()
  })
  it('suggests a lower-overlap placement consistent with the rendered layout', () => {
    const overlay = { ...newTextOverlay(), text: 'Koleksiyon', position: 'bottom' as const }
    const box = layoutOverlay(overlay, 1080, 1080, measure)
    const subject = { x: 0, y: 800, width: 600, height: 280 }
    const result = suggestTextPlacement(subject, box, 1080, 1080)
    expect(result.current).toBeGreaterThan(0)
    expect(result.suggestion).not.toBeNull()
    const next = layoutOverlay({ ...overlay, ...result.suggestion!.placement }, 1080, 1080, measure)
    expect(subjectTextOverlap(subject, next)).toBeCloseTo(result.suggestion!.overlap)
    expect(subjectTextOverlap(subject, next)).toBeLessThan(result.current)
  })
  it('does not suggest moving text when all positions overlap equally', () => {
    const overlay = { ...newTextOverlay(), text: 'Başlık' }
    const box = layoutOverlay(overlay, 1080, 1080, measure)
    expect(suggestTextPlacement({ x: 0, y: 0, width: 1080, height: 1080 }, box, 1080, 1080).suggestion).toBeNull()
  })
})
