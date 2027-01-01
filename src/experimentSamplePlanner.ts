export type SampleAssumptions = { baselineRate: number; power: 80 | 90; direction: 'increase' | 'decrease' }

// Equal allocation, independent binary observations, two-sided alpha = 0.05.
export function estimateExperimentSample(assumptions: SampleAssumptions, lift: number) {
  if (!assumptions || !Number.isFinite(assumptions.baselineRate) || assumptions.baselineRate < 0 || assumptions.baselineRate > 100 ||
    ![80, 90].includes(assumptions.power) || !['increase', 'decrease'].includes(assumptions.direction) ||
    !Number.isFinite(lift) || lift <= 0 || lift > 100) return null
  const p1 = assumptions.baselineRate / 100
  const p2 = p1 + (assumptions.direction === 'increase' ? 1 : -1) * lift / 100
  if (p2 < -1e-12 || p2 > 1 + 1e-12) return null
  const boundedP2 = Math.max(0, Math.min(1, p2))
  const mean = (p1 + boundedP2) / 2
  const zAlpha = 1.959963984540054
  const zPower = assumptions.power === 80 ? 0.8416212335729143 : 1.2815515655446004
  const difference = Math.abs(boundedP2 - p1)
  if (!difference) return null
  const n = Math.ceil((zAlpha * Math.sqrt(2 * mean * (1 - mean)) +
    zPower * Math.sqrt(p1 * (1 - p1) + boundedP2 * (1 - boundedP2))) ** 2 / difference ** 2)
  if (!Number.isSafeInteger(n) || n < 1) return null
  const minExpected = Math.min(n * p1, n * (1 - p1), n * boundedP2, n * (1 - boundedP2))
  return { perVariant: n, total: n * 2, expectedRate: boundedP2 * 100, sparse: minExpected < 5, withinLimit: n <= 100000 }
}
