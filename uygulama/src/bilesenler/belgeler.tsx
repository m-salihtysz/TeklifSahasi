import { useState } from 'react';

import { belgeEkle, belgelerGetir, belgeSil, type Belge } from '../lib/api';
import { onayIste } from '../lib/cihaz';
import { belgeSec, depodanSil, dosyaAc, yukle } from '../lib/dosya';
import { useIslem, useVeri } from '../lib/veri';
import { useOturum } from '../oturum';
import { Aciklama, Cip, Cipler, Dugme, Etiket, HataYazisi, Kart, Yanyana } from './temel';

const TURLER = ['MYK belgesi', 'Ustalık belgesi', 'Vergi levhası', 'Diğer belge'];

/** İsteğe bağlı belge fotoğrafları. Uygulama belgeleri doğrulamaz. */
export function Belgeler({ profilId, benim }: { profilId: string; benim?: boolean }) {
  const { oturum } = useOturum();
  const sorgu = useVeri(['belgeler', profilId], () => belgelerGetir(profilId));
  const islem = useIslem();
  const [ekle, setEkle] = useState(false);

  async function yukleBelge(tur: string) {
    const dosya = (await belgeSec())?.[0];
    if (!dosya) return;
    const oldu = await islem.calistir(async () => {
      const yol = await yukle('belge', oturum!.user.id, dosya);
      try {
        await belgeEkle(tur, yol);
      } catch (e) {
        await depodanSil('belge', [yol]);
        throw e;
      }
    });
    if (oldu) setEkle(false);
  }

  async function sil(b: Belge) {
    if (!(await onayIste('Belge silinsin mi?', b.tur, 'Sil'))) return;
    await islem.calistir(async () => {
      await belgeSil(b.id);
      await depodanSil('belge', [b.yol]);
    });
  }

  if (!benim && !sorgu.data?.length) return null;
  return (
    <>
      <Etiket>Belgeler (uygulama doğrulamaz)</Etiket>
      <HataYazisi mesaj={islem.hata} />
      {sorgu.data?.map((b) =>
        benim ? (
          <Yanyana key={b.id}>
            <Dugme ikincil yazi={`${b.tur} · aç`} onPress={() => void islem.calistir(() => dosyaAc(b.yol, 'belge'))} />
            <Dugme ikincil yazi="Belgeyi sil" onPress={() => void sil(b)} />
          </Yanyana>
        ) : (
          <Dugme key={b.id} ikincil yazi={`${b.tur} · aç`} onPress={() => void islem.calistir(() => dosyaAc(b.yol, 'belge'))} />
        ),
      )}
      {benim ? (
        <>
          <Dugme ikincil yazi="+ Belge ekle" onPress={() => setEkle(!ekle)} bekliyor={islem.bekliyor} />
          {ekle ? (
            <Kart>
              <Aciklama>Belgeyi uygulamaya giren herkes görebilir. Kimlik numarası gibi bilgilerin üstünü kapat.</Aciklama>
              <Cipler>
                {TURLER.map((t) => (
                  <Cip key={t} yazi={t} secili={false} onPress={() => void yukleBelge(t)} />
                ))}
              </Cipler>
            </Kart>
          ) : null}
        </>
      ) : null}
    </>
  );
}
