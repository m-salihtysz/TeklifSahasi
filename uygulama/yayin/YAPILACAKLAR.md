# Yayın için yalnızca senin yapabileceklerin

Sırayla. Hepsi hesap, para, imza ya da gerçek telefon istiyor.

## 1. Karar ve bilgiler
- [ ] Ad **TeklifSahası**, paket kimliği `com.teklifsahasi.app`. **Paket kimliği yayından sonra değiştirilemez.** `teklifsahasi.com` alan adını al ve TÜRKPATENT'ten marka araştırması yap.
- [ ] `src/veri/yasal.json` içindeki `yayinci` alanlarını doldur (ad/unvan, adres, e-posta, mahkeme şehri, sunucu bölgesi). Sonra `npm run yasal`.

## 2. Sunucu (Supabase)
- [ ] supabase.com hesabı, Avrupa bölgesinde proje.
- [ ] `npx supabase link` ve `npx supabase db push`
- [ ] `.env.local` (ve EAS ortam değişkenleri) içine proje adresi ve "publishable" anahtar.
- [ ] Günlük yedek için ücretli plan ya da düzenli `supabase db dump`.
- [ ] Kendini yönetici yap (Supabase > SQL Editor, önce uygulamadan kayıt ol):
  `insert into public.yoneticiler select id from auth.users where phone = '905XXXXXXXXX';`

## 3. SMS
- [ ] Netgsm (ya da başka firma) hesabı ve onaylı SMS başlığı.
- [ ] `npx supabase functions deploy sms-gonder --no-verify-jwt`
- [ ] Supabase > Authentication > Hooks > "Send SMS" kancasını bu fonksiyona bağla, gizli anahtarı kopyala.
- [ ] `npx supabase secrets set SEND_SMS_HOOK_SECRET=... NETGSM_KULLANICI=... NETGSM_SIFRE=... NETGSM_BASLIK=...`
- [ ] Gerçek numarayla giriş dene. Netgsm adresi ve yanıt biçimi hesapla **doğrulanmadı**; çalışmazsa `supabase/functions/sms-gonder/kanca.ts` Netgsm belgesine göre düzeltilmeli.
- [ ] Authentication ayarlarında SMS sınırlarını ve mümkünse CAPTCHA'yı aç (SMS faturası saldırısına karşı).
- [ ] Başka sağlayıcı kullanırsan `yasal.json` metni aynı kalır ("SMS gönderimi yapan firma").

## 4. Telefonda deneme ve derleme
- [ ] Expo hesabı: `npx eas-cli@latest init` (bu, `app.json` içine proje kimliği yazar; anlık bildirim bununla açılır).
- [ ] `npx eas-cli@latest build -p android --profile deneme` ile APK al, telefona kur.
- [ ] Android bildirimi için Firebase projesi ve FCM anahtarı (`eas credentials`).
- [ ] Telefonda bak: klavye yazı alanını kapatıyor mu, fotoğraf/dosya seçme, Ara ve WhatsApp, bildirim.

## 5. Hukuk
- [ ] Metinleri bir hukukçuya göster. Ben hazırladım; hukuki danışmanlık değildir.
- [ ] Sunucu yurt dışında olduğu için Supabase ile KVKK standart sözleşmesi imzalanıp 5 iş günü içinde Kurum'a bildirilmeli (kvkk.gov.tr).
- [ ] VERBİS kayıt yükümlülüğün olup olmadığını kontrol et.
- [ ] Şartlarda "şikayetlere 24 saat içinde bakılır" yazıyor: Yönetim ekranını her gün kontrol etmen gerekir.

## 6. Mağazalar
- [ ] Apple Developer (yıllık ücretli) ve Google Play Console hesabı.
- [ ] `yayin/web/` klasörünü bir web adresine koy.
- [ ] `yayin/magaza.md` metinleri, ekran görüntüleri.
- [ ] Google yeni kişisel hesaplarda yayından önce kapalı test istiyor.

## 7. İçerik doğrulama
- [ ] İlçe listesini resmi kaynakla karşılaştır.
- [ ] Mantolama sarfiyat değerlerini bir uygulamacıyla doğrula.
- [ ] Yasaklı kelime listesini Yönetim ekranından gözden geçir.
