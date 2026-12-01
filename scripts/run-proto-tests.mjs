#!/usr/bin/env node
// Prototip headless testlerini (legacy/prototype-v2/tests/v*t.js) sırayla çalıştırır.
// Geçme şartı: çıkış kodu 0 ve çıktıda tam olarak "ERR []" satırı.
// Kullanım: npm run proto:test [-- v3t v4t] [-- --no-retry] [-- --verbose]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const TESTS = ['v2t', 'v3t', 'v4t', 'v5t'];
const TIMEOUT_MS = 5 * 60 * 1000;
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../legacy/prototype-v2/tests');

const args = process.argv.slice(2);
const retry = !args.includes('--no-retry');
const verbose = args.includes('--verbose');
const picked = args.filter((a) => !a.startsWith('--'));
const unknown = picked.filter((t) => !TESTS.includes(t));
if (unknown.length) {
  console.error(`Bilinmeyen test: ${unknown.join(', ')} (geçerli: ${TESTS.join(', ')})`);
  process.exit(2);
}
const list = picked.length ? picked : TESTS;

function run(name) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(process.execPath, [`${name}.js`], { cwd: dir });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    const timer = setTimeout(() => child.kill('SIGKILL'), TIMEOUT_MS);
    child.on('close', (code) => {
      clearTimeout(timer);
      const errLine = out.split('\n').find((l) => l.startsWith('ERR '));
      const ok = code === 0 && errLine?.trim() === 'ERR []';
      resolve({ ok, code, out, errLine, secs: ((Date.now() - started) / 1000).toFixed(1) });
    });
  });
}

const summary = [];
for (const name of list) {
  let r = await run(name);
  let status = r.ok ? 'PASS' : 'FAIL';
  if (!r.ok && retry) {
    console.log(`… ${name} başarısız, bir kez tekrar deneniyor`);
    const r2 = await run(name);
    if (r2.ok) status = 'FLAKY';
    r = r2.ok ? r2 : r;
  }
  summary.push({ name, status, secs: r.secs });
  console.log(
    `${status.padEnd(5)} ${name} (${r.secs} sn)${status === 'FAIL' ? `  ${r.errLine ?? `çıkış kodu ${r.code}`}` : ''}`,
  );
  if (status === 'FAIL' || verbose) console.log(r.out.trim().split('\n').slice(-25).join('\n'));
}

const failed = summary.filter((s) => s.status === 'FAIL');
const flaky = summary.filter((s) => s.status === 'FLAKY');
console.log(
  `\n${summary.length - failed.length}/${summary.length} geçti` +
    (flaky.length ? `, kararsız: ${flaky.map((s) => s.name).join(', ')}` : ''),
);
process.exit(failed.length ? 1 : 0);
