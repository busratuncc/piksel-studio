import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { captureDecisionEvidence, compareDecisionCheckpoint } from './decisionCheckpoint'

class DecisionMemoryStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

describe('project decision log API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('records context and task impact, then updates the decision status', async () => {
    vi.stubGlobal('localStorage', new DecisionMemoryStorage())
    const records = await api.createProjectDecision({ projectId: 'p-1', title: 'İkinci ambalaj boyutunu ekle', kind: 'Kapsam', context: 'Müşteri küçük boy ürün seçeneği talep etti.', impact: 'Ambalaj tasarımı ve baskı planı yeniden ele alınacak.', owner: 'Ece Aksoy', affectedTaskIds: ['t-3'] })
    expect(records[0]).toMatchObject({ status: 'Değerlendiriliyor', affectedTaskIds: ['t-3'] })
    expect((await api.updateProjectDecisionStatus('p-1', records[0].id, 'Kabul edildi'))[0].status).toBe('Kabul edildi')
    const projectAfterApproval = await api.getProject('p-1')
    const activity = projectAfterApproval?.tasks.find(task => task.id === 't-3')?.activity ?? []
    expect(activity[activity.length - 1]?.action).toBe('Karar kabul edildi: İkinci ambalaj boyutunu ekle')
    await expect(api.createProjectDecision({ projectId: 'p-1', title: 'Kısa', kind: 'Kapsam', context: 'Eksik', impact: 'Kapsam', owner: 'EA', affectedTaskIds: [] })).rejects.toThrow('Karar başlığı en az 5 karakter olmalı.')
    await expect(api.createProjectDecision({ projectId: 'p-1', title: 'Geçersiz görev', kind: 'Kapsam', context: 'Yeni istek için gerekçe.', impact: 'Kapsam genişleyecek.', owner: 'EA', affectedTaskIds: ['missing-task'] })).rejects.toThrow('Etkilenen görevlerden biri bu projede bulunamadı.')
  })
  it('validates and updates project-scoped creative evidence', async () => {
    const storage = new DecisionMemoryStorage()
    vi.stubGlobal('localStorage', storage)
    storage.setItem('piksel-studio-creative-briefs-v1', JSON.stringify([
      { id: 'brief', brandMemory: { projectId: 'p-1' } },
      { id: 'foreign-brief', brandMemory: { projectId: 'p-2' } }
    ]))
    storage.setItem('piksel-studio-concept-branches-v1', JSON.stringify([
      { id: 'concept', briefId: 'brief' }, { id: 'foreign', briefId: 'foreign-brief' }
    ]))
    const experiment = await api.createCreativeExperiment('p-1', {
      title: 'Label test', hypothesis: 'Clear labels improve recall', metric: 'Recall rate',
      variantA: 'Current label', variantB: 'New label', minSample: 20, targetLift: 5
    })
    const input = { projectId: 'p-1', title: 'Choose label direction', kind: 'Yaratıcı yön' as const, context: 'Customer feedback supports this direction.', impact: 'Update the label design.', owner: 'EA', affectedTaskIds: [] }
    await expect(api.createProjectDecision({ ...input, conceptBranchId: 'foreign' })).rejects.toThrow('Konsept bu projede bulunamadı.')
    await expect(api.createProjectDecision({ ...input, experimentIds: ['missing'] })).rejects.toThrow('Denemelerden biri bu projede bulunamadı.')
    const [decision] = await api.createProjectDecision({ ...input, conceptBranchId: 'concept', experimentIds: [experiment.id] })
    expect(decision).toMatchObject({ conceptBranchId: 'concept', experimentIds: [experiment.id] })
    await expect(api.updateProjectDecisionLinks('p-1', decision.id, { conceptBranchId: 'foreign', experimentIds: [] })).rejects.toThrow('Konsept')
    const [updated] = await api.updateProjectDecisionLinks('p-1', decision.id, { experimentIds: [] })
    expect(updated.conceptBranchId).toBeUndefined()
    expect(updated.experimentIds).toEqual([])
  })
  it('saves only a current review of existing linked evidence', async () => {
    vi.stubGlobal('localStorage', new DecisionMemoryStorage())
    const [decision] = await api.createProjectDecision({ projectId: 'p-1', title: 'Review layout direction', kind: 'Kapsam', context: 'The layout needs review.', impact: 'Update layout work.', owner: 'EA', affectedTaskIds: ['t-3'] })
    const project = await api.getProject('p-1')
    if (!project) throw new Error('Test project not found')
    const evidence = captureDecisionEvidence(decision, project, [])
    await expect(api.reviewProjectDecisionEvidence('p-1', decision.id, 'stale')).rejects.toThrow('Dayanaklar değişti.')
    const [reviewed] = await api.reviewProjectDecisionEvidence('p-1', decision.id, evidence.signature)
    expect(reviewed.evidenceCheckpoint?.entries).toEqual(evidence.entries)
    const updated = await api.updateTask('p-1', 't-3', 'Tamamlandı')
    expect(compareDecisionCheckpoint(reviewed.evidenceCheckpoint, captureDecisionEvidence(reviewed, updated, [])).status).toBe('changed')
    await expect(api.reviewProjectDecisionEvidence('p-1', decision.id, evidence.signature)).rejects.toThrow('Dayanaklar değişti.')
  })
  it('does not record a review without linked sources', async () => {
    vi.stubGlobal('localStorage', new DecisionMemoryStorage())
    const [decision] = await api.createProjectDecision({ projectId: 'p-1', title: 'Review scope change', kind: 'Kapsam', context: 'The scope needs review.', impact: 'Update scope.', owner: 'EA', affectedTaskIds: [] })
    await expect(api.reviewProjectDecisionEvidence('p-1', decision.id, '')).rejects.toThrow('bağlı kayıtların')
  })
})
