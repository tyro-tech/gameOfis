// Toplantı Katı kuralı (survivor.json venues.toplanti: doors, treat): 402×874 @3 uyarı, kapalı (oyuncu salonda, ikram
// yerde) ve açılmış kareleri; kapalıyken kapıdan geçen var mı, kaç kapanış oldu, kaç ikram düştü. Önce derle.
//   URL=http://localhost:4173 node game/tools/playtests/2026-12-25-meeting-doors.mjs [klasör]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const URL = process.env.URL || 'http://localhost:4173',
  OUT = path.resolve(process.argv[2] || 'docs/generated/mekan-toplanti');
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--mute-audio'], headless: true }),
  errs = [],
  ctx = await b.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  }),
  pg = await ctx.newPage();
pg.setDefaultTimeout(180000);
pg.on('pageerror', (e) => errs.push(e.message));
await pg.addInitScript(() => {
  localStorage.setItem('of_mute', '1');
  localStorage.setItem('of_ride', '0');
  localStorage.setItem(
    'of_save_phaser_v1',
    JSON.stringify({ seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 }),
  );
});
await pg.goto(`${URL}/?test&modes=0&iv=1&venue=toplanti`);
await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
await pg.evaluate(() =>
  window.__ofis.scene
    .getScene('Title')
    .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true, agenda: 'none' }),
);
await pg.waitForFunction(() => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p);
await pg.waitForTimeout(400);
const run = (stop) =>
  pg.evaluate((code) => {
    const G = window.__ofis.scene.getScene('Game'),
      f = new Function('G', `return ${code}`),
      S = (window.__dr ??= { shutSteps: 0, inDoor: 0, crossed: 0 });
    for (let k = 0; k < 40000 && !f(G); k++) {
      const shut = G.walls.shut,
        was = shut ? new Map(G.en.map((e) => [e, G.walls.doorHit(e.x, e.y, 4, 3)])) : null;
      G.p.hp = G.p.maxHp;
      G.step(1 / 60);
      if (shut && G.walls.shut) {
        S.shutSteps++;
        for (const e of G.en) {
          if (e.dead || e.boss || e.seg || e.latched || !was.has(e)) continue;
          const now = G.walls.doorHit(e.x, e.y, 4, 3);
          if (now) S.inDoor++;
          if (now && !was.get(e)) S.crossed++; // kapalı kapıya dışarıdan giren (0 olmalı)
        }
      }
      if (G.choosing) G.choose(G.options[0]);
    }
    return { t: +G.t.toFixed(1), canli: G.en.filter((e) => !e.dead).length, ...S };
  }, stop);
const shot = async (name) => {
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: path.join(OUT, `kural-${name}.png`) });
};
// en yakın salonun içine koy: uyarı 09:20 gerçek çizelgeden
await pg.evaluate(() => {
  const G = window.__ofis.scene.getScene('Game');
  G.iv.card = 0;
  const rooms = G.office.plans().flatMap((p) => p.rooms),
    d = (r) => Math.hypot(r.x + r.w / 2 - G.p.x, r.y + r.h / 2 - G.p.y),
    r = rooms.sort((a, c) => d(a) - d(c))[0];
  G.p.x = r.x + 32;
  G.p.y = r.y + r.h - 32;
});
console.log('uyarı', JSON.stringify(await run('G.iv.doors && G.iv.doors.T >= 1.2')));
await shot('uyari');
console.log('kapalı', JSON.stringify(await run('G.iv.doors && G.iv.doors.T >= 5')));
await shot('kapali');
console.log('açık', JSON.stringify(await run('!G.iv.doors')));
await shot('acik');
console.log('gün', JSON.stringify(await run('G.t >= 880')));
console.log(
  'günlük',
  JSON.stringify(
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Game').iv.log.filter((l) => /^(d\d|doors|treat)$/.test(l.id)),
    ),
  ),
);
await b.close();
console.log(errs.length ? errs.join('\n') : 'hata yok');
process.exit(errs.length ? 1 : 0);
