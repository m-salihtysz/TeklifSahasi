import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { Aciklama, Alan, Baslik, Cip, Cipler, Dugme, Durum, Ekran, Etiket, HataYazisi, Kart, Rozet, Satir, Yanyana } from '../../bilesenler/temel';
import { askiyaAl, ekMeslekleriGetir, icerikSil, kelimelerGetir, kelimeYaz, meslekYaz, type Sikayet, sikayetKapat, sikayetlerGetir, yoneticiMi } from '../../lib/api';
import { tarih } from '../../lib/bicim';
import { onayIste } from '../../lib/cihaz';
import { fotografAdresi, isleriGetir } from '../../lib/is-kayitlari';
import { useIslem, useVeri } from '../../lib/veri';
import { USTA_MESLEKLERI } from '../../veri/meslekler';
import { Image } from 'react-native';

const SEKMELER = { sikayet: 'Şikayetler', meslek: 'Meslekler', kelime: 'Yasaklı kelimeler' };

/** Yalnızca yöneticiler. Yetki sunucuda da kontrol edilir. */
export default function Yonetim() {
  const yonetici = useVeri(['yonetici'], yoneticiMi);
  const [sekme, setSekme] = useState<keyof typeof SEKMELER>('sikayet');
  if (yonetici.data === false) return <Redirect href="/" />;
  return (
    <Ekran geri baslik="Yönetim">
      <Durum sorgu={yonetici} />
      {yonetici.data ? (
        <>
          <Cipler>
            {(Object.keys(SEKMELER) as (keyof typeof SEKMELER)[]).map((k) => (
              <Cip key={k} yazi={SEKMELER[k]} secili={sekme === k} onPress={() => setSekme(k)} />
            ))}
          </Cipler>
          {sekme === 'sikayet' ? <Sikayetler /> : sekme === 'meslek' ? <Meslekler /> : <Kelimeler />}
        </>
      ) : null}
    </Ekran>
  );
}

function Sikayetler() {
  const sorgu = useVeri(['sikayetler'], sikayetlerGetir);
  return (
    <>
      <Durum sorgu={sorgu} bos="Şikayet ya da sorun bildirimi yok." />
      {sorgu.data?.map((s) => (
        <SikayetKarti key={s.id} s={s} />
      ))}
    </>
  );
}

function SikayetKarti({ s }: { s: Sikayet }) {
  const islem = useIslem();
  const [icerik, setIcerik] = useState(false);

  async function aski() {
    const soru = s.hedef_askida ? 'Askı kaldırılsın mı?' : 'Hesap askıya alınsın mı?';
    if (await onayIste(soru, s.hedef_ad ?? '', 'Evet')) await islem.calistir(() => askiyaAl(s.hedef_id!, !s.hedef_askida));
  }

  return (
    <Kart>
      <Satir sol={<Baslik>{s.sebep}</Baslik>} sag={s.kapandi ? <Rozet yazi="Kapatıldı" /> : <Rozet yazi="Açık" ton="uyari" />} />
      <Aciklama>{`${tarih(s.zaman)} · ${s.eden_ad ?? 'silinmiş hesap'}${s.hedef_ad ? ` → ${s.hedef_ad}` : ''}`}</Aciklama>
      {s.aciklama ? <Aciklama>{s.aciklama}</Aciklama> : null}
      <HataYazisi mesaj={islem.hata} />
      {s.hedef_id ? (
        <>
          <Yanyana>
            <Dugme ikincil yazi="Profili aç" onPress={() => router.push({ pathname: '/kisi/[id]', params: { id: s.hedef_id! } })} />
            <Dugme ikincil yazi={s.hedef_askida ? 'Askıyı kaldır' : 'Askıya al'} onPress={() => void aski()} />
          </Yanyana>
          <Dugme ikincil yazi={icerik ? 'İçeriği gizle' : 'Eklediği işleri incele'} onPress={() => setIcerik(!icerik)} />
          {icerik ? <Icerik profilId={s.hedef_id} /> : null}
        </>
      ) : null}
      {s.kapandi ? null : <Dugme yazi="İncelendi, kapat" onPress={() => void islem.calistir(() => sikayetKapat(s.id))} />}
    </Kart>
  );
}

function Icerik({ profilId }: { profilId: string }) {
  const sorgu = useVeri(['isler', profilId], () => isleriGetir(profilId));
  const islem = useIslem();
  return (
    <>
      <Durum sorgu={sorgu} bos="Eklediği iş yok." />
      <HataYazisi mesaj={islem.hata} />
      {sorgu.data?.map((is) => {
        const foto = is.once_foto ?? is.sonra_foto ?? is.fotograflar[0];
        return (
          <Kart key={is.id}>
            {foto ? <Image source={{ uri: fotografAdresi(foto) }} style={{ width: '100%', height: 140, borderRadius: 10 }} /> : null}
            <Aciklama>{[is.ad, is.aciklama].filter(Boolean).join(' · ')}</Aciklama>
            <Dugme
              ikincil
              yazi="Bu işi kaldır"
              onPress={async () => {
                if (await onayIste('Kaldırılsın mı?', is.ad, 'Kaldır')) await islem.calistir(() => icerikSil('is', is.id));
              }}
            />
          </Kart>
        );
      })}
    </>
  );
}

function Meslekler() {
  const sorgu = useVeri(['ek-meslekler'], ekMeslekleriGetir);
  const islem = useIslem();
  const [ad, setAd] = useState('');
  const [grup, setGrup] = useState(USTA_MESLEKLERI[0].grup);
  async function ekle() {
    if (ad.trim().length < 2) return islem.setHata('Meslek adını yaz.');
    if (await islem.calistir(() => meslekYaz(ad, grup, false))) setAd('');
  }
  return (
    <>
      <Aciklama>Eklediğin meslek, uygulama güncellemeden herkesin listesine gelir.</Aciklama>
      <Alan etiket="Yeni meslek" value={ad} onChangeText={setAd} maxLength={40} />
      <Etiket>Grubu</Etiket>
      <Cipler>
        {USTA_MESLEKLERI.map((g) => (
          <Cip key={g.grup} yazi={g.grup} secili={grup === g.grup} onPress={() => setGrup(g.grup)} />
        ))}
      </Cipler>
      <HataYazisi mesaj={islem.hata} />
      <Dugme yazi="Meslek ekle" onPress={ekle} bekliyor={islem.bekliyor} />
      {sorgu.data?.map((m) => (
        <Dugme key={m.ad} ikincil yazi={`${m.ad} (${m.grup}) · sil`} onPress={() => void islem.calistir(() => meslekYaz(m.ad, m.grup, true))} />
      ))}
    </>
  );
}

function Kelimeler() {
  const sorgu = useVeri(['kelimeler'], kelimelerGetir);
  const islem = useIslem();
  const [kelime, setKelime] = useState('');
  return (
    <>
      <Aciklama>Bu kelimeleri içeren mesaj, ilan, teklif ve profil yazıları kaydedilmez. Dokununca listeden çıkar.</Aciklama>
      <Alan etiket="Yeni kelime" value={kelime} onChangeText={setKelime} maxLength={30} autoCapitalize="none" />
      <HataYazisi mesaj={islem.hata} />
      <Dugme yazi="Kelime ekle" onPress={async () => (await islem.calistir(() => kelimeYaz(kelime, false))) && setKelime('')} />
      <Cipler>
        {sorgu.data?.map((k) => (
          <Cip key={k} yazi={`${k} ✕`} secili={false} onPress={() => void islem.calistir(() => kelimeYaz(k, true))} />
        ))}
      </Cipler>
    </>
  );
}
