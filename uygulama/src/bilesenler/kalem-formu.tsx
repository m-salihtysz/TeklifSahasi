import { type Mod, MOD_ADI } from '../lib/api';
import { sayiOku } from '../lib/bicim';
import { bosSatir, type KalemGirdi, type SatirGirdi } from '../lib/kalem-girdi';
import { BIRIMLER, type Birim, malzemeTuru, metrajSablonu } from '../veri/meslekler';
import { MeslekSimge } from './simge';
import { Aciklama, Alan, Baslik, Cip, Cipler, Dugme, Etiket, Kart, Satir, Yanyana } from './temel';

/** Bir iş kaleminin miktar, kapsam ve malzeme listesi. İş açmada ve düzenlemede kullanılır. */
export function KalemFormu({ kalem: k, onDegis }: { kalem: KalemGirdi; onDegis: (yeni: KalemGirdi) => void }) {
  const yaz = (degisen: Partial<KalemGirdi>) => onDegis({ ...k, ...degisen });
  const satirYaz = (i: number, degisen: Partial<SatirGirdi>) => yaz({ satirlar: k.satirlar.map((s, j) => (i === j ? { ...s, ...degisen } : s)) });
  const sablon = k.birim === 'm²' ? metrajSablonu(k.meslek, sayiOku(k.miktar) ?? 0) : null;

  return (
    <Kart>
      <Satir
        sol={
          <Cipler>
            <MeslekSimge meslek={k.meslek} />
            <Baslik>{k.meslek}</Baslik>
          </Cipler>
        }
      />
      {k.birim === 'götürü' ? null : (
        <Alan etiket={`${k.meslek} miktarı (${k.birim})`} value={k.miktar} onChangeText={(miktar) => yaz({ miktar })} keyboardType="decimal-pad" />
      )}
      <Cipler>
        {BIRIMLER.map((b) => (
          <Cip key={b} yazi={b} secili={k.birim === b} onPress={() => yaz({ birim: b as Birim })} />
        ))}
      </Cipler>
      {malzemeTuru(k.meslek) === 'Yalıtım' ? (
        <Alan etiket="Kalınlık (projeden)" value={k.kalinlik} onChangeText={(kalinlik) => yaz({ kalinlik })} placeholder="6 cm" maxLength={30} />
      ) : null}
      <Etiket>Ne isteniyor?</Etiket>
      <Cipler>
        {(Object.keys(MOD_ADI) as Mod[]).map((mod) => (
          <Cip key={mod} yazi={MOD_ADI[mod]} secili={k.mod === mod} onPress={() => yaz({ mod, satirlar: mod !== 'iscilik' && !k.satirlar.length ? [bosSatir()] : k.satirlar })} />
        ))}
      </Cipler>
      <Alan etiket="Açıklama (isteğe bağlı)" value={k.aciklama} onChangeText={(aciklama) => yaz({ aciklama })} maxLength={500} />

      {k.mod === 'iscilik' ? null : (
        <>
          <Etiket>Malzeme listesi</Etiket>
          {sablon ? (
            <>
              <Dugme ikincil yazi="Metraja göre doldur" onPress={() => yaz({ satirlar: sablon.map((s) => ({ ...s, miktar: String(s.miktar) })) })} />
              <Aciklama>Sarfiyat miktarları örnektir, ustanla kontrol et.</Aciklama>
            </>
          ) : null}
          {k.satirlar.map((s, i) => (
            <Kart key={i}>
              <Alan etiket="Malzeme adı" value={s.ad} onChangeText={(ad) => satirYaz(i, { ad })} maxLength={80} />
              <Yanyana>
                <Alan etiket="Miktar" value={s.miktar} onChangeText={(miktar) => satirYaz(i, { miktar })} keyboardType="decimal-pad" />
                <Alan etiket="Birim" value={s.birim} onChangeText={(birim) => satirYaz(i, { birim })} maxLength={12} />
              </Yanyana>
              <Dugme ikincil yazi="Satırı sil" onPress={() => yaz({ satirlar: k.satirlar.filter((_, j) => j !== i) })} />
            </Kart>
          ))}
          <Dugme ikincil yazi="+ Satır ekle" onPress={() => yaz({ satirlar: [...k.satirlar, bosSatir()] })} />
        </>
      )}
    </Kart>
  );
}
