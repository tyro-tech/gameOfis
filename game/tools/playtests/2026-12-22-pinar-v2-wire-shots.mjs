// Pınar v2 oyunda (Cenk 2026-12-22; art/hero-look.ts): karakter seçimi, giriş, saha, boss karşılaşması, ara sahneler.
//   DIST=<dist> node game/tools/playtests/2026-12-22-pinar-v2-wire-shots.mjs [klasör]   (varsayılan docs/generated/pinar-v2-wire)
//   ONLY=vs-390,secim-390 (yalnız bunlar), BOSS=mute, PERSONA=pinar, FRAMES=1 (karşılaşmanın ara anları da)
// Tek tarayıcı, sanal saat. Sessiz: ?test, --mute-audio, of_mute=1. Önce `npm run game:build`.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/pinar-v2-wire')),
  DIST = path.resolve(process.env.DIST || path.join(here, 'dist')),
  ONLY = process.env.ONLY?.split(','),
  BOSS = process.env.BOSS || 'mute',
  PERSONA = process.env.PERSONA || 'pinar',
  Q = JSON.parse(readFileSync(path.join(here, 'src/data/bossq.json'), 'utf8')).mute,
  SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
mkdirSync(OUT, { recursive: true });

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
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 60000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];

async function open([w, h], modes = 0) {
  const touch = w < h,
    ctx = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: touch ? 3 : 1,
      hasTouch: touch,
      isMobile: touch,
    }),
    pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${w} PAGE ${e.message}`));
  await pg.addInitScript(() => {
    const real = Date.now.bind(Date);
    Date.now = () => window.__vt ?? real();
  });
  await pg.addInitScript((s) => {
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.goto(`http://localhost:${PORT}/?test&modes=${modes}&ocak=0&seed=7`);
  await pg.waitForFunction(() => ['Title', 'Modes'].some((k) => window.__ofis?.scene.isActive(k)));
  await pg.waitForTimeout(400);
  // sanal saat: kareleri biz yürütürüz
  await pg.evaluate(() => {
    const g = window.__ofis;
    window.__freeze = () => {
      g.loop.stop();
      window.__vt = Date.now();
      window.__lt = g.loop.time;
    };
    window.__run = (ms, step = 10) => {
      for (let t = 0; t < ms; t += step) {
        window.__vt += step;
        window.__lt += step;
        g.step(window.__lt, step);
      }
    };
  });
  return { ctx, pg };
}
const shot = async (pg, name) => {
  await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(name);
};
const want = (n) => !ONLY || ONLY.includes(n);
const startGame = async (pg) => {
  await pg.evaluate(
    (persona) =>
      window.__ofis.scene
        .getScenes(true)[0]
        .scene.start('Game', { persona, seed: 7, manual: true, iv: true }),
    PERSONA,
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(400);
};

async function vs(name, size, pc) {
  const { ctx, pg } = await open(size);
  await startGame(pg);
  const plan = await pg.evaluate(
    ([type, quote]) => {
      const S = window.__ofis.scene,
        U = S.getScene('UI');
      window.__freeze();
      S.getScene('Game').events.emit('bossintro', { type, name: type, time: '11:00', quote });
      const p = U.intro.getData('plan');
      window.__run(10);
      return { p, L: U.intro.getData('layout') };
    },
    [BOSS, `"${Q.first}" ${Q.tip}`],
  );
  const hIn = plan.p.heroAt + 300,
    // telefonda VS damgasından sonra; PC'de imza sonrası (story) karesi
    marks = [
      ['a-giris', plan.p.heroAt + 200],
      ['b-gerilme', hIn + 140],
      ['c-firlatma', hIn + 330],
      ['', plan.p.replyRead - 100],
    ];
  let at = 10;
  for (const [suf, ms] of marks) {
    await pg.evaluate((d) => window.__run(d), Math.max(0, ms - at));
    at = Math.max(at, ms);
    if (!suf || process.env.FRAMES) await shot(pg, suf ? `${name}-${suf}` : name);
  }
  console.log(JSON.stringify({ name, pc, fig: plan.L.heroFig, face: plan.L.heroFace, kCss: plan.L.kCss }));
  await ctx.close();
}

const PHONE = [390, 844];
if (want('secim-390') || want('hero-intro-390')) {
  const { ctx, pg } = await open(PHONE);
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'));
  await shot(pg, 'secim-390');
  await pg.evaluate((persona) => {
    const g = window.__ofis;
    window.__freeze();
    g.scene.getScene('Title').scene.start('HeroIntro', { persona });
    window.__run(1700);
  }, PERSONA);
  await shot(pg, 'hero-intro-390');
  await ctx.close();
}
if (want('saha-390') || want('ara-sahneler')) {
  const { ctx, pg } = await open(PHONE);
  await startGame(pg);
  const st = await pg.evaluate(async () => {
    const g = window.__ofis,
      G = g.scene.getScene('Game');
    window.__freeze();
    // ilk saniyeler: düşman gelsin, silah atsın; atış anındaki kareyi yakala
    let hit = null;
    const atk = G.attackAnim.bind(G);
    let shots = 0;
    G.attackAnim = () => {
      atk();
      shots++;
      hit = G.ps.frame.name;
    };
    for (let f = 0; f < 60 * 25; f++) {
      G.p.hp = G.p.maxHp;
      G.step(1 / 60);
      if (hit && G.t > 6 && f > 60 * 8) break;
      hit = null;
    }
    g.step((window.__lt += 1), 1);
    return { hit, shots, frame: G.ps.frame.name, tex: G.ps.texture.key, w: G.ps.displayWidth };
  });
  console.log(JSON.stringify(st));
  await shot(pg, 'saha-390');
  await ctx.close();
}
if (want('ara-sahneler')) {
  const { ctx, pg } = await open(PHONE);
  const url = await pg.evaluate(async (persona) => {
    const g = window.__ofis,
      { MORNING, EVENING, EVENING_FRI, MID } = window.__ofisData,
      seen = new Set(),
      all = [...MORNING, ...EVENING, ...EVENING_FRI, ...Object.values(MID).flat()].filter((c) => {
        const k = JSON.stringify([c.sc, c.ev, c.o]);
        return seen.has(k) ? false : seen.add(k);
      });
    g.scene.getScenes(true)[0].scene.start('Cut', { list: all, persona, last: 'x', onDone: () => {} });
    await new Promise((r) => setTimeout(r, 400));
    const C = g.scene.getScene('Cut'),
      COLS = 5,
      cv = document.createElement('canvas');
    cv.width = COLS * 324;
    cv.height = Math.ceil((all.length * 1) / COLS) * 200;
    const x = cv.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.font = '14px sans-serif';
    all.forEach((c, i) => {
      C.drawPanel(c, c.sc === 'home' ? 4 : 1.3);
      const X = (i % COLS) * 324,
        Y = Math.floor(i / COLS) * 200;
      x.drawImage(g.textures.get('cutCanvas').getSourceImage(), 0, 0, 160, 90, X, Y, 320, 180);
      x.fillStyle = '#fff';
      x.fillText(c.sc, X + 4, Y + 194);
    });
    return cv.toDataURL();
  }, PERSONA);
  writeFileSync(path.join(OUT, 'ara-sahneler.png'), Buffer.from(url.split(',')[1], 'base64'));
  await ctx.close();
}
if (want('kovulma-390')) {
  const { ctx, pg } = await open(PHONE);
  await startGame(pg);
  await pg.evaluate(() => {
    const g = window.__ofis,
      G = g.scene.getScene('Game');
    for (let f = 0; f < 120; f++) G.step(1 / 60);
    G.killer = 'zombie';
    G.lineRule = null; // Mülakat'ta kovulma sahnesi yok: burada açılsın
    G.fire();
    for (let f = 0; f < 600 && !G.firing; f++) G.step(1 / 60);
  });
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Fired'));
  await pg.evaluate(() => {
    const g = window.__ofis,
      G = g.scene.getScene('Game');
    window.__freeze();
    G.firing.auto = false;
    G.firing.t = Math.max(G.firing.t, 0.6);
    G.tapFired();
    while (G.firing && !G.firing.done && G.firing.t < 1.4) G.step(1 / 60);
    window.__run(20);
  });
  await shot(pg, 'kovulma-390');
  await ctx.close();
}
if (want('menu-390')) {
  const { ctx, pg } = await open(PHONE, 1);
  await pg.evaluate(() => window.__ofis.scene.isActive('Modes') || window.__ofis.scene.start('Modes'));
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Modes'));
  await pg.waitForTimeout(900);
  await shot(pg, 'menu-390');
  await pg.evaluate(() => {
    const S = window.__ofis.scene;
    S.getScene('Modes').scene.start('Hub', { persona: 'pinar' });
  });
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Hub'));
  await pg.waitForTimeout(900);
  await shot(pg, 'ocak-390');
  await ctx.close();
}
if (want('vs-390')) await vs('vs-390', PHONE, false);
if (want('vs-320')) await vs('vs-320', [320, 568], false);
if (want('vs-pc')) await vs('vs-pc', [1280, 720], true);
await b.close();
stop();
console.log('ERR', errs);
process.exit(errs.length ? 1 : 0);
