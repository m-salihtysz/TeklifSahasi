import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sohbetlerGetir } from '../../../lib/api';
import { useVeri } from '../../../lib/veri';
import { useOturum } from '../../../oturum';
import { font, renk } from '../../../tema';

const simge = (ad: ComponentProps<typeof Feather>['name']) =>
  function Simge({ color }: { color: ColorValue }) {
    return <Feather name={ad} size={22} color={color as string} />;
  };

/** Alt menü role göre değişir; href: null olan sekme menüde görünmez. */
export default function Sekmeler() {
  const { profil } = useOturum();
  const tur = profil!.tur;
  const firma = tur === 'firma';
  const bosluk = useSafeAreaInsets();
  const sohbetler = useVeri(['sohbetler'], sohbetlerGetir, { aralik: 15_000 });
  const okunmamis = sohbetler.data?.reduce((n, x) => n + Number(x.okunmamis), 0);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: renk.ana,
        tabBarInactiveTintColor: renk.soluk,
        tabBarLabelStyle: { fontFamily: font.orta, fontSize: 12 },
        tabBarStyle: { backgroundColor: renk.kart, borderTopColor: renk.cizgi, height: 66 + bosluk.bottom, paddingTop: 6, paddingBottom: 8 + bosluk.bottom },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: firma ? 'Projeler' : tur === 'usta' ? 'İşler' : 'Talepler',
          tabBarIcon: simge('briefcase'),
        }}
      />
      <Tabs.Screen name="ara" options={{ title: 'Ara', tabBarIcon: simge('search'), href: firma ? undefined : null }} />
      <Tabs.Screen name="tekliflerim" options={{ title: 'Tekliflerim', tabBarIcon: simge('file-text'), href: firma ? null : undefined }} />
      <Tabs.Screen name="mesajlar" options={{ title: 'Mesajlar', tabBarIcon: simge('message-square'), tabBarBadge: okunmamis || undefined }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: simge('user') }} />
    </Tabs>
  );
}
