import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { KalemFormu } from '../../../bilesenler/kalem-formu';
import { Aciklama, Dugme, Durum, Ekran, HataYazisi } from '../../../bilesenler/temel';
import { type Kalem, kalemGetir, kalemGuncelle } from '../../../lib/api';
import { kalemdenGirdi, kalemHatasi, kalemVerisi } from '../../../lib/kalem-girdi';
import { useIslem, useVeri } from '../../../lib/veri';

export default function Duzenle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sorgu = useVeri(['kalem', id], () => kalemGetir(id));
  if (!sorgu.data?.kalem) {
    return (
      <Ekran geri baslik="Kalemi düzenle">
        <Durum sorgu={sorgu} />
      </Ekran>
    );
  }
  return <Form kalem={sorgu.data.kalem} dosyaVar={sorgu.data.proje.dosya_yollari.length > 0} />;
}

function Form({ kalem, dosyaVar }: { kalem: Kalem; dosyaVar: boolean }) {
  const islem = useIslem();
  const [girdi, setGirdi] = useState(() => kalemdenGirdi(kalem));
  const teklifVar = kalem.teklifler.some((t) => t.durum === 'gonderildi');

  async function kaydet() {
    const sorun = kalemHatasi(girdi, dosyaVar);
    if (sorun) return islem.setHata(sorun);
    if (await islem.calistir(() => kalemGuncelle(kalem.id, kalemVerisi(girdi)))) router.back();
  }

  return (
    <Ekran
      geri
      baslik="Kalemi düzenle"
      alt={
        <>
          <HataYazisi mesaj={islem.hata} />
          <Dugme yazi="Kaydet" onPress={kaydet} bekliyor={islem.bekliyor} />
        </>
      }>
      {teklifVar ? <Aciklama>Kaydedersen teklif verenlere haber gider; teklifleri güncellenene kadar seçilemez.</Aciklama> : null}
      <KalemFormu
        kalem={girdi}
        onDegis={(yeni) => {
          islem.setHata(null);
          setGirdi(yeni);
        }}
      />
    </Ekran>
  );
}
