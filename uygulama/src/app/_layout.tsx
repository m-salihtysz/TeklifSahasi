import { Barlow_400Regular, Barlow_600SemiBold, Barlow_700Bold, useFonts } from '@expo-google-fonts/barlow';
import { BarlowSemiCondensed_700Bold } from '@expo-google-fonts/barlow-semi-condensed';
import { QueryClientProvider } from '@tanstack/react-query';
import { type ErrorBoundaryProps, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BaglantiUyarisi } from '../bilesenler/baglanti';
import { Aciklama, Dugme, Ekran } from '../bilesenler/temel';
import { bildirimKur } from '../lib/anlik-bildirim';
import { sunucuAyarli } from '../lib/supabase';
import { onbellek } from '../lib/veri';
import { OturumSaglayici, useOturum } from '../oturum';

SplashScreen.preventAutoHideAsync();

export default function Kok() {
  const [fontHazir, fontHatasi] = useFonts({
    Barlow_400Regular,
    Barlow_600SemiBold,
    Barlow_700Bold,
    BarlowSemiCondensed_700Bold,
  });
  const hazir = fontHazir || Boolean(fontHatasi);

  useEffect(() => {
    if (hazir) SplashScreen.hideAsync();
  }, [hazir]);

  if (!hazir) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <BaglantiUyarisi />
      {sunucuAyarli ? (
        <QueryClientProvider client={onbellek}>
          <OturumSaglayici>
            <Yonlendirme />
          </OturumSaglayici>
        </QueryClientProvider>
      ) : (
        <Ekran baslik="Kurulum gerekli">
          <Aciklama>Sunucu adresi girilmemiş. uygulama/README.md dosyasındaki adımları izle.</Aciklama>
        </Ekran>
      )}
    </SafeAreaProvider>
  );
}

/** Beklenmeyen bir hatada uygulama kapanmak yerine bu ekran görünür. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaProvider>
      <Ekran baslik="Bir sorun oldu" alt={<Dugme yazi="Tekrar dene" onPress={() => void retry()} />}>
        <Aciklama>Bu ekran açılamadı. Tekrar dene; sürerse uygulamayı kapatıp aç.</Aciklama>
      </Ekran>
    </SafeAreaProvider>
  );
}

/** Hangi ekranların açılabileceğini oturum ve profil durumu belirler. */
function Yonlendirme() {
  const { yukleniyor, okunamadi, oturum, profil, tekrarDene, cikis } = useOturum();

  const profilId = profil?.id;
  useEffect(() => {
    if (!profilId) return;
    let kapat = () => {};
    // Bildirim kurulamazsa uygulama yine çalışır.
    bildirimKur()
      .then((k) => (kapat = k))
      .catch(() => {});
    return () => kapat();
  }, [profilId]);

  if (yukleniyor) return <Ekran>{null}</Ekran>;

  if (okunamadi) {
    return (
      <Ekran
        baslik="Bağlanılamadı"
        alt={
          <>
            <Dugme yazi="Tekrar dene" onPress={tekrarDene} />
            <Dugme ikincil yazi="Çıkış yap" onPress={() => void cikis()} />
          </>
        }>
        <Aciklama>Bilgilerin alınamadı. İnternet bağlantını kontrol et.</Aciklama>
      </Ekran>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={Boolean(profil)}>
        <Stack.Screen name="(ana)" />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(oturum) && !profil}>
        <Stack.Screen name="(kayit)" />
      </Stack.Protected>
      <Stack.Protected guard={!oturum}>
        <Stack.Screen name="(giris)" />
      </Stack.Protected>
      <Stack.Screen name="metin" />
    </Stack>
  );
}
