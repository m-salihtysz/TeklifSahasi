import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Linking } from 'react-native';

import { supabase } from './supabase';

export type SecilenDosya = { uri: string; ad: string; tur: string };

export async function fotografSec(adet: number): Promise<SecilenDosya[] | null> {
  const s = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: adet > 1, selectionLimit: adet, quality: 0.5 });
  if (s.canceled) return null;
  return s.assets.slice(0, adet).map((a, i) => ({ uri: a.uri, ad: a.fileName ?? `foto-${i + 1}.jpg`, tur: a.mimeType ?? 'image/jpeg' }));
}

/** PDF, Excel, CSV ya da resim (çizim, malzeme listesi). */
export async function belgeSec(): Promise<SecilenDosya[] | null> {
  const s = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/*', 'text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (s.canceled) return null;
  return s.assets.map((a) => ({ uri: a.uri, ad: a.name, tur: a.mimeType ?? 'application/pdf' }));
}

const UZANTI: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'text/csv': 'csv',
  'application/vnd.ms-excel': 'xls',
};

export type Depo = 'isler' | 'proje' | 'mesaj' | 'belge';

export async function yukle(depo: Depo, kullanici: string, dosya: SecilenDosya): Promise<string> {
  const icerik = await (await fetch(dosya.uri)).arrayBuffer();
  const yol = `${kullanici}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${UZANTI[dosya.tur] ?? 'xlsx'}`;
  const { error } = await supabase.storage.from(depo).upload(yol, icerik, { contentType: dosya.tur });
  if (error) throw error;
  return yol;
}

export const depodanSil = async (depo: Depo, yollar: string[]) => {
  if (yollar.length) await supabase.storage.from(depo).remove(yollar);
};

/** Kapalı depodaki dosya için kısa ömürlü adres üretir. */
export async function geciciAdres(yol: string, depo: Depo = 'proje'): Promise<string> {
  const { data, error } = await supabase.storage.from(depo).createSignedUrl(yol, 3600);
  if (error) throw error;
  return data.signedUrl;
}

export const dosyaAc = async (yol: string, depo: Depo = 'proje') => void Linking.openURL(await geciciAdres(yol, depo));
