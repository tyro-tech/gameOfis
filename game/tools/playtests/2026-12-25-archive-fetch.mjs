// Arşiv Bodrumu kuralı (survivor.json venues.arsiv: fetch): 402×874 @3 istem anı (ekran dışı ok + mesafe + süre), dosya
// ekranda (yeşil halka), alındıktan sonra; ikinci istem alınmadan söner. Oyuncu dosyaya akış alanıyla yürür. Önce derle.
//   URL=http://localhost:4173 node game/tools/playtests/2026-12-25-archive-fetch.mjs [klasör]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const URL = process.env.URL || 'http://localhost:4173',
  OUT = path.resolve(process.argv[2] || 'docs/generated/mekan-arsiv');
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
await pg.goto(`${URL}/?test&modes=0&iv=1&venue=arsiv`);
await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
await pg.evaluate(() =>
  window.__ofis.scene
    .getScene('Title')
    .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true, agenda: 'none' }),
);
await pg.waitForFunction(() => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p);
await pg.waitForTimeout(400);
/** `stop` doğru olana dek adım; `walk`: oyuncu dosyanın akış alanında yürür (kapı ve raf dolaşılır) */
const run = (stop, walk = false) =>
  pg.evaluate(
    ([code, walk]) => {
      const G = window.__ofis.scene.getScene('Game'),
        f = new Function('G', `return ${code}`),
        x0 = G.p.xp;
      let F = null,
        steps = 0;
      const tmp = { x: 0, y: 0 };
      for (; steps < 40000 && !f(G); steps++) {
        const k = G.iv.fetch?.pick;
        G.p.hp = G.p.maxHp;
        if (walk && k) {
          F ??= new G.room.field.constructor(G.walls);
          F.update(k.x, k.y, G.rt);
          const to = F.toward(G.p.x, G.p.y, tmp) ? tmp : k,
            L = Math.hypot(to.x - G.p.x, to.y - G.p.y) || 1;
          G.p.x += ((to.x - G.p.x) / L) * (G.p.spd / 60);
          G.p.y += ((to.y - G.p.y) / L) * (G.p.spd / 60);
        }
        G.step(1 / 60);
        if (G.choosing) G.choose(G.options[0]);
      }
      const q = G.iv.fetch?.pick;
      return {
        t: +G.t.toFixed(1),
        sn: +(steps / 60).toFixed(1),
        xp: [+x0.toFixed(1), +G.p.xp.toFixed(1), G.p.xpNext, G.p.level],
        uzak: q ? Math.round(Math.hypot(q.x - G.p.x, q.y - G.p.y)) : null,
        canli: G.en.filter((e) => !e.dead).length,
      };
    },
    [stop, walk],
  );
const shot = async (name) => {
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: path.join(OUT, `kural-${name}.png`) });
};
await pg.evaluate(() => (window.__ofis.scene.getScene('Game').iv.card = 0));
console.log('istem', JSON.stringify(await run('G.iv.fetch && G.iv.fetch.T >= 1')));
await shot('istem');
console.log(
  'yolda',
  JSON.stringify(
    await run(
      '!G.iv.fetch?.pick || Math.hypot(G.iv.fetch.pick.x - G.p.x, G.iv.fetch.pick.y - G.p.y) < 70',
      true,
    ),
  ),
);
await shot('dosya');
console.log('alındı', JSON.stringify(await run('!G.iv.fetch', true)));
await shot('alindi');
console.log('ikinci istem', JSON.stringify(await run('G.iv.fetch && G.iv.fetch.T >= 1')));
await shot('ikinci');
console.log('söndü', JSON.stringify(await run('!G.iv.fetch')));
console.log('gün', JSON.stringify(await run('G.t >= 880')));
console.log(
  'günlük',
  JSON.stringify(
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Game').iv.log.filter((l) => /^(f\d|sign)$/.test(l.id)),
    ),
  ),
);
await b.close();
console.log(errs.length ? errs.join('\n') : 'hata yok');
process.exit(errs.length ? 1 : 0);
