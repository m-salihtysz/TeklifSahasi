import { type Href, router } from 'expo-router';

import { Aciklama, Baslik, Durum, Ekran, Kart, Rozet, Satir } from '../../bilesenler/temel';
import { type Bildirim, bildirimlerGetir, bildirimOkundu } from '../../lib/api';
import { useVeri } from '../../lib/veri';

export default function Bildirimler() {
  const sorgu = useVeri(['bildirimler'], bildirimlerGetir);
  function ac(b: Bildirim) {
    if (!b.okundu) void bildirimOkundu(b.id).then(() => sorgu.refetch());
    router.push(b.yol as Href);
  }
  return (
    <Ekran geri baslik="Bildirimler">
      <Durum sorgu={sorgu} bos="Henüz bildirim yok." />
      {sorgu.data?.map((b) => (
        <Kart key={b.id} onPress={() => ac(b)}>
          <Satir sol={<Baslik>{b.baslik}</Baslik>} sag={b.okundu ? null : <Rozet yazi="Yeni" ton="uyari" />} />
          <Aciklama>{b.metin}</Aciklama>
        </Kart>
      ))}
    </Ekran>
  );
}
