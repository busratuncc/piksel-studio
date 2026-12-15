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
}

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
  createdAt: string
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

export function generateCreativeDirection(input: CreativeBriefInput): CreativeDirection {
  const brand = input.brand.trim()
  const audience = input.audience.trim()
  const challenge = input.challenge.trim()
  return {
    title: `${brand} için: Yakından bak`,
    concept: `${brand}, ${audience} için “${challenge}” konusunu ${goalHooks[input.goal]} üzerinden ele alıyor. Fikir, markanın gündelik hayatta küçük ama anlamlı bir fark yaratmasını merkeze alıyor.`,
    message: `${brand}, ${audience} için yeni bir bakış açısı açıyor.`,
    visual: `${input.tone} bir görsel dil; ${toneDirections[input.tone]} kurulmalı. Ana görselde gerçek bir kullanım anı, yanında kısa ve akılda kalıcı bir başlık yer almalı.`,
    starterTasks: ['Referans ve rakip taraması yap', 'Ana mesaj ve başlık alternatifleri yaz', 'İlk görsel yön panosunu hazırla'],
  }
}

export function generateConceptBranches(brief: CreativeBriefInput): ConceptBranchDraft[] {
  const brand = brief.brand.trim()
  const audience = brief.audience.trim()
  const challenge = brief.challenge.trim()
  return [
    { angle: 'İçgörü', title: `${brand} · Görünmeyeni fark et`, concept: `${audience} için “${challenge}” ihtiyacının ardındaki küçük ama gerçek içgörüyü görünür kıl. Fikir, tanıdık bir anı yeni bir bakışla yeniden anlatıyor.`, visual: 'Yakın plan detaylar, gerçek kullanıcı anları ve tek bir güçlü görsel metafor.' },
    { angle: 'Ritüel', title: `${brand} · Günün yeni ritmi`, concept: `${brand} deneyimini ${audience} için günlük hayatın içine yerleştir. “${challenge}” noktasından başlayan fikir, tekrar edilebilir küçük bir marka ritüeli öneriyor.`, visual: 'Günün farklı anlarını izleyen seri kompozisyonlar, sıcak ışık ve ritmik tekrar.' },
    { angle: 'Katılım', title: `${brand} · Fikre sen de katıl`, concept: `${audience} kitlesini “${challenge}” konusunu birlikte şekillendirmeye davet et. Marka, cevabı tek başına vermek yerine topluluğun katkısına alan açıyor.`, visual: 'Kullanıcı katkılarını bir araya getiren modüler grafikler ve paylaşılabilir kısa içerikler.' },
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
  return branches.map(branch => ({ ...branch, selected: branch.id === branchId, decisionNote: branch.id === branchId ? rationale.trim() : '' }))
}
