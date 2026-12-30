export type StoryboardScene = {
  id: string; title: string; visual: string; narration: string; seconds: number; color: string; imageUrl?: string
}

export function storyboardSignature(scenes: StoryboardScene[] = []) {
  return JSON.stringify(scenes.map(scene => [scene.id, scene.title, scene.visual, scene.narration, scene.seconds, scene.color, scene.imageUrl ?? '']))
}

export function validateStoryboard(scenes: StoryboardScene[]) {
  if (!Array.isArray(scenes) || scenes.some(scene => !scene || typeof scene.id !== 'string' || typeof scene.title !== 'string' || typeof scene.visual !== 'string' || typeof scene.narration !== 'string' || typeof scene.color !== 'string' || (scene.imageUrl !== undefined && typeof scene.imageUrl !== 'string'))) return 'Sahne bilgileri geçersiz.'
  if (scenes.length > 40 || new Set(scenes.map(scene => scene.id)).size !== scenes.length) return 'En fazla 40 benzersiz sahne ekleyebilirsin.'
  for (const scene of scenes) {
    if (!scene.id || scene.title.trim().length < 2 || scene.title.trim().length > 100 || scene.visual.trim().length < 8 || scene.visual.trim().length > 500 || scene.narration.length > 500) return 'Her sahneye başlık ve en az 8 karakterlik görsel açıklama ekle.'
    if (!Number.isInteger(scene.seconds) || scene.seconds < 1 || scene.seconds > 120) return 'Sahne süresi 1–120 saniye arasında bir tam sayı olmalı.'
    if (!/^#[0-9a-f]{6}$/i.test(scene.color)) return 'Geçerli bir HEX renk kodu seç.'
    if (scene.imageUrl?.trim()) {
      try {
        const url = new URL(scene.imageUrl)
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return 'Görsel bağlantısı geçerli bir HTTP veya HTTPS adresi olmalı.'
      } catch { return 'Görsel bağlantısı geçerli bir HTTP veya HTTPS adresi olmalı.' }
    }
  }
  return null
}

export function isStoryboardImageUrl(value: string) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
  } catch { return false }
}

export function storyboardTimeline(scenes: StoryboardScene[]) {
  let total = 0
  const segments = scenes.map(scene => {
    const start = total
    total += Number.isFinite(scene.seconds) && scene.seconds > 0 ? scene.seconds : 0
    return { scene, start, end: total }
  })
  return { segments, total }
}

export function sceneAtTime(scenes: StoryboardScene[], seconds: number) {
  const { segments, total } = storyboardTimeline(scenes)
  if (!segments.length) return undefined
  const time = Math.max(0, Math.min(seconds, total))
  return segments.find(segment => time < segment.end) ?? segments[segments.length - 1]
}

export function moveStoryboardScene(scenes: StoryboardScene[], id: string, offset: -1 | 1) {
  const index = scenes.findIndex(scene => scene.id === id)
  const target = index + offset
  if (index < 0 || target < 0 || target >= scenes.length) return scenes
  const next = [...scenes]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

export function storyboardMarkdown(scenes: StoryboardScene[]) {
  const { segments, total } = storyboardTimeline(scenes)
  return ['## Storyboard', '', `**Toplam süre:** ${total} sn`, '', ...segments.flatMap(({ scene, start, end }, index) => [
    `### ${index + 1}. ${scene.title}`, `**Zaman:** ${start}–${end} sn`, `**Renk:** ${scene.color}`,
    `**Görsel yön:** ${scene.visual}`, ...(scene.narration ? [`**Anlatım:** ${scene.narration}`] : []),
    ...(scene.imageUrl ? [`[Görsel kaynağı](${scene.imageUrl})`] : []), ''
  ])]
}
