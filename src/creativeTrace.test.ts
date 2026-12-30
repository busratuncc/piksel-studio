import { describe, expect, it } from 'vitest'
import { buildCreativeTrace, traceNeighbors } from './creativeTrace'
import type { SavedCreativeBrief } from './api'
import type { ConceptBranch } from './creativeUtils'
import type { FeedbackEntry } from './feedbackUtils'
import type { Project, ProjectDecision } from './types'

const project: Project = { id: 'p', name: 'Project', client: 'Client', description: '', category: 'Design', color: 'green', deadline: '2027-01-30', status: 'Planlama', updatedAt: '2027-01-01', tasks: [{ id: 't', title: 'Layout', status: 'Yapılacak', assignee: 'EA', due: '2027-01-20' }], creativeExperiments: [{ id: 'e', title: 'Test', hypothesis: 'A clearer layout helps', metric: 'Clicks', variantA: 'A layout', variantB: 'B layout', minSample: 30, targetLift: 5, conceptTitle: 'Direction', createdAt: '2027-01-01', updatedAt: '2027-01-01' }] }
const brief: SavedCreativeBrief = { id: 'b', brand: 'Brand', audience: 'Audience', challenge: 'Challenge', tone: 'Sakin', goal: 'Etkileşim', title: 'Title', concept: 'Concept', message: 'Message', visual: 'Visual', starterTasks: [], createdAt: '2027-01-01', brandMemory: { projectId: 'p', promise: '', voiceWords: [], avoidWords: [], palette: [] } }
const branch: ConceptBranch = { id: 'c', briefId: 'b', angle: 'İçgörü', title: 'Direction', concept: 'Concept', visual: 'Visual', votes: [], selected: true, decisionNote: 'Reason', createdAt: '2027-01-01' }
const decision: ProjectDecision = { id: 'd', projectId: 'p', title: 'Scope', kind: 'Kapsam', context: 'Context', impact: 'Impact', owner: 'EA', affectedTaskIds: ['t', 'missing'], status: 'Kabul edildi', createdAt: '2027-01-01', updatedAt: '2027-01-01' }
const feedback: FeedbackEntry = { id: 'f', projectId: 'p', quote: 'Needs review', kind: 'Soru', nextStep: 'Review layout', priority: 'Orta', status: 'Göreve aktarıldı', createdAt: '2027-01-01', taskId: 't' }

describe('creative trace', () => {
  it('links project records by recorded IDs and unique selected concept titles', () => {
    const trace = buildCreativeTrace({ project, briefs: [brief], branches: [branch], decisions: [decision], feedback: [feedback] })
    expect(trace.edges).toHaveLength(3)
    expect(traceNeighbors(trace, 'task:t').map(item => item.node.id).sort()).toEqual(['decision:d', 'feedback:f'])
    expect(traceNeighbors(trace, 'experiment:e')[0]).toMatchObject({ node: { id: 'concept:c' }, outgoing: false })
  })
  it('does not invent links for ambiguous titles or other projects', () => {
    const trace = buildCreativeTrace({ project, briefs: [brief], branches: [branch, { ...branch, id: 'c2' }, { ...branch, id: 'other', briefId: 'other' }], decisions: [{ ...decision, projectId: 'other' }], feedback: [{ ...feedback, projectId: 'other' }] })
    expect(trace.edges).toEqual([])
    expect(trace.nodes.some(node => node.id === 'concept:other')).toBe(false)
  })
  it('includes explicit decision evidence only when it belongs to the project', () => {
    const trace = buildCreativeTrace({
      project, briefs: [brief], branches: [branch, { ...branch, id: 'foreign', briefId: 'other' }],
      decisions: [{ ...decision, conceptBranchId: 'c', experimentIds: ['e', 'e', 'missing'] },
        { ...decision, id: 'd2', conceptBranchId: 'foreign', experimentIds: ['missing'], affectedTaskIds: [] }],
      feedback: []
    })
    expect(traceNeighbors(trace, 'decision:d').map(link => link.relation).sort()).toEqual(['decision-concept', 'decision-experiment', 'decision-task'])
    expect(traceNeighbors(trace, 'decision:d2')).toEqual([])
  })
  it('links alternatives only to parents in the same brief', () => {
    const alternative: ConceptBranch = { ...branch, id: 'alt', title: 'Alternative', fork: { parentId: 'c', constraint: 'Katılım ekle', rationale: 'Invite participation' } }
    const trace = buildCreativeTrace({ project, briefs: [brief], branches: [branch, alternative, { ...alternative, id: 'foreign', briefId: 'other' }], decisions: [], feedback: [] })
    expect(trace.edges).toContainEqual({ from: 'concept:c', to: 'concept:alt', relation: 'concept-fork' })
    expect(trace.edges.some(edge => edge.to === 'concept:foreign')).toBe(false)
  })
})
