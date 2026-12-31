import { shotLabels, storyboardTimeline, type StoryboardScene } from './storyboard'
export { shotLabels } from './storyboard'

export function productionPlan(scenes: StoryboardScene[]) {
  const groups = new Map<string, { setup: string; shots: Array<{ scene: StoryboardScene; number: number; seconds: number }> }>()
  const segments = storyboardTimeline(scenes).segments
  let unplanned = 0, filmed = 0, takeSeconds = 0, takes = 0
  segments.forEach(({ scene, start, end }, index) => {
    if (!scene.shot) { unplanned++; return }
    const setup = scene.shot.setup.trim().replace(/\s+/g, ' ')
    const key = setup.toLocaleLowerCase('tr-TR')
    const group = groups.get(key) ?? { setup, shots: [] }
    const duration = end - start
    group.shots.push({ scene, number: index + 1, seconds: duration })
    groups.set(key, group)
    if (scene.shot.status === 'filmed') filmed++
    takes += scene.shot.takes
    takeSeconds += scene.shot.takes * (duration + 60)
  })
  // Planning estimate: 30 minutes per setup, plus 60 seconds of reset per take.
  const setupMinutes = groups.size * 30
  return { groups: [...groups.values()], unplanned, filmed, takes, setupMinutes, estimatedMinutes: Math.ceil(takeSeconds / 60 + setupMinutes) }
}

function csvCell(value: string | number) {
  const text = String(value)
  // Prevent spreadsheet applications from interpreting user-entered cells as formulas.
  const safe = /^[\s]*[=+\-@\t\r]/u.test(text) ? "'" + text : text
  return '"' + safe.replace(/"/g, '""') + '"'
}

export function productionCsv(scenes: StoryboardScene[], en = false) {
  const header = en
    ? ['Scene', 'Title', 'Setup', 'Size', 'Angle', 'Movement', 'Takes', 'Status', 'Notes']
    : ['Sahne', 'Başlık', 'Kurulum', 'Ölçek', 'Açı', 'Hareket', 'Tekrar', 'Durum', 'Notlar']
  const label = (value: string) => shotLabels[value]?.[en ? 1 : 0] ?? value
  const rows = scenes.flatMap((scene, index) => scene.shot ? [[index + 1, scene.title, scene.shot.setup,
    label(scene.shot.size), label(scene.shot.angle), label(scene.shot.movement), scene.shot.takes, label(scene.shot.status), scene.shot.notes]] : [])
  return '\uFEFF' + [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n')
}
