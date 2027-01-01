import { validateExperimentResult, type ExperimentResult } from './creativeExperiment'

export type Interval = { low: number; high: number }
const z95 = 1.959963984540054

// Wilson score interval for a binomial proportion, expressed as a percentage.
export function wilsonInterval(successes: number, trials: number): Interval | null {
  if (!Number.isSafeInteger(trials) || trials < 1 || !Number.isSafeInteger(successes) || successes < 0 || successes > trials) return null
  const p = successes / trials
  const z2 = z95 * z95
  const denominator = 1 + z2 / trials
  const center = (p + z2 / (2 * trials)) / denominator
  const half = z95 * Math.sqrt(p * (1 - p) / trials + z2 / (4 * trials * trials)) / denominator
  return { low: Math.max(0, center - half) * 100, high: Math.min(1, center + half) * 100 }
}

// Newcombe's independent-proportions interval, using Wilson score limits.
export function experimentUncertainty(result: ExperimentResult, minSample: number, targetLift: number) {
  if (validateExperimentResult(result) || !Number.isInteger(minSample) || minSample < 1 ||
    !Number.isFinite(targetLift) || targetLift <= 0 || targetLift > 100) return null
  const a = wilsonInterval(result.successesA, result.trialsA)
  const b = wilsonInterval(result.successesB, result.trialsB)
  if (!a || !b) return null
  const rateA = result.successesA / result.trialsA * 100
  const rateB = result.successesB / result.trialsB * 100
  const difference = rateB - rateA
  const interval = {
    low: Math.max(-100, difference - Math.hypot(rateB - b.low, a.high - rateA)),
    high: Math.min(100, difference + Math.hypot(b.high - rateB, rateA - a.low)),
  }
  const sufficient = result.trialsA >= minSample && result.trialsB >= minSample
  const interpretation = !sufficient ? 'sample' : interval.low >= targetLift ? 'b-target'
    : interval.high <= -targetLift ? 'a-target' : interval.low > 0 ? 'b-positive'
    : interval.high < 0 ? 'a-positive' : 'uncertain'
  return { a, b, rateA, rateB, difference, interval, sufficient, interpretation } as const
}
