import { describe, expect, it } from 'vitest'
import { estimateExperimentSample, type SampleAssumptions } from './experimentSamplePlanner'
import { validateExperimentPlan, type ExperimentPlan } from './creativeExperiment'

const assumptions: SampleAssumptions = { baselineRate: 20, power: 80, direction: 'increase' }
const plan: ExperimentPlan = {
  title: 'Başlık', hypothesis: 'Yeni yön daha iyi', metric: 'Tıklama',
  variantA: 'Mevcut yön', variantB: 'Yeni yön', minSample: 30, targetLift: 5,
}

describe('experiment sample planning', () => {
  it('estimates equal group sizes and increases them for higher power or smaller effects', () => {
    const estimate = estimateExperimentSample(assumptions, 5)!
    expect(estimate.perVariant).toBeGreaterThan(1000)
    expect(estimate.perVariant).toBeLessThan(1200)
    expect(estimate.total).toBe(estimate.perVariant * 2)
    expect(estimate.expectedRate).toBeCloseTo(25)
    expect(estimate.sparse).toBe(false)
    expect(estimateExperimentSample({ ...assumptions, power: 90 }, 5)!.perVariant).toBeGreaterThan(estimate.perVariant)
    expect(estimateExperimentSample(assumptions, 2)!.perVariant).toBeGreaterThan(estimate.perVariant)
  })
  it('handles direction, boundaries, sparse counts and plan limits', () => {
    expect(estimateExperimentSample({ ...assumptions, direction: 'decrease' }, 5)?.expectedRate).toBeCloseTo(15)
    expect(estimateExperimentSample({ ...assumptions, baselineRate: 99 }, 5)).toBeNull()
    expect(estimateExperimentSample({ ...assumptions, baselineRate: 0, direction: 'decrease' }, 1)).toBeNull()
    expect(estimateExperimentSample({ ...assumptions, baselineRate: 0 }, 5)?.sparse).toBe(true)
    expect(estimateExperimentSample(assumptions, 0.01)?.withinLimit).toBe(false)
    expect(estimateExperimentSample(assumptions, 0)).toBeNull()
  })
  it('validates saved assumptions against the target and applied sample size', () => {
    const minSample = estimateExperimentSample(assumptions, plan.targetLift)!.perVariant
    expect(validateExperimentPlan({ ...plan, minSample, samplePlan: assumptions })).toBeNull()
    expect(validateExperimentPlan({ ...plan, samplePlan: assumptions })).toBeTruthy()
    expect(validateExperimentPlan({ ...plan, minSample, targetLift: 4, samplePlan: assumptions })).toBeTruthy()
  })
})
