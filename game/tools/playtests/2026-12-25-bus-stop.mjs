// Metrobüs kuralı (survivor.json venues.metrobus: stop): 402×874 @3 uyarı (eşik ışığı, rozet), iniş (kapılar sonuna kadar
// açık), iniş sonu; sonra oyuncu aracın içindeyken bir durak: o araçtan kimse inmez, öteki araçtan iner. Sonda günün
// bütün durakları: inen sayısı ve o anki canlı. Önce derle.
//   URL=http://localhost:4173 node game/tools/playtests/2026-12-25-bus-stop.mjs [klasör]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const URL = process.env.URL || 'http://localhost:4173',
  OUT = path.resolve(process.argv[2] || 'docs/generated/mekan-metrobus');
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
await pg.goto(`${URL}/?test&modes=0&iv=1&venue=metrobus`);
await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
await pg.evaluate(() =>
  window.__ofis.scene
    .getScene('Title')
    .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true, agenda: 'none' }),
);
await pg.waitForFunction(() => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p);
await pg.waitForTimeout(400);

/** `stop` doğru olana dek adım (can dolu, terfide ilk kart); `at` verilirse oyuncu her adım orada durur */
const run = (stop, at = null) =>
  pg.evaluate(
    ([code, at]) => {
      const G = window.__ofis.scene.getScene('Game'),
        f = new Function('G', `return ${code}`);
      let steps = 0;
      for (; steps < 60000 && !f(G); steps++) {
        G.p.hp = G.p.maxHp;
        if (at) Object.assign(G.p, at);
        const was = G.iv.stop;
        G.step(1 / 60);
        if (was && !G.iv.stop)
          (window.__stops ??= []).push({
            t: +G.t.toFixed(0),
            arac: was.buses.length,
            tahmin: was.est * was.buses.length,
            inen: was.n,
            canli: G.en.filter((e) => !e.dead).length,
          });
        if (G.choosing) G.choose(G.options[0]);
      }
      const B = G.iv.stop,
        inRoom = (r, e) => e.x > r.x && e.x < r.x + r.w && e.y > r.y && e.y < r.y + r.h;
      return {
        ok: !!f(G),
        t: +G.t.toFixed(1),
        sn: +(steps / 60).toFixed(1),
        canli: G.en.filter((e) => !e.dead).length,
        inen: B?.n ?? null,
        araclar: B?.buses.map((b) => ({
          x: b.room.x,
          y: b.room.y,
          icinde: G.en.filter((e) => !e.dead && inRoom(b.room, e)).length,
          oyuncu: inRoom(b.room, G.p),
        })),
      };
    },
    [stop, at],
  );
const step = async (ad, stop, at) => {
  const r = await run(stop, at);
  console.log(ad, JSON.stringify(r));
  if (!r.ok) errs.push(`${ad}: beklenen an gelmedi`);
  return r;
};
const shot = async (name) => {
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: path.join(OUT, `kural-${name}.png`) });
};
await pg.evaluate(() => (window.__ofis.scene.getScene('Game').iv.card = 0));

// ilk durak: oyuncu lobide, altındaki aracın kapısı ekranda (her tohumda orada araç var)
const LOBBY = { x: 0, y: 40 };
await step('uyarı', 'G.iv.stop && G.iv.stop.T >= 1.5', LOBBY);
await shot('durak-uyari');
await step('iniş', 'G.iv.stop && G.iv.stop.T >= 4', LOBBY);
await shot('durak-inis');
await step('iniş sonu', '!G.iv.stop', LOBBY);
await shot('durak-sonrasi');

// ikinci durak: oyuncu lobinin altındaki aracın içinde (iki kapının ortası)
const bus = await pg.evaluate(() => {
  const G = window.__ofis.scene.getScene('Game'),
    r = [];
  for (let gy = 10; gy < 30; gy++)
    for (let gx = -10; gx < 10; gx++) if (G.walls.doorCell(gx, gy)) r.push([gx * 16 + 8, gy * 16 + 8]);
  return { x: r.reduce((a, q) => a + q[0], 0) / r.length, y: r.reduce((a, q) => a + q[1], 0) / r.length };
});
await step('araçta', 'G.iv.stop && G.iv.stop.T >= 4', bus);
await shot('durak-aracta');

console.log('gün', JSON.stringify(await run('G.t >= 895')));
console.log('duraklar', JSON.stringify(await pg.evaluate(() => window.__stops)));
await b.close();
console.log(errs.length ? errs.join('\n') : 'hata yok');
process.exit(errs.length ? 1 : 0);
