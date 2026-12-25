import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anahtar = process.env.EXPO_PUBLIC_SUPABASE_KEY;

/** Sunucu adresi girilmemişse uygulama çökmek yerine kurulum ekranı gösterir. */
export const sunucuAyarli = Boolean(url && anahtar);

export const supabase = createClient(url || 'http://ayarlanmadi.invalid', anahtar || 'ayarlanmadi', {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

// Telefonda oturum yalnızca uygulama açıkken yenilenir.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (durum) => {
    if (durum === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
