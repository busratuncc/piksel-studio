import type { SavedCreativeBrief } from './api'
import type { ConceptBranch } from './creativeUtils'
import type { FeedbackEntry } from './feedbackUtils'
import type { ReferenceItem } from './referenceUtils'
import type { Project } from './types'
import type { ReviewRound } from './reviewUtils'

export type TimelineCategory = 'Fikir' | 'Karar' | 'Görsel' | 'Müşteri' | 'İş planı'
export type TimelineEvent = { id: string; category: TimelineCategory; at: string; title: string; detail: string; href: string }

export function buildProjectTimeline(input: { project: Project; briefs: SavedCreativeBrief[]; branches: ConceptBranch[]; references: ReferenceItem[]; feedback: FeedbackEntry[]; reviews?: ReviewRound[] }): TimelineEvent[] {
  const { project, briefs, branches, references, feedback, reviews = [] } = input
  const events: TimelineEvent[] = [
    ...briefs.map(brief => ({ id: `brief:${brief.id}`, category: 'Fikir' as const, at: brief.createdAt, title: 'Yaratıcı brief kaydedildi', detail: `${brief.title} · ${brief.tone} ton · ${brief.goal}`, href: '/idea-studio' })),
    ...branches.filter(branch => branch.decidedAt).map(branch => ({ id: `decision:${branch.id}`, category: 'Karar' as const, at: branch.decidedAt!, title: 'Konsept yönü seçildi', detail: `${branch.title} · ${branch.decisionNote}`, href: '/idea-studio' })),
    ...references.map(reference => ({ id: `reference:${reference.id}`, category: 'Görsel' as const, at: reference.createdAt, title: 'Görsel referans eklendi', detail: `${reference.title} · ${reference.category} · ${reference.reason}`, href: '/reference-board' })),
    ...feedback.map(entry => ({ id: `feedback:${entry.id}`, category: 'Müşteri' as const, at: entry.createdAt, title: `${entry.kind} geri bildirimi kaydedildi`, detail: `“${entry.quote}” · ${entry.status}`, href: '/feedback-studio' })),
    ...reviews.flatMap(round => round.activity.map(activity => ({ id: `review:${round.id}:${activity.id}`, category: 'Müşteri' as const, at: activity.at, title: activity.to === 'Taslak' ? 'Müşteri inceleme turu açıldı' : activity.to === 'İncelemede' ? 'Teslim incelemeye gönderildi' : activity.to === 'Onaylandı' ? 'Teslim müşteri tarafından onaylandı' : 'Revizyon istendi', detail: `${round.title}${activity.note ? ` · ${activity.note}` : ''}`, href: '/reviews' }))),
    ...project.tasks.flatMap(task => (task.activity ?? []).map(activity => ({ id: `task:${task.id}:${activity.id}`, category: 'İş planı' as const, at: activity.at, title: task.title, detail: `${activity.action} · ${activity.actor}`, href: `/projects/${project.id}/board` }))),
  ]
  return events.filter(event => Number.isFinite(new Date(event.at).getTime())).sort((a, b) => b.at.localeCompare(a.at))
}

export function timelineDateLabel(value: string, now = new Date()): string {
  const date = new Date(value)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const daysAgo = Math.round((startOfToday - startOfDate) / 86400000)
  if (daysAgo === 0) return 'Bugün'
  if (daysAgo === 1) return 'Dün'
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}
