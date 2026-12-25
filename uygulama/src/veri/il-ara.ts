import { ILLER } from './iller';

// Telefonun Türkçe dil desteğine güvenmeden harfleri sadeleştirir: "izmir", "İZMİR", "sanliurfa" bulunur.
const HARF: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
const sade = (x: string) =>
  x
    .replace(/İ/g, 'i')
    .toLowerCase()
    .replace(/[çğıöşü]/g, (h) => HARF[h]);

const SIRALI = ILLER.map((ad, i) => ({ ad: ad as string, plaka: i + 1, sade: sade(ad) })).sort((a, b) =>
  a.sade < b.sade ? -1 : 1,
);

export function ilAra(metin: string) {
  const q = sade(metin.trim());
  return q ? SIRALI.filter((x) => x.sade.startsWith(q)) : SIRALI;
}
