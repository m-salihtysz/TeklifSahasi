import type { Session } from '@supabase/supabase-js';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { bildirimiKaldir } from './lib/anlik-bildirim';
import type { Profil, YeniProfil } from './lib/profil';
import { supabase } from './lib/supabase';
import { onbellek } from './lib/veri';

type Deger = {
  yukleniyor: boolean;
  /** Profil okunamadıysa true: kayıtlı kullanıcıya yanlışlıkla kayıt ekranı gösterilmesin. */
  okunamadi: boolean;
  oturum: Session | null;
  profil: Profil | null;
  tekrarDene: () => void;
  profilKaydet: (p: YeniProfil) => Promise<void>;
  profilGuncelle: (degisen: Partial<Profil>) => Promise<void>;
  cikis: () => Promise<void>;
};

const Baglam = createContext<Deger | null>(null);

export function OturumSaglayici({ children }: { children: ReactNode }) {
  // undefined: henüz bilinmiyor
  const [oturum, setOturum] = useState<Session | null | undefined>(undefined);
  const [sonuc, setSonuc] = useState<{ kim: string; profil: Profil | null; hata: boolean } | null>(null);
  const [deneme, setDeneme] = useState(0);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_olay, yeni) => setOturum(yeni));
    return () => data.subscription.unsubscribe();
  }, []);

  const kim = oturum?.user.id;

  useEffect(() => {
    if (!kim) return;
    let iptal = false;
    supabase
      .rpc('benim_profilim')
      .maybeSingle()
      .then(({ data, error }) => {
        if (!iptal) setSonuc({ kim, profil: data as Profil | null, hata: Boolean(error) });
      });
    return () => {
      iptal = true;
    };
  }, [kim, deneme]);

  const guncel = sonuc && sonuc.kim === kim ? sonuc : null;

  const oku = useCallback(async (kimin: string) => {
    const { data, error } = await supabase.rpc('benim_profilim').single();
    if (error) throw error;
    setSonuc({ kim: kimin, profil: data as Profil, hata: false });
  }, []);

  const tekrarDene = useCallback(() => {
    setSonuc(null);
    setDeneme((n) => n + 1);
  }, []);

  const profilKaydet = useCallback(
    async (p: YeniProfil) => {
      if (!kim) throw new Error('Oturum yok');
      const { error } = await supabase.from('profiller').insert(p);
      if (error) throw error;
      await oku(kim);
    },
    [kim, oku],
  );

  const profilGuncelle = useCallback(
    async (degisen: Partial<Profil>) => {
      if (!kim || !guncel?.profil) throw new Error('Oturum yok');
      const { error } = await supabase.from('profiller').update(degisen).eq('id', guncel.profil.id);
      if (error) throw error;
      await oku(kim);
    },
    [kim, guncel, oku],
  );

  const cikis = useCallback(async () => {
    await bildirimiKaldir().catch(() => {});
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
    setSonuc(null);
    onbellek.clear();
  }, []);

  return (
    <Baglam.Provider
      value={{
        yukleniyor: oturum === undefined || (Boolean(kim) && !guncel),
        okunamadi: Boolean(guncel?.hata),
        oturum: oturum ?? null,
        profil: guncel?.profil ?? null,
        tekrarDene,
        profilKaydet,
        profilGuncelle,
        cikis,
      }}>
      {children}
    </Baglam.Provider>
  );
}

export function useOturum(): Deger {
  const d = useContext(Baglam);
  if (!d) throw new Error('OturumSaglayici eksik');
  return d;
}
