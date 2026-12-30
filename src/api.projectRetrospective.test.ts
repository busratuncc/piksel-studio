import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { localDateAfter } from './feedbackUtils'
import { findLearningAdoptions } from './learningTasks'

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
  it('adopts a learning once per target and retains the source through backup', async () => {
    vi.stubGlobal('localStorage', new RetrospectiveMemoryStorage())
    await api.saveProjectRetrospective({ projectId: 'p-1', outcomeRating: 4, outcomeSummary: 'Kimlik sistemi teslim edildi.', wins: 'Erken inceleme işe yaradı.', friction: 'Baskı bilgisi gecikti.', lesson: 'Üretimi erkenden doğrula.', nextExperiment: 'İlk hafta baskı provası yap.' })
    const due = localDateAfter(7)
    await expect(api.adoptStudioLearning('p-1', 'p-1', 'EA', due)).rejects.toThrow()
    const target = await api.adoptStudioLearning('p-1', 'p-2', 'EA', due)
    expect(target.tasks[target.tasks.length - 1]?.learningSource).toMatchObject({ projectId: 'p-1', projectName: 'Minoa Coffee', lesson: 'Üretimi erkenden doğrula.' })
    await expect(api.adoptStudioLearning('p-1', 'p-2', 'SK', due)).rejects.toThrow('zaten eklenmiş')
    await expect(api.adoptStudioLearning('p-1', 'p-3', 'EA', '2027-02-30')).rejects.toThrow()
    const backup = await api.getWorkspaceBackup()
    const restored = await api.restoreWorkspaceBackup(backup)
    expect(findLearningAdoptions(restored, 'p-1')).toMatchObject([{ projectId: 'p-2', archived: false }])
  })
})
