#!/usr/bin/env node
// Hızlı kontrol: statik kademe + build, ardından istenen headless testler (tam check'in yerine küçük işlerde).
// Kullanım: npm run check:fast [-- zones hud2 ...]   (ad = game:test:<ad> betiği ya da game/tests/<ad>.mjs)
// Argüman yoksa yalnız statik kademe + build koşar. Tam kapı: npm run check (docs/engineering/checks.md).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

const STATIC_STEPS = [
  ['repo:naming', 'npm run repo:naming'],
  ['lint', 'npm run lint'],
  ['format:check', 'npm run format:check'],
  ['game:typecheck', 'npm run game:typecheck'],
  ['game:unit', 'npm run game:unit'],
  ['game:build', 'npm run game:build'],
];

/** Test adını komuta çözer: önce game:test:<ad> betiği, sonra game/tests/<ad>.mjs. */
export function resolveTest(name) {
  if (pkg.scripts?.[`game:test:${name}`]) return `npm run game:test:${name}`;
  const file = `game/tests/${name}.mjs`;
  if (existsSync(path.join(root, file))) return `node ${file}`;
  return null;
}

const names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const tests = names.map((n) => [`test:${n}`, resolveTest(n)]);
const unknown = names.filter((_, i) => !tests[i][1]);
if (unknown.length) {
  console.error(
    `Bilinmeyen test: ${unknown.join(', ')} (game:test:<ad> betiği ya da game/tests/<ad>.mjs olmalı)`,
  );
  process.exit(2);
}

const timings = [];
const t0 = Date.now();
for (const [label, cmd] of [...STATIC_STEPS, ...tests]) {
  console.log(`\n▶ ${label}  (${cmd})`);
  const s = Date.now();
  const r = spawnSync(cmd, { cwd: root, shell: true, stdio: 'inherit' });
  const sec = ((Date.now() - s) / 1000).toFixed(1);
  timings.push([label, sec, r.status === 0]);
  if (r.status !== 0) {
    console.error(`\n✖ ${label} kırmızı (${sec} sn)`);
    summary();
    process.exit(r.status ?? 1);
  }
  console.log(`✔ ${label} ${sec} sn`);
}
summary();
console.log('check:fast yeşil. Oyun akışı/saat/boss/kayıt değiştiyse tam: npm run check');

function summary() {
  console.log('\nAdım süreleri:');
  for (const [l, sec, ok] of timings) console.log(`  ${ok ? '✔' : '✖'} ${l.padEnd(16)} ${sec} sn`);
  console.log(`  toplam ${((Date.now() - t0) / 1000).toFixed(1)} sn`);
}
