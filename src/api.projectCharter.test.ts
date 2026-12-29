import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

class CharterMemoryStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

describe('project charter API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('project intent persists per project and required fields are validated', async () => {
    vi.stubGlobal('localStorage', new CharterMemoryStorage())
    const input = { projectId: 'p-1', objective: 'Minoa markasını şehir yaşamıyla buluşturmak', audience: 'Kahve meraklıları', successMeasure: 'Yeni müşteri hatırlanırlığı', deliverables: 'Logo ve ambalaj sistemi', constraints: 'İlk baskı bütçesi', decisionMaker: 'Marka yöneticisi' }
    const saved = await api.saveProjectCharter(input)
    expect(await api.getProjectCharter('p-1')).toEqual(saved)
    await expect(api.saveProjectCharter({ ...input, objective: 'Kısa' })).rejects.toThrow('Proje hedefi en az 12 karakter olmalı.')
    await expect(api.getProjectCharter('missing')).rejects.toThrow('Proje bulunamadı.')
  })
})
