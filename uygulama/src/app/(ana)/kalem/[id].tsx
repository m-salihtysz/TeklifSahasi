import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Harfler } from '../../../bilesenler/simge';
import { Aciklama, Baglanti, Baglantilar, Bas, Baslik, Cip, Cipler, Dugme, Durum, Ekran, HataYazisi, Kart, Rozet, Satir, Yanyana } from '../../../bilesenler/temel';
import { gecmisGetir, type Kalem, kalemGetir, type Teklif, teklifSec, type TeklifTuru, telefonGetir } from '../../../lib/api';
import { gunSonra, kdvHaric, sayi, tarih, tl } from '../../../lib/bicim';
import { ara } from '../../../lib/cihaz';
import { useIslem, useVeri } from '../../../lib/veri';

export default function Karsilastir() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sorgu = useVeri(['kalem', id], () => kalemGetir(id), { aralik: 20_000 });
  const [secilenTur, setTur] = useState<TeklifTuru>('iscilik');
  const k = sorgu.data?.kalem;

  if (!k) {
    return (
      <Ekran geri baslik="Teklifler">
        <Durum sorgu={sorgu} />
      </Ekran>
    );
  }

  const tur: TeklifTuru = k.mod === 'malzeme' ? 'malzeme' : k.mod === 'iscilik' ? 'iscilik' : secilenTur;
  // Eksik satırı olan teklif "en ucuz" sanılmasın diye tam olanlardan sonra gelir.
  const liste = k.teklifler
    .filter((t) => t.tur === tur && t.durum === 'gonderildi')
    .sort((a, b) => Number(a.eksik_satir > 0) - Number(b.eksik_satir > 0) || kdvHaric(a.toplam, a.kdv_dahil) - kdvHaric(b.toplam, b.kdv_dahil));

  return (
    <Ekran
      geri
      baslik={k.meslek}
      altBaslik={`${k.birim === 'götürü' ? 'Götürü' : `${sayi(k.miktar)} ${k.birim}`} · Fiyatlar KDV hariç`}
      alt={<Dugme ikincil yazi="Proje maliyetini gör" onPress={() => router.push({ pathname: '/maliyet/[id]', params: { id: k.proje_id } })} />}>
      {k.mod === 'ikisi' ? (
        <Cipler>
          <Cip yazi="İşçilik" secili={tur === 'iscilik'} onPress={() => setTur('iscilik')} />
          <Cip yazi="Malzeme" secili={tur === 'malzeme'} onPress={() => setTur('malzeme')} />
        </Cipler>
      ) : null}
      {liste.length === 0 ? <Aciklama>Henüz {tur === 'iscilik' ? 'işçilik' : 'malzeme'} teklifi yok. Teklif gelince bildirim alırsın.</Aciklama> : null}
      {liste.map((t) => (
        <TeklifKarti key={t.id} teklif={t} kalem={k} />
      ))}
    </Ekran>
  );
}

/** Teklif güncellendiyse önceki toplamlar. */
function Gecmis({ teklifId }: { teklifId: string }) {
  const sorgu = useVeri(['gecmis', teklifId], () => gecmisGetir(teklifId));
  if (!sorgu.data?.length) return null;
  return <Aciklama>Önceki fiyatları: {sorgu.data.map((g) => `${tl(g.toplam)} (${tarih(g.zaman)})`).join(', ')}</Aciklama>;
}

function TeklifKarti({ teklif: t, kalem: k }: { teklif: Teklif; kalem: Kalem }) {
  const islem = useIslem();
  const telefon = useVeri(['telefon', t.veren_id], () => telefonGetir(t.veren_id));
  const secili = t.id === k.secilen_iscilik || t.id === k.secilen_malzeme;
  const suresiDoldu = t.gecerlilik < gunSonra(0);
  const net = kdvHaric(t.toplam, t.kdv_dahil);
  const [acik, setAcik] = useState(false);

  return (
    <Kart secili={secili}>
      <Satir
        sol={
          <Bas simge={<Harfler ad={t.veren?.ad ?? ''} />}>
            <Baslik>{t.veren?.ad}</Baslik>
            <Aciklama>
              {[t.veren?.ekip_sayisi && `${t.veren.ekip_sayisi} kişi`, t.sure_gun !== null && `${t.sure_gun} gün`, t.marka].filter(Boolean).join(' · ')}
            </Aciklama>
          </Bas>
        }
        sag={
          <View style={{ alignItems: 'flex-end' }}>
            <Baslik>{tl(net)}</Baslik>
            {t.tur === 'iscilik' && k.birim !== 'götürü' ? (
              <Aciklama>
                {tl(kdvHaric(t.birim_fiyat ?? 0, t.kdv_dahil))}/{k.birim}
              </Aciklama>
            ) : null}
          </View>
        }
      />
      <Cipler>
        {t.eskidi ? <Rozet yazi="İş değişti, teklif güncellenmedi" ton="uyari" /> : null}
        {t.eksik_satir > 0 ? <Rozet yazi={`Dikkat: ${t.eksik_satir} kalemde fiyat yok`} ton="uyari" /> : null}
        {t.tur === 'iscilik' && !t.dahil.includes('İskele') ? <Rozet yazi="İskele dahil değil" ton="uyari" /> : null}
        {t.dahil.map((x) => (
          <Rozet key={x} yazi={x} ton={x === 'Muadil ürün' ? 'uyari' : 'onay'} />
        ))}
        {t.kdv_dahil ? <Rozet yazi="KDV dahil verilmiş" /> : null}
        <Rozet yazi={suresiDoldu ? 'Süresi doldu' : `${tarih(t.gecerlilik)} tarihine kadar geçerli`} ton={suresiDoldu ? 'uyari' : 'sade'} />
      </Cipler>

      {acik ? (
        <>
          {t.tur === 'malzeme'
            ? k.malzeme_satirlari.map((s) => {
                const f = t.teklif_satirlari.find((x) => x.satir_id === s.id)?.birim_fiyat;
                return <Satir key={s.id} sol={<Aciklama>{`${s.ad} · ${sayi(s.miktar)} ${s.birim}`}</Aciklama>} sag={<Aciklama>{f ? `${tl(f)}/${s.birim}` : 'fiyat yok'}</Aciklama>} />;
              })
            : null}
          {t.tur === 'malzeme' ? <Aciklama>Nakliye: {tl(t.nakliye)}</Aciklama> : null}
          {t.ek_liste.length ? <Aciklama>Ustanın malzeme listesi: {t.ek_liste.map((s) => `${s.ad} (${sayi(s.miktar)} ${s.birim})`).join(', ')}</Aciklama> : null}
          {t.baslama ? <Aciklama>Başlayabileceği tarih: {t.baslama}</Aciklama> : null}
          {t.garanti ? <Aciklama>Garanti: {t.garanti}</Aciklama> : null}
          {t.aciklama ? <Aciklama>Not: {t.aciklama}</Aciklama> : null}
          <Gecmis teklifId={t.id} />
        </>
      ) : null}
      <Baglantilar>
        <Baglanti yazi={acik ? 'Ayrıntıyı gizle' : 'Ayrıntı'} onPress={() => setAcik(!acik)} />
      </Baglantilar>

      <HataYazisi mesaj={islem.hata} />
      {k.durum === 'acik' ? (
        <Dugme
          yazi={secili ? '✓ Seçildi (kaldır)' : 'Seç'}
          onPress={() => void islem.calistir(() => teklifSec(t.id, !secili))}
          bekliyor={islem.bekliyor}
          pasif={!secili && (suresiDoldu || t.eskidi)}
        />
      ) : null}
      <Yanyana>
        {telefon.data ? <Dugme ikincil yazi="Ara" onPress={() => ara(telefon.data!)} /> : null}
        <Dugme ikincil yazi="Mesaj" onPress={() => router.push({ pathname: '/sohbet/[id]', params: { id: t.veren_id, kalem: k.id } })} />
        <Dugme ikincil yazi="Profil" onPress={() => router.push({ pathname: '/kisi/[id]', params: { id: t.veren_id } })} />
      </Yanyana>
    </Kart>
  );
}
