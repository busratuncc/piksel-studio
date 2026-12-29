import { describe, expect, it } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { deleteWorkspaceSnapshot, getWorkspaceSnapshot, listWorkspaceSnapshots, saveWorkspaceSnapshot } from './workspaceHistory'
import type { WorkspaceBackup } from './workspaceBackup'

const backup: WorkspaceBackup = { app: 'Piksel Studio', formatVersion: 2, exportedAt: '2027-01-01T10:00:00.000Z', data: { projects: [], creativeBriefs: [], conceptBranches: [], brandMemory: [], feedback: [], references: [], qualityChecks: [], reviews: [], projectCharters: [], decisions: [], retrospectives: [], teamCapacities: [{ initials: 'EA', weeklyHours: 32, updatedAt: '2027-01-01T10:00:00.000Z' }] } }

describe('workspace snapshot history', () => {
  it('keeps one daily snapshot per local day and supports restore data and deletion', async () => {
    const factory = new IDBFactory()
    const first = await saveWorkspaceSnapshot(backup, 'daily', new Date(2027, 0, 1, 9), factory)
    const sameDay = await saveWorkspaceSnapshot(backup, 'daily', new Date(2027, 0, 1, 18), factory)
    const nextDay = await saveWorkspaceSnapshot(backup, 'daily', new Date(2027, 0, 2, 9), factory)
    expect(sameDay.id).toBe(first.id)
    expect(nextDay.id).not.toBe(first.id)
    expect((await getWorkspaceSnapshot(first.id, factory))?.backup.data.teamCapacities[0].weeklyHours).toBe(32)
    expect(await listWorkspaceSnapshots(factory)).toHaveLength(2)
    await deleteWorkspaceSnapshot(first.id, factory)
    expect(await getWorkspaceSnapshot(first.id, factory)).toBeUndefined()
  })

  it('prunes each kind independently and retains the newest copies', async () => {
    const factory = new IDBFactory()
    for (let day = 1; day <= 9; day++) await saveWorkspaceSnapshot(backup, 'daily', new Date(2027, 0, day, 10), factory)
    for (let hour = 1; hour <= 6; hour++) await saveWorkspaceSnapshot(backup, 'manual', new Date(2027, 0, 10, hour), factory)
    for (let hour = 1; hour <= 4; hour++) await saveWorkspaceSnapshot(backup, 'before-restore', new Date(2027, 0, 11, hour), factory)
    const items = await listWorkspaceSnapshots(factory)
    expect(items.filter(item => item.reason === 'daily')).toHaveLength(7)
    expect(items.filter(item => item.reason === 'manual')).toHaveLength(5)
    expect(items.filter(item => item.reason === 'before-restore')).toHaveLength(3)
    const daily = items.filter(item => item.reason === 'daily')
    expect(daily[daily.length - 1].day).toBe('2027-01-03')
  })
})
