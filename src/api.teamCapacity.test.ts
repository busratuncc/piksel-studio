import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

class TeamCapacityStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

describe('team capacity', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('saves, updates, and clears a member weekly availability', async () => {
    vi.stubGlobal('localStorage', new TeamCapacityStorage())
    expect(await api.getTeamCapacities()).toEqual([])
    const saved = await api.saveTeamCapacity('EA', 32.5)
    expect(saved).toHaveLength(1)
    expect(saved[0]).toMatchObject({ initials: 'EA', weeklyHours: 32.5 })
    expect((await api.getTeamCapacities())[0]).toEqual(saved[0])
    const updated = await api.saveTeamCapacity('EA', 28)
    expect(updated).toHaveLength(1)
    expect(updated[0].weeklyHours).toBe(28)
    expect(await api.saveTeamCapacity('EA', undefined)).toEqual([])
    expect(await api.getTeamCapacities()).toEqual([])
  })

  it('rejects invalid member identifiers and capacities', async () => {
    vi.stubGlobal('localStorage', new TeamCapacityStorage())
    await expect(api.saveTeamCapacity('not-valid!', 20)).rejects.toThrow('Ekip üyesi bulunamadı.')
    await expect(api.saveTeamCapacity('EA', 0)).rejects.toThrow('Haftalık uygunluk 1 ile 80 saat arasında, çeyrek saat adımlarıyla olmalı.')
    await expect(api.saveTeamCapacity('EA', 18.1)).rejects.toThrow('Haftalık uygunluk 1 ile 80 saat arasında, çeyrek saat adımlarıyla olmalı.')
  })
})
