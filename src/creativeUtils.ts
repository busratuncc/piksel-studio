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
