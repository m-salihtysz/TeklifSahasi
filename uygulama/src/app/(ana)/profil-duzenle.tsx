import { router } from 'expo-router';
import { useState } from 'react';

import { CokluSecim, TekSecim } from '../../bilesenler/secim';
import { SehirSecici } from '../../bilesenler/sehir-secici';
import { Alan, Baslik, Cip, Cipler, Dugme, Ekran, Etiket, HataYazisi, Kart, Satir, SimgeDugme } from '../../bilesenler/temel';
import { gunSonra, sayiOku, tarih, tarihOku } from '../../lib/bicim';
import { profilHatasi } from '../../lib/profil';
import { useMeslekler } from '../../lib/meslek';
import { useIslem } from '../../lib/veri';
import { useOturum } from '../../oturum';
import { ILCELER } from '../../veri/ilceler';
import { ilAdi } from '../../veri/iller';
import { MALZEME_TURLERI } from '../../veri/meslekler';
import { FAALIYET, MALZEMECI_ODEME, MUSAIT, ODEME, SEHIR_DISI, TESLIMAT, USTA_SARTLARI } from '../../veri/secenekler';

const tam = (x: string) => (sayiOku(x) === null ? null : Math.round(sayiOku(x)!));

export default function ProfilDuzenle() {
  const { profil, profilGuncelle } = useOturum();
  const p = profil!;
  const islem = useIslem();
  const meslekler = useMeslekler();
  const [digerMeslek, setDigerMeslek] = useState('');
  const [f, setF] = useState({
    ad: p.ad,
    yetkili: p.yetkili ?? '',
    il: p.il,
    ilce: p.ilce,
    ilceler: p.ilceler,
    ek_iller: p.ek_iller,
    meslekler: p.meslekler,
    aciklama: p.aciklama ?? '',
    adres: p.adres ?? '',
    kurulus_yili: p.kurulus_yili?.toString() ?? '',
    faaliyet: p.faaliyet,
    deneyim_yili: p.deneyim_yili?.toString() ?? '',
    usta_sayisi: p.usta_sayisi ?? 0,
    kalfa_sayisi: p.kalfa_sayisi ?? 0,
    cirak_sayisi: p.cirak_sayisi ?? 0,
    musait: p.musait,
    musait_tarih: p.musait_tarih ? tarih(p.musait_tarih) : tarih(gunSonra(30)),
    sehir_disi: p.sehir_disi,
    sartlar: p.sartlar,
    odeme: p.odeme,
    teslimat: p.teslimat,
    markalar: p.markalar ?? '',
    calisma_saatleri: p.calisma_saatleri ?? '',
  });
  const yaz = (degisen: Partial<typeof f>) => {
    islem.setHata(null);
    setF((x) => ({ ...x, ...degisen }));
  };
  const usta = p.tur === 'usta';
  const firma = p.tur === 'firma';
  const ekip = f.usta_sayisi + f.kalfa_sayisi + f.cirak_sayisi;
  const listedekiler = meslekler.hepsi;
  const digerEkle = () => {
    const ad = digerMeslek.trim().slice(0, 40);
    if (ad && !f.meslekler.includes(ad) && f.meslekler.length < 40) yaz({ meslekler: [...f.meslekler, ad] });
    setDigerMeslek('');
  };

  async function kaydet() {
    const sorun = profilHatasi({ ...f, tur: p.tur });
    if (sorun) return islem.setHata(sorun);
    const yil = tam(f.kurulus_yili);
    if (yil !== null && (yil < 1900 || yil > 2100)) return islem.setHata('Kuruluş yılını kontrol et.');
    if ((tam(f.deneyim_yili) ?? 0) > 70) return islem.setHata('Deneyim yılını kontrol et.');
    const musaitTarih = f.musait === 'tarih' ? tarihOku(f.musait_tarih) : null;
    if (f.musait === 'tarih' && !musaitTarih) return islem.setHata('Müsait olduğun tarihi GG.AA.YYYY biçiminde yaz.');
    const oldu = await islem.calistir(() =>
      profilGuncelle({
        ad: f.ad.trim(),
        yetkili: firma ? f.yetkili.trim() || null : null,
        il: f.il,
        ilce: f.ilce,
        ilceler: f.ilceler,
        ek_iller: f.ek_iller.filter((x) => x !== f.il),
        meslekler: f.meslekler,
        aciklama: f.aciklama.trim() || null,
        adres: f.adres.trim() || null,
        kurulus_yili: yil,
        faaliyet: f.faaliyet,
        deneyim_yili: tam(f.deneyim_yili),
        usta_sayisi: usta ? f.usta_sayisi : null,
        kalfa_sayisi: usta ? f.kalfa_sayisi : null,
        cirak_sayisi: usta ? f.cirak_sayisi : null,
        ekip_sayisi: usta && ekip > 0 ? ekip : null,
        musait: f.musait,
        musait_tarih: musaitTarih,
        sehir_disi: f.sehir_disi,
        sartlar: f.sartlar,
        odeme: f.odeme,
        teslimat: f.teslimat,
        markalar: f.markalar.trim() || null,
        calisma_saatleri: f.calisma_saatleri.trim() || null,
      }),
    );
    if (oldu) router.back();
  }

  const sayac = (ad: string, alan: 'usta_sayisi' | 'kalfa_sayisi' | 'cirak_sayisi') => (
    <Kart>
      <Satir
        sol={<Baslik>{`${ad}: ${f[alan]}`}</Baslik>}
        sag={
          <Cipler>
            <SimgeDugme simge="minus" etiket={`${ad} azalt`} onPress={() => yaz({ [alan]: Math.max(0, f[alan] - 1) })} />
            <SimgeDugme simge="plus" etiket={`${ad} artır`} onPress={() => yaz({ [alan]: Math.min(200, f[alan] + 1) })} />
          </Cipler>
        }
      />
    </Kart>
  );

  return (
    <Ekran
      geri
      baslik="Bilgilerim"
      alt={
        <>
          <HataYazisi mesaj={islem.hata} />
          <Dugme yazi="Kaydet" onPress={kaydet} bekliyor={islem.bekliyor} />
        </>
      }>
      <Alan etiket={usta ? 'Ad soyad / ekip adı' : firma ? 'Firma adı' : 'Mağaza adı'} value={f.ad} onChangeText={(ad) => yaz({ ad })} maxLength={80} />
      {firma ? (
        <>
          <Alan etiket="Yetkili adı" value={f.yetkili} onChangeText={(yetkili) => yaz({ yetkili })} maxLength={80} />
          <Alan etiket="Kuruluş yılı" value={f.kurulus_yili} onChangeText={(kurulus_yili) => yaz({ kurulus_yili })} keyboardType="number-pad" maxLength={4} />
          <Etiket>Ne iş yapıyorsunuz?</Etiket>
          <CokluSecim liste={FAALIYET} secili={f.faaliyet} onDegis={(faaliyet) => yaz({ faaliyet })} />
        </>
      ) : null}
      {usta ? null : <Alan etiket={firma ? 'Ofis adresi' : 'Adres'} value={f.adres} onChangeText={(adres) => yaz({ adres })} maxLength={120} />}
      <Alan etiket="Tanıtım (isteğe bağlı)" value={f.aciklama} onChangeText={(aciklama) => yaz({ aciklama })} maxLength={500} multiline />

      {usta ? (
        <>
          <Etiket>Ekibin · toplam {ekip} kişi</Etiket>
          {sayac('Usta', 'usta_sayisi')}
          {sayac('Kalfa', 'kalfa_sayisi')}
          {sayac('Çırak', 'cirak_sayisi')}
          <Alan etiket="Kaç yıllık deneyim?" value={f.deneyim_yili} onChangeText={(deneyim_yili) => yaz({ deneyim_yili })} keyboardType="number-pad" />
          <Etiket>Ne zaman çalışabilirsin?</Etiket>
          <TekSecim secenekler={MUSAIT} secili={f.musait} onSec={(musait) => yaz({ musait })} />
          {f.musait === 'tarih' ? <Alan etiket="Müsait olduğum tarih (GG.AA.YYYY)" value={f.musait_tarih} onChangeText={(musait_tarih) => yaz({ musait_tarih })} /> : null}
        </>
      ) : null}

      <SehirSecici il={f.il} onSec={(il) => yaz({ il, ilce: null, ilceler: [] })} />
      {firma ? (
        <>
          <Etiket>İlçe (isteğe bağlı)</Etiket>
          <Cipler>
            {ILCELER[f.il - 1].map((x) => (
              <Cip key={x} yazi={x} secili={f.ilce === x} onPress={() => yaz({ ilce: f.ilce === x ? null : x })} />
            ))}
          </Cipler>
        </>
      ) : (
        <>
          <Etiket>{usta ? 'Çalıştığın ilçeler' : 'Teslimat yaptığın ilçeler'} (boşsa tüm il)</Etiket>
          <CokluSecim liste={ILCELER[f.il - 1]} secili={f.ilceler} onDegis={(ilceler) => yaz({ ilceler, ilce: ilceler[0] ?? null })} />
          <SehirSecici etiket="Başka şehir ekle" il={null} onSec={(il) => il !== f.il && !f.ek_iller.includes(il) && f.ek_iller.length < 10 && yaz({ ek_iller: [...f.ek_iller, il] })} />
          <Cipler>
            {f.ek_iller.map((il) => (
              <Cip key={il} yazi={`${ilAdi(il)} ✕`} secili onPress={() => yaz({ ek_iller: f.ek_iller.filter((x) => x !== il) })} />
            ))}
          </Cipler>
        </>
      )}

      {usta ? (
        <>
          <Etiket>Şehir dışı iş</Etiket>
          <TekSecim secenekler={SEHIR_DISI} secili={f.sehir_disi} onSec={(sehir_disi) => yaz({ sehir_disi })} />
          {meslekler.gruplar.map((g) => (
            <Kart key={g.grup}>
              <Etiket>{g.grup}</Etiket>
              <CokluSecim liste={g.liste} secili={f.meslekler} onDegis={(meslekler) => yaz({ meslekler })} />
            </Kart>
          ))}
          <Cipler>
            {f.meslekler
              .filter((m) => !listedekiler.includes(m))
              .map((m) => (
                <Cip key={m} yazi={`${m} ✕`} secili onPress={() => yaz({ meslekler: f.meslekler.filter((x) => x !== m) })} />
              ))}
          </Cipler>
          <Alan etiket="Listede olmayan işin" value={digerMeslek} onChangeText={setDigerMeslek} maxLength={40} onSubmitEditing={digerEkle} />
          <Dugme ikincil yazi="Bu işi ekle" onPress={digerEkle} />
          <Etiket>Belge ve kayıt</Etiket>
          <CokluSecim liste={USTA_SARTLARI} secili={f.sartlar} onDegis={(sartlar) => yaz({ sartlar })} />
          <Etiket>Kabul ettiğin ödeme (bilgi)</Etiket>
          <CokluSecim liste={ODEME} secili={f.odeme} onDegis={(odeme) => yaz({ odeme })} />
        </>
      ) : null}
      {p.tur === 'malzemeci' ? (
        <>
          <Etiket>Ne satıyorsun?</Etiket>
          <CokluSecim liste={MALZEME_TURLERI} secili={f.meslekler} onDegis={(meslekler) => yaz({ meslekler })} />
          <Alan etiket="Markalar / bayilikler" value={f.markalar} onChangeText={(markalar) => yaz({ markalar })} maxLength={200} />
          <Alan etiket="Çalışma saatleri" value={f.calisma_saatleri} onChangeText={(calisma_saatleri) => yaz({ calisma_saatleri })} placeholder="Hafta içi 08:00-18:00" maxLength={60} />
          <Etiket>Teslimat</Etiket>
          <CokluSecim liste={TESLIMAT} secili={f.teslimat} onDegis={(teslimat) => yaz({ teslimat })} />
          <Etiket>Kabul ettiğin ödeme (bilgi)</Etiket>
          <CokluSecim liste={MALZEMECI_ODEME} secili={f.odeme} onDegis={(odeme) => yaz({ odeme })} />
        </>
      ) : null}
    </Ekran>
  );
}
