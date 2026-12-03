import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { runLogged } from './run-logged.mjs';

const dir = mkdtempSync(path.join(os.tmpdir(), 'run-logged-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

// balance.mjs gibi: uzun tablo, en sonda `ERR []`, doğal çıkış (process.exit yok: macOS'ta boru çıktısı asenkron,
// exit çocuğun kendi çıktısını keser). Eski kod (`exit` olayında hemen oku) 32 paralel koşuda ara sıra son satırı
// kaçırıyordu (balance-gate sahte "HATA ERR yok").
const CHILD = `for (let i = 0; i < 3000; i++) console.log('satir ' + i + ' ' + 'y'.repeat(60));
console.error('uyarı stderr');
console.log('ERR []');`;

describe('runLogged (balance-gate log yarışı)', () => {
  it('çıkıştan hemen sonra okunan log son satırı içerir (yük altında 32 paralel koşu)', async () => {
    const runs = await Promise.all(
      Array.from({ length: 32 }, (_, i) =>
        runLogged(process.execPath, ['-e', CHILD], {}, path.join(dir, `r${i}.log`)),
      ),
    );
    for (const [i, r] of runs.entries()) {
      expect(r.code, `#${i}`).toBe(0);
      expect(r.text, `#${i}`).toMatch(/^ERR \[\]$/m);
      expect(r.text, `#${i}`).toContain('uyarı stderr');
      expect(r.text.split('\n').filter((l) => l.startsWith('satir ')).length, `#${i}`).toBe(3000);
    }
  });
  it('sıfır olmayan çıkış kodu ve stderr korunur', async () => {
    const r = await runLogged(
      process.execPath,
      ['-e', "console.error('patladı'); process.exitCode = 3"],
      {},
      path.join(dir, 'fail.log'),
    );
    expect(r.code).toBe(3);
    expect(r.text).toContain('patladı');
  });
});
