// İnce piksel bosslar oyunda (Cenk 2026-12-22): giriş, boss sahnesi, büstün geçtiği yerler. Saha: 2026-12-22-boss-v2-field.mjs.
//   DIST=<dist> node game/tools/playtests/2026-12-23-ink-bosses-shots.mjs [klasör]   (varsayılan docs/generated/ink-bosses)
//   ONLY=giris,vs-390,vs-pc,bust,perf · BOSS=mute,can · AT=700,1100 (giriş anları) · PC=1440x900x1
// Tek tarayıcı, sanal saat. Sessiz: ?test, --mute-audio, of_mute=1. Önce `npm run game:build`.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/ink-bosses')),
  DIST = path.resolve(process.env.DIST || path.join(here, 'dist')),
  want = (n) => !process.env.ONLY || process.env.ONLY.split(',').includes(n),
  json = (f) => JSON.parse(readFileSync(path.join(here, 'src/data', f), 'utf8')),
  [Q, ED, LINES] = [json('bossq.json'), json('ed.json'), json('vs-lines.json')],
  IDS = Object.keys(json('persona.json')).filter((k) => !k.startsWith('_')),
  CAST = Object.entries({
    mute: 'pinar',
    kuyruk: 'mahmut',
    can: 'ibo',
    bedo: 'serkan',
    gm: 'hale',
    m55: 'timur',
    sizi: 'nuri',
  }).filter(([t]) => !process.env.BOSS || process.env.BOSS.split(',').includes(t)),
  PC = (process.env.PC || '1440x900x1').split('x').map(Number),
  SAVE = {
    ...{ seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 12, wins: 4, fesih: 4 },
    ...{ friWins: 1, bestKills: 2000, bestPay: 900, gifts: ['murat10'], seenUnlock: IDS },
    ach: { keep: IDS, open: IDS.map((i) => `persona:${i}`) },
  };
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
    ...['preview', '--port', `${PORT}`, '--strictPort', '--outDir', DIST],
  ],
  { cwd: here },
);
const stop = () => server.exitCode === null && server.kill();
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 60000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const b = await chromium.launch({ args: ['--mute-audio'] }),
  errs = [],
  cells = [];
async function open(w, h, dpr) {
  const ctx = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: dpr,
      hasTouch: w < h,
      isMobile: w < h,
    }),
    pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((s) => {
    const real = Date.now.bind(Date);
    Date.now = () => window.__vt ?? real();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&ocak=0&seed=7`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
  const boot = await pg.evaluate(() => Math.round(performance.now()));
  await pg.waitForTimeout(300);
  await pg.evaluate(() => {
    const g = window.__ofis;
    window.__freeze = () => {
      g.loop.stop();
      window.__vt = Date.now();
      window.__lt = g.loop.time;
    };
    // yalnız son iki adım çizilir (yazılım çiziminde 390@3 karesi ~0,4 sn)
    const draw = g.scene.render;
    window.__run = (ms, step = 10) => {
      for (let t = 0; t < ms; t += step) {
        g.scene.render = t + 2 * step >= ms ? draw : () => {};
        window.__vt += step;
        window.__lt += step;
        g.step(window.__lt, step);
      }
      g.scene.render = draw;
    };
    window.__tex = () => {
      const seen = new Set();
      let n = 0;
      for (const t of Object.values(g.textures.list))
        for (const s of t.source) if (!seen.has(s) && seen.add(s)) n += s.width * s.height * 4;
      return +(n / 1048576).toFixed(2);
    };
  });
  return { ctx, pg, boot };
}
const start = async (pg, persona, iv = true) => {
    await pg.evaluate(
      ([p, iv]) =>
        window.__ofis.scene.getScenes(true)[0].scene.start('Game', { persona: p, seed: 7, manual: true, iv }),
      [persona, iv],
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    );
    await pg.waitForTimeout(250);
  },
  /** sahne sayfası gelsin (oyunda boss'tan 90 oyun sn'si önce kendiliğinden) */
  warm = async (pg, type) => {
    await pg.evaluate((t) => window.__ofis.scene.getScene('UI').warmBoss([t]), type);
    await pg.waitForFunction((t) => window.__ofis.textures.exists(`ent_${t}`), type);
  },
  intro = (pg, type, hero) =>
    pg.evaluate(
      ([type, name, quote]) => {
        const S = window.__ofis.scene;
        window.__freeze();
        const t0 = performance.now();
        S.getScene('Game').events.emit('bossintro', {
          type,
          name,
          time: '11:00',
          quote,
          fixed: type === 'sizi',
        });
        const build = +(performance.now() - t0).toFixed(1),
          I = S.getScene('UI').intro;
        window.__run(10);
        return { ...I.getData('plan'), build };
      },
      [
        type,
        ED[type]?.name ?? type,
        type === 'sizi'
          ? json('survivor.json').text.sizi.intro
          : `"${LINES[type]?.[hero]?.boss ?? Q[type]?.first ?? ''}" ${Q[type]?.tip ?? ''}`,
      ],
    ),
  grab = async (pg, group, label, k = 1) => {
    await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    cells.push({ group, label, k, png: (await pg.screenshot({ scale: 'css' })).toString('base64') });
    console.log(group, label);
  };
const sheet = async (group, cols, scale = 1) => {
  const cs = cells.filter((c) => c.group === group);
  if (!cs.length) return;
  const ctx = await b.newContext(),
    pg = await ctx.newPage(),
    url = await pg.evaluate(
      async ([list, C, k]) => {
        const im = await Promise.all(
            list.map(async (c) => {
              const i = new Image();
              i.src = `data:image/png;base64,${c.png}`;
              await i.decode();
              return i;
            }),
          ),
          w = Math.max(...im.map((i) => i.width)) * k,
          h = Math.max(...im.map((i) => i.height)) * k,
          cv = document.createElement('canvas');
        cv.width = C * (w + 6);
        cv.height = Math.ceil(im.length / C) * (h + 22);
        const g = cv.getContext('2d');
        g.fillStyle = '#111';
        g.fillRect(0, 0, cv.width, cv.height);
        g.font = '14px sans-serif';
        im.forEach((i, n) => {
          const x = (n % C) * (w + 6),
            y = Math.floor(n / C) * (h + 22);
          g.drawImage(i, x, y + 18, i.width * k, i.height * k);
          g.fillStyle = '#fff';
          g.fillText(list[n].label, x + 4, y + 13);
        });
        return cv.toDataURL();
      },
      [cs, cols, scale],
    );
  writeFileSync(path.join(OUT, `${group}.png`), Buffer.from(url.split(',')[1], 'base64'));
  await ctx.close();
};

if (want('perf')) {
  const runs = [];
  let tex = 0,
    day = 0;
  for (let i = 0; i < 5; i++) {
    const { ctx, pg, boot } = await open(390, 844, 3);
    runs.push(boot);
    tex = await pg.evaluate(() => window.__tex());
    if (i === 4) {
      await start(pg, 'pinar');
      day = await pg.evaluate(() => window.__tex());
    }
    await ctx.close();
  }
  runs.sort((a, c) => a - c);
  console.log(JSON.stringify({ bootMs: runs, median: runs[2], texMB: tex, runTexMB: day }));
}
const AT = process.env.AT?.split(',').map(Number);
if (want('giris'))
  for (const [type, hero] of CAST) {
    const { ctx, pg } = await open(390, 844, 3);
    await start(pg, hero);
    await warm(pg, type);
    const p = await intro(pg, type, hero);
    let at = 10;
    for (const t of AT ?? [860]) {
      await pg.evaluate((dt) => window.__run(dt), t - at);
      at = t;
      await grab(pg, 'giris-390', `${type} ${t} ms (kurulum ${p.build} ms)`);
    }
    await ctx.close();
  }
await sheet('giris-390', AT ? AT.length : 7);
for (const [group, size] of [
  ['vs-390', [390, 844, 3]],
  ['vs-pc', PC],
])
  if (want(group)) {
    for (const [type, hero] of CAST) {
      const { ctx, pg } = await open(...size);
      await start(pg, hero);
      await warm(pg, type);
      const p = await intro(pg, type, hero);
      await pg.evaluate((dt) => window.__run(dt, 25), (p.replyRead || p.holdMs) - 300);
      await grab(pg, group, `${type} · ${hero}`);
      await ctx.close();
    }
    await sheet(group, group === 'vs-pc' ? 2 : 7, group === 'vs-pc' ? 0.8 : 1);
  }
if (want('bust'))
  for (const [type, hero] of CAST) {
    const { ctx, pg } = await open(390, 844, 3);
    await start(pg, hero);
    // sayfa henüz gelmedi: kart büstle açılır, oyun beklemez
    const p = await intro(pg, type, hero);
    await pg.evaluate((dt) => window.__run(dt, 25), (p.replyRead || p.holdMs) - 300);
    await grab(pg, 'bust', `sayfa gelmeden: ${type}`);
    await ctx.close();
    if (type === 'sizi') continue;
    const { ctx: c2, pg: p2 } = await open(390, 844, 3);
    await start(p2, hero, false); // Mülakat'ta kovulma sahnesi yok
    await p2.evaluate((t) => {
      const G = window.__ofis.scene.getScene('Game');
      window.__freeze();
      const e = G.spawn(t, G.p.x + 60, G.p.y);
      G.p.revive = 0;
      G.p.hp = 0.01;
      G.damagePlayer(999, e.type);
      for (let i = 0; i < 40; i++) G.step(1 / 60);
      window.__run(2600, 25);
    }, type);
    await grab(p2, 'bust', `kovulma: ${type}`);
    await c2.close();
  }
await sheet('bust', 7);
await b.close();
stop();
console.log(`kareler: ${OUT} · hata ${errs.length}`, errs.slice(0, 3));
process.exit(errs.length ? 1 : 0);
