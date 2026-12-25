import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
// Supabase'in sağladığı parçaların küçük bir taklidi.
await db.exec(`
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key, phone text);
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(n text) returns text[] language sql as $$ select string_to_array(n, '/') $$;
  grant usage on schema storage to authenticated;
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('test.kim', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated;
`);
const klasor = new URL('../supabase/migrations/', import.meta.url);
for (const f of readdirSync(klasor).sort()) await db.exec(readFileSync(new URL(f, klasor), 'utf8'));

const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';
await db.query("insert into auth.users values ($1, '905550000001'), ($2, '905550000002')", [A, B]);

async function olarak(kim, rol = 'authenticated') {
  await db.exec(`reset role; set test.kim = '${kim}'; set role ${rol};`);
}
const ekle = (ek = '') =>
  db.exec(`insert into profiller (tur, ad, il, meslekler ${ek && ', ' + ek.split('=')[0]})
           values ('usta', 'Deneme', 16, '{Boya}' ${ek && ', ' + ek.split('=')[1]})`);
const red = (p, ne) => assert.rejects(p, `engellenmeliydi: ${ne}`);

await olarak(A);
await red(ekle(`kullanici_id='${B}'`), 'başkası adına profil');
await ekle();
await red(ekle(), 'ikinci profil');
assert.equal((await db.query('select * from benim_profilim()')).rows.length, 1);
await db.exec(`update profiller set ad = 'Yeni ad'`);
await red(db.exec(`update profiller set tur = 'firma'`), 'tür değiştirme');
await red(db.exec(`update profiller set kullanici_id = '${B}'`), 'sahip değiştirme');
await red(db.exec(`update profiller set il = 82`), 'olmayan il');
await red(db.exec(`update profiller set meslekler = '{}'`), 'mesleksiz usta');
await red(db.exec('delete from profiller'), 'silme');

await olarak(B);
await red(db.query('select gizlilik from profiller'), 'başkasının gizlilik ayarı');
await red(db.query('select kullanici_id from profiller'), 'başkasının kullanıcı kimliği');
assert.equal((await db.query(`update profiller set ad = 'Ele geçirildi'`)).affectedRows, 0);

await olarak('', 'anon');
await red(db.query('select id from profiller'), 'girişsiz okuma');
await red(db.query('select benim_profil_id()'), 'girişsiz fonksiyon');

await olarak(A);
assert.equal((await db.query('select ad from profiller')).rows[0].ad, 'Yeni ad');

// ---- iş açma, kapalı teklif, telefon kuralı, engel ----
await db.exec('reset role');
const U = ['0f', '0d', '0e', '0c'].map((x) => `00000000-0000-0000-0000-0000000000${x}`);
const [F, U1, U2, M] = U;
for (const [i, k] of U.entries()) await db.query('insert into auth.users values ($1, $2)', [k, `90555111000${i}`]);
async function profil(kim, tur, meslekler) {
  await olarak(kim);
  await db.query('insert into profiller (tur, ad, il, meslekler) values ($1, $2, 16, $3)', [tur, `${tur} deneme`, meslekler]);
  return (await db.query('select benim_profil_id() as id')).rows[0].id;
}
const firma = await profil(F, 'firma', []);
const usta1 = await profil(U1, 'usta', ['Mantolama']);
await profil(U2, 'usta', ['Mantolama']);
const malzemeci = await profil(M, 'malzemeci', ['Yalıtım']);
const tek = async (sql, p = []) => (await db.query(sql, p)).rows[0];
const sayi = async (tablo) => Number((await tek(`select count(*) as n from ${tablo}`)).n);
const telefon = async (p) => (await tek('select telefon_getir($1) as t', [p])).t;

const ileri = '2099-01-01';
const is = {
  ad: 'Yıldız Apartmanı', il: 16, ilce: 'Nilüfer', bina_tipi: 'Apartman', son_teklif: ileri,
  kalemler: [{ meslek: 'Mantolama', malzeme_turu: 'Yalıtım', miktar: 850, birim: 'm²', mod: 'ikisi',
    satirlar: [{ ad: 'Levha', miktar: 893, birim: 'm²' }, { ad: 'Dübel', miktar: 5100, birim: 'adet' }] }],
};
await olarak(U1);
await red(db.query('select is_ac($1)', [is]), 'usta iş açamaz');
await olarak(F);
await red(db.query('select is_ac($1)', [{ ...is, son_teklif: '2000-01-01' }]), 'geçmiş tarih');
const proje = (await tek('select is_ac($1) as id', [is])).id;
const kalem = (await tek('select id from kalemler where proje_id = $1', [proje])).id;
await red(db.exec(`update kalemler set durum = 'kapali'`), 'doğrudan yazma');

await olarak(U1);
assert.equal(await sayi('bildirimler'), 1, 'uygun ustaya bildirim');
assert.equal(await telefon(firma), null, 'teklifsiz firma numarası görünmez');
const t1 = (await tek('select teklif_ver($1, $2) as id', [kalem, { birim_fiyat: 350, gecerlilik: ileri }])).id;
assert.equal(Number((await tek('select toplam from teklifler')).toplam), 297500);
assert.equal(await telefon(firma), null, 'teklif vermek firma numarasını açmaz');

await olarak(U2);
assert.equal(await sayi('teklifler'), 0, 'kapalı teklif');
await red(db.query('select teklif_sec($1, true)', [t1]), 'başkası seçemez');
await red(db.query('select teklif_geri_cek($1)', [t1]), 'başkası geri çekemez');

await olarak(M);
const satirlar = (await db.query('select id from malzeme_satirlari order by sira')).rows;
const tm = (await tek('select teklif_ver($1, $2) as id', [kalem, { satirlar: { [satirlar[0].id]: 180 }, nakliye: 1000, gecerlilik: ileri }])).id;
const m = await tek('select toplam, eksik_satir from teklifler where id = $1', [tm]);
assert.deepEqual([Number(m.toplam), m.eksik_satir], [161740, 1]);

await olarak(F);
assert.equal(await sayi('teklifler'), 2);
assert.equal(await telefon(usta1), '+905551110001', 'firma teklif verenin numarasını görür');
await db.query('select teklif_sec($1, true)', [t1]);
await olarak(U1);
assert.equal(await telefon(firma), '+905551110000', 'seçilen usta firma numarasını görür');
await db.query('select teklif_ver($1, $2)', [kalem, { birim_fiyat: 400, gecerlilik: ileri }]);
assert.equal((await tek('select secilen_iscilik as s from kalemler')).s, null, 'fiyat değişince seçim düşer');
assert.equal(await telefon(firma), null);

await db.query('select mesaj_gonder($1, $2)', [firma, 'Merhaba']);
await olarak(U2);
assert.equal(await sayi('mesajlar'), 0, 'başkasının mesajı görünmez');
await olarak(F);
assert.equal((await tek('select * from sohbetlerim()')).son_metin, 'Merhaba');
await db.query("select sikayet_et($1, 'Spam', '', true)", [usta1]);
assert.equal(await telefon(usta1), null, 'engelli numara görünmez');
await olarak(U1);
await red(db.query('select mesaj_gonder($1, $2)', [firma, 'Tekrar']), 'engelli mesaj');
assert.equal(await sayi('projeler'), 1, 'teklif verdiği işi görmeye devam eder');
await olarak(U2);
await red(db.query('select proje_sil($1)', [proje]), 'usta proje silemez');
await db.exec(`update profiller set ek_iller = '{34}', musait = 'hemen'`);
await olarak(F);
await db.query('select is_ac($1)', [{ ...is, il: 34, ilce: 'Kadıköy' }]);
await olarak(U2);
assert.equal((await tek("select count(*)::int as n from bildirimler where baslik = 'Sana uygun yeni iş'")).n, 2, 'ek şehirdeki işe de bildirim');
await olarak(F);
const silinecek = (await tek('select id from projeler where il = 34')).id;
await db.query('select proje_sil($1)', [silinecek]);
assert.equal(await sayi('projeler'), 1);
await olarak(U1);
// ---- kalem değişince teklif eskir, dosya sahipliği, hatırlatma ----
await olarak(F);
await red(db.query('select is_ac($1)', [{ ...is, fotograflar: [`${U1}/x.jpg`] }]), 'başkasının dosyası');
const p2 = (await tek('select is_ac($1) as id', [is])).id;
const k2 = (await tek('select id from kalemler where proje_id = $1', [p2])).id;
await olarak(U2);
const t2 = (await tek('select teklif_ver($1, $2) as id', [k2, { birim_fiyat: 300, gecerlilik: ileri, ek_liste: [{ ad: 'Boru', miktar: 3, birim: 'mt' }] }])).id;
await red(db.query('select kalem_guncelle($1, $2)', [k2, {}]), 'usta kalem değiştiremez');
await red(db.query('select hatirlatma_gonder()'), 'hatırlatma istemciden çağrılamaz');
await olarak(F);
await db.query('select teklif_sec($1, true)', [t2]);
await db.query('select kalem_guncelle($1, $2)', [k2, { miktar: 900, birim: 'm²', mod: 'iscilik', kalinlik: '6 cm' }]);
assert.equal((await tek('select eskidi from teklifler where id = $1', [t2])).eskidi, true);
await red(db.query('select teklif_sec($1, true)', [t2]), 'eskiyen teklif seçilemez');
await olarak(U2);
await db.query('select teklif_ver($1, $2)', [k2, { birim_fiyat: 310, gecerlilik: ileri }]);
assert.equal((await tek('select eskidi from teklifler where id = $1', [t2])).eskidi, false);
// Seçilmemiş teklifle "uygulamadan eşleşti" etiketi alınamaz.
await db.query("insert into isler (ad, teklif_id) values ('Deneme işi', $1)", [t2]);
assert.equal((await tek('select uygulamadan from isler')).uygulamadan, false);
await olarak(F);
await db.query('select teklif_sec($1, true)', [t2]);
await olarak(U2);
await db.query("insert into isler (ad, teklif_id) values ('Seçildiğim iş', $1)", [t2]);
assert.equal((await tek("select uygulamadan from isler where ad = 'Seçildiğim iş'")).uygulamadan, true);
await db.query('select mesaj_gonder($1, $2, $3)', [firma, 'İş hakkında', k2]);
assert.equal((await tek('select kalem_id from mesajlar order by zaman desc limit 1')).kalem_id, k2);
await db.query("select sorun_bildir('Uygulama açılmadı')");
await db.exec("update profiller set bildirim_kapali = '{hatirlatma}'");
await olarak(F);
const yakin = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
await db.query('select is_ac($1)', [{ ...is, son_teklif: yakin }]);
await db.exec('reset role; select hatirlatma_gonder(); select hatirlatma_gonder();');
assert.equal((await tek("select count(*)::int as n from bildirimler where baslik like 'Son teklif%'")).n, 1, 'bir kez hatırlatılır');

// ---- inceleme düzeltmeleri ----
await olarak(F);
const p3 = (await tek('select is_ac($1) as id', [is])).id;
const k3 = (await tek('select id from kalemler where proje_id = $1', [p3])).id;
await olarak(U2);
const t3 = (await tek('select teklif_ver($1, $2) as id', [k3, { birim_fiyat: 300, gecerlilik: ileri }])).id;
await red(db.query('select teklif_ver($1, $2)', [k3, { birim_fiyat: 300, gecerlilik: ileri, ek_liste: [null] }]), 'bozuk malzeme listesi');
await red(db.query("insert into isler (ad, fotograflar) values ('Çalıntı', $1)", [[`${U1}/a.jpg`]]), 'başkasının fotoğrafı');
await red(db.query('select sure_uzat($1)', [p3]), 'usta süre uzatamaz');
await olarak(F);
const eski = await tek('select miktar, birim, mod, aciklama, kalinlik from kalemler where id = $1', [k3]);
eski.satirlar = (await db.query('select ad, miktar, birim from malzeme_satirlari where kalem_id = $1 order by sira', [k3])).rows;
await db.query('select kalem_guncelle($1, $2)', [k3, eski]);
assert.equal((await tek('select eskidi from teklifler where id = $1', [t3])).eskidi, false, 'değişiklik yoksa teklif eskimez');
await db.query('select kalem_guncelle($1, $2)', [k3, { ...eski, mod: 'malzeme', satirlar: [{ ad: 'Boru', miktar: 2, birim: 'mt' }] }]);
assert.equal((await tek('select durum from teklifler where id = $1', [t3])).durum, 'geri_cekildi', 'istenmeyen tür geri çekilir');

// ---- haberler ve engel ----
await db.exec('reset role; delete from bildirimler; delete from engeller;');
await olarak(F);
const p4 = (await tek('select is_ac($1) as id', [is])).id;
const k4 = (await tek('select id from kalemler where proje_id = $1', [p4])).id;
const haber = async (baslik) => { await db.exec('reset role'); return (await tek('select count(*)::int as n from bildirimler where baslik = $1', [baslik])).n; };
await olarak(U2);
const t4 = (await tek('select teklif_ver($1, $2) as id', [k4, { birim_fiyat: 300, gecerlilik: ileri }])).id;
await olarak(F); await db.query('select teklif_sec($1, true)', [t4]); await db.query('select teklif_sec($1, false)', [t4]);
assert.equal(await haber('Seçim kaldırıldı'), 1);
await olarak(F); await db.query('select teklif_sec($1, true)', [t4]);
await olarak(U2); await db.query('select teklif_geri_cek($1)', [t4]);
assert.equal(await haber('Seçtiğin teklif değişti'), 1);
await olarak(U2); await db.query('select teklif_ver($1, $2)', [k4, { birim_fiyat: 300, gecerlilik: ileri }]);
await olarak(F); await db.query('select teklif_sec($1, true)', [t4]);
const firmaId = (await tek('select benim_profil_id() as id')).id;
const veren = (await tek('select veren_id from teklifler where id = $1', [t4])).veren_id;
await db.query("select sikayet_et($1, 'Spam', '', true)", [veren]);
assert.equal((await db.query('select id from teklifler where id = $1', [t4])).rows.length, 0, 'engellenenin teklifi gizlenir');
assert.equal((await tek('select secilen_iscilik from kalemler where id = $1', [k4])).secilen_iscilik, null);
await db.query('select engel_kaldir($1)', [veren]);
await db.query('select kalem_kapat($1)', [k4]);
assert.equal(await haber('İş kapandı'), 1);
await olarak(F); await db.query('select proje_sil($1)', [p4]);
assert.equal(await haber('İş kaldırıldı'), 1);
assert.ok(firmaId);

// ---- yönetim, filtre, dosya, belge, geçmiş, bütçe, favori, cihaz ----
await db.exec('reset role; delete from bildirimler; delete from engeller; delete from sikayetler; delete from mesajlar;');
await olarak(F);
const p5 = (await tek('select is_ac($1) as id', [is])).id;
const k5 = (await tek('select id from kalemler where proje_id = $1', [p5])).id;
await db.query('insert into butceler values ($1, 500000)', [p5]);
const firma5 = (await tek('select benim_profil_id() as id')).id;
await olarak(U2);
const usta5 = (await tek('select benim_profil_id() as id')).id;
const t5 = (await tek('select teklif_ver($1, $2) as id', [k5, { birim_fiyat: 300, gecerlilik: ileri }])).id;
await db.query('select teklif_ver($1, $2)', [k5, { birim_fiyat: 310, gecerlilik: ileri }]);
assert.equal((await db.query('select * from teklif_gecmisi where teklif_id = $1', [t5])).rows.length, 1, 'eski fiyat saklanır');
assert.equal((await db.query('select * from butceler')).rows.length, 0, 'bütçeyi usta göremez');
await red(db.query("select teklif_ver($1, $2)", [k5, { birim_fiyat: 1, gecerlilik: ileri, aciklama: 'siktir git' }]), 'uygunsuz teklif notu');
await red(db.query('select mesaj_gonder($1, $2)', [firma5, 'amk']), 'uygunsuz mesaj');
await db.query('select mesaj_gonder($1, $2)', [firma5, 'Amkara yolundayız']);
await red(db.query('select mesaj_gonder($1, $2, null, $3, $4)', [firma5, 'dosya', `${U1}/a.pdf`, 'a.pdf']), 'başkasının dosyasını gönderme');
await red(db.query("insert into belgeler (tur, yol) values ('MYK belgesi', $1)", [`${U1}/a.pdf`]), 'başkasının belgesi');
await db.query("insert into belgeler (tur, yol) values ('MYK belgesi', $1)", [`${U2}/myk.pdf`]);
await db.query('insert into favoriler (favori_id) values ($1)', [firma5]);
await db.query("select cihaz_kaydet('ExponentPushToken[abc123]')");
await red(db.query("select cihaz_kaydet('http://kotu.example')"), 'geçersiz cihaz');
await red(db.query('select * from cihazlar'), 'cihaz listesi kapalı');
for (const [sorgu, ad] of [
  ['select * from yonetim_sikayetler()', 'şikayetleri okuma'],
  [`select yonetim_askiya_al('${firma5}', true)`, 'askıya alma'],
  ["select yonetim_meslek('X işi', 'Grup', false)", 'meslek ekleme'],
  ["select yonetim_kelime('deneme', false)", 'kelime ekleme'],
  [`select yonetim_icerik_sil('proje', '${p5}')`, 'içerik silme'],
  ['select * from yoneticiler', 'yönetici listesi'],
  [`insert into yoneticiler values ('${U2}')`, 'kendini yönetici yapma'],
  [`update profiller set askida = false where id = '${usta5}'`, 'askıyı kendisi kaldırma'],
]) await red(db.query(sorgu), ad);
await db.query("select sikayet_et($1, 'Spam', 'deneme', false)", [firma5]);

await db.exec(`reset role; insert into yoneticiler values ('${U1}')`);
await olarak(U1);
const sk = (await db.query('select * from yonetim_sikayetler()')).rows;
assert.equal(sk.length, 1);
await db.query('select yonetim_sikayet_kapat($1)', [sk[0].id]);
await db.query("select yonetim_meslek('Güneş kırıcı', 'Doğrama ve montaj', false)");
await db.query("select yonetim_kelime('Çirkinsöz', false)");
await db.query('select yonetim_askiya_al($1, true)', [usta5]);
await olarak(F);
assert.equal((await db.query('select id from teklifler where id = $1', [t5])).rows.length, 0, 'askıdakinin teklifi gizli');
assert.equal((await db.query('select id from profiller where id = $1', [usta5])).rows.length, 0, 'askıdaki profil gizli');
await red(db.query('select mesaj_gonder($1, $2)', [usta5, 'selam']), 'askıdakine mesaj');
await olarak(U2);
await red(db.query('select teklif_ver($1, $2)', [k5, { birim_fiyat: 5, gecerlilik: ileri }]), 'askıdaki teklif veremez');
await red(db.query("insert into isler (ad) values ('Askıda iş')"), 'askıdaki iş ekleyemez');
assert.equal((await tek('select askida from benim_profilim()')).askida, true);
await olarak(U1);
await db.query('select yonetim_askiya_al($1, false)', [usta5]);
await db.query('select yonetim_icerik_sil($1, $2)', ['proje', p5]);
await db.exec('reset role; delete from yoneticiler;');

await olarak(U1);
await db.query('select hesabimi_sil()');
await db.exec('reset role');
assert.equal((await db.query('select 1 from profiller where id = $1', [usta1])).rows.length, 0, 'hesap silinince profil gider');
assert.ok(malzemeci);
console.log('TAMAM');
