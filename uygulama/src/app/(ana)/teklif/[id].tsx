import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Aciklama, Alan, Buyuk, Cip, Cipler, Dugme, Durum, Ekran, Etiket, HataYazisi, Kart, Onay, Yanyana } from '../../../bilesenler/temel';
import { type Kalem, kalemGetir, teklifVer } from '../../../lib/api';
import { gunSonra, sayi, sayiOku, tarih, tarihOku, tl } from '../../../lib/bicim';
import { bosSatir } from '../../../lib/kalem-girdi';
import { useIslem, useVeri } from '../../../lib/veri';
import { useOturum } from '../../../oturum';

export default function TeklifVer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sorgu = useVeri(['kalem', id], () => kalemGetir(id));
  if (!sorgu.data?.kalem) {
    return (
      <Ekran geri baslik="Teklif">
        <Durum sorgu={sorgu} />
      </Ekran>
    );
  }
  return <Form kalem={sorgu.data.kalem} ilce={sorgu.data.proje.ilce} />;
}

function Form({ kalem, ilce }: { kalem: Kalem; ilce: string }) {
  const { profil } = useOturum();
  const islem = useIslem();
  const usta = profil!.tur === 'usta';
  const eski = kalem.teklifler.find((t) => t.veren_id === profil!.id);
  const guncelleme = eski?.durum === 'gonderildi';
  const yazili = (n: number | null | undefined) => (n ? sayi(n) : '');

  const [f, setF] = useState({
    birim_fiyat: yazili(eski?.birim_fiyat),
    sure_gun: eski?.sure_gun?.toString() ?? '',
    nakliye: yazili(eski?.nakliye),
    marka: eski?.marka ?? '',
    baslama: eski?.baslama ?? '',
    gecerlilik: tarih(eski && eski.gecerlilik >= gunSonra(0) ? eski.gecerlilik : gunSonra(10)),
    garanti: eski?.garanti ?? '',
    aciklama: eski?.aciklama ?? '',
    kdv_dahil: eski?.kdv_dahil ?? false,
    dahil: eski?.dahil ?? [],
  });
  const [ek, setEk] = useState(() => (eski?.ek_liste ?? []).map((s) => ({ ad: s.ad, miktar: sayi(s.miktar), birim: s.birim })));
  const [toplamYazi, setToplamYazi] = useState(() => yazili(eski && kalem.malzeme_satirlari.length === 0 ? eski.toplam - eski.nakliye : null));
  // Firma listeyi dosya olarak verdiyse malzemeci tek toplam yazar.
  const tekToplam = !usta && kalem.malzeme_satirlari.length === 0;
  const [fiyatlar, setFiyatlar] = useState<Record<string, string>>(() =>
    Object.fromEntries((eski?.teklif_satirlari ?? []).map((s) => [s.satir_id, sayi(s.birim_fiyat)])),
  );
  const yaz = (degisen: Partial<typeof f>) => {
    islem.setHata(null);
    setF((x) => ({ ...x, ...degisen }));
  };

  const birim = sayiOku(f.birim_fiyat) ?? 0;
  const toplam = usta
    ? birim * (kalem.birim === 'götürü' ? 1 : kalem.miktar)
    : (tekToplam ? (sayiOku(toplamYazi) ?? 0) : kalem.malzeme_satirlari.reduce((n, s) => n + (sayiOku(fiyatlar[s.id] ?? '') ?? 0) * s.miktar, 0)) + (sayiOku(f.nakliye) ?? 0);

  async function gonder() {
    const gecerlilik = tarihOku(f.gecerlilik);
    if (!gecerlilik) return islem.setHata('Geçerlilik tarihini GG.AA.YYYY biçiminde yaz.');
    if (usta && !birim) return islem.setHata('Fiyat yaz.');
    const satirlar = Object.fromEntries(
      Object.entries(fiyatlar)
        .map(([k, v]) => [k, sayiOku(v)])
        .filter(([, v]) => v),
    );
    if (tekToplam && !sayiOku(toplamYazi)) return islem.setHata('Toplam malzeme fiyatını yaz.');
    if (!usta && !tekToplam && Object.keys(satirlar).length === 0) return islem.setHata('En az bir malzemeye fiyat yaz.');
    const dolu = ek.filter((s) => s.ad.trim());
    if (dolu.some((s) => !sayiOku(s.miktar) || !s.birim.trim())) return islem.setHata('Malzeme listende miktar ve birim eksik.');
    const oldu = await islem.calistir(() =>
      teklifVer(kalem.id, {
        ...f,
        gecerlilik,
        birim_fiyat: usta ? birim : null,
        sure_gun: sayiOku(f.sure_gun) === null ? null : Math.round(sayiOku(f.sure_gun)!),
        nakliye: sayiOku(f.nakliye) ?? 0,
        satirlar,
        toplam: sayiOku(toplamYazi),
        ek_liste: dolu.map((s) => ({ ad: s.ad.trim(), miktar: sayiOku(s.miktar), birim: s.birim.trim() })),
      }),
    );
    if (oldu) router.replace('/tekliflerim');
  }

  return (
    <Ekran
      geri
      baslik={guncelleme ? 'Teklifi güncelle' : usta ? 'Teklif ver' : 'Fiyat gir'}
      altBaslik={`${kalem.meslek} · ${ilce}`}
      alt={
        <>
          <HataYazisi mesaj={islem.hata} />
          <Dugme yazi={guncelleme ? 'Güncellemeyi gönder' : 'Teklifi gönder'} onPress={gonder} bekliyor={islem.bekliyor} />
          <Aciklama>{profil!.gizlilik === 'mesaj' ? 'Numaran gizli; firma sana mesajla ulaşır.' : 'Firma numaranı görebilir ve seni arayabilir.'}</Aciklama>
        </>
      }>
      {usta ? (
        <Yanyana>
          <Alan
            etiket={kalem.birim === 'götürü' ? 'Götürü fiyat (TL)' : `Birim fiyat (TL/${kalem.birim})`}
            value={f.birim_fiyat}
            onChangeText={(birim_fiyat) => yaz({ birim_fiyat })}
            keyboardType="decimal-pad"
          />
          <Alan etiket="Süre (gün)" value={f.sure_gun} onChangeText={(sure_gun) => yaz({ sure_gun })} keyboardType="number-pad" />
        </Yanyana>
      ) : (
        <>
          <Alan etiket="Marka / model (muadilse belirt)" value={f.marka} onChangeText={(marka) => yaz({ marka })} maxLength={80} />
          {tekToplam ? (
            <>
              <Aciklama>Firma malzeme listesini dosya olarak yükledi. İş sayfasından bakıp toplam fiyatını yaz.</Aciklama>
              <Alan etiket="Toplam malzeme fiyatı (TL)" value={toplamYazi} onChangeText={setToplamYazi} keyboardType="decimal-pad" />
            </>
          ) : null}
          {kalem.malzeme_satirlari.map((s) => (
            <Alan
                key={s.id}
                etiket={`${s.ad}: TL / ${s.birim} (${sayi(s.miktar)} ${s.birim})`}
                value={fiyatlar[s.id] ?? ''}
                onChangeText={(x) => {
                  islem.setHata(null);
                  setFiyatlar((l) => ({ ...l, [s.id]: x }));
                }}
                keyboardType="decimal-pad"
              />
          ))}
          <Yanyana>
            <Alan etiket="Nakliye (TL)" value={f.nakliye} onChangeText={(nakliye) => yaz({ nakliye })} keyboardType="decimal-pad" />
            <Alan etiket="Teslim (gün)" value={f.sure_gun} onChangeText={(sure_gun) => yaz({ sure_gun })} keyboardType="number-pad" />
          </Yanyana>
        </>
      )}

      <Kart>
        <Aciklama>{usta ? 'Toplam işçilik' : 'Genel toplam'}</Aciklama>
        <Buyuk>{tl(Math.round(toplam * 100) / 100)}</Buyuk>
      </Kart>
      <Onay yazi="Fiyatıma KDV dahil" secili={f.kdv_dahil} onDegis={(kdv_dahil) => yaz({ kdv_dahil })} />

      <Etiket>{usta ? 'Fiyata dahil olanlar' : 'Teslimat ve ürün'}</Etiket>
      <Cipler>
        {(usta ? ['İskele', 'Sarf malzeme', 'Nakliye', 'Yemek'] : ['İndirme dahil', 'Kata taşıma', 'Stokta var', 'Muadil ürün']).map((x) => (
          <Cip key={x} yazi={x} secili={f.dahil.includes(x)} onPress={() => yaz({ dahil: f.dahil.includes(x) ? f.dahil.filter((y) => y !== x) : [...f.dahil, x] })} />
        ))}
      </Cipler>

      <Alan etiket="Teklif geçerlilik (GG.AA.YYYY)" value={f.gecerlilik} onChangeText={(gecerlilik) => yaz({ gecerlilik })} />
      {usta ? (
        <>
          <Alan etiket="Başlayabileceğim tarih (isteğe bağlı)" value={f.baslama} onChangeText={(baslama) => yaz({ baslama })} maxLength={40} />
          <Alan etiket="Garanti (isteğe bağlı)" value={f.garanti} onChangeText={(garanti) => yaz({ garanti })} maxLength={60} />
        </>
      ) : null}
      <Alan etiket="Not (isteğe bağlı)" value={f.aciklama} onChangeText={(aciklama) => yaz({ aciklama })} maxLength={500} />
      {usta ? (
        <>
          {ek.length ? <Etiket>Malzeme listesi (firmaya gider)</Etiket> : null}
          {ek.map((s, i) => {
            const satirYaz = (degisen: Partial<typeof s>) => setEk((l) => l.map((x, j) => (j === i ? { ...x, ...degisen } : x)));
            return (
              <Kart key={i}>
                <Alan etiket="Malzeme adı" value={s.ad} onChangeText={(ad) => satirYaz({ ad })} maxLength={80} />
                <Yanyana>
                  <Alan etiket="Miktar" value={s.miktar} onChangeText={(miktar) => satirYaz({ miktar })} keyboardType="decimal-pad" />
                  <Alan etiket="Birim" value={s.birim} onChangeText={(birim) => satirYaz({ birim })} maxLength={12} />
                </Yanyana>
                <Dugme ikincil yazi="Satırı sil" onPress={() => setEk((l) => l.filter((_, j) => j !== i))} />
              </Kart>
            );
          })}
          <Dugme ikincil yazi={ek.length ? '+ Malzeme satırı ekle' : 'Malzeme listesi ekle'} onPress={() => setEk((l) => [...l, bosSatir()])} />
        </>
      ) : null}
    </Ekran>
  );
}
