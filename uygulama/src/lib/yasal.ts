import yasal from '../veri/yasal.json';

export type MetinAdi = keyof typeof yasal.metinler;

const doldur = (x: string) => x.replace(/\{\{(\w+)\}\}/g, (tum, ad) => yasal.yayinci[ad as keyof typeof yasal.yayinci] ?? tum);

export const yayinci = yasal.yayinci;
export const yasalSurum = yasal.surum;

/** Yayıncı bilgileri yerine yazılmış metin. */
export function yasalMetin(ad: MetinAdi) {
  const m = yasal.metinler[ad];
  return { baslik: m.baslik, bolumler: m.bolumler.map((b) => ({ baslik: b.baslik, maddeler: b.maddeler.map(doldur) })) };
}
