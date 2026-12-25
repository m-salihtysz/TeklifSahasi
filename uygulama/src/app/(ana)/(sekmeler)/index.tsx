import { FirmaProjeler } from '../../../ekranlar/firma-projeler';
import { IsListesi } from '../../../ekranlar/is-listesi';
import { useOturum } from '../../../oturum';

export default function Ana() {
  const { profil } = useOturum();
  return profil!.tur === 'firma' ? <FirmaProjeler /> : <IsListesi />;
}
