import { describe, expect, it } from 'vitest'
import type { Project, ProjectDecision } from './types'
import type { ConceptBranch } from './creativeUtils'
import { captureDecisionEvidence, compareDecisionCheckpoint } from './decisionCheckpoint'

const project: Project = {
  id: 'p', name: 'Project', client: 'Client', description: '', category: 'Design', color: 'green',
  deadline: '2027-01-30', status: 'Planlama', updatedAt: '',
  tasks: [{ id: 't', title: 'Layout', status: 'Yapılacak', assignee: 'EA', due: '2027-01-20' }]
}
const decision: ProjectDecision = {
  id: 'd', projectId: 'p', title: 'Choose direction', kind: 'Yaratıcı yön', context: 'Research',
  impact: 'New layout', owner: 'Ece', affectedTaskIds: ['t'], conceptBranchId: 'c',
  status: 'Kabul edildi', createdAt: '', updatedAt: ''
}
const branch: ConceptBranch = {
  id: 'c', briefId: 'b', title: 'Direction', concept: 'Concept', visual: 'Visual', angle: 'İçgörü',
  votes: [], selected: true, decisionNote: 'Reason', createdAt: ''
}

describe('decision evidence checkpoints', () => {
  it('tracks material changes and missing links while ignoring timestamps and votes', () => {
    const original = captureDecisionEvidence(decision, project, [branch])
    const checkpoint = { reviewedAt: '2027-01-01', entries: original.entries }
    const unchanged = captureDecisionEvidence({ ...decision, updatedAt: 'later', status: 'Reddedildi' }, project, [{ ...branch, votes: ['EA'] }])
    expect(compareDecisionCheckpoint(checkpoint, unchanged).status).toBe('current')
    const changed = captureDecisionEvidence(decision, { ...project, tasks: [{ ...project.tasks[0], status: 'Tamamlandı' }] }, [{ ...branch, visual: 'New visual' }])
    expect(compareDecisionCheckpoint(checkpoint, changed)).toMatchObject({ status: 'changed', changes: [
      { label: 'Direction', kind: 'changed' }, { label: 'Layout', kind: 'changed' }
    ] })
    const missing = captureDecisionEvidence(decision, project, [])
    expect(missing.missing).toEqual(['concept:c'])
    expect(compareDecisionCheckpoint(checkpoint, missing).changes).toContainEqual({ label: 'Direction', kind: 'removed' })
    expect(compareDecisionCheckpoint(undefined, original).status).toBe('unreviewed')
  })
  it('detects newly linked sources and changes to the decision itself', () => {
    const original = captureDecisionEvidence({ ...decision, conceptBranchId: undefined }, project, [branch])
    const current = captureDecisionEvidence({ ...decision, context: 'New research' }, project, [branch])
    const comparison = compareDecisionCheckpoint({ reviewedAt: '', entries: original.entries }, current)
    expect(comparison.changes).toContainEqual({ label: 'Choose direction', kind: 'changed' })
    expect(comparison.changes).toContainEqual({ label: 'Direction', kind: 'added' })
  })
})
