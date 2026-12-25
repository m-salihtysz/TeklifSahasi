import { useNetInfo } from '@react-native-community/netinfo';
import { StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { font, renk } from '../tema';

/** İnternet yokken üstte uyarı gösterir. */
export function BaglantiUyarisi() {
  const { isConnected } = useNetInfo();
  const bosluk = useSafeAreaInsets();
  if (isConnected !== false) return null;
  return (
    <Text style={[s.serit, { paddingTop: bosluk.top + 6 }]} accessibilityRole="alert">
      İnternet bağlantısı yok
    </Text>
  );
}

const s = StyleSheet.create({
  serit: { backgroundColor: renk.uyariZemin, color: renk.uyari, fontFamily: font.kalin, fontSize: 14, textAlign: 'center', paddingBottom: 6 },
});
