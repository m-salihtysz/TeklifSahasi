/** "1.250,5" ve "1250.5" gibi yazımları sayıya çevirir; geçersizse null. */
export function sayiOku(girdi: string): number | null {
  let x = girdi.trim().replace(/\s/g, '');
  if (!x) return null;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(x)) x = x.replace(/\./g, '');
  x = x.replace(',', '.');
  return /^\d+(\.\d+)?$/.test(x) ? Number(x) : null;
}

export function sayi(n: number): string {
  const [tam, kesir] = (Math.round(n * 100) / 100).toString().split('.');
  return tam.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (kesir ? `,${kesir}` : '');
}

/** Arama için: Türkçe harf ve büyük/küçük farkını kaldırır (veritabanındaki ad_arama ile aynı). */
export const aramaMetni = (x: string) => x.replace(/[İIıŞşĞğÜüÖöÇç]/g, (h) => 'iiissgguuoocc'['İIıŞşĞğÜüÖöÇç'.indexOf(h)]).toLowerCase();

export const tl = (n: number) => `${sayi(n)} TL`;

/** "05.01.2027" -> "2027-01-05"; geçersiz tarihse null. */
export function tarihOku(girdi: string): string | null {
  const m = girdi.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!m) return null;
  const [g, a, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, a - 1, g));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== a - 1 || t.getUTCDate() !== g) return null;
  return t.toISOString().slice(0, 10);
}

export const tarih = (iso: string) => iso.slice(0, 10).split('-').reverse().join('.');

/** Türkiye saatine göre bugünden n gün sonrası (YYYY-AA-GG). */
export function gunSonra(n: number, simdi = Date.now()): string {
  return new Date(simdi + 3 * 3600_000 + n * 86400_000).toISOString().slice(0, 10);
}

/** Karşılaştırma için KDV hariç tutar (%20 varsayılır). */
export const kdvHaric = (toplam: number, dahil: boolean) => (dahil ? Math.round((toplam / 1.2) * 100) / 100 : toplam);
