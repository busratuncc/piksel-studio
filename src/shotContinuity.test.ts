import { describe, expect, it } from 'vitest'
import { analyzeShotContinuity } from './shotContinuity'
import { newShotPlan, type ShotPlan, type StoryboardScene } from './storyboard'

const scene = (id: string, shot?: ShotPlan): StoryboardScene => ({
  id, title: id, visual: 'Studio scene', narration: '', seconds: 5, color: '#123456', shot,
})

describe('shot continuity', () => {
  it('compares adjacent plans and reports size, movement and setup changes', () => {
    const a = { ...newShotPlan(), size: 'wide' as const, setup: 'Stüdyo A' }
    const b = { ...newShotPlan(), size: 'close' as const, movement: 'pan' as const, setup: ' Stüdyo B ' }
    const result = analyzeShotContinuity([scene('a', a), scene('b', b)])
    expect(result).toMatchObject({ plannedPairs: 1, sizeJumps: 1, setupChanges: 1 })
    expect(result.transitions[0]).toMatchObject({ sizeJump: 2, movementChanged: true, setupChanged: true, sameFraming: false })
  })

  it('does not infer setup changes across missing plans or blank setups', () => {
    const result = analyzeShotContinuity([scene('a', { ...newShotPlan(), setup: 'Stüdyo A' }), scene('b'), scene('c', newShotPlan())])
    expect(result.plannedPairs).toBe(0)
    expect(result.setupChanges).toBe(0)
    expect(result.transitions.every(item => item.setupChanged === null)).toBe(true)
    expect(result.framingRuns).toEqual([])
    expect(analyzeShotContinuity([]).transitions).toEqual([])
  })

  it('groups repeated framing and normalizes setup names', () => {
    const shot = { ...newShotPlan(), setup: 'Stüdyo A' }
    const result = analyzeShotContinuity([
      scene('a', shot), scene('b', { ...shot, setup: ' stüdyo   a ', movement: 'pan' }),
      scene('c', shot), scene('d'), scene('e', shot),
    ])
    expect(result.framingRuns).toEqual([{ start: 1, end: 3, count: 3 }])
    expect(result.transitions[0].setupChanged).toBe(false)
    expect(result.transitions[0].sameFraming).toBe(true)
  })
})
