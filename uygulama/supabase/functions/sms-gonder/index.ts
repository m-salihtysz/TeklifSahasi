// Kurulum: yayin/YAPILACAKLAR.md "SMS" bölümü.
import { smsKancasi } from './kanca.ts';

declare const Deno: { env: { get(ad: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void };

const gerekli = (ad: string) => {
  const x = Deno.env.get(ad);
  if (!x) throw new Error(`${ad} tanımlı değil`);
  return x;
};

Deno.serve((istek) =>
  smsKancasi(istek, {
    gizli: gerekli('SEND_SMS_HOOK_SECRET'),
    kullanici: gerekli('NETGSM_KULLANICI'),
    sifre: gerekli('NETGSM_SIFRE'),
    baslik: gerekli('NETGSM_BASLIK'),
  }),
);
