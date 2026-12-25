import { router } from 'expo-router';

import { Belgeler } from '../../../bilesenler/belgeler';
import { IsKartlari } from '../../../bilesenler/is-kartlari';
import { ProfilFotografi } from '../../../bilesenler/profil-fotografi';
import { ProfilOzeti } from '../../../bilesenler/profil-ozeti';
import { Dugme, Ekran, Etiket, SimgeDugme, Yanyana } from '../../../bilesenler/temel';
import { TUR_ADI } from '../../../lib/profil';
import { useOturum } from '../../../oturum';

const EKLEME = { firma: '+ Proje fotoğrafı ekle', usta: '+ Yaptığım işi ekle', malzemeci: '+ Ürün veya iş fotoğrafı ekle' };

export default function Profilim() {
  const { profil } = useOturum();
  const p = profil!;
  return (
    <Ekran sekmede baslik={p.ad} altBaslik={TUR_ADI[p.tur]} sag={<SimgeDugme simge="settings" etiket="Ayarlar" onPress={() => router.push('/ayarlar')} />}>
      <ProfilOzeti p={p} />
      <ProfilFotografi />
      <Yanyana>
        <Dugme ikincil yazi="Düzenle" onPress={() => router.push('/profil-duzenle')} />
        <Dugme ikincil yazi="Önizle" onPress={() => router.push({ pathname: '/kisi/[id]', params: { id: p.id } })} />
      </Yanyana>
      <Dugme yazi={EKLEME[p.tur]} onPress={() => router.push('/is-ekle')} />
      <Etiket>{p.tur === 'firma' ? 'Projelerimden' : p.tur === 'usta' ? 'Yaptığım işler' : 'Eklediklerim'}</Etiket>
      <IsKartlari profilId={p.id} benim usta={p.tur === 'usta'} />
      <Belgeler profilId={p.id} benim />
    </Ekran>
  );
}
