import { describe, expect, it } from 'vitest'
import type { StoryboardScene } from './storyboard'
import { colorDistance, storyboardColorFlow, storyboardColorSheet } from './storyboardColorFlow'

const scene = (id: string, color: string, seconds = 4): StoryboardScene => ({
  id, title: id, color, seconds, visual: 'Close-up of the product', narration: ''
})

describe('storyboard color flow', () => {
  it('measures color changes and handles invalid values', () => {
    expect(colorDistance('#123456', '#123456')).toBe(0)
    expect(colorDistance('#000000', '#FFFFFF')).toBeCloseTo(1, 4)
    expect(colorDistance('invalid', '#FFFFFF')).toBeNull()
  })

  it('reports ordered transitions and legible text on solid backgrounds', () => {
    const flow = storyboardColorFlow([scene('a', '#000000', 3), scene('b', '#000000', 2), scene('c', '#FFFFFF')])
    expect(flow[0]).toMatchObject({ start: 0, end: 3, transition: null, textColor: '#FFFFFF', contrast: 21 })
    expect(flow[1].transition).toBe('soft')
    expect(flow[2]).toMatchObject({ start: 5, transition: 'strong', textColor: '#000000', contrast: 21 })
  })

  it('exports a self-contained SVG with escaped titles and safe colors', () => {
    const sheet = storyboardColorSheet([scene('<script>&"', 'red" onload="alert(1)')])
    expect(sheet).toContain('&lt;script&gt;&amp;&quot;')
    expect(sheet).toContain('fill="#777777"')
    expect(sheet).not.toContain('onload')
    expect(sheet).not.toContain('<script>')
  })
})
