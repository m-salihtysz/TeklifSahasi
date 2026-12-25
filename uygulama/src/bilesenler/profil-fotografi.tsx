import { depodanSil, fotografSec, yukle } from '../lib/dosya';
import { useIslem } from '../lib/veri';
import { useOturum } from '../oturum';
import { Aciklama, Baglanti, Baglantilar, HataYazisi } from './temel';

export function ProfilFotografi() {
  const { profil, oturum, profilGuncelle } = useOturum();
  const islem = useIslem();
  const p = profil!;
  const usta = p.tur === 'usta';

  async function degistir() {
    const dosya = (await fotografSec(1))?.[0];
    if (!dosya) return;
    await islem.calistir(async () => {
      const yol = await yukle('isler', oturum!.user.id, dosya);
      await profilGuncelle({ foto_yolu: yol });
      if (p.foto_yolu) await depodanSil('isler', [p.foto_yolu]);
    });
  }

  async function kaldir() {
    await islem.calistir(async () => {
      await profilGuncelle({ foto_yolu: null });
      await depodanSil('isler', [p.foto_yolu!]);
    });
  }

  return (
    <>
      <HataYazisi mesaj={islem.hata} />
      {islem.bekliyor ? (
        <Aciklama>Fotoğraf yükleniyor…</Aciklama>
      ) : (
        <Baglantilar>
          <Baglanti
            yazi={p.foto_yolu ? (usta ? 'Profil fotoğrafını değiştir' : 'Logoyu değiştir') : usta ? '+ Profil fotoğrafı ekle' : '+ Logo ekle'}
            onPress={() => void degistir()}
          />
          {p.foto_yolu ? <Baglanti tehlike yazi={usta ? 'Profil fotoğrafını kaldır' : 'Logoyu kaldır'} onPress={() => void kaldir()} /> : null}
        </Baglantilar>
      )}
    </>
  );
}
