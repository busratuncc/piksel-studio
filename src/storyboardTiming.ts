import { storyboardTimeline, type StoryboardScene } from './storyboard'

const characters = (value: string) => Array.from(value).length
const cleanCaption = (value: string) => value.replace(/\s+/gu, ' ').trim()

// Editorial estimates for silent reading and spoken narration, not accessibility certification.
export function storyboardPacing(scenes: StoryboardScene[]) {
  return storyboardTimeline(scenes).segments.map(({ scene, start, end }) => {
    const text = cleanCaption(scene.narration)
    const words = text ? text.split(' ').length : 0
    const recommended = text ? Math.max(1, Math.ceil(words * 60 / 150), Math.ceil(characters(text) / 17)) : 0
    const duration = end - start
    return { scene, start, end, words, recommended, tooFast: recommended > duration && !!text }
  })
}

function captionLines(text: string) {
  const words = cleanCaption(text).split(' ').filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const parts = Array.from(word)
    while (parts.length > 42) {
      if (line) { lines.push(line); line = '' }
      lines.push(parts.splice(0, 42).join(''))
    }
    const rest = parts.join('')
    if (line && characters(`${line} ${rest}`) > 42) { lines.push(line); line = '' }
    line = line ? `${line} ${rest}` : rest
  }
  if (line) lines.push(line)
  return lines
}

export function storyboardCaptionCues(scenes: StoryboardScene[]) {
  return storyboardTimeline(scenes).segments.flatMap(({ scene, start, end }) => {
    const lines = captionLines(scene.narration)
    if (!lines.length || end <= start) return []
    const chunks: string[] = []
    for (let i = 0; i < lines.length; i += 2) chunks.push(lines.slice(i, i + 2).join('\n'))
    const weights = chunks.map(characters)
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    let used = 0
    return chunks.map((text, i) => {
      const from = Math.round((start + (end - start) * used / total) * 1000)
      used += weights[i]
      const to = Math.round((start + (end - start) * used / total) * 1000)
      return { startMs: from, endMs: to, text }
    })
  })
}

function timestamp(ms: number, separator: '.' | ',') {
  const pad = (n: number, size = 2) => String(n).padStart(size, '0')
  const seconds = Math.floor(ms / 1000)
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}${separator}${pad(ms % 1000, 3)}`
}

export function storyboardCaptions(scenes: StoryboardScene[], format: 'vtt' | 'srt') {
  const separator = format === 'vtt' ? '.' : ','
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const cues = storyboardCaptionCues(scenes).map((cue, index) => `${index + 1}\n${timestamp(cue.startMs, separator)} --> ${timestamp(cue.endMs, separator)}\n${escape(cue.text)}`)
  return `${format === 'vtt' ? 'WEBVTT\n\n' : ''}${cues.join('\n\n')}\n`
}
