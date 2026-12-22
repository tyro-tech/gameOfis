#!/usr/bin/env node
// Headless oyun testlerini CI'da parçalara böler (ci.yml matris). Liste kök package.json `game:test` satırından okunur:
// oraya eklenen test kendiliğinden bir parçaya düşer. Her testin üst süresi var (takılan test 60 dk'yı yemesin), düşen
// bir kez tekrar koşar (FLAKY yazar), bir test düşse de kalanlar koşar.
// Kullanım: node scripts/ci-game-tests.mjs <parça>/<parça sayısı>   (önce npm run game:build)
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TIMEOUT_MS = 14 * 60 * 1000;

/** `game:test` satırındaki test dosyaları, sırasıyla */
export const gameTests = (cmd) => cmd.split('&&').map((c) => c.trim().replace(/^node /, ''));
/** i. parça (1'den): sırayla dağıtılır; uzun testler (listede yan yana) ayrı parçalara düşer */
export const shard = (list, i, n) => list.filter((_, k) => k % n === i - 1);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [i, n] = (process.argv[2] ?? '1/1').split('/').map(Number);
  if (!(i >= 1 && i <= n)) {
    console.error('Kullanım: node scripts/ci-game-tests.mjs <parça>/<parça sayısı>');
    process.exit(2);
  }
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  const failed = [];
  for (const file of shard(gameTests(pkg.scripts['game:test']), i, n))
    for (let go = 1; go <= 2; go++) {
      const t0 = Date.now();
      console.log(`\n=== ${file} (deneme ${go})`);
      const r = spawnSync(process.execPath, [file], { cwd: root, stdio: 'inherit', timeout: TIMEOUT_MS });
      const s = Math.round((Date.now() - t0) / 1000);
      if (r.status === 0) {
        console.log(`=== ${file} ${go > 1 ? 'FLAKY (2. denemede geçti)' : 'geçti'}, ${s} sn`);
        break;
      }
      console.log(`=== ${file} DÜŞTÜ, ${s} sn${r.error?.code === 'ETIMEDOUT' ? ' (süre doldu)' : ''}`);
      if (go === 2) failed.push(file);
    }
  console.log(failed.length ? `\nDüşen: ${failed.join(', ')}` : `\nParça ${i}/${n} yeşil`);
  process.exit(failed.length ? 1 : 0);
}
