import { Stack } from 'expo-router';

import { useOturum } from '../../oturum';

export default function Duzen() {
  const { profil } = useOturum();
  const firma = profil?.tur === 'firma';
  // Role ait olmayan ekrana adresle de gidilemez.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={firma}>
        <Stack.Screen name="yeni-is" />
        <Stack.Screen name="proje/[id]" />
        <Stack.Screen name="kalem/[id]" />
        <Stack.Screen name="maliyet/[id]" />
        <Stack.Screen name="duzenle/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={!firma}>
        <Stack.Screen name="teklif/[id]" />
      </Stack.Protected>
    </Stack>
  );
}
