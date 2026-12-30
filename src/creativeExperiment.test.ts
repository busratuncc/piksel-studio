import { describe, expect, it } from 'vitest'
import { compareExperiment, validateExperimentPlan, validateExperimentResult, type ExperimentPlan, type ExperimentResult } from './creativeExperiment'

const plan: ExperimentPlan = { title: 'Kapak testi', hypothesis: 'Yakın plan daha fazla ilgi çeker', metric: 'Tıklama', variantA: 'Ürün fotoğrafı', variantB: 'Yakın plan', minSample: 30, targetLift: 5 }
const result: ExperimentResult = { trialsA: 100, successesA: 20, trialsB: 100, successesB: 27, observation: '' }

describe('creative experiments', () => {
  it('validates plans and distinct variants', () => {
    expect(validateExperimentPlan(plan)).toBeNull()
    expect(validateExperimentPlan({ ...plan, variantB: plan.variantA })).toBeTruthy()
    expect(validateExperimentPlan({ ...plan, minSample: 0 })).toBeTruthy()
    expect(validateExperimentPlan({ ...plan, targetLift: Infinity })).toBeTruthy()
  })
  it('rejects impossible counts and empty samples', () => {
    expect(validateExperimentResult({ ...result, successesA: 101 })).toBeTruthy()
    expect(validateExperimentResult({ ...result, trialsA: 0, successesA: 0 })).toBeTruthy()
    expect(compareExperiment(plan, { ...result, successesB: -1 })).toBeNull()
  })
  it('reports observed percentage-point differences and sample limits', () => {
    expect(compareExperiment(plan, result)).toMatchObject({ rateA: 20, rateB: 27, difference: 7, outcome: 'b-ahead' })
    expect(compareExperiment(plan, { ...result, trialsA: 25, successesA: 5 })?.outcome).toBe('insufficient')
    expect(compareExperiment(plan, { ...result, successesB: 10 })?.outcome).toBe('a-ahead')
    expect(compareExperiment(plan, { ...result, successesB: 22 })?.outcome).toBe('below-target')
  })
})
