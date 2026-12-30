# Piksel Studio

Yaratıcı ekipler için React ve TypeScript ile hazırlanmış proje ve görev takip uygulaması.

## Çalıştırma

```bash
npm install
npm run dev
```

Üretim derlemesi için `npm run build`, derlemeyi yerelde görüntülemek için `npm run preview` komutlarını kullan.

## Testler

`npm test` ile görev filtreleme/sıralama, tarih sınırları, CSV formül güvenliği ve kayıt formu doğrulama testleri çalışır.

## Neler var?

- React Router ile genel bakış, projeler, yeni proje ve proje detay sayfaları
- Demo giriş/çıkış akışı (`ece@piksel.studio` / `piksel2026`)
- Hesap oluşturma akışı, 245 bölgeyi arayabilen ülke kodu seçimi, parola gücü göstergesi ve simüle edilen SMS OTP (`246810`)
- Parolayı unuttum akışı, kayıtlı e-posta/telefon eşleştirmesi, OTP adımı ve parola yenileme
- Kayıtta zorunlu kullanım koşulları ve gizlilik bilgilendirmesi onayı, isteğe bağlı e-posta duyurusu izni
- Projeleri arama, durumlarına göre filtreleme ve ada/tarihe göre sıralama; hızlı arama için `Ctrl/⌘ + K`
- Proje oluşturma, düzenleme ve onay adımlı silme
- Form alanı doğrulama ve kayıt sırasında kullanıcı geri bildirimi
- Kanban görev panosu: görev ekleme, çoğaltma, düzenleme, silme, arama, açıklama/teslim notu, tasarım/içerik/geliştirme/inceleme etiketleri ve etiket filtresi, sorumlu kişi filtresi, teslim tarihi filtresi (geciken, bugün, yaklaşan), tıklanabilir görev özeti (tümü, devam eden, geciken, tamamlanan), görev kartlarında teslimat uyarıları ve tüm filtreleri sıfırlama, öncelik belirleme/filtreleme, alt adım kontrol listeleri ve sütunlar arasında sürükleyip bırakma, pano/liste görünümü, görünüm tercihini hatırlama ve filtrelenmiş görevleri Excel uyumlu CSV dışa aktarma ve öncelik/teslim tarihi/görev adına göre sıralama
- Proje panosunda açık göreve bağlanabilen, 25/50 dakikalık ve tarayıcıda hatırlanan Pomodoro odak sayacı
- Ekip iş yükü görünümü ve teslim tarihine göre filtrelenebilen raporlar
- Raporları seçili tarih aralığına göre CSV indirme ve tüm proje verilerini JSON yedeği olarak dışa aktarma
- Görev panosunda açık göreve bağlanabilen, 25/50 dakikalık ve tarayıcıda hatırlanan Pomodoro odak sayacı
- Türkçe ve İngilizce arayüz, seçimin tarayıcıda hatırlanması
- Açık ve koyu tema, seçimin tarayıcıda hatırlanması
- Görev tarihlerinden hesaplanan odak önerisi ve riskli görev bağlantıları
- Teslimi yaklaşan görevleri ve zamanlanmış anımsatıcıları gösteren, okunma durumu tarayıcıda saklanan bildirim merkezi; uygulama açıkken 15 saniyede bir kontrol edilen görev anımsatıcıları ve görevlerde etkinlik geçmişi
- Ana ekranda 7 günlük görev planı, kişilere göre iş yükü ve proje ilerleme özeti
- Görev ve proje teslimlerini filtreleyip aylar arasında gezebildiğin aylık takvim ve seçili gün ajandası
- Takvimde seçili ayı ve kayıt türünü `.ics` dosyası olarak dışa aktarma. Dosya görev, alt adım, proje ve inceleme tarihlerini tüm gün etkinlikleri olarak içerir ve takvim uygulamalarına içe aktarılabilir.
- Farklı ekran boyutlarına uyum sağlayan responsive arayüz
- Fikir Atölyesi’nde kayıtlı brief’in fikir ağacından açılan konsept karşılaştırması. Marka uyumu, hedef kitle uyumu, özgünlük ve uygulanabilirlik puanları kişi başına saklanır. Ekip, eşit ağırlıklı ortalamaları inceleyip seçimini gerekçelendirebilir.
- Proje detayındaki Yaratıcı denemeler alanında hipotez, iki varyant, başarı olayı ve minimum gözlem hedefi kaydedilir. Sonuçlar başarı oranlarını ve yüzde puanı farkını gösterir. Karşılaştırma betimseldir ve istatistiksel anlamlılık testi yapmaz. Denemeler proje ve çalışma alanı yedeklerine dahildir.
- Yaratıcı teslim dosyası, deneme hipotezlerini, varyantları, gözlem sayılarını ve sonuçları bir araya getirir. Aynı kayıtlar Markdown çıktısına da eklenir.
- Öğrenim arşivinden mevcut bir projeye sorumlu ve teslim tarihiyle görev eklenebilir. Arşiv, öğrenimin kullanıldığı projeleri ve görev durumlarını gösterir. Görevler kaynak öğrenimin kaydedildiği andaki kopyasını ve proje bağlantısını taşır.
- Renk Laboratuvarı, paleti ve metin eşleşmesini protan, deutan ve tritan simülasyonlarında önizler. Tam şiddet matrisleri [Machado, Oliveira ve Fernandes (2009)](https://doi.org/10.1109/TVCG.2009.113) modelinden alınır. Ara şiddetler kimlik matrisiyle yaklaşık olarak harmanlanır. Önizleme gerçek kullanıcı testinin yerini tutmaz.
- Proje detayındaki Teslim senaryosu, seçilen açık görevi ve ona bağlı açık işleri 1–30 takvim günü kaydırmanın etkisini önizler. Onayla uygulandığında görev tarihleri ve anımsatıcılar kayar, proje teslim tarihi sabit kalır. Plan değişmişse yeniden hesaplama gerekir.
- Senaryo geçmişi son beş uygulamayı ve görevlerin önceki/yeni tarihlerini saklar. Son uygulama, görev planı değişmemişse onayla geri alınabilir. Geçmiş proje ve çalışma alanı yedeklerine dahildir.
- Proje detayındaki Yaratıcı karar haritası, bağlı brief’leri, konseptleri, denemeleri, kararları, geri bildirimleri ve görevleri birlikte inceler. Karar ve geri bildirim bağlantıları görev kimliklerini kullanır. Konsept ve denemeler yalnızca tekil başlık eşleşmesinde bağlanır.
- `src/api.ts` içinde gecikmeli, asenkron sahte REST/JSON servisi; veriler `localStorage` içinde, demo oturumu `sessionStorage` içinde tutulur

Yeni projeler ve görev değişiklikleri tarayıcıda saklanır. Başlangıç projeleri ilk açılışta örnek veri olarak yüklenir. Giriş, hesap ve OTP adımları prototip akışıdır. SMS gönderilmez, telefon numarası teyit edilmez. Hukuk metinleri örnek amaçlıdır ve gerçek ürün için düzenlenmelidir. Demo hesap parolaları bu tarayıcıda PBKDF2 özeti olarak saklanır.

Raporlar sayfasındaki Bulut eşitleme bölümü, e-posta koduyla doğrulanan hesaba tam çalışma alanı yedeğini isteğe bağlı olarak gönderir ve geri yükler. Sürüm çakışmalarında gönderim durdurulur. Sunucu ve Android yapılandırması için [sunucu kurulumunu](server/README.md) incele.
