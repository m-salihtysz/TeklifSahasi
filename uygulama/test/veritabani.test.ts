/**
 * @jest-environment node
 */
// Göçü gerçek bir PostgreSQL'de (PGlite) çalıştırıp yetki kurallarını dener.
import { execFileSync } from 'node:child_process';
import path from 'node:path';

test('herkes yalnızca kendi profilini görür ve değiştirir', () => {
  const cikti = execFileSync(process.execPath, [path.join(__dirname, 'yetki.mjs')], { encoding: 'utf8' });
  expect(cikti.trim()).toBe('TAMAM');
}, 60000);
