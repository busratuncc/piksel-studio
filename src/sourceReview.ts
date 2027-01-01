import { conceptSourceSignature } from './conceptStoryboard'
import type { ConceptBranch } from './creativeUtils'
import type { StoryboardScene } from './storyboard'

type Source = NonNullable<StoryboardScene['source']>
export const sourceReviewKey = (source: Source) => JSON.stringify([source.briefId, source.branchId, source.signature])

export function compareSourceFields(signature: string, branch: ConceptBranch) {
  let previous: unknown
  try { previous = JSON.parse(signature) } catch { return null }
  if (!Array.isArray(previous) || previous.length !== 3 || !previous.every(value => typeof value === 'string')) return null
  const fields = ['title', 'concept', 'visual'] as const
  return fields.flatMap((field, index) => previous[index] !== branch[field] ? [{ field, before: previous[index] as string, after: branch[field] }] : [])
}

export function sourceReviewGroups(scenes: StoryboardScene[], branches: ConceptBranch[]) {
  const groups = new Map<string, { key: string; source: Source; branch: ConceptBranch; scenes: StoryboardScene[] }>()
  for (const scene of scenes) {
    const source = scene.source
    if (!source) continue
    const branch = branches.find(item => item.id === source.branchId && item.briefId === source.briefId)
    if (!branch || conceptSourceSignature(branch) === source.signature) continue
    const key = sourceReviewKey(source)
    const group = groups.get(key) ?? { key, source, branch, scenes: [] }
    group.scenes.push(scene); groups.set(key, group)
  }
  return [...groups.values()]
}

export function applySourceReview(scenes: StoryboardScene[], ids: string[], key: string, signature: string) {
  const selected = new Set(ids)
  return scenes.map(scene => selected.has(scene.id) && scene.source && sourceReviewKey(scene.source) === key
    ? { ...scene, source: { ...scene.source, signature } } : scene)
}
