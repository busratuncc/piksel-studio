import type { Task } from './types'

const plans: Record<string, Array<{ title: string; description: string }>> = {
  'Marka kimliği': [
    { title: 'Marka hedefini ve başarı ölçütünü netleştir', description: 'Müşteri görüşmesi, hedef kitle, marka vaadi ve başarı sinyallerini kısa bir briefte topla.' },
    { title: 'Kategori ve rakip görünümünü araştır', description: 'Rakiplerin görsel dilini, konumlandırmasını ve pazardaki boşlukları karşılaştır.' },
    { title: 'Görsel yön panosu hazırla ve onay al', description: 'Renk, tipografi, malzeme ve fotoğraf dili seçeneklerini bir arada sun.' },
    { title: 'Logo yönlerini geliştir ve seçimi netleştir', description: 'Onaylanan görsel yönden hareketle ayırt edici logo alternatifleri oluştur.' },
    { title: 'Kimlik sistemini ve temel uygulamaları tasarla', description: 'Logo ailesi, tipografi, renkler ve gerekli marka uygulamalarını tamamla.' },
    { title: 'Marka kılavuzunu ve teslim paketini hazırla', description: 'Onaylı dosyaları, kullanım notlarını ve dışa aktarımları düzenleyip teslim et.' },
  ],
  'Dijital ürün': [
    { title: 'Ürün problemini ve başarı sinyalini doğrula', description: 'Kullanıcı ihtiyacını, ürün hedefini ve başarıyı gösterecek ölçütü netleştir.' },
    { title: 'Kullanıcı akışını ve bilgi mimarisini kur', description: 'Temel senaryoları, ekran ilişkilerini ve içerik yapısını haritala.' },
    { title: 'Tel kafesleri ve prototip kapsamını hazırla', description: 'Kritik akışlar için düşük ayrıntılı ekranlar ve test edilebilir prototip oluştur.' },
    { title: 'Prototipi kullanıcılarla test et', description: 'Görev tamamlama, anlaşılabilirlik ve sürtünme noktalarını gözlemle.' },
    { title: 'Arayüz sistemini ve ekranları tamamla', description: 'Test bulgularını tasarıma yansıt, bileşenleri ve temel durumları tanımla.' },
    { title: 'Geliştirme devrini ve kalite ölçütlerini hazırla', description: 'Ekran durumları, etkileşimler ve kabul ölçütlerini teslim paketine ekle.' },
  ],
  'Web tasarımı': [
    { title: 'Site hedefini ve içerik envanterini netleştir', description: 'Kullanıcı ihtiyacını, içerikleri, gerekli sayfaları ve ölçüm hedefini belirle.' },
    { title: 'Site haritası ve ana kullanıcı akışlarını çıkar', description: 'Sayfa hiyerarşisini ve kullanıcıların tamamlaması gereken temel işleri düzenle.' },
    { title: 'Tel kafesleri ve görsel yönü onaya sun', description: 'Önce sayfa yapısını doğrula, sonra görsel dil alternatiflerini değerlendir.' },
    { title: 'Duyarlı sayfa tasarımlarını tamamla', description: 'Öncelikli ekran boyutları, durumlar ve bileşenleri tasarla.' },
    { title: 'Erişilebilirlik ve içerik kalite kontrolü yap', description: 'Kontrastı, klavye kullanımını, metinleri ve temel etkileşimleri kontrol et.' },
    { title: 'Uygulama notlarını ve teslim dosyalarını hazırla', description: 'Ölçü, davranış, içerik ve görsel varlıkları geliştirme ekibine aktar.' },
  ],
  'Kampanya': [
    { title: 'Kampanya hedefini ve hedef kitleyi tanımla', description: 'İletişim hedefini, kitleyi, ana mesajı ve başarı ölçütünü belirle.' },
    { title: 'Yaratıcı konsept yönlerini geliştir', description: 'Ana içgörüye dayalı farklı yaratıcı yaklaşım ve mesaj alternatifleri oluştur.' },
    { title: 'Ana görsel dili ve mesajı onaylat', description: 'Kampanyanın ana fikrini taşıyan görsel ve metin yönünü netleştir.' },
    { title: 'Kanal uyarlamalarını üret', description: 'Onaylı yönü mecra formatlarına ve boyutlarına uygun hale getir.' },
    { title: 'Yayın öncesi içerik ve kalite kontrolü yap', description: 'Dosya, metin, bağlantı, format ve marka kullanımını kontrol et.' },
    { title: 'Yayın paketini ve performans notlarını teslim et', description: 'Kanal dosyalarını düzenle ve sonradan ölçülecek sinyalleri ekle.' },
  ],
  'İllüstrasyon': [
    { title: 'Briefi ve kullanım koşullarını netleştir', description: 'Kullanım yeri, boyut, teknik gereklilik, hedef kitle ve duyguyu tanımla.' },
    { title: 'Görsel referans ve stil yönünü belirle', description: 'Referansları derle, stil sınırlarını ve üretim tekniğini kararlaştır.' },
    { title: 'Eskiz alternatifleri hazırla', description: 'Kompozisyon ve anlatım açısından farklı hızlı yönler üret.' },
    { title: 'Seçilen yönü geliştir ve ara kontrol al', description: 'Onaylı eskizi detaylandır, geri bildirimle yönü erken doğrula.' },
    { title: 'Final illüstrasyonu ve gerekli varyantları üret', description: 'Renk, oran ve kullanım alanlarına göre son görselleri tamamla.' },
    { title: 'Dışa aktarım ve kullanım notlarını teslim et', description: 'Dosya formatlarını, isimlendirmeyi ve gerekli kullanım bilgilerini düzenle.' },
  ],
  'Diğer': [
    { title: 'İşin hedefini ve başarı sinyalini netleştir', description: 'Beklenen değişimi, hedef kitleyi ve teslim ölçütünü yazılı hale getir.' },
    { title: 'Araştırma ve referansları derle', description: 'Mevcut durumu incele, kararları etkileyen girdileri bir araya getir.' },
    { title: 'İlk yönü üret ve erken geri bildirim al', description: 'Düşük maliyetli ilk taslağı çıkarıp varsayımları doğrula.' },
    { title: 'Geri bildirimle çözümü geliştir', description: 'Kararlaştırılan düzenlemeleri uygula ve sonucu kontrol et.' },
    { title: 'Son kalite kontrolünü yap ve teslim et', description: 'Kapsam, teknik kalite ve teslim dosyalarını son kez gözden geçir.' },
  ],
}
const phaseHours: Record<string, number[]> = {
  'Marka kimliği': [2, 4, 3, 5, 8, 3],
  'Dijital ürün': [4, 5, 6, 8, 10, 4],
  'Web tasarımı': [4, 5, 7, 10, 6, 4],
  'Kampanya': [3, 5, 6, 7, 4, 3],
  'İllüstrasyon': [2, 3, 6, 5, 10, 2],
  'Diğer': [3, 3, 4, 5, 3],
}

export function getProjectKickoffPlan(category: string) {
  const key = plans[category] ? category : 'Diğer'
  return plans[key].map((step, index) => ({ ...step, estimateHours: phaseHours[key][index] ?? 3 }))
}

export function buildProjectKickoffTasks(category: string, deadline: string, assignee: string): Array<Omit<Task, 'id'> & { id: string }> {
  const steps = getProjectKickoffPlan(category)
  const ids = steps.map(() => crypto.randomUUID())
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  const due = new Date(`${deadline}T12:00:00`)
  const availableDays = Number.isFinite(due.getTime()) ? Math.max(0, Math.ceil((due.getTime() - today.getTime()) / 86400000)) : 0
  return steps.map((step, index) => {
    const plannedDate = new Date(today)
    plannedDate.setDate(today.getDate() + Math.ceil((index + 1) * availableDays / steps.length))
    const taskDue = `${plannedDate.getFullYear()}-${String(plannedDate.getMonth() + 1).padStart(2, '0')}-${String(plannedDate.getDate()).padStart(2, '0')}`
    return {
      id: ids[index],
      title: step.title,
      description: step.description,
      status: 'Yapılacak',
      assignee,
      due: taskDue,
      estimateHours: step.estimateHours,
      priority: 'Orta',
      labels: ['Tasarım'],
      subtasks: [],
      dependsOn: index ? [ids[index - 1]] : [],
      activity: [],
    }
  })
}

export function selectProjectKickoffTasks(tasks: Array<Omit<Task, 'id'> & { id: string }>, selectedTitles: string[]) {
  const selected = new Set(selectedTitles)
  let previousId: string | undefined
  return tasks.filter(task => selected.has(task.title)).map(task => {
    const selectedTask = { ...task, dependsOn: previousId ? [previousId] : [] }
    previousId = task.id
    return selectedTask
  })
}
