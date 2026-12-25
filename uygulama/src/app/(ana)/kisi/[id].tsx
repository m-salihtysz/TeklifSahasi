import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Belgeler } from '../../../bilesenler/belgeler';
import { IsKartlari } from '../../../bilesenler/is-kartlari';
import { ProfilOzeti } from '../../../bilesenler/profil-ozeti';
import { Aciklama, Baslik, Cip, Cipler, Dugme, Durum, Ekran, Etiket, HataYazisi, Kart, SimgeDugme, Yanyana } from '../../../bilesenler/temel';
import { favoriEkle, favorilerGetir, favoriSil, firmaAcikIsleri, mesajGonder, profilGetir, projelerimGetir, telefonGetir } from '../../../lib/api';
import { gunSonra, sayi, tarih } from '../../../lib/bicim';
import { ara } from '../../../lib/cihaz';
import { TUR_ADI } from '../../../lib/profil';
import { useIslem, useVeri } from '../../../lib/veri';
import { useOturum } from '../../../oturum';

export default function Kisi() {
  const { id, davet } = useLocalSearchParams<{ id: string; davet?: string }>();
  const { profil } = useOturum();
  const sorgu = useVeri(['kisi', id], () => profilGetir(id));
  const telefon = useVeri(['telefon', id], () => telefonGetir(id));
  const [sekme, setSekme] = useState<'isler' | 'acik'>('isler');
  const p = sorgu.data;
  const benim = id === profil!.id;
  const firmayim = profil!.tur === 'firma';

  return (
    <Ekran
      geri
      baslik={p?.ad ?? 'Profil'}
      altBaslik={p ? TUR_ADI[p.tur] : undefined}
      sag={p && !benim ? <SimgeDugme simge="flag" etiket="Şikayet et veya engelle" onPress={() => router.push({ pathname: '/sikayet/[id]', params: { id } })} /> : null}
      alt={
        p && !benim ? (
          <Yanyana>
            {telefon.data ? <Dugme yazi="Ara" onPress={() => ara(telefon.data!)} /> : null}
            <Dugme ikincil yazi="Mesaj" onPress={() => router.push({ pathname: '/sohbet/[id]', params: { id } })} />
          </Yanyana>
        ) : null
      }>
      <Durum sorgu={sorgu} />
      {p ? <ProfilOzeti p={p} /> : null}
      {p && !benim ? <Favori kisiId={id} /> : null}
      {p && !benim ? <Belgeler profilId={id} /> : null}
      {p && firmayim && p.tur !== 'firma' ? <Davet kisiId={id} tur={p.tur} acikBasla={Boolean(davet)} /> : null}
      {p?.tur === 'firma' ? (
        <>
          <Cipler>
            <Cip yazi="Projeler" secili={sekme === 'isler'} onPress={() => setSekme('isler')} />
            <Cip yazi="Açık işler" secili={sekme === 'acik'} onPress={() => setSekme('acik')} />
          </Cipler>
          {sekme === 'acik' ? <AcikIsler firmaId={id} benim={benim} /> : <IsKartlari profilId={id} benim={false} />}
        </>
      ) : p ? (
        <>
          <Etiket>{p.tur === 'usta' ? 'Yaptığı işler' : 'Ürün ve işler'}</Etiket>
          <IsKartlari profilId={id} usta={p.tur === 'usta'} />
        </>
      ) : null}
    </Ekran>
  );
}

function AcikIsler({ firmaId, benim }: { firmaId: string; benim: boolean }) {
  const { profil } = useOturum();
  const sorgu = useVeri(['firma-acik', firmaId], () => firmaAcikIsleri(firmaId));
  return (
    <>
      <Durum sorgu={sorgu} bos="Şu an açık işi yok." />
      {sorgu.data?.map((k) => (
        <Kart key={k.id}>
          <Baslik>{`${k.meslek}${k.birim === 'götürü' ? '' : ` · ${sayi(k.miktar)} ${k.birim}`}`}</Baslik>
          <Aciklama>{`${k.proje.ilce} · son ${tarih(k.proje.son_teklif)}`}</Aciklama>
          {!benim && profil!.tur !== 'firma' ? <Dugme yazi="İşi incele" onPress={() => router.push({ pathname: '/is/[id]', params: { id: k.id } })} /> : null}
        </Kart>
      ))}
    </>
  );
}

function Favori({ kisiId }: { kisiId: string }) {
  const favoriler = useVeri(['favoriler'], favorilerGetir);
  const islem = useIslem();
  const favori = favoriler.data?.includes(kisiId) ?? false;
  return (
    <>
      <Dugme
        ikincil
        yazi={favori ? '★ Favorilerimde (çıkar)' : '☆ Favorilere ekle'}
        onPress={() => void islem.calistir(() => (favori ? favoriSil(kisiId) : favoriEkle(kisiId)))}
        bekliyor={islem.bekliyor}
      />
      <HataYazisi mesaj={islem.hata} />
    </>
  );
}

/** Firmanın açık işlerinden birine ustayı davet eder ya da malzemeciden fiyat ister. */
function Davet({ kisiId, tur, acikBasla }: { kisiId: string; tur: 'usta' | 'malzemeci'; acikBasla: boolean }) {
  const { profil } = useOturum();
  const [acik, setAcik] = useState(acikBasla);
  const [gonderildi, setGonderildi] = useState(false);
  const projeler = useVeri(['projelerim'], () => projelerimGetir(profil!.id));
  const islem = useIslem();
  const usta = tur === 'usta';
  const acikIsler = projeler.data?.filter((x) => x.durum === 'acik' && x.son_teklif >= gunSonra(0)) ?? [];
  const yazi = usta ? 'İşime davet et' : 'Fiyat iste';

  async function gonder(x: (typeof acikIsler)[number]) {
    const metin = usta
      ? `Merhaba, "${x.ad}" (${x.ilce}) işimize davet etmek istiyoruz. İşler listenizden bakıp teklif verebilirsiniz.`
      : `Merhaba, "${x.ad}" (${x.ilce}) işimizin malzemesi için fiyat rica ediyoruz. Talepler listenizden bakabilirsiniz.`;
    if (await islem.calistir(() => mesajGonder(kisiId, metin, x.kalemler.find((k) => k.durum === 'acik')?.id))) {
      setGonderildi(true);
      setAcik(false);
    }
  }

  return (
    <>
      <Dugme yazi={gonderildi ? 'Gönderildi' : yazi} onPress={() => setAcik(!acik)} pasif={gonderildi} />
      <HataYazisi mesaj={islem.hata} />
      {acik && !gonderildi ? (
        <Kart>
          <Aciklama>{acikIsler.length ? 'Hangi iş?' : 'Açık işin yok. Önce bir iş aç.'}</Aciklama>
          {acikIsler.map((x) => (
            <Dugme key={x.id} ikincil yazi={x.ad} onPress={() => void gonder(x)} />
          ))}
        </Kart>
      ) : null}
    </>
  );
}
