import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

class TaskBatchStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

describe('task batch dependencies', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('creates a linked kickoff sequence and rejects cycles atomically', async () => {
    vi.stubGlobal('localStorage', new TaskBatchStorage())
    const firstId = 'starter-first'
    const secondId = 'starter-second'
    const created = await api.createTasks('p-1', [
      { id: firstId, title: 'İlk plan adımı', status: 'Yapılacak', assignee: 'EA', due: '2027-01-20', dependsOn: [], estimateHours: 2 },
      { id: secondId, title: 'İkinci plan adımı', status: 'Yapılacak', assignee: 'EA', due: '2027-01-28', dependsOn: [firstId] },
    ])
    expect(created.tasks.find(task => task.id === secondId)?.dependsOn).toEqual([firstId])
    expect(created.tasks.find(task => task.id === firstId)?.estimateHours).toBe(2)
    await expect(api.createTask('p-1', { title: 'Geçersiz süre tahmini', status: 'Yapılacak', assignee: 'EA', due: '2027-01-24', estimateHours: 0.1 })).rejects.toThrow('Süre tahmini 0,25 ile 999 saat arasında ve çeyrek saat katlarıyla olmalı.')
    await expect(api.createTasks('p-1', [
      { id: 'cycle-a', title: 'Çevrim A adımı', status: 'Yapılacak', assignee: 'EA', due: '2027-01-20', dependsOn: ['cycle-b'] },
      { id: 'cycle-b', title: 'Çevrim B adımı', status: 'Yapılacak', assignee: 'EA', due: '2027-01-21', dependsOn: ['cycle-a'] },
    ])).rejects.toThrow('Görev bağımlılıklarında döngü oluşturulamaz.')
    expect((await api.getProject('p-1'))?.tasks.some(task => task.id === 'cycle-a')).toBe(false)
  })
})
