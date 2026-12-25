import { router } from 'expo-router';

import { Aciklama, Baslik, Cipler, Dugme, Durum, Ekran, HataYazisi, Kart, Rozet, Satir, Yanyana } from '../bilesenler/temel';
import { AskiUyarisi } from '../bilesenler/aski';
import { UstSimgeler } from '../bilesenler/ust-simgeler';
import { projelerimGetir, taslaklarGetir, taslakSil } from '../lib/api';
import { gunSonra } from '../lib/bicim';
import { onayIste } from '../lib/cihaz';
import { useIslem, useVeri } from '../lib/veri';
import { useOturum } from '../oturum';
import { ilAdi } from '../veri/iller';

export function FirmaProjeler() {
  const { profil } = useOturum();
  const sorgu = useVeri(['projelerim'], () => projelerimGetir(profil!.id));
  const taslaklar = useVeri(['taslaklar'], taslaklarGetir);
  const islem = useIslem();

  async function sil(id: string) {
    if (await onayIste('Taslak silinsin mi?', 'Geri alınamaz.', 'Sil')) await islem.calistir(() => taslakSil(id));
  }

  return (
    <Ekran sekmede baslik="Projelerim" altBaslik={profil!.ad} sag={<UstSimgeler />} alt={<Dugme yazi="+ Yeni iş aç" onPress={() => router.push('/yeni-is')} />}>
      <Durum sorgu={sorgu} bos="Henüz iş açmadın. Aşağıdaki düğmeyle ilk işini aç; usta ve malzemecilerden teklif gelsin." />
      <AskiUyarisi />
      <HataYazisi mesaj={islem.hata} />
      {taslaklar.data?.map((t) => (
        <Kart key={t.id}>
          <Satir
            sol={
              <>
                <Baslik>{t.veri.proje.ad}</Baslik>
                <Aciklama>{t.veri.kalemler.map((k) => k.meslek).join(', ') || 'İş seçilmedi'}</Aciklama>
              </>
            }
            sag={<Rozet yazi="Taslak" />}
          />
          <Yanyana>
            <Dugme ikincil yazi="Devam et" onPress={() => router.push({ pathname: '/yeni-is', params: { taslak: t.id } })} />
            <Dugme ikincil yazi="Taslağı sil" onPress={() => void sil(t.id)} />
          </Yanyana>
        </Kart>
      ))}
      {sorgu.data?.map((p) => {
        const teklif = p.kalemler.reduce((n, k) => n + k.teklifler.filter((t) => t.durum === 'gonderildi').length, 0);
        const suresiDoldu = p.durum === 'acik' && p.son_teklif < gunSonra(0);
        return (
          <Kart key={p.id} onPress={() => router.push({ pathname: '/proje/[id]', params: { id: p.id } })}>
            <Satir
              sol={
                <>
                  <Baslik>{p.ad}</Baslik>
                  <Aciklama>{[p.ilce, ilAdi(p.il), p.daire && `${p.daire} daire`].filter(Boolean).join(' · ')}</Aciklama>
                </>
              }
              sag={
                <Rozet
                  yazi={p.durum === 'kapali' ? 'Kapandı' : teklif ? `${teklif} teklif` : suresiDoldu ? 'Süre doldu' : 'Teklife açık'}
                  ton={p.durum === 'acik' && teklif ? 'onay' : suresiDoldu ? 'uyari' : 'sade'}
                />
              }
            />
            <Cipler>
              {p.kalemler.map((k) => (
                <Rozet key={k.id} yazi={k.meslek} />
              ))}
            </Cipler>
          </Kart>
        );
      })}
    </Ekran>
  );
}
