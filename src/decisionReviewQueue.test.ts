import { describe, expect, it } from 'vitest'
import { buildDecisionReviewQueue } from './decisionReviewQueueLogic'
import { captureDecisionEvidence } from './decisionCheckpoint'
import type { Project, ProjectDecision } from './types'

const project: Project = { id: 'p', name: 'Project', client: '', description: '', category: '', color: '', deadline: '2027-01-01', status: 'Planlama',
  updatedAt: '', tasks: [{ id: 't', title: 'Task', status: 'Yapılacak', assignee: 'EA', due: '2027-01-01' }] }
const decision: ProjectDecision = { id: 'd', projectId: 'p', title: 'Decision', kind: 'Kapsam', context: '', impact: '',
  owner: '', affectedTaskIds: ['t'], status: 'Kabul edildi', createdAt: '', updatedAt: '' }

describe('decision review queue', () => {
  it('includes missing, changed and unreviewed evidence and excludes current or unrelated decisions', () => {
    const changedDecision = { ...decision, id: 'changed' }
    const original = captureDecisionEvidence(changedDecision, project, [])
    const checkpoint = { reviewedAt: '', entries: original.entries }
    const changed = { ...changedDecision, evidenceCheckpoint: { ...checkpoint, entries: original.entries.map(entry =>
      entry.key === 'task:t' ? { ...entry, content: '[]' } : entry) } }
    const current = { ...decision, id: 'current' }
    const queue = buildDecisionReviewQueue(project, [
      { ...decision, id: 'missing', conceptBranchId: 'gone' }, changed, { ...decision, id: 'new' },
      { ...decision, id: 'other', projectId: 'other' }, { ...current, evidenceCheckpoint: { reviewedAt: '', entries: captureDecisionEvidence(current, project, []).entries } },
    ], [])
    expect(queue.map(item => item.reason)).toEqual(['missing', 'changed', 'unreviewed'])
  })

  it('does not queue a decision without linked evidence', () => {
    expect(buildDecisionReviewQueue(project, [{ ...decision, affectedTaskIds: [] }], [])).toEqual([])
  })
})
