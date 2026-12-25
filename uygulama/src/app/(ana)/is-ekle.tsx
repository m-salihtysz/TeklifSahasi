import { router } from 'expo-router';
import { useState } from 'react';
import { Image } from 'react-native';

import { TekSecim } from '../../bilesenler/secim';
import { Aciklama, Alan, Cip, Cipler, Dugme, Ekran, Etiket, HataYazisi, Yanyana } from '../../bilesenler/temel';
import { tekliflerimGetir } from '../../lib/api';
import { fotografSec, type SecilenDosya } from '../../lib/dosya';
import { isEkle } from '../../lib/is-kayitlari';
import { useIslem, useVeri } from '../../lib/veri';
import { useOturum } from '../../oturum';

const DURUM = { devam: 'Devam ediyor', tamam: 'Tamamlandı' } as const;

/** Profile iş (usta), proje (firma) ya da ürün fotoğrafı (malzemeci) ekleme. */
export default function IsEkle() {
  const { profil, oturum } = useOturum();
  const islem = useIslem();
  const usta = profil!.tur === 'usta';
  const firma = profil!.tur === 'firma';
  const [f, setF] = useState({ ad: '', yer: '', metraj: '', tarih: '', aciklama: '', durum: null as 'devam' | 'tamam' | null, teklif_id: null as string | null });
  const [once, setOnce] = useState<SecilenDosya | null>(null);
  const [sonra, setSonra] = useState<SecilenDosya | null>(null);
  const [diger, setDiger] = useState<SecilenDosya[]>([]);
  // Uygulamada seçildiği işler "Uygulamadan eşleşti" etiketiyle eklenebilir.
  const teklifler = useVeri(['tekliflerim'], () => (usta ? tekliflerimGetir(profil!.id) : Promise.resolve([])));
  const kazanilan = teklifler.data?.filter((t) => t.id === t.kalem.secilen_iscilik) ?? [];

  const yaz = (degisen: Partial<typeof f>) => {
    islem.setHata(null);
    setF((x) => ({ ...x, ...degisen }));
  };

  async function sec(adet: number, koy: (l: SecilenDosya[]) => void) {
    const yeni = await fotografSec(adet);
    if (yeni) {
      islem.setHata(null);
      koy(yeni);
    }
  }

  async function yayinla() {
    if (f.ad.trim().length < 2) return islem.setHata('Kısa bir ad yaz.');
    if (!once && !sonra && !diger.length) return islem.setHata('En az bir fotoğraf ekle.');
    const bos = (x: string) => x.trim() || null;
    const oldu = await islem.calistir(() =>
      isEkle(
        oturum!.user.id,
        { ad: f.ad.trim(), yer: bos(f.yer), metraj: bos(f.metraj), tarih: bos(f.tarih), aciklama: bos(f.aciklama), durum: f.durum, teklif_id: f.teklif_id },
        { once, sonra, diger },
      ),
    );
    if (oldu) router.back();
  }

  const onizleme = (liste: (SecilenDosya | null)[]) => (
    <Cipler>
      {liste.map((d) => (d ? <Image key={d.uri} source={{ uri: d.uri }} style={{ width: 96, height: 96, borderRadius: 10 }} /> : null))}
    </Cipler>
  );

  return (
    <Ekran
      geri
      baslik={usta ? 'İş ekle' : firma ? 'Proje ekle' : 'Fotoğraf ekle'}
      altBaslik="Profilinde görünür"
      alt={
        <>
          <HataYazisi mesaj={islem.hata} />
          <Dugme yazi="Yayınla" onPress={yayinla} bekliyor={islem.bekliyor} />
        </>
      }>
      {usta ? (
        <>
          <Yanyana>
            <Dugme ikincil yazi={once ? 'Önce ✓' : '+ Önce'} onPress={() => void sec(1, (l) => setOnce(l[0]))} />
            <Dugme ikincil yazi={sonra ? 'Sonra ✓' : '+ Sonra'} onPress={() => void sec(1, (l) => setSonra(l[0]))} />
          </Yanyana>
          {onizleme([once, sonra])}
        </>
      ) : null}
      <Dugme ikincil yazi={diger.length ? `${diger.length} fotoğraf seçildi · değiştir` : usta ? '+ Daha fazla fotoğraf' : '+ Fotoğraf seç'} onPress={() => void sec(8, setDiger)} />
      {onizleme(diger)}
      <Alan etiket={usta ? 'İşin adı' : firma ? 'Projenin adı' : 'Ne ekliyorsun?'} value={f.ad} onChangeText={(ad) => yaz({ ad })} maxLength={80} />
      <Alan etiket={firma ? 'İlçe' : 'Yer (isteğe bağlı)'} value={f.yer} onChangeText={(yer) => yaz({ yer })} maxLength={60} />
      {usta ? (
        <Yanyana>
          <Alan etiket="Metraj" value={f.metraj} onChangeText={(metraj) => yaz({ metraj })} placeholder="Örn. 620 m²" maxLength={30} />
          <Alan etiket="Tarih" value={f.tarih} onChangeText={(tarih) => yaz({ tarih })} placeholder="Örn. Ekim 2026" maxLength={30} />
        </Yanyana>
      ) : null}
      {firma ? (
        <>
          <Alan etiket="Daire / m²" value={f.metraj} onChangeText={(metraj) => yaz({ metraj })} placeholder="Örn. 24 daire" maxLength={30} />
          <Etiket>Durum</Etiket>
          <TekSecim secenekler={DURUM} secili={f.durum} onSec={(durum) => yaz({ durum })} />
          <Alan etiket="Teslim yılı" value={f.tarih} onChangeText={(tarih) => yaz({ tarih })} keyboardType="number-pad" maxLength={4} />
        </>
      ) : null}
      {kazanilan.length ? (
        <>
          <Etiket>Uygulamada seçildiğin bir iş mi?</Etiket>
          <Cipler>
            {kazanilan.map((t) => (
              <Cip
                key={t.id}
                yazi={`${t.kalem.meslek} · ${t.kalem.proje.ad}`}
                secili={f.teklif_id === t.id}
                onPress={() => yaz({ teklif_id: f.teklif_id === t.id ? null : t.id })}
              />
            ))}
          </Cipler>
        </>
      ) : null}
      <Alan etiket="Kısa açıklama (isteğe bağlı)" value={f.aciklama} onChangeText={(aciklama) => yaz({ aciklama })} maxLength={500} />
      <Aciklama>Açık adres, yüz ve araç plakası görünen fotoğraf ekleme.</Aciklama>
    </Ekran>
  );
}
