import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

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
})
