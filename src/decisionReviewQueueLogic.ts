import { captureDecisionEvidence, compareDecisionCheckpoint } from './decisionCheckpoint'
import type { ConceptBranch } from './creativeUtils'
import type { Project, ProjectDecision } from './types'

export type ReviewQueueItem = { id: string; title: string; reason: 'missing' | 'changed' | 'unreviewed'; count: number }

export function buildDecisionReviewQueue(project: Project, decisions: ProjectDecision[], branches: ConceptBranch[]): ReviewQueueItem[] {
  const queue: ReviewQueueItem[] = []
  for (const decision of decisions.filter(item => item.projectId === project.id)) {
    const evidence = captureDecisionEvidence(decision, project, branches)
    const comparison = compareDecisionCheckpoint(decision.evidenceCheckpoint, evidence)
    const reason = evidence.missing.length ? 'missing' : comparison.status === 'changed' ? 'changed'
      : comparison.status === 'unreviewed' && evidence.sourceCount > 0 ? 'unreviewed' : null
    if (reason) queue.push({ id: decision.id, title: decision.title, reason, count: reason === 'missing' ? evidence.missing.length : reason === 'unreviewed' ? evidence.sourceCount : comparison.changes.length })
  }
  const priority = { missing: 0, changed: 1, unreviewed: 2 }
  return queue.sort((a, b) => priority[a.reason] - priority[b.reason] || a.title.localeCompare(b.title, 'tr') || a.id.localeCompare(b.id))
}
