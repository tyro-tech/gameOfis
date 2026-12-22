import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gameTests, shard } from './ci-game-tests.mjs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');

test('game:test satırındaki her dosya var ve parçalar hepsini tam bir kez koşar', () => {
  const list = gameTests(pkg.scripts['game:test']);
  assert.ok(list.length > 15);
  for (const f of list) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
  const n = Number(ci.match(/ci-game-tests\.mjs \$\{\{ matrix\.shard \}\}\/(\d+)/)[1]);
  const shards = JSON.parse(ci.match(/shard: (\[[\d, ]+\])/)[1]);
  assert.deepEqual(
    shards,
    Array.from({ length: n }, (_, k) => k + 1),
  );
  assert.deepEqual(shards.flatMap((i) => shard(list, i, n)).sort(), [...list].sort());
});

test('check:static, tam check ile aynı adımları koşar (game:test hariç)', () => {
  assert.equal(`${pkg.scripts['check:static']} && npm run game:test`, pkg.scripts.check);
});
