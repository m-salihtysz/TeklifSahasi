import { router } from 'expo-router';

import { Aciklama, Baslik, Durum, Ekran, Kart, Rozet, Satir } from '../../../bilesenler/temel';
import { sohbetlerGetir } from '../../../lib/api';
import { useVeri } from '../../../lib/veri';

export default function Mesajlar() {
  const sorgu = useVeri(['sohbetler'], sohbetlerGetir, { aralik: 10_000 });
  return (
    <Ekran sekmede baslik="Mesajlar">
      <Durum sorgu={sorgu} bos="Henüz mesajın yok." />
      {sorgu.data?.map((s) => (
        <Kart key={s.kisi_id} onPress={() => router.push({ pathname: '/sohbet/[id]', params: { id: s.kisi_id } })}>
          <Satir
            sol={
              <>
                <Baslik>{s.ad}</Baslik>
                <Aciklama>{s.son_metin.slice(0, 80)}</Aciklama>
              </>
            }
            sag={Number(s.okunmamis) ? <Rozet yazi={`${s.okunmamis} yeni`} ton="uyari" /> : null}
          />
        </Kart>
      ))}
    </Ekran>
  );
}
