import type { Project, TeamCapacity } from './types'
import { validateProjectList } from './projectBackup'

export type WorkspaceBackupData = {
  projects: Project[]
  creativeBriefs: Record<string, unknown>[]
  conceptBranches: Record<string, unknown>[]
  brandMemory: Record<string, unknown>[]
  feedback: Record<string, unknown>[]
  references: Record<string, unknown>[]
  qualityChecks: Record<string, unknown>[]
  reviews: Record<string, unknown>[]
  projectCharters: Record<string, unknown>[]
  decisions: Record<string, unknown>[]
  retrospectives: Record<string, unknown>[]
  teamCapacities: TeamCapacity[]
}

export type WorkspaceBackup = { app: 'Piksel Studio'; formatVersion: 2; exportedAt: string; data: WorkspaceBackupData }
export type ImportedBackup = { formatVersion: 1; projects: Project[] } | WorkspaceBackup

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value))
const collection = (value: unknown, name: string): Record<string, unknown>[] => {
  if (!Array.isArray(value) || value.some(item => !isRecord(item))) throw new Error(`Yedekteki “${name}” bölümü geçersiz.`)
  return value
}

export function validateWorkspaceBackup(value: unknown): WorkspaceBackup {
  if (!isRecord(value) || value.app !== 'Piksel Studio' || value.formatVersion !== 2 || typeof value.exportedAt !== 'string' || !isRecord(value.data)) throw new Error('Bu dosya desteklenen tam Piksel Studio yedeği değil.')
  const data = value.data
  const projects = validateProjectList(data.projects)
  const teamCapacities = collection(data.teamCapacities, 'ekip kapasitesi').map(item => {
    if (typeof item.initials !== 'string' || !/^[A-Z0-9]{2,4}$/.test(item.initials) || typeof item.weeklyHours !== 'number' || !Number.isFinite(item.weeklyHours) || item.weeklyHours < 1 || item.weeklyHours > 80 || Math.round(item.weeklyHours * 4) !== item.weeklyHours * 4 || typeof item.updatedAt !== 'string') throw new Error('Yedekte geçersiz ekip kapasitesi var.')
    return item as TeamCapacity
  })
  return {
    app: 'Piksel Studio', formatVersion: 2, exportedAt: value.exportedAt, data: {
      projects,
      creativeBriefs: collection(data.creativeBriefs, 'yaratıcı brif'),
      conceptBranches: collection(data.conceptBranches, 'konsept dalları'),
      brandMemory: collection(data.brandMemory, 'marka hafızası'),
      feedback: collection(data.feedback, 'geri bildirimler'),
      references: collection(data.references, 'referanslar'),
      qualityChecks: collection(data.qualityChecks, 'kalite kontrolleri'),
      reviews: collection(data.reviews, 'incelemeler'),
      projectCharters: collection(data.projectCharters, 'proje başlangıç belgeleri'),
      decisions: collection(data.decisions, 'karar kayıtları'),
      retrospectives: collection(data.retrospectives, 'proje değerlendirmeleri'),
      teamCapacities,
    },
  }
}

export function parseWorkspaceBackup(contents: string): ImportedBackup {
  let parsed: unknown
  try { parsed = JSON.parse(contents) } catch { throw new Error('Dosya geçerli bir JSON yedeği değil.') }
  if (!isRecord(parsed) || parsed.app !== 'Piksel Studio') throw new Error('Bu dosya Piksel Studio yedeği değil.')
  if (parsed.formatVersion === 1 && Array.isArray(parsed.projects)) return { formatVersion: 1, projects: validateProjectList(parsed.projects) }
  return validateWorkspaceBackup(parsed)
}
