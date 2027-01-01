import { describe, expect, it } from 'vitest'
import { newShotPlan, type StoryboardScene } from './storyboard'
import { archiveStoryboard, compareStoryboards, maxStoryboardHistory, validStoryboardHistory } from './storyboardHistory'

const scene = (id: string): StoryboardScene => ({ id, title: 'Scene ' + id, visual: 'Wide studio shot', narration: '', seconds: 5, color: '#123456' })
const date = '2027-01-01T00:00:00.000Z'

describe('storyboard versions', () => {
  it('archives independent copies and bounds the history', () => {
    const scenes = [{ ...scene('a'), shot: newShotPlan() }]
    let history = archiveStoryboard([], scenes, 'first', date)
    scenes[0].shot.status = 'filmed'
    expect(history[0].scenes[0].shot?.status).toBe('planned')
    for (let i = 0; i < maxStoryboardHistory; i++) history = archiveStoryboard(history, [], String(i), date)
    expect(history).toHaveLength(maxStoryboardHistory)
    expect(history[0].id).toBe(String(maxStoryboardHistory - 1))
    expect(validStoryboardHistory(history)).toBe(true)
  })

  it('compares scene changes without treating insertion shifts as reordering', () => {
    const before = [scene('a'), scene('b'), scene('c')]
    const after = [scene('new'), { ...scene('b'), seconds: 8, shot: newShotPlan() }, scene('a')]
    const diff = compareStoryboards(before, after)
    expect(diff.beforeSeconds).toBe(15)
    expect(diff.afterSeconds).toBe(18)
    expect(diff.changes.find(item => item.id === 'new')?.kind).toBe('added')
    expect(diff.changes.find(item => item.id === 'c')?.kind).toBe('removed')
    expect(diff.changes.find(item => item.id === 'b')).toMatchObject({ moved: true, fields: ['seconds', 'shot'] })
    expect(compareStoryboards(before, [scene('new'), ...before]).changes).toHaveLength(1)
  })

  it('rejects malformed versions and invalid scenes', () => {
    const version = { id: 'v', archivedAt: date, scenes: [scene('a')] }
    expect(validStoryboardHistory([version])).toBe(true)
    expect(validStoryboardHistory([version, version])).toBe(false)
    expect(validStoryboardHistory([{ ...version, archivedAt: 'invalid' }])).toBe(false)
    expect(validStoryboardHistory([{ ...version, scenes: [{ ...scene('a'), seconds: 0 }] }])).toBe(false)
    expect(validStoryboardHistory(null)).toBe(false)
  })
})
