import { describe, expect, it } from 'vitest'
import type { StoryboardScene } from './storyboard'
import { storyboardCaptionCues, storyboardCaptions, storyboardPacing } from './storyboardTiming'

const scene = (id: string, seconds: number, narration: string): StoryboardScene => ({
  id, seconds, narration, title: id, visual: 'A close-up scene', color: '#60734A'
})

describe('storyboard timing', () => {
  it('estimates pacing independently and ignores empty narration', () => {
    const pacing = storyboardPacing([scene('a', 1, 'Bu uzun bir anlatım örneğidir.'), scene('b', 5, '  ')])
    expect(pacing[0].tooFast).toBe(true)
    expect(pacing[0].recommended).toBeGreaterThan(1)
    expect(pacing[1]).toMatchObject({ start: 1, end: 6, words: 0, recommended: 0, tooFast: false })
  })

  it('keeps caption cues within scene boundaries and wraps long narration', () => {
    const cues = storyboardCaptionCues([scene('a', 4, ''), scene('b', 8, 'Bir sahne anlatımı. '.repeat(15))])
    expect(cues.length).toBeGreaterThan(1)
    expect(cues[0].startMs).toBe(4000)
    expect(cues[cues.length - 1]?.endMs).toBe(12000)
    cues.forEach((cue, index) => {
      expect(cue.endMs).toBeGreaterThan(cue.startMs)
      expect(cue.text.split('\n').length).toBeLessThanOrEqual(2)
      expect(cue.text.split('\n').every(line => Array.from(line).length <= 42)).toBe(true)
      if (index) expect(cue.startMs).toBe(cues[index - 1].endMs)
    })
  })

  it('exports valid format headers and escapes caption markup', () => {
    const scenes = [scene('a', 3, 'A & B <örnek>'), scene('b', 2, 'Son')]
    expect(storyboardCaptions(scenes, 'vtt')).toContain('WEBVTT\n\n1\n00:00:00.000 --> 00:00:03.000')
    expect(storyboardCaptions(scenes, 'srt')).toContain('00:00:03,000 --> 00:00:05,000')
    expect(storyboardCaptions(scenes, 'vtt')).toContain('A &amp; B &lt;örnek&gt;')
    expect(storyboardCaptionCues([scene('empty', 5, ' ')])).toEqual([])
  })
})
