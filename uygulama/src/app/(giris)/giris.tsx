import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text } from 'react-native';

import { Aciklama, Alan, Dugme, Ekran, HataYazisi } from '../../bilesenler/temel';
import { hataMesaji } from '../../lib/hata';
import { supabase } from '../../lib/supabase';
import { telefonDuzelt } from '../../lib/telefon';
import { font, renk } from '../../tema';

export default function Giris() {
  const [telefon, setTelefon] = useState('');
  const [onay, setOnay] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  async function kodGonder() {
    const numara = telefonDuzelt(telefon);
    if (!numara) return setHata('Cep telefonunu 05XX XXX XX XX biçiminde yaz.');
    if (!onay) return setHata('Devam etmek için metinleri onayla.');
    setHata(null);
    setBekliyor(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone: numara });
      if (error) throw error;
      router.push({ pathname: '/kod', params: { numara } });
    } catch (e) {
      setHata(hataMesaji(e));
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <Ekran alt={<Dugme yazi="Kod gönder" onPress={kodGonder} bekliyor={bekliyor} />}>
      <Image source={require('../../../assets/splash-icon.png')} style={s.simge} accessibilityIgnoresInvertColors aria-hidden />
      <Text style={s.ad}>TeklifSahası</Text>
      <Text style={s.baslik} accessibilityRole="header">Telefon numaranla gir</Text>
      <Aciklama>Sana SMS ile kod göndereceğiz.</Aciklama>
      <Alan
        etiket="Cep telefonu"
        value={telefon}
        onChangeText={setTelefon}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        placeholder="05XX XXX XX XX"
      />
      <Pressable
        style={s.onay}
        onPress={() => setOnay(!onay)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: onay }}
        aria-checked={onay}
        accessibilityLabel="Kullanım şartlarını kabul ediyorum, aydınlatma metnini okudum">
        <Feather name={onay ? 'check-square' : 'square'} size={24} color={renk.ana} />
        <Text style={s.onayYazi}>Kullanım şartlarını kabul ediyorum, aydınlatma metnini okudum (18 yaşından büyüğüm)</Text>
      </Pressable>
      <Pressable style={s.baglanti} onPress={() => router.push('/metin')} accessibilityRole="link">
        <Text style={s.baglantiYazi}>Metinleri oku</Text>
      </Pressable>
      <HataYazisi mesaj={hata} />
    </Ekran>
  );
}

const s = StyleSheet.create({
  simge: { width: 72, height: 72, marginTop: 40 },
  ad: { fontFamily: font.kalin, fontSize: 18, color: renk.soluk },
  baslik: { fontFamily: font.baslik, fontSize: 34, color: renk.yazi },
  onay: { flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 44 },
  onayYazi: { flex: 1, fontFamily: font.normal, fontSize: 15, color: renk.yazi },
  baglanti: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  baglantiYazi: { fontFamily: font.orta, fontSize: 15, color: renk.ana, textDecorationLine: 'underline' },
});
