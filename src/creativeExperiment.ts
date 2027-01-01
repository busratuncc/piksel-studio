import { estimateExperimentSample, type SampleAssumptions } from './experimentSamplePlanner'

export type ExperimentPlan = { title: string; hypothesis: string; metric: string; variantA: string; variantB: string; minSample: number; targetLift: number; conceptTitle?: string; samplePlan?: SampleAssumptions }
export type ExperimentResult = { trialsA: number; successesA: number; trialsB: number; successesB: number; observation: string }
export type CreativeExperiment = ExperimentPlan & { id: string; createdAt: string; updatedAt: string; result?: ExperimentResult }

export function validateExperimentPlan(plan: ExperimentPlan): string | null {
  if ([plan.title, plan.hypothesis, plan.metric, plan.variantA, plan.variantB].some(value => typeof value !== 'string' || value.trim().length < 3 || value.trim().length > 300)) return 'Başlık, hipotez, ölçüt ve varyantlar 3–300 karakter arasında olmalı.'
  if (plan.variantA.trim().toLocaleLowerCase('tr') === plan.variantB.trim().toLocaleLowerCase('tr')) return 'İki farklı varyant tanımla.'
  if (!Number.isInteger(plan.minSample) || plan.minSample < 1 || plan.minSample > 100000) return 'Her varyant için en az 1, en fazla 100000 gözlem belirle.'
  if (!Number.isFinite(plan.targetLift) || plan.targetLift <= 0 || plan.targetLift > 100) return 'Hedef fark 0–100 yüzde puanı arasında olmalı.'
  if (plan.samplePlan !== undefined) {
    const estimate = estimateExperimentSample(plan.samplePlan, plan.targetLift)
    if (!estimate || !estimate.withinLimit || estimate.perVariant !== plan.minSample) return 'Örneklem planı varsayımları minimum gözlem sayısıyla uyuşmalı.'
  }
  return null
}

export function validateExperimentResult(result: ExperimentResult): string | null {
  if (![result.trialsA, result.successesA, result.trialsB, result.successesB].every(value => Number.isInteger(value) && value >= 0 && value <= 100000000)) return 'Gözlem ve başarı sayıları geçerli tam sayılar olmalı.'
  if (!result.trialsA || !result.trialsB) return 'Her iki varyant için en az bir gözlem gir.'
  if (result.successesA > result.trialsA || result.successesB > result.trialsB) return 'Başarı sayısı gözlem sayısını aşamaz.'
  if (typeof result.observation !== 'string' || result.observation.trim().length > 500) return 'Gözlem notu en fazla 500 karakter olabilir.'
  return null
}

export function compareExperiment(plan: Pick<ExperimentPlan, 'minSample' | 'targetLift'>, result: ExperimentResult) {
  if (validateExperimentResult(result) || !result.trialsA || !result.trialsB) return null
  const rateA = result.successesA / result.trialsA * 100
  const rateB = result.successesB / result.trialsB * 100
  const difference = rateB - rateA
  const sufficient = result.trialsA >= plan.minSample && result.trialsB >= plan.minSample
  const outcome = !sufficient ? 'insufficient' : difference + 1e-9 >= plan.targetLift ? 'b-ahead' : -difference + 1e-9 >= plan.targetLift ? 'a-ahead' : 'below-target'
  return { rateA, rateB, difference, outcome } as const
}
