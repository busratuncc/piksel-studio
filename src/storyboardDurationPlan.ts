import type { StoryboardScene } from './storyboard'
import { storyboardPacing } from './storyboardTiming'

export type DurationPlan = { ok: true; durations: Record<string, number>; total: number }
  | { ok: false; reason: 'empty' | 'invalid' | 'narration' | 'too-short' | 'too-long'; min?: number; max?: number }

// Allocate whole seconds within bounds using proportional shares and largest remainders.
export function planStoryboardDuration(scenes: StoryboardScene[], target: number, locked: ReadonlySet<string>, protectNarration: boolean): DurationPlan {
  if (!scenes.length) return { ok: false, reason: 'empty' }
  if (!Number.isSafeInteger(target) || target < 1 || new Set(scenes.map(scene => scene.id)).size !== scenes.length ||
    scenes.some(scene => !Number.isInteger(scene.seconds) || scene.seconds < 1 || scene.seconds > 120)) return { ok: false, reason: 'invalid' }
  const pacing = storyboardPacing(scenes)
  const entries = scenes.map((scene, index) => ({
    id: scene.id, original: scene.seconds, locked: locked.has(scene.id),
    minimum: protectNarration ? Math.max(1, pacing[index].recommended) : 1,
  }))
  if (entries.some(item => item.minimum > 120 || (item.locked && item.original < item.minimum))) return { ok: false, reason: 'narration' }
  const min = entries.reduce((sum, item) => sum + (item.locked ? item.original : item.minimum), 0)
  const max = entries.reduce((sum, item) => sum + (item.locked ? item.original : 120), 0)
  if (target < min) return { ok: false, reason: 'too-short', min, max }
  if (target > max) return { ok: false, reason: 'too-long', min, max }
  const values = entries.map(item => item.locked ? item.original : item.minimum)
  let remaining = target - min
  while (remaining > 0) {
    const active = entries.map((item, index) => ({ index, weight: Math.max(0, item.original - item.minimum) }))
      .filter(item => !entries[item.index].locked && values[item.index] < 120)
    const sum = active.reduce((total, item) => total + item.weight, 0)
    const shares = active.map(item => {
      const exact = remaining * (sum ? item.weight / sum : 1 / active.length)
      return { ...item, exact, whole: Math.min(120 - values[item.index], Math.floor(exact)) }
    })
    for (const item of shares) { values[item.index] += item.whole; remaining -= item.whole }
    const fractions = shares.sort((a, b) => (b.exact % 1) - (a.exact % 1) || a.index - b.index)
    for (const item of fractions) {
      if (!remaining) break
      if (values[item.index] < 120) { values[item.index]++; remaining-- }
    }
  }
  return { ok: true, total: target, durations: Object.fromEntries(entries.map((item, index) => [item.id, values[index]])) }
}
