export type ProfilTuru = 'firma' | 'usta' | 'malzemeci';
export type Gizlilik = 'kural' | 'herkes' | 'mesaj';

export type YeniProfil = {
  tur: ProfilTuru;
  ad: string;
  yetkili: string | null;
  il: number;
  meslekler: string[];
};

/** Başkalarının görebildiği alanlar. */
export type AcikProfil = YeniProfil & {
  id: string;
  ilce: string | null;
  aciklama: string | null;
  deneyim_yili: number | null;
  ekip_sayisi: number | null;
  kurulus_yili: number | null;
  adres: string | null;
  faaliyet: string[];
  ilceler: string[];
  sehir_disi: 'gitmem' | 'konaklama' | 'her_yer' | null;
  whatsapp: boolean;
  usta_sayisi: number | null;
  kalfa_sayisi: number | null;
  cirak_sayisi: number | null;
  musait: 'hemen' | 'tarih' | 'dolu' | null;
  musait_tarih: string | null;
  sartlar: string[];
  odeme: string[];
  teslimat: string[];
  markalar: string | null;
  foto_yolu: string | null;
  calisma_saatleri: string | null;
  askida: boolean;
  ek_iller: number[];
};

export type Profil = AcikProfil & { gizlilik: Gizlilik; bildirim_kapali: string[] };

export const ACIK_SUTUNLAR = 'id, tur, ad, yetkili, il, ilce, meslekler, aciklama, deneyim_yili, ekip_sayisi, kurulus_yili, adres, faaliyet, ilceler, sehir_disi, whatsapp, usta_sayisi, kalfa_sayisi, cirak_sayisi, musait, musait_tarih, sartlar, odeme, teslimat, markalar, ek_iller, foto_yolu, calisma_saatleri, askida';

export const TUR_ADI: Record<ProfilTuru, string> = {
  firma: 'İnşaat firması',
  usta: 'Usta',
  malzemeci: 'Malzemeci',
};

export const turMu = (x: unknown): x is ProfilTuru => x === 'firma' || x === 'usta' || x === 'malzemeci';

/** Kaydetmeden önce kontrol; sorun yoksa null. Aynı kurallar veritabanında da var. */
export function profilHatasi(p: YeniProfil): string | null {
  if (p.ad.trim().length < 2) return p.tur === 'usta' ? 'Adını yaz.' : 'Firma ya da mağaza adını yaz.';
  if (p.tur === 'usta' && p.meslekler.length === 0) return 'En az bir meslek seç.';
  if (p.tur === 'malzemeci' && p.meslekler.length === 0) return 'Ne sattığını seç.';
  if (!(p.il >= 1 && p.il <= 81)) return 'Şehrini seç.';
  return null;
}
