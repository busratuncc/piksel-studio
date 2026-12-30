import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { scenarioSignature } from './deliveryScenario'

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

  it('applies a delivery scenario atomically and rejects stale previews', async () => {
    vi.stubGlobal('localStorage', new TaskBatchStorage())
    const project = await api.createTasks('p-1', [
      { id: 'scenario-a', title: 'Brief', status: 'Yapılacak', assignee: 'EA', due: '2027-01-20', startDate: '2027-01-18' },
      { id: 'scenario-b', title: 'Tasarım', status: 'Yapılacak', assignee: 'SK', due: '2027-01-23', dependsOn: ['scenario-a'] },
    ])
    const signature = scenarioSignature(project)
    const updated = await api.applyDeliveryScenario('p-1', 'scenario-a', 2, signature)
    expect(updated.tasks.find(task => task.id === 'scenario-a')).toMatchObject({ due: '2027-01-22', startDate: '2027-01-20' })
    expect(updated.tasks.find(task => task.id === 'scenario-b')?.due).toBe('2027-01-25')
    await expect(api.applyDeliveryScenario('p-1', 'scenario-a', 2, signature)).rejects.toThrow('Senaryoyu yeniden hesapla')
    expect((await api.getProject('p-1'))?.tasks.find(task => task.id === 'scenario-b')?.due).toBe('2027-01-25')
    const entry = updated.scenarioHistory?.[0]
    expect(entry?.tasks).toHaveLength(2)
    const backup = await api.getWorkspaceBackup()
    await api.restoreWorkspaceBackup(backup)
    const reverted = await api.undoDeliveryScenario('p-1', entry!.id)
    expect(reverted.tasks.find(task => task.id === 'scenario-a')).toMatchObject({ due: '2027-01-20', startDate: '2027-01-18' })
    expect(reverted.scenarioHistory?.[0].revertedAt).toBeTruthy()
    await expect(api.undoDeliveryScenario('p-1', entry!.id)).rejects.toThrow()
  })

  it('keeps later schedule edits intact when undo is locked', async () => {
    vi.stubGlobal('localStorage', new TaskBatchStorage())
    const project = await api.createTasks('p-1', [{ id: 'undo-root', title: 'Tasarım', status: 'Yapılacak', assignee: 'EA', due: '2027-01-20', remindAt: '2027-01-19T09:00' }])
    const applied = await api.applyDeliveryScenario('p-1', 'undo-root', 2, scenarioSignature(project))
    await api.editTask('p-1', 'undo-root', { due: '2027-01-25' })
    await expect(api.undoDeliveryScenario('p-1', applied.scenarioHistory![0].id)).rejects.toThrow('Görev planı değiştiği için')
    expect((await api.getProject('p-1'))?.tasks.find(task => task.id === 'undo-root')?.due).toBe('2027-01-25')
  })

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
