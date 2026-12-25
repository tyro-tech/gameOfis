// Sunucu Odası kuralı (survivor.json venues.sunucu: restart, flow): 402×874 @3 donma ve sonrası kareleri, 320×568 ve
// PC'de saat altı kat etiketi; ayrıca donukken kıpırdayan / can götüren var mı, doğuşun kaçı üst ve alttan. Önce derle.
//   URL=http://localhost:4173 node game/tools/playtests/2026-12-25-server-restart.mjs [klasör]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const URL = process.env.URL || 'http://localhost:4173',
  OUT = path.resolve(process.argv[2] || 'docs/generated/mekan-sunucu');
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--mute-audio'], headless: true });
const errs = [];
for (const [w, h, scale] of [
  [402, 874, 3],
  [320, 568, 2],
  [1280, 720, 1],
]) {
  const ctx = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: scale,
      hasTouch: w < 768,
      isMobile: w < 768,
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
  await pg.goto(`${URL}/?test&modes=0&iv=1&venue=sunucu`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true, agenda: 'none' }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(400);
  const run = (stop) =>
    pg.evaluate((code) => {
      const G = window.__ofis.scene.getScene('Game'),
        f = new Function('G', `return ${code}`),
        S = (window.__sr ??= { born: 0, vert: 0, moved: 0, hurt: 0, froze: 0 });
      if (!G.__tap) {
        G.__tap = true;
        const ring = G.spawnRing.bind(G);
        G.spawnRing = (ty, near) => {
          const e = ring(ty, near),
            v = G.view();
          if (near === undefined) {
            S.born++;
            if (Math.abs(e.y - G.p.y) * v.w > Math.abs(e.x - G.p.x) * v.h) S.vert++;
          }
          return e;
        };
      }
      for (let k = 0; k < 40000 && !f(G); k++) {
        const a = G.rt * 0.5; // oyuncu gibi dolaş: duran kahraman bütün sahayı üstüne yığar
        if (!G.walls?.hit(G.p.x + Math.cos(a) * 12, G.p.y + Math.sin(a) * 12, 8, 6)) {
          G.p.x += Math.cos(a) * 1.1;
          G.p.y += Math.sin(a) * 1.1;
        }
        const B = G.iv.boot,
          still = B && B.T > 0.05 && B.T < B.R.freeze - 0.05,
          was = still ? new Map(G.en.map((e) => [e, e.x + e.y])) : null;
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
        if (still) {
          S.froze++;
          if (!G.bosses.some((x) => !x.dead) && G.p.hp < G.p.maxHp) S.hurt++;
          for (const e of G.en)
            if (!e.dead && !e.boss && !e.kbx && was.has(e) && was.get(e) !== e.x + e.y) {
              S.moved++;
              const k = `${e.type} ${e.stun > 0 ? 'donuk' : 'serbest'} ${e.latched ? 'yapışık' : ''}`;
              (S.who ??= {})[k] = (S.who[k] ?? 0) + 1;
            }
        }
        if (G.choosing) G.choose(G.options[0]);
      }
      return { t: +G.t.toFixed(1), canli: G.en.filter((e) => !e.dead).length, ...S };
    }, stop);
  const shot = async (name, wait = 250) => {
    await pg.waitForTimeout(wait);
    await pg.screenshot({ path: path.join(OUT, `kural-${name}.png`) });
  };
  await pg.evaluate(() => (window.__ofis.scene.getScene('Game').iv.card = 0));
  if (w !== 402) {
    await run('G.t >= 20');
    await shot(`etiket-${w}`);
    await ctx.close();
    continue;
  }
  // 12:12'ye atla (11:00 boss'unun VS kartı karenin üstüne gelmesin); 12:40 gerçek çizelgeden
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    Array.from(G.timeline.due(320));
    G.waves?.skipTo(320);
    G.t = 320;
    G.w.latte = 3;
  });
  console.log('donma', JSON.stringify(await run('G.iv.boot && G.iv.boot.T >= 1.2')));
  await shot('donma', 900);
  console.log('sonra', JSON.stringify(await run('G.iv.boot && G.iv.boot.T >= 5')));
  await shot('sonra', 900);
  console.log('gün', JSON.stringify(await run('G.t >= 800')));
  await ctx.close();
}
await b.close();
console.log(errs.length ? errs.join('\n') : 'hata yok');
process.exit(errs.length ? 1 : 0);
