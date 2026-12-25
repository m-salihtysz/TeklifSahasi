import { USTA_MESLEKLERI } from '../veri/meslekler';
import { ekMeslekleriGetir } from './api';
import { useVeri } from './veri';

/** Hazır meslek listesi ve yöneticinin sonradan ekledikleri. Sunucuya ulaşılamazsa hazır liste yeter. */
export function useMeslekler() {
  const ek = useVeri(['ek-meslekler'], ekMeslekleriGetir).data ?? [];
  const gruplar = USTA_MESLEKLERI.map((g) => ({ grup: g.grup, liste: [...g.liste] }));
  for (const m of ek) {
    let g = gruplar.find((x) => x.grup === m.grup);
    if (!g) gruplar.push((g = { grup: m.grup, liste: [] }));
    if (!g.liste.includes(m.ad)) g.liste.push(m.ad);
  }
  return { gruplar, hepsi: gruplar.flatMap((g) => g.liste) };
}
