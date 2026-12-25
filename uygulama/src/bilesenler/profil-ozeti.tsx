import { tarih } from '../lib/bicim';
import type { AcikProfil } from '../lib/profil';
import { ilAdi } from '../veri/iller';
import { MUSAIT, SEHIR_DISI } from '../veri/secenekler';
import { Harfler } from './simge';
import { Aciklama, Bas, Cipler, Kart, Rozet, Yazi } from './temel';

export function ProfilOzeti({ p }: { p: AcikProfil }) {
  const ekip = [p.usta_sayisi && `${p.usta_sayisi} usta`, p.kalfa_sayisi && `${p.kalfa_sayisi} kalfa`, p.cirak_sayisi && `${p.cirak_sayisi} çırak`].filter(Boolean);
  const musait = p.musait === 'tarih' && p.musait_tarih ? `${tarih(p.musait_tarih)} sonrası müsait` : p.musait ? (p.musait === 'hemen' ? 'Hemen müsait' : MUSAIT[p.musait]) : null;
  const satir = (ad: string, liste: string[]) => (liste.length ? <Aciklama>{`${ad}: ${liste.join(', ')}`}</Aciklama> : null);

  return (
    <Kart>
      <Bas simge={<Harfler ad={p.ad} foto={p.foto_yolu} />}>
        <Aciklama>
        {[[p.ilce, ilAdi(p.il)].filter(Boolean).join(', '), p.ekip_sayisi && `${p.ekip_sayisi} kişilik ekip`, p.deneyim_yili && `${p.deneyim_yili} yıl deneyim`, p.kurulus_yili && `Kuruluş ${p.kurulus_yili}`]
          .filter(Boolean)
          .join(' · ')}
        </Aciklama>
      </Bas>
      {p.askida ? <Rozet yazi="Hesap askıda" ton="uyari" /> : null}
      {musait ? <Rozet yazi={musait} ton={p.musait === 'dolu' ? 'uyari' : 'onay'} /> : null}
      {p.meslekler.length || p.faaliyet.length ? (
        <Cipler>
          {[...p.faaliyet, ...p.meslekler].map((m) => (
            <Rozet key={m} yazi={m} />
          ))}
        </Cipler>
      ) : null}
      {p.aciklama ? <Yazi>{p.aciklama}</Yazi> : null}
      {p.adres ? <Aciklama>Adres: {p.adres}</Aciklama> : null}
      {p.calisma_saatleri ? <Aciklama>Çalışma saatleri: {p.calisma_saatleri}</Aciklama> : null}
      {ekip.length ? <Aciklama>Ekip: {ekip.join(', ')}</Aciklama> : null}
      {satir('Çalıştığı ilçeler', p.ilceler)}
      {satir('Ayrıca', p.ek_iller.map(ilAdi))}
      {p.sehir_disi ? <Aciklama>Şehir dışı iş: {SEHIR_DISI[p.sehir_disi]}</Aciklama> : null}
      {p.markalar ? <Aciklama>Markalar: {p.markalar}</Aciklama> : null}
      {satir('Teslimat', p.teslimat)}
      {p.sartlar.length ? <Aciklama>{p.sartlar.join(' · ')}</Aciklama> : null}
      {satir('Kabul ettiği ödeme (bilgi)', p.odeme)}
    </Kart>
  );
}
