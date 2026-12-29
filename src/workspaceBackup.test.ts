import { describe, expect, it } from 'vitest'
import { parseWorkspaceBackup, validateWorkspaceBackup, type WorkspaceBackup } from './workspaceBackup'
import type { Project } from './types'

const project: Project = { id: 'p-1', name: 'Minoa', client: 'Minoa Roastery', description: 'Marka çalışması', category: 'Marka kimliği', color: 'coral', deadline: '2027-01-25', status: 'Devam ediyor', updatedAt: '2027-01-01T10:00:00.000Z', tasks: [] }
const backup: WorkspaceBackup = { app: 'Piksel Studio', formatVersion: 2, exportedAt: '2027-01-01T10:00:00.000Z', data: { projects: [project], creativeBriefs: [], conceptBranches: [], brandMemory: [{ projectId: 'p-1', voice: 'Sıcak' }], feedback: [], references: [], qualityChecks: [], reviews: [], projectCharters: [], decisions: [], retrospectives: [], teamCapacities: [{ initials: 'EA', weeklyHours: 32, updatedAt: '2027-01-01T10:00:00.000Z' }] } }

describe('full workspace backup', () => {
  it('validates and parses all workspace collections', () => {
    expect(parseWorkspaceBackup(JSON.stringify(backup))).toEqual(backup)
    expect(validateWorkspaceBackup(backup).data.brandMemory).toEqual(backup.data.brandMemory)
  })

  it('continues to accept project-only version 1 backups', () => {
    expect(parseWorkspaceBackup(JSON.stringify({ app: 'Piksel Studio', formatVersion: 1, projects: [project] }))).toEqual({ formatVersion: 1, projects: [project] })
  })

  it('rejects incomplete collections, malformed entries and invalid capacity', () => {
    expect(() => validateWorkspaceBackup({ ...backup, data: { ...backup.data, reviews: null } })).toThrow('Yedekteki “incelemeler” bölümü geçersiz.')
    expect(() => validateWorkspaceBackup({ ...backup, data: { ...backup.data, brandMemory: ['bad-entry'] } })).toThrow('Yedekteki “marka hafızası” bölümü geçersiz.')
    expect(() => validateWorkspaceBackup({ ...backup, data: { ...backup.data, teamCapacities: [{ initials: 'EA', weeklyHours: 1.1, updatedAt: 'now' }] } })).toThrow('Yedekte geçersiz ekip kapasitesi var.')
  })
})
