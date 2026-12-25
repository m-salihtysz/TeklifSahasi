import { type Birim, malzemeTuru, varsayilanBirim } from '../veri/meslekler';
import type { Kalem, Mod } from './api';
import { sayi, sayiOku } from './bicim';

export type SatirGirdi = { ad: string; miktar: string; birim: string };
export type KalemGirdi = { meslek: string; miktar: string; birim: Birim; mod: Mod; aciklama: string; kalinlik: string; satirlar: SatirGirdi[] };

export const bosSatir = (): SatirGirdi => ({ ad: '', miktar: '', birim: 'adet' });

export const yeniKalem = (meslek: string): KalemGirdi => ({
  meslek,
  miktar: '',
  birim: varsayilanBirim(meslek),
  mod: 'iscilik',
  aciklama: '',
  kalinlik: '',
  satirlar: [],
});

export const kalemdenGirdi = (k: Kalem): KalemGirdi => ({
  meslek: k.meslek,
  miktar: sayi(k.miktar),
  birim: k.birim,
  mod: k.mod,
  aciklama: k.aciklama ?? '',
  kalinlik: k.kalinlik ?? '',
  satirlar: k.malzeme_satirlari.map((s) => ({ ad: s.ad, miktar: sayi(s.miktar), birim: s.birim })),
});

/** Eksik varsa kullanıcıya söylenecek cümle. listeDosyasi: malzeme listesi dosya olarak eklendi. */
export function kalemHatasi(k: KalemGirdi, listeDosyasi = false): string | null {
  if (k.birim !== 'götürü' && !sayiOku(k.miktar)) return `${k.meslek}: miktarı yaz.`;
  if (k.mod === 'iscilik') return null;
  const dolu = k.satirlar.filter((s) => s.ad.trim() || s.miktar.trim());
  if (dolu.length === 0) return listeDosyasi ? null : `${k.meslek}: en az bir malzeme satırı ekle ya da liste yükle.`;
  if (dolu.some((s) => !s.ad.trim() || !sayiOku(s.miktar) || !s.birim.trim())) return `${k.meslek}: malzeme satırlarında ad, miktar ve birim olmalı.`;
  return null;
}

export const kalemVerisi = (k: KalemGirdi) => ({
  meslek: k.meslek,
  malzeme_turu: malzemeTuru(k.meslek),
  miktar: k.birim === 'götürü' ? 1 : sayiOku(k.miktar),
  birim: k.birim,
  mod: k.mod,
  aciklama: k.aciklama,
  kalinlik: k.kalinlik,
  satirlar:
    k.mod === 'iscilik' ? [] : k.satirlar.filter((s) => s.ad.trim()).map((s) => ({ ad: s.ad.trim(), miktar: sayiOku(s.miktar), birim: s.birim.trim() })),
});
