import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { KonumFiltre, useKonum } from '../../../bilesenler/konum';
import { Harfler } from '../../../bilesenler/simge';
import { Aciklama, Bas, Alan, Baslik, Cip, Cipler, Dugme, Durum, Ekran, Kart, Rozet, Satir, Yanyana } from '../../../bilesenler/temel';
import { UstSimgeler } from '../../../bilesenler/ust-simgeler';
import { profilAra } from '../../../lib/api';
import { useMeslekler } from '../../../lib/meslek';
import { useVeri } from '../../../lib/veri';
import { useOturum } from '../../../oturum';
import { MALZEME_TURLERI } from '../../../veri/meslekler';

export default function Ara() {
  const parametre = useLocalSearchParams<{ meslek?: string }>();
  const [tur, setTur] = useState<'usta' | 'malzemeci'>('usta');
  const [secim, setSecim] = useState<{ gelen?: string; meslek: string | null }>({ meslek: null });
  const [ad, setAd] = useState('');
  const [liste, setListe] = useState(false);
  const [favori, setFavori] = useState(false);
  const meslekler = useMeslekler();
  const [konum, setKonum] = useKonum();
  const { profil } = useOturum();
  // "Usta davet et" ile gelindiyse o meslek seçili açılır; sonradan değiştirilebilir.
  const meslek = parametre.meslek && secim.gelen !== parametre.meslek ? parametre.meslek : secim.meslek;
  const setMeslek = (m: string | null) => setSecim({ gelen: parametre.meslek, meslek: m });
  const sorgu = useVeri(['ara', tur, konum, meslek, ad, favori], () => profilAra(tur, konum, meslek, ad, favori));

  if (profil!.tur !== 'firma') return <Redirect href="/" />;

  return (
    <Ekran sekmede baslik="Ara" sag={<UstSimgeler />}>
      <KonumFiltre konum={konum} onDegis={setKonum} />
      <Cipler>
        {(['usta', 'malzemeci'] as const).map((t) => (
          <Cip
            key={t}
            yazi={t === 'usta' ? 'Usta' : 'Malzemeci'}
            secili={tur === t}
            onPress={() => {
              setTur(t);
              setMeslek(null);
            }}
          />
        ))}
        <Cip yazi="★ Favorilerim" secili={favori} onPress={() => setFavori(!favori)} />
      </Cipler>
      <Alan etiket="İsimle ara" value={ad} onChangeText={setAd} autoCorrect={false} />
      <Dugme ikincil yazi={`${tur === 'usta' ? 'Meslek' : 'Ne satıyor'}: ${meslek ?? 'Hepsi'} ${liste ? '▴' : '▾'}`} onPress={() => setListe(!liste)} />
      {liste ? (
        <Cipler>
          {(tur === 'usta' ? meslekler.hepsi : MALZEME_TURLERI).map((m) => (
            <Cip
              key={m}
              yazi={m}
              secili={meslek === m}
              onPress={() => {
                setMeslek(meslek === m ? null : m);
                setListe(false);
              }}
            />
          ))}
        </Cipler>
      ) : null}
      <Durum sorgu={sorgu} />
      {sorgu.data?.length === 0 ? <Aciklama>Bu aramaya uyan kimse yok.</Aciklama> : null}
      {sorgu.data?.map((k) => (
        <Kart key={k.id}>
          <Satir
            sol={
              <Bas simge={<Harfler ad={k.ad} foto={k.foto_yolu} />}>
                <Baslik>{k.ad}</Baslik>
                <Aciklama>{[k.ilce, k.ekip_sayisi && `${k.ekip_sayisi} kişilik ekip`, k.deneyim_yili && `${k.deneyim_yili} yıl`].filter(Boolean).join(' · ')}</Aciklama>
              </Bas>
            }
          />
          <Cipler>
            {k.meslekler.slice(0, 5).map((m) => (
              <Rozet key={m} yazi={m} />
            ))}
          </Cipler>
          <Yanyana>
            <Dugme ikincil yazi="Profili gör" onPress={() => router.push({ pathname: '/kisi/[id]', params: { id: k.id } })} />
            <Dugme yazi={tur === 'usta' ? 'Davet et' : 'Fiyat iste'} onPress={() => router.push({ pathname: '/kisi/[id]', params: { id: k.id, davet: '1' } })} />
          </Yanyana>
        </Kart>
      ))}
    </Ekran>
  );
}
