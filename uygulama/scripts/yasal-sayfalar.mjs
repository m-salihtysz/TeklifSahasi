// Mağazaların istediği web adresleri için sayfaları üretir: npm run yasal
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const { surum, yayinci, metinler } = JSON.parse(readFileSync(new URL('../src/veri/yasal.json', import.meta.url), 'utf8'));
const klasor = new URL('../yayin/web/', import.meta.url);
mkdirSync(klasor, { recursive: true });

const kacir = (x) => x.replace(/\{\{(\w+)\}\}/g, (t, a) => yayinci[a] ?? t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const sayfa = (baslik, govde) => `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${baslik} · İnşaat</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:0 auto;padding:24px;line-height:1.55;color:#1E2430}h1{font-size:1.6rem}h2{font-size:1.1rem;margin-top:28px}</style>
</head><body><h1>${baslik}</h1>${govde}<p><small>Sürüm ${surum.split('-').reverse().join('.')}</small></p></body></html>
`;
const metin = (m) => m.bolumler.map((b) => `<h2>${kacir(b.baslik)}</h2>${b.maddeler.map((x) => `<p>${kacir(x)}</p>`).join('')}`).join('');

writeFileSync(new URL('gizlilik.html', klasor), sayfa(metinler.aydinlatma.baslik, metin(metinler.aydinlatma)));
writeFileSync(new URL('sartlar.html', klasor), sayfa(metinler.sartlar.baslik, metin(metinler.sartlar)));
writeFileSync(
  new URL('hesap-silme.html', klasor),
  sayfa(
    'Hesap ve veri silme',
    `<h2>Uygulamadan</h2><p>TeklifSahası uygulamasında Profil > Ayarlar (sağ üstteki dişli) > Hesabımı sil.</p>
<h2>Uygulama yoksa</h2><p>Kayıtlı telefon numaranızı yazarak <a href="mailto:${kacir(yayinci.eposta)}?subject=Hesap%20silme">${kacir(yayinci.eposta)}</a> adresine e-posta gönderin. Numaranın size ait olduğu doğrulandıktan sonra en geç 30 gün içinde silinir.</p>
<h2>Ne silinir</h2><p>Profil, telefon numarası, işler, teklifler, mesajlar, fotoğraf ve belgeler. Yedekler en geç 30 gün içinde silinir; şikayet kayıtları hesapla bağı koparılarak yasal süre boyunca saklanabilir.</p>`,
  ),
);
console.log('yayin/web/ hazır: gizlilik.html, sartlar.html, hesap-silme.html');
