import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Konum } from '../lib/api';
import { useOturum } from '../oturum';
import { font, renk } from '../tema';
import { BOLGELER, type Bolge } from '../veri/bolgeler';
import { ilAdi } from '../veri/iller';
import { ILCELER } from '../veri/ilceler';
import { SehirSecici } from './sehir-secici';
import { Aciklama, Cip, Cipler, Dugme, Ekran, Etiket } from './temel';

/** Listelerin konum filtresi. Profildeki çalışma bölgesini değiştirmez; son seçim hatırlanır. */
export function useKonum() {
  const { profil } = useOturum();
  const anahtar = `konum:${profil!.id}`;
  const [konum, setKonum] = useState<Konum>({ tumu: false, il: profil!.il, ilceler: [] });

  useEffect(() => {
    AsyncStorage.getItem(anahtar)
      .then((x) => x && setKonum(JSON.parse(x)))
      .catch(() => {});
  }, [anahtar]);

  const degistir = (yeni: Konum) => {
    setKonum(yeni);
    void AsyncStorage.setItem(anahtar, JSON.stringify(yeni));
  };
  return [konum, degistir] as const;
}

export const konumAdi = (k: Konum) => {
  if (k.bolge) return `${k.bolge} bölgesi`;
  if (k.tumu) return 'Tüm Türkiye';
  const ilce = k.ilceler.length === 0 ? 'tüm ilçeler' : k.ilceler.length < 3 ? k.ilceler.join(', ') : `${k.ilceler.length} ilçe`;
  return `${ilAdi(k.il)} · ${ilce}`;
};

export function KonumFiltre({ konum, onDegis }: { konum: Konum; onDegis: (k: Konum) => void }) {
  const [taslak, setTaslak] = useState<Konum | null>(null);
  const ilceSec = (ad: string) =>
    setTaslak((t) => t && { ...t, ilceler: t.ilceler.includes(ad) ? t.ilceler.filter((x) => x !== ad) : [...t.ilceler, ad] });

  return (
    <>
      <Pressable style={s.dugme} onPress={() => setTaslak(konum)} accessibilityRole="button" accessibilityLabel="Konumu değiştir">
        <Text style={s.yazi}>{konumAdi(konum)} ▾</Text>
      </Pressable>
      <Modal visible={taslak !== null} animationType="slide" onRequestClose={() => setTaslak(null)}>
        {taslak ? (
          <SafeAreaProvider>
            <Ekran
              baslik="Konum"
              alt={
                <>
                  <Aciklama>Sadece listeyi değiştirir. Profilindeki şehir aynı kalır.</Aciklama>
                  <Dugme
                    yazi="Uygula"
                    onPress={() => {
                      onDegis(taslak);
                      setTaslak(null);
                    }}
                  />
                  <Dugme ikincil yazi="Vazgeç" onPress={() => setTaslak(null)} />
                </>
              }>
              <Cipler>
                <Cip yazi="Tüm Türkiye" secili={taslak.tumu} onPress={() => setTaslak({ ...taslak, tumu: !taslak.tumu, bolge: undefined })} />
              </Cipler>
              <Etiket>Coğrafi bölge</Etiket>
              <Cipler>
                {(Object.keys(BOLGELER) as Bolge[]).map((b) => (
                  <Cip key={b} yazi={b} secili={taslak.bolge === b} onPress={() => setTaslak({ ...taslak, tumu: false, bolge: taslak.bolge === b ? undefined : b })} />
                ))}
              </Cipler>
              {taslak.tumu || taslak.bolge ? null : (
                <>
                  <SehirSecici etiket="İl" il={taslak.il} onSec={(il) => setTaslak({ tumu: false, il, ilceler: [] })} />
                  <Etiket>İlçe (birden fazla seçebilirsin)</Etiket>
                  <Cipler>
                    <Cip yazi="Tümü" secili={taslak.ilceler.length === 0} onPress={() => setTaslak({ ...taslak, ilceler: [] })} />
                    {ILCELER[taslak.il - 1].map((ad) => (
                      <Cip key={ad} yazi={ad} secili={taslak.ilceler.includes(ad)} onPress={() => ilceSec(ad)} />
                    ))}
                  </Cipler>
                </>
              )}
            </Ekran>
          </SafeAreaProvider>
        ) : null}
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  dugme: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: 999,
    backgroundColor: renk.kart,
    paddingHorizontal: 14,
  },
  yazi: { fontFamily: font.orta, fontSize: 14, color: renk.yazi },
});
