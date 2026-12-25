import { depodanSil, type SecilenDosya, yukle } from './dosya';
import { supabase } from './supabase';

export type IsKaydi = {
  id: string;
  profil_id: string;
  ad: string;
  aciklama: string | null;
  yer: string | null;
  metraj: string | null;
  tarih: string | null;
  durum: 'devam' | 'tamam' | null;
  once_foto: string | null;
  sonra_foto: string | null;
  fotograflar: string[];
  uygulamadan: boolean;
};

export type YeniIsKaydi = Pick<IsKaydi, 'ad' | 'aciklama' | 'yer' | 'metraj' | 'tarih' | 'durum'> & { teklif_id: string | null };

const SUTUNLAR = 'id, profil_id, ad, aciklama, yer, metraj, tarih, durum, once_foto, sonra_foto, fotograflar, uygulamadan';

export const fotografAdresi = (yol: string) => supabase.storage.from('isler').getPublicUrl(yol).data.publicUrl;

export async function isleriGetir(profil: string): Promise<IsKaydi[]> {
  const { data, error } = await supabase.from('isler').select(SUTUNLAR).eq('profil_id', profil).order('olusturma', { ascending: false });
  if (error) throw error;
  return data as IsKaydi[];
}

export async function isEkle(
  kullanici: string,
  is: YeniIsKaydi,
  secilen: { once: SecilenDosya | null; sonra: SecilenDosya | null; diger: SecilenDosya[] },
) {
  const yuklenen: string[] = [];
  const gonder = async (d: SecilenDosya | null) => {
    if (!d) return null;
    const yol = await yukle('isler', kullanici, d);
    yuklenen.push(yol);
    return yol;
  };
  try {
    const once_foto = await gonder(secilen.once);
    const sonra_foto = await gonder(secilen.sonra);
    const fotograflar: string[] = [];
    for (const d of secilen.diger) fotograflar.push((await gonder(d))!);
    const { error } = await supabase.from('isler').insert({ ...is, once_foto, sonra_foto, fotograflar });
    if (error) throw error;
  } catch (e) {
    // Kayıt oluşmadıysa yüklenen dosyalar ortada kalmasın.
    await depodanSil('isler', yuklenen);
    throw e;
  }
}

export async function isSil(is: IsKaydi) {
  const { error } = await supabase.from('isler').delete().eq('id', is.id);
  if (error) throw error;
  await depodanSil('isler', [is.once_foto, is.sonra_foto, ...is.fotograflar].filter((x): x is string => Boolean(x)));
}

/** Hesap silinmeden önce kullanıcının yüklediği dosyalar temizlenir. */
export async function fotograflarimiSil(kullanici: string) {
  for (const depo of ['isler', 'proje', 'mesaj', 'belge'] as const) {
    const { data, error } = await supabase.storage.from(depo).list(kullanici, { limit: 1000 });
    if (error) throw error;
    await depodanSil(depo, data.map((f) => `${kullanici}/${f.name}`));
  }
}
