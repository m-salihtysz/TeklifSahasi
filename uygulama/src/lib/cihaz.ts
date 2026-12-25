import { Alert, Linking, Platform } from 'react-native';

/** "Emin misin?" sorusu; web'de tarayıcı penceresi kullanılır. */
export function onayIste(baslik: string, metin: string, evet = 'Evet'): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${baslik}\n${metin}`));
  return new Promise((coz) =>
    Alert.alert(baslik, metin, [
      { text: 'Vazgeç', style: 'cancel', onPress: () => coz(false) },
      { text: evet, style: 'destructive', onPress: () => coz(true) },
    ]),
  );
}

export const ara = (telefon: string) => void Linking.openURL(`tel:${telefon}`);
export const whatsapp = (telefon: string) => void Linking.openURL(`https://wa.me/${telefon.replace(/\D/g, '')}`);
