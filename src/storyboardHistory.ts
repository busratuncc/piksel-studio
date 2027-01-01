import { storyboardSignature, validateStoryboard, type StoryboardScene } from './storyboard'

export const maxStoryboardHistory = 8
export type StoryboardVersion = { id: string; archivedAt: string; scenes: StoryboardScene[] }

export function archiveStoryboard(history: StoryboardVersion[] = [], scenes: StoryboardScene[], id: string, archivedAt: string): StoryboardVersion[] {
  return [{ id, archivedAt, scenes: structuredClone(scenes) }, ...history].slice(0, maxStoryboardHistory)
}

export function validStoryboardHistory(value: unknown): value is StoryboardVersion[] {
  if (!Array.isArray(value) || value.length > maxStoryboardHistory) return false
  const ids = new Set<string>()
  for (const item of value) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id || ids.has(item.id) ||
      typeof item.archivedAt !== 'string' || !Number.isFinite(Date.parse(item.archivedAt)) ||
      !Array.isArray(item.scenes) || validateStoryboard(item.scenes)) return false
    ids.add(item.id)
  }
  return true
}

const fields = ['title', 'visual', 'narration', 'seconds', 'color', 'imageUrl', 'shot'] as const
export type SceneField = typeof fields[number]
export type StoryboardChange = { id: string; title: string; kind: 'added' | 'removed' | 'changed'; moved: boolean; fields: SceneField[] }

export function compareStoryboards(before: StoryboardScene[], after: StoryboardScene[]) {
  const old = new Map(before.map(scene => [scene.id, scene]))
  const next = new Map(after.map(scene => [scene.id, scene]))
  // Ignore shifts caused solely by inserting or removing other scenes.
  const oldOrder = before.filter(scene => next.has(scene.id)).map(scene => scene.id)
  const newOrder = after.filter(scene => old.has(scene.id)).map(scene => scene.id)
  const oldPositions = new Map(oldOrder.map((id, index) => [id, index]))
  const newPositions = new Map(newOrder.map((id, index) => [id, index]))
  const changes: StoryboardChange[] = []
  for (const scene of after) {
    const previous = old.get(scene.id)
    if (!previous) { changes.push({ id: scene.id, title: scene.title, kind: 'added', moved: false, fields: [] }); continue }
    // Use the same field serialization as the save conflict check.
    const changedFields = fields.filter(field => {
      if (field === 'shot') return storyboardSignature([{ ...previous, shot: previous.shot }]) !==
        storyboardSignature([{ ...previous, shot: scene.shot }])
      return (previous[field] ?? '') !== (scene[field] ?? '')
    })
    const moved = oldPositions.get(scene.id) !== newPositions.get(scene.id)
    if (changedFields.length || moved) changes.push({ id: scene.id, title: scene.title, kind: 'changed', moved, fields: changedFields })
  }
  for (const scene of before) if (!next.has(scene.id)) changes.push({ id: scene.id, title: scene.title, kind: 'removed', moved: false, fields: [] })
  const total = (scenes: StoryboardScene[]) => scenes.reduce((sum, scene) => sum + scene.seconds, 0)
  return { changes, beforeSeconds: total(before), afterSeconds: total(after) }
}
