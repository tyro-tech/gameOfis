// Alt süreci koşturup stdout + stderr'i bir log dosyasına yazar; dönüşte log diske tamamen boşalmıştır.
// Neden: `exit` olayı stdout'un son parçaları log akışına (ve diske) yazılmadan gelebilir; hemen okunan log son satırı
// (ör. balance.mjs `ERR []`) kaçırır → balance-gate sahte "HATA ERR yok" verirdi. Ayrıca iki kaynak tek akışa
// `pipe()` ile bağlanınca önce biten kaynak akışı kapatır, geç gelen yazma "write after end" olurdu.
// Sıra: çocuk `close` (stdio akışları bitti) → log akışını kapat → `close` (dosya tanıtıcısı kapandı) → oku.
import { spawn } from 'node:child_process';
import { createWriteStream, readFileSync } from 'node:fs';

/**
 * @param {string} cmd
 * @param {string[]} args
 * @param {import('node:child_process').SpawnOptions} opts
 * @param {string} log log dosyası yolu (üzerine yazılır)
 * @returns {Promise<{ code: number | null, text: string }>} çıkış kodu (sinyalle bittiyse null) + logun tamamı
 */
export async function runLogged(cmd, args, opts, log) {
  const out = createWriteStream(log);
  const code = await new Promise((res, rej) => {
    const ch = spawn(cmd, args, { ...opts, stdio: ['ignore', 'pipe', 'pipe'] });
    ch.stdout.pipe(out, { end: false });
    ch.stderr.pipe(out, { end: false });
    ch.on('error', rej);
    ch.on('close', (c) => res(c));
  });
  await new Promise((res, rej) => {
    out.on('error', rej);
    out.end(res);
  });
  if (!out.closed) await new Promise((res) => out.once('close', res));
  return { code, text: readFileSync(log, 'utf8') };
}
