// S3 (Mülakat Günü; docs/design/research/2026-12-18-vs-function-map.md Karar 2–3, §6) tek kanıt karesi: terfi ekranı,
// üstte 5 kadro × 5 kademe org şeması, kartlarda Mülakat pasifleri; Şans 5 ile 4. kart. Telefon 402×874 (DPR 3,
// dokunmatik). Gerçek çekim (`openLevelUp` → `f2Roll`), yalnız kadro/pasif elle kurulur. Önce `npm run game:build`.
// Sessiz (?test, --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-19-s3-tiers-shot.mjs [klasör]   (DIST=<dist>, SEED=7, N=3|4)
//   → <klasör>/s3-cards.png, s3-probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/s3'));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const SEED = +(process.env.SEED || 7);
const N = +(process.env.N || 3); // kart sayısı: 3 = org şeması tam boy (teslim karesi), 4 = Şans kartı
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--outDir', DIST], {
  cwd: here,
});
const stop = () => server.exitCode === null && server.kill();
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
try {
  const ctx = await b.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&iv=1`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate(
    (seed) =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed, manual: true, iv: true }),
    SEED,
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(400);
  const probe = await pg.evaluate((N) => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI');
    G.iv.card = 0;
    G.spawnT = 1e9;
    for (let i = 0; i < 120; i++) G.step(1 / 60);
    // 5 kadro, kademeler 1–5 (Zımba için Ataş 5. kademede); 4 pasif + Şans 5 (4. kart olasılığı %50)
    let tries = 0;
    do {
      U.cards?.destroy?.();
      U.cards = undefined;
      G.choosing = false;
      G.w = { latte: 4, atas: 5, kase: 2, cay: 3, faks: 1 };
      G.pas = { sans: 5, zirh: 2, espresso: 3, adet: 1 };
      G.recompute();
      G.pendingLv = 1;
      G.bonusLv = 0;
      G.openLevelUp();
    } while (G.options.length !== N && ++tries < 20);
    return {
      tries,
      tier: G.tier && { maxLv: G.tier.maxLv, maxW: G.tier.maxW, maxP: G.tier.maxP },
      luck: G.p.luck,
      options: G.options.map((o) => `${o.kind}:${o.id ?? ''}:${o.lv ?? ''}`),
    };
  }, N);
  await pg.waitForTimeout(1200);
  await pg.screenshot({ path: path.join(OUT, 's3-cards.png') });
  writeFileSync(path.join(OUT, 's3-probe.json'), JSON.stringify({ seed: SEED, ...probe, errs }, null, 2));
  console.log(JSON.stringify(probe));
} finally {
  await b.close();
  stop();
}
if (errs.length) {
  console.error(errs.join('\n'));
  process.exit(1);
}
