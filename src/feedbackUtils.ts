import type { TaskPriority } from './types'

export type FeedbackKind = 'Revizyon' | 'Soru' | 'Onay' | 'Risk'
export type FeedbackStatus = 'Yeni' | 'Karara bağlandı' | 'Göreve aktarıldı'

export type FeedbackEntry = {
  id: string
  projectId: string
  quote: string
  kind: FeedbackKind
  nextStep: string
  priority: TaskPriority
  status: FeedbackStatus
  createdAt: string
  taskId?: string
}

export type FeedbackDraft = Omit<FeedbackEntry, 'id' | 'status' | 'createdAt' | 'taskId'>

export function validateFeedback(draft: Pick<FeedbackDraft, 'quote' | 'nextStep' | 'kind'>): string | null {
  if (draft.quote.trim().length < 8) return 'Geri bildirim en az 8 karakter olmalı.'
  if (draft.quote.trim().length > 500) return 'Geri bildirim en fazla 500 karakter olabilir.'
  if (draft.nextStep.trim().length < 4) return draft.kind === 'Onay' ? 'Karar notu en az 4 karakter olmalı.' : 'Atılacak adım en az 4 karakter olmalı.'
  if (draft.nextStep.trim().length > 180) return 'Atılacak adım en fazla 180 karakter olabilir.'
  return null
}

export function feedbackTaskTitle(entry: Pick<FeedbackEntry, 'kind' | 'nextStep'>): string {
  const prefix = entry.kind === 'Risk' ? 'Risk incelemesi' : entry.kind === 'Soru' ? 'Geri bildirimi yanıtla' : 'Revizyon'
  return `${prefix}: ${entry.nextStep.trim()}`.slice(0, 90)
}

export function localDateAfter(days: number, now = new Date()): string {
  const date = new Date(now)
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
