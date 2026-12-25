import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { font, renk } from '../tema';
import { ILLER, ilAdi } from '../veri/iller';
import { ilAra } from '../veri/il-ara';
import { Alan, Dugme, Etiket } from './temel';

/** Seçili şehri gösterir; dokununca aranabilir 81 il listesi açılır. */
export function SehirSecici({ il, onSec, etiket = 'Şehrin' }: { il: number | null; onSec: (plaka: number) => void; etiket?: string }) {
  const [acik, setAcik] = useState(false);
  const [arama, setArama] = useState('');
  const kapat = () => {
    setAcik(false);
    setArama('');
  };

  return (
    <View style={s.kutu}>
      <Etiket>{etiket}</Etiket>
      <Dugme ikincil yazi={il ? `${ilAdi(il)} · değiştir` : 'Şehir seç'} onPress={() => setAcik(true)} />
      <Modal visible={acik} animationType="slide" onRequestClose={kapat}>
        <SafeAreaProvider>
          <SafeAreaView style={s.pencere}>
            <View style={s.ust}>
              <Alan etiket={`İl ara (${ILLER.length} il)`} value={arama} onChangeText={setArama} autoCorrect={false} />
            </View>
            <FlatList
              data={ilAra(arama)}
              keyExtractor={(x) => String(x.plaka)}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={s.liste}
              ListEmptyComponent={<Text style={s.yazi}>Bu adla bir il yok.</Text>}
              renderItem={({ item }) => (
                <Pressable
                  style={[s.satir, item.plaka === il && s.seciliSatir]}
                  accessibilityRole="button"
                  onPress={() => {
                    onSec(item.plaka);
                    kapat();
                  }}>
                  <Text style={s.yazi}>{item.ad}</Text>
                </Pressable>
              )}
            />
            <View style={s.alt}>
              <Dugme ikincil yazi="Vazgeç" onPress={kapat} />
            </View>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { gap: 4 },
  pencere: { flex: 1, backgroundColor: renk.zemin },
  ust: { padding: 20, paddingBottom: 8 },
  liste: { paddingHorizontal: 20, gap: 6 },
  satir: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: 10,
    backgroundColor: renk.kart,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  seciliSatir: { backgroundColor: renk.secili, borderColor: renk.ana },
  yazi: { fontFamily: font.normal, fontSize: 16, color: renk.yazi },
  alt: { paddingHorizontal: 20, paddingVertical: 12 },
});
