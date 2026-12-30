import { describe, expect, it } from 'vitest'
import { isStoryboardImageUrl, moveStoryboardScene, sceneAtTime, storyboardMarkdown, storyboardSignature, storyboardTimeline, validateStoryboard, type StoryboardScene } from './storyboard'

const scene = (id: string, seconds = 5): StoryboardScene => ({ id, title: `Scene ${id}`, visual: 'Close-up of the product', narration: 'A new morning', seconds, color: '#60734A' })
describe('storyboard', () => {
  it('calculates boundaries and preserves scene order when moving', () => {
    const scenes = [scene('a', 3), scene('b', 7), scene('c', 2)]
    expect(storyboardTimeline(scenes).total).toBe(12)
    expect(sceneAtTime(scenes, 3)?.scene.id).toBe('b')
    expect(sceneAtTime(scenes, 12)?.scene.id).toBe('c')
    expect(sceneAtTime([], 0)).toBeUndefined()
    expect(moveStoryboardScene(scenes, 'b', -1).map(item => item.id)).toEqual(['b', 'a', 'c'])
    expect(scenes.map(item => item.id)).toEqual(['a', 'b', 'c'])
    expect(storyboardSignature(scenes)).not.toBe(storyboardSignature([...scenes].reverse()))
  })
  it('validates duration, unique IDs, colors and safe image URLs', () => {
    expect(validateStoryboard([scene('a')])).toBeNull()
    expect(validateStoryboard([scene('a'), scene('a')])).toBeTruthy()
    expect(validateStoryboard([scene('a', 0)])).toBeTruthy()
    expect(validateStoryboard([{ ...scene('a'), color: 'red' }])).toBeTruthy()
    expect(validateStoryboard([{ ...scene('a'), imageUrl: 'javascript:alert(1)' }])).toBeTruthy()
    expect(isStoryboardImageUrl('https://example.com/image.png')).toBe(true)
    expect(isStoryboardImageUrl('https://user:pass@example.com/image.png')).toBe(false)
    expect(validateStoryboard([null as unknown as StoryboardScene])).toBeTruthy()
  })
  it('exports time ranges and visual direction', () => {
    const markdown = storyboardMarkdown([scene('a', 3), scene('b', 7)]).join('\n')
    expect(markdown).toContain('3–10 sn')
    expect(markdown).toContain('Close-up of the product')
  })
})
