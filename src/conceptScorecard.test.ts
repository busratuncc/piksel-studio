import { describe, expect, it } from 'vitest'
import { summarizeConceptAssessments, upsertConceptAssessment, type AssessmentScores } from './creativeUtils'

const scores: AssessmentScores = { brandFit: 5, audienceFit: 4, originality: 3, feasibility: 2 }

describe('concept assessments', () => {
  it('keeps one rating per reviewer and calculates equal-weight averages', () => {
    const first = upsertConceptAssessment([], 'ece', scores, ' İlk gözlem ', new Date('2027-01-01T00:00:00Z'))
    const second = upsertConceptAssessment(first, 'ali', { brandFit: 3, audienceFit: 2, originality: 5, feasibility: 4 }, '')
    expect(first[0].note).toBe('İlk gözlem')
    expect(summarizeConceptAssessments(second)).toEqual({ count: 2, averages: { brandFit: 4, audienceFit: 3, originality: 4, feasibility: 3 }, overall: 3.5 })
    const edited = upsertConceptAssessment(second, 'ece', { ...scores, originality: 5 }, '')
    expect(edited).toHaveLength(2)
    expect(edited.find(item => item.reviewer === 'ece')?.scores.originality).toBe(5)
  })

  it('rejects incomplete, out-of-range and anonymous ratings', () => {
    expect(() => upsertConceptAssessment([], '', scores, '')).toThrow()
    expect(() => upsertConceptAssessment([], 'ece', { ...scores, brandFit: 0 }, '')).toThrow()
    expect(() => upsertConceptAssessment([], 'ece', { ...scores, originality: 2.5 }, '')).toThrow()
    expect(() => upsertConceptAssessment([], 'ece', scores, 'x'.repeat(301))).toThrow()
    expect(summarizeConceptAssessments()).toBeNull()
  })
})
