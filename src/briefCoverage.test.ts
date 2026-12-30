import { describe, expect, it } from 'vitest'
import type { ConceptBranch, CreativeBriefInput } from './creativeUtils'
import { briefCoverageCriteria, briefCoverageMarkdown, briefCoverageSignature, summarizeBriefCoverage, validateBriefCoverage } from './briefCoverage'

const brief: CreativeBriefInput = { brand: 'Minoa', audience: 'Kahve meraklıları', challenge: 'Sabah ritüeli', goal: 'Etkileşim', tone: 'Sakin' }
const branch: ConceptBranch = { id: 'c', briefId: 'b', title: 'Sabah masası', concept: 'Ortak kahve masası', visual: 'Sıcak ışık ve fincanlar', angle: 'Ritüel', votes: [], selected: false, decisionNote: '', createdAt: '' }
const entries = [
  { criterion: 'audience' as const, status: 'aligned' as const, evidence: 'Kahve meraklıları birlikte tadım yapıyor.' },
  { criterion: 'challenge' as const, status: 'needs-work' as const, evidence: 'Sabah kullanım anı daha açık anlatılmalı.' }
]

describe('brief coverage', () => {
  it('includes a brand promise only when present and validates evidence', () => {
    expect(briefCoverageCriteria(brief)).toHaveLength(4)
    expect(briefCoverageCriteria(brief, { projectId: 'p', promise: 'Yerel üretim', voiceWords: [], avoidWords: [], palette: [] })).toHaveLength(5)
    expect(validateBriefCoverage(entries, brief)).toBeNull()
    expect(validateBriefCoverage([entries[0], entries[0]], brief)).toBeTruthy()
    expect(validateBriefCoverage([{ ...entries[0], evidence: 'Kısa' }], brief)).toBeTruthy()
    expect(validateBriefCoverage([{ ...entries[0], criterion: 'promise' }], brief)).toBeTruthy()
  })
  it('marks changed directions stale and exports only current evidence', () => {
    const reviewed = { ...branch, briefCoverage: { reviewer: 'EA', entries, signature: briefCoverageSignature(brief, branch), reviewedAt: '2027-01-01' } }
    expect(summarizeBriefCoverage(brief, reviewed)).toMatchObject({ current: true, aligned: 1, needsWork: 1, remaining: 2, complete: false })
    expect(briefCoverageMarkdown(brief, reviewed).join('\n')).toContain(entries[0].evidence)
    const changed = { ...reviewed, visual: 'Gece ışıkları ve fenerler' }
    expect(summarizeBriefCoverage(brief, changed)).toMatchObject({ stale: true, current: false, aligned: 0 })
    expect(briefCoverageMarkdown(brief, changed).join('\n')).not.toContain(entries[0].evidence)
  })
  it('marks a review complete only when all criteria are aligned', () => {
    const all = briefCoverageCriteria(brief).map(item => ({ criterion: item.key, status: 'aligned' as const, evidence: 'Somut yaratıcı dayanak.' }))
    const reviewed = { ...branch, briefCoverage: { reviewer: 'EA', entries: all, signature: briefCoverageSignature(brief, branch), reviewedAt: '' } }
    expect(summarizeBriefCoverage(brief, reviewed).complete).toBe(true)
  })
})
