import type { ConceptBranch } from './creativeUtils'

export type ArchiveDirection = {
  projectId: string; briefId: string; brand: string; branch: ConceptBranch; palette: string[]
}

const stopWords = new Set('bir için ile gibi daha olan olarak ama veya hem bu şu her kadar göre üzerinden marka fikri fikir yön yönü kullan kullanıcı kullanıcılar deneyim gerçek yeni güçlü kısa görsel the and with from that this for into brand visual concept'.split(' '))
function tokens(text: string) {
  return new Set((text.normalize('NFC').toLocaleLowerCase('tr-TR').match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter(word => word.length >= 4 && !stopWords.has(word)))
}
function compareText(left: string, right: string) {
  const a = tokens(left); const b = tokens(right)
  const shared = [...a].filter(word => b.has(word)).sort()
  const enough = a.size >= 4 && b.size >= 4
  return { shared, overlap: enough ? shared.length / (a.size + b.size - shared.length) : null }
}
function colors(palette: string[]) {
  return new Set(palette.map(color => color.trim().toUpperCase()).filter(color => /^#[0-9A-F]{6}$/.test(color)))
}

export function compareCreativeArchive(current: ArchiveDirection, archive: ArchiveDirection[]) {
  const currentColors = colors(current.palette)
  return archive.filter(item => item.projectId && item.projectId !== current.projectId).map(item => {
    const concept = compareText(current.branch.concept, item.branch.concept)
    const visual = compareText(current.branch.visual, item.branch.visual)
    const sharedColors = [...colors(item.palette)].filter(color => currentColors.has(color)).sort()
    const comparable = [concept.overlap, visual.overlap].filter((value): value is number => value !== null)
    const textOverlap = comparable.length ? comparable.reduce((sum, value) => sum + value, 0) / comparable.length : null
    return { item, concept, visual, sharedColors, textOverlap }
  }).sort((a, b) => (b.textOverlap ?? -1) - (a.textOverlap ?? -1) ||
    b.sharedColors.length - a.sharedColors.length || a.item.brand.localeCompare(b.item.brand, 'tr') ||
    a.item.branch.title.localeCompare(b.item.branch.title, 'tr') || a.item.branch.id.localeCompare(b.item.branch.id))
}
