import { Image } from 'react-native';

import type { ProjeBilgi } from '../lib/api';
import { dosyaAc, geciciAdres } from '../lib/dosya';
import { useIslem, useVeri } from '../lib/veri';
import { Dugme, HataYazisi } from './temel';

/** Bina fotoğrafları ve çizim / liste dosyaları (kapalı depodan). */
export function ProjeDosyalari({ proje }: { proje: ProjeBilgi }) {
  const islem = useIslem();
  const adresler = useVeri(['proje-foto', proje.id], () => Promise.all(proje.fotograflar.map((y) => geciciAdres(y))));
  return (
    <>
      {adresler.data?.map((uri) => (
        <Image key={uri} source={{ uri }} style={{ width: '100%', height: 170, borderRadius: 12 }} resizeMode="cover" accessibilityLabel="Bina fotoğrafı" />
      ))}
      {proje.dosya_yollari.map((yol, i) => (
        <Dugme key={yol} ikincil yazi={`Dosya: ${proje.dosya_adlari[i] ?? i + 1}`} onPress={() => void islem.calistir(() => dosyaAc(yol))} />
      ))}
      <HataYazisi mesaj={islem.hata} />
    </>
  );
}
