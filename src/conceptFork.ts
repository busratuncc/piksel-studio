import { creativeConstraints, type ConceptBranch, type CreativeConstraint } from './creativeUtils'
import { validateConceptRefinement } from './conceptDistinctiveness'

export type ConceptForkDraft = { title: string; concept: string; visual: string; constraint: CreativeConstraint; rationale: string }

export const constraintPrompts: Record<CreativeConstraint, [string, string]> = {
  'Tersine çevir': ['Fikrin temel varsayımını tersine çevir. Ne değişir?', 'Reverse the central assumption. What changes?'],
  'Tek öğeye indir': ['Yalnızca bir öğe kalsaydı fikri nasıl anlatırdın?', 'How would the idea work with just one element?'],
  'Katılım ekle': ['İzleyici fikrin oluşumuna nasıl katkıda bulunabilir?', 'How could the audience contribute to the idea?'],
  'Bağlamı değiştir': ['Fikri farklı bir ortamda veya zamanda yeniden düşün.', 'Reimagine the idea in a different setting or time.']
}

export function validateConceptFork(parent: ConceptBranch, draft: ConceptForkDraft, siblings: ConceptBranch[]) {
  const refinement = validateConceptRefinement(draft)
  if (refinement) return refinement
  if (!creativeConstraints.includes(draft.constraint)) return 'Geçerli bir yaratıcı kısıt seç.'
  if (draft.rationale.trim().length < 8 || draft.rationale.trim().length > 220) return 'Değişiklik gerekçesi 8–220 karakter olmalı.'
  const normalize = (value: string) => value.trim().toLocaleLowerCase('tr-TR')
  if (siblings.some(branch => normalize(branch.title) === normalize(draft.title))) return 'Bu brief’te aynı başlıkla bir yön var.'
  if (normalize(parent.concept) === normalize(draft.concept) && normalize(parent.visual) === normalize(draft.visual)) return 'Konsept veya görsel yönde bir değişiklik yap.'
  return null
}
