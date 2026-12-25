import { Image, Text, View } from 'react-native';

import { onayIste } from '../lib/cihaz';
import { fotografAdresi, isleriGetir, isSil, type IsKaydi } from '../lib/is-kayitlari';
import { useIslem, useVeri } from '../lib/veri';
import { font, renk } from '../tema';
import { Aciklama, Baglanti, Baglantilar, Baslik, Cipler, Durum, HataYazisi, Kart, Rozet } from './temel';

/** Bir profilin eklediği işler, projeler ya da ürünler. */
export function IsKartlari({ profilId, benim, usta }: { profilId: string; benim?: boolean; usta?: boolean }) {
  const sorgu = useVeri(['isler', profilId], () => isleriGetir(profilId));
  const islem = useIslem();

  async function sil(is: IsKaydi) {
    if (await onayIste('Silinsin mi?', is.ad, 'Sil')) await islem.calistir(() => isSil(is));
  }

  const foto = (yol: string | null, etiket: string | null, ad: string) =>
    yol ? (
      <View key={yol} style={{ gap: 2 }}>
        {etiket ? <Text style={{ fontFamily: font.orta, fontSize: 13, color: renk.soluk }}>{etiket}</Text> : null}
        <Image source={{ uri: fotografAdresi(yol) }} style={{ width: '100%', height: 190, borderRadius: 10 }} resizeMode="cover" accessibilityLabel={etiket ?? ad} />
      </View>
    ) : null;

  return (
    <>
      <Durum sorgu={sorgu} bos={benim ? 'Henüz bir şey eklemedin.' : 'Henüz bir şey eklenmemiş.'} />
      <HataYazisi mesaj={islem.hata} />
      {sorgu.data?.map((is) => (
        <Kart key={is.id}>
          {foto(is.once_foto, 'Önce', is.ad)}
          {foto(is.sonra_foto, 'Sonra', is.ad)}
          {is.fotograflar.map((y) => foto(y, null, is.ad))}
          <Baslik>{is.ad}</Baslik>
          <Aciklama>{[is.yer, is.metraj, is.tarih].filter(Boolean).join(' · ')}</Aciklama>
          <Cipler>
            {is.durum ? <Rozet yazi={is.durum === 'tamam' ? 'Tamamlandı' : 'Devam ediyor'} ton={is.durum === 'tamam' ? 'onay' : 'uyari'} /> : null}
            {usta ? <Rozet yazi={is.uygulamadan ? 'Uygulamadan eşleşti' : 'Kendi ekledi'} ton={is.uygulamadan ? 'onay' : 'sade'} /> : null}
          </Cipler>
          {is.aciklama ? <Aciklama>{is.aciklama}</Aciklama> : null}
          {benim ? (
            <Baglantilar>
              <Baglanti tehlike yazi="Sil" onPress={() => void sil(is)} />
            </Baglantilar>
          ) : null}
        </Kart>
      ))}
    </>
  );
}
