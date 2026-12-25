/** Türkiye cep numarasını +905XXXXXXXXX biçimine çevirir; geçersizse null döner. */
export function telefonDuzelt(girdi: string): string | null {
  if (/[^\d\s()+-]/.test(girdi)) return null;
  let r = girdi.replace(/\D/g, '');
  if (r.startsWith('0090')) r = r.slice(4);
  else if (r.length === 12 && r.startsWith('90')) r = r.slice(2);
  else if (r.length === 11 && r.startsWith('0')) r = r.slice(1);
  return /^5\d{9}$/.test(r) ? `+90${r}` : null;
}
