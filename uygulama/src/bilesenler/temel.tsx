import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { Children, type ComponentProps, type ReactNode, useRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { font, renk } from '../tema';

type EkranProps = {
  baslik?: string;
  altBaslik?: string;
  geri?: boolean;
  sag?: ReactNode;
  alt?: ReactNode;
  /** Alt menülü ekranlarda alttaki güvenli boşluğu menü bırakır. */
  sekmede?: boolean;
  /** Sohbet gibi ekranlarda en alttaki içeriği gösterir. */
  sonaKaydir?: boolean;
  children: ReactNode;
};

/** Her ekranın iskeleti: beyaz üst alan, kaydırılan içerik, altta sabit düğmeler. */
export function Ekran({ baslik, altBaslik, geri, sag, alt, sekmede, sonaKaydir, children }: EkranProps) {
  const kaydirma = useRef<ScrollViewInstance>(null);
  return (
    <SafeAreaView style={s.ekran} edges={sekmede ? ['top'] : ['top', 'bottom']}>
      <KeyboardAvoidingView style={s.esnek} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        {baslik ? (
          <View style={s.ust}>
            {geri ? (
              <Pressable style={s.geri} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityRole="button" accessibilityLabel="Geri">
                <Feather name="chevron-left" size={22} color={renk.yazi} />
              </Pressable>
            ) : null}
            <View style={s.esnek}>
              <Text style={s.baslik} accessibilityRole="header" numberOfLines={2}>{baslik}</Text>
              {altBaslik ? <Text style={s.soluk} numberOfLines={2}>{altBaslik}</Text> : null}
            </View>
            {sag}
          </View>
        ) : null}
        <ScrollView
          ref={kaydirma}
          style={s.esnek}
          contentContainerStyle={s.icerik}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={sonaKaydir ? () => kaydirma.current?.scrollToEnd({ animated: false }) : undefined}>
          {children}
        </ScrollView>
        {alt ? <View style={s.alt}>{alt}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type DugmeProps = { yazi: string; onPress: () => void; ikincil?: boolean; bekliyor?: boolean; pasif?: boolean };

export function Dugme({ yazi, onPress, ikincil, bekliyor, pasif }: DugmeProps) {
  const kapali = pasif || bekliyor;
  return (
    <Pressable
      onPress={onPress}
      disabled={kapali}
      accessibilityRole="button"
      accessibilityState={{ disabled: kapali, busy: bekliyor }}
      style={({ pressed }) => [s.dugme, ikincil ? s.ikincil : s.birincil, (pressed || kapali) && s.soluklastir]}>
      {bekliyor ? (
        <ActivityIndicator color={ikincil ? renk.ana : renk.kart} />
      ) : (
        <Text style={[s.dugmeYazi, { color: ikincil ? renk.yazi : renk.kart }]}>{yazi}</Text>
      )}
    </Pressable>
  );
}

export function Alan({ etiket, ...p }: TextInputProps & { etiket: string }) {
  return (
    <View style={s.alan}>
      <Text style={s.etiket}>{etiket}</Text>
      <TextInput style={[s.girdi, p.multiline && s.cokSatir]} accessibilityLabel={etiket} placeholderTextColor={renk.ipucu} {...p} />
    </View>
  );
}

export function Cip({ yazi, secili, onPress }: { yazi: string; secili: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: secili }}
      aria-checked={secili}
      style={[s.cip, secili && s.cipSecili]}>
      <Text style={[s.cipYazi, secili && { color: renk.anaKoyu }]}>{yazi}</Text>
    </Pressable>
  );
}

export const Cipler = ({ children }: { children: ReactNode }) => <View style={s.cipler}>{children}</View>;
export const Etiket = ({ children }: { children: ReactNode }) => <Text style={s.etiket}>{children}</Text>;
export const Aciklama = ({ children }: { children: ReactNode }) => <Text style={s.soluk}>{children}</Text>;

export function HataYazisi({ mesaj }: { mesaj: string | null }) {
  if (!mesaj) return null;
  return (
    <Text style={s.hata} accessibilityRole="alert" accessibilityLiveRegion="polite">
      {mesaj}
    </Text>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  esnek: { flex: 1 },
  ust: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: renk.kart,
    borderBottomWidth: 1,
    borderBottomColor: renk.cizgi,
  },
  geri: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: renk.cizgi,
    alignItems: 'center',
    justifyContent: 'center',
  },
  baslik: { fontFamily: font.baslik, fontSize: 26, color: renk.yazi },
  icerik: { padding: 20, gap: 12 },
  alt: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 8 },
  dugme: { minHeight: 52, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  birincil: { backgroundColor: renk.ana, borderColor: renk.ana },
  ikincil: { backgroundColor: renk.kart, borderColor: renk.cizgi },
  soluklastir: { opacity: 0.6 },
  dugmeYazi: { fontFamily: font.kalin, fontSize: 16, textAlign: 'center' },
  alan: { gap: 4 },
  etiket: { fontFamily: font.orta, fontSize: 13, color: renk.soluk },
  girdi: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: 12,
    backgroundColor: renk.kart,
    paddingHorizontal: 14,
    fontFamily: font.normal,
    fontSize: 17,
    color: renk.yazi,
  },
  cokSatir: { minHeight: 110, paddingVertical: 12, textAlignVertical: 'top' },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cip: {
    minHeight: 44,
    maxWidth: '100%',
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: renk.cizgi,
    backgroundColor: renk.kart,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  cipSecili: { backgroundColor: renk.secili, borderColor: renk.ana },
  cipYazi: { fontFamily: font.orta, fontSize: 15, color: renk.yazi },
  soluk: { fontFamily: font.normal, fontSize: 15, color: renk.soluk, lineHeight: 21 },
  hata: { fontFamily: font.orta, fontSize: 15, color: renk.hata },
});

export function Kart({ children, onPress, secili }: { children: ReactNode; onPress?: () => void; secili?: boolean }) {
  const stil = [k.kart, secili && k.secili];
  if (!onPress) return <View style={stil}>{children}</View>;
  return (
    <Pressable style={({ pressed }) => [...stil, pressed && { opacity: 0.7 }]} onPress={onPress} accessibilityRole="button">
      {children}
    </Pressable>
  );
}

export function Satir({ sol, sag }: { sol: ReactNode; sag?: ReactNode }) {
  return (
    <View style={k.satir}>
      <View style={{ flex: 1 }}>{sol}</View>
      {sag ? <View style={k.sag}>{sag}</View> : null}
    </View>
  );
}

/** Başında simge ya da fotoğraf olan başlık bloğu. */
export function Bas({ simge, children }: { simge: ReactNode; children: ReactNode }) {
  return (
    <View style={k.bas}>
      {simge}
      <View style={{ flex: 1, gap: 2 }}>{children}</View>
    </View>
  );
}

/** İkinci derecedeki işler için düğme yerine yazı. */
export function Baglanti({ yazi, onPress, tehlike }: { yazi: string; onPress: () => void; tehlike?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [k.baglanti, pressed && { opacity: 0.6 }]}>
      <Text style={[k.baglantiYazi, tehlike && { color: renk.hata }]}>{yazi}</Text>
    </Pressable>
  );
}

export const Baglantilar = ({ children }: { children: ReactNode }) => <View style={k.baglantilar}>{children}</View>;

/** Menü satırı: solda yazı, sağda ok. */
export function MenuSatiri({ yazi, onPress }: { yazi: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [k.menu, pressed && { opacity: 0.6 }]}>
      <Text style={[k.yazi, { flex: 1, fontSize: 16 }]}>{yazi}</Text>
      <Feather name="chevron-right" size={20} color={renk.soluk} />
    </Pressable>
  );
}

/** Yan yana eşit genişlikte düğmeler. */
export function Yanyana({ children }: { children: ReactNode }) {
  return <View style={k.yanyana}>{Children.map(children, (c) => (c ? <View style={{ flex: 1 }}>{c}</View> : null))}</View>;
}

export const Baslik = ({ children }: { children: ReactNode }) => <Text style={k.baslik}>{children}</Text>;
export const Yazi = ({ children }: { children: ReactNode }) => <Text style={k.yazi}>{children}</Text>;
export const Buyuk = ({ children }: { children: ReactNode }) => <Text style={k.buyuk}>{children}</Text>;

const TONLAR = {
  sade: { backgroundColor: renk.zemin, color: renk.yazi },
  uyari: { backgroundColor: renk.uyariZemin, color: renk.uyari },
  onay: { backgroundColor: '#E3F1E9', color: '#1D6B45' },
};

export function Rozet({ yazi, ton = 'sade' }: { yazi: string; ton?: keyof typeof TONLAR }) {
  return <Text style={[k.rozet, TONLAR[ton]]}>{yazi}</Text>;
}

export function Onay({ yazi, secili, onDegis }: { yazi: string; secili: boolean; onDegis: (x: boolean) => void }) {
  return (
    <Pressable
      style={k.onay}
      onPress={() => onDegis(!secili)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: secili }}
      aria-checked={secili}
      accessibilityLabel={yazi}>
      <Feather name={secili ? 'check-square' : 'square'} size={24} color={renk.ana} />
      <Text style={[k.yazi, { flex: 1 }]}>{yazi}</Text>
    </Pressable>
  );
}

export function SimgeDugme({ simge, etiket, onPress, sayac }: { simge: ComponentProps<typeof Feather>['name']; etiket: string; onPress: () => void; sayac?: number }) {
  return (
    <Pressable style={s.geri} onPress={onPress} accessibilityRole="button" accessibilityLabel={etiket}>
      <Feather name={simge} size={20} color={renk.yazi} />
      {sayac ? <Text style={k.sayac}>{sayac > 9 ? '9+' : sayac}</Text> : null}
    </Pressable>
  );
}

/** Liste ekranlarında yükleniyor / hata / boş durumları. */
export function Durum({ sorgu, bos }: { sorgu: { isPending: boolean; isError: boolean; error?: unknown; refetch: () => unknown; data?: unknown }; bos?: string }) {
  if (sorgu.isPending) return <ActivityIndicator color={renk.ana} style={{ marginTop: 24 }} />;
  // Tek kayıt istendi ama yok: silinmiş ya da artık görülemiyor.
  if (sorgu.isError && (sorgu.error as { code?: string } | null)?.code === 'PGRST116') return <Aciklama>Bu kayıt artık yok ya da kapandı.</Aciklama>;
  if (sorgu.isError) {
    return (
      <>
        <Aciklama>Bilgiler alınamadı. İnternet bağlantını kontrol et.</Aciklama>
        <Dugme ikincil yazi="Tekrar dene" onPress={() => void sorgu.refetch()} />
      </>
    );
  }
  return bos && Array.isArray(sorgu.data) && sorgu.data.length === 0 ? <Aciklama>{bos}</Aciklama> : null;
}

const k = StyleSheet.create({
  kart: { backgroundColor: renk.kart, borderColor: renk.cizgi, borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  secili: { borderColor: renk.ana, borderWidth: 2 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  // Uzun değer etiketi ezmesin diye sağ taraf daralabilir.
  sag: { flexShrink: 1, maxWidth: '65%', alignItems: 'flex-end' },
  yanyana: { flexDirection: 'row', gap: 8 },
  bas: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  baglanti: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  baglantiYazi: { fontFamily: font.kalin, fontSize: 15, color: renk.ana },
  baglantilar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16 },
  menu: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: renk.cizgi, backgroundColor: renk.kart },
  baslik: { fontFamily: font.kalin, fontSize: 17, color: renk.yazi },
  yazi: { fontFamily: font.normal, fontSize: 15, color: renk.yazi, lineHeight: 21 },
  buyuk: { fontFamily: font.baslik, fontSize: 30, color: renk.yazi },
  rozet: { alignSelf: 'flex-start', fontFamily: font.orta, fontSize: 13, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden' },
  onay: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  sayac: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: renk.hata,
    color: renk.kart,
    fontFamily: font.kalin,
    fontSize: 11,
    textAlign: 'center',
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
});
