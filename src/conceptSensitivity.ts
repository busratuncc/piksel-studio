import { assessmentCriteria, summarizeConceptAssessments, type AssessmentCriterion, type ConceptBranch } from './creativeUtils'

export type CriterionWeights = Record<AssessmentCriterion, number>
export const weightPresets: Record<'equal' | 'brand' | 'audience' | 'delivery', CriterionWeights> = {
  equal: { brandFit: 25, audienceFit: 25, originality: 25, feasibility: 25 },
  brand: { brandFit: 45, audienceFit: 20, originality: 20, feasibility: 15 },
  audience: { brandFit: 15, audienceFit: 45, originality: 25, feasibility: 15 },
  delivery: { brandFit: 20, audienceFit: 20, originality: 15, feasibility: 45 },
}

export function rankConcepts(branches: ConceptBranch[], weights: CriterionWeights) {
  if (assessmentCriteria.some(key => !Number.isFinite(weights[key]) || weights[key] < 0)) return null
  const total = assessmentCriteria.reduce((sum, key) => sum + weights[key], 0)
  if (!total || !Number.isFinite(total)) return null
  const normalized = Object.fromEntries(assessmentCriteria.map(key => [key, weights[key] / total])) as CriterionWeights
  const ranked = branches.flatMap(branch => {
    const summary = summarizeConceptAssessments(branch.assessments)
    if (!summary) return []
    const score = assessmentCriteria.reduce((sum, key) => sum + summary.averages[key] * normalized[key], 0)
    return [{ id: branch.id, title: branch.title, score, count: summary.count, averages: summary.averages }]
  }).sort((a, b) => b.score - a.score || a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
  const rankedWithPosition = ranked.map(item => ({
    ...item, rank: 1 + ranked.filter(other => other.score > item.score + 1e-9).length,
  }))
  return { ranked: rankedWithPosition, normalized, unassessed: branches.length - ranked.length,
    leaders: rankedWithPosition.filter(item => item.rank === 1).map(item => item.id) }
}

export function conceptSensitivity(branches: ConceptBranch[], weights: CriterionWeights) {
  const baseline = rankConcepts(branches, weights)
  if (!baseline || baseline.ranked.length < 2) return null
  const scenarios = assessmentCriteria.flatMap(criterion => {
    if (!weights[criterion]) return []
    const result = rankConcepts(branches, { ...weights, [criterion]: 0 })
    if (!result) return []
    const sameLeaders = result.leaders.length === baseline.leaders.length && result.leaders.every(id => baseline.leaders.includes(id))
    return [{ criterion, leaders: result.ranked.filter(item => result.leaders.includes(item.id)), sameLeaders }]
  })
  return { baseline, scenarios }
}
