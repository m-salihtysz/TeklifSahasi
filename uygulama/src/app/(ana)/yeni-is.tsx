import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler, Platform } from 'react-native';

import { KalemFormu } from '../../bilesenler/kalem-formu';
import { CokluSecim } from '../../bilesenler/secim';
import { SehirSecici } from '../../bilesenler/sehir-secici';
import { AdimCubugu } from '../../bilesenler/simge';
import { Aciklama, Alan, Cip, Cipler, Dugme, Durum, Ekran, Etiket, HataYazisi, Kart, Onay, Yanyana } from '../../bilesenler/temel';
import { isAc, taslakKaydet, taslaklarGetir, taslakSil } from '../../lib/api';
import { gunSonra, sayiOku, tarih, tarihOku } from '../../lib/bicim';
import { onayIste } from '../../lib/cihaz';
import { belgeSec, depodanSil, fotografSec, type SecilenDosya, yukle } from '../../lib/dosya';
import { type KalemGirdi, kalemHatasi, kalemVerisi, yeniKalem } from '../../lib/kalem-girdi';
import { useMeslekler } from '../../lib/meslek';
import { useIslem, useVeri } from '../../lib/veri';
import { useOturum } from '../../oturum';
import { ILCELER } from '../../veri/ilceler';
import { ISTENEN, ODEME, SANTIYE } from '../../veri/secenekler';

const BASLIKLAR = ['Proje bilgisi', 'Hangi işler?', 'Miktar ve malzeme', 'Şartlar'];

const bosProje = (il: number) => ({
  ad: '',
  il,
  ilce: '',
  mahalle: '',
  bina_tipi: 'Apartman',
  daire: '',
  kat: '',
  metrekare: '',
  baslangic: '',
  son_teklif: tarih(gunSonra(14)),
  odeme: [] as string[],
  santiye: [] as string[],
  istenen: [] as string[],
  arayabilsin: false,
});

type Baslangic = { id: string | null; proje: ReturnType<typeof bosProje>; kalemler: KalemGirdi[] };

export default function YeniIs() {
  const { taslak } = useLocalSearchParams<{ taslak?: string }>();
  const { profil } = useOturum();
  const taslaklar = useVeri(['taslaklar'], taslaklarGetir);
  if (profil!.tur !== 'firma') return <Redirect href="/" />;

  if (taslak && !taslaklar.data) {
    return (
      <Ekran geri baslik="Yeni iş">
        <Durum sorgu={taslaklar} />
      </Ekran>
    );
  }
  const kayit = taslaklar.data?.find((t) => t.id === taslak);
  const veri = kayit?.veri as unknown as Omit<Baslangic, 'id'> | undefined;
  return <Sihirbaz baslangic={{ id: kayit?.id ?? null, proje: { ...bosProje(profil!.il), ...veri?.proje }, kalemler: veri?.kalemler ?? [] }} />;
}

function Sihirbaz({ baslangic }: { baslangic: Baslangic }) {
  const { oturum } = useOturum();
  const islem = useIslem();
  const meslekler = useMeslekler();
  const [adim, setAdim] = useState(1);
  const [proje, setProje] = useState(baslangic.proje);
  const [kalemler, setKalemler] = useState(baslangic.kalemler);
  const [digerMeslek, setDigerMeslek] = useState('');
  const [fotograflar, setFotograflar] = useState<SecilenDosya[]>([]);
  const [cizimler, setCizimler] = useState<SecilenDosya[]>([]);
  const [listeler, setListeler] = useState<SecilenDosya[]>([]);
  const belgeler = [...cizimler, ...listeler];

  // Android'in geri tuşu sihirbazdan çıkmak yerine bir önceki adıma döner.
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android' || adim === 1) return;
      const dinleyici = BackHandler.addEventListener('hardwareBackPress', () => {
        setAdim(adim - 1);
        return true;
      });
      return () => dinleyici.remove();
    }, [adim]),
  );

  const yaz = (degisen: Partial<typeof proje>) => {
    islem.setHata(null);
    setProje((p) => ({ ...p, ...degisen }));
  };
  const meslekSec = (meslek: string) => {
    islem.setHata(null);
    setKalemler((l) => (l.some((k) => k.meslek === meslek) ? l.filter((k) => k.meslek !== meslek) : [...l, yeniKalem(meslek)]));
  };
  const digerEkle = () => {
    const ad = digerMeslek.trim().slice(0, 40);
    if (ad && !kalemler.some((k) => k.meslek === ad)) meslekSec(ad);
    setDigerMeslek('');
  };

  async function sec(tur: 'foto' | 'cizim' | 'liste') {
    const yeni = tur === 'foto' ? await fotografSec(8) : await belgeSec();
    if (!yeni) return;
    islem.setHata(null);
    if (tur === 'foto') return setFotograflar(yeni.slice(0, 8));
    // Çizim ve liste toplam 8 dosyayı geçemez.
    const diger = tur === 'cizim' ? listeler : cizimler;
    if (yeni.length + diger.length > 8) return islem.setHata('En fazla 8 dosya ekleyebilirsin.');
    (tur === 'cizim' ? setCizimler : setListeler)(yeni);
  }

  /** Adımdaki eksikleri söyler; yoksa null. */
  function eksik(): string | null {
    if (adim === 1) {
      if (proje.ad.trim().length < 2) return 'Projenin adını yaz.';
      if (!proje.ilce) return 'İlçeyi seç.';
    }
    if (adim === 2 && kalemler.length === 0) return 'En az bir iş seç.';
    if (adim === 3) {
      for (const k of kalemler) {
        const sorun = kalemHatasi(k, listeler.length > 0);
        if (sorun) return sorun;
      }
      const son = tarihOku(proje.son_teklif);
      if (!son) return 'Son teklif tarihini GG.AA.YYYY biçiminde yaz.';
      if (son < gunSonra(0)) return 'Son teklif tarihi geçmiş olamaz.';
    }
    return null;
  }

  async function ilerle() {
    const sorun = eksik();
    if (sorun) return islem.setHata(sorun);
    if (adim < 4) return setAdim(adim + 1);

    let yeni = '';
    const tam = (x: string) => (sayiOku(x) === null ? null : Math.round(sayiOku(x)!));
    const oldu = await islem.calistir(async () => {
      const yuklenen: string[] = [];
      const gonder = async (liste: SecilenDosya[]) => {
        const yollar: string[] = [];
        for (const d of liste) {
          const yol = await yukle('proje', oturum!.user.id, d);
          yuklenen.push(yol);
          yollar.push(yol);
        }
        return yollar;
      };
      try {
        const fotoYollari = await gonder(fotograflar);
        const belgeYollari = await gonder(belgeler);
        yeni = await isAc({
          ...proje,
          daire: tam(proje.daire),
          kat: tam(proje.kat),
          metrekare: sayiOku(proje.metrekare) || null,
          son_teklif: tarihOku(proje.son_teklif),
          fotograflar: fotoYollari,
          dosya_yollari: belgeYollari,
          dosya_adlari: belgeler.map((b) => b.ad.slice(0, 80)),
          kalemler: kalemler.map(kalemVerisi),
        });
      } catch (e) {
        await depodanSil('proje', yuklenen);
        throw e;
      }
      if (baslangic.id) await taslakSil(baslangic.id);
    });
    if (oldu) router.replace({ pathname: '/proje/[id]', params: { id: yeni } });
  }

  async function taslakOlarakKaydet() {
    if (proje.ad.trim().length < 2) return islem.setHata('Taslak için en azından projenin adını yaz.');
    if (fotograflar.length + belgeler.length && !(await onayIste('Dosyalar taslakta saklanmaz', 'Fotoğraf ve dosyaları yayınlarken yeniden seçmen gerekir.', 'Kaydet'))) return;
    if (await islem.calistir(() => taslakKaydet(baslangic.id, { proje, kalemler }))) router.dismissTo('/');
  }

  async function vazgec() {
    const dolu = proje.ad.trim() || kalemler.length || fotograflar.length || belgeler.length;
    if (dolu && !(await onayIste('Çıkılsın mı?', 'Kaydetmediğin bilgiler silinir.', 'Çık'))) return;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  const belgeDugmesi = (tur: 'cizim' | 'liste', liste: SecilenDosya[], yazi: string) => (
    <>
      <Dugme ikincil yazi={liste.length ? `${liste.length} ${tur === 'cizim' ? 'çizim' : 'liste dosyası'} · değiştir` : yazi} onPress={() => void sec(tur)} />
      {liste.map((b) => (
        <Aciklama key={b.uri}>{b.ad}</Aciklama>
      ))}
    </>
  );

  return (
    <Ekran
      key={adim}
      baslik="Yeni iş"
      altBaslik={`Adım ${adim} / 4 · ${BASLIKLAR[adim - 1]}`}
      alt={
        <>
          <HataYazisi mesaj={islem.hata} />
          <Dugme yazi={adim === 4 ? 'İşi yayınla' : 'Devam et'} onPress={ilerle} bekliyor={islem.bekliyor} />
          <Yanyana>
            <Dugme
              ikincil
              yazi={adim === 1 ? 'Vazgeç' : 'Geri'}
              onPress={() => {
                islem.setHata(null);
                if (adim > 1) setAdim(adim - 1);
                else void vazgec();
              }}
            />
            <Dugme ikincil yazi="Taslak kaydet" onPress={() => void taslakOlarakKaydet()} />
          </Yanyana>
        </>
      }>
      <AdimCubugu adim={adim} toplam={4} />

      {adim === 1 ? (
        <>
          <Alan etiket="Projenin adı" value={proje.ad} onChangeText={(ad) => yaz({ ad })} maxLength={80} />
          <SehirSecici etiket="İl" il={proje.il} onSec={(il) => yaz({ il, ilce: '' })} />
          <Etiket>İlçe</Etiket>
          <Cipler>
            {ILCELER[proje.il - 1].map((x) => (
              <Cip key={x} yazi={x} secili={proje.ilce === x} onPress={() => yaz({ ilce: x })} />
            ))}
          </Cipler>
          <Alan etiket="Mahalle (isteğe bağlı)" value={proje.mahalle} onChangeText={(mahalle) => yaz({ mahalle })} maxLength={60} />
          <Etiket>Bina tipi</Etiket>
          <Cipler>
            {['Apartman', 'Villa', 'İş yeri', 'Diğer'].map((x) => (
              <Cip key={x} yazi={x} secili={proje.bina_tipi === x} onPress={() => yaz({ bina_tipi: x })} />
            ))}
          </Cipler>
          <Yanyana>
            <Alan etiket="Daire" value={proje.daire} onChangeText={(daire) => yaz({ daire })} keyboardType="number-pad" />
            <Alan etiket="Kat" value={proje.kat} onChangeText={(kat) => yaz({ kat })} keyboardType="number-pad" />
            <Alan etiket="Toplam m²" value={proje.metrekare} onChangeText={(metrekare) => yaz({ metrekare })} keyboardType="decimal-pad" />
          </Yanyana>
          <Dugme ikincil yazi={fotograflar.length ? `${fotograflar.length} bina fotoğrafı · değiştir` : '+ Bina fotoğrafı ekle'} onPress={() => void sec('foto')} />
          {belgeDugmesi('cizim', cizimler, '+ Çizim ekle (PDF, resim)')}
        </>
      ) : null}

      {adim === 2 ? (
        <>
          {meslekler.gruplar.map((g) => (
            <Kart key={g.grup}>
              <Etiket>{g.grup}</Etiket>
              <Cipler>
                {g.liste.map((x) => (
                  <Cip key={x} yazi={x} secili={kalemler.some((k) => k.meslek === x)} onPress={() => meslekSec(x)} />
                ))}
              </Cipler>
            </Kart>
          ))}
          <Cipler>
            {kalemler
              .filter((k) => !meslekler.hepsi.includes(k.meslek))
              .map((k) => (
                <Cip key={k.meslek} yazi={`${k.meslek} ✕`} secili onPress={() => meslekSec(k.meslek)} />
              ))}
          </Cipler>
          <Alan etiket="Listede yoksa yaz" value={digerMeslek} onChangeText={setDigerMeslek} maxLength={40} onSubmitEditing={digerEkle} />
          <Dugme ikincil yazi="Bu işi ekle" onPress={digerEkle} />
        </>
      ) : null}

      {adim === 3 ? (
        <>
          {kalemler.map((k, i) => (
            <KalemFormu
              key={k.meslek}
              kalem={k}
              onDegis={(yeni) => {
                islem.setHata(null);
                setKalemler((l) => l.map((x, j) => (j === i ? yeni : x)));
              }}
            />
          ))}
          {kalemler.some((k) => k.mod !== 'iscilik') ? (
            <Kart>
              <Aciklama>Elektrik ve tesisat listesi otomatik çıkmaz. Hazır listen varsa dosya olarak yükle.</Aciklama>
              {belgeDugmesi('liste', listeler, 'Liste yükle (foto, PDF, Excel)')}
            </Kart>
          ) : null}
          <Alan etiket="Son teklif tarihi (GG.AA.YYYY)" value={proje.son_teklif} onChangeText={(son_teklif) => yaz({ son_teklif })} />
          <Alan etiket="İşe başlama (isteğe bağlı)" value={proje.baslangic} onChangeText={(x) => yaz({ baslangic: x })} placeholder="Şubat 2027" maxLength={40} />
        </>
      ) : null}

      {adim === 4 ? (
        <>
          <Aciklama>Hepsi isteğe bağlı. Boş bırakıp yayınlayabilirsin.</Aciklama>
          <Etiket>Ödeme şekli</Etiket>
          <CokluSecim liste={ODEME} secili={proje.odeme} onDegis={(odeme) => yaz({ odeme })} />
          <Aciklama>Sadece bilgi içindir. Ödeme uygulamadan yapılmaz.</Aciklama>
          <Etiket>Şantiyede firmanın verdikleri</Etiket>
          <CokluSecim liste={SANTIYE} secili={proje.santiye} onDegis={(santiye) => yaz({ santiye })} />
          <Etiket>Ustadan istenenler</Etiket>
          <CokluSecim liste={ISTENEN} secili={proje.istenen} onDegis={(istenen) => yaz({ istenen })} />
          <Onay yazi="Teklif verenler beni arayabilsin" secili={proje.arayabilsin} onDegis={(arayabilsin) => yaz({ arayabilsin })} />
        </>
      ) : null}
    </Ekran>
  );
}
