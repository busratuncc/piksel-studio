import type { CreativeBriefInput } from './creativeUtils'

export type BriefRevision = { rootId: string; parentId: string; number: number; note: string }
export const briefFields = ['brand', 'audience', 'challenge', 'tone', 'goal'] as const
export type BriefField = typeof briefFields[number]

export function compareBriefInputs(before: CreativeBriefInput, after: CreativeBriefInput) {
  return briefFields.filter(key => before[key].trim() !== after[key].trim()).map(key => ({ key, before: before[key], after: after[key] }))
}

export function validateBriefRevision(parent: CreativeBriefInput, input: CreativeBriefInput, note: string) {
  if (input.brand.trim().length < 2 || input.brand.trim().length > 60 || input.audience.trim().length < 3 || input.audience.trim().length > 100 || input.challenge.trim().length < 8 || input.challenge.trim().length > 220) return 'Marka, hedef kitle ve ihtiyaç alanlarını kontrol et.'
  if (!['Cesur', 'Sakin', 'Oyuncu', 'Premium'].includes(input.tone) || !['Farkındalık', 'Etkileşim', 'Dönüşüm', 'Topluluk'].includes(input.goal)) return 'Geçerli bir ton ve hedef seç.'
  if (!compareBriefInputs(parent, input).length) return 'Yeni sürüm için en az bir brief alanını değiştir.'
  if (note.trim().length < 8 || note.trim().length > 220) return 'Değişiklik gerekçesi 8–220 karakter olmalı.'
  return null
}
