import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { SehirSecici } from '../../../bilesenler/sehir-secici';
import { Aciklama, Alan, Cip, Cipler, Dugme, Ekran, Etiket, HataYazisi } from '../../../bilesenler/temel';
import { hataMesaji } from '../../../lib/hata';
import { useMeslekler } from '../../../lib/meslek';
import { profilHatasi, turMu, type YeniProfil } from '../../../lib/profil';
import { useOturum } from '../../../oturum';
import { MALZEME_TURLERI } from '../../../veri/meslekler';

const METIN = {
  firma: { baslik: 'Firmanı tanıyalım', ad: 'Firma adı' },
  usta: { baslik: 'Seni tanıyalım', ad: 'Ad soyad / ekip adı' },
  malzemeci: { baslik: 'Mağazanı tanıyalım', ad: 'Mağaza adı' },
};

export default function Kayit() {
  const { tur } = useLocalSearchParams<{ tur: string }>();
  const { profilKaydet } = useOturum();
  const meslekListesi = useMeslekler();
  const [ad, setAd] = useState('');
  const [yetkili, setYetkili] = useState('');
  const [il, setIl] = useState<number | null>(null);
  const [meslekler, setMeslekler] = useState<string[]>([]);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  if (!turMu(tur)) return <Redirect href="/rol" />;

  const sec = (m: string) => {
    setHata(null);
    setMeslekler((l) => (l.includes(m) ? l.filter((x) => x !== m) : [...l, m]));
  };
  const cipler = (liste: string[]) => (
    <Cipler>
      {liste.map((m) => (
        <Cip key={m} yazi={m} secili={meslekler.includes(m)} onPress={() => sec(m)} />
      ))}
    </Cipler>
  );

  async function kaydet() {
    const profil: YeniProfil = {
      tur: tur as YeniProfil['tur'],
      ad: ad.trim(),
      yetkili: tur === 'firma' ? yetkili.trim() || null : null,
      il: il ?? 0,
      meslekler,
    };
    const sorun = profilHatasi(profil);
    if (sorun) return setHata(sorun);
    setHata(null);
    setBekliyor(true);
    try {
      await profilKaydet(profil);
    } catch (e) {
      setHata(hataMesaji(e));
      setBekliyor(false);
    }
  }

  return (
    <Ekran
      baslik={METIN[tur].baslik}
      geri
      alt={
        <>
          <HataYazisi mesaj={hata} />
          <Dugme yazi="Kaydet" onPress={kaydet} bekliyor={bekliyor} />
        </>
      }>
      <Alan etiket={METIN[tur].ad} value={ad} onChangeText={setAd} maxLength={80} />
      {tur === 'firma' ? <Alan etiket="Yetkili adı (isteğe bağlı)" value={yetkili} onChangeText={setYetkili} maxLength={80} /> : null}
      <SehirSecici
        il={il}
        onSec={(plaka) => {
          setHata(null);
          setIl(plaka);
        }}
      />
      {tur === 'usta'
        ? meslekListesi.gruplar.map((g) => (
            <Grup key={g.grup} ad={g.grup}>
              {cipler(g.liste)}
            </Grup>
          ))
        : null}
      {tur === 'malzemeci' ? <Grup ad="Ne satıyorsun?">{cipler(MALZEME_TURLERI)}</Grup> : null}
      <Aciklama>Diğer bilgileri sonra profilinden ekleyebilirsin.</Aciklama>
    </Ekran>
  );
}

function Grup({ ad, children }: { ad: string; children: React.ReactNode }) {
  return (
    <>
      <Etiket>{ad}</Etiket>
      {children}
    </>
  );
}
