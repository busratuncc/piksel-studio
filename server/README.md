# Piksel Studio sunucusu

Node.js servisi giriş e-postası kodlarını ve isteğe bağlı bulut yedeği eşitlemesini sağlar. Resend anahtarını yalnızca sunucu ortamında tut. Anahtarı `VITE_` değişkenine, Android dosyalarına veya Git'e koyma.

## Yerel geliştirme

1. `server/.env.example` dosyasını `server/.env` olarak kopyala. `RESEND_API_KEY` ve Resend'de doğrulanmış bir gönderici olan `MAIL_FROM` değerlerini ayarla.
2. Proje kökünde `npm --prefix server start` komutunu çalıştır.
3. Ayrı terminalde `npm run dev` çalıştır. Vite, `/api` isteklerini 8787 portuna yönlendirir.
4. Raporlar sayfasındaki Bulut eşitleme bölümünde e-postanı kodla doğrula. İlk doğrulamada o e-postaya ait bulut hesabı oluşturulur. Gönderme ve geri yükleme ayrı onay gerektirir.

`npm test` sunucu testlerini de çalıştırır. Testler sahte e-posta göndericisi kullanır ve gerçek e-posta göndermez.

## Sunucu kurulumu

- Node servisini HTTPS ters vekilinin arkasında çalıştır. `/api/` yollarını servise yönlendir. Web uygulaması aynı kökten sunulabilir.
- Kalıcı ve herkese açık web dizininin dışında bir `CLOUD_DATA_FILE` yolu tanımla. Varsayılan yol `server/data/cloud.json` olur. Dosya hesap e-postalarını, oturum özeti kayıtlarını ve çalışma alanlarını içerir. Dosya erişimini servis kullanıcısıyla sınırla ve sunucu yedeklemesini ayrıca yapılandır.
- Ayrı bir web kökeni veya Android uygulaması kullanılıyorsa `CLOUD_ALLOWED_ORIGINS` içinde izin verilen tam kökenleri belirt. Android Capacitor için varsayılan örnek `https://localhost` olur. Android derlemesinde `VITE_CLOUD_API_BASE` değerini HTTPS sunucu kökü olarak ayarla, örneğin `https://studio.example.com`. Bu değer derlemeye gömülür ve gizli bilgi içermemelidir.
- `RESEND_API_KEY` ve `MAIL_FROM` sunucuda yapılandırılmalıdır. Gönderici alan adı Resend'de doğrulanmış olmalıdır.

## Kapsam ve sınırlar

Bulut alanı doğrulanmış e-posta başına ayrıdır. Eşitleme tam çalışma alanı yedeğini taşır. Sürüm numarası uyuşmazsa sunucu yazmayı reddeder ve kullanıcıdan durumu yenilemesini ister. Otomatik birleştirme yapılmaz. Mevcut yerel giriş ve demo SMS akışları değişmedi.

Sunucu her hesap için son beş önceki bulut sürümünü saklar. Raporlar ekranından bir sürüm geri getirildiğinde yeni bir bulut sürümü oluşturulur. Cihazdaki veriler ancak ayrıca cihaza indirme işlemi onaylanırsa değişir. Eski sürümler saklama sınırı aşıldığında silinir.

Bu dosya tabanlı servis tek süreç için tasarlanmıştır. Birden fazla sunucu süreci, ortak ekip üyeliği veya yüksek trafik için işlemsel bir veritabanı, paylaşılan hız sınırı deposu ve ek güvenlik incelemesi gerekir. Oturum belirteci tarayıcı oturum depolamasında tutulur ve 24 saat sonra sona erer. Üretime çıkmadan önce HTTPS, erişim denetimi, veri saklama ve silme süreçlerini değerlendir.
