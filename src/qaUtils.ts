export type QualityCategory = 'Marka' | 'İçerik' | 'Görsel' | 'Teknik' | 'Erişilebilirlik' | 'Teslim'
export type QualityCheck = { id: string; projectId: string; title: string; category: QualityCategory; completed: boolean; custom: boolean; evidence?: string; updatedAt: string }
export type QualityCheckDraft = Pick<QualityCheck, 'projectId' | 'title' | 'category'>

export const qualityCategories: QualityCategory[] = ['Marka', 'İçerik', 'Görsel', 'Teknik', 'Erişilebilirlik', 'Teslim']
const starterChecks: Array<Pick<QualityCheck, 'title' | 'category'>> = [
  { title: 'Çıktı marka vaadi ve hedef kitleyle uyumlu', category: 'Marka' },
  { title: 'Ton, dil ve marka isimleri tutarlı', category: 'İçerik' },
  { title: 'Görsellerin kullanım hakları ve kaynakları net', category: 'Görsel' },
  { title: 'Tüm metinler ve bağlantılar son kez kontrol edildi', category: 'İçerik' },
  { title: 'Renk kontrastı ve okunabilirlik kontrol edildi', category: 'Erişilebilirlik' },
  { title: 'Mobil ve masaüstü görünüm gözden geçirildi', category: 'Teknik' },
  { title: 'İstenen dosya türleri ve ölçüler hazır', category: 'Teslim' },
  { title: 'Dosyalar adlandırıldı ve teslim klasörü düzenlendi', category: 'Teslim' },
]

export function createStarterQualityChecks(projectId: string, now = new Date().toISOString()): QualityCheck[] {
  return starterChecks.map((item, index) => ({ ...item, id: `starter-${index + 1}`, projectId, completed: false, custom: false, updatedAt: now }))
}

export function validateQualityCheck(draft: Pick<QualityCheckDraft, 'title'>): string | null {
  const title = draft.title.trim()
  if (title.length < 5) return 'Kontrol maddesi en az 5 karakter olmalı.'
  if (title.length > 100) return 'Kontrol maddesi en fazla 100 karakter olabilir.'
  return null
}

export function getQualityProgress(checks: QualityCheck[]): { total: number; completed: number; percent: number; remaining: number } {
  const completed = checks.filter(check => check.completed).length
  const total = checks.length
  return { total, completed, percent: total ? Math.round(completed / total * 100) : 0, remaining: total - completed }
}

export function validateQualityEvidence(value: string): string | null {
  if (value.trim().length > 300) return 'Kanıt notu en fazla 300 karakter olabilir.'
  return null
}

export function buildQualityMarkdown(projectName: string, client: string, checks: QualityCheck[], now = new Date()): string {
  const progress = getQualityProgress(checks)
  const date = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(now)
  const lines = [`# ${projectName} · Teslim kalite kontrolü`, '', `**Müşteri:** ${client}`, `**Hazırlanma tarihi:** ${date}`, `**Hazır olma:** ${progress.completed}/${progress.total} kontrol · %${progress.percent}`, '', '## Kontrol listesi', '']
  for (const category of qualityCategories) {
    const items = checks.filter(check => check.category === category)
    if (!items.length) continue
    lines.push(`### ${category}`)
    for (const item of items) lines.push(`- [${item.completed ? 'x' : ' '}] ${item.title}${item.custom ? ' _(özel madde)_' : ''}${item.evidence?.trim() ? `\n  - Kanıt / not: ${item.evidence.trim().replace(/\n/g, '\n    ')}` : ''}`)
    lines.push('')
  }
  return `${lines.join('\n')}\n`
}
