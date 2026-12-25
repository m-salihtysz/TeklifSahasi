import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';

import { TekSecim } from '../../bilesenler/secim';
import { Aciklama, Alan, Baglanti, Baglantilar, Dugme, Ekran, Etiket, HataYazisi, Kart, MenuSatiri, Onay, Satir, Yazi } from '../../bilesenler/temel';
import { engelKaldir, engellerimGetir, sorunBildir, yoneticiMi } from '../../lib/api';
import { onayIste } from '../../lib/cihaz';
import { fotograflarimiSil } from '../../lib/is-kayitlari';
import type { Gizlilik } from '../../lib/profil';
import { supabase } from '../../lib/supabase';
import { useIslem, useVeri } from '../../lib/veri';
import { yayinci } from '../../lib/yasal';
import { useOturum } from '../../oturum';
import { BILDIRIM_TURLERI } from '../../veri/secenekler';

const GIZLILIK: Record<Gizlilik, string> = { kural: 'Kurala göre', herkes: 'Herkes', mesaj: 'Sadece mesaj' };
const ACIKLAMA: Record<Gizlilik, string> = {
  kural: 'Teklif verince ya da teklif seçilince görünür.',
  herkes: 'Girişli herkes numaranı görebilir.',
  mesaj: 'Yalnızca “Numaramı paylaş” dediğin kişiler görür.',
};

export default function Ayarlar() {
  const { profil, oturum, profilGuncelle, cikis } = useOturum();
  const engeller = useVeri(['engeller'], engellerimGetir);
  const islem = useIslem();
  const [sorun, setSorun] = useState<string | null>(null);
  const [gonderildi, setGonderildi] = useState(false);
  const yonetici = useVeri(['yonetici'], yoneticiMi);
  const p = profil!;

  async function hesabiSil() {
    if (!(await onayIste('Hesabın silinsin mi?', 'Profilin, işlerin, tekliflerin ve mesajların silinir.', 'Devam'))) return;
    if (!(await onayIste('Son kez soruyoruz', 'Bu işlem geri alınamaz.', 'Hesabımı sil'))) return;
    await islem.calistir(async () => {
      await fotograflarimiSil(oturum!.user.id);
      const { error } = await supabase.rpc('hesabimi_sil');
      if (error) throw error;
      await cikis();
    });
  }

  async function sorunGonder() {
    if (await islem.calistir(() => sorunBildir(sorun ?? ''))) {
      setSorun(null);
      setGonderildi(true);
    }
  }

  return (
    <Ekran geri baslik="Ayarlar">
      <HataYazisi mesaj={islem.hata} />
      <Etiket>Hesap</Etiket>
      <MenuSatiri yazi="Profilimi ve şehrimi düzenle" onPress={() => router.push('/profil-duzenle')} />
      {yonetici.data ? <MenuSatiri yazi="Yönetim" onPress={() => router.push('/yonetim')} /> : null}

      <Etiket>Numaramı kim görsün?</Etiket>
      <TekSecim secenekler={GIZLILIK} secili={p.gizlilik} onSec={(g) => g && void islem.calistir(() => profilGuncelle({ gizlilik: g }))} />
      <Aciklama>{ACIKLAMA[p.gizlilik]}</Aciklama>
      <Onay yazi="WhatsApp ile ulaşılabilsin" secili={p.whatsapp} onDegis={(whatsapp) => void islem.calistir(() => profilGuncelle({ whatsapp }))} />

      <Etiket>Bildirimler</Etiket>
      {(Object.keys(BILDIRIM_TURLERI) as (keyof typeof BILDIRIM_TURLERI)[])
        .filter((k) => (p.tur === 'firma' ? k !== 'yeni_is' : k !== 'hatirlatma'))
        .map((k) => (
          <Onay
            key={k}
            yazi={BILDIRIM_TURLERI[k]}
            secili={!p.bildirim_kapali.includes(k)}
            onDegis={(acik) =>
              void islem.calistir(() => profilGuncelle({ bildirim_kapali: acik ? p.bildirim_kapali.filter((x) => x !== k) : [...p.bildirim_kapali, k] }))
            }
          />
        ))}

      {engeller.data?.length ? (
        <>
          <Etiket>Engellediklerim</Etiket>
          {engeller.data.map((e) => (
            <Kart key={e.engellenen}>
              <Satir sol={<Yazi>{e.kisi.ad}</Yazi>} />
              <Dugme ikincil yazi="Engeli kaldır" onPress={() => void islem.calistir(() => engelKaldir(e.engellenen))} />
            </Kart>
          ))}
        </>
      ) : null}

      <Etiket>Yardım ve metinler</Etiket>
      <MenuSatiri yazi={gonderildi ? 'Bildirimin alındı' : 'Sorun bildir / bize ulaş'} onPress={() => !gonderildi && setSorun(sorun === null ? '' : null)} />
      {sorun !== null ? (
        <Kart>
          <Alan etiket="Ne oldu?" value={sorun} onChangeText={setSorun} maxLength={500} multiline />
          <Dugme yazi="Gönder" onPress={() => void sorunGonder()} />
        </Kart>
      ) : null}
      <MenuSatiri yazi="Aydınlatma metni (KVKK)" onPress={() => router.push({ pathname: '/metin', params: { ad: 'aydinlatma' } })} />
      <MenuSatiri yazi="Kullanım şartları" onPress={() => router.push({ pathname: '/metin', params: { ad: 'sartlar' } })} />

      <Dugme ikincil yazi="Çıkış yap" onPress={() => void islem.calistir(cikis)} />
      <Baglantilar>
        <Baglanti tehlike yazi="Hesabımı sil" onPress={() => void hesabiSil()} />
      </Baglantilar>
      {/* Yayıncı e-postası henüz yazılmadıysa köşeli parantezli yer tutucu gösterilmez. */}
      <Aciklama>{`Sürüm ${Constants.expoConfig?.version ?? '1.0.0'}${yayinci.eposta.startsWith('[') ? '' : ` · İletişim: ${yayinci.eposta}`}`}</Aciklama>
    </Ekran>
  );
}
