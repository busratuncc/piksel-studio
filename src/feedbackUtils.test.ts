import { describe, expect, it } from 'vitest'
import { feedbackTaskTitle, localDateAfter, validateFeedback } from './feedbackUtils'

describe('geri bildirim iş akışı', () => {
  it('notları uzunluk ve eylem açısından doğrular', () => {
    expect(validateFeedback({ quote: 'Kısa', nextStep: 'Yanıt', kind: 'Soru' })).toContain('en az 8')
    expect(validateFeedback({ quote: 'Tasarımı biraz daha sadeleştirelim', nextStep: ' ', kind: 'Revizyon' })).toContain('adım en az 4')
    expect(validateFeedback({ quote: 'Ana tasarım onaylandı', nextStep: 'Başlık ve ana görsel onaylandı', kind: 'Onay' })).toBeNull()
    expect(validateFeedback({ quote: 'x'.repeat(501), nextStep: 'Yanıtla', kind: 'Soru' })).toContain('en fazla 500')
  })

  it('geri bildirim türüne uygun görev başlığı oluşturur', () => {
    expect(feedbackTaskTitle({ kind: 'Risk', nextStep: 'Yasal metni incele' })).toBe('Risk incelemesi: Yasal metni incele')
    expect(feedbackTaskTitle({ kind: 'Soru', nextStep: 'Müşteriye yanıt ver' })).toBe('Geri bildirimi yanıtla: Müşteriye yanıt ver')
  })

  it('yerel takvim tarihini gün ekleyerek üretir', () => {
    expect(localDateAfter(1, new Date(2026, 11, 31, 23, 45))).toBe('2027-01-01')
  })
})
