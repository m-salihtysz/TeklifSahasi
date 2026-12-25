# İnşaat Sektörü Platformu: Proje Planı

Sürüm 3, 25 Aralık 2026. Uygulama adı: TeklifSahası.

## İçindekiler

1. Fikir ve temel karar
2. Kullanıcı türleri
3. Ana akış: işten teklife
4. İş kalemleri ve birimler
5. Teklif sistemi
6. Ekranlar
7. Mesaj, bildirim, konum
8. Güven
9. Para kazanma
10. Mağaza ve gizlilik şartları
11. Teknik yapı
12. Veri modeli
13. Geliştirme aşamaları
14. Riskler
15. Karar verilmesi gerekenler

---

## 1. Fikir ve temel karar

İnşaat firması, usta ve malzemeciyi tek uygulamada buluşturan, Android ve iOS'ta çalışan bir teklif ve haberleşme uygulaması.

**Uygulamanın sınırı:** Resmi bir iş veya sözleşme platformu değil. İnsanlar birbirini bulur, fiyat verir, haberleşir, sonra telefonla kendi aralarında anlaşır. Sözleşme, ödeme ve iş takibi uygulamanın işi değil.

**Ürünün kalbi:** Firma işi bir kez girer, kalemlere ayırır. Her kalem için **ustadan işçilik fiyatı**, **malzemeciden malzeme fiyatı** gelir. Uygulama ikisini birleştirip projenin toplam maliyetini gösterir.

Usta bulma ve teklif toplama uygulamaları Türkiye'de zaten var ([Bi'Usta](https://www.biusta.com.tr/biusta-app), [Mobil Usta](https://mobilusta.net/), [Ustabilir](https://ustabilir.com/kategoriler/ev-tadilati-insaat-ustasi)), ihale tarzı platformlar da var ([PROJE 7/24](https://proje724.com/), [İnşaatTR](https://insaat360.com.tr/)). Kısa bir internet aramasıyla bakıldı, uygulamalar tek tek denenmedi. Fark yaratacak yer: **firma odaklı olmak, iş kalemli teklif ve işçilik + malzeme birleşik maliyeti.**

## 2. Kullanıcı türleri

| Rol | Ne yapar | Ne görür |
|---|---|---|
| İnşaat firması | İş açar, kalemlere böler, teklifleri karşılaştırır, seçer | Projelerim, teklifler, maliyet özeti, usta ve malzemeci arama |
| Usta / ekip | Profil ve işlerini tanıtır, işçilik teklifi verir | Bölgesindeki işler, tekliflerim, aldığım işler |
| Malzemeci | Mağazasını ve ürünlerini tanıtır, malzeme teklifi verir | Gelen malzeme talepleri, tekliflerim, mesajlar |
| Yönetici (siz) | Şikayet inceler, kategori yönetir | Web yönetim paneli |

- Bir telefon numarası = bir hesap. Hesabın **birden fazla profili** olabilir (hem malzemeci hem uygulamacı gibi) ve arasında geçiş yapar.
- Firma hesabına ileride çalışan eklenebilir: yetkili, satın alma, şantiye şefi.
- Usta da kendi işi için malzemeciden fiyat isteyebilir (ikinci aşama).
- Ev sahibi (bireysel müşteri) ilk sürümde **yok**. İstenirse sonradan dördüncü rol olur.

### Profil bilgileri

**Firma:** unvan, logo, vergi no ve dairesi, yetkili kişi, il/ilçe, kuruluş yılı, faaliyet alanı, tamamlanan projeler (fotoğraflı).

**Usta:** ad, fotoğraf, meslekler (birden fazla), deneyim yılı, ekip kişi sayısı, çalıştığı il/ilçeler, belgeler, iş fotoğrafları (önce/sonra), müsaitlik (boşum / şu tarihten sonra / doluyum).

**Malzemeci:** unvan, vergi bilgisi, adres ve harita konumu, sattığı kategoriler, markalar/bayilikler, teslimat bölgeleri, nakliye imkanı, çalışma saatleri.

## 3. Ana akış: işten teklife

1. **Firma proje açar:** ad, il/ilçe/mahalle, bina tipi, toplam m², kat ve daire sayısı, başlangıç tarihi, fotoğraf ve çizim dosyaları.
2. **İş kalemleri ekler:** tesisat, elektrik, yalıtım, boya... Her biri için miktar, birim, açıklama.
3. **Her kalemde seçer:** sadece işçilik / sadece malzeme / ikisi ayrı ayrı / anahtar teslim.
4. **Son teklif tarihini belirler** ve yayınlar. İsterse yalnızca davet ettiklerine açar.
5. Uygulama, **kategori + bölge** eşleşen usta ve malzemecilere bildirim yollar.
6. Usta ve malzemeci inceler; aklına takılanı mesajla sorar.
7. Teklifler gelir. Firma **yan yana karşılaştırır.**
8. Teklif gelince iki taraf **mesajlaşır veya telefonla arar**. Anlaşma uygulama dışında yapılır.
9. Firma isterse teklifi "seçildi" diye işaretler ve kalemi kapatır.

### Durumlar

```
İş kalemi:  Taslak → Teklife açık → Kapandı   (veya İptal)
Teklif:     Gönderildi → (Güncellendi) → Seçildi / Geri çekildi / Süresi doldu
```

Bir teklif seçilince diğer teklif verenler "Başkası seçildi" görür. Firma kalemi kapatana kadar seçimini değiştirebilir.

### Telefon numarası

- Teklif veren, teklif gönderince **kendi numarasını** firmaya açmış olur.
- **Firmanın numarası** teklif verene, firma o teklifi seçince ya da numarasını paylaşınca görünür.
- Firma iş açarken "Teklif verenler beni arayabilsin" kutusunu işaretlerse hemen görünür. Kutu varsayılan olarak boştur.

Neden: aksi halde herkes 1 TL'lik sahte teklifle firma numaralarını toplayabilir.

## 4. İş kalemleri ve birimler

Her iş m² ile fiyatlanmaz. Elektrikçi ve tesisatçı çoğu zaman **nokta/daire** üzerinden hesaplar. Bu yüzden her kategorinin kendi birimleri ve soru formu olur.

| Kategori | Alt işler | Birim | Sorulacak ek bilgi |
|---|---|---|---|
| Elektrik | Komple tesisat, pano, aydınlatma, zayıf akım | nokta, daire, m², götürü | Priz/anahtar sayısı, proje var mı |
| Sıhhi tesisat | Temiz su, pis su, vitrifiye montaj | nokta, daire, mt | Banyo/mutfak sayısı |
| Isıtma | Kalorifer, yerden ısıtma, doğalgaz | m², daire, adet | Sistem tipi, kombi/merkezi |
| Yalıtım | Mantolama, çatı, temel, teras | m² | Kalınlık, malzeme tipi, iskele var mı |
| Boya | İç, dış | m² | Kat sayısı, alçı durumu |
| Alçı/sıva | Sıva, alçı, asma tavan | m², mt | Yüzey durumu |
| Seramik/mermer | Zemin, duvar, basamak | m², mt | Karo ebadı |
| Kaba inşaat | Kalıp, demir, duvar | m², m³, ton | Statik proje |
| Doğrama | PVC, alüminyum, ahşap, çelik kapı | adet, m² | Ölçü listesi |

Kategoriler ve formlar **yönetim panelinden** eklenip değiştirilebilmeli. Yeni kategori için uygulama güncellemesi gerekmemeli. Kategoride listede olmayan iş için "Diğer" seçeneği bulunur.

### Meslek grupları

| Grup | Meslekler |
|---|---|
| Hazırlık ve kaba inşaat | Yıkım, hafriyat, kalıp, demir, beton, duvar, çatı, iskele |
| Tesisat | Elektrik, sıhhi tesisat, ısıtma, doğalgaz, klima, asansör, yangın, güneş paneli |
| Yalıtım | Mantolama, su, çatı, ses |
| İnce işler | Sıva, alçı, şap, seramik, mermer, parke, boya, asma tavan |
| Doğrama ve montaj | PVC, alüminyum, cam, çelik kapı, iç kapı, mutfak dolabı, demir doğrama, peyzaj |

### Sektöre özgü bilgiler

**Kayıt:** yalnızca ad, meslek, şehir zorunlu. Gerisi sonradan profilden doldurulur.

**İşte firma belirtir (hepsi isteğe bağlı):** ödeme şekli (nakit/havale, aşamalı, vadeli/çek/senet, daire karşılığı, görüşülür), şantiyede ne verildiği (elektrik-su, iskele, vinç, yemek, konaklama), ustadan ne istendiği (SGK'lı ekip, fatura, MYK, keşif).

**Ödeme şekli yalnızca bilgidir.** Ödeme uygulamadan yapılmaz, uygulama ödemeyi takip etmez.

**Usta profilinde:** ekipteki usta, kalfa ve çırak sayısı, müsaitlik, kabul ettiği ödeme, SGK, fatura, MYK, şehir dışı çalışma.

**Malzemeci profilinde:** kategoriler, markalar, teslimat, kabul ettiği ödeme.

**Soru kuralı:** yeni bir soru ancak karşı tarafın karar vermesini değiştiriyorsa eklenir.

**Yalıtım:** TS 825 (Ekim 2024 sürümü) 1 Nisan 2025'ten beri zorunlu ([tebliğ](https://www.lexpera.com.tr/mevzuat/tebligler/ts-825-binalarda-isi-yalitim-kurallari-standardi-ile-ilgili-teblig-mhgm-2025-1)). Uygulama kalınlık önermez; firma ısı yalıtım projesindeki değeri girer.

**Şehir:** 81 ilin tamamı seçilebilir. Usta birden fazla il ve ilçe ekleyebilir. İlçe listesi tüm iller için resmi kaynaktan yüklenir.

## 5. Teklif sistemi

### 5.1 Usta teklifi (işçilik)

- Birim fiyat × miktar = tutar (veya götürü toplam)
- KDV dahil / hariç
- Dahil olanlar ve olmayanlar (iskele, nakliye, yemek, sarf malzemesi)
- Başlayabileceği tarih, iş süresi, ekip sayısı
- Garanti süresi (isteğe bağlı)
- **Teklif geçerlilik tarihi (zorunlu):** fiyatlar hızlı değişiyor

### 5.2 Malzemeci teklifi

Firma ne istediğini satır satır belirtir ya da hazır **metraj şablonunu** kullanır. Örnek: 100 m² mantolama.

| Malzeme | Sarfiyat (m² başına) | 100 m² için | Birim fiyat | Tutar |
|---|---|---|---|---|
| Yalıtım levhası | 1,05 m² | 105 m² | malzemeci girer | otomatik |
| Yapıştırıcı | ~5 kg | 500 kg | malzemeci girer | otomatik |
| Sıva | ~5 kg | 500 kg | malzemeci girer | otomatik |
| Dübel | 6 adet | 600 adet | malzemeci girer | otomatik |
| Donatı filesi | 1,10 m² | 110 m² | malzemeci girer | otomatik |

Sarfiyat değerleri **örnektir**; yayına almadan önce üretici verileri ve bir uygulamacı ile doğrulanmalı. Firma ve malzemeci satırları değiştirebilir.

Teklifte ayrıca: marka ve model, KDV, nakliye ücreti, indirme dahil mi, teslim süresi, stok durumu, ödeme şekli, geçerlilik tarihi. Muadil ürün önerilirse **açıkça işaretlenir.**

**Satış birimi:** Malzemeci kg ile değil torba, paket, adet ile satar. Sistem metrajı satış birimine çevirip yukarı yuvarlar (4.250 kg yapıştırıcı = 170 torba).

**Elektrik ve tesisat:** Malzeme listesi metrajdan otomatik çıkmaz. Firma listeyi yükler (fotoğraf, PDF, Excel) ya da ustadan teklifine liste eklemesini ister.

### 5.3 Karşılaştırma ve toplam maliyet

- Teklifler yan yana: toplam, birim fiyat, ekip, mesafe, süre, geçerlilik.
- KDV dahil/hariç teklifler **aynı tabana çevrilerek** gösterilir.
- Eksik satırı olan teklif uyarıyla işaretlenir; "en ucuz" sanılmaz.
- **Proje maliyet ekranı:** her kalem için seçilen işçilik + malzeme, genel toplam, bütçeyle fark.

### 5.4 Kurallar

- Teklifler **kapalı**: ustalar birbirinin fiyatını göremez.
- Teklif, son tarihe kadar güncellenebilir; geçmiş sürümler saklanır.
- İş kalemi değişirse (miktar, kapsam) teklif verenlere bildirilir ve teklif "güncellenmeli" olur.

## 6. Ekranlar

**Ortak:** açılış, telefonla giriş (SMS kodu), rol seçimi, profil oluşturma, il/ilçe seçimi, bildirimler, mesajlar, ayarlar, hesap silme, şikayet/engelleme.

**Alt menü (rol bazlı):**

| Firma | Usta | Malzemeci |
|---|---|---|
| Projelerim | İş fırsatları | Talepler |
| **+ İş aç** | Tekliflerim | Tekliflerim |
| Usta/Malzemeci ara | Mesajlar | Mesajlar |
| Profil | Profil | Profil |

Mesajlar firmada üst köşedeki simgede, usta ve malzemecide alt menüdedir.

**Firma ekranları:** proje listesi, proje detayı, iş açma sihirbazı (adım adım, taslak kaydeder), kalem detayı, gelen teklifler, karşılaştırma, maliyet özeti, favoriler.

**Usta ekranları:** iş fırsatları (il, ilçe, meslek filtresi), iş detayı, teklif formu, yaptığı işler, ekip ve müsaitlik.

**Malzemeci ekranları:** gelen talepler, satır satır fiyat girme, profiline ürün veya iş fotoğrafı ekleme.

**Tasarım ilkeleri:** büyük buton ve yazı (şantiyede tek elle), az yazı yazdırma, seçimli formlar, zayıf internette taslak kaydetme, güneşte okunacak yüksek kontrast.

**Taslaklardaki ekranlar (55):** giriş, SMS kodu ve üç rol için kısa kayıt; şehir ve ilçe; dört adımlı iş açma ve kalem detayı; proje detayı; işçilik ve malzeme karşılaştırma, maliyet; usta ve malzemeci için talep, teklif, tekliflerim, mesajlar; herkese açık profiller ve iş/fotoğraf ekleme; bildirimler, şikayet, ayarlar.

**Henüz çizilmeyenler:** boş ekran halleri (hiç proje veya teklif yokken), internet yok uyarısı, engellenen kişiler listesi, yönetim paneli.

**Uygulamada dikkat edilecek:** bildirimler, ayarlar, şehir seçimi ve şikayet ekranları her rolde geldiği yere geri döner. Taslakta bazıları tek bir role gidiyor.

### Herkese açık profil sayfaları

| Profil | Sekmeler | Alttaki buton |
|---|---|---|
| Usta | İşler (önce/sonra fotoğrafı), hakkında | Mesaj, işime davet et |
| Firma | Projeler (devam eden/tamamlanan), açık işler | Mesaj |
| Malzemeci | Ürün ve iş fotoğrafları, hakkında | Mesaj, fiyat iste |

- İşi profil sahibi ekler: fotoğraf, ad, metraj, tarih, ilçe.
- Uygulama dışındaki iş "Kendi ekledi", uygulamada eşleşilen iş "Uygulamadan eşleşti" etiketi alır.
- Açık adres, yüz ve plaka görünen fotoğraf eklenmez; şikayet, kişinin profilinden ve sohbetten yapılır (her işte ayrı düğme yok).
- "Ara" butonu numara görünme kuralına uyar.

## 7. Mesaj, bildirim, konum


**Mesajlaşma:** iş/teklif üzerinden birebir sohbet; fotoğraf ve dosya gönderme. Sesli mesaj sonraki aşama.

**Bildirimler:** bölgende yeni iş, yeni teklif, teklifin seçildi, son tarih yaklaşıyor, yeni mesaj. Kullanıcı her türü ayrı kapatabilir.

**Bölge seçimi:** 81 il ve ilçeleri hazır liste. Usta/malzemeci çalışma bölgesini seçer. "Marmara, Ege" gibi coğrafi bölge filtresi de olur.

**Konum filtresi:** iş, talep ve arama listelerinin üstünde seçili konum yazar; dokununca değişir. Tüm Türkiye, il veya birden fazla ilçe seçilebilir. Filtre yalnızca listeyi süzer, profildeki çalışma bölgesini ve bildirimleri değiştirmez. Uygulama son seçimi hatırlar.

## 8. Güven

- Herkes **telefon numarasını SMS koduyla** doğrular. Başka belge zorunlu değil.
- İsteyen usta veya firma belge fotoğrafı (MYK, vergi levhası) ekleyebilir (sonraki aşama).
- **Şikayet ve engelleme:** sahte ilan veya rahatsız eden kullanıcı için. Yönetici hesabı kapatabilir.

## 9. Para kazanma

**İlk dönem tamamen ücretsiz.** Kullanıcı yokken ücret istemek platformu boş bırakır.

Sonra seçenekler:

| Model | Açıklama | Not |
|---|---|---|
| Aylık abonelik (önerilen) | Usta/malzemeci daha fazla teklif ve bölge | Mağaza ödemesiyle |
| Öne çıkarma | Profil üstte | "Sponsorlu" diye belirtilir |
| Firma premium | Çok kullanıcı, raporlar | Sonraki aşama |
| Komisyon | İş tutarından pay | Takibi zor, kullanıcı uygulama dışına kaçar |

- Teklif hakkı veya abonelik uygulama içinden satılırsa **Apple'ın uygulama içi satın alma sistemi** kullanılmalı ([3.1.1](https://developer.apple.com/app-store/review/guidelines/)). Google Play'de de benzer kural beklenir; ayrıca kontrol edilmeli. Mağaza komisyonu fiyata katılmalı. Satın alınan krediler süresi dolacak şekilde tasarlanamaz.
- İş ücreti (usta/malzeme parası) **uygulamadan geçmez**.

## 10. Mağaza ve gizlilik şartları

Uygulamanın App Store ve Google Play'de yayınlanabilmesi için gerekenler:

- Uygulama içinden **hesap silme**
- **Şikayet etme, kullanıcı engelleme**, uygunsuz içerik filtresi ve iletişim adresi
- **Gizlilik politikası** ve kısa kullanım şartları ("anlaşma, iş ve ödeme tarafların kendi sorumluluğundadır")
- Telefon numarası toplandığı için kayıtta **KVKK aydınlatma metni**
- İlk sürümde yalnızca SMS ile giriş
- Apple ve Google geliştirici hesabı. Google'da yeni kişisel hesaplar yayından önce kapalı test ister (güncel şart kontrol edilmeli).

## 11. Teknik yapı

| Parça | Öneri | Neden |
|---|---|---|
| Mobil | React Native + Expo (TypeScript) | Tek kodla Android ve iOS |
| Sunucu ve veritabanı | Supabase (PostgreSQL) | Giriş, dosya, anlık mesaj hazır; küçük ekip için hızlı |
| Yönetim paneli | Next.js web | Şikayet ve kategori yönetimi |
| SMS | Türkiye'den bir SMS sağlayıcı | Kod gönderimi |
| Bildirim | Expo Notifications (FCM / APNs) | İki platform |
| Harita | Harita servisi (konum seçme, mesafe) | Malzemeci ve şantiye konumu |
| Hata takibi | Sentry | Çökmeleri görmek |

**Güvenlik şartları:**
- Veritabanında satır bazlı yetki: kimse başkasının teklifini göremez. Bu **otomatik testle** kontrol edilir.
- Yüklenen belgeler herkese kapalı depoda.
- Telefon numarası, yukarıdaki görünme kuralı sağlanmadan sunucudan hiç gönderilmez.
- SMS kodu isteğine sınır (maliyet saldırısını önlemek için).
- Para hesapları kuruş hassasiyetinde, sunucuda yapılır.
- Günlük yedek.

## 12. Veri modeli

| Tablo | İçerik |
|---|---|
| users | telefon, durum |
| profiles | tür (firma/usta/malzemeci), ad, il/ilçe, açıklama |
| profile_members | firma çalışanları ve yetkileri |
| documents | isteğe bağlı belge fotoğrafları |
| categories, units, category_fields | meslekler, birimler, özel formlar |
| cities, districts, service_areas | bölgeler |
| projects | firma, konum, m², tarih |
| work_items | proje, kategori, miktar, birim, durum, son tarih |
| material_lines | kalemin istenen malzemeleri |
| quotes, quote_lines, quote_versions | teklifler |
| portfolio_items, portfolio_photos | profilde paylaşılan işler |
| conversations, messages | sohbet |
| reports, blocks | şikayet, engel |
| notifications, devices | bildirim |
| subscriptions | abonelik |
| audit_log | yönetici işlemleri |

## 13. Geliştirme aşamaları

Her aşama, "bitti" şartı sağlanınca kapanır.

| Aşama | İçerik | Bitti sayılır |
|---|---|---|
| 0. Doğrulama | 5 firma, 15 usta, 5 malzemeciyle görüşme; ekran taslakları | "Bunu kullanırım" diyen gerçek kişiler ve düzeltilmiş akış |
| 1. Temel | Proje kurulumu, SMS girişi, rol ve profil, il/ilçe, yönetim paneli iskeleti | Üç rol de gerçek telefonda kayıt olabiliyor |
| 2. İş ve işçilik teklifi | İş açma, kalemler, usta teklifi, karşılaştırma, seçme, bildirim | Firma iş açıyor, usta teklif veriyor, telefonla bağlanabiliyorlar |
| 3. Malzeme teklifi | Malzeme satırları, metraj şablonu, maliyet özeti | Bir projede işçilik + malzeme toplamı çıkıyor |
| 4. Haberleşme | Mesaj, şikayet/engel, hesap silme, profile iş ve fotoğraf ekleme | Mağaza şartları karşılanıyor |
| 5. Pilot | TestFlight ve Android kapalı test, tek şehir | Gerçek işlerden gerçek teklifler geliyor |
| 6. Yayın | Mağaza yayını | Onaylandı |
| 7. Büyüme | Abonelik, PDF/Excel, çalışan hesapları, yeni şehirler | Ölçülen ihtiyaca göre |


**Takip edilecek sayılar:** iş başına gelen teklif (hedef en az 3), ilk teklifin gelme süresi, işlerin kaçı eşleşiyor, 30 gün sonra geri dönen kullanıcı oranı.

## 14. Riskler

| Risk | Önlem |
|---|---|
| Kimse yok, kimse gelmiyor | Tek şehir ve 3-4 meslekle başla (yalıtım, elektrik, tesisat, boya); ilk usta ve malzemecileri elle kaydet |
| İş açılıyor, teklif gelmiyor | Bildirim, davet, ilk işlerde elle takip |
| Sahte iş veya sahte usta | SMS doğrulama, şikayet ve hesap kapatma |
| Tanışınca uygulamaya dönmeme | Yeni iş bildirimleri ve malzeme fiyatı toplama ile geri getir; komisyon alma |
| Fiyatların hızlı değişmesi | Zorunlu geçerlilik tarihi |
| Ustaların yazı yazmak istememesi | Seçimli formlar, fotoğraf, kısa teklif ekranı |
| Anlaşmazlık | Kullanım şartlarında anlaşmanın taraflara ait olduğu yazar |

**Sonraya bırakılanlar:** akış ve paylaşım (beğeni, yorum, takip, kampanya), puanlama ve yorum, soru-cevap ve keşif randevusu, malzemeci ürün/fiyat listesi, PDF/Excel çıktısı, başka profil ekleme, gece rahatsız etme ve arama saatleri ayarları. Belgede bunlardan söz eden başka yer kalırsa bu satır geçerlidir.

**Kodlama durumu (25 Aralık 2026):** 1-4. aşamaların ana akışı `uygulama/` klasöründe yazıldı; ekran taslaklarıyla karşılaştırmada çıkan eksikler de tamamlandı (mesafe bilgisi hariç). Ayarlar, yönetim ekranı ve gizlilik metni taslakları eklendi. Kalanlar `uygulama/README.md`, yayın adımları `uygulama/yayin/YAPILACAKLAR.md` dosyasında. Sırada gerçek telefonda deneme ve pilot.

## 15. Karar verilmesi gerekenler

1. Pilot şehir hangisi?
2. İlk açılacak meslekler hangileri?
3. Ev sahipleri de iş açabilsin mi? (Öneri: ilk sürümde hayır)
4. Uygulama adı: TeklifSahası (seçildi); renk antrasit gri

## Görsel tasarım

| Öğe | Karar |
|---|---|
| Ana renk | Antrasit gri `#3A404A` (ana butonlar, seçili menü) |
| Koyu renk | Lacivert `#1E2430` (yalnızca yazı) |
| Üst ve alt alan | İkisi de beyaz, ince çizgiyle ayrılır |
| Seçili durum | Açık gri zemin `#E9EBEE`, antrasit kenar |
| Zemin | Açık gri `#F4F5F6`, kartlar beyaz |
| Yazı | Barlow, başlıklarda Barlow Semi Condensed |
| Meslek simgeleri | Her mesleğin kendi simgesi; renk sade tutulur |
| Kişi ve firma | Baş harfli yuvarlak rozet (fotoğraf yüklenene kadar) |
| İş açma | Üstte adım çubuğu |
| Dokunma alanı | Butonlar en az 44 px |

Kodlamada bu değerler tek bir tema dosyasında tutulur.
