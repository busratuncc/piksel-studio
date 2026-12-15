import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

class FeedbackMemoryStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

describe('feedback API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('müşteri notunu projeye bağlar, göreve bir kez aktarır ve onayı kapatır', async () => {
    vi.stubGlobal('localStorage', new FeedbackMemoryStorage())
    const revision = await api.createFeedback({ projectId: 'p-1', quote: 'İkinci ambalaj seçeneğini de görmek isteriz.', kind: 'Revizyon', nextStep: 'İkinci yönü hazırla', priority: 'Yüksek' })
    expect((await api.getFeedback('p-1')).map(entry => entry.id)).toContain(revision.id)
    const input = { title: 'İkinci yönü hazırla', description: revision.quote, status: 'Yapılacak' as const, assignee: 'EA', due: '2026-12-20', priority: 'Yüksek' as const }
    const promoted = await api.convertFeedbackToTask(revision.id, input)
    expect(promoted.feedback).toMatchObject({ status: 'Göreve aktarıldı', taskId: promoted.project.tasks[promoted.project.tasks.length - 1]?.id })
    const retry = await api.convertFeedbackToTask(revision.id, input)
    expect(retry.project.tasks.filter(task => task.title === input.title)).toHaveLength(1)

    const approval = await api.createFeedback({ projectId: 'p-1', quote: 'Ana kampanya görselini onaylıyoruz.', kind: 'Onay', nextStep: 'Ana görsel onaylandı', priority: 'Düşük' })
    expect(await api.resolveFeedback(approval.id)).toMatchObject({ status: 'Karara bağlandı' })
  })
})
