export type ReviewStatus = 'Taslak' | 'İncelemede' | 'Onaylandı' | 'Revizyon istendi'
export type ReviewActivity = { id: string; from: ReviewStatus | null; to: ReviewStatus; note: string; at: string }
export type ReviewRound = { id: string; projectId: string; title: string; deliverableUrl: string; dueDate: string; status: ReviewStatus; note: string; createdAt: string; updatedAt: string; activity: ReviewActivity[] }
export type ReviewRoundDraft = Pick<ReviewRound, 'projectId' | 'title' | 'deliverableUrl' | 'dueDate'>

export const reviewStatuses: ReviewStatus[] = ['Taslak', 'İncelemede', 'Onaylandı', 'Revizyon istendi']

export function validateReviewRound(draft: ReviewRoundDraft, now = new Date()): string | null {
  const title = draft.title.trim()
  if (title.length < 4) return 'İnceleme başlığı en az 4 karakter olmalı.'
  if (title.length > 90) return 'İnceleme başlığı en fazla 90 karakter olabilir.'
  const due = new Date(`${draft.dueDate}T23:59:59`)
  if (!draft.dueDate || !Number.isFinite(due.getTime())) return 'Geçerli bir son tarih seç.'
  if (due.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) return 'Son tarih geçmiş bir gün olamaz.'
  const url = draft.deliverableUrl.trim()
  if (url) {
    try { const parsed = new URL(url); if (!['http:', 'https:'].includes(parsed.protocol)) return 'Teslim bağlantısı http veya https ile başlamalı.' }
    catch { return 'Teslim bağlantısı geçerli bir URL olmalı.' }
  }
  return null
}

export function validateReviewDecision(status: ReviewStatus, note: string, deliverableUrl: string): string | null {
  if (status === 'İncelemede' && !deliverableUrl.trim()) return 'İnceleme turunu başlatmadan önce teslim bağlantısını ekle.'
  if (status === 'Revizyon istendi' && note.trim().length < 8) return 'Revizyon notu en az 8 karakter olmalı.'
  if (note.trim().length > 500) return 'Karar notu en fazla 500 karakter olabilir.'
  return null
}

export function isReviewTransitionAllowed(from: ReviewStatus, to: ReviewStatus): boolean {
  if (from === to) return false
  if (from === 'Taslak') return to === 'İncelemede'
  if (from === 'İncelemede') return to === 'Onaylandı' || to === 'Revizyon istendi'
  if (from === 'Revizyon istendi') return to === 'İncelemede'
  return false
}

export function reviewDueLabel(value: string, now = new Date()): { label: string; urgency: 'late' | 'soon' | 'normal' } {
  const due = new Date(`${value}T00:00:00`)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const diff = Math.ceil((due.getTime() - today) / 86400000)
  if (diff < 0) return { label: `${Math.abs(diff)} gün gecikti`, urgency: 'late' }
  if (diff <= 2) return { label: diff === 0 ? 'Bugün' : `${diff} gün kaldı`, urgency: 'soon' }
  return { label: `${diff} gün kaldı`, urgency: 'normal' }
}
