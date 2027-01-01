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

export type ConceptDecisionDraft = { projectId: string; conceptBranchId: string; title: string; context: string }

export function readConceptDecisionDraft(state: unknown, projectId: string): ConceptDecisionDraft | null {
  if (!state || typeof state !== 'object' || !('conceptDecisionDraft' in state)) return null
  const draft = state.conceptDecisionDraft
  if (!draft || typeof draft !== 'object' || !('projectId' in draft) || draft.projectId !== projectId ||
    !('conceptBranchId' in draft) || typeof draft.conceptBranchId !== 'string' || !draft.conceptBranchId ||
    !('title' in draft) || typeof draft.title !== 'string' || draft.title.trim().length < 5 ||
    !('context' in draft) || typeof draft.context !== 'string' || draft.context.trim().length < 10) return null
  return { projectId, conceptBranchId: draft.conceptBranchId, title: draft.title.slice(0, 100), context: draft.context.slice(0, 500) }
}

export function buildConceptDecisionDraft(projectId: string, branches: ConceptBranch[], weights: CriterionWeights, branchId: string, en = false): ConceptDecisionDraft | null {
  const analysis = conceptSensitivity(branches, weights)
  const chosen = analysis?.baseline.ranked.find(item => item.id === branchId)
  if (!projectId || !analysis || !chosen) return null
  const t = (tr: string, english: string) => en ? english : tr
  const names: Record<AssessmentCriterion, string> = {
    brandFit: t('Marka', 'Brand'), audienceFit: t('Kitle', 'Audience'),
    originality: t('Özgünlük', 'Originality'), feasibility: t('Uygulanabilirlik', 'Feasibility'),
  }
  const shares = assessmentCriteria.map(key => `${names[key]} %${Math.round(analysis.baseline.normalized[key] * 100)}`).join(', ')
  const changed = analysis.scenarios.filter(item => !item.sameLeaders).length
  const context = [
    t('Konsept karşılaştırması', 'Concept comparison') + ` · ${chosen.score.toFixed(2)}/5 · ${t('Sıra', 'Rank')} ${chosen.rank}/${analysis.baseline.ranked.length} · ${chosen.count} ${t('değerlendirme', 'assessments')}`,
    `${t('Ağırlıklar', 'Weights')}: ${shares}`,
    `${t('Ölçüt çıkarıldığında lider kümesi', 'Leader set after removing a criterion')}: ${changed}/${analysis.scenarios.length} ${t('senaryoda değişti', 'scenarios changed')}`,
    t('Karar gerekçesini ve etkisini gözden geçir.', 'Review the decision rationale and impact.'),
  ].join('\n')
  return { projectId, conceptBranchId: chosen.id, title: `${t('Yaratıcı yön', 'Creative direction')} · ${chosen.title}`.slice(0, 100), context }
}
