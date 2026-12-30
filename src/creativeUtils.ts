export type CreativeTone = 'Cesur' | 'Sakin' | 'Oyuncu' | 'Premium'
export type CreativeGoal = 'Farkındalık' | 'Etkileşim' | 'Dönüşüm' | 'Topluluk'

export type CreativeBriefInput = {
  brand: string
  audience: string
  challenge: string
  tone: CreativeTone
  goal: CreativeGoal
}

export type CreativeDirection = {
  title: string
  concept: string
  message: string
  visual: string
  starterTasks: string[]
  brandFit?: string
  guardrailWarnings?: string[]
}

export type BrandMemory = {
  projectId: string
  promise: string
  voiceWords: string[]
  avoidWords: string[]
  palette: string[]
  updatedAt: string
}

export type BrandMemoryInput = Omit<BrandMemory, 'updatedAt'>

export const creativeConstraints = ['Tersine çevir', 'Tek öğeye indir', 'Katılım ekle', 'Bağlamı değiştir'] as const
export type CreativeConstraint = typeof creativeConstraints[number]

export type BriefCriterion = 'audience' | 'challenge' | 'goal' | 'tone' | 'promise'
export type BriefCoverageEntry = { criterion: BriefCriterion; status: 'aligned' | 'needs-work'; evidence: string }
export type BriefCoverageReview = { reviewer: string; entries: BriefCoverageEntry[]; signature: string; reviewedAt: string }

export type ConceptBranch = {
  id: string
  briefId: string
  angle: 'İçgörü' | 'Ritüel' | 'Katılım'
  title: string
  concept: string
  visual: string
  votes: string[]
  selected: boolean
  decisionNote: string
  decidedAt?: string
  createdAt: string
  assessments?: ConceptAssessment[]
  fork?: { parentId: string; constraint: CreativeConstraint; rationale: string }
  briefCoverage?: BriefCoverageReview
}

export const assessmentCriteria = ['brandFit', 'audienceFit', 'originality', 'feasibility'] as const
export type AssessmentCriterion = typeof assessmentCriteria[number]
export type AssessmentScores = Record<AssessmentCriterion, number>
export type ConceptAssessment = { reviewer: string; scores: AssessmentScores; note: string; updatedAt: string }

export function upsertConceptAssessment(existing: ConceptAssessment[], reviewer: string, scores: AssessmentScores, note: string, now = new Date()): ConceptAssessment[] {
  const identity = reviewer.trim(); const comment = note.trim()
  if (!identity || assessmentCriteria.some(key => !Number.isInteger(scores[key]) || scores[key] < 1 || scores[key] > 5)) throw new Error('Her ölçüt için 1–5 arasında bir puan seç.')
  if (comment.length > 300) throw new Error('Not en fazla 300 karakter olabilir.')
  return [...existing.filter(item => item.reviewer !== identity), { reviewer: identity, scores: { ...scores }, note: comment, updatedAt: now.toISOString() }]
}

export function summarizeConceptAssessments(items: ConceptAssessment[] = []) {
  const valid = items.filter(item => item && item.scores && assessmentCriteria.every(key => Number.isInteger(item.scores[key]) && item.scores[key] >= 1 && item.scores[key] <= 5))
  if (!valid.length) return null
  const averages = Object.fromEntries(assessmentCriteria.map(key => [key, valid.reduce((sum, item) => sum + item.scores[key], 0) / valid.length])) as AssessmentScores
  return { count: valid.length, averages, overall: assessmentCriteria.reduce((sum, key) => sum + averages[key], 0) / assessmentCriteria.length }
}

export type ConceptBranchDraft = Pick<ConceptBranch, 'angle' | 'title' | 'concept' | 'visual'>

const toneDirections: Record<CreativeTone, string> = {
  Cesur: 'yüksek kontrast, net tipografi ve beklenmedik kadrajlarla',
  Sakin: 'ferah boşluklar, yumuşak geçişler ve doğal dokularla',
  Oyuncu: 'ritmik formlar, canlı renk vurguları ve küçük sürprizlerle',
  Premium: 'ölçülü detaylar, rafine malzeme hissi ve güçlü tipografik hiyerarşiyle',
}

const goalHooks: Record<CreativeGoal, string> = {
  Farkındalık: 'ilk bakışta hatırlanacak bir marka anı',
  Etkileşim: 'insanları fikre katılmaya çağıran bir deneyim',
  Dönüşüm: 'tereddüdü azaltan ve bir sonraki adımı görünür kılan bir akış',
  Topluluk: 'insanların kendinden bir parça bulacağı ortak bir alan',
}

export function findAvoidedTerms(text: string, terms: string[]): string[] {
  const normalized = text.toLocaleLowerCase('tr-TR')
  return [...new Set(terms.map(term => term.trim()).filter(Boolean).filter(term => normalized.includes(term.toLocaleLowerCase('tr-TR'))))]
}

export function generateCreativeDirection(input: CreativeBriefInput, memory?: BrandMemoryInput): CreativeDirection {
  const brand = input.brand.trim()
  const audience = input.audience.trim()
  const challenge = input.challenge.trim()
  return {
    title: `${brand} için: Yakından bak`,
    concept: `${brand}, ${audience} için “${challenge}” konusunu ${goalHooks[input.goal]} üzerinden ele alıyor. Fikir, markanın gündelik hayatta küçük ama anlamlı bir fark yaratmasını merkeze alıyor.${memory?.promise ? ` Marka vaadiyle bağı: ${memory.promise}.` : ''}`,
    message: `${brand}, ${audience} için yeni bir bakış açısı açıyor.`,
    visual: `${input.tone} bir görsel dil; ${toneDirections[input.tone]} kurulmalı. Ana görselde gerçek bir kullanım anı, yanında kısa ve akılda kalıcı bir başlık yer almalı.${memory?.palette.length ? ` Marka paleti: ${memory.palette.join(' · ')}.` : ''}`,
    starterTasks: ['Referans ve rakip taraması yap', 'Ana mesaj ve başlık alternatifleri yaz', 'İlk görsel yön panosunu hazırla'],
    brandFit: memory ? [memory.promise && `Vaat · ${memory.promise}`, memory.voiceWords.length && `Ton · ${memory.voiceWords.join(' · ')}`, memory.palette.length && `Renk · ${memory.palette.join(' · ')}`].filter(Boolean).join('  /  ') : undefined,
    guardrailWarnings: memory ? findAvoidedTerms(`${brand} ${audience} ${challenge}`, memory.avoidWords) : [],
  }
}

export function generateConceptBranches(brief: CreativeBriefInput, memory?: BrandMemoryInput): ConceptBranchDraft[] {
  const brand = brief.brand.trim()
  const audience = brief.audience.trim()
  const challenge = brief.challenge.trim()
  return [
    { angle: 'İçgörü', title: `${brand} · Görünmeyeni fark et`, concept: `${audience} için “${challenge}” ihtiyacının ardındaki küçük ama gerçek içgörüyü görünür kıl. Fikir, tanıdık bir anı yeni bir bakışla yeniden anlatıyor.${memory?.promise ? ` Yön, “${memory.promise}” vaadini destekliyor.` : ''}`, visual: `Yakın plan detaylar, gerçek kullanıcı anları ve tek bir güçlü görsel metafor.${memory?.palette.length ? ` Palet ${memory.palette.join(' · ')} ile sınırlı.` : ''}` },
    { angle: 'Ritüel', title: `${brand} · Günün yeni ritmi`, concept: `${brand} deneyimini ${audience} için günlük hayatın içine yerleştir. “${challenge}” noktasından başlayan fikir, tekrar edilebilir küçük bir marka ritüeli öneriyor.${memory?.voiceWords.length ? ` İletişim tonu ${memory.voiceWords.join(' · ')} çizgisinde.` : ''}`, visual: `Günün farklı anlarını izleyen seri kompozisyonlar, sıcak ışık ve ritmik tekrar.${memory?.palette.length ? ` Marka renkleri ${memory.palette.join(' · ')}.` : ''}` },
    { angle: 'Katılım', title: `${brand} · Fikre sen de katıl`, concept: `${audience} kitlesini “${challenge}” konusunu birlikte şekillendirmeye davet et. Marka, cevabı tek başına vermek yerine topluluğun katkısına alan açıyor.${memory?.promise ? ` Katkı deneyimi “${memory.promise}” vaadiyle bağ kuruyor.` : ''}`, visual: `Kullanıcı katkılarını bir araya getiren modüler grafikler ve paylaşılabilir kısa içerikler.${memory?.palette.length ? ` Renk paleti ${memory.palette.join(' · ')}.` : ''}` },
  ]
}

export function toggleConceptVote(votes: string[], memberId: string): string[] {
  const member = memberId.trim()
  if (!member) return votes
  return votes.includes(member) ? votes.filter(vote => vote !== member) : [...votes, member]
}

export function chooseConceptBranch(branches: ConceptBranch[], branchId: string, rationale: string): ConceptBranch[] {
  if (rationale.trim().length < 8) throw new Error('Karar notu en az 8 karakter olmalı.')
  if (!branches.some(branch => branch.id === branchId)) throw new Error('Seçilen fikir kolu bulunamadı.')
  const decidedAt = new Date().toISOString()
  return branches.map(branch => ({ ...branch, selected: branch.id === branchId, decisionNote: branch.id === branchId ? rationale.trim() : '', decidedAt: branch.id === branchId ? decidedAt : undefined }))
}
