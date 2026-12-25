import { QueryClient, useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { hataMesaji } from './hata';

export const onbellek = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 10_000 } } });

/** Sunucudan okuma; ekrana her dönüşte yenilenir. */
export function useVeri<T>(anahtar: unknown[], getir: () => Promise<T>, secenek?: { aralik?: number }) {
  const sorgu = useQuery({ queryKey: anahtar, queryFn: getir, refetchInterval: secenek?.aralik });
  const ilk = useRef(true);
  const { refetch } = sorgu;
  useFocusEffect(
    useCallback(() => {
      if (ilk.current) ilk.current = false;
      else void refetch();
    }, [refetch]),
  );
  return sorgu;
}

/** Sunucuya yazma: çift dokunmayı engeller, hatayı Türkçe gösterir, başarıda listeleri tazeler. */
export function useIslem() {
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const suren = useRef(false);

  const calistir = useCallback(async (is: () => Promise<unknown>) => {
    if (suren.current) return false;
    suren.current = true;
    setBekliyor(true);
    setHata(null);
    try {
      await is();
      await onbellek.invalidateQueries();
      return true;
    } catch (e) {
      setHata(hataMesaji(e));
      return false;
    } finally {
      suren.current = false;
      setBekliyor(false);
    }
  }, []);

  return { bekliyor, hata, setHata, calistir };
}
