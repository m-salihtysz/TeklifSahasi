import type { Birim, MalzemeSatiri } from '../veri/meslekler';
import { aramaMetni, gunSonra } from './bicim';
import { ACIK_SUTUNLAR, type AcikProfil, type ProfilTuru } from './profil';
import { supabase } from './supabase';
import { BOLGELER, type Bolge } from '../veri/bolgeler';

export type Mod = 'iscilik' | 'malzeme' | 'ikisi';
export type TeklifTuru = 'iscilik' | 'malzeme';

export const MOD_ADI: Record<Mod, string> = { iscilik: 'Sadece işçilik', malzeme: 'Sadece malzeme', ikisi: 'İşçilik + malzeme' };

type Kisi = { id: string; ad: string; ekip_sayisi: number | null };

export type Satir = MalzemeSatiri & { id: string; sira: number };

export type Teklif = {
  id: string;
  kalem_id: string;
  veren_id: string;
  tur: TeklifTuru;
  birim_fiyat: number | null;
  toplam: number;
  eksik_satir: number;
  kdv_dahil: boolean;
  nakliye: number;
  sure_gun: number | null;
  dahil: string[];
  marka: string | null;
  baslama: string | null;
  gecerlilik: string;
  garanti: string | null;
  aciklama: string | null;
  durum: 'gonderildi' | 'geri_cekildi';
  eskidi: boolean;
  ek_liste: MalzemeSatiri[];
  veren?: Kisi;
  teklif_satirlari: { satir_id: string; birim_fiyat: number }[];
};

export type Kalem = {
  id: string;
  proje_id: string;
  meslek: string;
  miktar: number;
  birim: Birim;
  mod: Mod;
  aciklama: string | null;
  durum: 'acik' | 'kapali';
  secilen_iscilik: string | null;
  secilen_malzeme: string | null;
  sira: number;
  kalinlik: string | null;
  malzeme_satirlari: Satir[];
  teklifler: Teklif[];
};

export type ProjeBilgi = {
  id: string;
  firma_id: string;
  ad: string;
  il: number;
  ilce: string;
  mahalle: string | null;
  bina_tipi: string;
  daire: number | null;
  kat: number | null;
  metrekare: number | null;
  baslangic: string | null;
  son_teklif: string;
  odeme: string[];
  santiye: string[];
  istenen: string[];
  durum: 'acik' | 'kapali';
  olusturma: string;
  fotograflar: string[];
  dosya_yollari: string[];
  dosya_adlari: string[];
  firma: { id: string; ad: string };
};

export type Proje = ProjeBilgi & { kalemler: Kalem[] };
export type AcikKalem = Omit<Kalem, 'malzeme_satirlari' | 'teklifler'> & {
  proje: ProjeBilgi;
  malzeme_satirlari: { id: string }[];
  teklifler: Pick<Teklif, 'id' | 'veren_id' | 'durum'>[];
};
export type Teklifim = Teklif & { kalem: Omit<Kalem, 'teklifler' | 'malzeme_satirlari'> & { proje: ProjeBilgi } };

/** Hata varsa fırlatır, yoksa veriyi döndürür. */
function al<T>({ data, error }: { data: unknown; error: unknown }): T {
  if (error) throw error;
  return data as T;
}

// kalemler ile teklifler arasında üç bağ var; hangisinin kullanılacağı belirtilmeli.
const TEKLIFLER = 'teklifler!teklifler_kalem_id_fkey';
const FIRMA = 'firma:profiller(id, ad)';
const PROJE = `*, ${FIRMA}, kalemler(*, malzeme_satirlari(*), ${TEKLIFLER}(*, veren:profiller(id, ad, ekip_sayisi), teklif_satirlari(satir_id, birim_fiyat)))`;

const sirala = (p: Proje): Proje => ({
  ...p,
  kalemler: [...p.kalemler]
    .sort((a, b) => a.sira - b.sira)
    .map((k) => ({ ...k, malzeme_satirlari: [...k.malzeme_satirlari].sort((a, b) => a.sira - b.sira) })),
});

export const projeGetir = async (id: string) => sirala(al<Proje>(await supabase.from('projeler').select(PROJE).eq('id', id).single()));

/** Kalemin kendisi ve bağlı olduğu proje. */
export async function kalemGetir(id: string) {
  const { proje_id } = al<{ proje_id: string }>(await supabase.from('kalemler').select('proje_id').eq('id', id).single());
  const proje = await projeGetir(proje_id);
  return { proje, kalem: proje.kalemler.find((k) => k.id === id)! };
}

export const firmaAcikIsleri = async (firmaId: string) =>
  al<(Kalem & { proje: ProjeBilgi })[]>(
    await supabase
      .from('kalemler')
      .select('*, proje:projeler!inner(*)')
      .eq('durum', 'acik')
      .eq('proje.durum', 'acik')
      .eq('proje.firma_id', firmaId)
      .gte('proje.son_teklif', gunSonra(0)),
  );

export const projelerimGetir = async (firmaId: string) =>
  al<Proje[]>(
    await supabase
      .from('projeler')
      .select(`*, kalemler(id, meslek, durum, sira, ${TEKLIFLER}(id, durum))`)
      .eq('firma_id', firmaId)
      .order('olusturma', { ascending: false })
      .order('sira', { referencedTable: 'kalemler' }),
  );

export type Konum = { tumu: boolean; il: number; ilceler: string[]; bolge?: Bolge };

export async function acikKalemler(tur: ProfilTuru, konum: Konum) {
  let q = supabase
    .from('kalemler')
    .select(`*, proje:projeler!inner(*, ${FIRMA}), malzeme_satirlari(id), ${TEKLIFLER}(id, veren_id, durum)`)
    .eq('durum', 'acik')
    .neq('mod', tur === 'usta' ? 'malzeme' : 'iscilik')
    .eq('proje.durum', 'acik')
    .gte('proje.son_teklif', gunSonra(0));
  if (konum.bolge) q = q.in('proje.il', BOLGELER[konum.bolge]);
  else if (!konum.tumu) {
    q = q.eq('proje.il', konum.il);
    if (konum.ilceler.length) q = q.in('proje.ilce', konum.ilceler);
  }
  const liste = al<AcikKalem[]>(await q.limit(200));
  return liste.sort((a, b) => a.proje.son_teklif.localeCompare(b.proje.son_teklif));
}

export const tekliflerimGetir = async (profilId: string) =>
  al<Teklifim[]>(
    await supabase
      .from('teklifler')
      .select(`*, kalem:kalemler!teklifler_kalem_id_fkey(*, proje:projeler(*, ${FIRMA}))`)
      .eq('veren_id', profilId)
      .order('guncelleme', { ascending: false }),
  );

export const isAc = async (p: object) => al<string>(await supabase.rpc('is_ac', { p }));
export const teklifVer = async (kalem: string, p: object) => al<string>(await supabase.rpc('teklif_ver', { p_kalem: kalem, p }));
export const teklifSec = async (id: string, sec: boolean) => al(await supabase.rpc('teklif_sec', { p_teklif: id, p_sec: sec }));
export const teklifGeriCek = async (id: string) => al(await supabase.rpc('teklif_geri_cek', { p_teklif: id }));
export const projeSil = async (id: string) => al(await supabase.rpc('proje_sil', { p_proje: id }));
export const sureUzat = async (id: string) => al(await supabase.rpc('sure_uzat', { p_proje: id }));
export const kalemKapat = async (id: string) => al(await supabase.rpc('kalem_kapat', { p_kalem: id }));

export const telefonGetir = async (profil: string) => al<string | null>(await supabase.rpc('telefon_getir', { p_profil: profil }));
export const numaramiPaylas = async (alan: string) => al(await supabase.rpc('numarami_paylas', { p_alan: alan }));

export type Sohbet = { kisi_id: string; ad: string; son_metin: string; zaman: string; okunmamis: number };
export type Mesaj = { id: string; gonderen: string; alici: string; metin: string; zaman: string; dosya_yolu: string | null; dosya_adi: string | null };

export const sohbetlerGetir = async () => al<Sohbet[]>(await supabase.rpc('sohbetlerim'));
export async function mesajlarGetir(ben: string, kisi: string) {
  const liste = al<Mesaj[]>(
    await supabase
      .from('mesajlar')
      .select('id, gonderen, alici, metin, zaman, dosya_yolu, dosya_adi')
      .or(`and(gonderen.eq.${ben},alici.eq.${kisi}),and(gonderen.eq.${kisi},alici.eq.${ben})`)
      .order('zaman', { ascending: false })
      .limit(200),
  );
  await supabase.rpc('okundu_yap', { p_kisi: kisi });
  return liste.reverse();
}
export const mesajGonder = async (alici: string, metin: string, kalem?: string, dosya?: { yol: string; ad: string }) =>
  al(await supabase.rpc('mesaj_gonder', { p_alici: alici, p_metin: metin, p_kalem: kalem ?? null, p_dosya: dosya?.yol ?? null, p_dosya_adi: dosya?.ad ?? null }));

/** Sohbetin en son hangi işle ilgili olduğu. */
export async function sohbetKonusu(ben: string, kisi: string) {
  const liste = al<{ kalem: { meslek: string; proje: { ad: string } } | null }[]>(
    await supabase
      .from('mesajlar')
      .select('kalem:kalemler(meslek, proje:projeler(ad))')
      .or(`and(gonderen.eq.${ben},alici.eq.${kisi}),and(gonderen.eq.${kisi},alici.eq.${ben})`)
      .not('kalem_id', 'is', null)
      .order('zaman', { ascending: false })
      .limit(1),
  );
  const k = liste[0]?.kalem;
  return k ? `${k.meslek} · ${k.proje.ad}` : null;
}

export const kalemGuncelle = async (id: string, p: object) => al(await supabase.rpc('kalem_guncelle', { p_kalem: id, p }));
export const sorunBildir = async (metin: string) => al(await supabase.rpc('sorun_bildir', { p_metin: metin }));

export type Taslak = { id: string; veri: { proje: { ad?: string; ilce?: string }; kalemler: { meslek: string }[] }; guncelleme: string };
export const taslaklarGetir = async () => al<Taslak[]>(await supabase.from('taslaklar').select('id, veri, guncelleme').order('guncelleme', { ascending: false }));
export async function taslakKaydet(id: string | null, veri: object) {
  const tablo = supabase.from('taslaklar');
  const istek = id ? tablo.update({ veri, guncelleme: new Date().toISOString() }).eq('id', id) : tablo.insert({ veri });
  return al<{ id: string }>(await istek.select('id').single()).id;
}
export const taslakSil = async (id: string) => al(await supabase.from('taslaklar').delete().eq('id', id));

export type Bildirim = { id: string; baslik: string; metin: string; yol: string; okundu: boolean; zaman: string };
export const bildirimlerGetir = async () =>
  al<Bildirim[]>(await supabase.from('bildirimler').select('*').order('zaman', { ascending: false }).limit(50));
export const bildirimOkundu = async (id: string) => al(await supabase.from('bildirimler').update({ okundu: true }).eq('id', id));

export const profilGetir = async (id: string) =>
  al<AcikProfil>(await supabase.from('profiller').select(ACIK_SUTUNLAR).eq('id', id).single());

export async function profilAra(tur: 'usta' | 'malzemeci', konum: Konum, meslek: string | null, ad: string, sadeceFavori = false) {
  let q = supabase.from('profiller').select(ACIK_SUTUNLAR).eq('tur', tur);
  if (sadeceFavori) {
    const favoriler = await favorilerGetir();
    if (!favoriler.length) return [];
    q = q.in('id', favoriler);
  } else if (konum.bolge) {
    const iller = BOLGELER[konum.bolge];
    q = q.or(`il.in.(${iller}),ek_iller.ov.{${iller}}`);
  } else if (!konum.tumu) {
    // Kendi ilinde seçtiği ilçeler (boşsa tüm il) ya da ek olarak çalıştığı il.
    const ek = `ek_iller.cs.{${konum.il}}`;
    if (konum.ilceler.length) {
      const liste = konum.ilceler.map((x) => `"${x}"`).join(',');
      q = q.or(`and(il.eq.${konum.il},or(ilce.in.(${liste}),ilceler.ov.{${liste}},and(ilce.is.null,ilceler.eq.{}))),${ek}`);
    } else q = q.or(`il.eq.${konum.il},${ek}`);
  }
  const engelli = await engellerimGetir();
  if (engelli.length) q = q.not('id', 'in', `(${engelli.map((e) => e.engellenen).join(',')})`);
  if (meslek) q = q.contains('meslekler', [meslek]);
  if (ad.trim()) q = q.ilike('ad_arama', `%${aramaMetni(ad.trim()).replace(/[%_\\]/g, '')}%`);
  return al<AcikProfil[]>(await q.order('ad').limit(100));
}

export const sikayetEt = async (hedef: string, sebep: string, aciklama: string, engelle: boolean) =>
  al(await supabase.rpc('sikayet_et', { p_hedef: hedef, p_sebep: sebep, p_aciklama: aciklama, p_engelle: engelle }));
export const engellerimGetir = async () =>
  al<{ engellenen: string; kisi: { ad: string } }[]>(await supabase.from('engeller').select('engellenen, kisi:profiller!engeller_engellenen_fkey(ad)'));
export const engelKaldir = async (hedef: string) => al(await supabase.rpc('engel_kaldir', { p_hedef: hedef }));

// ---------- favoriler ----------
export const favorilerGetir = async () => al<{ favori_id: string }[]>(await supabase.from('favoriler').select('favori_id')).map((x) => x.favori_id);
export const favoriEkle = async (id: string) => al(await supabase.from('favoriler').insert({ favori_id: id }));
export const favoriSil = async (id: string) => al(await supabase.from('favoriler').delete().eq('favori_id', id));

// ---------- belgeler ----------
export type Belge = { id: string; tur: string; yol: string };
export const belgelerGetir = async (profil: string) =>
  al<Belge[]>(await supabase.from('belgeler').select('id, tur, yol').eq('profil_id', profil).order('olusturma'));
export const belgeEkle = async (tur: string, yol: string) => al(await supabase.from('belgeler').insert({ tur, yol }));
export const belgeSil = async (id: string) => al(await supabase.from('belgeler').delete().eq('id', id));

// ---------- bütçe ve teklif geçmişi ----------
export const butceGetir = async (proje: string) =>
  al<{ tutar: number } | null>(await supabase.from('butceler').select('tutar').eq('proje_id', proje).maybeSingle())?.tutar ?? null;
export const butceYaz = async (proje: string, tutar: number | null) =>
  al(tutar ? await supabase.from('butceler').upsert({ proje_id: proje, tutar }) : await supabase.from('butceler').delete().eq('proje_id', proje));
export const gecmisGetir = async (teklif: string) =>
  al<{ toplam: number; zaman: string }[]>(await supabase.from('teklif_gecmisi').select('toplam, zaman').eq('teklif_id', teklif).order('zaman', { ascending: false }));

// ---------- meslekler ve yönetim ----------
export const ekMeslekleriGetir = async () => al<{ ad: string; grup: string }[]>(await supabase.from('ek_meslekler').select('ad, grup').order('ad'));
export const yoneticiMi = async () => al<boolean>(await supabase.rpc('yonetici_mi'));
export type Sikayet = {
  id: string;
  sebep: string;
  aciklama: string | null;
  zaman: string;
  kapandi: boolean;
  eden_ad: string | null;
  hedef_id: string | null;
  hedef_ad: string | null;
  hedef_askida: boolean;
};
export const sikayetlerGetir = async () => al<Sikayet[]>(await supabase.rpc('yonetim_sikayetler'));
export const sikayetKapat = async (id: string) => al(await supabase.rpc('yonetim_sikayet_kapat', { p_id: id }));
export const askiyaAl = async (profil: string, askida: boolean) => al(await supabase.rpc('yonetim_askiya_al', { p_profil: profil, p_askida: askida }));
export const icerikSil = async (tur: 'is' | 'proje', id: string) => al(await supabase.rpc('yonetim_icerik_sil', { p_tur: tur, p_id: id }));
export const meslekYaz = async (ad: string, grup: string, sil: boolean) => al(await supabase.rpc('yonetim_meslek', { p_ad: ad, p_grup: grup, p_sil: sil }));
export const kelimelerGetir = async () => al<string[]>(await supabase.rpc('yonetim_kelimeler'));
export const kelimeYaz = async (kelime: string, sil: boolean) => al(await supabase.rpc('yonetim_kelime', { p_kelime: kelime, p_sil: sil }));
