import { BOLGELER } from '../src/veri/bolgeler';
import { aramaMetni } from '../src/lib/bicim';
import { gunSonra, kdvHaric, sayiOku, tarih, tarihOku, tl } from '../src/lib/bicim';
import { profilHatasi, type YeniProfil } from '../src/lib/profil';
import { telefonDuzelt } from '../src/lib/telefon';
import { ilAra } from '../src/veri/il-ara';
import { ilAdi, ILLER } from '../src/veri/iller';
import { metrajSablonu } from '../src/veri/meslekler';

test('telefon numarası tek biçime çevrilir', () => {
  for (const x of ['0555 000 00 01', '5550000001', '+90 555 000 00 01', '905550000001', '00905550000001', '(0555) 000-00-01']) {
    expect(telefonDuzelt(x)).toBe('+905550000001');
  }
  for (const x of ['', '0224 000 00 00', '555000000', '55500000012', 'abc5550000001']) {
    expect(telefonDuzelt(x)).toBeNull();
  }
});

test('81 il, plaka sırasıyla', () => {
  expect(ILLER).toHaveLength(81);
  expect(new Set(ILLER).size).toBe(81);
  expect([ilAdi(1), ilAdi(16), ilAdi(34), ilAdi(35), ilAdi(81)]).toEqual(['Adana', 'Bursa', 'İstanbul', 'İzmir', 'Düzce']);
});

test('il araması Türkçe harflere takılmaz', () => {
  expect(ilAra('izm')[0]).toMatchObject({ ad: 'İzmir', plaka: 35 });
  expect(ilAra('İST')[0].ad).toBe('İstanbul');
  expect(ilAra('sanli')[0].ad).toBe('Şanlıurfa');
  expect(ilAra('yok')).toHaveLength(0);
  expect(ilAra('')).toHaveLength(81);
});

test('profil kuralları', () => {
  const p: YeniProfil = { tur: 'usta', ad: 'Ahmet Yılmaz', yetkili: null, il: 16, meslekler: ['Mantolama'] };
  expect(profilHatasi(p)).toBeNull();
  expect(profilHatasi({ ...p, ad: ' a ' })).not.toBeNull();
  expect(profilHatasi({ ...p, meslekler: [] })).not.toBeNull();
  expect(profilHatasi({ ...p, il: 0 })).not.toBeNull();
  expect(profilHatasi({ ...p, tur: 'firma', meslekler: [] })).toBeNull();
});

test('sayı ve tarih Türkçe yazımla okunur', () => {
  expect(['350', '1.900', '1.250,5', '12000', '0,5', '1.5'].map(sayiOku)).toEqual([350, 1900, 1250.5, 12000, 0.5, 1.5]);
  expect(['', 'abc', '-3', '1,2,3'].map(sayiOku)).toEqual([null, null, null, null]);
  expect(tl(297500)).toBe('297.500 TL');
  expect(tarihOku('5.01.2027')).toBe('2027-01-05');
  expect(tarihOku('31.02.2027')).toBeNull();
  expect(tarih('2027-01-05')).toBe('05.01.2027');
  expect(gunSonra(0, Date.UTC(2026, 11, 25, 22, 0))).toBe('2026-12-26');
  expect(kdvHaric(1200, true)).toBe(1000);
});

test('mantolama metrajı satış birimine yukarı yuvarlanır', () => {
  expect(metrajSablonu('Mantolama', 850)!.map((s) => s.miktar)).toEqual([893, 170, 170, 5100, 935]);
  expect(metrajSablonu('Boya', 850)).toBeNull();
});

test('arama Türkçe harf ve büyük/küçük farkına takılmaz', () => {
  expect(aramaMetni('GÜZELYALITIM IŞIK İnşaat')).toBe('guzelyalitim isik insaat');
});

test('81 ilin her biri tek bir coğrafi bölgede', () => {
  const tum = Object.values(BOLGELER).flat().sort((a, b) => a - b);
  expect(tum).toEqual(Array.from({ length: 81 }, (_, i) => i + 1));
});
