import { creativeConstraints, type CreativeConstraint } from './creativeUtils'

type LabLanguage = 'tr' | 'en'
type Prompt = { name: string; action: string; visual: string }
export const labPrompts: Record<CreativeConstraint, Record<LabLanguage, Prompt>> = {
  'Tersine çevir': {
    tr: { name: 'Varsayımı tersine çevir', action: 'Fikrin hangi varsayımını tersine çeviriyorsun?', visual: 'Tersine dönüşü kadrajda nasıl gösterirsin?' },
    en: { name: 'Reverse the assumption', action: 'Which assumption will you reverse?', visual: 'How will the framing show the reversal?' },
  },
  'Tek öğeye indir': {
    tr: { name: 'Tek öğeye indir', action: 'Tek bir öğeyle fikri nasıl anlatırsın?', visual: 'Bu öğeyi ışık, renk ve boşlukla nasıl sunarsın?' },
    en: { name: 'Reduce to one element', action: 'How will one element carry the idea?', visual: 'How will light, color and space present it?' },
  },
  'Katılım ekle': {
    tr: { name: 'Katılım ekle', action: 'İzleyici hangi eylemle fikre katkı verecek?', visual: 'Katkıyı görünür kılan görsel düzen nasıl olacak?' },
    en: { name: 'Add participation', action: 'What action will let the audience contribute?', visual: 'What visual arrangement will reveal the contribution?' },
  },
  'Bağlamı değiştir': {
    tr: { name: 'Bağlamı değiştir', action: 'Fikir hangi yeni zaman veya ortamda gerçekleşecek?', visual: 'Yeni bağlamı hangi görsel ayrıntılar anlatacak?' },
    en: { name: 'Change the setting', action: 'What new time or setting will host the idea?', visual: 'Which visual details will communicate the new setting?' },
  },
}

export type LabAnswers = { retained: string; action: string; visual: string; rationale: string }
export type LabDraft = { constraint: CreativeConstraint; concept: string; visual: string; rationale: string }

export function buildLabDraft(constraint: CreativeConstraint, answers: LabAnswers, language: LabLanguage): LabDraft | null {
  if (!creativeConstraints.includes(constraint)) return null
  const { retained, action, visual, rationale } = Object.fromEntries(
    Object.entries(answers).map(([key, value]) => [key, value.trim()])
  ) as LabAnswers
  if (retained.length < 4 || retained.length > 120 || action.length < 12 || action.length > 240 ||
    visual.length < 12 || visual.length > 500 || rationale.length < 8 || rationale.length > 180) return null
  const label = labPrompts[constraint][language].name
  const concept = language === 'tr'
    ? `Korunan öğe · ${retained}\nYeni yaklaşım · ${action}`
    : `Retained element · ${retained}\nNew approach · ${action}`
  return { constraint, concept, visual, rationale: `${label} · ${rationale}` }
}
