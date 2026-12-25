import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Aciklama, Alan, Baslik, Buyuk, Dugme, Durum, Ekran, HataYazisi, Kart, Rozet, Satir, Yazi } from '../../../bilesenler/temel';
import { butceGetir, butceYaz, type Kalem, projeGetir, type TeklifTuru } from '../../../lib/api';
import { kdvHaric, sayi, sayiOku, tl } from '../../../lib/bicim';
import { useIslem, useVeri } from '../../../lib/veri';

function secilen(k: Kalem, tur: TeklifTuru) {
  const id = tur === 'iscilik' ? k.secilen_iscilik : k.secilen_malzeme;
  const t = k.teklifler.find((x) => x.id === id);
  return t ? kdvHaric(t.toplam, t.kdv_dahil) : null;
}

/** Firmanın kendi bütçesi; teklif verenler görmez. */
function Butce({ projeId, toplam }: { projeId: string; toplam: number }) {
  const sorgu = useVeri(['butce', projeId], () => butceGetir(projeId));
  const islem = useIslem();
  const [yazi, setYazi] = useState<string | null>(null);
  const butce = sorgu.data ?? null;
  const deger = yazi ?? (butce ? sayi(butce) : '');
  const fark = butce ? butce - toplam : null;

  async function kaydet() {
    const tutar = deger.trim() ? sayiOku(deger) : null;
    if (deger.trim() && !tutar) return islem.setHata('Bütçeyi rakamla yaz.');
    if (await islem.calistir(() => butceYaz(projeId, tutar))) setYazi(null);
  }

  return (
    <Kart>
      <Alan etiket="Bütçem (TL, yalnızca sen görürsün)" value={deger} onChangeText={setYazi} keyboardType="decimal-pad" />
      {fark !== null ? <Rozet yazi={fark >= 0 ? `Bütçeden ${tl(fark)} kaldı` : `Bütçeyi ${tl(-fark)} aşıyor`} ton={fark >= 0 ? 'onay' : 'uyari'} /> : null}
      <HataYazisi mesaj={islem.hata} />
      {yazi !== null ? <Dugme ikincil yazi="Bütçeyi kaydet" onPress={() => void kaydet()} bekliyor={islem.bekliyor} /> : null}
    </Kart>
  );
}

export default function Maliyet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sorgu = useVeri(['proje', id], () => projeGetir(id));
  const p = sorgu.data;
  const toplam = (tur: TeklifTuru) => p?.kalemler.reduce((n, k) => n + (secilen(k, tur) ?? 0), 0) ?? 0;
  const eksik = p?.kalemler.some(
    (k) => (k.mod !== 'malzeme' && secilen(k, 'iscilik') === null) || (k.mod !== 'iscilik' && secilen(k, 'malzeme') === null),
  );

  return (
    <Ekran geri baslik="Proje maliyeti" altBaslik={p?.ad}>
      <Durum sorgu={sorgu} />
      {p ? (
        <Kart>
          <Aciklama>Seçilen teklifler · KDV hariç</Aciklama>
          <Buyuk>{tl(toplam('iscilik') + toplam('malzeme'))}</Buyuk>
          <Satir sol={<Yazi>İşçilik {tl(toplam('iscilik'))}</Yazi>} sag={<Yazi>Malzeme {tl(toplam('malzeme'))}</Yazi>} />
          {eksik ? <Rozet yazi="Seçilmemiş kalemler toplama dahil değil" ton="uyari" /> : null}
        </Kart>
      ) : null}
      {p ? <Butce projeId={p.id} toplam={toplam('iscilik') + toplam('malzeme')} /> : null}
      {p?.kalemler.map((k) => {
        const i = secilen(k, 'iscilik');
        const m = secilen(k, 'malzeme');
        return (
          <Kart key={k.id}>
            <Satir sol={<Baslik>{k.meslek}</Baslik>} sag={<Baslik>{i === null && m === null ? '—' : tl((i ?? 0) + (m ?? 0))}</Baslik>} />
            {k.mod !== 'malzeme' ? <Satir sol={<Aciklama>İşçilik</Aciklama>} sag={<Aciklama>{i === null ? 'seçilmedi' : tl(i)}</Aciklama>} /> : null}
            {k.mod !== 'iscilik' ? <Satir sol={<Aciklama>Malzeme</Aciklama>} sag={<Aciklama>{m === null ? 'seçilmedi' : tl(m)}</Aciklama>} /> : null}
          </Kart>
        );
      })}
    </Ekran>
  );
}
