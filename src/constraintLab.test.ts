import { describe, expect, it } from 'vitest'
import { buildLabDraft, labPrompts } from './constraintLab'
import { creativeConstraints } from './creativeUtils'

const answers = {
  retained: '  Kahve fincanı  ', action: 'Fincanı izleyiciler birlikte tasarlar.',
  visual: 'Üstten çekimde renkli çizimler birleşir.', rationale: 'Katılımı görünür kılar.',
}

describe('creative constraint lab', () => {
  it('provides distinct prompts for every constraint in both languages', () => {
    for (const constraint of creativeConstraints) {
      expect(labPrompts[constraint].tr.action).toBeTruthy()
      expect(labPrompts[constraint].en.visual).toBeTruthy()
    }
  })
  it('builds an editable draft with trimmed answers and constraint rationale', () => {
    const draft = buildLabDraft('Katılım ekle', answers, 'tr')!
    expect(draft.constraint).toBe('Katılım ekle')
    expect(draft.concept).toContain('Korunan öğe · Kahve fincanı\nYeni yaklaşım')
    expect(draft.visual).toBe(answers.visual)
    expect(draft.rationale).toBe('Katılım ekle · Katılımı görünür kılar.')
    expect(buildLabDraft('Katılım ekle', answers, 'en')?.concept).toContain('Retained element')
  })
  it('rejects incomplete and oversized answers', () => {
    expect(buildLabDraft('Katılım ekle', { ...answers, retained: '   ' }, 'tr')).toBeNull()
    expect(buildLabDraft('Katılım ekle', { ...answers, action: 'a'.repeat(241) }, 'tr')).toBeNull()
    expect(buildLabDraft('Katılım ekle', { ...answers, rationale: 'a'.repeat(181) }, 'tr')).toBeNull()
  })
})
