import type { AssetVariant, VisualAnnotation } from './assetStudio'
import type { Project, Task } from './types'
import { annotationIsCurrent } from './visualAnnotations'

export function annotationFingerprint(point: VisualAnnotation) {
  return JSON.stringify([point.id, point.x, point.y, point.note, point.resolved, point.signature])
}
export function findVisualTask(project: Project, variantId: string, annotationId: string) {
  const active = project.tasks.find(task => task.visualSource?.variantId === variantId && task.visualSource.annotationId === annotationId)
  if (active) return { task: active, archived: false }
  const archived = project.archivedTasks?.find(task => task.visualSource?.variantId === variantId && task.visualSource.annotationId === annotationId)
  return archived ? { task: archived, archived: true } : null
}
export function validVisualTaskSource(value: unknown) {
  if (!value || typeof value !== 'object') return false
  const s = value as Record<string, unknown>
  return typeof s.variantId === 'string' && !!s.variantId && s.variantId.length <= 200 &&
    typeof s.variantName === 'string' && s.variantName.length <= 80 &&
    typeof s.annotationId === 'string' && !!s.annotationId && s.annotationId.length <= 80 &&
    typeof s.sourceHash === 'string' && /^[a-f0-9]{64}$/.test(s.sourceHash) &&
    typeof s.note === 'string' && s.note.trim().length >= 2 && s.note.length <= 200 &&
    typeof s.x === 'number' && Number.isFinite(s.x) && s.x >= 0 && s.x <= 1 &&
    typeof s.y === 'number' && Number.isFinite(s.y) && s.y >= 0 && s.y <= 1
}
export function savedVisualPoint(project: Project, variant: AssetVariant, point: VisualAnnotation, hash: string) {
  const recipe = project.assetRecipe
  const savedVariant = recipe?.variants.find(item => item.id === variant.id)
  const saved = savedVariant?.annotations?.find(item => item.id === point.id)
  return !!recipe && recipe.sourceHash === hash && !!savedVariant && !!saved && !saved.resolved &&
    annotationFingerprint(saved) === annotationFingerprint(point) && annotationIsCurrent(saved, savedVariant, hash) &&
    annotationIsCurrent(saved, variant, hash)
}
export function buildVisualFeedbackTask(project: Project, variantId: string, pointId: string, fingerprint: string, assignee: string, due: string): Omit<Task, 'id'> {
  const recipe = project.assetRecipe
  const variant = recipe?.variants.find(item => item.id === variantId)
  const point = variant?.annotations?.find(item => item.id === pointId)
  if (!recipe || !variant || !point || point.resolved || annotationFingerprint(point) !== fingerprint ||
    !annotationIsCurrent(point, variant, recipe.sourceHash)) throw new Error('Geri bildirim değişti veya güncel değil. Reçeteyi kaydedip yeniden incele.')
  if (findVisualTask(project, variantId, pointId)) throw new Error('Bu geri bildirim için görev zaten var.')
  const date = new Date(due + 'T12:00:00Z')
  if (!assignee.trim() || assignee.trim().length > 40 || !/^\d{4}-\d{2}-\d{2}$/.test(due) ||
    !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== due) throw new Error('Sorumlu ve teslim tarihini kontrol et.')
  const note = point.note.trim()
  const title = 'Görsel · ' + note.replace(/\s+/g, ' ')
  return {
    title: title.length > 100 ? title.slice(0, 97).trimEnd() + '…' : title,
    description: 'Görsel varyant: ' + variant.name + ' · Nokta: ' + Math.round(point.x * 100) + '%, ' + Math.round(point.y * 100) + '%\n\n' + note,
    status: 'Yapılacak', assignee: assignee.trim(), due, priority: 'Orta', labels: ['Tasarım', 'İnceleme'],
    visualSource: { variantId, variantName: variant.name, annotationId: pointId, sourceHash: recipe.sourceHash, note, x: point.x, y: point.y },
  }
}
