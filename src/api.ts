import type { Project, ProjectCharter, ProjectDecision, ProjectDecisionKind, ProjectDecisionStatus, ProjectRetrospective, StudioLearning, Subtask, Task, TaskActivity, TaskComment, TaskRecurrence, TaskStatus, TeamCapacity } from './types'
import { chooseConceptBranch, toggleConceptVote, upsertConceptAssessment, type AssessmentScores, type BrandMemory, type BrandMemoryInput, type ConceptBranch, type ConceptBranchDraft, type CreativeBriefInput, type CreativeDirection } from './creativeUtils'
import type { FeedbackDraft, FeedbackEntry } from './feedbackUtils'
import type { ReferenceDraft, ReferenceItem } from './referenceUtils'
import { createStarterQualityChecks, validateQualityCheck, validateQualityEvidence, type QualityCheck, type QualityCheckDraft } from './qaUtils'
import { isReviewTransitionAllowed, validateReviewDecision, validateReviewRound, type ReviewActivity, type ReviewRound, type ReviewRoundDraft, type ReviewStatus } from './reviewUtils'
import { addDecisionActivity, getDecisionImpact } from './decisionImpact'
import { captureDecisionEvidence } from './decisionCheckpoint'
import { validateConceptRefinement } from './conceptDistinctiveness'
import { validateConceptFork, type ConceptForkDraft } from './conceptFork'
import { briefCoverageSignature, validateBriefCoverage } from './briefCoverage'
import type { BriefCoverageEntry } from './creativeUtils'
import { generateCreativeDirection } from './creativeUtils'
import { validateBriefRevision, type BriefRevision } from './briefRevisions'
import { storyboardSignature, validateStoryboard, type StoryboardScene } from './storyboard'
import { archiveStoryboard } from './storyboardHistory'
import { manifestSignature, maxDeliveryHistory, validateDeliveryManifest, type DeliveryManifest } from './deliveryManifest'
import { assetRecipeSignature, validateAssetRecipe, type AssetRecipe } from './assetStudio'
import { archiveAssetRecipe } from './assetHistory'
import { validateProjectList } from './projectBackup'
import { validateWorkspaceBackup, type WorkspaceBackup } from './workspaceBackup'
import { validateExperimentPlan, validateExperimentResult, type CreativeExperiment, type ExperimentPlan, type ExperimentResult } from './creativeExperiment'
import { learningExperimentsToTasks } from './learningTasks'
import { localDateKey } from './taskUtils'
import { buildVisualFeedbackTask } from './visualFeedbackTasks'
import { buildDeliveryScenario, latestActiveScenario, scenarioSignature, scheduleDates, type ScenarioHistory } from './deliveryScenario'

const KEY = 'piksel-studio-projects-v1'
const BRIEF_KEY = 'piksel-studio-creative-briefs-v1'
const BRANCH_KEY = 'piksel-studio-concept-branches-v1'
const BRAND_MEMORY_KEY = 'piksel-studio-brand-memory-v1'
const FEEDBACK_KEY = 'piksel-studio-feedback-v1'
const REFERENCES_KEY = 'piksel-studio-references-v1'
const QUALITY_KEY = 'piksel-studio-quality-checks-v1'
const REVIEW_KEY = 'piksel-studio-review-rounds-v1'
const CHARTER_KEY = 'piksel-studio-project-charters-v1'
const DECISION_KEY = 'piksel-studio-project-decisions-v1'
const RETROSPECTIVE_KEY = 'piksel-studio-project-retrospectives-v1'
const CAPACITY_KEY = 'piksel-studio-team-capacity-v1'
const wait = (ms = 320) => new Promise(resolve => setTimeout(resolve, ms))
const day = (offset: number) => { const date = new Date(); date.setDate(date.getDate() + offset); return date.toISOString().slice(0, 10) }
const taskActivity = (action: string): TaskActivity => { let actor = 'Ekip üyesi'; try { actor = JSON.parse(sessionStorage.getItem('piksel-studio-user') || '{}').name || actor } catch { /* Use a generic actor when no session profile is stored. */ } return { id: crypto.randomUUID(), action, actor, at: new Date().toISOString() } }
const seed: Project[] = [
  { id: 'p-1', name: 'Minoa Coffee', client: 'Minoa Roastery', description: 'Şehrin ritmine eşlik eden yeni nesil kahve deneyimi için marka kimliği ve dijital dünya.', category: 'Marka kimliği', color: 'coral', deadline: day(12), status: 'Devam ediyor', updatedAt: new Date().toISOString(), tasks: [
    { id: 't-1', title: 'Görsel referans panosunu hazırla', status: 'Tamamlandı', assignee: 'EA', due: day(-2), priority: 'Düşük' }, { id: 't-2', title: 'Logo eskizlerini paylaş', status: 'Devam ediyor', assignee: 'SK', due: day(2), priority: 'Acil' }, { id: 't-3', title: 'Ambalaj uygulamalarını tasarla', status: 'Yapılacak', assignee: 'EA', due: day(7), priority: 'Yüksek' },
  ] },
  { id: 'p-2', name: 'Yol Arkadaşı', client: 'Yol Arkadaşı App', description: 'Yolda olmayı kolaylaştıran, topluluk odaklı bir mobil deneyim.', category: 'Dijital ürün', color: 'blue', deadline: day(19), status: 'Devam ediyor', updatedAt: new Date().toISOString(), tasks: [
    { id: 't-4', title: 'Kullanıcı akışlarını netleştir', status: 'Tamamlandı', assignee: 'NA', due: day(-1), priority: 'Düşük' }, { id: 't-5', title: 'Arayüz sistemini kur', status: 'Devam ediyor', assignee: 'EA', due: day(4), priority: 'Yüksek' }, { id: 't-6', title: 'Prototip testlerini planla', status: 'Yapılacak', assignee: 'SK', due: day(10), priority: 'Orta' },
  ] },
  { id: 'p-3', name: 'Kök & Toprak', client: 'Kök & Toprak', description: 'Yerel üreticilerden ilham alan sürdürülebilir yaşam mağazası.', category: 'Web tasarımı', color: 'green', deadline: day(28), status: 'Planlama', updatedAt: new Date().toISOString(), tasks: [
    { id: 't-7', title: 'Keşif görüşmesini tamamla', status: 'Tamamlandı', assignee: 'SK', due: day(1), priority: 'Düşük' }, { id: 't-8', title: 'İçerik envanterini çıkar', status: 'Yapılacak', assignee: 'NA', due: day(6), priority: 'Orta' },
  ] },
  { id: 'p-4', name: 'Pera Sessions', client: 'Pera Sahne', description: 'Şehrin yeni seslerini bir araya getiren canlı performans serisi.', category: 'Kampanya', color: 'purple', deadline: day(-4), status: 'Tamamlandı', updatedAt: new Date().toISOString(), tasks: [
    { id: 't-9', title: 'Kampanya görsellerini teslim et', status: 'Tamamlandı', assignee: 'EA', due: day(-5), priority: 'Düşük' }, { id: 't-10', title: 'Sosyal medya kitini hazırla', status: 'Tamamlandı', assignee: 'NA', due: day(-4), priority: 'Düşük' },
  ] },
]

function read(): Project[] {
  const stored = localStorage.getItem(KEY)
  if (stored) { try {
    const projects = JSON.parse(stored) as Project[]
    let migrated = false
    const normalized = projects.map(project => ({ ...project, tasks: project.tasks.map(task => {
      if (task.priority) return task
      migrated = true
      const untilDue = Math.ceil((new Date(`${task.due}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000)
      const priority = task.status === 'Tamamlandı' ? 'Düşük' : untilDue <= 3 ? 'Yüksek' : untilDue <= 7 ? 'Orta' : 'Düşük'
      return { ...task, priority: priority as Task['priority'] }
    }) }))
    if (migrated) write(normalized)
    return normalized
  } catch { localStorage.removeItem(KEY) } }
  localStorage.setItem(KEY, JSON.stringify(seed))
  return seed
}
function write(projects: Project[]) { localStorage.setItem(KEY, JSON.stringify(projects)) }
function assertEstimateHours(value: number | undefined) {
  if (value !== undefined && (!Number.isFinite(value) || value < 0.25 || value > 999 || Math.round(value * 4) !== value * 4)) throw new Error('Süre tahmini 0,25 ile 999 saat arasında ve çeyrek saat katlarıyla olmalı.')
}
const priorityRank: Record<NonNullable<Task['priority']>, number> = { Düşük: 0, Orta: 1, Yüksek: 2, Acil: 3 }
function applyDuePriorityAutomation(project: Project, now = new Date()): boolean {
  const settings = project.automationSettings
  if (!settings?.elevateDuePriority) return false
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  let changed = false
  project.tasks = project.tasks.map(task => {
    if (task.status === 'Tamamlandı') return task
    const due = new Date(`${task.due}T00:00:00`).getTime()
    const daysLeft = Math.ceil((due - today) / 86400000)
    if (!Number.isFinite(due) || daysLeft > settings.daysBeforeDue) return task
    const priority: NonNullable<Task['priority']> = daysLeft <= 0 ? 'Acil' : 'Yüksek'
    if (priorityRank[task.priority ?? 'Orta'] >= priorityRank[priority]) return task
    changed = true
    return { ...task, priority, activity: [...(task.activity ?? []), taskActivity(`Otomasyon: Son tarih yaklaştığı için öncelik ${priority} yapıldı`)] }
  })
  return changed
}
function completeChecklistOnDone(project: Project, task: Task): Task {
  if (!project.automationSettings?.completeChecklistOnDone || task.status !== 'Tamamlandı' || !(task.subtasks ?? []).some(item => !item.completed)) return task
  return { ...task, subtasks: task.subtasks?.map(item => ({ ...item, completed: true })), activity: [...(task.activity ?? []), taskActivity('Otomasyon: Görev tamamlandığında tüm alt adımlar kapatıldı')] }
}
function assertTaskDependencies(project: Project, taskId: string | undefined, dependencies: string[] = [], status?: TaskStatus) {
  if (new Set(dependencies).size !== dependencies.length || dependencies.some(id => id === taskId || !project.tasks.some(task => task.id === id))) throw new Error('Bağlı görevler artık geçerli değil. Pano yenilenip tekrar denensin.')
  if (taskId) {
    const reaches = (fromId: string, targetId: string, visited = new Set<string>()): boolean => {
      if (fromId === targetId) return true
      if (visited.has(fromId)) return false
      visited.add(fromId)
      const item = project.tasks.find(task => task.id === fromId)
      return (item?.dependsOn ?? []).some(id => reaches(id, targetId, visited))
    }
    if (dependencies.some(id => reaches(id, taskId))) throw new Error('Görev bağımlılıklarında döngü oluşturulamaz.')
  }
  if (status === 'Tamamlandı') {
    const pending = dependencies.filter(id => project.tasks.find(task => task.id === id)?.status !== 'Tamamlandı')
    if (pending.length) throw new Error(`Bu görev tamamlanmadan önce ${pending.length} ön koşul görevin bitmesi gerekiyor.`)
  }
}
function nextRecurringDate(anchor: string, recurrence: TaskRecurrence) {
  const [year, month, dayOfMonth] = anchor.split('-').map(Number)
  const date = new Date(year, month - 1, dayOfMonth, 12)
  if (recurrence === 'weekly') date.setDate(date.getDate() + 7)
  else if (recurrence === 'biweekly') date.setDate(date.getDate() + 14)
  else {
    date.setDate(1); date.setMonth(date.getMonth() + 1)
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
    date.setDate(Math.min(dayOfMonth, lastDay))
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
function scheduleRecurringFollowUp(project: Project, previous: Task, completed: Task) {
  if (previous.status === 'Tamamlandı' || completed.status !== 'Tamamlandı' || !completed.recurrence) return false
  const seriesId = completed.recurrenceSeriesId ?? previous.recurrenceSeriesId ?? previous.id
  const completedWithSeries = { ...completed, recurrenceSeriesId: seriesId }
  project.tasks = project.tasks.map(task => task.id === completed.id ? completedWithSeries : task)
  const hasFutureInstance = [...project.tasks, ...(project.archivedTasks ?? [])].some(task => task.id !== completed.id && task.recurrenceSeriesId === seriesId && task.due > completed.due)
  if (hasFutureInstance) return false
  const today = new Date(); const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const nextDue = nextRecurringDate(completed.due < todayKey ? todayKey : completed.due, completed.recurrence)
  const reminderTime = completed.remindAt?.split('T')[1]
  project.tasks.push({
    id: crypto.randomUUID(), title: completed.title, description: completed.description, status: 'Yapılacak', assignee: completed.assignee, due: nextDue,
    priority: completed.priority, estimateHours: completed.estimateHours, labels: [...(completed.labels ?? [])], subtasks: (completed.subtasks ?? []).map(item => ({ ...item, id: crypto.randomUUID(), completed: false, due: undefined })),
    recurrence: completed.recurrence, recurrenceSeriesId: seriesId, customFieldValues: completed.customFieldValues ? { ...completed.customFieldValues } : undefined, cover: completed.cover,
    attachments: (completed.attachments ?? []).map(item => ({ ...item, id: crypto.randomUUID(), addedAt: new Date().toISOString() })),
    remindAt: reminderTime ? `${nextDue}T${reminderTime}` : undefined,
    activity: [taskActivity('Tekrarlayan görevden yeni dönem oluşturuldu')],
  })
  return true
}

export type SavedCreativeBrief = CreativeBriefInput & CreativeDirection & { id: string; createdAt: string; brandMemory?: BrandMemoryInput; revision?: BriefRevision }
function validateDecisionEvidence(project: Project, links: { conceptBranchId?: string; experimentIds?: string[] }) {
  const briefIds = new Set(readBriefs().filter(brief => brief.brandMemory?.projectId === project.id).map(brief => brief.id))
  if (links.conceptBranchId && !readBranches().some(branch => branch.id === links.conceptBranchId && briefIds.has(branch.briefId))) throw new Error('Konsept bu projede bulunamadı.')
  const ids = links.experimentIds ?? []
  if (new Set(ids).size !== ids.length || ids.some(id => !project.creativeExperiments?.some(experiment => experiment.id === id))) throw new Error('Denemelerden biri bu projede bulunamadı.')
}
function readBriefs(): SavedCreativeBrief[] {
  try { const stored: unknown = JSON.parse(localStorage.getItem(BRIEF_KEY) || '[]'); return Array.isArray(stored) ? stored as SavedCreativeBrief[] : [] }
  catch { localStorage.removeItem(BRIEF_KEY); return [] }
}
function readBranches(): ConceptBranch[] {
  try { const stored: unknown = JSON.parse(localStorage.getItem(BRANCH_KEY) || '[]'); return Array.isArray(stored) ? stored as ConceptBranch[] : [] }
  catch { localStorage.removeItem(BRANCH_KEY); return [] }
}
function readBrandMemory(): BrandMemory[] {
  try { const stored: unknown = JSON.parse(localStorage.getItem(BRAND_MEMORY_KEY) || '[]'); return Array.isArray(stored) ? stored as BrandMemory[] : [] }
  catch { localStorage.removeItem(BRAND_MEMORY_KEY); return [] }
}
function readFeedback(): FeedbackEntry[] {
  try { const stored: unknown = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '[]'); return Array.isArray(stored) ? stored as FeedbackEntry[] : [] }
  catch { localStorage.removeItem(FEEDBACK_KEY); return [] }
}
function readReferences(): ReferenceItem[] {
  try { const stored: unknown = JSON.parse(localStorage.getItem(REFERENCES_KEY) || '[]'); return Array.isArray(stored) ? stored as ReferenceItem[] : [] }
  catch { localStorage.removeItem(REFERENCES_KEY); return [] }
}
function readQualityChecks(): QualityCheck[] {
  try { const stored: unknown = JSON.parse(localStorage.getItem(QUALITY_KEY) || '[]'); return Array.isArray(stored) ? stored as QualityCheck[] : [] }
  catch { localStorage.removeItem(QUALITY_KEY); return [] }
}
function readReviewRounds(): ReviewRound[] {
  try { const stored: unknown = JSON.parse(localStorage.getItem(REVIEW_KEY) || '[]'); return Array.isArray(stored) ? stored as ReviewRound[] : [] }
  catch { localStorage.removeItem(REVIEW_KEY); return [] }
}
function readCharters(): ProjectCharter[] {
  try { const stored: unknown = JSON.parse(localStorage.getItem(CHARTER_KEY) || '[]'); return Array.isArray(stored) ? stored as ProjectCharter[] : [] }
  catch { localStorage.removeItem(CHARTER_KEY); return [] }
}
function readDecisions(): ProjectDecision[] {
  try { const stored: unknown = JSON.parse(localStorage.getItem(DECISION_KEY) || '[]'); return Array.isArray(stored) ? stored as ProjectDecision[] : [] }
  catch { localStorage.removeItem(DECISION_KEY); return [] }
}
function readRetrospectives(): ProjectRetrospective[] {
  try { const stored: unknown = JSON.parse(localStorage.getItem(RETROSPECTIVE_KEY) || '[]'); return Array.isArray(stored) ? stored as ProjectRetrospective[] : [] }
  catch { localStorage.removeItem(RETROSPECTIVE_KEY); return [] }
}
function readTeamCapacities(): TeamCapacity[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(CAPACITY_KEY) || '[]')
    return Array.isArray(stored) ? stored.filter((item): item is TeamCapacity => Boolean(item && typeof item.initials === 'string' && typeof item.weeklyHours === 'number' && Number.isFinite(item.weeklyHours) && item.weeklyHours > 0 && item.weeklyHours <= 80 && typeof item.updatedAt === 'string')) : []
  } catch { localStorage.removeItem(CAPACITY_KEY); return [] }
}

// Mock REST API: asynchronous JSON operations with localStorage persistence.
export const api = {
  async getWorkspaceBackup(): Promise<WorkspaceBackup> {
    await wait(180)
    return {
      app: 'Piksel Studio', formatVersion: 2, exportedAt: new Date().toISOString(),
      data: {
        projects: read(), creativeBriefs: readBriefs(), conceptBranches: readBranches(), brandMemory: readBrandMemory(),
        feedback: readFeedback(), references: readReferences(), qualityChecks: readQualityChecks(), reviews: readReviewRounds(),
        projectCharters: readCharters(), decisions: readDecisions(), retrospectives: readRetrospectives(), teamCapacities: readTeamCapacities(),
      },
    }
  },
  async restoreWorkspaceBackup(backup: WorkspaceBackup): Promise<Project[]> {
    await wait(360)
    const validated = validateWorkspaceBackup(backup)
    const entries: Array<[string, unknown]> = [
      [KEY, validated.data.projects], [BRIEF_KEY, validated.data.creativeBriefs], [BRANCH_KEY, validated.data.conceptBranches],
      [BRAND_MEMORY_KEY, validated.data.brandMemory], [FEEDBACK_KEY, validated.data.feedback], [REFERENCES_KEY, validated.data.references],
      [QUALITY_KEY, validated.data.qualityChecks], [REVIEW_KEY, validated.data.reviews], [CHARTER_KEY, validated.data.projectCharters],
      [DECISION_KEY, validated.data.decisions], [RETROSPECTIVE_KEY, validated.data.retrospectives], [CAPACITY_KEY, validated.data.teamCapacities],
    ]
    const previous = entries.map(([key]) => [key, localStorage.getItem(key)] as const)
    try { entries.forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value))) }
    catch (error) { previous.forEach(([key, value]) => value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value)); throw error }
    return structuredClone(validated.data.projects)
  },
  async replaceProjects(projects: Project[]): Promise<Project[]> {
    await wait(360)
    const validated = validateProjectList(projects)
    write(validated)
    return structuredClone(validated)
  },
  async getTeamCapacities(): Promise<TeamCapacity[]> {
    await wait(120)
    return structuredClone(readTeamCapacities())
  },
  async saveTeamCapacity(initials: string, weeklyHours: number | undefined): Promise<TeamCapacity[]> {
    await wait(160)
    if (!/^[A-Z0-9]{2,4}$/.test(initials)) throw new Error('Ekip üyesi bulunamadı.')
    if (weeklyHours !== undefined && (!Number.isFinite(weeklyHours) || weeklyHours < 1 || weeklyHours > 80 || Math.round(weeklyHours * 4) !== weeklyHours * 4)) throw new Error('Haftalık uygunluk 1 ile 80 saat arasında, çeyrek saat adımlarıyla olmalı.')
    const next = weeklyHours === undefined ? readTeamCapacities().filter(item => item.initials !== initials) : [{ initials, weeklyHours, updatedAt: new Date().toISOString() }, ...readTeamCapacities().filter(item => item.initials !== initials)]
    localStorage.setItem(CAPACITY_KEY, JSON.stringify(next))
    return structuredClone(next)
  },
  async getStudioLearnings(): Promise<StudioLearning[]> {
    await wait(160)
    const projects = read()
    const projectById = new Map(projects.map(project => [project.id, project]))
    return structuredClone(readRetrospectives().flatMap(retrospective => {
      const project = projectById.get(retrospective.projectId)
      return project ? [{ projectId: project.id, projectName: project.name, client: project.client, category: project.category, color: project.color, updatedAt: retrospective.updatedAt, retrospective }] : []
    }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
  },
  async adoptStudioLearning(sourceId: string, targetId: string, assignee: string, due: string): Promise<Project> {
    await wait(200)
    const projects = read(); const source = projects.find(project => project.id === sourceId); const target = projects.find(project => project.id === targetId)
    const retrospective = readRetrospectives().find(item => item.projectId === sourceId)
    if (!source || !target || !retrospective || sourceId === targetId) throw new Error('Kaynak ve hedef projeleri kontrol et.')
    if ([...target.tasks, ...(target.archivedTasks ?? [])].some(task => task.learningSource?.projectId === sourceId)) throw new Error('Bu öğrenim hedef projeye zaten eklenmiş.')
    if (!/^[A-Z0-9]{2,4}$/.test(assignee) || !/^\d{4}-\d{2}-\d{2}$/.test(due) || !Number.isFinite(new Date(`${due}T00:00:00Z`).getTime()) || new Date(`${due}T00:00:00Z`).toISOString().slice(0, 10) !== due || due < localDateKey(new Date())) throw new Error('Geçerli bir sorumlu ve bugünden başlayan teslim tarihi seç.')
    const learning: StudioLearning = { projectId: source.id, projectName: source.name, client: source.client, category: source.category, color: source.color, updatedAt: retrospective.updatedAt, retrospective }
    const [task] = learningExperimentsToTasks([learning], [sourceId], assignee, due)
    if (!task) throw new Error('Bu öğrenim için sonraki deneme bulunamadı.')
    target.tasks.push({ ...task, id: crypto.randomUUID(), activity: [taskActivity('Stüdyo öğreniminden görev oluşturuldu')] })
    target.updatedAt = new Date().toISOString(); write(projects); return structuredClone(target)
  },
  async getProjectRetrospective(projectId: string): Promise<ProjectRetrospective | undefined> {
    await wait(130)
    if (!read().some(project => project.id === projectId)) throw new Error('Proje bulunamadı.')
    return structuredClone(readRetrospectives().find(item => item.projectId === projectId))
  },
  async saveProjectRetrospective(input: Omit<ProjectRetrospective, 'updatedAt'>): Promise<ProjectRetrospective> {
    await wait(220)
    if (!read().some(project => project.id === input.projectId)) throw new Error('Proje bulunamadı.')
    if (!Number.isInteger(input.outcomeRating) || input.outcomeRating < 1 || input.outcomeRating > 5) throw new Error('Sonuç puanı 1 ile 5 arasında olmalı.')
    if (input.outcomeSummary.trim().length < 12) throw new Error('Sonucu en az 12 karakterle özetle.')
    if (input.wins.trim().length < 5) throw new Error('İşe yarayan bir noktayı yaz.')
    if (input.friction.trim().length < 5) throw new Error('Zorlanılan noktayı kısaca belirt.')
    if (input.lesson.trim().length < 8) throw new Error('Sonraki projeye aktarılacak bir öğrenim ekle.')
    if (input.nextExperiment.trim().length < 5) throw new Error('Bir sonraki denemeyi yaz.')
    const retrospective: ProjectRetrospective = { ...input, outcomeSummary: input.outcomeSummary.trim(), wins: input.wins.trim(), friction: input.friction.trim(), lesson: input.lesson.trim(), nextExperiment: input.nextExperiment.trim(), updatedAt: new Date().toISOString() }
    localStorage.setItem(RETROSPECTIVE_KEY, JSON.stringify([retrospective, ...readRetrospectives().filter(item => item.projectId !== input.projectId)]))
    return structuredClone(retrospective)
  },
  async getProjectDecisions(projectId: string): Promise<ProjectDecision[]> {
    await wait(130)
    if (!read().some(project => project.id === projectId)) throw new Error('Proje bulunamadı.')
    return structuredClone(readDecisions().filter(item => item.projectId === projectId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  },
  async createProjectDecision(input: { projectId: string; title: string; kind: ProjectDecisionKind; context: string; impact: string; owner: string; affectedTaskIds: string[]; conceptBranchId?: string; experimentIds?: string[] }): Promise<ProjectDecision[]> {
    await wait(220)
    const project = read().find(item => item.id === input.projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    if (input.title.trim().length < 5) throw new Error('Karar başlığı en az 5 karakter olmalı.')
    if (input.context.trim().length < 10) throw new Error('Kararın arka planını biraz daha açık yaz.')
    if (input.impact.trim().length < 5) throw new Error('Etkilenecek işi veya sonucu belirt.')
    if (input.owner.trim().length < 2) throw new Error('Karar sorumlusunu ekle.')
    if (new Set(input.affectedTaskIds).size !== input.affectedTaskIds.length || input.affectedTaskIds.some(id => !project.tasks.some(task => task.id === id))) throw new Error('Etkilenen görevlerden biri bu projede bulunamadı.')
    validateDecisionEvidence(project, input)
    const now = new Date().toISOString()
    const item: ProjectDecision = { ...input, title: input.title.trim(), context: input.context.trim(), impact: input.impact.trim(), owner: input.owner.trim(), affectedTaskIds: [...input.affectedTaskIds], id: crypto.randomUUID(), status: 'Değerlendiriliyor', createdAt: now, updatedAt: now }
    const next = [item, ...readDecisions()]
    localStorage.setItem(DECISION_KEY, JSON.stringify(next))
    return structuredClone(next.filter(decision => decision.projectId === input.projectId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  },
  async reviewProjectDecisionEvidence(projectId: string, decisionId: string, expectedSignature: string): Promise<ProjectDecision[]> {
    await wait(150)
    const project = read().find(item => item.id === projectId)
    const all = readDecisions()
    const decision = all.find(item => item.projectId === projectId && item.id === decisionId)
    if (!project || !decision) throw new Error('Proje veya karar kaydı bulunamadı.')
    const briefIds = new Set(readBriefs().filter(brief => brief.brandMemory?.projectId === projectId).map(brief => brief.id))
    const evidence = captureDecisionEvidence(decision, project, readBranches().filter(branch => briefIds.has(branch.briefId)))
    if (!evidence.sourceCount || evidence.missing.length) throw new Error('İnceleme için bağlı kayıtların mevcut olması gerekiyor.')
    if (evidence.signature !== expectedSignature) throw new Error('Dayanaklar değişti. Güncel kayıtları açıp tekrar incele.')
    const now = new Date().toISOString()
    const next = all.map(item => item.id === decisionId && item.projectId === projectId
      ? { ...item, evidenceCheckpoint: { reviewedAt: now, entries: evidence.entries }, updatedAt: now } : item)
    localStorage.setItem(DECISION_KEY, JSON.stringify(next))
    return structuredClone(next.filter(item => item.projectId === projectId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  },
  async updateProjectDecisionLinks(projectId: string, decisionId: string, links: { conceptBranchId?: string; experimentIds: string[] }): Promise<ProjectDecision[]> {
    await wait(150)
    const project = read().find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const all = readDecisions()
    if (!all.some(item => item.projectId === projectId && item.id === decisionId)) throw new Error('Karar kaydı bulunamadı.')
    validateDecisionEvidence(project, links)
    const next = all.map(item => item.projectId === projectId && item.id === decisionId ? { ...item, conceptBranchId: links.conceptBranchId || undefined, experimentIds: [...links.experimentIds], updatedAt: new Date().toISOString() } : item)
    localStorage.setItem(DECISION_KEY, JSON.stringify(next))
    return structuredClone(next.filter(item => item.projectId === projectId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  },
  async updateProjectDecisionStatus(projectId: string, decisionId: string, status: ProjectDecisionStatus): Promise<ProjectDecision[]> {
    await wait(150)
    const all = readDecisions()
    const current = all.find(item => item.projectId === projectId && item.id === decisionId)
    if (!current) throw new Error('Karar kaydı bulunamadı.')
    const projects = read()
    const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const now = new Date().toISOString()
    if (status === 'Kabul edildi' && current.status !== 'Kabul edildi') {
      const impactTasks = getDecisionImpact(project, current.affectedTaskIds).map(item => item.task.id)
      let actor = current.owner
      try { actor = JSON.parse(sessionStorage.getItem('piksel-studio-user') || '{}').name || actor } catch { /* Keep the decision owner when there is no session profile. */ }
      addDecisionActivity(project, impactTasks, current.title, actor, now)
      write(projects)
    }
    const next = all.map(item => item.projectId === projectId && item.id === decisionId ? { ...item, status, updatedAt: now } : item)
    localStorage.setItem(DECISION_KEY, JSON.stringify(next))
    return structuredClone(next.filter(item => item.projectId === projectId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  },
  async getProjectCharter(projectId: string): Promise<ProjectCharter | undefined> {
    await wait(140)
    if (!read().some(project => project.id === projectId)) throw new Error('Proje bulunamadı.')
    return structuredClone(readCharters().find(item => item.projectId === projectId))
  },
  async saveProjectCharter(input: Omit<ProjectCharter, 'updatedAt'>): Promise<ProjectCharter> {
    await wait(220)
    if (!read().some(project => project.id === input.projectId)) throw new Error('Proje bulunamadı.')
    if (input.objective.trim().length < 12) throw new Error('Proje hedefi en az 12 karakter olmalı.')
    if (input.audience.trim().length < 3) throw new Error('Hedef kitleyi biraz daha açık yaz.')
    if (input.successMeasure.trim().length < 5) throw new Error('Başarı ölçütünü ekle.')
    const charter: ProjectCharter = { ...input, objective: input.objective.trim(), audience: input.audience.trim(), successMeasure: input.successMeasure.trim(), deliverables: input.deliverables.trim(), constraints: input.constraints.trim(), decisionMaker: input.decisionMaker.trim(), updatedAt: new Date().toISOString() }
    localStorage.setItem(CHARTER_KEY, JSON.stringify([charter, ...readCharters().filter(item => item.projectId !== input.projectId)]))
    return structuredClone(charter)
  },
  async getReviewRounds(projectId: string): Promise<ReviewRound[]> {
    await wait(150)
    return structuredClone(readReviewRounds().filter(round => round.projectId === projectId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
  },
  async createReviewRound(input: ReviewRoundDraft): Promise<ReviewRound[]> {
    await wait(220)
    const error = validateReviewRound(input)
    if (error) throw new Error(error)
    if (!read().some(project => project.id === input.projectId)) throw new Error('Proje bulunamadı.')
    const now = new Date().toISOString()
    const round: ReviewRound = { ...input, title: input.title.trim(), deliverableUrl: input.deliverableUrl.trim(), id: crypto.randomUUID(), status: 'Taslak', note: '', createdAt: now, updatedAt: now, activity: [{ id: crypto.randomUUID(), from: null, to: 'Taslak', note: '', at: now }] }
    const next = [round, ...readReviewRounds()]
    localStorage.setItem(REVIEW_KEY, JSON.stringify(next))
    return structuredClone(next.filter(item => item.projectId === input.projectId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
  },
  async transitionReviewRound(projectId: string, roundId: string, status: ReviewStatus, note: string): Promise<ReviewRound[]> {
    await wait(180)
    const rounds = readReviewRounds()
    const current = rounds.find(round => round.projectId === projectId && round.id === roundId)
    if (!current) throw new Error('İnceleme turu bulunamadı.')
    const validation = validateReviewDecision(status, note, current.deliverableUrl)
    if (validation) throw new Error(validation)
    if (!isReviewTransitionAllowed(current.status, status)) throw new Error('Bu durum değişikliği bu aşamada yapılamaz.')
    const now = new Date().toISOString()
    const activity: ReviewActivity = { id: crypto.randomUUID(), from: current.status, to: status, note: note.trim(), at: now }
    const next = rounds.map(round => round.id === roundId ? { ...round, status, note: note.trim(), updatedAt: now, activity: [...round.activity, activity] } : round)
    localStorage.setItem(REVIEW_KEY, JSON.stringify(next))
    return structuredClone(next.filter(item => item.projectId === projectId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
  },
  async peekQualityChecks(projectId: string): Promise<QualityCheck[]> {
    await wait(140)
    return structuredClone(readQualityChecks().filter(check => check.projectId === projectId))
  },
  async getQualityChecks(projectId: string): Promise<QualityCheck[]> {
    await wait(140)
    const all = readQualityChecks()
    let projectChecks = all.filter(check => check.projectId === projectId)
    if (!projectChecks.length) {
      projectChecks = createStarterQualityChecks(projectId)
      localStorage.setItem(QUALITY_KEY, JSON.stringify([...projectChecks, ...all]))
    }
    return structuredClone(projectChecks)
  },
  async addQualityCheck(input: QualityCheckDraft): Promise<QualityCheck[]> {
    await wait(180)
    const error = validateQualityCheck(input)
    if (error) throw new Error(error)
    if (!read().some(project => project.id === input.projectId)) throw new Error('Proje bulunamadı.')
    const all = readQualityChecks()
    const item: QualityCheck = { ...input, title: input.title.trim(), id: crypto.randomUUID(), completed: false, custom: true, updatedAt: new Date().toISOString() }
    const next = [item, ...all]
    localStorage.setItem(QUALITY_KEY, JSON.stringify(next))
    return structuredClone(next.filter(check => check.projectId === input.projectId))
  },
  async toggleQualityCheck(projectId: string, checkId: string): Promise<QualityCheck[]> {
    await wait(120)
    const all = readQualityChecks()
    if (!all.some(check => check.projectId === projectId && check.id === checkId)) throw new Error('Kontrol maddesi bulunamadı.')
    const next = all.map(check => check.projectId === projectId && check.id === checkId ? { ...check, completed: !check.completed, updatedAt: new Date().toISOString() } : check)
    localStorage.setItem(QUALITY_KEY, JSON.stringify(next))
    return structuredClone(next.filter(check => check.projectId === projectId))
  },
  async updateQualityEvidence(projectId: string, checkId: string, evidence: string): Promise<QualityCheck[]> {
    await wait(140)
    const error = validateQualityEvidence(evidence)
    if (error) throw new Error(error)
    const all = readQualityChecks()
    if (!all.some(check => check.projectId === projectId && check.id === checkId)) throw new Error('Kontrol maddesi bulunamadı.')
    const next = all.map(check => check.projectId === projectId && check.id === checkId ? { ...check, evidence: evidence.trim(), updatedAt: new Date().toISOString() } : check)
    localStorage.setItem(QUALITY_KEY, JSON.stringify(next))
    return structuredClone(next.filter(check => check.projectId === projectId))
  },
  async deleteQualityCheck(projectId: string, checkId: string): Promise<QualityCheck[]> {
    await wait(120)
    const all = readQualityChecks()
    const target = all.find(check => check.projectId === projectId && check.id === checkId)
    if (!target) throw new Error('Kontrol maddesi bulunamadı.')
    if (!target.custom) throw new Error('Hazır kontrol maddeleri silinemez.')
    const next = all.filter(check => check.id !== checkId)
    localStorage.setItem(QUALITY_KEY, JSON.stringify(next))
    return structuredClone(next.filter(check => check.projectId === projectId))
  },
  async getCreativeBriefs(): Promise<SavedCreativeBrief[]> { await wait(180); return structuredClone(readBriefs()) },
  async getBrandMemory(projectId: string): Promise<BrandMemory | undefined> { await wait(150); return structuredClone(readBrandMemory().find(memory => memory.projectId === projectId)) },
  async saveBrandMemory(input: BrandMemoryInput): Promise<BrandMemory> {
    await wait(260)
    const memory: BrandMemory = { ...input, updatedAt: new Date().toISOString() }
    localStorage.setItem(BRAND_MEMORY_KEY, JSON.stringify([memory, ...readBrandMemory().filter(item => item.projectId !== input.projectId)]))
    return structuredClone(memory)
  },
  async getFeedback(projectId: string): Promise<FeedbackEntry[]> { await wait(160); return structuredClone(readFeedback().filter(item => item.projectId === projectId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))) },
  async getReferences(projectId: string): Promise<ReferenceItem[]> { await wait(160); return structuredClone(readReferences().filter(item => item.projectId === projectId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))) },
  async createReference(input: ReferenceDraft): Promise<ReferenceItem> {
    await wait(240)
    if (!read().some(project => project.id === input.projectId)) throw new Error('Proje bulunamadı.')
    const item: ReferenceItem = { ...input, title: input.title.trim(), imageUrl: input.imageUrl.trim(), sourceUrl: input.sourceUrl.trim(), reason: input.reason.trim(), tags: input.tags.map(tag => tag.trim()).filter(Boolean), id: crypto.randomUUID(), createdAt: new Date().toISOString() }
    localStorage.setItem(REFERENCES_KEY, JSON.stringify([item, ...readReferences()]))
    return structuredClone(item)
  },
  async createFeedback(input: FeedbackDraft): Promise<FeedbackEntry> {
    await wait(260)
    if (!read().some(project => project.id === input.projectId)) throw new Error('Proje bulunamadı.')
    const entry: FeedbackEntry = { ...input, quote: input.quote.trim(), nextStep: input.nextStep.trim(), id: crypto.randomUUID(), status: 'Yeni', createdAt: new Date().toISOString() }
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify([entry, ...readFeedback()]))
    return structuredClone(entry)
  },
  async resolveFeedback(feedbackId: string): Promise<FeedbackEntry> {
    await wait(180)
    const items = readFeedback(); const entry = items.find(item => item.id === feedbackId)
    if (!entry) throw new Error('Geri bildirim bulunamadı.')
    if (entry.kind !== 'Onay') throw new Error('Yalnızca onay notu karar olarak kapatılabilir.')
    entry.status = 'Karara bağlandı'; localStorage.setItem(FEEDBACK_KEY, JSON.stringify(items)); return structuredClone(entry)
  },
  async convertFeedbackToTask(feedbackId: string, taskInput: Omit<Task, 'id'>): Promise<{ feedback: FeedbackEntry; project: Project }> {
    await wait(320)
    const items = readFeedback(); const entry = items.find(item => item.id === feedbackId)
    if (!entry) throw new Error('Geri bildirim bulunamadı.')
    const projects = read(); const project = projects.find(item => item.id === entry.projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    if (entry.taskId) return { feedback: structuredClone(entry), project: structuredClone(project) }
    const task: Task = { ...taskInput, id: crypto.randomUUID(), activity: [...(taskInput.activity ?? []), taskActivity('Müşteri geri bildiriminden oluşturuldu')] }
    project.tasks.push(task); project.updatedAt = new Date().toISOString(); entry.taskId = task.id; entry.status = 'Göreve aktarıldı'
    write(projects); localStorage.setItem(FEEDBACK_KEY, JSON.stringify(items))
    return { feedback: structuredClone(entry), project: structuredClone(project) }
  },
  async saveCreativeBrief(input: CreativeBriefInput & CreativeDirection & { brandMemory?: BrandMemoryInput }): Promise<SavedCreativeBrief> {
    await wait(320)
    const brief: SavedCreativeBrief = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() }
    localStorage.setItem(BRIEF_KEY, JSON.stringify([brief, ...readBriefs()]))
    return structuredClone(brief)
  },
  async createBriefRevision(parentId: string, input: CreativeBriefInput, note: string): Promise<SavedCreativeBrief> {
    await wait(220)
    const briefs = readBriefs()
    const parent = briefs.find(item => item.id === parentId)
    if (!parent) throw new Error('Kaynak brief bulunamadı.')
    const error = validateBriefRevision(parent, input, note)
    if (error) throw new Error(error)
    const rootId = parent.revision?.rootId ?? parent.id
    const number = Math.max(1, ...briefs.filter(item => item.id === rootId || item.revision?.rootId === rootId).map(item => item.revision?.number ?? 1)) + 1
    const cleaned = { ...input, brand: input.brand.trim(), audience: input.audience.trim(), challenge: input.challenge.trim() }
    const next: SavedCreativeBrief = {
      ...cleaned, ...generateCreativeDirection(cleaned, parent.brandMemory), brandMemory: parent.brandMemory,
      id: crypto.randomUUID(), createdAt: new Date().toISOString(), revision: { rootId, parentId, number, note: note.trim() }
    }
    localStorage.setItem(BRIEF_KEY, JSON.stringify([next, ...briefs]))
    return structuredClone(next)
  },
  async getConceptBranches(briefId: string): Promise<ConceptBranch[]> { await wait(160); return structuredClone(readBranches().filter(branch => branch.briefId === briefId)) },
  async createConceptBranches(briefId: string, drafts: ConceptBranchDraft[]): Promise<ConceptBranch[]> {
    await wait(280)
    const branches = readBranches(); const existing = branches.filter(branch => branch.briefId === briefId)
    if (existing.length) return structuredClone(existing)
    const created = drafts.map(draft => ({ ...draft, id: crypto.randomUUID(), briefId, votes: [], selected: false, decisionNote: '', createdAt: new Date().toISOString() }))
    localStorage.setItem(BRANCH_KEY, JSON.stringify([...created, ...branches]))
    return structuredClone(created)
  },
  async saveBriefCoverage(briefId: string, branchId: string, reviewer: string, entries: BriefCoverageEntry[], expectedSignature: string): Promise<ConceptBranch[]> {
    await wait(180)
    const brief = readBriefs().find(item => item.id === briefId)
    const branches = readBranches()
    const branch = branches.find(item => item.id === branchId && item.briefId === briefId)
    if (!brief || !branch) throw new Error('Brief veya konsept bulunamadı.')
    if (reviewer.trim().length < 2) throw new Error('İnceleyen kişi belirtilmeli.')
    const error = validateBriefCoverage(entries, brief, brief.brandMemory)
    if (error) throw new Error(error)
    const signature = briefCoverageSignature(brief, branch, brief.brandMemory)
    if (signature !== expectedSignature) throw new Error('Konsept değişti. Güncel brief ile tekrar incele.')
    const briefCoverage = { reviewer: reviewer.trim(), entries: entries.map(entry => ({ ...entry, evidence: entry.evidence.trim() })), signature, reviewedAt: new Date().toISOString() }
    const next = branches.map(item => item.id === branchId && item.briefId === briefId ? { ...item, briefCoverage } : item)
    localStorage.setItem(BRANCH_KEY, JSON.stringify(next))
    return structuredClone(next.filter(item => item.briefId === briefId))
  },
  async forkConceptBranch(briefId: string, branchId: string, draft: ConceptForkDraft): Promise<ConceptBranch[]> {
    await wait(200)
    const branches = readBranches()
    const parent = branches.find(item => item.id === branchId && item.briefId === briefId)
    if (!parent) throw new Error('Kaynak fikir kolu bulunamadı.')
    const siblings = branches.filter(item => item.briefId === briefId)
    const error = validateConceptFork(parent, draft, siblings)
    if (error) throw new Error(error)
    const branch: ConceptBranch = {
      id: crypto.randomUUID(), briefId, angle: parent.angle, title: draft.title.trim(),
      concept: draft.concept.trim(), visual: draft.visual.trim(), votes: [], selected: false, decisionNote: '',
      createdAt: new Date().toISOString(), fork: { parentId: parent.id, constraint: draft.constraint, rationale: draft.rationale.trim() }
    }
    localStorage.setItem(BRANCH_KEY, JSON.stringify([branch, ...branches]))
    return structuredClone([branch, ...siblings])
  },
  async refineConceptBranch(briefId: string, branchId: string, input: { concept: string; visual: string }): Promise<ConceptBranch[]> {
    await wait(180)
    const branches = readBranches()
    const branch = branches.find(item => item.id === branchId && item.briefId === briefId)
    if (!branch) throw new Error('Fikir kolu bulunamadı.')
    const error = validateConceptRefinement({ title: branch.title, ...input })
    if (error) throw new Error(error)
    const concept = input.concept.trim(); const visual = input.visual.trim()
    if (branch.concept === concept && branch.visual === visual) return structuredClone(branches.filter(item => item.briefId === briefId))
    const next = branches.map(item => item.id === branchId && item.briefId === briefId
      ? { ...item, concept, visual, votes: [], assessments: [], selected: false, decisionNote: '', decidedAt: undefined } : item)
    localStorage.setItem(BRANCH_KEY, JSON.stringify(next))
    return structuredClone(next.filter(item => item.briefId === briefId))
  },
  async voteConceptBranch(briefId: string, branchId: string, memberId: string): Promise<ConceptBranch[]> {
    await wait(180)
    const branches = readBranches(); const branch = branches.find(item => item.id === branchId && item.briefId === briefId)
    if (!branch) throw new Error('Fikir kolu bulunamadı.')
    const next = branches.map(item => item.id === branchId ? { ...item, votes: toggleConceptVote(item.votes, memberId) } : item)
    localStorage.setItem(BRANCH_KEY, JSON.stringify(next))
    return structuredClone(next.filter(item => item.briefId === briefId))
  },
  async decideConceptBranch(briefId: string, branchId: string, rationale: string): Promise<ConceptBranch[]> {
    await wait(220)
    const current = readBranches().filter(branch => branch.briefId === briefId)
    const next = chooseConceptBranch(current, branchId, rationale)
    const all = readBranches().filter(branch => branch.briefId !== briefId)
    localStorage.setItem(BRANCH_KEY, JSON.stringify([...next, ...all]))
    return structuredClone(next)
  },
  async assessConceptBranch(briefId: string, branchId: string, reviewer: string, scores: AssessmentScores, note: string): Promise<ConceptBranch[]> {
    await wait(180)
    const branches = readBranches()
    if (!branches.some(branch => branch.id === branchId && branch.briefId === briefId)) throw new Error('Fikir kolu bulunamadı.')
    const next = branches.map(branch => branch.id === branchId && branch.briefId === briefId ? { ...branch, assessments: upsertConceptAssessment(branch.assessments ?? [], reviewer, scores, note) } : branch)
    localStorage.setItem(BRANCH_KEY, JSON.stringify(next))
    return structuredClone(next.filter(branch => branch.briefId === briefId))
  },
  async getProjects(): Promise<Project[]> { await wait(); const projects = read(); let changed = false; projects.forEach(project => { if (applyDuePriorityAutomation(project)) changed = true }); if (changed) write(projects); return structuredClone(projects) },
  async getProject(id: string): Promise<Project | undefined> { await wait(220); const projects = read(); const project = projects.find(item => item.id === id); if (project && applyDuePriorityAutomation(project)) write(projects); return structuredClone(project) },
  async createProject(input: Omit<Project, 'id' | 'tasks' | 'updatedAt'>): Promise<Project> {
    await wait(450)
    const project: Project = { ...input, id: crypto.randomUUID(), tasks: [], updatedAt: new Date().toISOString() }
    write([project, ...read()]); return structuredClone(project)
  },
  async saveAssetRecipe(projectId: string, recipe: AssetRecipe, expectedSignature: string): Promise<Project> {
    await wait(200)
    const projects = read()
    const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    if (assetRecipeSignature(project.assetRecipe) !== expectedSignature) throw new Error('Görsel reçetesi değişti. Güncel kaydı yeniden yükle.')
    if (!validateAssetRecipe(recipe)) throw new Error('Görsel reçetesi geçersiz.')
    const at = new Date().toISOString()
    project.assetHistory = archiveAssetRecipe(project.assetHistory, project.assetRecipe, recipe, crypto.randomUUID(), at)
    project.assetRecipe = structuredClone(recipe)
    project.updatedAt = at
    write(projects)
    return structuredClone(project)
  },
  async saveDeliveryManifest(projectId: string, manifest: DeliveryManifest, expectedSignature: string): Promise<Project> {
    await wait(200)
    const projects = read()
    const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    if (manifestSignature(project.deliveryManifest) !== expectedSignature) throw new Error('Teslim manifesti değişti. Güncel kaydı yeniden yükle.')
    if (!validateDeliveryManifest(manifest)) throw new Error('Teslim manifesti geçersiz.')
    if (project.deliveryManifest) project.deliveryHistory = [project.deliveryManifest, ...(project.deliveryHistory ?? [])].slice(0, maxDeliveryHistory)
    project.deliveryManifest = structuredClone({ ...manifest, label: manifest.label.trim() })
    project.updatedAt = new Date().toISOString()
    write(projects)
    return structuredClone(project)
  },
  async saveProjectStoryboard(projectId: string, scenes: StoryboardScene[], expectedSignature: string): Promise<Project> {
    await wait(200)
    const projects = read()
    const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    if (storyboardSignature(project.storyboard) !== expectedSignature) throw new Error('Storyboard değişti. Güncel kaydı yükleyip tekrar dene.')
    const error = validateStoryboard(scenes)
    if (error) throw new Error(error)
    const next = scenes.map(scene => ({ ...scene, title: scene.title.trim(), visual: scene.visual.trim(), narration: scene.narration.trim(), imageUrl: scene.imageUrl?.trim() || undefined }))
    if (storyboardSignature(project.storyboard) !== storyboardSignature(next)) {
      project.storyboardHistory = archiveStoryboard(project.storyboardHistory, project.storyboard ?? [], crypto.randomUUID(), new Date().toISOString())
    }
    project.storyboard = next
    project.updatedAt = new Date().toISOString()
    write(projects)
    return structuredClone(project)
  },
  async updateProject(projectId: string, changes: Partial<Omit<Project, 'id' | 'tasks' | 'updatedAt'>>): Promise<Project> {
    await wait(350)
    const projects = read(); const index = projects.findIndex(item => item.id === projectId)
    if (index < 0) throw new Error('Proje bulunamadı.')
    projects[index] = { ...projects[index], ...changes, updatedAt: new Date().toISOString() }
    write(projects); return structuredClone(projects[index])
  },
  async applyDeliveryScenario(projectId: string, rootId: string, delay: number, expectedSignature: string): Promise<Project> {
    await wait(220)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    if (scenarioSignature(project) !== expectedSignature) throw new Error('Görev planı değişti. Senaryoyu yeniden hesapla.')
    const scenario = buildDeliveryScenario(project, rootId, delay)
    const changes = new Map(scenario.changes.map(change => [change.taskId, change]))
    const historyTasks: ScenarioHistory['tasks'] = project.tasks.filter(task => changes.has(task.id)).map(task => {
      const change = changes.get(task.id)!
      return { taskId: task.id, title: task.title, before: scheduleDates(task), after: { due: change.after, startDate: change.startDate, remindAt: change.remindAt } }
    })
    project.tasks = project.tasks.map(task => {
      const change = changes.get(task.id)
      return change ? { ...task, due: change.after, startDate: change.startDate, remindAt: change.remindAt, activity: [...(task.activity ?? []), taskActivity(`Teslim senaryosu: ${change.before} → ${change.after}`)] } : task
    })
    const at = new Date().toISOString()
    const entry: ScenarioHistory = { id: crypto.randomUUID(), rootTitle: project.tasks.find(task => task.id === rootId)!.title, delay, appliedAt: at, signatureAfter: scenarioSignature(project), tasks: historyTasks }
    project.scenarioHistory = [entry, ...(project.scenarioHistory ?? [])].slice(0, 5)
    project.updatedAt = at; write(projects); return structuredClone(project)
  },
  async undoDeliveryScenario(projectId: string, historyId: string): Promise<Project> {
    await wait(220)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const entry = latestActiveScenario(project.scenarioHistory)
    if (!entry || entry.id !== historyId) throw new Error('Yalnızca son uygulanan senaryo geri alınabilir.')
    if (scenarioSignature(project) !== entry.signatureAfter) throw new Error('Görev planı değiştiği için senaryo geri alınamıyor.')
    const dates = new Map(entry.tasks.map(task => [task.taskId, task.before]))
    if (dates.size !== entry.tasks.length || [...dates.keys()].some(id => !project.tasks.some(task => task.id === id))) throw new Error('Senaryo görevleri bulunamadı.')
    project.tasks = project.tasks.map(task => {
      const previous = dates.get(task.id)
      return previous ? { ...task, due: previous.due, startDate: previous.startDate, remindAt: previous.remindAt, activity: [...(task.activity ?? []), taskActivity('Teslim senaryosu geri alındı')] } : task
    })
    const at = new Date().toISOString()
    project.scenarioHistory = (project.scenarioHistory ?? []).map(item => item.id === historyId ? { ...item, revertedAt: at } : item)
    project.updatedAt = at; write(projects); return structuredClone(project)
  },
  async createCreativeExperiment(projectId: string, plan: ExperimentPlan): Promise<CreativeExperiment> {
    await wait(200)
    const error = validateExperimentPlan(plan); if (error) throw new Error(error)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const at = new Date().toISOString()
    const experiment: CreativeExperiment = { ...plan, title: plan.title.trim(), hypothesis: plan.hypothesis.trim(), metric: plan.metric.trim(), variantA: plan.variantA.trim(), variantB: plan.variantB.trim(), id: crypto.randomUUID(), createdAt: at, updatedAt: at }
    project.creativeExperiments = [experiment, ...(project.creativeExperiments ?? [])]; project.updatedAt = at
    write(projects); return structuredClone(experiment)
  },
  async saveCreativeExperimentResult(projectId: string, experimentId: string, result: ExperimentResult): Promise<CreativeExperiment> {
    await wait(200)
    const error = validateExperimentResult(result); if (error) throw new Error(error)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    const experiment = project?.creativeExperiments?.find(item => item.id === experimentId)
    if (!project || !experiment) throw new Error('Deneme bulunamadı.')
    experiment.result = { ...result, observation: result.observation.trim() }; experiment.updatedAt = new Date().toISOString(); project.updatedAt = experiment.updatedAt
    write(projects); return structuredClone(experiment)
  },
  async deleteProjectCustomField(projectId: string, fieldId: string): Promise<Project> {
    await wait(180)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    if (!(project.customFields ?? []).some(field => field.id === fieldId)) throw new Error('Özel alan bulunamadı.')
    project.customFields = (project.customFields ?? []).filter(field => field.id !== fieldId)
    project.tasks = project.tasks.map(task => { const customFieldValues = { ...(task.customFieldValues ?? {}) }; delete customFieldValues[fieldId]; return { ...task, customFieldValues } })
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async deleteProject(projectId: string): Promise<void> {
    await wait(400)
    const projects = read(); const next = projects.filter(project => project.id !== projectId)
    if (next.length === projects.length) throw new Error('Proje bulunamadı.')
    write(next)
  },
  async updateTask(projectId: string, taskId: string, status: Project['tasks'][number]['status']): Promise<Project> {
    await wait(280)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const current = project.tasks.find(task => task.id === taskId)
    if (!current) throw new Error('Görev bulunamadı.')
    assertTaskDependencies(project, taskId, current.dependsOn, status)
    const updated = completeChecklistOnDone(project, { ...current, status })
    project.tasks = project.tasks.map(task => task.id === taskId ? updated : task)
    scheduleRecurringFollowUp(project, current, updated)
    applyDuePriorityAutomation(project)
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async createVisualFeedbackTask(projectId: string, variantId: string, pointId: string, fingerprint: string, assignee: string, due: string): Promise<Project> {
    await wait(250)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const task = buildVisualFeedbackTask(project, variantId, pointId, fingerprint, assignee, due)
    project.tasks.push({ ...task, id: crypto.randomUUID(), activity: [taskActivity('Görsel geri bildiriminden görev oluşturuldu')] })
    applyDuePriorityAutomation(project)
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async createTask(projectId: string, input: Omit<Task, 'id'>): Promise<Project> {
    await wait(350)
    if (input.startDate && input.startDate > input.due) throw new Error('Başlangıç tarihi teslim tarihinden sonra olamaz.')
    assertEstimateHours(input.estimateHours)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    assertTaskDependencies(project, undefined, input.dependsOn, input.status)
    project.tasks.push(completeChecklistOnDone(project, { ...input, id: crypto.randomUUID(), activity: [...(input.activity??[]), taskActivity('Görev oluşturuldu')] }))
    applyDuePriorityAutomation(project)
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async createTasks(projectId: string, inputs: Array<Omit<Task, 'id'> & { id?: string }>): Promise<Project> {
    await wait(Math.min(900, 240 + inputs.length * 18))
    if (!inputs.length || inputs.length > 30) throw new Error('Bir seferde 1–30 görev eklenebilir.')
    if (inputs.some(input => input.title.trim().length < 3 || input.title.trim().length > 100)) throw new Error('Görev adları 3–100 karakter arasında olmalı.')
    if (inputs.some(input => input.startDate && input.startDate > input.due)) throw new Error('Başlangıç tarihi teslim tarihinden sonra olamaz.')
    inputs.forEach(input => assertEstimateHours(input.estimateHours))
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const prepared = inputs.map(input => ({ ...input, title: input.title.trim(), id: input.id ?? crypto.randomUUID() }))
    const allIds = [...project.tasks.map(task => task.id), ...prepared.map(task => task.id)]
    if (new Set(allIds).size !== allIds.length) throw new Error('Görev kimlikleri benzersiz olmalı.')
    const validationProject = { ...project, tasks: [...project.tasks, ...prepared] }
    for (const task of prepared) assertTaskDependencies(validationProject, task.id, task.dependsOn, task.status)
    project.tasks.push(...prepared.map(input => completeChecklistOnDone(project, { ...input, activity: [...(input.activity ?? []), taskActivity('Görev oluşturuldu')] })))
    applyDuePriorityAutomation(project)
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async editTask(projectId: string, taskId: string, input: Partial<Omit<Task, 'id'>>): Promise<Project> {
    await wait(300)
    assertEstimateHours(input.estimateHours)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const currentTask = project.tasks.find(task => task.id === taskId)
    if (!currentTask) throw new Error('Görev bulunamadı.')
    assertTaskDependencies(project, taskId, input.dependsOn ?? currentTask.dependsOn, input.status ?? currentTask.status)
    const startDate = input.startDate === undefined ? currentTask.startDate : input.startDate
    const due = input.due ?? currentTask.due
    if (startDate && startDate > due) throw new Error('Başlangıç tarihi teslim tarihinden sonra olamaz.')
    const updated = completeChecklistOnDone(project, { ...currentTask, ...input, activity: [...(currentTask.activity??[]), taskActivity(input.remindAt!==currentTask.remindAt?'Hatırlatıcı güncellendi':'Görev güncellendi')] })
    project.tasks = project.tasks.map(task => task.id === taskId ? updated : task)
    scheduleRecurringFollowUp(project, currentTask, updated)
    applyDuePriorityAutomation(project)
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async updateTaskAndConvertSubtasks(projectId: string, taskId: string, input: Omit<Task, 'id'>, convertedItems: Subtask[]): Promise<Project> {
    await wait(280)
    if (!convertedItems.length || convertedItems.length > 8) throw new Error('Dönüştürülecek adım sayısı geçersiz.')
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const currentTask = project.tasks.find(task => task.id === taskId)
    if (!currentTask) throw new Error('Görev bulunamadı.')
    assertTaskDependencies(project, taskId, input.dependsOn, input.status)
    const ids = convertedItems.map(item => item.id)
    if (new Set(ids).size !== ids.length || ids.some(id => !currentTask.subtasks?.some(item => item.id === id) || input.subtasks?.some(item => item.id === id))) throw new Error('Dönüştürülecek adımlar artık bu kartta bulunmuyor.')
    const startDate = input.startDate
    if (startDate && startDate > input.due) throw new Error('Başlangıç tarihi teslim tarihinden sonra olamaz.')
    const updated = completeChecklistOnDone(project, { ...currentTask, ...input, activity: [...(currentTask.activity ?? []), taskActivity('Görev güncellendi'), ...convertedItems.map(() => taskActivity('Kontrol listesi adımı karta dönüştürüldü'))] })
    project.tasks = project.tasks.map(task => task.id === taskId ? updated : task)
    scheduleRecurringFollowUp(project, currentTask, updated)
    project.tasks.push(...convertedItems.map(item => ({ id: crypto.randomUUID(), title: item.title, status: 'Yapılacak' as const, assignee: item.assignee ?? input.assignee, due: item.due ?? input.due, priority: 'Orta' as const, labels: [], subtasks: [], cover: 'none' as const, activity: [taskActivity('Kontrol listesi adımından oluşturuldu')] })))
    applyDuePriorityAutomation(project)
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async addTaskComment(projectId: string, taskId: string, text: string, mentions: string[] = []): Promise<{ project: Project; comment: TaskComment }> {
    await wait(180)
    const value = text.trim()
    if (value.length < 2) throw new Error('Yorum en az 2 karakter olmalı.')
    if (value.length > 600) throw new Error('Yorum en fazla 600 karakter olabilir.')
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const task = project.tasks.find(item => item.id === taskId)
    if (!task) throw new Error('Görev bulunamadı.')
    if ((task.comments ?? []).length >= 100) throw new Error('Bir karta en fazla 100 yorum eklenebilir.')
    let author = 'Ekip üyesi'; let authorEmail: string | undefined
    try { const user = JSON.parse(sessionStorage.getItem('piksel-studio-user') || '{}'); author = user.name || author; authorEmail = typeof user.email === 'string' ? user.email.toLowerCase() : undefined } catch { /* Keep a generic author when no session profile is stored. */ }
    const validMentions = [...new Set(mentions.map(email => email.trim().toLowerCase()).filter(email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))].slice(0, 10)
    const comment: TaskComment = { id: crypto.randomUUID(), text: value, author, authorEmail, mentions: validMentions, createdAt: new Date().toISOString() }
    task.comments = [...(task.comments ?? []), comment]
    task.activity = [...(task.activity ?? []), taskActivity('Karta yorum eklendi')]
    project.updatedAt = new Date().toISOString(); write(projects)
    return { project: structuredClone(project), comment: structuredClone(comment) }
  },
  async toggleTaskWatch(projectId: string, taskId: string): Promise<{ project: Project; watchers: string[]; isWatching: boolean }> {
    await wait(180)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const task = project.tasks.find(item => item.id === taskId)
    if (!task) throw new Error('Görev bulunamadı.')
    let identity = 'demo@piksel.studio'
    try { identity = JSON.parse(sessionStorage.getItem('piksel-studio-user') || '{}').email || identity } catch { /* Use the demo identity when no session profile is stored. */ }
    const watchers = new Set(task.watchers ?? [])
    const isWatching = !watchers.has(identity)
    if (isWatching) watchers.add(identity); else watchers.delete(identity)
    task.watchers = [...watchers]
    task.activity = [...(task.activity ?? []), taskActivity(isWatching ? 'Kart takibi başlatıldı' : 'Kart takibi bırakıldı')]
    project.updatedAt = new Date().toISOString(); write(projects)
    return { project: structuredClone(project), watchers: [...task.watchers], isWatching }
  },
  async toggleTaskVote(projectId: string, taskId: string, voterEmail: string): Promise<{ project: Project; hasVoted: boolean; votes: number }> {
    await wait(160)
    const identity = voterEmail.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity)) throw new Error('Oy vermek için geçerli bir hesap gerekli.')
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const task = project.tasks.find(item => item.id === taskId)
    if (!task) throw new Error('Görev bulunamadı.')
    const voters = new Set((task.votes ?? []).map(email => email.toLowerCase()))
    const hasVoted = !voters.has(identity)
    if (hasVoted) voters.add(identity); else voters.delete(identity)
    task.votes = [...voters]
    task.activity = [...(task.activity ?? []), taskActivity(hasVoted ? 'Karta oy verildi' : 'Kart oyu geri alındı')]
    project.updatedAt = new Date().toISOString(); write(projects)
    return { project: structuredClone(project), hasVoted, votes: task.votes.length }
  },
  async moveTask(projectId: string, taskId: string, status: TaskStatus, beforeTaskId?: string): Promise<Project> {
    await wait(220)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const task = project.tasks.find(item => item.id === taskId)
    if (!task) throw new Error('Görev bulunamadı.')
    assertTaskDependencies(project, taskId, task.dependsOn, status)
    if (beforeTaskId === taskId) return structuredClone(project)
    const target = beforeTaskId ? project.tasks.find(item => item.id === beforeTaskId) : undefined
    if (beforeTaskId && (!target || target.status !== status)) throw new Error('Hedef görev bulunamadı.')
    const changedColumn = task.status !== status
    const updatedTask = completeChecklistOnDone(project, { ...task, status, activity: [...(task.activity??[]), taskActivity(changedColumn ? `Durum “${status}” olarak değiştirildi` : 'Kart sırası güncellendi')] })
    const reordered = project.tasks.filter(item => item.id !== taskId)
    let insertAt: number
    if (beforeTaskId) insertAt = reordered.findIndex(item => item.id === beforeTaskId)
    else {
      let lastInColumn = -1
      reordered.forEach((item,index) => { if (item.status === status) lastInColumn = index })
      insertAt = lastInColumn + 1
    }
    reordered.splice(insertAt, 0, updatedTask)
    project.tasks = reordered
    if (changedColumn) scheduleRecurringFollowUp(project, task, updatedTask)
    applyDuePriorityAutomation(project)
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async moveTasks(projectId: string, taskIds: string[], status: TaskStatus): Promise<Project> {
    await wait(240)
    const ids = [...new Set(taskIds)]
    if (!ids.length || ids.length > 100 || ids.length !== taskIds.length) throw new Error('Toplu taşıma için seçilen görevler geçersiz.')
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const selected = project.tasks.filter(task => ids.includes(task.id))
    if (selected.length !== ids.length) throw new Error('Seçilen görevlerden bazıları artık panoda yok. Pano yenilenip tekrar denensin.')
    for (const task of selected) assertTaskDependencies(project, task.id, task.dependsOn)
    if (status === 'Tamamlandı') {
      const selectedIds = new Set(ids)
      const blockers = selected.flatMap(task => (task.dependsOn ?? []).map(id => project.tasks.find(item => item.id === id)).filter((dependency): dependency is Task => Boolean(dependency && dependency.status !== 'Tamamlandı' && !selectedIds.has(dependency.id))))
      if (blockers.length) throw new Error(`Önce seçili olmayan “${blockers[0].title}” ön koşul görevini tamamla.`)
    }
    project.tasks = project.tasks.map(task => ids.includes(task.id) ? completeChecklistOnDone(project, { ...task, status, activity: [...(task.activity ?? []), taskActivity(`Toplu işlem: Durum “${status}” olarak değiştirildi`)] }) : task)
    if (status === 'Tamamlandı') for (const previous of selected) scheduleRecurringFollowUp(project, previous, project.tasks.find(task => task.id === previous.id)!)
    applyDuePriorityAutomation(project)
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async deleteTask(projectId: string, taskId: string): Promise<Project> {
    await wait(320)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    project.tasks = project.tasks.filter(task => task.id !== taskId).map(task => task.dependsOn?.includes(taskId) ? { ...task, dependsOn: task.dependsOn.filter(id => id !== taskId) } : task)
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async archiveTask(projectId: string, taskId: string): Promise<Project> {
    await wait(220)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const taskIndex = project.tasks.findIndex(task => task.id === taskId)
    if (taskIndex < 0) throw new Error('Görev bulunamadı.')
    const [task] = project.tasks.splice(taskIndex, 1)
    project.tasks = project.tasks.map(item => item.dependsOn?.includes(taskId) ? { ...item, dependsOn: item.dependsOn.filter(id => id !== taskId) } : item)
    project.archivedTasks = [...(project.archivedTasks ?? []), { ...task, archivedAt: new Date().toISOString(), activity: [...(task.activity ?? []), taskActivity('Görev arşivlendi')] }]
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
  async restoreArchivedTask(projectId: string, taskId: string): Promise<Project> {
    await wait(220)
    const projects = read(); const project = projects.find(item => item.id === projectId)
    if (!project) throw new Error('Proje bulunamadı.')
    const task = (project.archivedTasks ?? []).find(item => item.id === taskId)
    if (!task) throw new Error('Arşivlenmiş görev bulunamadı.')
    const { archivedAt: _archivedAt, ...restoredTask } = task
    project.tasks.push({ ...restoredTask, activity: [...(restoredTask.activity ?? []), taskActivity('Görev arşivden geri yüklendi')] })
    project.archivedTasks = (project.archivedTasks ?? []).filter(item => item.id !== taskId)
    applyDuePriorityAutomation(project)
    project.updatedAt = new Date().toISOString(); write(projects); return structuredClone(project)
  },
}
