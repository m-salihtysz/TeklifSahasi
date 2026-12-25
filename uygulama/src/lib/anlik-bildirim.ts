import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { type Href, router } from 'expo-router';
import { Platform } from 'react-native';

import { supabase } from './supabase';

// Anlık bildirim yalnızca gerçek telefonda, kendi derlememizde ve EAS proje kimliği varken çalışır.
// (Expo Go Android'de uzak bildirimi desteklemiyor; kütüphane o yüzden gerektiğinde yüklenir.)
const projeKimligi = (): string | undefined => Constants.expoConfig?.extra?.eas?.projectId;
const uygun = () => Platform.OS !== 'web' && Constants.executionEnvironment !== 'storeClient' && Device.isDevice && Boolean(projeKimligi());

let kayitli: string | null = null;

/** İzin ister, telefonu hesaba bağlar ve bildirime dokununca ilgili ekranı açar. */
export async function bildirimKur(): Promise<() => void> {
  if (!uygun()) return () => {};
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const N = require('expo-notifications') as typeof import('expo-notifications');
  if (Platform.OS === 'android') await N.setNotificationChannelAsync('default', { name: 'Genel', importance: N.AndroidImportance.DEFAULT });
  let izin = await N.getPermissionsAsync();
  if (!izin.granted && izin.canAskAgain) izin = await N.requestPermissionsAsync();
  if (!izin.granted) return () => {};
  kayitli = (await N.getExpoPushTokenAsync({ projectId: projeKimligi()! })).data;
  await supabase.rpc('cihaz_kaydet', { p_token: kayitli });
  const dinleyici = N.addNotificationResponseReceivedListener((y) => {
    const yol = y.notification.request.content.data?.yol;
    if (typeof yol === 'string') router.push(yol as Href);
  });
  return () => dinleyici.remove();
}

/** Çıkışta bu telefona bildirim gelmesin. */
export async function bildirimiKaldir() {
  if (kayitli) await supabase.rpc('cihaz_sil', { p_token: kayitli });
  kayitli = null;
}
