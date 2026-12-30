import type { Project, ProjectDecision } from './types'
import type { FeedbackEntry } from './feedbackUtils'
import type { ReviewRound } from './reviewUtils'
import { localDateKey, taskDueState } from './taskUtils'

export type FocusReason = 'overdue' | 'unblock' | 'missing-dependency' | 'revision' | 'feedback' | 'decision' | 'today' | 'review' | 'urgent' | 'soon' | 'open'
export type FocusAction = {
  id: string; kind: 'task' | 'review' | 'feedback' | 'decision'; title: string; reason: FocusReason
  rank: number; href: string; due?: string; related: string[]
}

export function buildProjectFocus(input: { project: Project; decisions: ProjectDecision[]; reviews: ReviewRound[]; feedback: FeedbackEntry[]; today?: string }): FocusAction[] {
  const { project, decisions, reviews, feedback, today = localDateKey(new Date()) } = input
  const actions: FocusAction[] = []
  const tasks = new Map(project.tasks.map(task => [task.id, task]))
  const blockedBy = new Map<string, string[]>()
  for (const task of project.tasks.filter(item => item.status !== 'Tamamlandı')) {
    const blockers = (task.dependsOn ?? []).filter(id => tasks.get(id)?.status !== 'Tamamlandı')
    for (const id of blockers) blockedBy.set(id, [...(blockedBy.get(id) ?? []), task.title])
    if (blockers.some(id => !tasks.has(id))) actions.push({
      id: `missing:${task.id}`, kind: 'task', title: task.title, reason: 'missing-dependency', rank: 1,
      href: `/projects/${encodeURIComponent(project.id)}/board?task=${encodeURIComponent(task.id)}`, due: task.due, related: []
    })
  }
  for (const task of project.tasks.filter(item => item.status !== 'Tamamlandı')) {
    if ((task.dependsOn ?? []).some(id => tasks.get(id)?.status !== 'Tamamlandı')) continue
    const due = taskDueState(task.due, today)
    const related = blockedBy.get(task.id) ?? []
    const reason: FocusReason = due === 'overdue' ? 'overdue' : related.length ? 'unblock' : due === 'today' ? 'today' : task.priority === 'Acil' ? 'urgent' : due === 'soon' ? 'soon' : 'open'
    const rank = ({ overdue: 0, unblock: 1, today: 4, urgent: 5, soon: 7, open: 9 } as Partial<Record<FocusReason, number>>)[reason] ?? 9
    actions.push({ id: `task:${task.id}`, kind: 'task', title: task.title, reason, rank,
      href: `/projects/${encodeURIComponent(project.id)}/board?task=${encodeURIComponent(task.id)}`, due: task.due, related })
  }
  for (const review of reviews.filter(item => item.projectId === project.id)) {
    if (review.status !== 'Revizyon istendi' && review.status !== 'İncelemede') continue
    const due = taskDueState(review.dueDate, today)
    const revision = review.status === 'Revizyon istendi'
    actions.push({ id: `review:${review.id}`, kind: 'review', title: review.title,
      reason: revision ? 'revision' : 'review', rank: due === 'overdue' ? 0 : revision ? 2 : due === 'today' ? 3 : 6,
      href: `/reviews?project=${encodeURIComponent(project.id)}`, due: review.dueDate, related: [] })
  }
  for (const item of feedback.filter(item => item.projectId === project.id && item.status === 'Yeni' && !item.taskId)) {
    actions.push({ id: `feedback:${item.id}`, kind: 'feedback', title: item.quote, reason: 'feedback',
      rank: item.kind === 'Risk' || item.priority === 'Acil' ? 2 : 6, href: `/feedback-studio?project=${encodeURIComponent(project.id)}`, related: [] })
  }
  for (const decision of decisions.filter(item => item.projectId === project.id && item.status === 'Değerlendiriliyor')) {
    actions.push({ id: `decision:${decision.id}`, kind: 'decision', title: decision.title, reason: 'decision', rank: 3,
      href: `/projects/${encodeURIComponent(project.id)}/decisions`, related: [] })
  }
  return actions.sort((a, b) => a.rank - b.rank || (a.due ?? '9999').localeCompare(b.due ?? '9999') || a.id.localeCompare(b.id))
}
