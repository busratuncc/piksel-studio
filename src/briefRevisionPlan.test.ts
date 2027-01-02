import { describe, expect, it } from 'vitest'
import type { ConceptBranch, CreativeBriefInput } from './creativeUtils'
import { briefCoverageSignature } from './briefCoverage'
import { briefPlanMarkdown, briefRevisionPlan } from './briefRevisionPlan'

const brief: CreativeBriefInput = { brand: 'Minoa', audience: 'Kahve meraklıları', challenge: 'Sabah ritüeli', goal: 'Etkileşim', tone: 'Sakin' }
const branch: ConceptBranch = { id: 'c', briefId: 'b', title: 'Sabah masası', concept: 'Kahve masası', visual: 'Sıcak ışık', angle: 'Ritüel',
  votes: [], selected: false, decisionNote: '', createdAt: '' }
const reviewed: ConceptBranch = { ...branch, briefCoverage: { reviewer: 'EA', reviewedAt: '2027-01-01',
  signature: briefCoverageSignature(brief, branch), entries: [
    { criterion: 'audience', status: 'aligned', evidence: 'Hedef kitle açıkça görülüyor.' },
    { criterion: 'challenge', status: 'needs-work', evidence: 'Sabah anı belirsiz.' },
  ] } }

describe('brief revision plan', () => {
  it('includes gaps and unreviewed criteria, excluding aligned criteria', () => {
    const plan = briefRevisionPlan(brief, reviewed)!
    expect(plan.map(item => item.criterion)).toEqual(['challenge', 'goal', 'tone'])
    expect(plan[0]).toMatchObject({ state: 'needs-work', evidence: 'Sabah anı belirsiz.' })
    expect(plan[1]).toMatchObject({ state: 'unreviewed', evidence: '' })
    expect(briefRevisionPlan(brief, reviewed, undefined, true)?.[0].action).toContain('challenge')
  })
  it('refuses stale or absent reviews', () => {
    expect(briefRevisionPlan(brief, branch)).toBeNull()
    expect(briefRevisionPlan(brief, { ...reviewed, visual: 'Yeni görsel' })).toBeNull()
    expect(briefRevisionPlan({ ...brief, goal: 'Dönüşüm' }, reviewed)).toBeNull()
  })
  it('exports edited actions and escapes user-authored Markdown', () => {
    const plan = briefRevisionPlan(brief, reviewed)!
    const md = briefPlanMarkdown('Başlık\n# Ek', [{ ...plan[0], action: 'Yeni *sahne* ekle' }])
    expect(md).toContain('Sabah anı belirsiz.')
    expect(md).toContain('- [ ] Yeni \\*sahne\\* ekle')
    expect(md).toContain('Başlık \\# Ek')
    expect(md).not.toContain('## Hedef')
  })
})
