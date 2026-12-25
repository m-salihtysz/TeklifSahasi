import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Dugme, Ekran } from '../../bilesenler/temel';
import { type ProfilTuru, TUR_ADI } from '../../lib/profil';
import { useOturum } from '../../oturum';
import { font, renk } from '../../tema';

const ROLLER: { tur: ProfilTuru; simge: ComponentProps<typeof Feather>['name']; aciklama: string }[] = [
  { tur: 'firma', simge: 'briefcase', aciklama: 'İş aç, teklifleri topla' },
  { tur: 'usta', simge: 'user', aciklama: 'İşleri gör, fiyat ver' },
  { tur: 'malzemeci', simge: 'package', aciklama: 'Malzeme taleplerine fiyat ver' },
];

export default function Rol() {
  const { cikis } = useOturum();
  return (
    <Ekran baslik="Sen kimsin?" altBaslik="Sana özel ekranı hazırlayalım." alt={<Dugme ikincil yazi="Başka numarayla gir" onPress={() => void cikis()} />}>
      {ROLLER.map((r) => (
        <Pressable
          key={r.tur}
          style={s.kart}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/kayit/[tur]', params: { tur: r.tur } })}>
          <View style={s.simge}>
            <Feather name={r.simge} size={26} color={renk.kart} />
          </View>
          <View style={s.metin}>
            <Text style={s.ad}>{TUR_ADI[r.tur]}</Text>
            <Text style={s.aciklama}>{r.aciklama}</Text>
          </View>
          <Feather name="chevron-right" size={20} color={renk.soluk} />
        </Pressable>
      ))}
    </Ekran>
  );
}

const s = StyleSheet.create({
  kart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: renk.cizgi,
    backgroundColor: renk.kart,
  },
  simge: { width: 56, height: 56, borderRadius: 16, backgroundColor: renk.ana, alignItems: 'center', justifyContent: 'center' },
  metin: { flex: 1 },
  ad: { fontFamily: font.baslik, fontSize: 21, color: renk.yazi },
  aciklama: { fontFamily: font.normal, fontSize: 15, color: renk.soluk },
});
