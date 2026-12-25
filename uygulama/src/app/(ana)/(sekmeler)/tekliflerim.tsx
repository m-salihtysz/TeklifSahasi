import { Redirect, router } from 'expo-router';

import { Aciklama, Baslik, Dugme, Durum, Ekran, HataYazisi, Kart, Rozet, Satir, Yanyana } from '../../../bilesenler/temel';
import { teklifGeriCek, tekliflerimGetir, type Teklifim, telefonGetir } from '../../../lib/api';
import { gunSonra, tl } from '../../../lib/bicim';
import { ara, onayIste } from '../../../lib/cihaz';
import { useIslem, useVeri } from '../../../lib/veri';
import { useOturum } from '../../../oturum';

export default function Tekliflerim() {
  const { profil } = useOturum();
  const sorgu = useVeri(['tekliflerim'], () => tekliflerimGetir(profil!.id));
  if (profil!.tur === 'firma') return <Redirect href="/" />;

  return (
    <Ekran sekmede baslik="Tekliflerim" altBaslik={profil!.ad}>
      <Durum sorgu={sorgu} bos="Henüz teklif vermedin." />
      {sorgu.data?.map((t) => (
        <TeklifKarti key={t.id} teklif={t} />
      ))}
    </Ekran>
  );
}

function TeklifKarti({ teklif: t }: { teklif: Teklifim }) {
  const islem = useIslem();
  const k = t.kalem;
  const secili = k.secilen_iscilik === t.id || k.secilen_malzeme === t.id;
  const firmaId = k.proje.firma_id;
  // Numara yalnızca sunucudaki görünme kuralı sağlanırsa gelir.
  const telefon = useVeri(['telefon', firmaId], () => telefonGetir(firmaId));
  const acik = k.durum === 'acik' && k.proje.durum === 'acik' && k.proje.son_teklif >= gunSonra(0);
  const baskasi = !secili && (t.tur === 'iscilik' ? k.secilen_iscilik : k.secilen_malzeme);

  const [yazi, ton] =
    t.durum === 'geri_cekildi'
      ? (['Geri çektin', 'sade'] as const)
      : t.eskidi
        ? (['İş değişti, güncelle', 'uyari'] as const)
        : secili
        ? (['Seçildin', 'onay'] as const)
        : baskasi
          ? (['Başkası seçildi', 'sade'] as const)
          : t.gecerlilik < gunSonra(0)
            ? (['Süresi doldu', 'uyari'] as const)
            : !acik
              ? (['İş kapandı', 'sade'] as const)
              : (['Bekliyor', 'sade'] as const);

  async function geriCek() {
    if (await onayIste('Teklif geri çekilsin mi?', 'Firma bu teklifi artık görmez.', 'Geri çek')) await islem.calistir(() => teklifGeriCek(t.id));
  }

  return (
    <Kart secili={secili}>
      <Satir
        sol={
          <>
            <Baslik>{t.tur === 'malzeme' ? `${k.meslek} malzemesi` : k.meslek}</Baslik>
            <Aciklama>
              {k.proje.firma.ad} · {k.proje.ilce}
            </Aciklama>
          </>
        }
        sag={<Baslik>{tl(t.toplam)}</Baslik>}
      />
      <Rozet yazi={yazi} ton={ton} />
      <HataYazisi mesaj={islem.hata} />
      {telefon.data ? <Dugme yazi="Firmayı ara" onPress={() => ara(telefon.data!)} /> : null}
      <Yanyana>
        <Dugme ikincil yazi="İşi gör" onPress={() => router.push({ pathname: '/is/[id]', params: { id: k.id } })} />
        {acik && t.durum === 'gonderildi' ? <Dugme ikincil yazi="Geri çek" onPress={() => void geriCek()} bekliyor={islem.bekliyor} /> : null}
      </Yanyana>
    </Kart>
  );
}
