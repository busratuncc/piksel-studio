import { describe, expect, it } from 'vitest'
import { newShotPlan, storyboardMarkdown, storyboardSignature, validateStoryboard, type StoryboardScene } from './storyboard'
import { productionCsv, productionPlan } from './shotProduction'

const scene = (id: string, setup?: string): StoryboardScene => ({
  id, title: id, visual: 'Close-up of product', narration: '', seconds: 10, color: '#60734A',
  ...(setup === undefined ? {} : { shot: { ...newShotPlan(), setup } })
})

describe('shot production', () => {
  it('groups setups in first appearance order and estimates planned takes', () => {
    const plan = productionPlan([scene('a', 'Stüdyo A'), scene('b', ' stüdyo   a '), scene('c', 'Bahçe'), scene('d')])
    expect(plan.groups.map(group => group.shots.map(shot => shot.number))).toEqual([[1, 2], [3]])
    expect(plan).toMatchObject({ unplanned: 1, takes: 6, filmed: 0, setupMinutes: 60, estimatedMinutes: 67 })
  })

  it('validates shot fields and includes them in conflict signatures and handoff', () => {
    const first = scene('Opening', 'Stüdyo A')
    const changed = { ...first, shot: { ...first.shot!, status: 'filmed' as const, takes: 3 } }
    expect(validateStoryboard([changed])).toBeNull()
    expect(storyboardSignature([changed])).not.toBe(storyboardSignature([first]))
    expect(storyboardMarkdown([changed]).join('\n')).toContain('3 tekrar')
    expect(validateStoryboard([{ ...changed, shot: { ...changed.shot, takes: 0 } }])).toBeTruthy()
    expect(validateStoryboard([{ ...changed, shot: { ...changed.shot, size: 'bad' as never } }])).toBeTruthy()
  })

  it('exports quoted CSV and neutralizes spreadsheet formulas', () => {
    const first = scene('=SUM(1,2)', 'Studio "A"')
    const csv = productionCsv([first, scene('unplanned')], true)
    expect(csv).toContain('"Scene","Title","Setup"')
    expect(csv).toContain("\"'=SUM(1,2)\"")
    expect(csv).toContain('"Studio ""A"""')
    expect(csv).not.toContain('unplanned')
  })
})
