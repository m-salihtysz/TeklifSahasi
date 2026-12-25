export const USTA_MESLEKLERI: { grup: string; liste: string[] }[] = [
  { grup: 'Hazırlık ve kaba inşaat', liste: ['Yıkım', 'Hafriyat', 'Kalıp', 'Demir', 'Beton', 'Duvar', 'Çatı', 'İskele'] },
  { grup: 'Tesisat', liste: ['Elektrik', 'Sıhhi tesisat', 'Isıtma', 'Doğalgaz', 'Klima', 'Asansör', 'Yangın', 'Güneş paneli'] },
  { grup: 'Yalıtım', liste: ['Mantolama', 'Su yalıtımı', 'Çatı yalıtımı', 'Ses yalıtımı'] },
  { grup: 'İnce işler', liste: ['Sıva', 'Alçı', 'Şap', 'Seramik', 'Mermer', 'Parke', 'Boya', 'Asma tavan'] },
  { grup: 'Doğrama ve montaj', liste: ['PVC', 'Alüminyum', 'Cam', 'Çelik kapı', 'İç kapı', 'Mutfak dolabı', 'Demir doğrama', 'Peyzaj'] },
];

export const MALZEME_TURLERI = ['Yalıtım', 'Elektrik', 'Tesisat', 'Seramik', 'Boya', 'Kaba malzeme', 'Doğrama'];

export type Birim = 'm²' | 'nokta' | 'daire' | 'mt' | 'm³' | 'ton' | 'adet' | 'götürü';
export const BIRIMLER: Birim[] = ['m²', 'nokta', 'daire', 'mt', 'm³', 'ton', 'adet', 'götürü'];

const VARSAYILAN_BIRIM: Record<string, Birim> = {
  Yıkım: 'götürü', Hafriyat: 'm³', Demir: 'ton', Beton: 'm³', İskele: 'm²',
  Elektrik: 'nokta', 'Sıhhi tesisat': 'daire', Isıtma: 'daire', Doğalgaz: 'daire', Klima: 'adet', Asansör: 'adet',
  Yangın: 'götürü', 'Güneş paneli': 'götürü', PVC: 'adet', Alüminyum: 'm²', 'Çelik kapı': 'adet', 'İç kapı': 'adet',
  'Mutfak dolabı': 'daire', 'Demir doğrama': 'mt', Peyzaj: 'götürü',
};
export const varsayilanBirim = (meslek: string): Birim => VARSAYILAN_BIRIM[meslek] ?? 'm²';

/** İş kalemini hangi malzemecilerin göreceğini belirler. */
const MALZEME_TURU: Record<string, string> = {
  Elektrik: 'Elektrik', 'Güneş paneli': 'Elektrik',
  'Sıhhi tesisat': 'Tesisat', Isıtma: 'Tesisat', Doğalgaz: 'Tesisat', Klima: 'Tesisat', Yangın: 'Tesisat',
  Mantolama: 'Yalıtım', 'Su yalıtımı': 'Yalıtım', 'Çatı yalıtımı': 'Yalıtım', 'Ses yalıtımı': 'Yalıtım',
  Seramik: 'Seramik', Mermer: 'Seramik', Parke: 'Seramik', Boya: 'Boya',
  PVC: 'Doğrama', Alüminyum: 'Doğrama', Cam: 'Doğrama', 'Çelik kapı': 'Doğrama', 'İç kapı': 'Doğrama',
  'Mutfak dolabı': 'Doğrama', 'Demir doğrama': 'Doğrama',
};
export const malzemeTuru = (meslek: string) => MALZEME_TURU[meslek] ?? 'Kaba malzeme';

export type MalzemeSatiri = { ad: string; miktar: number; birim: string };

/** Örnek sarfiyat (PLAN.md 5.2). Firma satırları değiştirebilir. */
export function metrajSablonu(meslek: string, m2: number): MalzemeSatiri[] | null {
  if (meslek !== 'Mantolama' || !(m2 > 0)) return null;
  const yukari = (x: number) => Math.ceil(Math.round(x * 1000) / 1000);
  return [
    { ad: 'Yalıtım levhası', miktar: yukari(m2 * 1.05), birim: 'm²' },
    { ad: 'Yapıştırıcı 25 kg', miktar: yukari((m2 * 5) / 25), birim: 'torba' },
    { ad: 'Sıva 25 kg', miktar: yukari((m2 * 5) / 25), birim: 'torba' },
    { ad: 'Dübel', miktar: yukari(m2 * 6), birim: 'adet' },
    { ad: 'Donatı filesi', miktar: yukari(m2 * 1.1), birim: 'm²' },
  ];
}
