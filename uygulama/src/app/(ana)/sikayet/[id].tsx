import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Aciklama, Alan, Cip, Cipler, Dugme, Ekran, HataYazisi, Onay } from '../../../bilesenler/temel';
import { sikayetEt } from '../../../lib/api';
import { useIslem } from '../../../lib/veri';

export default function Sikayet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const islem = useIslem();
  const [sebep, setSebep] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [engelle, setEngelle] = useState(false);

  async function gonder() {
    if (!sebep) return islem.setHata('Bir sebep seç.');
    if (await islem.calistir(() => sikayetEt(id, sebep, aciklama, engelle))) router.dismissTo('/');
  }

  return (
    <Ekran
      geri
      baslik="Şikayet et"
      alt={
        <>
          <HataYazisi mesaj={islem.hata} />
          <Dugme yazi="Gönder" onPress={gonder} bekliyor={islem.bekliyor} />
        </>
      }>
      <Aciklama>Seni rahatsız eden ne?</Aciklama>
      <Cipler>
        {['Sahte ilan veya profil', 'Hakaret', 'Dolandırıcılık şüphesi', 'Uygunsuz fotoğraf', 'Spam', 'Diğer'].map((x) => (
          <Cip
            key={x}
            yazi={x}
            secili={sebep === x}
            onPress={() => {
              islem.setHata(null);
              setSebep(x);
            }}
          />
        ))}
      </Cipler>
      <Alan etiket="Açıklama (isteğe bağlı)" value={aciklama} onChangeText={setAciklama} maxLength={500} />
      <Onay yazi="Bu kişiyi engelle de" secili={engelle} onDegis={setEngelle} />
    </Ekran>
  );
}
