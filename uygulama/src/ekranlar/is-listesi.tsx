import { router } from 'expo-router';
import { useState } from 'react';

import { KonumFiltre, useKonum } from '../bilesenler/konum';
import { Aciklama, Bas, Baslik, Cip, Cipler, Dugme, Durum, Ekran, Kart, Rozet, Satir } from '../bilesenler/temel';
import { MeslekSimge } from '../bilesenler/simge';
import { AskiUyarisi } from '../bilesenler/aski';
import { UstSimgeler } from '../bilesenler/ust-simgeler';
import { acikKalemler } from '../lib/api';
import { gunSonra, sayi, tarih } from '../lib/bicim';
import { useVeri } from '../lib/veri';
import { useOturum } from '../oturum';
import { malzemeTuru } from '../veri/meslekler';

/** Ustanın iş fırsatları, malzemecinin gelen talepleri. */
export function IsListesi() {
  const { profil } = useOturum();
  const usta = profil!.tur === 'usta';
  const [konum, setKonum] = useKonum();
  // null: mesleğime uygun olanlar, '*': hepsi, diğer: tek meslek
  const [filtre, setFiltre] = useState<string | null>(null);
  const sorgu = useVeri(['acik-isler', konum], () => acikKalemler(profil!.tur, konum));

  const uygun = (meslek: string) => profil!.meslekler.includes(usta ? meslek : malzemeTuru(meslek));
  const liste = sorgu.data?.filter((k) => (filtre === null ? uygun(k.meslek) : filtre === '*' || (usta ? k.meslek : malzemeTuru(k.meslek)) === filtre));

  return (
    <Ekran sekmede baslik={usta ? 'İş fırsatları' : 'Gelen talepler'} altBaslik={profil!.ad} sag={<UstSimgeler />}>
      <AskiUyarisi />
      <KonumFiltre konum={konum} onDegis={setKonum} />
      <Cipler>
        <Cip yazi={usta ? 'Mesleğime uygun' : 'Sattığıma uygun'} secili={filtre === null} onPress={() => setFiltre(null)} />
        <Cip yazi="Hepsi" secili={filtre === '*'} onPress={() => setFiltre('*')} />
        {profil!.meslekler.length > 1 ? profil!.meslekler.map((m) => <Cip key={m} yazi={m} secili={filtre === m} onPress={() => setFiltre(m)} />) : null}
      </Cipler>
      <Durum sorgu={sorgu} />
      {liste && liste.length === 0 ? <Aciklama>Bu bölgede şu an açık iş yok. Konumu genişletmeyi ya da “Hepsi”ni dene.</Aciklama> : null}
      {liste?.map((k) => {
        const benim = k.teklifler.some((t) => t.veren_id === profil!.id && t.durum === 'gonderildi');
        return (
          <Kart key={k.id} onPress={() => router.push({ pathname: '/is/[id]', params: { id: k.id } })}>
            <Satir
              sol={
                <Bas simge={<MeslekSimge meslek={k.meslek} />}>
                  <Baslik>{usta ? k.meslek : `${k.meslek} malzemesi`}</Baslik>
                  <Aciklama>
                    {k.proje.ilce} · {k.proje.firma.ad}
                  </Aciklama>
                </Bas>
              }
              sag={<Baslik>{usta ? (k.birim === 'götürü' ? 'Götürü' : `${sayi(k.miktar)} ${k.birim}`) : `${k.malzeme_satirlari.length} kalem`}</Baslik>}
            />
            <Cipler>
              {benim ? <Rozet yazi="Teklif verdin" ton="onay" /> : null}
              {!benim && k.proje.olusturma.slice(0, 10) >= gunSonra(-2) ? <Rozet yazi="Yeni" /> : null}
              {k.proje.baslangic ? <Rozet yazi={`Başlangıç: ${k.proje.baslangic}`} /> : null}
              <Rozet yazi={`Son teklif ${tarih(k.proje.son_teklif)}`} ton={k.proje.son_teklif <= gunSonra(3) ? 'uyari' : 'sade'} />
              {k.proje.santiye.includes('İskele') ? <Rozet yazi="İskele var" ton="onay" /> : null}
            </Cipler>
          </Kart>
        );
      })}
      {usta ? null : <Dugme ikincil yazi="Tekliflerime git" onPress={() => router.push('/tekliflerim')} />}
    </Ekran>
  );
}
