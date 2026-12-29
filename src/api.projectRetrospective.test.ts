import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

class RetrospectiveMemoryStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

describe('project retrospective API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('saves a project close-out and validates the learning fields', async () => {
    vi.stubGlobal('localStorage', new RetrospectiveMemoryStorage())
    const input = { projectId: 'p-1', outcomeRating: 4 as const, outcomeSummary: 'Ambalaj ve kimlik sistemi teslim edildi, mağaza hatırlanırlığı yükseldi.', wins: 'Haftalık yön sunumları karar süresini kısalttı.', friction: 'Baskı teknikleri geç netleşti ve iki revizyon gerekti.', lesson: 'Üretim tekniklerini tasarım keşfinde doğrulamak gerekiyor.', nextExperiment: 'İlk hafta matbaa teknikleri oturumu planla.' }
    const saved = await api.saveProjectRetrospective(input)
    expect(await api.getProjectRetrospective('p-1')).toEqual(saved)
    expect(await api.getStudioLearnings()).toEqual([expect.objectContaining({ projectId: 'p-1', projectName: 'Minoa Coffee', category: 'Marka kimliği', retrospective: saved })])
    await expect(api.saveProjectRetrospective({ ...input, outcomeRating: 6 as 4 })).rejects.toThrow('Sonuç puanı 1 ile 5 arasında olmalı.')
  })
})
