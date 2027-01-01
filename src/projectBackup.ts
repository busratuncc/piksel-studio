import type { Project } from './types'
import { validateExperimentPlan, validateExperimentResult, type CreativeExperiment } from './creativeExperiment'
import { validateStoryboard, type StoryboardScene } from './storyboard'
import { validStoryboardHistory } from './storyboardHistory'
import { maxDeliveryHistory, validateDeliveryManifest } from './deliveryManifest'
import { validateAssetRecipe } from './assetStudio'
import { validAssetHistory } from './assetHistory'
import { validVisualTaskSource } from './visualFeedbackTasks'

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value))
const isText = (value: unknown) => typeof value === 'string'
const validDate = (value: unknown) => {
  if (!isText(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}
const statuses = ['Devam ediyor', 'Planlama', 'Tamamlandı']
const taskStatuses = ['Yapılacak', 'Devam ediyor', 'Tamamlandı']

export function validateProjectList(value: unknown): Project[] {
  if (!Array.isArray(value)) throw new Error('Projeler listesi bulunamadı.')
  const projectIds = new Set<string>()
  for (const project of value) {
    if (!isRecord(project) || !isText(project.id) || !project.id.trim() || projectIds.has(project.id) || !isText(project.name) || !project.name.trim() || !isText(project.client) || !isText(project.description) || !isText(project.category) || !isText(project.color) || !validDate(project.deadline) || !statuses.includes(String(project.status)) || !isText(project.updatedAt) || !Array.isArray(project.tasks)) throw new Error('Yedekte geçersiz veya eksik proje bilgileri var.')
    projectIds.add(project.id)
    if (project.assetRecipe !== undefined && !validateAssetRecipe(project.assetRecipe)) throw new Error('Görsel reçetesi geçersiz.')
    if (project.assetHistory !== undefined && !validAssetHistory(project.assetHistory)) throw new Error('Görsel sürüm geçmişi geçersiz.')
    if (project.deliveryManifest !== undefined && !validateDeliveryManifest(project.deliveryManifest)) throw new Error('Teslim manifesti geçersiz.')
    if (project.deliveryHistory !== undefined && (!project.deliveryManifest || !Array.isArray(project.deliveryHistory) ||
      project.deliveryHistory.length > maxDeliveryHistory || !project.deliveryHistory.every(validateDeliveryManifest))) throw new Error('Teslim geçmişi geçersiz.')
    if (project.storyboard !== undefined && (!Array.isArray(project.storyboard) || validateStoryboard(project.storyboard as StoryboardScene[]))) throw new Error('Storyboard kaydı geçersiz.')
    if (project.storyboardHistory !== undefined && !validStoryboardHistory(project.storyboardHistory)) throw new Error('Storyboard geçmişi geçersiz.')
    if (project.scenarioHistory !== undefined) {
      if (!Array.isArray(project.scenarioHistory) || project.scenarioHistory.length > 5) throw new Error('Senaryo geçmişi geçersiz.')
      const historyIds = new Set<string>()
      for (const entry of project.scenarioHistory) {
        if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || historyIds.has(entry.id) || typeof entry.rootTitle !== 'string' || !Number.isInteger(entry.delay) || Number(entry.delay) < 1 || Number(entry.delay) > 30 || typeof entry.appliedAt !== 'string' || !Number.isFinite(Date.parse(entry.appliedAt)) || (entry.revertedAt !== undefined && (typeof entry.revertedAt !== 'string' || !Number.isFinite(Date.parse(entry.revertedAt)))) || typeof entry.signatureAfter !== 'string' || !Array.isArray(entry.tasks) || !entry.tasks.length) throw new Error('Senaryo geçmişi kaydı geçersiz.')
        const taskIds = new Set<string>()
        for (const task of entry.tasks) {
          if (!isRecord(task) || typeof task.taskId !== 'string' || !task.taskId || taskIds.has(task.taskId) || typeof task.title !== 'string') throw new Error('Senaryo görev kaydı geçersiz.')
          for (const dates of [task.before, task.after]) {
            if (!isRecord(dates) || !validDate(dates.due) || (dates.startDate !== undefined && !validDate(dates.startDate)) || (dates.remindAt !== undefined && typeof dates.remindAt !== 'string')) throw new Error('Senaryo tarih kaydı geçersiz.')
          }
          taskIds.add(task.taskId)
        }
        historyIds.add(entry.id)
      }
    }
    if (project.creativeExperiments !== undefined) {
      if (!Array.isArray(project.creativeExperiments)) throw new Error('Yaratıcı deneme listesi geçersiz.')
      const experimentIds = new Set<string>()
      for (const entry of project.creativeExperiments) {
        if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || experimentIds.has(entry.id) || typeof entry.createdAt !== 'string' || typeof entry.updatedAt !== 'string' || (entry.conceptTitle !== undefined && typeof entry.conceptTitle !== 'string')) throw new Error('Yaratıcı deneme kaydı geçersiz.')
        const experiment = entry as unknown as CreativeExperiment
        if (validateExperimentPlan(experiment) || (experiment.result !== undefined && (!isRecord(experiment.result) || validateExperimentResult(experiment.result)))) throw new Error('Yaratıcı deneme verisi geçersiz.')
        experimentIds.add(entry.id)
      }
    }
    const taskIds = new Set<string>()
    for (const task of project.tasks) {
      if (!isRecord(task) || !isText(task.id) || !task.id.trim() || taskIds.has(task.id) || !isText(task.title) || !task.title.trim() || !taskStatuses.includes(String(task.status)) || !isText(task.assignee) || !validDate(task.due)) throw new Error(`“${project.name}” projesinde geçersiz görev bilgisi var.`)
      if (task.startDate !== undefined && !validDate(task.startDate)) throw new Error(`“${task.title}” görevinin başlangıç tarihi geçersiz.`)
      if (task.visualSource !== undefined && !validVisualTaskSource(task.visualSource)) throw new Error('Görevin görsel kaynağı geçersiz.')
      if (task.learningSource !== undefined) {
        const source = task.learningSource
        if (!isRecord(source) || typeof source.projectId !== 'string' || !source.projectId || typeof source.projectName !== 'string' || typeof source.lesson !== 'string' || typeof source.experiment !== 'string' || typeof source.updatedAt !== 'string') throw new Error('Görevin öğrenim kaynağı geçersiz.')
      }
      if (typeof task.estimateHours === 'number' && (!Number.isFinite(task.estimateHours) || task.estimateHours < 0.25 || task.estimateHours > 999 || Math.round(task.estimateHours * 4) !== task.estimateHours * 4)) throw new Error(`“${task.title}” görevinin süre tahmini geçersiz.`)
      if (task.dependsOn !== undefined && (!Array.isArray(task.dependsOn) || task.dependsOn.some(id => !isText(id)))) throw new Error(`“${task.title}” görevinin bağımlılık bilgisi geçersiz.`)
      taskIds.add(task.id)
    }
  }
  return structuredClone(value as Project[])
}

export function parseProjectBackup(contents: string): Project[] {
  let parsed: unknown
  try { parsed = JSON.parse(contents) } catch { throw new Error('Dosya geçerli bir JSON yedeği değil.') }
  if (!isRecord(parsed) || parsed.app !== 'Piksel Studio' || parsed.formatVersion !== 1 || !Array.isArray(parsed.projects)) throw new Error('Bu dosya desteklenen Piksel Studio yedeği değil.')
  return validateProjectList(parsed.projects)
}
