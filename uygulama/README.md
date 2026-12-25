# TeklifSahası

Projenin tanıtımı: [README](../README.md) · Plan: [PLAN.md](../PLAN.md) · Ekran taslakları: [taslak](../taslak)

## Teknoloji

- Expo SDK 58 (React Native), TypeScript, Expo Router
- Supabase (PostgreSQL, telefonla giriş, satır bazlı yetki)

## Neler çalışıyor

- Telefonla giriş, üç rol için kayıt, rol bazlı alt menü
- Firma: iş açma (4 adım, fotoğraf, çizim ve liste dosyası, taslak), yayınlanmış kalemi düzenleme, teklif karşılaştırma ve seçme, proje maliyeti, usta davet etme ve malzemeciden fiyat isteme
- Usta ve malzemeci: açık işler (konum ve meslek filtresi), teklif verme (ustada malzeme listesiyle), güncelleme, geri çekme
- Mesajlaşma, numara görünme kuralı, uygulama içi bildirimler, bildirim tercihleri, son teklif hatırlatması
- Rol bazlı profil sayfaları (firmada projeler ve açık işler), önce/sonra fotoğrafları, şikayet/engelleme, sorun bildirme, hesap silme

Çizim ve proje fotoğrafları kapalı depodadır; yalnızca projeyi görebilenler açabilir. Yayınlanmış kalem değişirse eski teklifler güncellenmeden seçilemez.

- Profil fotoğrafı, çalışma saatleri, birden fazla meslek, belge yükleme (uygulama doğrulamaz), favoriler, bölge filtresi
- Sohbette fotoğraf ve dosya, teklif geçmişi, firmanın yalnızca kendisinin gördüğü bütçe
- Yönetim ekranı (şikayetler, askıya alma, meslekler, yasaklı kelimeler), uygunsuz söz süzgeci, günlük sınırlar
- Aydınlatma metni ve kullanım şartları (`src/veri/yasal.json`, web sayfaları için `npm run yasal`)
- İnternet yok uyarısı, askıdaki hesap uyarısı

## Kodu yazıldı, gerçek hizmetle denenmedi

- Telefona düşen anlık bildirim (EAS projesi ve gerçek telefon gerekir)
- SMS gönderimi (`supabase/functions/sms-gonder`; Netgsm hesabı gerekir)

## Henüz yok

- İşe olan uzaklık (“12 km”; harita verisi gerekir)
- Planda sonraya bırakılanlar (`../PLAN.md`)
- Çökme raporlama (hesap gerekir)

## İlk kurulum

1. Node.js 22 veya üstü ve Docker Desktop kurulu olmalı; Docker açık olmalı.
2. `npm install`
3. `npm run db:start` (ilk seferde birkaç GB indirir)
4. `.env.example` dosyasını `.env.local` olarak kopyalayıp adres ve anahtarı yazın.
5. `npm start`, sonra telefondaki Expo Go ile karekodu okutun.

Telefonda denerken `.env.local` içindeki `127.0.0.1` yerine bilgisayarın yerel ağ adresi (ör. `192.168.1.20`) yazılmalı; telefon ve bilgisayar aynı Wi-Fi ağında olmalı.

Yerel denemede SMS gitmez, gerçek numara çalışmaz. Numara `0555 000 00 01` (…02, …03), kod `123456`. (…11–13 otomatik sınama için ayrıldı.)

## Geçici örnek veri

`node scripts/ornek-veri.mjs` ekler, `--sil` kaldırır. Yalnızca yerel sunucuda çalışır.

## Kontrol

`npm run check`: tür kontrolü, kod denetimi ve testler.

Yeni veritabanı değişikliği sonrası: `npx supabase migration up`.

## Klasörler

| Yol | İçerik |
|---|---|
| `src/app` | Ekranlar (dosya adı = adres) |
| `src/ekranlar` | Role göre değişen ana ekranlar |
| `src/bilesenler` | Ortak düğme, alan, şehir seçici |
| `src/lib` | Sunucu bağlantısı ve kurallar |
| `src/veri` | İl ve meslek listeleri |
| `supabase/migrations` | Veritabanı |
| `test` | Testler |

## Yayından önce yapılacaklar

`yayin/YAPILACAKLAR.md`
