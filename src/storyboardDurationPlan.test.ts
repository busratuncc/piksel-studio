import { describe, expect, it } from 'vitest'
import type { StoryboardScene } from './storyboard'
import { planStoryboardDuration } from './storyboardDurationPlan'

const scene = (id: string, seconds: number, narration = ''): StoryboardScene => ({
  id, title: id, seconds, narration, visual: 'Visual direction', color: '#123456',
})

describe('storyboard duration planning', () => {
  it('preserves original timings when the target is unchanged', () => {
    expect(planStoryboardDuration([scene('a', 5), scene('b', 10)], 15, new Set(), true))
      .toEqual({ ok: true, total: 15, durations: { a: 5, b: 10 } })
  })

  it('keeps locked scenes fixed and allocates exactly the requested total', () => {
    const plan = planStoryboardDuration([scene('a', 5), scene('b', 10), scene('c', 10)], 32, new Set(['a']), false)
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.durations.a).toBe(5)
    expect(plan.durations.b + plan.durations.c).toBe(27)
    expect(plan.durations.b).toBe(14)
  })

  it('respects narration minima and reports infeasible targets or locks', () => {
    const scenes = [scene('a', 1, 'one two three four five six seven eight nine ten'), scene('b', 3)]
    expect(planStoryboardDuration(scenes, 3, new Set(), true)).toMatchObject({ ok: false, reason: 'too-short', min: 5 })
    expect(planStoryboardDuration(scenes, 8, new Set(['a']), true)).toMatchObject({ ok: false, reason: 'narration' })
    expect(planStoryboardDuration(scenes, 8, new Set(['a']), false).ok).toBe(true)
    const plan = planStoryboardDuration(scenes, 8, new Set(), true)
    expect(plan.ok && plan.durations.a >= 4).toBe(true)
  })

  it('honors upper limits, invalid input and all-locked cases', () => {
    const scenes = [scene('a', 120), scene('b', 1), scene('c', 1)]
    expect(planStoryboardDuration(scenes, 360, new Set(), false))
      .toEqual({ ok: true, total: 360, durations: { a: 120, b: 120, c: 120 } })
    expect(planStoryboardDuration(scenes, 361, new Set(), false)).toMatchObject({ ok: false, reason: 'too-long' })
    expect(planStoryboardDuration(scenes, 123, new Set(['a', 'b', 'c']), false)).toMatchObject({ ok: false, reason: 'too-long' })
    expect(planStoryboardDuration(scenes, 2.5, new Set(), false)).toMatchObject({ ok: false, reason: 'invalid' })
    expect(planStoryboardDuration([scene('a', 2), scene('a', 3)], 5, new Set(), false)).toMatchObject({ ok: false, reason: 'invalid' })
    expect(planStoryboardDuration([], 1, new Set(), false)).toMatchObject({ ok: false, reason: 'empty' })
  })

  it('keeps every feasible integer target bounded across uneven scenes', () => {
    const scenes = [scene('a', 119), scene('b', 2), scene('c', 23), scene('d', 1)]
    for (let target = 4; target <= 480; target++) {
      const plan = planStoryboardDuration(scenes, target, new Set(), false)
      expect(plan.ok).toBe(true)
      if (!plan.ok) continue
      const values = Object.values(plan.durations)
      expect(values.reduce((sum, value) => sum + value, 0)).toBe(target)
      expect(values.every(value => Number.isInteger(value) && value >= 1 && value <= 120)).toBe(true)
    }
  })
})
