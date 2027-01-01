export const shotSizes = ['wide', 'medium', 'close', 'extreme-close'] as const
export const shotAngles = ['eye-level', 'high', 'low', 'overhead'] as const
export const shotMovements = ['static', 'pan', 'tilt', 'dolly', 'handheld'] as const
export const shotStatuses = ['planned', 'ready', 'filmed'] as const
export const shotLabels: Record<string, [string, string]> = {
  wide: ['Genel', 'Wide'], medium: ['Orta', 'Medium'], close: ['Yakın', 'Close-up'], 'extreme-close': ['Detay', 'Extreme close-up'],
  'eye-level': ['Göz hizası', 'Eye level'], high: ['Üst açı', 'High angle'], low: ['Alt açı', 'Low angle'], overhead: ['Tepeden', 'Overhead'],
  static: ['Sabit', 'Static'], pan: ['Pan', 'Pan'], tilt: ['Tilt', 'Tilt'], dolly: ['Dolly', 'Dolly'], handheld: ['Elde', 'Handheld'],
  planned: ['Planlandı', 'Planned'], ready: ['Hazır', 'Ready'], filmed: ['Çekildi', 'Filmed']
}
export type ShotPlan = {
  size: typeof shotSizes[number]; angle: typeof shotAngles[number]; movement: typeof shotMovements[number]
  setup: string; takes: number; status: typeof shotStatuses[number]; notes: string
}
export type StoryboardScene = {
  id: string; title: string; visual: string; narration: string; seconds: number; color: string; imageUrl?: string; shot?: ShotPlan
  source?: { briefId: string; branchId: string; signature: string }
}

export function newShotPlan(): ShotPlan {
  return { size: 'medium', angle: 'eye-level', movement: 'static', setup: '', takes: 2, status: 'planned', notes: '' }
}

function validShotPlan(shot: ShotPlan) {
  return !!shot && typeof shot === 'object' && shotSizes.includes(shot.size) && shotAngles.includes(shot.angle) &&
    shotMovements.includes(shot.movement) && shotStatuses.includes(shot.status) &&
    typeof shot.setup === 'string' && shot.setup.length <= 100 && typeof shot.notes === 'string' && shot.notes.length <= 500 &&
    Number.isInteger(shot.takes) && shot.takes >= 1 && shot.takes <= 20
}

export function storyboardSignature(scenes: StoryboardScene[] = []) {
  return JSON.stringify(scenes.map(scene => [scene.id, scene.title, scene.visual, scene.narration, scene.seconds, scene.color, scene.imageUrl ?? '',
    scene.shot ? [scene.shot.size, scene.shot.angle, scene.shot.movement, scene.shot.setup, scene.shot.takes, scene.shot.status, scene.shot.notes] : null,
    ...(scene.source ? [[scene.source.briefId, scene.source.branchId, scene.source.signature]] : [])]))
}

export function validateStoryboard(scenes: StoryboardScene[]) {
  if (!Array.isArray(scenes) || scenes.some(scene => !scene || typeof scene.id !== 'string' || typeof scene.title !== 'string' || typeof scene.visual !== 'string' || typeof scene.narration !== 'string' || typeof scene.color !== 'string' || (scene.imageUrl !== undefined && typeof scene.imageUrl !== 'string'))) return 'Sahne bilgileri geçersiz.'
  if (scenes.length > 40 || new Set(scenes.map(scene => scene.id)).size !== scenes.length) return 'En fazla 40 benzersiz sahne ekleyebilirsin.'
  for (const scene of scenes) {
    if (scene.source !== undefined && (!scene.source || typeof scene.source.briefId !== 'string' || !scene.source.briefId ||
      scene.source.briefId.length > 200 || typeof scene.source.branchId !== 'string' || !scene.source.branchId ||
      scene.source.branchId.length > 200 || typeof scene.source.signature !== 'string' || !scene.source.signature ||
      scene.source.signature.length > 8000)) return 'Sahne kaynak bağlantısı geçersiz.'
    if (scene.shot !== undefined && !validShotPlan(scene.shot)) return 'Çekim planı geçersiz. Tekrar sayısı 1–20 arasında olmalı.'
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
    ...(scene.imageUrl ? [`[Görsel kaynağı](${scene.imageUrl})`] : []),
    ...(scene.shot ? [`**Çekim:** ${shotLabels[scene.shot.size][0]} · ${shotLabels[scene.shot.angle][0]} · ${shotLabels[scene.shot.movement][0]}`,
      `**Kurulum:** ${scene.shot.setup || '—'} · ${scene.shot.takes} tekrar · ${shotLabels[scene.shot.status][0]}`,
      ...(scene.shot.notes ? [`**Çekim notları:** ${scene.shot.notes}`] : [])] : []), ''
  ])]
}
