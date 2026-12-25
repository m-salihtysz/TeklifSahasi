import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { fotografAdresi } from '../lib/is-kayitlari';
import { font, renk } from '../tema';
import { malzemeTuru } from '../veri/meslekler';

type Ad = ComponentProps<typeof Feather>['name'];
const TUR: Record<string, [Ad, string, string]> = {
  Elektrik: ['zap', '#FFF0CC', '#7A4B00'],
  Tesisat: ['droplet', '#E9EBEE', renk.ana],
  Yalıtım: ['layers', '#E9EBEE', renk.ana],
  Boya: ['edit-3', '#E3F1E9', '#1D6B45'],
  Seramik: ['grid', '#E9EBEE', renk.ana],
  Doğrama: ['columns', '#E9EBEE', renk.ana],
  'Kaba malzeme': ['tool', '#E9EBEE', renk.ana],
};

export function MeslekSimge({ meslek }: { meslek: string }) {
  const [ad, zemin, cizgi] = TUR[malzemeTuru(meslek)] ?? TUR['Kaba malzeme'];
  return (
    <View style={[s.kare, { backgroundColor: zemin }]} aria-hidden>
      <Feather name={ad} size={20} color={cizgi} />
    </View>
  );
}

/** Profil fotoğrafı ya da logo; yoksa baş harfler. */
export function Harfler({ ad, foto }: { ad: string; foto?: string | null }) {
  const harf = ad
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0].toLocaleUpperCase('tr'))
    .join('');
  if (foto) return <Image source={{ uri: fotografAdresi(foto) }} style={s.daire} aria-hidden />;
  return (
    <View style={s.daire} aria-hidden>
      <Text style={s.harf}>{harf}</Text>
    </View>
  );
}

export function AdimCubugu({ adim, toplam }: { adim: number; toplam: number }) {
  return (
    <View style={s.cubuk} aria-hidden>
      {Array.from({ length: toplam }, (_, i) => (
        <View key={i} style={[s.parca, i < adim && { backgroundColor: renk.ana }]} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  kare: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  daire: { width: 44, height: 44, borderRadius: 22, backgroundColor: renk.ana, alignItems: 'center', justifyContent: 'center' },
  harf: { fontFamily: font.kalin, fontSize: 15, color: renk.kart },
  cubuk: { flexDirection: 'row', gap: 6 },
  parca: { flex: 1, height: 5, borderRadius: 3, backgroundColor: renk.cizgi },
});
