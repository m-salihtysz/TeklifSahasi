// Ekranları dolu görmek için GEÇİCİ örnek veri. Yalnızca bilgisayardaki yerel sunucuda çalışır.
//   node scripts/ornek-veri.mjs         ekler
//   node scripts/ornek-veri.mjs --sil   kaldırır
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const durum = JSON.parse(execFileSync('npx', ['supabase', 'status', '-o', 'json'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString());
const URL_ = durum.API_URL;
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(URL_)) throw new Error('Yalnızca yerel sunucu.');
const secenek = { auth: { persistSession: false, autoRefreshToken: false } };
const yonetici = createClient(URL_, durum.SERVICE_ROLE_KEY, secenek);
const istemci = () => createClient(URL_, durum.ANON_KEY, secenek);
const ok = (r) => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};
const psql = (sql) => execFileSync('docker', ['exec', 'supabase_db_uygulama', 'psql', '-U', 'postgres', '-qtAc', sql]).toString().trim();

const SENIN_NUMARAN = '905550000001';
const DEPOLAR = ['isler', 'proje', 'mesaj', 'belge'];
// Senin firma profilinde yalnızca boş olan alanlara yazılır.
const SENIN_ALANLAR = {
  ilce: 'Merkez',
  aciklama: 'Konut yapımı ve tadilat işleri.',
  adres: 'Zafer Mahallesi, Aksaray',
  faaliyet: ['Konut', 'Tadilat'],
  kurulus_yili: '2015',
};
const IZ = "(raw_user_meta_data->>'ornek') = '1'";

async function sil() {
  const senin = psql(`select u.id || ' ' || p.id from profiller p join auth.users u on u.id = p.kullanici_id where u.phone = '${SENIN_NUMARAN}'`);
  if (senin) {
    const [kullanici, profil] = senin.split(' ');
    // Boşken doldurulan alanlar, hâlâ aynıysa yeniden boşaltılır.
    for (const [alan, deger] of Object.entries(SENIN_ALANLAR)) {
      const bos = Array.isArray(deger) ? "'{}'" : 'null';
      const esit = Array.isArray(deger) ? `array[${deger.map((x) => `'${x}'`)}]::text[]` : `'${deger}'`;
      psql(`update profiller set ${alan} = ${bos} where id = '${profil}' and ${alan} = ${esit}`);
    }
    psql(`update profiller set foto_yolu = null where id = '${profil}' and foto_yolu like '%/ornek-%';
      delete from isler where profil_id = '${profil}' and ad like '%(örnek)';
      delete from belgeler where profil_id = '${profil}' and yol like '%/ornek-%';
      delete from taslaklar where firma_id = '${profil}' and veri->'proje'->>'ad' like '%(örnek)'`);
    for (const depo of DEPOLAR) {
      const liste = ok(await yonetici.storage.from(depo).list(kullanici, { limit: 100, search: 'ornek-' }));
      if (liste.length) ok(await yonetici.storage.from(depo).remove(liste.map((x) => `${kullanici}/${x.name}`)));
    }
  }
  const ornekler = psql(`select id from auth.users where ${IZ}`).split('\n').filter(Boolean);
  // Senin firmana eklenen örnek projeler ve onlara ait dosyalar.
  const projeKosulu = `ad like '%(örnek)' and firma_id in (select p.id from profiller p join auth.users u on u.id = p.kullanici_id where u.phone = '${SENIN_NUMARAN}')`;
  psql(`delete from bildirimler where yol in (select '/proje/' || id from projeler where ${projeKosulu}
        union select '/kalem/' || k.id from kalemler k join projeler on projeler.id = k.proje_id where ${projeKosulu}
        union select '/sohbet/' || p.id from profiller p join auth.users u on u.id = p.kullanici_id where ${IZ.replace('raw_', 'u.raw_')})`);
  psql(`delete from projeler where ${projeKosulu}`);
  for (const id of ornekler) {
    for (const depo of DEPOLAR) {
      const liste = ok(await yonetici.storage.from(depo).list(id, { limit: 100 }));
      if (liste.length) ok(await yonetici.storage.from(depo).remove(liste.map((x) => `${id}/${x.name}`)));
    }
    ok(await yonetici.auth.admin.deleteUser(id));
  }
  console.log(`Örnek veri kaldırıldı (${ornekler.length} hesap).`);
}

// ---------- örnek resimler (çizim; gerçek fotoğraf değil) ----------
const klasor = fs.mkdtempSync(path.join(os.tmpdir(), 'ornek-resim-'));
const dikdortgen = (x, y, w, h, renk) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${renk}"/>`;
const tekrar = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const bina = (duvar, cam, iskele) =>
  dikdortgen(0, 0, 800, 600, '#cfe0ee') + dikdortgen(0, 510, 800, 90, '#9a9288') + dikdortgen(170, 70, 460, 440, duvar) + dikdortgen(150, 50, 500, 28, '#7a4a3a') +
  tekrar(5, (k) => tekrar(4, (s) => dikdortgen(210 + s * 108, 105 + k * 80, 62, 50, cam))) +
  (iskele ? tekrar(6, (i) => dikdortgen(160 + i * 95, 60, 8, 450, '#5b6068')) + tekrar(5, (i) => dikdortgen(150, 165 + i * 80, 500, 8, '#b98a45')) : '');
const RESIMLER = {
  eski: bina('#a9a29a', '#4d565e', false),
  iskele: bina('#d9cbb0', '#56616b', true),
  yeni: bina('#f0e3c8', '#6f93ad', false),
  seramik: dikdortgen(0, 0, 800, 600, '#8d8f91') + tekrar(6, (k) => tekrar(8, (s) => dikdortgen(s * 102 + 3, k * 102 + 3, 96, 96, (s + k) % 2 ? '#e8e4dc' : '#d8d2c6'))),
  elektrik: dikdortgen(0, 0, 800, 600, '#e7e3da') + dikdortgen(220, 90, 360, 420, '#545b66') + tekrar(3, (k) => dikdortgen(250, 130 + k * 125, 300, 80, '#d7dade') + tekrar(7, (s) => dikdortgen(262 + s * 41, 145 + k * 125, 30, 50, s % 3 ? '#2f343c' : '#b8433a'))),
  boya: dikdortgen(0, 0, 800, 600, '#efe9df') + dikdortgen(0, 0, 470, 600, '#8fa9a0') + dikdortgen(430, 190, 190, 70, '#3a404a') + dikdortgen(515, 260, 18, 190, '#3a404a') + dikdortgen(0, 520, 800, 80, '#a98a66'),
  depo: dikdortgen(0, 0, 800, 600, '#dfe2e6') + dikdortgen(0, 500, 800, 100, '#8b857c') + tekrar(4, (k) => tekrar(5 - k, (s) => dikdortgen(90 + s * 130 + k * 65, 420 - k * 85, 120, 75, ['#e3b04b', '#d98c4a', '#c9c3b6', '#7f9bb3'][k]))),
};
const LOGO = (renk) => dikdortgen(0, 0, 800, 600, renk) + `<path d="M250 330 L400 180 L550 330 L510 330 L510 450 L290 450 L290 330 Z" fill="#fff"/>` + dikdortgen(370, 360, 60, 90, renk);
Object.assign(RESIMLER, {
  logo1: LOGO('#3a404a'), logo2: LOGO('#8a5a3b'), logo3: LOGO('#2f6b5a'), logo4: LOGO('#35588a'),
  belge: dikdortgen(0, 0, 800, 600, '#d9dce1') + dikdortgen(190, 40, 420, 520, '#fff') + dikdortgen(240, 100, 320, 36, '#3a404a') + tekrar(7, (i) => dikdortgen(240, 180 + i * 42, i % 3 ? 320 : 240, 14, '#aab0b8')) +
    `<text x="400" y="530" font-family="sans-serif" font-size="44" font-weight="bold" text-anchor="middle" fill="#9b1c1c">ÖRNEK BELGE</text>`,
});
function resimUret(ad) {
  const dosya = path.join(klasor, `${ad}.png`);
  if (!fs.existsSync(dosya)) {
    const sayfa = path.join(klasor, `${ad}.svg`);
    fs.writeFileSync(sayfa, `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">${RESIMLER[ad]}</svg>`);
    execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--window-size=800,600', `--screenshot=${dosya}`, `file://${sayfa}`], { stdio: 'ignore' });
  }
  return fs.readFileSync(dosya);
}
async function yukle(c, depo, ad) {
  const yol = `${c.uid}/ornek-${ad}-${Math.random().toString(36).slice(2, 8)}.png`;
  ok(await c.storage.from(depo).upload(yol, resimUret(ad), { contentType: 'image/png' }));
  return yol;
}

const logoEkle = async (c, ad) => ok(await c.from('profiller').update({ foto_yolu: await yukle(c, 'isler', ad) }).eq('id', c.pid));
const belgeEkle = async (c, tur) => ok(await c.from('belgeler').insert({ tur, yol: await yukle(c, 'belge', 'belge') }));
const mesaj = async (kimden, kime, metin, kalem) => ok(await kimden.rpc('mesaj_gonder', { p_alici: kime.pid, p_metin: metin, p_kalem: kalem ?? null }));
const iscilik = async (c, kalem, fiyat, ek = {}) => ok(await c.rpc('teklif_ver', { p_kalem: kalem.id, p: { birim_fiyat: fiyat, sure_gun: 30, gecerlilik: gun(30), dahil: ['Sarf malzeme'], garanti: '2 yıl işçilik', baslama: 'Nisan başı', ...ek } }));
const malzeme = async (c, kalem, fiyatlar, ek = {}) => ok(await c.rpc('teklif_ver', { p_kalem: kalem.id, p: { satirlar: Object.fromEntries(kalem.malzeme_satirlari.map((s, i) => [s.id, fiyatlar[i]])), nakliye: 3500, gecerlilik: gun(15), marka: 'Yerli üretim', sure_gun: 3, dahil: ['İndirme dahil', 'Stokta var'], ...ek } }));
const sec = async (c, teklif) => ok(await c.rpc('teklif_sec', { p_teklif: teklif, p_sec: true }));

// ---------- hesaplar ----------
const IL = 68;
async function hesap(telefon, profil, ek = {}) {
  const password = `ornek-${Math.random().toString(36).slice(2)}A1!`;
  ok(await yonetici.auth.admin.createUser({ phone: telefon, password, phone_confirm: true, user_metadata: { ornek: '1' } }));
  const c = istemci();
  c.uid = ok(await c.auth.signInWithPassword({ phone: telefon, password })).user.id;
  c.pid = ok(await c.from('profiller').insert({ il: IL, ...profil }).select('id').single()).id;
  if (Object.keys(ek).length) ok(await c.from('profiller').update(ek).eq('id', c.pid));
  return c;
}
const gun = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

async function projeAc(c, p, resimler = []) {
  const fotograflar = [];
  for (const r of resimler) fotograflar.push(await yukle(c, 'proje', r));
  const id = ok(await c.rpc('is_ac', { p: { il: IL, bina_tipi: 'Apartman', son_teklif: gun(14), odeme: ['Nakit / havale', 'Aşamalı'], santiye: ['Elektrik ve su'], istenen: ['Fatura'], arayabilsin: true, fotograflar, ...p } }));
  const kalemler = ok(await c.from('kalemler').select('id, meslek, malzeme_satirlari(id, sira)').eq('proje_id', id).order('sira'));
  for (const k of kalemler) k.malzeme_satirlari.sort((a, b) => a.sira - b.sira);
  return { id, kalem: Object.fromEntries(kalemler.map((k) => [k.meslek, k])) };
}

async function isEkle(c, is, resimler, once, sonra) {
  const fotograflar = [];
  for (const r of resimler) fotograflar.push(await yukle(c, 'isler', r));
  ok(await c.from('isler').insert({ ...is, fotograflar, once_foto: once ? await yukle(c, 'isler', once) : null, sonra_foto: sonra ? await yukle(c, 'isler', sonra) : null }));
}

async function ekle() {
  if (psql(`select count(*) from auth.users where ${IZ}`) !== '0') throw new Error('Örnek veri zaten var. Önce: node scripts/ornek-veri.mjs --sil');
  if (psql(`select count(*) from auth.users where phone in ('905550000002','905550000003')`) !== '0') throw new Error('0555 000 00 02 / 03 numaraları kullanımda; dokunulmadı.');

  // Giriş yapılabilen iki örnek hesap.
  const usta = await hesap('905550000002', { tur: 'usta', ad: 'Hasan Usta Mantolama', meslekler: ['Mantolama', 'Boya'] }, {
    ilce: 'Merkez', ekip_sayisi: 6, usta_sayisi: 2, kalfa_sayisi: 2, cirak_sayisi: 2, deneyim_yili: 14, calisma_saatleri: 'Pzt–Cmt 08.00–18.00',
    sartlar: ['SGK’lı ekip', 'Fatura keserim'], odeme: ['Nakit / havale', 'Aşamalı'], ek_iller: [50, 51], sehir_disi: 'konaklama',
    aciklama: 'Dış cephe mantolama ve boya. Keşfe ücretsiz geliriz.',
  });
  const malzemeci = await hesap('905550000003', { tur: 'malzemeci', ad: 'Ihlara Yapı Market', meslekler: ['Yalıtım', 'Boya'] }, {
    ilce: 'Merkez', adres: 'Sanayi Sitesi 4. Blok No 12', calisma_saatleri: 'Her gün 08.00–19.00', aciklama: 'Yalıtım ve boya malzemesi, şantiyeye teslim.',
  });

  // Yalnızca listelerde görünen diğer hesaplar.
  const ustalar = [
    ['Yılmaz Elektrik', ['Elektrik'], 'Merkez', 3, 'elektrik'],
    ['Özkan Sıhhi Tesisat', ['Sıhhi tesisat', 'Doğalgaz'], 'Ortaköy', 4, null],
    ['Demir Seramik Ekibi', ['Seramik', 'Mermer'], 'Merkez', 5, 'seramik'],
    ['Kaya Alçı ve Boya', ['Alçı', 'Boya'], 'Güzelyurt', 8, 'boya'],
  ];
  let no = 0;
  const diger = [];
  for (const [ad, meslekler, ilce, ekip, resim] of ustalar) {
    const c = await hesap(`9055599900${String(++no).padStart(2, '0')}`, { tur: 'usta', ad, meslekler }, { ilce, ekip_sayisi: ekip, sartlar: ['SGK’lı ekip'] });
    await isEkle(c, { ad: `${meslekler[0]} işi, 12 daire`, yer: `Aksaray ${ilce}`, metraj: '12 daire', tarih: '2026', durum: 'tamam', aciklama: 'Zamanında teslim edildi.' }, [resim ?? ['elektrik', 'seramik', 'boya', 'iskele'][no - 1]]);
    ok(await c.from('profiller').update({ deneyim_yili: 5 + no * 3, aciklama: `${meslekler.join(' ve ')} işleri yapıyoruz.`, calisma_saatleri: 'Pzt–Cmt 08.00–18.00', odeme: ['Nakit / havale', 'Aşamalı'] }).eq('id', c.pid));
    await belgeEkle(c, no % 2 ? 'MYK belgesi' : 'Ustalık belgesi');
    diger.push(c);
  }
  const hasandagi = await hesap('905559990011', { tur: 'malzemeci', ad: 'Hasandağı İnşaat Malzemeleri', meslekler: ['Kaba malzeme', 'Seramik'] }, { ilce: 'Merkez', adres: 'Nevşehir Yolu No 40', calisma_saatleri: 'Pzt–Cmt 08.00–18.30', aciklama: 'Kaba malzeme ve seramik.' });
  const elektrikci = await hesap('905559990012', { tur: 'malzemeci', ad: 'Aksaray Elektrik Deposu', meslekler: ['Elektrik', 'Tesisat'] }, { ilce: 'Merkez', adres: 'Sanayi Sitesi 2. Blok', calisma_saatleri: 'Pzt–Cmt 08.30–19.00', aciklama: 'Elektrik ve tesisat malzemesi.' });
  await isEkle(hasandagi, { ad: 'Depodan teslim', yer: 'Nevşehir Yolu' }, ['depo']);
  await isEkle(elektrikci, { ad: 'Pano hazırlığı', yer: 'Sanayi Sitesi' }, ['elektrik']);
  await logoEkle(hasandagi, 'logo2');
  await logoEkle(elektrikci, 'logo4');

  const firma = await hesap('905559990021', { tur: 'firma', ad: 'Somuncu Baba Yapı', yetkili: 'Mehmet Arslan' }, {
    ilce: 'Merkez', faaliyet: ['Konut', 'Kentsel dönüşüm'], kurulus_yili: 2011, adres: 'Taşpazar Mahallesi', aciklama: 'Konut ve kentsel dönüşüm projeleri.',
  });
  const firma2 = await hesap('905559990022', { tur: 'firma', ad: 'Ulu Irmak İnşaat', yetkili: 'Ayşe Çetin' }, { ilce: 'Merkez', faaliyet: ['Ticari bina', 'Tadilat'], kurulus_yili: 2004 });

  await logoEkle(firma, 'logo1');
  await logoEkle(firma2, 'logo4');
  await logoEkle(malzemeci, 'logo3');
  await logoEkle(usta, 'logo2');
  await belgeEkle(usta, 'MYK belgesi');
  await belgeEkle(usta, 'Ustalık belgesi');
  await belgeEkle(malzemeci, 'Vergi levhası');
  await isEkle(firma2, { ad: 'Meydan İş Hanı yenileme', yer: 'Aksaray Merkez', metraj: '4 kat', tarih: '2024', durum: 'tamam' }, ['iskele']);
  await isEkle(usta, { ad: 'Zafer Mahallesi dış cephe', yer: 'Aksaray Merkez', metraj: '1.400 m²', tarih: 'Eylül 2026', durum: 'tamam' }, ['iskele', 'yeni'], 'eski', 'yeni');
  await isEkle(usta, { ad: 'Apartman iç boya', yer: 'Aksaray Merkez', metraj: '900 m²', tarih: 'Aralık 2026', durum: 'devam' }, ['boya']);
  await isEkle(malzemeci, { ad: 'Depomuzdan', yer: 'Sanayi Sitesi' }, ['depo']);
  await isEkle(firma, { ad: 'Kılıçaslan Konakları', yer: 'Aksaray Merkez', metraj: '32 daire', tarih: '2025', durum: 'tamam' }, ['yeni']);

  const vadi = await projeAc(firma, {
    ad: 'Vadi Evleri B Blok', ilce: 'Merkez', mahalle: 'Zafer', daire: 24, kat: 6, metrekare: 2800, baslangic: 'Mart 2027', santiye: ['Elektrik ve su', 'İskele'],
    kalemler: [
      { meslek: 'Mantolama', malzeme_turu: 'Yalıtım', miktar: 1850, birim: 'm²', mod: 'ikisi', kalinlik: '5 cm EPS', aciklama: 'Eski sıva onarılacak.', satirlar: [{ ad: 'Yalıtım levhası', miktar: 1943, birim: 'm²' }, { ad: 'Yapıştırıcı 25 kg', miktar: 370, birim: 'torba' }, { ad: 'Dübel', miktar: 11100, birim: 'adet' }] },
      { meslek: 'Boya', malzeme_turu: 'Boya', miktar: 3200, birim: 'm²', mod: 'iscilik' },
    ],
  }, ['eski']);
  await projeAc(firma2, { ad: 'Çarşı İş Merkezi tadilatı', ilce: 'Merkez', bina_tipi: 'Ticari bina', kat: 4, kalemler: [{ meslek: 'Elektrik', malzeme_turu: 'Elektrik', miktar: 240, birim: 'nokta', mod: 'iscilik' }, { meslek: 'Seramik', malzeme_turu: 'Seramik', miktar: 600, birim: 'm²', mod: 'iscilik' }] }, ['iskele']);

  // Senin firman varsa ona da iki örnek proje, gelen teklif ve mesaj eklenir.
  if (psql(`select count(*) from profiller p join auth.users u on u.id = p.kullanici_id where u.phone = '${SENIN_NUMARAN}' and p.tur = 'firma'`) === '1') {
    const sen = istemci();
    ok(await sen.auth.signInWithOtp({ phone: `+${SENIN_NUMARAN}` }));
    sen.uid = ok(await sen.auth.verifyOtp({ phone: `+${SENIN_NUMARAN}`, token: '123456', type: 'sms' })).user.id;
    sen.pid = psql(`select id from profiller where kullanici_id = '${sen.uid}'`);
    // Boş alanlar doldurulur; yazdıkların değişmez.
    for (const [alan, deger] of Object.entries(SENIN_ALANLAR)) {
      psql(Array.isArray(deger)
        ? `update profiller set ${alan} = array[${deger.map((x) => `'${x}'`)}]::text[] where id = '${sen.pid}' and ${alan} = '{}'`
        : `update profiller set ${alan} = '${deger}' where id = '${sen.pid}' and ${alan} is null`);
    }
    if (!psql(`select foto_yolu from profiller where id = '${sen.pid}'`)) await logoEkle(sen, 'logo1');
    await belgeEkle(sen, 'Vergi levhası');
    await isEkle(sen, { ad: 'Gül Apartmanı (örnek)', yer: 'Aksaray Merkez', metraj: '20 daire', tarih: '2025', durum: 'tamam', aciklama: 'Anahtar teslim yapıldı.' }, ['yeni'], 'eski', 'yeni');
    await isEkle(sen, { ad: 'Yeşil Vadi Evleri (örnek)', yer: 'Aksaray Merkez', metraj: '48 daire', tarih: '2027', durum: 'devam' }, ['iskele']);

    const [elektrik, tesisat, seramik, alci] = diger;
    const tam = { istenen: ['SGK’lı ekip', 'Fatura'], santiye: ['Elektrik ve su', 'İskele', 'Vinç / asansör'], odeme: ['Nakit / havale', 'Aşamalı', 'Vadeli / çek / senet'] };
    const park = await projeAc(sen, {
      ad: 'Park Konutları (örnek)', ilce: 'Merkez', mahalle: 'Zafer', daire: 16, kat: 4, metrekare: 1900, baslangic: 'Nisan 2027', ...tam,
      kalemler: [
        { meslek: 'Mantolama', malzeme_turu: 'Yalıtım', miktar: 1200, birim: 'm²', mod: 'ikisi', kalinlik: '5 cm taş yünü', aciklama: 'Kuzey cephede eski boya kazınacak.', satirlar: [{ ad: 'Yalıtım levhası', miktar: 1260, birim: 'm²' }, { ad: 'Yapıştırıcı 25 kg', miktar: 240, birim: 'torba' }, { ad: 'Sıva 25 kg', miktar: 240, birim: 'torba' }, { ad: 'Dübel', miktar: 7200, birim: 'adet' }, { ad: 'Donatı filesi', miktar: 1320, birim: 'm²' }] },
        { meslek: 'Boya', malzeme_turu: 'Boya', miktar: 2100, birim: 'm²', mod: 'iscilik', aciklama: 'İç cephe, iki kat.' },
        { meslek: 'Seramik', malzeme_turu: 'Seramik', miktar: 640, birim: 'm²', mod: 'ikisi', satirlar: [{ ad: 'Zemin seramiği 60x60', miktar: 675, birim: 'm²' }, { ad: 'Seramik yapıştırıcı 25 kg', miktar: 130, birim: 'torba' }] },
        { meslek: 'Sıhhi tesisat', malzeme_turu: 'Tesisat', miktar: 16, birim: 'daire', mod: 'iscilik' },
      ],
    }, ['eski', 'iskele']);
    const bahce = await projeAc(sen, {
      ad: 'Bahçe Apartmanı (örnek)', ilce: 'Merkez', mahalle: 'Hacılar Harmanı', daire: 8, kat: 4, metrekare: 960, baslangic: 'Ocak 2027', ...tam,
      kalemler: [
        { meslek: 'Elektrik', malzeme_turu: 'Elektrik', miktar: 160, birim: 'nokta', mod: 'ikisi', satirlar: [{ ad: 'Kablo 3x2,5', miktar: 1200, birim: 'mt' }, { ad: 'Priz ve anahtar', miktar: 160, birim: 'adet' }, { ad: 'Sigorta panosu', miktar: 8, birim: 'adet' }] },
        { meslek: 'Alçı', malzeme_turu: 'Kaba malzeme', miktar: 1800, birim: 'm²', mod: 'iscilik' },
      ],
    }, ['boya']);

    const { Mantolama: mant, Boya: boya, Seramik: sera, 'Sıhhi tesisat': sihhi } = park.kalem;
    const { Elektrik: elk, 'Alçı': alc } = bahce.kalem;
    // Aynı teklifi iki kez vermek teklif geçmişini de doldurur.
    await iscilik(usta, mant, 440, { dahil: ['İskele', 'Sarf malzeme'] });
    const mantUsta = await iscilik(usta, mant, 420, { dahil: ['İskele', 'Sarf malzeme'], aciklama: 'Keşif sonrası fiyat güncellendi.' });
    await iscilik(alci, mant, 465, { sure_gun: 25 });
    const mantMalz = await malzeme(malzemeci, mant, [185, 170, 160, 4, 28]);
    await malzeme(hasandagi, mant, [195, 165, 170, 3.5, 30], { nakliye: 2500, marka: 'Muadil ürün', dahil: ['Muadil ürün'] });
    await iscilik(usta, boya, 95, { sure_gun: 20 });
    await iscilik(alci, boya, 88, { sure_gun: 24 });
    await iscilik(seramik, sera, 260);
    await malzeme(hasandagi, sera, [310, 145]);
    await iscilik(tesisat, sihhi, 14500, { sure_gun: 40 });
    const elkUsta = await iscilik(elektrik, elk, 650);
    await malzeme(elektrikci, elk, [32, 95, 2400]);
    await iscilik(alci, alc, 130);
    await sec(sen, mantUsta);
    await sec(sen, mantMalz);
    await sec(sen, elkUsta);
    ok(await sen.from('butceler').insert({ proje_id: park.id, tutar: 1500000 }));
    ok(await sen.from('butceler').insert({ proje_id: bahce.id, tutar: 180000 }));
    for (const c of [usta, elektrik, seramik, malzemeci, elektrikci]) ok(await sen.from('favoriler').insert({ favori_id: c.pid }));

    await mesaj(usta, sen, 'Merhaba, iskele bizden. Hafta içi keşfe gelebiliriz.', mant.id);
    await mesaj(sen, usta, 'Perşembe saat 10 uygun mu?', mant.id);
    await mesaj(usta, sen, 'Uygun, şantiyede olacağız.', mant.id);
    await mesaj(malzemeci, sen, 'Levhalar stokta, iki günde teslim ederiz.', mant.id);
    await mesaj(sen, malzemeci, 'Kata taşıma da olur mu?', mant.id);
    await mesaj(malzemeci, sen, 'Olur, ayrıca ücret almayız.', mant.id);
    await mesaj(elektrik, sen, 'Pano yerini görmek istiyorum, ne zaman gelelim?', elk.id);
    ok(await sen.from('taslaklar').insert({ veri: { proje: { ad: 'Çınar Sitesi (örnek)', il: 68, ilce: 'Merkez' }, kalemler: [] } }));
    await sen.auth.signOut({ scope: 'local' });
  }

  // Usta ve malzemeci hesabında da boş ekran kalmasın.
  const vadiMant = vadi.kalem.Mantolama;
  const teklif = ok(await usta.rpc('teklif_ver', { p_kalem: vadiMant.id, p: { birim_fiyat: 395, sure_gun: 45, gecerlilik: gun(30), dahil: ['İskele'] } }));
  ok(await malzemeci.rpc('teklif_ver', { p_kalem: vadiMant.id, p: { satirlar: Object.fromEntries(vadiMant.malzeme_satirlari.map((s, i) => [s.id, [180, 165, 4][i]])), nakliye: 4000, gecerlilik: gun(15) } }));
  ok(await firma.rpc('teklif_sec', { p_teklif: teklif, p_sec: true }));
  ok(await firma.rpc('mesaj_gonder', { p_alici: usta.pid, p_metin: 'Teklifiniz uygun, yarın şantiyede görüşelim.', p_kalem: vadiMant.id }));
  ok(await firma.rpc('mesaj_gonder', { p_alici: malzemeci.pid, p_metin: 'Nakliye fiyata dahil olabilir mi?', p_kalem: vadiMant.id }));
  console.log('Örnek veri eklendi.\nGiriş (kod 123456): firma 0555 000 00 01 · usta 0555 000 00 02 · malzemeci 0555 000 00 03');
}

try {
  await (process.argv.includes('--sil') ? sil() : ekle());
} finally {
  fs.rmSync(klasor, { recursive: true, force: true });
}
