import { router } from 'expo-router';
import { View } from 'react-native';

import { bildirimlerGetir } from '../lib/api';
import { useVeri } from '../lib/veri';
import { SimgeDugme } from './temel';

/** Ana ekranın sağ üstü. */
export function UstSimgeler() {
  const bildirimler = useVeri(['bildirimler'], bildirimlerGetir, { aralik: 30_000 });
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <SimgeDugme
        simge="bell"
        etiket="Bildirimler"
        sayac={bildirimler.data?.filter((x) => !x.okundu).length}
        onPress={() => router.push('/bildirimler')}
      />
    </View>
  );
}
