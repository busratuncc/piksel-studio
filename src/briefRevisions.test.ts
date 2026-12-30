import { describe, expect, it } from 'vitest'
import { compareBriefInputs, validateBriefRevision } from './briefRevisions'
import type { CreativeBriefInput } from './creativeUtils'

const brief: CreativeBriefInput = { brand: 'Minoa', audience: 'Coffee lovers', challenge: 'Improve the morning ritual', tone: 'Sakin', goal: 'Etkileşim' }
describe('brief revisions', () => {
  it('compares fields while ignoring surrounding whitespace', () => {
    expect(compareBriefInputs(brief, { ...brief, brand: ' Minoa ' })).toEqual([])
    expect(compareBriefInputs(brief, { ...brief, goal: 'Topluluk' })).toEqual([{ key: 'goal', before: 'Etkileşim', after: 'Topluluk' }])
  })
  it('requires a changed brief and a reason', () => {
    expect(validateBriefRevision(brief, brief, 'A valid reason')).toBeTruthy()
    expect(validateBriefRevision(brief, { ...brief, tone: 'Cesur' }, 'short')).toBeTruthy()
    expect(validateBriefRevision(brief, { ...brief, tone: 'Cesur' }, 'A valid reason')).toBeNull()
    expect(validateBriefRevision(brief, { ...brief, challenge: 'short' }, 'A valid reason')).toBeTruthy()
  })
})
