import { describe, expect, it } from 'vitest'
import type { SavedCreativeBrief } from './api'
import type { ConceptBranch } from './creativeUtils'
import type { Project, ProjectDecision } from './types'
import { buildHandoffDecisions, summarizeHandoffDecisions } from './handoffDecisions'
import { buildHandoffMarkdown } from './handoffUtils'

const project: Project = {
  id: 'p', name: 'Studio', client: 'Client', description: '', category: 'Design', color: 'green',
  deadline: '2027-01-30', status: 'Planlama', updatedAt: '2027-01-01',
  tasks: [{ id: 't', title: 'Layout', status: 'Yapılacak', assignee: 'EA', due: '2027-01-20' }],
  creativeExperiments: [{ id: 'e', title: 'Label test', hypothesis: 'Clear labels', metric: 'Recall', variantA: 'A label', variantB: 'B label', minSample: 20, targetLift: 5, createdAt: '', updatedAt: '' }]
}
const briefs: SavedCreativeBrief[] = [
  { id: 'b', brand: 'Brand', audience: 'Audience', challenge: 'Challenge', tone: 'Sakin', goal: 'Etkileşim', title: 'Title', concept: 'Concept', message: 'Message', visual: 'Visual', starterTasks: [], createdAt: '', brandMemory: { projectId: 'p', promise: '', voiceWords: [], avoidWords: [], palette: [] } }
]
const branch: ConceptBranch = { id: 'c', briefId: 'b', title: 'Direction', concept: 'Concept', visual: 'Visual', angle: 'İçgörü', votes: [], selected: true, decisionNote: 'Reason', createdAt: '' }
const decision: ProjectDecision = {
  id: 'd', projectId: 'p', title: 'Select direction', kind: 'Yaratıcı yön', context: 'Customer research',
  impact: 'Update layout', owner: 'Ece', affectedTaskIds: ['t'], conceptBranchId: 'c', experimentIds: ['e'],
  status: 'Kabul edildi', createdAt: '', updatedAt: ''
}

describe('handoff decisions', () => {
  it('resolves project evidence and includes it in the handoff export', () => {
    const records = buildHandoffDecisions({ project, briefs, branches: [branch], decisions: [decision] })
    expect(records[0]).toMatchObject({ concepts: ['Direction'], experiments: ['Label test'], tasks: ['Layout'], unresolved: 0, needsEvidence: false })
    expect(summarizeHandoffDecisions(records).complete).toBe(true)
    const markdown = buildHandoffMarkdown({ project, selectedBranches: [], references: [], feedback: [], decisions: records })
    expect(markdown).toContain('**Gerekçe:** Customer research')
    expect(markdown).toContain('**Denemeler:** Label test')
  })
  it('flags missing and pending evidence without exposing other projects', () => {
    const records = buildHandoffDecisions({
      project, briefs, branches: [{ ...branch, briefId: 'foreign' }],
      decisions: [{ ...decision, experimentIds: ['unknown'] }, { ...decision, id: 'pending', status: 'Değerlendiriliyor' }, { ...decision, projectId: 'other' }]
    })
    expect(records).toHaveLength(2)
    expect(records[0]).toMatchObject({ concepts: [], experiments: [], unresolved: 2, needsEvidence: true })
    expect(summarizeHandoffDecisions(records)).toEqual({ pending: 1, missingEvidence: 1, unresolved: 3, complete: false })
    expect(summarizeHandoffDecisions([]).complete).toBe(false)
  })
})
