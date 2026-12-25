// Çatı kuralı (survivor.json venues.cati: rest, clima): 402×874 @3 mola anı (düşmanlar kenara itilirken) ve ortası
// (kenar ışığı kısalmış, deck boş), bitince; sonra bir sıcak ve bir soğuk klima lekesi, değişimden sonra aynı yer.
// Hız ölçümü: lekede oyuncu ve düşman katı. Önce derle.
//   URL=http://localhost:4173 node game/tools/playtests/2026-12-25-roof-rest.mjs [klasör]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const URL = process.env.URL || 'http://localhost:4173',
  OUT = path.resolve(process.argv[2] || 'docs/generated/mekan-cati');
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
await pg.goto(`${URL}/?test&modes=0&iv=1&venue=cati`);
await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
await pg.evaluate(() =>
  window.__ofis.scene
    .getScene('Title')
    .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true, agenda: 'none' }),
);
await pg.waitForFunction(() => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p);
await pg.waitForTimeout(400);
/** `stop` doğru olana dek adım (can dolu, terfide ilk kart) */
const run = (stop) =>
  pg.evaluate((code) => {
    const G = window.__ofis.scene.getScene('Game'),
      f = new Function('G', `return ${code}`);
    let steps = 0;
    for (; steps < 60000 && !f(G); steps++) {
      G.p.hp = G.p.maxHp;
      G.step(1 / 60);
      if (G.choosing) G.choose(G.options[0]);
    }
    const d = G.iv.rest?.deck,
      cl = G.iv.clima.f;
    return {
      ok: !!f(G),
      t: +G.t.toFixed(1),
      sn: +(steps / 60).toFixed(1),
      canli: G.en.filter((e) => !e.dead).length,
      icerde: d
        ? G.en.filter((e) => !e.dead && e.x > d.x && e.x < d.x + d.w && e.y > d.y && e.y < d.y + d.h).length
        : null,
      mola: G.iv.rest ? +G.iv.rest.T.toFixed(2) : null,
      kat: { oyuncu: cl.hero(G.p.x, G.p.y), dusman: cl.foe(G.p.x, G.p.y) },
    };
  }, stop);
const step = async (ad, stop) => console.log(ad, JSON.stringify(await run(stop)));
const shot = async (name) => {
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: path.join(OUT, `kural-${name}.png`) });
};
await pg.evaluate(() => (window.__ofis.scene.getScene('Game').iv.card = 0));

// mola: kalabalık toplansın, sonra oyuncu lobinin altındaki deck'e geçer (alt yarısı eşyasız)
await step('kalabalık', 'G.t >= 90 && !G.bosses.some((b) => !b.dead)');
await pg.evaluate(() => {
  const G = window.__ofis.scene.getScene('Game');
  G.p.x = 10;
  G.p.y = 398; // iki yerleşimde ve aynada da bankın altında
  // yakındaki kalabalık deck'in içinde başlasın: itme görülsün
  G.en
    .filter((e) => !e.dead && !e.boss)
    .slice(0, 14)
    .forEach((e, i) => {
      const x = G.p.x - 70 + (i % 7) * 23,
        y = G.p.y - 74 + Math.floor(i / 7) * 60;
      if (G.walls.hit(x, y, 5, 4)) return; // bank, şemsiye
      e.x = x;
      e.y = y;
    });
});
await step('mola başı', 'G.iv.rest && G.iv.rest.T >= 0.2');
await shot('mola-basi');
await step('mola ortası', 'G.iv.rest && G.iv.rest.T >= 2.5');
await shot('mola-ortasi');
await step('mola sonu', '!G.iv.rest');
await step('sonrası', `G.t >= ${await pg.evaluate(() => window.__ofis.scene.getScene('Game').t + 4)}`);
await shot('mola-sonrasi');

// klima: en yakın sıcak ve soğuk leke; oyuncu lekenin alt kenarında durur, leke görünsün
for (const kind of ['sicak', 'soguk']) {
  const at = await pg.evaluate((kind) => {
    const G = window.__ofis.scene.getScene('Game'),
      f = G.iv.clima.f,
      l = [];
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) l.push(...f.patches(i, j));
    const q = l
      .filter((z) => (kind === 'sicak' ? f.heatOf(z) > 0 : f.heatOf(z) < 0))
      .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
    if (!q) return null;
    G.p.x = q.x;
    G.p.y = q.y + 24;
    return { x: q.x, y: Math.round(q.y), t: G.rt };
  }, kind);
  console.log(kind, JSON.stringify(at));
  if (!at) {
    errs.push(`${kind} leke yok`);
    continue;
  }
  await step(`${kind} leke`, `G.rt >= ${at.t + 1.5}`);
  await shot(`klima-${kind}`);
  if (kind === 'soguk') {
    // hepsi yer değiştirir: aynı leke 40 sn içinde sıcağa döner
    await step('değişti', `G.iv.clima.f.heat(${at.x}, ${at.y}) === 1`);
    await shot('klima-degisti');
  }
}
console.log('gün', JSON.stringify(await run('G.t >= 880')));
console.log(
  'günlük',
  JSON.stringify(
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').iv.log.filter((l) => l.id === 'rest')),
  ),
);
await b.close();
console.log(errs.length ? errs.join('\n') : 'hata yok');
process.exit(errs.length ? 1 : 0);
