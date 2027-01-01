import type { CreativeExperiment } from './creativeExperiment'
import type { ScenarioHistory } from './deliveryScenario'
import type { StoryboardScene } from './storyboard'
import type { StoryboardVersion } from './storyboardHistory'
import type { DeliveryManifest } from './deliveryManifest'
import type { AssetRecipe } from './assetStudio'
import type { AssetVersion } from './assetHistory'

export type ProjectStatus = 'Devam ediyor' | 'Planlama' | 'Tamamlandı'
export type TaskStatus = 'Yapılacak' | 'Devam ediyor' | 'Tamamlandı'
export type TaskPriority = 'Düşük' | 'Orta' | 'Yüksek' | 'Acil'
export type TaskLabel = 'Tasarım' | 'İçerik' | 'Geliştirme' | 'İnceleme'
export type Subtask = { id: string; title: string; completed: boolean; assignee?: string; due?: string }
export type TaskActivity = { id: string; action: string; actor: string; at: string }
export type BoardCustomFieldType = 'Metin' | 'Sayı' | 'Tarih' | 'Onay kutusu' | 'Açılır liste'
export type BoardCustomField = { id: string; name: string; type: BoardCustomFieldType; options?: string[]; showOnCard: boolean }
export type BoardAutomationSettings = { elevateDuePriority: boolean; daysBeforeDue: 1 | 2 | 3 | 5; completeChecklistOnDone: boolean }
export type TaskCover = 'none' | 'sage' | 'terracotta' | 'ocean' | 'orchid' | 'midnight'
export type TaskRecurrence = 'weekly' | 'biweekly' | 'monthly'
export type TaskAttachment = { id: string; title: string; url: string; addedAt: string }
export type TaskComment = { id: string; text: string; author: string; authorEmail?: string; mentions?: string[]; createdAt: string }
export type TaskTemplate = { id: string; name: string; title: string; description?: string; assignee: string; priority?: TaskPriority; labels: TaskLabel[]; subtasks: Array<Pick<Subtask, 'title'|'assignee'>>; customFieldValues?: Record<string, string | number | boolean>; cover?: TaskCover; recurrence?: TaskRecurrence }
export type Project = {
  id: string
  name: string
  client: string
  description: string
  category: string
  color: string
  deadline: string
  status: ProjectStatus
  tasks: Task[]
  creativeExperiments?: CreativeExperiment[]
  storyboard?: StoryboardScene[]
  storyboardHistory?: StoryboardVersion[]
  deliveryManifest?: DeliveryManifest
  deliveryHistory?: DeliveryManifest[]
  assetRecipe?: AssetRecipe
  assetHistory?: AssetVersion[]
  scenarioHistory?: ScenarioHistory[]
  archivedTasks?: Task[]
  customFields?: BoardCustomField[]
  automationSettings?: BoardAutomationSettings
  columnLimits?: Partial<Record<TaskStatus, number>>
  taskTemplates?: TaskTemplate[]
  updatedAt: string
}
export type ProjectCharter = {
  projectId: string
  objective: string
  audience: string
  successMeasure: string
  deliverables: string
  constraints: string
  decisionMaker: string
  updatedAt: string
}
export type ProjectDecisionStatus = 'Değerlendiriliyor' | 'Kabul edildi' | 'Reddedildi'
export type ProjectDecisionKind = 'Kapsam' | 'Yaratıcı yön' | 'Zamanlama' | 'Bütçe'
export type DecisionEvidenceCheckpoint = {
  reviewedAt: string
  entries: Array<{ key: string; label: string; content: string }>
}
export type ProjectDecision = {
  id: string
  projectId: string
  title: string
  kind: ProjectDecisionKind
  context: string
  impact: string
  owner: string
  affectedTaskIds: string[]
  conceptBranchId?: string
  experimentIds?: string[]
  evidenceCheckpoint?: DecisionEvidenceCheckpoint
  status: ProjectDecisionStatus
  createdAt: string
  updatedAt: string
}
export type ProjectRetrospective = {
  projectId: string
  outcomeRating: 1 | 2 | 3 | 4 | 5
  outcomeSummary: string
  wins: string
  friction: string
  lesson: string
  nextExperiment: string
  updatedAt: string
}
export type StudioLearning = {
  projectId: string
  projectName: string
  client: string
  category: string
  color: string
  updatedAt: string
  retrospective: ProjectRetrospective
}
export type TeamCapacity = { initials: string; weeklyHours: number; updatedAt: string }
export type LearningSource = { projectId: string; projectName: string; lesson: string; experiment: string; updatedAt: string }
export type VisualTaskSource = { variantId: string; variantName: string; annotationId: string; sourceHash: string; note: string; x: number; y: number }
export type Task = { id: string; title: string; description?: string; status: TaskStatus; assignee: string; due: string; startDate?: string; archivedAt?: string; priority?: TaskPriority; estimateHours?: number; labels?: TaskLabel[]; subtasks?: Subtask[]; dependsOn?: string[]; votes?: string[]; recurrence?: TaskRecurrence; recurrenceSeriesId?: string; customFieldValues?: Record<string, string | number | boolean>; cover?: TaskCover; attachments?: TaskAttachment[]; comments?: TaskComment[]; watchers?: string[]; remindAt?: string; activity?: TaskActivity[]; learningSource?: LearningSource; visualSource?: VisualTaskSource }
