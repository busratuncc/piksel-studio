import { describe, expect, it } from 'vitest'
import { rectCoverage, safetyRect, suggestSafeTextPlacement, validSafetyInsets } from './placementSafety'

describe('placement safety', () => {
  const safe = { x: 10, y: 20, width: 80, height: 60 }
  it('converts percentage insets into output coordinates', () => {
    expect(safetyRect(1000, 500, { top: 10, right: 20, bottom: 30, left: 5 }))
      .toEqual({ x: 50, y: 50, width: 750, height: 300 })
    expect(safetyRect(0, 500, { top: 0, right: 0, bottom: 0, left: 0 })).toBeNull()
    expect(validSafetyInsets({ top: 46, right: 0, bottom: 0, left: 0 })).toBe(false)
    expect(validSafetyInsets({ top: NaN, right: 0, bottom: 0, left: 0 })).toBe(false)
  })
  it('measures the fraction of the measured rectangle inside the guide', () => {
    expect(rectCoverage({ x: 0, y: 20, width: 20, height: 10 }, safe)).toBeCloseTo(0.5)
    expect(rectCoverage({ x: 0, y: 0, width: 1, height: 1 }, safe)).toBe(0)
    expect(rectCoverage({ x: 0, y: 0, width: 0, height: 1 }, safe)).toBeNull()
  })
  it('rejects improved text placement when it would cover more of the subject', () => {
    const current = { x: 0, y: 20, width: 20, height: 10 }
    const candidate = { placement: { align: 'center' as const, position: 'center' as const }, box: { x: 40, y: 40, width: 20, height: 10 } }
    const subject = { x: 40, y: 40, width: 20, height: 10 }
    expect(suggestSafeTextPlacement(current, safe, [candidate], subject)).toBeNull()
    expect(suggestSafeTextPlacement(current, safe, [candidate])?.coverage).toBe(1)
    expect(suggestSafeTextPlacement(candidate.box, safe, [candidate])).toBeNull()
  })
})
