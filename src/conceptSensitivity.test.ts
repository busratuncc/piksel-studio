import { describe, expect, it } from 'vitest'
import { buildConceptDecisionDraft, conceptSensitivity, rankConcepts, readConceptDecisionDraft, weightPresets } from './conceptSensitivity'
import type { AssessmentScores, ConceptBranch } from './creativeUtils'

function branch(id: string, scores?: AssessmentScores): ConceptBranch {
  return {
    id, briefId: 'brief', angle: 'İçgörü', title: id, concept: '', visual: '', votes: [], selected: false, decisionNote: '', createdAt: '',
    assessments: scores ? [{ reviewer: 'reviewer', scores, note: '', updatedAt: '' }] : [],
  }
}
const a = branch('A', { brandFit: 5, audienceFit: 1, originality: 3, feasibility: 3 })
const b = branch('B', { brandFit: 2, audienceFit: 5, originality: 3, feasibility: 3 })

describe('concept decision sensitivity', () => {
  it('changes ranking with priorities and excludes unrated directions', () => {
    const equal = rankConcepts([a, b, branch('C')], weightPresets.equal)!
    expect(equal.leaders).toEqual(['B'])
    expect(equal.unassessed).toBe(1)
    expect(rankConcepts([a, b], weightPresets.brand)?.leaders).toEqual(['A'])
    expect(equal.normalized.brandFit).toBeCloseTo(0.25)
  })

  it('shows when removing a criterion changes the leaders', () => {
    const result = conceptSensitivity([a, b], weightPresets.equal)!
    expect(result.scenarios.find(item => item.criterion === 'audienceFit')).toMatchObject({
      sameLeaders: false, leaders: [{ id: 'A' }],
    })
  })

  it('preserves ties and handles invalid or empty weights', () => {
    const tied = rankConcepts([a, { ...a, id: 'C', title: 'C' }], weightPresets.equal)!
    expect(tied.ranked.map(item => item.rank)).toEqual([1, 1])
    expect(tied.leaders).toEqual(['A', 'C'])
    expect(rankConcepts([a], { brandFit: 0, audienceFit: 0, originality: 0, feasibility: 0 })).toBeNull()
    expect(rankConcepts([a], { ...weightPresets.equal, brandFit: -1 })).toBeNull()
    expect(rankConcepts([a], { ...weightPresets.equal, brandFit: NaN })).toBeNull()
    expect(conceptSensitivity([a], weightPresets.equal)).toBeNull()
  })

  it('skips removal of the only weighted criterion', () => {
    const result = conceptSensitivity([a, b], { brandFit: 100, audienceFit: 0, originality: 0, feasibility: 0 })!
    expect(result.scenarios).toEqual([])
  })

  it('transfers an editable comparison only to the matching project', () => {
    const draft = buildConceptDecisionDraft('p1', [a, b], weightPresets.brand, 'A')!
    expect(draft.conceptBranchId).toBe('A')
    expect(draft.context).toContain('Marka %45')
    expect(draft.context).toContain('Sıra 1/2')
    expect(draft.context.length).toBeLessThanOrEqual(500)
    expect(readConceptDecisionDraft({ conceptDecisionDraft: draft }, 'p1')).toEqual(draft)
    expect(readConceptDecisionDraft({ conceptDecisionDraft: draft }, 'p2')).toBeNull()
    expect(readConceptDecisionDraft(null, 'p1')).toBeNull()
    expect(buildConceptDecisionDraft('p1', [a, b], weightPresets.equal, 'missing')).toBeNull()
  })
})
