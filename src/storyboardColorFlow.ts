import { contrastRatio, parseHexColor, suggestTextColor } from './contrastUtils'
import { storyboardTimeline, type StoryboardScene } from './storyboard'

function oklab(hex: string): [number, number, number] | null {
  const rgb = parseHexColor(hex)
  if (!rgb) return null
  const linear = (byte: number) => {
    const value = byte / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  const r = linear(rgb.red), g = linear(rgb.green), b = linear(rgb.blue)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

export function colorDistance(first: string, second: string) {
  const a = oklab(first), b = oklab(second)
  return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : null
}

export function storyboardColorFlow(scenes: StoryboardScene[]) {
  return storyboardTimeline(scenes).segments.map(({ scene, start, end }, index) => {
    const distance = index ? colorDistance(scenes[index - 1].color, scene.color) : null
    const transition = distance === null ? null : distance < 0.12 ? 'soft' as const : distance < 0.25 ? 'medium' as const : 'strong' as const
    const textColor = suggestTextColor(scene.color)
    return { scene, start, end, distance, transition, textColor, contrast: contrastRatio(scene.color, textColor) }
  })
}

const xml = (text: string) => text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

export function storyboardColorSheet(scenes: StoryboardScene[]) {
  const rows = storyboardColorFlow(scenes)
  const height = 72 + rows.length * 54
  const content = rows.map(({ scene, start, end, textColor }, index) => {
    const y = 64 + index * 54
    const color = /^#[0-9a-f]{6}$/i.test(scene.color) ? scene.color : '#777777'
    const title = Array.from(scene.title).slice(0, 48).join('')
    return `<g><rect x="20" y="${y}" width="84" height="42" rx="6" fill="${color}"/><text x="62" y="${y + 26}" text-anchor="middle" fill="${textColor}" font-size="12">${index + 1}</text><text x="118" y="${y + 17}" fill="#222222" font-size="14">${xml(title)}</text><text x="118" y="${y + 35}" fill="#555555" font-size="11">${color.toUpperCase()} · ${start}–${end} sn</text></g>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="${height}" viewBox="0 0 520 ${height}" font-family="Arial, sans-serif"><rect width="520" height="${height}" fill="#FFFFFF"/><text x="20" y="34" font-size="20" font-weight="bold" fill="#222222">Piksel Studio · Renk akışı</text>${content}</svg>`
}
