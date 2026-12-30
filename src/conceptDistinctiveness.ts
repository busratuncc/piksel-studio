import type { ConceptBranch, CreativeBriefInput, BrandMemoryInput } from './creativeUtils'

const stopWords = new Set('bir için ile gibi daha olan olarak ama veya hem bu şu ile her kadar göre üzerinden marka fikri fikir yön yönü kullan kullanıcı kullanıcılar deneyim gerçek yeni güçlü kısa görsel'.split(' '))

function words(text: string, excluded: Set<string>) {
  return new Set((text.normalize('NFC').toLocaleLowerCase('tr-TR').match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter(word => word.length >= 4 && !stopWords.has(word) && !excluded.has(word)))
}

export function compareConceptDirections(branches: ConceptBranch[], brief: CreativeBriefInput, memory?: BrandMemoryInput) {
  const excluded = words([brief.brand, brief.audience, brief.challenge, memory?.promise ?? '', ...(memory?.voiceWords ?? []), ...(memory?.palette ?? [])].join(' '), new Set())
  const compare = (a: string, b: string) => {
    const left = words(a, excluded); const right = words(b, excluded)
    const shared = [...left].filter(word => right.has(word)).sort()
    const uniqueA = [...left].filter(word => !right.has(word)).sort()
    const uniqueB = [...right].filter(word => !left.has(word)).sort()
    const enough = left.size >= 4 && right.size >= 4
    const overlap = enough ? shared.length / (shared.length + uniqueA.length + uniqueB.length) : null
    return { shared, uniqueA, uniqueB, overlap, high: overlap !== null && overlap >= 0.45 && shared.length >= 3 }
  }
  return branches.flatMap((left, index) => branches.slice(index + 1).map(right => ({
    left, right, concept: compare(left.concept, right.concept), visual: compare(left.visual, right.visual)
  })))
}

export function validateConceptRefinement(input: { title: string; concept: string; visual: string }) {
  if (input.title.trim().length < 4 || input.title.trim().length > 100) return 'Başlık 4–100 karakter olmalı.'
  if (input.concept.trim().length < 12 || input.concept.trim().length > 600) return 'Konsept 12–600 karakter olmalı.'
  if (input.visual.trim().length < 12 || input.visual.trim().length > 600) return 'Görsel yön 12–600 karakter olmalı.'
  return null
}
