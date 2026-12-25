import { useOturum } from '../oturum';
import { Rozet } from './temel';

export function AskiUyarisi() {
  const { profil } = useOturum();
  return profil?.askida ? <Rozet ton="uyari" yazi="Hesabın askıda: iş açamaz, teklif veremez, mesaj atamazsın. Ayarlar > Sorun bildir ile ulaş." /> : null;
}
