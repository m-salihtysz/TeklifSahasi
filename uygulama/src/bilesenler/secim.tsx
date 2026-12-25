import { Cip, Cipler } from './temel';

/** Birden fazla seçilebilen düğme grubu. */
export function CokluSecim({ liste, secili, onDegis }: { liste: string[]; secili: string[]; onDegis: (yeni: string[]) => void }) {
  return (
    <Cipler>
      {liste.map((x) => (
        <Cip key={x} yazi={x} secili={secili.includes(x)} onPress={() => onDegis(secili.includes(x) ? secili.filter((y) => y !== x) : [...secili, x])} />
      ))}
    </Cipler>
  );
}

/** Tek seçim; seçiliye tekrar dokunmak kaldırır. */
export function TekSecim<T extends string>({ secenekler, secili, onSec }: { secenekler: Record<T, string>; secili: T | null; onSec: (x: T | null) => void }) {
  return (
    <Cipler>
      {(Object.keys(secenekler) as T[]).map((k) => (
        <Cip key={k} yazi={secenekler[k]} secili={secili === k} onPress={() => onSec(secili === k ? null : k)} />
      ))}
    </Cipler>
  );
}
