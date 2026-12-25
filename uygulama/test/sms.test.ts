/**
 * @jest-environment node
 */
import { createHmac } from 'node:crypto';

import { smsKancasi } from '../supabase/functions/sms-gonder/kanca';

const gizliHam = Buffer.from('sinama-gizli-anahtari');
const ayar = { gizli: `v1,whsec_${gizliHam.toString('base64')}`, kullanici: 'k', sifre: 's', baslik: 'INSAAT' };

function istek(telefon: string, imzaAnahtari = gizliHam, zaman = Math.floor(Date.now() / 1000)) {
  const govde = JSON.stringify({ user: { phone: telefon }, sms: { otp: '482913' } });
  const imza = createHmac('sha256', imzaAnahtari).update(`abc.${zaman}.${govde}`).digest('base64');
  return new Request('http://x', { method: 'POST', body: govde, headers: { 'webhook-id': 'abc', 'webhook-timestamp': String(zaman), 'webhook-signature': `v1,${imza}` } });
}

const netgsm = (code: string) => jest.fn(async () => new Response(JSON.stringify({ code })));

test('doğru imzayla kod Netgsm’e gider', async () => {
  const gonder = netgsm('00');
  expect((await smsKancasi(istek('905551112233'), ayar, gonder)).status).toBe(200);
  const [, secenek] = gonder.mock.calls[0] as unknown as [string, { body: string }];
  expect(JSON.parse(secenek.body)).toMatchObject({ no: '5551112233', msgheader: 'INSAAT' });
});

test('sahte imza, eski istek ve yabancı numara SMS göndermez', async () => {
  const gonder = netgsm('00');
  expect((await smsKancasi(istek('905551112233', Buffer.from('baska')), ayar, gonder)).status).toBe(401);
  expect((await smsKancasi(istek('905551112233', gizliHam, 1000), ayar, gonder)).status).toBe(401);
  expect((await smsKancasi(istek('4915112345678'), ayar, gonder)).status).toBe(400);
  expect(gonder).not.toHaveBeenCalled();
});

test('sağlayıcı hata verirse giriş başarılı sayılmaz', async () => {
  expect((await smsKancasi(istek('905551112233'), ayar, netgsm('30'))).status).toBe(502);
});
