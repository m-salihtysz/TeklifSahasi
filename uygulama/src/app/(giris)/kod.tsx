import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Aciklama, Alan, Dugme, Ekran, HataYazisi } from '../../bilesenler/temel';
import { hataMesaji } from '../../lib/hata';
import { supabase } from '../../lib/supabase';

const BEKLEME = 60;

export default function Kod() {
  const { numara } = useLocalSearchParams<{ numara?: string }>();
  const [kod, setKod] = useState('');
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [kalan, setKalan] = useState(BEKLEME);

  useEffect(() => {
    if (kalan <= 0) return;
    const t = setTimeout(() => setKalan(kalan - 1), 1000);
    return () => clearTimeout(t);
  }, [kalan]);

  if (!numara) return <Redirect href="/giris" />;

  // Doğrulanınca oturum açılır; yönlendirmeyi kök düzen yapar.
  async function onayla(girilen: string) {
    if (girilen.length !== 6) return setHata('6 haneli kodu yaz.');
    setHata(null);
    setBekliyor(true);
    const { error } = await supabase.auth.verifyOtp({ phone: numara!, token: girilen, type: 'sms' });
    if (error) {
      setHata(hataMesaji(error));
      setBekliyor(false);
    }
  }

  async function tekrarGonder() {
    setHata(null);
    setKalan(BEKLEME);
    const { error } = await supabase.auth.signInWithOtp({ phone: numara! });
    if (error) setHata(hataMesaji(error));
  }

  return (
    <Ekran
      baslik="Kodu gir"
      geri
      alt={
        <>
          <Dugme yazi="Onayla" onPress={() => onayla(kod)} bekliyor={bekliyor} />
          <Dugme ikincil yazi={kalan > 0 ? `Kodu tekrar gönder (${kalan})` : 'Kodu tekrar gönder'} onPress={tekrarGonder} pasif={kalan > 0} />
        </>
      }>
      <Aciklama>{numara} numarasına 6 haneli kod gönderdik.</Aciklama>
      <Alan
        etiket="SMS kodu"
        value={kod}
        onChangeText={(x) => {
          const temiz = x.replace(/\D/g, '').slice(0, 6);
          setKod(temiz);
          if (temiz.length === 6 && !bekliyor) void onayla(temiz);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus
      />
      <HataYazisi mesaj={hata} />
    </Ekran>
  );
}
