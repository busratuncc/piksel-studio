import { describe, expect, it } from 'vitest'
import { experimentUncertainty, wilsonInterval } from './experimentUncertainty'
import type { ExperimentResult } from './creativeExperiment'

const result: ExperimentResult = { trialsA: 100, successesA: 20, trialsB: 100, successesB: 27, observation: '' }

describe('experiment uncertainty', () => {
  it('keeps Wilson bounds within 0–100 for extreme proportions', () => {
    expect(wilsonInterval(0, 10)?.low).toBeCloseTo(0)
    expect(wilsonInterval(0, 10)!.high).toBeGreaterThan(0)
    expect(wilsonInterval(10, 10)!.low).toBeLessThan(100)
    expect(wilsonInterval(10, 10)?.high).toBeCloseTo(100)
    expect(wilsonInterval(11, 10)).toBeNull()
    expect(wilsonInterval(0, 0)).toBeNull()
  })

  it('reports uncertainty around the observed difference and reverses with variants', () => {
    const forward = experimentUncertainty(result, 30, 5)!
    const reverse = experimentUncertainty({ ...result, successesA: 27, successesB: 20 }, 30, 5)!
    expect(forward.difference).toBeCloseTo(7)
    expect(forward.interval.low).toBeLessThan(0)
    expect(forward.interval.high).toBeGreaterThan(7)
    expect(reverse.interval.low).toBeCloseTo(-forward.interval.high)
    expect(reverse.interval.high).toBeCloseTo(-forward.interval.low)
    expect(forward.interpretation).toBe('uncertain')
  })

  it('separates planned sample limits from directional and target evidence', () => {
    expect(experimentUncertainty(result, 200, 5)?.interpretation).toBe('sample')
    const strong = { ...result, trialsA: 1000, trialsB: 1000, successesA: 100, successesB: 300 }
    expect(experimentUncertainty(strong, 30, 5)?.interpretation).toBe('b-target')
    expect(experimentUncertainty({ ...strong, successesA: 300, successesB: 100 }, 30, 5)?.interpretation).toBe('a-target')
    expect(experimentUncertainty(strong, 30, 50)?.interpretation).toBe('b-positive')
    expect(experimentUncertainty({ ...result, successesB: 101 }, 30, 5)).toBeNull()
  })
})
