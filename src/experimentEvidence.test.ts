import { describe, expect, it } from 'vitest'
import { buildExperimentEvidenceMarkdown, describeExperimentEvidence, getExperimentEvidence } from './experimentEvidence'
import type { CreativeExperiment } from './creativeExperiment'
import { buildHandoffMarkdown } from './handoffUtils'
import type { Project } from './types'

const plan: CreativeExperiment = { id: 'e1', title: 'Kapak testi', hypothesis: 'Yakın plan ilgi çeker', metric: 'Tıklama', variantA: 'Ürün', variantB: 'Yakın plan', minSample: 30, targetLift: 5, createdAt: '2027-01-01', updatedAt: '2027-01-01' }
const measured: CreativeExperiment = { ...plan, conceptTitle: 'İçgörü yönü', result: { trialsA: 100, successesA: 20, trialsB: 100, successesB: 28, observation: 'İlk oturum' } }

describe('handoff experiment evidence', () => {
  it('distinguishes planned, incomplete and measured experiments', () => {
    expect(getExperimentEvidence(plan).status).toBe('planned')
    expect(getExperimentEvidence({ ...measured, result: { ...measured.result!, trialsA: 10 } }).status).toBe('invalid')
    expect(getExperimentEvidence({ ...measured, minSample: 200 }).status).toBe('insufficient')
    expect(getExperimentEvidence(measured).status).toBe('b-ahead')
    expect(describeExperimentEvidence(measured).measurements).toContain('+8 yüzde puanı')
  })
  it('includes context and observed counts in the handoff export', () => {
    const markdown = buildExperimentEvidenceMarkdown([plan, measured]).join('\n')
    expect(markdown).toContain('Sonuç bekleniyor')
    expect(markdown).toContain('İçgörü yönü')
    expect(markdown).toContain('20/100')
    expect(markdown).toContain('İlk oturum')
    expect(markdown).toContain('İstatistiksel anlamlılık testi yapılmamıştır.')
    expect(buildExperimentEvidenceMarkdown([])).toEqual([])
    const project: Project = { id: 'p1', name: 'Minoa', client: 'Minoa', description: '', category: 'Marka', color: 'green', deadline: '2027-02-01', status: 'Planlama', tasks: [], updatedAt: '2027-01-01', creativeExperiments: [measured] }
    const handoff = buildHandoffMarkdown({ project, selectedBranches: [], references: [], feedback: [] })
    expect(handoff).toContain('## Yaratıcı deneme kanıtları')
    expect(handoff).toContain('B hedef farkı karşıladı')
    expect(handoff).toContain('20/100')
  })
})
