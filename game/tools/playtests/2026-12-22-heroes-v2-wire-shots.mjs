// On bir kahraman v2 oyunda (Cenk 2026-12-22; art/hero-looks.ts): seçim ekranı, boss sahnesinde dinleme + imza anı, saha.
//   DIST=<dist> node game/tools/playtests/2026-12-22-heroes-v2-wire-shots.mjs [klasör]   (varsayılan docs/generated/heroes-v2-wire)
//   ONLY=secim,vs,saha,perf · IDS=pinar,hale · BOSS=mute · SIZE=390x844. Önce `npm run game:build`.
// Tek tarayıcı, sanal saat. Sessiz: ?test, --mute-audio, of_mute=1.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/heroes-v2-wire')),
  DIST = path.resolve(process.env.DIST || path.join(here, 'dist')),
  want = (n) => !process.env.ONLY || process.env.ONLY.split(',').includes(n),
  BOSS = process.env.BOSS || 'mute',
  [W, H] = (process.env.SIZE || '390x844').split('x').map(Number),
  json = (f) => JSON.parse(readFileSync(path.join(here, 'src/data', f), 'utf8')),
  Q = json('bossq.json')[BOSS] ?? json('bossq.json').mute,
  IDS = process.env.IDS?.split(',') ?? Object.keys(json('persona.json')).filter((k) => !k.startsWith('_')),
  // herkes açık
  SAVE = {
    seenTut: true,
    seenProlog: true,
    seenOpening: true,
    day: 2,
    runs: 12,
    wins: 4,
    fesih: 4,
    friWins: 1,
    bestKills: 2000,
    bestPay: 900,
    gifts: ['murat10'],
    seenUnlock: IDS,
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
    'preview',
    '--port',
    `${PORT}`,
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
async function open(w = W, h = H, dpr = 3) {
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
    window.__run = (ms, step = 10) => {
      for (let t = 0; t < ms; t += step) {
        window.__vt += step;
        window.__lt += step;
        g.step(window.__lt, step);
      }
    };
    // doku toplamı (piksel × 4 bayt), bir kaynak bir kez
    window.__tex = () => {
      const seen = new Set();
      let n = 0;
      for (const t of Object.values(g.textures.list))
        for (const s of t.source)
          if (!seen.has(s)) {
            seen.add(s);
            n += s.width * s.height * 4;
          }
      return +(n / 1048576).toFixed(2);
    };
  });
  return { ctx, pg, boot };
}
/** oyun karesinin ekran görüntüsü (JPEG buffer) */
const cells = [];
const grab = async (pg, group, label, clip) => {
  await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  cells.push({ group, label, png: (await pg.screenshot({ clip, scale: 'css' })).toString('base64') });
  console.log(group, label);
};
const startGame = async (pg, persona) => {
  await pg.evaluate(
    (p) =>
      window.__ofis.scene
        .getScenes(true)[0]
        .scene.start('Game', { persona: p, seed: 7, manual: true, iv: true }),
    persona,
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(250);
};

if (want('perf')) {
  const runs = [];
  const m = {};
  for (let i = 0; i < 5; i++) {
    const { ctx, pg, boot } = await open();
    runs.push(boot);
    if (i === 4) {
      m.title = await pg.evaluate(() => window.__tex());
      await startGame(pg, 'pinar');
      await pg.waitForTimeout(3500);
      m.game = await pg.evaluate(() => window.__tex());
    }
    await ctx.close();
  }
  runs.sort((a, c) => a - c);
  console.log(JSON.stringify({ perf: { bootMs: runs, median: runs[2], texMB: m } }));
}
for (const id of IDS) {
  if (!want('secim') && !want('vs') && !want('saha')) break;
  const { ctx, pg } = await open();
  if (want('secim')) {
    await pg.evaluate((p) => {
      const g = window.__ofis,
        T = g.scene.getScene('Title');
      window.__freeze();
      const i = T.pages.findIndex((q) => q.id === p);
      window.__goTo = i;
    }, id);
    for (let i = await pg.evaluate(() => window.__goTo); i > 0; i--) {
      await pg.keyboard.press('ArrowRight');
      await pg.evaluate(() => window.__run(420, 20));
    }
    await grab(pg, 'secim-all', id);
    await pg.evaluate(() => window.__ofis.loop.start(window.__ofis.loop.callback));
  }
  if (want('vs') || want('saha')) {
    await startGame(pg, id);
    if (want('saha')) {
      const st = await pg.evaluate(() => {
        const g = window.__ofis,
          G = g.scene.getScene('Game');
        window.__freeze();
        const atk = G.attackAnim.bind(G);
        let hit = null;
        G.attackAnim = () => (atk(), (hit = G.ps.frame.name));
        for (let f = 0; f < 60 * 45; f++) {
          G.p.hp = G.p.maxHp;
          hit = null;
          G.step(1 / 60);
          if (hit && f > 60 * 7) break;
        }
        g.step((window.__lt += 1), 1);
        return { hit, frame: G.ps.frame.name, tex: G.ps.texture.key };
      });
      console.log(id, JSON.stringify(st));
      await grab(pg, 'saha-all', id, { x: W / 2 - 98, y: H / 2 - 120, width: 196, height: 200 });
    }
    if (want('vs')) {
      const plan = await pg.evaluate(
        ([type, quote]) => {
          const S = window.__ofis.scene,
            U = S.getScene('UI');
          if (window.__ofis.loop.running) window.__freeze(); // seçim çekiminden sonra döngü yeniden koşuyor
          S.getScene('Game').events.emit('bossintro', { type, name: type, time: '11:00', quote });
          const p = U.intro.getData('plan');
          window.__run(10);
          return p;
        },
        [BOSS, `"${Q.first}" ${Q.tip}`],
      );
      let at = 10;
      for (const [k, ms] of [
        ['dinler', plan.moveAt - 60],
        ['imza', plan.moveAt + 760],
        ['laf', (plan.replyRead || plan.holdMs) - 300],
      ]) {
        await pg.evaluate((d) => window.__run(d), Math.max(0, ms - at));
        at = Math.max(at, ms);
        await grab(pg, `vs-all-${W}`, `${id} ${k}`);
      }
    }
  }
  await ctx.close();
}
/** kareleri tek görüntüde diz */
const sheet = async (group, cols, scale = 1) => {
  const cs = cells.filter((c) => c.group === group);
  if (!cs.length) return;
  const ctx = await b.newContext({ viewport: { width: 800, height: 600 } }),
    pg = await ctx.newPage(),
    url = await pg.evaluate(
      async ([list, C, k]) => {
        const im = await Promise.all(
            list.map(
              (c) =>
                new Promise((r) => {
                  const i = new Image();
                  i.onload = () => r(i);
                  i.src = `data:image/png;base64,${c.png}`;
                }),
            ),
          ),
          w = im[0].width * k,
          h = im[0].height * k,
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
          g.drawImage(i, x, y + 18, w, h);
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
await sheet(`vs-all-${W}`, 6);
await sheet('saha-all', 6, 1.5);
await sheet('secim-all', 6);
await b.close();
stop();
console.log('ERR', errs);
process.exit(errs.length ? 1 : 0);
