// Yemekhane yemek kuyruğu (survivor.json venues.yemekhane.rush) kareleri: 12:00 bandı (402×874 ve 320×568), kuyruk
// geçerken, son kişi görüşteyken ve devrilince. Önce derle. Kareler: <klasör>/kuyruk-*.png
//   URL=http://localhost:4173 node game/tools/playtests/2026-12-25-canteen-queue.mjs [klasör]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const URL = process.env.URL || 'http://localhost:4173',
  OUT = path.resolve(process.argv[2] || 'docs/generated/mekan-yemekhane');
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--mute-audio'], headless: true });
const errs = [];
for (const [w, h] of [
  [402, 874],
  [320, 568],
]) {
  const ctx = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
    }),
    pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => {
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem(
      'of_save_phaser_v1',
      JSON.stringify({ seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 }),
    );
  });
  await pg.goto(`${URL}/?test&modes=0&iv=1&venue=yemekhane`);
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
  // 11:58'e atla: kalabalık olağan yoldan (doğuş satırı) dolsun, olaylar 12:00'den itibaren gerçek çizelgeden gelsin
  const run = (until) =>
    pg.evaluate((stop) => {
      const G = window.__ofis.scene.getScene('Game'),
        f = new Function('G', `return ${stop}`);
      for (let k = 0; k < 6000 && !f(G); k++) {
        // oyuncu gibi dolaş: duran kahraman bütün sahayı üstüne yığar (kare yanıltır)
        const a = G.rt * 0.5;
        if (!G.walls?.hit(G.p.x + Math.cos(a) * 12, G.p.y + Math.sin(a) * 12, 8, 6)) {
          G.p.x += Math.cos(a) * 1.1;
          G.p.y += Math.sin(a) * 1.1;
        }
        G.step(1 / 60);
        G.p.hp = G.p.maxHp;
        if (G.choosing) G.choose(G.options[0]);
        window.__max = Math.max(window.__max ?? 0, G.en.filter((e) => !e.dead).length);
      }
      const q = G.en.filter((e) => e.pass && !e.dead);
      return {
        t: +G.t.toFixed(1),
        en: G.en.length,
        enCok: window.__max,
        kuyruk: q.length,
        son: q.filter((e) => e.tail).length,
      };
    }, until);
  const shot = async (name, wait = 250) => {
    await pg.waitForTimeout(wait);
    await pg.screenshot({ path: path.join(OUT, `kuyruk-${name}.png`) });
  };
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.iv.card = 0;
    Array.from(G.timeline.due(290));
    G.waves?.skipTo(285);
    G.t = 285;
    G.w.latte = 3;
  });
  console.log(w, 'bant', JSON.stringify(await run('G.t >= 300.6')));
  for (const [i, ms] of [350, 900, 1500].entries()) await shot(`bant-${w}-${i + 1}`, ms);
  if (w === 402) {
    const near = (f, d) => `G.en.filter((e) => ${f} && !e.dead && Math.abs(e.y - G.p.y) < ${d}).length`;
    console.log('geçiş', JSON.stringify(await run(`${near('e.pass', 260)} >= 17`)));
    await pg.evaluate(() => window.__ofis.scene.getScene('UI')?.clearNotices?.());
    await shot('gecerken');
    console.log('son', JSON.stringify(await run(`${near('e.tail', 170)} > 0`)));
    await pg.evaluate(() => window.__ofis.scene.getScene('UI')?.clearNotices?.());
    await shot('son-kisi');
    const drop = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        e = G.en.find((x) => x.tail && !x.dead && Math.abs(x.y - G.p.y) < 175);
      G.kill(e);
      for (let k = 0; k < 30; k++) G.step(1 / 60);
      return G.picks.map((x) => x.k);
    });
    console.log('düşen', JSON.stringify(drop));
    await shot('son-kisi-duser', 150);
  }
  await ctx.close();
}
await b.close();
console.log(errs.length ? errs.join('\n') : 'hata yok');
process.exit(errs.length ? 1 : 0);
