import type { SavedCreativeBrief } from './api'
import type { ConceptBranch } from './creativeUtils'
import type { Project, ProjectDecision } from './types'
import { captureDecisionEvidence, compareDecisionCheckpoint } from './decisionCheckpoint'

export type HandoffDecision = {
  decision: ProjectDecision
  concepts: string[]
  experiments: string[]
  tasks: string[]
  unresolved: number
  needsEvidence: boolean
  reviewStatus: 'unreviewed' | 'current' | 'changed'
  reviewChanges: string[]
}

export function buildHandoffDecisions(input: { project: Project; decisions: ProjectDecision[]; briefs: SavedCreativeBrief[]; branches: ConceptBranch[] }): HandoffDecision[] {
  const { project, decisions, briefs, branches } = input
  const briefIds = new Set(briefs.filter(brief => brief.brandMemory?.projectId === project.id).map(brief => brief.id))
  const concepts = new Map(branches.filter(branch => briefIds.has(branch.briefId)).map(branch => [branch.id, branch.title]))
  const projectBranches = branches.filter(branch => briefIds.has(branch.briefId))
  const experiments = new Map((project.creativeExperiments ?? []).map(experiment => [experiment.id, experiment.title]))
  const tasks = new Map(project.tasks.map(task => [task.id, task.title]))
  return decisions.filter(decision => decision.projectId === project.id).map(decision => {
    let unresolved = 0
    const resolve = (ids: string[], lookup: Map<string, string>) => [...new Set(ids)].flatMap(id => {
      const title = lookup.get(id)
      if (!title) { unresolved++; return [] }
      return [title]
    })
    const linkedConcepts = resolve(decision.conceptBranchId ? [decision.conceptBranchId] : [], concepts)
    const linkedExperiments = resolve(decision.experimentIds ?? [], experiments)
    const linkedTasks = resolve(decision.affectedTaskIds, tasks)
    const review = compareDecisionCheckpoint(decision.evidenceCheckpoint, captureDecisionEvidence(decision, project, projectBranches))
    return {
      decision, concepts: linkedConcepts, experiments: linkedExperiments, tasks: linkedTasks, unresolved,
      reviewStatus: review.status, reviewChanges: review.changes.map(change => change.label),
      needsEvidence: decision.status === 'Kabul edildi' && decision.kind === 'Yaratıcı yön' && !linkedConcepts.length && !linkedExperiments.length,
    }
  })
}

export function summarizeHandoffDecisions(records: HandoffDecision[]) {
  const pending = records.filter(record => record.decision.status === 'Değerlendiriliyor').length
  const missingEvidence = records.filter(record => record.needsEvidence).length
  const unresolved = records.reduce((count, record) => count + record.unresolved, 0)
  return { pending, missingEvidence, unresolved, complete: records.length > 0 && !pending && !missingEvidence && !unresolved }
}

export function buildHandoffDecisionMarkdown(records: HandoffDecision[]): string[] {
  if (!records.length) return ['## Proje kararları ve dayanaklar', '', 'Henüz proje karar kaydı yok.', '']
  return ['## Proje kararları ve dayanaklar', '', ...records.flatMap(({ decision, concepts, experiments, tasks, unresolved, needsEvidence, reviewStatus, reviewChanges }) => [
    `### ${decision.title}`, `**Durum:** ${decision.status} · ${decision.kind}`, `**Sorumlu:** ${decision.owner}`,
    `**Gerekçe:** ${decision.context}`, `**Etkisi:** ${decision.impact}`,
    `**Dayanak incelemesi:** ${({ unreviewed: 'Henüz incelenmedi', current: 'Güncel', changed: 'Yeniden inceleme gerekiyor' })[reviewStatus]}`,
    ...(reviewChanges.length ? [`**Değişen kayıtlar:** ${reviewChanges.join(', ')}`] : []),
    ...(concepts.length ? [`**Konsept:** ${concepts.join(', ')}`] : []),
    ...(experiments.length ? [`**Denemeler:** ${experiments.join(', ')}`] : []),
    ...(tasks.length ? [`**Görevler:** ${tasks.join(', ')}`] : []),
    ...(unresolved ? [`**Kontrol:** ${unresolved} bağlantı bulunamadı.`] : []),
    ...(needsEvidence ? ['**Kontrol:** Kabul edilen yaratıcı kararın dayanağı eksik.'] : []), '',
  ])]
}
