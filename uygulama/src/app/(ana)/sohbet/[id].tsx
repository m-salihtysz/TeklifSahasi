import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Aciklama, Durum, Ekran, HataYazisi, SimgeDugme } from '../../../bilesenler/temel';
import { kalemGetir, mesajGonder, mesajlarGetir, numaramiPaylas, profilGetir, sohbetKonusu, telefonGetir } from '../../../lib/api';
import { ara, onayIste, whatsapp } from '../../../lib/cihaz';
import { belgeSec, depodanSil, dosyaAc, fotografSec, geciciAdres, yukle } from '../../../lib/dosya';
import { useIslem, useVeri } from '../../../lib/veri';
import { useOturum } from '../../../oturum';
import { font, renk } from '../../../tema';

export default function Sohbet() {
  const { id, kalem } = useLocalSearchParams<{ id: string; kalem?: string }>();
  const { profil, oturum } = useOturum();
  const kisi = useVeri(['kisi', id], () => profilGetir(id));
  const mesajlar = useVeri(['mesajlar', id], () => mesajlarGetir(profil!.id, id), { aralik: 4000 });
  const telefon = useVeri(['telefon', id], () => telefonGetir(id), { aralik: 15_000 });
  // Bir işten gelindiyse o iş, yoksa sohbette en son konuşulan iş.
  const konu = useVeri(['konu', id, kalem], async () => {
    if (!kalem) return sohbetKonusu(profil!.id, id);
    const { kalem: k, proje } = await kalemGetir(kalem);
    return `${k.meslek} · ${proje.ad}`;
  });
  const gonderme = useIslem();
  const paylasim = useIslem();
  const [metin, setMetin] = useState('');
  const [paylasildi, setPaylasildi] = useState(false);
  const gonderilen = useRef('');
  const ek = useIslem();

  async function ekGonder(tur: 'foto' | 'belge') {
    const dosya = (tur === 'foto' ? await fotografSec(1) : await belgeSec())?.[0];
    if (!dosya) return;
    await ek.calistir(async () => {
      const yol = await yukle('mesaj', oturum!.user.id, dosya);
      try {
        await mesajGonder(id, tur === 'foto' ? 'Fotoğraf' : dosya.ad.slice(0, 80) || 'Dosya', kalem, { yol, ad: dosya.ad });
      } catch (e) {
        await depodanSil('mesaj', [yol]);
        throw e;
      }
    });
  }

  async function gonder() {
    const yazi = metin.trim();
    if (!yazi) return;
    gonderilen.current = yazi;
    if (await gonderme.calistir(() => mesajGonder(id, yazi, kalem))) setMetin((m) => (m.trim() === gonderilen.current ? '' : m));
  }

  async function paylas() {
    if (await onayIste('Numaran paylaşılsın mı?', `${kisi.data?.ad} telefon numaranı görebilecek. Geri alınamaz.`, 'Paylaş')) {
      if (await paylasim.calistir(() => numaramiPaylas(id))) setPaylasildi(true);
    }
  }

  return (
    <Ekran
      geri
      sonaKaydir
      baslik={kisi.data?.ad ?? 'Mesaj'}
      altBaslik={konu.data ?? undefined}
      sag={<SimgeDugme simge="flag" etiket="Şikayet et veya engelle" onPress={() => router.push({ pathname: '/sikayet/[id]', params: { id } })} />}
      alt={
        <>
          <HataYazisi mesaj={gonderme.hata ?? paylasim.hata ?? ek.hata} />
          <View style={s.satir}>
            {telefon.data ? <Kisayol yazi="Ara" onPress={() => ara(telefon.data!)} /> : null}
            {telefon.data && kisi.data?.whatsapp ? <Kisayol yazi="WhatsApp" onPress={() => whatsapp(telefon.data!)} /> : null}
            <Kisayol yazi={paylasildi ? 'Numaran paylaşıldı' : 'Numaramı paylaş'} onPress={() => void paylas()} pasif={paylasildi} />
          </View>
          {ek.bekliyor ? <Aciklama>Dosya gönderiliyor…</Aciklama> : null}
          <View style={s.satir}>
            <SimgeDugme simge="image" etiket="Fotoğraf gönder" onPress={() => void ekGonder('foto')} />
            <SimgeDugme simge="paperclip" etiket="Dosya gönder" onPress={() => void ekGonder('belge')} />
            <TextInput
              style={s.girdi}
              accessibilityLabel="Mesaj"
              placeholder="Mesaj yaz"
              placeholderTextColor={renk.ipucu}
              value={metin}
              onChangeText={setMetin}
              maxLength={1000}
              onSubmitEditing={() => void gonder()}
              submitBehavior="submit"
            />
            <SimgeDugme simge="send" etiket="Gönder" onPress={() => void gonder()} />
          </View>
        </>
      }>
      <Durum sorgu={mesajlar} />
      {mesajlar.data?.length === 0 ? <Aciklama>İlk mesajı sen yaz.</Aciklama> : null}
      {mesajlar.data?.map((m) => {
        const benim = m.gonderen === profil!.id;
        return (
          <View key={m.id} style={[s.balon, benim ? s.benim : s.onun]}>
            {m.dosya_yolu ? (
              <Ek yol={m.dosya_yolu} ad={m.dosya_adi ?? m.metin} benim={benim} />
            ) : (
              <Text style={[s.yazi, benim && { color: renk.kart }]}>{m.metin}</Text>
            )}
          </View>
        );
      })}
    </Ekran>
  );
}

function Kisayol({ yazi, onPress, pasif }: { yazi: string; onPress: () => void; pasif?: boolean }) {
  return (
    <Pressable style={[s.kisayol, pasif && { opacity: 0.6 }]} onPress={onPress} disabled={pasif} accessibilityRole="button">
      <Text style={s.kisayolYazi}>{yazi}</Text>
    </Pressable>
  );
}

/** Sohbetteki fotoğraf ya da dosya; dokununca açılır. */
function Ek({ yol, ad, benim }: { yol: string; ad: string; benim: boolean }) {
  const resim = /\.(jpg|png|webp)$/.test(yol);
  const adres = useVeri(['mesaj-dosya', yol], () => geciciAdres(yol, 'mesaj'));
  return (
    <Pressable onPress={() => void dosyaAc(yol, 'mesaj').catch(() => {})} accessibilityRole="button" accessibilityLabel={`Aç: ${ad}`}>
      {resim && adres.data ? (
        <Image source={{ uri: adres.data }} style={s.resim} resizeMode="cover" />
      ) : (
        <Text style={[s.yazi, s.dosya, benim && { color: renk.kart }]}>{resim ? 'Fotoğraf' : `Dosya: ${ad}`}</Text>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  satir: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  kisayol: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: renk.cizgi, backgroundColor: renk.kart },
  kisayolYazi: { fontFamily: font.kalin, fontSize: 14, color: renk.yazi },
  girdi: { flex: 1, minWidth: 0, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: renk.cizgi, backgroundColor: renk.kart, paddingHorizontal: 12, fontFamily: font.normal, fontSize: 16, color: renk.yazi },
  resim: { width: 200, height: 160, borderRadius: 10 },
  dosya: { textDecorationLine: 'underline' },
  balon: { maxWidth: '80%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1 },
  benim: { alignSelf: 'flex-end', backgroundColor: renk.ana, borderColor: renk.ana },
  onun: { alignSelf: 'flex-start', backgroundColor: renk.kart, borderColor: renk.cizgi },
  yazi: { fontFamily: font.normal, fontSize: 16, color: renk.yazi },
});
