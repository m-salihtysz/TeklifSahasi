import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Aciklama, Baslik, Cip, Cipler, Ekran, Yazi } from '../bilesenler/temel';
import { type MetinAdi, yasalMetin, yasalSurum } from '../lib/yasal';
import { tarih } from '../lib/bicim';

export default function Metin() {
  const { ad } = useLocalSearchParams<{ ad?: string }>();
  const [secili, setSecili] = useState<MetinAdi>(ad === 'sartlar' ? 'sartlar' : 'aydinlatma');
  const metin = yasalMetin(secili);
  return (
    <Ekran baslik={metin.baslik} altBaslik={`Sürüm ${tarih(yasalSurum)}`} geri>
      <Cipler>
        <Cip yazi="Aydınlatma metni" secili={secili === 'aydinlatma'} onPress={() => setSecili('aydinlatma')} />
        <Cip yazi="Kullanım şartları" secili={secili === 'sartlar'} onPress={() => setSecili('sartlar')} />
      </Cipler>
      {metin.bolumler.map((b) => (
        <Bolum key={b.baslik} baslik={b.baslik} maddeler={b.maddeler} />
      ))}
      <Aciklama>Bu metinler taslaktır; yayından önce yayıncı bilgileri doldurulup gözden geçirilmelidir.</Aciklama>
    </Ekran>
  );
}

function Bolum({ baslik, maddeler }: { baslik: string; maddeler: string[] }) {
  return (
    <>
      <Baslik>{baslik}</Baslik>
      {maddeler.map((m) => (
        <Yazi key={m}>{m}</Yazi>
      ))}
    </>
  );
}
