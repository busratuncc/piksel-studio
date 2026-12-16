export type QualityCategory = 'Marka' | 'İçerik' | 'Görsel' | 'Teknik' | 'Erişilebilirlik' | 'Teslim'
export type QualityCheck = { id: string; projectId: string; title: string; category: QualityCategory; completed: boolean; custom: boolean; updatedAt: string }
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
