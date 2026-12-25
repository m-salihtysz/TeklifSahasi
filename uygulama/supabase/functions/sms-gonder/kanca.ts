/** Supabase "Send SMS" kancasının imzasını doğrular ve kodu Netgsm ile gönderir. */

const base64 = (x: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(x)));

/** Standard Webhooks imzası: HMAC-SHA256("kimlik.zaman.govde"). */
export async function imzaGecerli(gizli: string, basliklar: Headers, govde: string, simdi = Date.now()) {
  const kimlik = basliklar.get('webhook-id');
  const zaman = basliklar.get('webhook-timestamp');
  const imzalar = basliklar.get('webhook-signature');
  if (!kimlik || !zaman || !imzalar || !(Math.abs(simdi / 1000 - Number(zaman)) <= 300)) return false;
  const ham = Uint8Array.from(atob(gizli.replace(/^v1,/, '').replace(/^whsec_/, '')), (c) => c.charCodeAt(0));
  const anahtar = await crypto.subtle.importKey('raw', ham, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const beklenen = base64(await crypto.subtle.sign('HMAC', anahtar, new TextEncoder().encode(`${kimlik}.${zaman}.${govde}`)));
  return imzalar.split(' ').some((x) => x.split(',')[1] === beklenen);
}

type Ayar = { gizli: string; kullanici: string; sifre: string; baslik: string; adres?: string };

export async function smsKancasi(istek: Request, ayar: Ayar, gonder: typeof fetch = fetch): Promise<Response> {
  const govde = await istek.text();
  const yanit = (durum: number, mesaj?: string) =>
    new Response(JSON.stringify(mesaj ? { error: { http_code: durum, message: mesaj } } : {}), { status: durum, headers: { 'content-type': 'application/json' } });
  if (!(await imzaGecerli(ayar.gizli, istek.headers, govde))) return yanit(401, 'imza gecersiz');

  const { user, sms } = JSON.parse(govde) as { user: { phone: string }; sms: { otp: string } };
  // Yalnızca Türkiye cep numarası: yurt dışı numaralarla SMS faturası şişirilmesin.
  const numara = user.phone.replace(/\D/g, '').match(/^90(5\d{9})$/)?.[1];
  if (!numara) return yanit(400, 'yalnizca Turkiye cep numarasi');

  const r = await gonder(ayar.adres ?? 'https://api.netgsm.com.tr/sms/rest/v2/otp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Basic ${btoa(`${ayar.kullanici}:${ayar.sifre}`)}` },
    body: JSON.stringify({ msgheader: ayar.baslik, msg: `TeklifSahasi giris kodunuz: ${sms.otp}`, no: numara }),
  });
  const sonuc = (await r.json().catch(() => null)) as { code?: string } | null;
  return r.ok && sonuc?.code === '00' ? yanit(200) : yanit(502, 'sms gonderilemedi');
}
