# TeklifSahası

İnşaat firmalarını, ustaları ve malzemecileri tek uygulamada buluşturan **teklif ve haberleşme** uygulaması. Android ve iPhone için Expo (React Native) ile geliştiriliyor.

Firma işi açar, ustalar ve malzemeciler fiyat verir, firma karşılaştırıp seçer; taraflar mesajla ya da telefonla anlaşır. Uygulama **sözleşme ve ödeme işi yapmaz.**

📄 [Tanıtım sunumu (PDF)](docs/TeklifSahasi-sunum.pdf)

> **Durum:** Geliştirme aşamasında, henüz yayında değil. Bilgisayarda yerel sunucuyla çalışıyor; gerçek telefonda, gerçek SMS ve bildirim hizmetiyle denenmedi.

Ekranlardaki kişiler, firmalar ve fiyatlar örnektir.

## Nasıl işliyor?

1. **Firma** projeyi girer ve bölümlere ayırır (mantolama 1.200 m², boya 2.100 m² gibi).
2. **Usta** bölgesine ve mesleğine uyan işleri görüp işçilik teklifi verir.
3. **Malzemeci** sattığı ürünlere uyan talepleri görüp satır satır fiyat verir.
4. **Firma** teklifleri yan yana karşılaştırır, seçer ve proje maliyetini görür.

## Ekranlar

### Giriş

Şifre yok: telefon numarası ve SMS kodu.

| Numaranı yaz | Kim olduğunu seç |
|:---:|:---:|
| <img src="docs/ekranlar/giris.png" width="240" alt="Telefon numarasıyla giriş ekranı"> | <img src="docs/ekranlar/rol.png" width="240" alt="Rol seçme ekranı"> |

### İnşaat firması

| Projeler | İş açma | Proje sayfası |
|:---:|:---:|:---:|
| <img src="docs/ekranlar/f-projeler.png" width="240" alt="Firmanın proje listesi"> | <img src="docs/ekranlar/f-yeni.png" width="240" alt="Yapılacak işleri seçme"> | <img src="docs/ekranlar/f-proje.png" width="240" alt="Proje sayfası"> |

| Teklif karşılaştırma | Proje maliyeti | Usta ve malzemeci arama |
|:---:|:---:|:---:|
| <img src="docs/ekranlar/f-teklifler.png" width="240" alt="Teklifleri karşılaştırma"> | <img src="docs/ekranlar/f-maliyet.png" width="240" alt="Proje maliyeti"> | <img src="docs/ekranlar/f-ara.png" width="240" alt="Usta arama"> |

### Usta

| İş fırsatları | İş ayrıntısı | Teklif verme |
|:---:|:---:|:---:|
| <img src="docs/ekranlar/u-isler.png" width="240" alt="Açık işler listesi"> | <img src="docs/ekranlar/u-is.png" width="240" alt="İş ayrıntısı"> | <img src="docs/ekranlar/u-teklif.png" width="240" alt="Teklif formu"> |

| Profil | Sohbet |
|:---:|:---:|
| <img src="docs/ekranlar/u-profil.png" width="240" alt="Usta profili"> | <img src="docs/ekranlar/u-sohbet.png" width="240" alt="Firma ile sohbet"> |

### Malzemeci

| Gelen talepler | Fiyat verme |
|:---:|:---:|
| <img src="docs/ekranlar/m-talepler.png" width="240" alt="Malzeme talepleri"> | <img src="docs/ekranlar/m-fiyat.png" width="240" alt="Satır satır fiyat verme"> |

## Özellikler

- Telefonla giriş ve üç role özel ekranlar
- Dört adımda iş açma (fotoğraf, çizim, liste dosyası, taslak)
- Teklif verme, güncelleme, geri çekme, karşılaştırma ve maliyet toplamı
- Şehir, ilçe ve meslek filtresi, favoriler, iş için usta davet etme
- Mesajlaşma, fotoğraf ve dosya gönderme, arama ve WhatsApp
- Numaranın kime görüneceğine dair kurallar ve bildirim tercihleri
- Profil, yapılan işler, önce/sonra fotoğrafları
- Şikayet, engelleme, hesap silme ve yönetim ekranı

## Teknoloji

| Alan | Kullanılan |
|---|---|
| Mobil uygulama | Expo SDK 58, React Native, TypeScript, Expo Router, TanStack Query |
| Sunucu | Supabase: PostgreSQL, telefonla giriş, satır bazlı yetki, dosya deposu |

## Bilgisayarda çalıştırma

Node.js 22 veya üstü ve Docker Desktop gerekir.

```bash
cd uygulama
npm install
npm run db:start            # yerel sunucu; ilk seferde birkaç GB indirir
cp .env.example .env.local  # sunucu adresi ve anahtarını yazın
npm start
```

Deneme için numara `0555 000 00 01`, kod `123456` (yalnızca yerel sunucuda). Telefondan deneme, örnek veri ve testler: [uygulama/README.md](uygulama/README.md)

## Klasörler

| Yol | İçerik |
|---|---|
| [PLAN.md](PLAN.md) | Ayrıntılı proje planı |
| [taslak/](taslak) | İlk ekran taslakları |
| [uygulama/](uygulama) | Mobil uygulama ve veritabanı |
| [docs/](docs) | Sunum ve ekran görüntüleri |

## Yayından önce

Sunucu, SMS ve bildirim hesapları, gerçek telefonda deneme, hukuki metinlerin (şu an taslak) kontrolü ve mağaza hesapları gerekiyor. Tam liste: [YAPILACAKLAR.md](uygulama/yayin/YAPILACAKLAR.md)

## Lisans

© 2026 Mehmet Salih Tüysüz. Tüm hakları saklıdır; ayrıntı: [LICENSE](LICENSE)
