import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import type { Project } from './types'

class RestoreStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

const project = (id: string): Project => ({ id, name: `Proje ${id}`, client: 'Stüdyo müşterisi', description: 'Kısa açıklama', category: 'Dijital ürün', color: 'blue', deadline: '2027-02-15', status: 'Planlama', updatedAt: '2027-01-10T10:00:00.000Z', tasks: [] })

describe('project restore API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('replaces the current project collection with a validated backup', async () => {
    const storage = new RestoreStorage()
    storage.setItem('piksel-studio-projects-v1', JSON.stringify([project('old')]))
    vi.stubGlobal('localStorage', storage)
    expect((await api.replaceProjects([project('restored')])).map(item => item.id)).toEqual(['restored'])
    expect((await api.getProjects()).map(item => item.id)).toEqual(['restored'])
  })

  it('preserves current projects when the replacement is invalid', async () => {
    const storage = new RestoreStorage()
    storage.setItem('piksel-studio-projects-v1', JSON.stringify([project('keep')]))
    vi.stubGlobal('localStorage', storage)
    await expect(api.replaceProjects([{ ...project('bad'), name: '' }])).rejects.toThrow('Yedekte geçersiz veya eksik proje bilgileri var.')
    expect((await api.getProjects()).map(item => item.id)).toEqual(['keep'])
  })
})
