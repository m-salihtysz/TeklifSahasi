import { router, useLocalSearchParams } from 'expo-router';

import { ProjeDosyalari } from '../../../bilesenler/proje-dosyalari';
import { Aciklama, Baslik, Dugme, Durum, Ekran, Kart, Satir, Yazi } from '../../../bilesenler/temel';
import { kalemGetir, MOD_ADI } from '../../../lib/api';
import { gunSonra, sayi, tarih, tl } from '../../../lib/bicim';
import { useVeri } from '../../../lib/veri';
import { useOturum } from '../../../oturum';
import { ilAdi } from '../../../veri/iller';

export default function IsDetay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profil } = useOturum();
  const sorgu = useVeri(['kalem', id], () => kalemGetir(id));
  const { proje: p, kalem: k } = sorgu.data ?? {};

  if (!p || !k) {
    return (
      <Ekran geri baslik="İş">
        <Durum sorgu={sorgu} />
      </Ekran>
    );
  }

  const usta = profil!.tur === 'usta';
  const benim = k.teklifler.find((t) => t.veren_id === profil!.id);
  const acik = k.durum === 'acik' && p.durum === 'acik' && p.son_teklif >= gunSonra(0);
  const uygunTur = usta ? k.mod !== 'malzeme' : k.mod !== 'iscilik';
  const secildi = benim && (benim.id === k.secilen_iscilik || benim.id === k.secilen_malzeme);
  const baskasi = benim && !secildi && (usta ? k.secilen_iscilik : k.secilen_malzeme);

  const bilgi = (ad: string, deger: string | null) => (deger ? <Satir sol={<Aciklama>{ad}</Aciklama>} sag={<Yazi>{deger}</Yazi>} /> : null);

  return (
    <Ekran
      geri
      baslik={k.meslek}
      altBaslik={`${p.firma.ad} · ${p.ilce}, ${ilAdi(p.il)}`}
      alt={
        <>
          {acik && uygunTur ? (
            <Dugme
              yazi={benim?.durum === 'gonderildi' ? 'Teklifimi güncelle' : usta ? 'Teklif ver' : 'Fiyat gir'}
              onPress={() => router.push({ pathname: '/teklif/[id]', params: { id } })}
            />
          ) : null}
          <Dugme ikincil yazi="Firmaya mesajla sor" onPress={() => router.push({ pathname: '/sohbet/[id]', params: { id: p.firma_id, kalem: id } })} />
        </>
      }>
      {benim ? (
        <Kart secili={Boolean(secildi)}>
          <Baslik>
            Teklifin: {tl(benim.toplam)}
            {benim.durum === 'geri_cekildi' ? ' (geri çektin)' : ''}
          </Baslik>
          <Aciklama>
            {benim.eskidi ? 'İş değişti. Teklifini güncelle.' : secildi ? 'Seçildin. Firmayı arayabilirsin.' : baskasi ? 'Başkası seçildi.' : benim.gecerlilik < gunSonra(0) ? 'Süresi doldu.' : 'Firmanın cevabı bekleniyor.'}
          </Aciklama>
        </Kart>
      ) : null}
      {!acik ? <Aciklama>Bu iş teklife kapalı.</Aciklama> : null}
      <Dugme ikincil yazi={`Firmayı tanı: ${p.firma.ad}`} onPress={() => router.push({ pathname: '/kisi/[id]', params: { id: p.firma_id } })} />
      <ProjeDosyalari proje={p} />
      <Kart>
        {bilgi('Proje', p.ad)}
        {bilgi('Miktar', k.birim === 'götürü' ? 'Götürü' : `${sayi(k.miktar)} ${k.birim}`)}
        {bilgi('İstenen', MOD_ADI[k.mod])}
        {bilgi('Kalınlık', k.kalinlik ? `${k.kalinlik} (projeye göre)` : null)}
        {bilgi('Bina', [p.bina_tipi, p.daire && `${p.daire} daire`, p.kat && `${p.kat} kat`].filter(Boolean).join(', '))}
        {bilgi('Mahalle', p.mahalle)}
        {bilgi('Başlangıç', p.baslangic)}
        {bilgi('Son teklif', tarih(p.son_teklif))}
      </Kart>
      {k.aciklama ? (
        <Kart>
          <Yazi>{k.aciklama}</Yazi>
        </Kart>
      ) : null}
      {p.odeme.length || p.santiye.length || p.istenen.length ? (
        <Kart>
          {bilgi('Ödeme (bilgi)', p.odeme.join(', ') || null)}
          {bilgi('Firma veriyor', p.santiye.join(', ') || null)}
          {bilgi('İstenen', p.istenen.join(', ') || null)}
        </Kart>
      ) : null}
      {k.malzeme_satirlari.length ? (
        <Kart>
          <Baslik>Malzeme listesi</Baslik>
          {k.malzeme_satirlari.map((s) => (
            <Satir key={s.id} sol={<Yazi>{s.ad}</Yazi>} sag={<Yazi>{`${sayi(s.miktar)} ${s.birim}`}</Yazi>} />
          ))}
        </Kart>
      ) : null}
    </Ekran>
  );
}
