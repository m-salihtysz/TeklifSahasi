import { router, useLocalSearchParams } from 'expo-router';

import { ProjeDosyalari } from '../../../bilesenler/proje-dosyalari';
import { MeslekSimge } from '../../../bilesenler/simge';
import { Aciklama, Baglanti, Baglantilar, Bas, Baslik, Dugme, Durum, Ekran, HataYazisi, Kart, Rozet, Satir } from '../../../bilesenler/temel';
import { kalemKapat, type Kalem, MOD_ADI, projeGetir, projeSil, sureUzat } from '../../../lib/api';
import { gunSonra, sayi, tarih } from '../../../lib/bicim';
import { onayIste } from '../../../lib/cihaz';
import { depodanSil } from '../../../lib/dosya';
import { useIslem, useVeri } from '../../../lib/veri';
import { ilAdi } from '../../../veri/iller';

export default function ProjeDetay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sorgu = useVeri(['proje', id], () => projeGetir(id));
  const islem = useIslem();
  const p = sorgu.data;

  function durum(k: Kalem) {
    const acik = k.teklifler.filter((t) => t.durum === 'gonderildi');
    if (k.durum === 'kapali') return <Rozet yazi="Kapandı" />;
    if (k.secilen_iscilik || k.secilen_malzeme) return <Rozet yazi="Seçildi" ton="onay" />;
    if (!acik.length) return <Rozet yazi="Teklif yok" ton="uyari" />;
    const i = acik.filter((t) => t.tur === 'iscilik').length;
    const m = acik.length - i;
    return <Rozet yazi={[i && `${i} işçilik`, m && `${m} malzeme`].filter(Boolean).join(' · ')} />;
  }

  async function kapat(k: Kalem) {
    if (await onayIste(`${k.meslek} kapatılsın mı?`, 'Kapanan kaleme yeni teklif gelmez. Geri açılamaz.', 'Kapat')) {
      await islem.calistir(() => kalemKapat(k.id));
    }
  }

  async function sil() {
    if (!(await onayIste('Proje silinsin mi?', 'Gelen teklifler de silinir. Geri alınamaz.', 'Sil'))) return;
    const dosyalar = p ? [...p.fotograflar, ...p.dosya_yollari] : [];
    const silindi = await islem.calistir(async () => {
      await projeSil(id);
      await depodanSil('proje', dosyalar);
    });
    if (silindi) router.dismissTo('/');
  }

  return (
    <Ekran
      geri
      baslik={p?.ad ?? 'Proje'}
      altBaslik={p ? `${p.ilce}, ${ilAdi(p.il)} · Son teklif ${tarih(p.son_teklif)}` : undefined}
      alt={p ? <Dugme ikincil yazi="Proje maliyetini gör" onPress={() => router.push({ pathname: '/maliyet/[id]', params: { id } })} /> : null}>
      <Durum sorgu={sorgu} />
      <HataYazisi mesaj={islem.hata} />
      {p && p.durum === 'acik' && p.son_teklif < gunSonra(0) ? (
        <Kart>
          <Aciklama>Son teklif tarihi geçti, yeni teklif gelmiyor.</Aciklama>
          <Dugme yazi="Süreyi 14 gün uzat" onPress={() => void islem.calistir(() => sureUzat(id))} bekliyor={islem.bekliyor} />
        </Kart>
      ) : null}
      {p?.kalemler.map((k) => (
        <Kart key={k.id}>
          <Satir
            sol={
              <Bas simge={<MeslekSimge meslek={k.meslek} />}>
                <Baslik>{k.meslek}</Baslik>
                <Aciklama>
                  {k.birim === 'götürü' ? 'Götürü' : `${sayi(k.miktar)} ${k.birim}`} · {MOD_ADI[k.mod]}
                </Aciklama>
              </Bas>
            }
            sag={durum(k)}
          />
          <Dugme yazi="Teklifler" onPress={() => router.push({ pathname: '/kalem/[id]', params: { id: k.id } })} />
          {k.durum === 'acik' ? (
            <Baglantilar>
              <Baglanti yazi="Düzenle" onPress={() => router.push({ pathname: '/duzenle/[id]', params: { id: k.id } })} />
              <Baglanti yazi="Kalemi kapat" onPress={() => void kapat(k)} />
            </Baglantilar>
          ) : null}
          {k.durum === 'acik' && !k.teklifler.some((t) => t.durum === 'gonderildi') && k.mod !== 'malzeme' ? (
            <Dugme ikincil yazi="Usta davet et" onPress={() => router.push({ pathname: '/ara', params: { meslek: k.meslek } })} />
          ) : null}
        </Kart>
      ))}
      {p ? <ProjeDosyalari proje={p} /> : null}
      {p ? <Dugme ikincil yazi="Projeyi sil" onPress={() => void sil()} /> : null}
    </Ekran>
  );
}
