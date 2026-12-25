// Otopark (kat −3; office-rooms.json maps.otopark, art/parking-art.ts) kareleri: lobi, açık park alanı, kalabalık an
// (~170 düşman, XP, düşman mermisi), 3×3 blok kuşbakışı ve bugünkü kat | otopark yan yana (aynı tohum, aynı kalabalık).
// Telefon 402×874 (DPR 3) ve PC 1440×900. Önce derle (`npm run game:build`). Sessiz (?test, --mute-audio, of_mute=1).
//   npx vite-node game/tools/playtests/2026-12-25-parking-floor.mjs [klasör]   (DIST=<dist>, SEED=7, ONLY=lobi,kus,teknik)
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { planBlock, roomX0 } from '../../src/systems/floor-plan.ts';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/mekan-otopark'));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const SEED = +(process.env.SEED || 7);
const ONLY = process.env.ONLY?.split(',');
const want = (n) => !ONLY || ONLY.includes(n);
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn(
  process.execPath,
  [
    path.join(here, '../node_modules/vite/bin/vite.js'),
    'preview',
    '--port',
    String(PORT),
    '--strictPort',
    '--outDir',
    DIST,
  ],
  { cwd: here },
);
const stop = () => server.exitCode === null && server.kill();
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const VIEWS = {
  telefon: { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
  pc: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  kus: { viewport: { width: 960, height: 960 }, deviceScaleFactor: 2 },
};
const TYPES = [
  'zombie',
  'zombie',
  'yalaka',
  'wa',
  'mail',
  'torpilli',
  'kidemli',
  'salyangoz',
  'cal',
  'dakika',
];
/** açık alan karesi: lobiye en yakın bu varyant */
function find(variant, map) {
  for (let r = 1; r < 9; r++)
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) if (planBlock(i, j, SEED, map).variant === variant) return [i, j];
  return [1, 0];
}
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const info = { seed: SEED };

async function open(view, map) {
  const ctx = await b.newContext(VIEWS[view]);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${view} ${map} ${e.message}`));
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&iv=1${map === 'modern' ? '' : `&venue=${map}`}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0);
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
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
  await pg.waitForTimeout(300);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.iv.card = 0;
    window.__tick = (joy) => {
      G.joy = joy ?? null;
      G.step(1 / 60);
      G.p.hp = G.p.maxHp;
      if (G.choosing) G.choose(G.options[0]);
    };
  });
  return { ctx, pg };
}
/** Oyuncuyu taşır, birkaç adım yürütür (kare otursun). */
const go = (pg, x, y, n = 30) =>
  pg.evaluate(
    ({ x, y, n }) => {
      const G = window.__ofis.scene.getScene('Game');
      G.p.x = x;
      G.p.y = y;
      for (let k = 0; k < n; k++) window.__tick();
      G.p.x = x;
      G.p.y = y;
      for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
      window.__tick();
    },
    { x, y, n },
  );
/** Kalabalık: halka halka karışık düşman, araya XP ve düşman mermisi; `n` adım yürür (duvar/araç kuralı işler). */
const crowd = (pg, x, y, count) =>
  pg.evaluate(
    ({ x, y, count, TYPES }) => {
      const G = window.__ofis.scene.getScene('Game');
      G.p.x = x;
      G.p.y = y;
      for (let k = 0; k < 20; k++) window.__tick();
      G.p.x = x;
      G.p.y = y;
      for (let k = 0; k < count; k++) {
        const a = k * 2.399963,
          R = 60 + Math.sqrt(k) * 19,
          X = x + Math.cos(a) * R,
          Y = y + Math.sin(a) * R * 1.35;
        if (G.walls.hit(X, Y, 8, 6)) continue; // araç / sütun / duvar üstüne konmaz
        const e = G.spawn(TYPES[k % TYPES.length], X, Y);
        e.hp = e.maxhp = 4000;
      }
      for (let k = 0; k < 40; k++) window.__tick();
      for (let k = 0; k < 46; k++) {
        const a = k * 2.1 + 0.4,
          R = 34 + (k % 9) * 17;
        G.addGem(x + Math.cos(a) * R, y + Math.sin(a) * R * 1.3, k % 7 ? 1 : 12, k % 23 === 0);
      }
      for (let k = 0; k < 14; k++) {
        const a = k * 0.45,
          kk = ['bmail', 'tray', 'note'][k % 3],
          has = G.textures.get('sp').has(`${kk}_0`) ? kk : 'mail',
          X = x + Math.cos(a) * (46 + k * 5),
          Y = y + Math.sin(a) * (52 + k * 6);
        G.ebul.push({ x: X, y: Y, vx: 0, vy: 0, r: 5, d: 0, k: has, t: 0, life: 9, spr: G.add.image(X, Y, 'sp', `${has}_0`).setDepth(1e5) }); // prettier-ignore
      }
      return { en: G.en.filter((e) => !e.dead).length, gems: G.gems.length, zoom: G.cameras.main.zoom };
    },
    { x, y, count, TYPES },
  );
/** Açılış bildirim kartı kareyi örtmesin (elle adımda kapanmaz). */
const hush = (pg) =>
  pg.evaluate(() => {
    window.__ofis?.scene.getScene('UI')?.clearNotices?.();
  });
const shot = async (pg, name) => {
  await hush(pg);
  await pg.waitForTimeout(450);
  await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(name);
};
const center = ([i, j]) => [roomX0(i) + 144, roomX0(j) + 160];
const LOT = find('lot-c', 'otopark'),
  PARK = find('park-a', 'otopark');
info.lot = LOT;
info.park = PARK;

for (const view of ['telefon', 'pc'])
  if (want('lobi') || want('acik') || want('kalabalik')) {
    const { ctx, pg } = await open(view, 'otopark');
    if (want('lobi')) {
      await go(pg, 0, 24);
      await shot(pg, `1-lobi-${view}`);
    }
    if (want('acik')) {
      await go(pg, ...center(LOT));
      await shot(pg, `2-acik-alan-${view}`);
      await go(pg, ...center(PARK));
      await shot(pg, `2b-park-sirasi-${view}`);
    }
    if (want('kalabalik')) {
      const [x, y] = center(PARK);
      info[`kalabalik-${view}`] = await crowd(pg, x, y, 200);
      await shot(pg, `3-kalabalik-${view}`);
    }
    info.office = await pg.evaluate(() => window.__ofis.scene.getScene('Game').office.stats());
    await ctx.close();
  }

if (want('kus')) {
  const { ctx, pg } = await open('kus', 'otopark');
  for (const [n, cx, cy] of [
    ['4-kusbakisi-3x3', 0, 0],
    ['4b-kusbakisi-3x3', 960, 320],
  ]) {
    await go(pg, cx, cy + 20);
    await pg.evaluate(
      ({ cx, cy }) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game'),
          cam = G.cameras.main;
        g.scene.getScene('UI').cameras.main.setVisible(false);
        cam.stopFollow();
        cam.setZoom(cam.width / 960);
        cam.centerOn(cx, cy);
        for (let k = 0; k < 40; k++) {
          cam.preRender?.();
          G.office.update(0);
        }
      },
      { cx, cy },
    );
    await pg.waitForTimeout(1500);
    await shot(pg, n);
  }
  await ctx.close();
}

// teknik oda yakın kare: metal kapılar kapalı, sonra açık (grup doğarkenki çizim)
if (want('teknik')) {
  const [ti, tj] = find('tech-a', 'otopark');
  info.teknik = [ti, tj];
  const { ctx, pg } = await open('pc', 'otopark');
  await go(pg, roomX0(ti) + 144, roomX0(tj) + 150);
  for (const open of [false, true]) {
    info[`teknik-${open ? 'acik' : 'kapali'}`] = await pg.evaluate(
      ({ x, y, bi, bj, open }) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game'),
          cam = G.cameras.main,
          b = G.office.blocks.get(`${bi},${bj}`);
        g.scene.getScene('UI').cameras.main.setVisible(false);
        cam.stopFollow();
        cam.setZoom(5);
        cam.centerOn(x, y);
        G.office.openDoors(open ? b.plan.doors : null);
        if (open) G.office.openDoors = () => {}; // sonraki kare kapatmasın
        return [...b.doors.values()].map((m) => m.frame.name);
      },
      { x: roomX0(ti) + 144, y: roomX0(tj) + 90, bi: ti, bj: tj, open },
    );
    await shot(pg, `6-teknik-oda-${open ? 'acik' : 'kapali'}`);
  }
  await ctx.close();
}

if (want('yan')) {
  for (const view of ['telefon', 'pc']) {
    const imgs = [];
    for (const map of ['modern', 'otopark']) {
      const { ctx, pg } = await open(view, map);
      info[`yan-${view}-${map}`] = await crowd(pg, 8, 330, 200);
      await hush(pg);
      await pg.waitForTimeout(450);
      imgs.push((await pg.screenshot()).toString('base64'));
      await ctx.close();
    }
    const v = VIEWS[view],
      w = v.viewport.width * v.deviceScaleFactor,
      h = v.viewport.height * v.deviceScaleFactor,
      sctx = await b.newContext({ viewport: { width: w * 2 + 24, height: h }, deviceScaleFactor: 1 }),
      sp = await sctx.newPage();
    await sp.setContent(
      `<body style="margin:0;background:#15171c;display:flex;gap:24px">${imgs.map((d) => `<img src="data:image/png;base64,${d}" style="width:${w}px;height:${h}px;image-rendering:pixelated">`).join('')}</body>`,
    );
    await shot(sp, `5-bugun-otopark-${view}`);
    await sctx.close();
  }
}
await b.close();
stop();
const prev = (() => {
  try {
    return JSON.parse(readFileSync(path.join(OUT, 'bilgi.json'), 'utf8'));
  } catch {
    return {};
  }
})();
writeFileSync(path.join(OUT, 'bilgi.json'), JSON.stringify({ ...prev, ...info, errs }, null, 1));
console.log(JSON.stringify(info), errs.length ? `HATA ${errs.join(' | ')}` : 'ERR []');
process.exit(errs.length ? 1 : 0);
