// Mürekkep kahraman seti oyunda (Cenk 2026-12-22; art/hero-looks.ts `ink(...)`): seçim, HUD, boss sahnesi, saha, giriş.
//   DIST=<dist> node game/tools/playtests/2026-12-22-ink-wire-shots.mjs [klasör]   (varsayılan docs/generated/ink-wire)
//   KADRO=1 ONLY=- PARCA=secim,vs,saha,hud,lodos,gul: bütün kadro · ONLY=secim,hud,vs,saha,giris,perf · KIM=ids · BOSS=can · PC=1440x900x1. Önce `npm run game:build`.
// Tek tarayıcı, sanal saat. Sessiz: ?test, --mute-audio, of_mute=1.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/ink-wire')),
  DIST = path.resolve(process.env.DIST || path.join(here, 'dist')),
  want = (n) => !process.env.ONLY || process.env.ONLY.split(',').includes(n),
  BOSS = process.env.BOSS || 'can',
  [W, H] = [390, 844],
  json = (f) => JSON.parse(readFileSync(path.join(here, 'src/data', f), 'utf8')),
  Q = json('bossq.json')[BOSS] ?? json('bossq.json').mute,
  NAMES = json('ed.json'),
  MOD = json('bossmod.json').mods.liste,
  IDS = Object.keys(json('persona.json')).filter((k) => !k.startsWith('_')),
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
    window.__run = (ms, step = 25) => {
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
  cells.push({
    group,
    label,
    png: (
      await pg.screenshot({
        clip,
        scale: ['saha-390', 'saha', 'hud', 'hud-kadro', 'gul'].includes(group) ? 'device' : 'css',
      })
    ).toString('base64'),
  });
  console.log(group, label);
};
const startGame = async (pg, persona, iv = false) => {
  await pg.evaluate(
    ([p, iv]) =>
      window.__ofis.scene.getScenes(true)[0].scene.start('Game', { persona: p, seed: 7, manual: true, iv }),
    [persona, iv],
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(250);
};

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

const PC = (process.env.PC || '1920x1080x1').split('x').map(Number);
const card = async (pg, id) => {
  for (
    let i = await pg.evaluate(
      (p) => window.__ofis.scene.getScene('Title').pages.findIndex((q) => q.id === p),
      id,
    );
    i > 0;
    i--
  ) {
    await pg.keyboard.press('ArrowRight');
    await pg.evaluate(() => window.__run(420, 20));
  }
};
if (want('perf')) {
  const runs = [];
  let tex = 0;
  for (let i = 0; i < 5; i++) {
    const { ctx, pg, boot } = await open();
    runs.push(boot);
    tex = await pg.evaluate(() => window.__tex());
    await ctx.close();
  }
  runs.sort((a, c) => a - c);
  console.log(JSON.stringify({ bootMs: runs, median: runs[2], texMB: tex }));
}
if (want('secim'))
  for (const [group, w, h, d, ids] of [
    ['secim-390', 390, 844, 3, ['pinar', 'mahmut']],
    ['secim-390', 320, 568, 2, ['pinar']],
    ['secim-pc', ...PC, ['pinar', 'mahmut']],
    ['secim-pc', 1440, 900, 1, ['pinar']],
  ])
    for (const id of ids) {
      const { ctx, pg } = await open(w, h, d);
      await pg.evaluate(() => window.__freeze());
      await card(pg, id);
      await grab(pg, group, `${id} ${w}`);
      await ctx.close();
    }
await sheet('secim-390', 3);
await sheet('secim-pc', 2, 0.6);
if (want('hud'))
  for (const [w, h, d] of [[390, 844, 3], [320, 568, 2], PC]) {
    const { ctx, pg } = await open(w, h, d);
    await startGame(pg, 'pinar');
    await pg.evaluate(() => {
      window.__freeze();
      for (let f = 0; f < 120; f++) window.__ofis.scene.getScene('Game').step(1 / 60);
      window.__run(2500, 100);
    });
    await grab(pg, 'hud', `${w}@${d}`, { x: 0, y: 0, width: Math.min(w, 420), height: w > h ? 230 : 120 });
    await ctx.close();
  }
await sheet('hud', 1);
if (want('giris'))
  for (const id of process.env.KIM?.split(',') ?? ['pinar', 'mahmut']) {
    const { ctx, pg } = await open();
    await pg.evaluate((p) => {
      window.__freeze();
      window.__ofis.scene.getScenes(true)[0].scene.start('HeroIntro', { id: p, persona: p });
      window.__run(700);
    }, id);
    for (let i = 0; i < 4; i++) {
      await grab(pg, 'giris-390', `${id} ${700 + i * 350}`);
      await pg.evaluate(() => window.__run(350));
    }
    await ctx.close();
  }
await sheet('giris-390', 4);
/** boss kartını aç, planı döndür */
const intro = (pg, type, extra = {}) =>
    pg.evaluate(
      ([t, name, quote, x]) => {
        const S = window.__ofis.scene,
          U = S.getScene('UI');
        window.__freeze();
        U.introTipsForce = !!x.tips;
        S.getScene('Game').events.emit('bossintro', { type: t, name, time: '11:00', quote, ...x });
        const p = U.intro.getData('plan');
        window.__run(10);
        return p;
      },
      [type, NAMES[type]?.name ?? type, `"${Q.first}" ${Q.tip}`, extra],
    ),
  figInfo = (pg) =>
    pg.evaluate(() => {
      const L = window.__ofis.scene.getScene('UI').intro.getData('layout'),
        H =
          window.__ofis.scene.getScene('UI').scale.height /
          window.__ofis.scene.getScene('UI').cameras.main.zoom;
      return JSON.stringify({ hero: +(L.heroFig.box.h / H).toFixed(3), sc: L.heroFig.sc, bossSc: L.sc });
    });
// en uzun cevap: onaylı iki cümle üst üste (üç satır)
const LONG = {
  fixed: true,
  quote: `"${json('vs-lines.json')[BOSS]?.pinar?.boss ?? ''}" ${Q.tip}`,
  reply: "Ben de CV'mi güncelledim. Gerekçe sonra. Ben de CV'mi güncelledim.",
};
const PCS = process.env.PC ? [PC] : [PC, [1440, 900, 1]];
if (want('vs'))
  for (const [group, [w, h, d]] of [['vs-390', [390, 844, 3]], ...PCS.map((q) => ['vs-pc', q])])
    for (const [id, kips, extra] of [
      ['pinar', ['dinler', 'gerilir', 'fırlatır', 'laf'], {}],
      ['mahmut', ['fırlatır'], {}],
      ...(group === 'vs-pc' ? [['pinar', ['uzun laf'], LONG]] : []),
    ]) {
      const { ctx, pg } = await open(w, h, d);
      await startGame(pg, id);
      const plan = await intro(pg, BOSS, extra),
        end = (plan.replyRead || plan.holdMs) - 300,
        when = {
          dinler: plan.moveAt - 60,
          gerilir: plan.moveAt + 120,
          fırlatır: plan.moveAt + 420,
          laf: end,
          'uzun laf': end,
        };
      let at = 10;
      for (const k of kips) {
        await pg.evaluate((dt) => window.__run(dt), Math.max(0, when[k] - at));
        at = Math.max(at, when[k]);
        await grab(pg, group, `${id} ${k} ${w}`);
      }
      console.log(group, w, id, await figInfo(pg));
      await ctx.close();
    }
await sheet('vs-390', 5);
await sheet('vs-pc', process.env.PC ? 2 : 3, 0.6);
// ZOR=1: her boss, gündem plakası + ilk-kez ipuçlarıyla (SIZE=1920x1080x1,…); GECIS=1: girişten kesite geçiş kareleri
if (process.env.ZOR) {
  for (const q of (process.env.SIZE || '1920x1080x1,1440x900x1').split(',')) {
    const [w, h, d] = q.split('x').map(Number);
    for (const t of (process.env.BOSSES || 'kuyruk,can,bedo,gm,m55,mute,sizi').split(',')) {
      const { ctx, pg } = await open(w, h, d);
      await startGame(pg, process.env.HERO || 'pinar');
      const plan = await intro(pg, t, process.env.ZOR === '2' ? {} : { tips: 1, mod: MOD });
      await pg.evaluate((dt) => window.__run(dt), (plan.replyRead || plan.holdMs) - 200);
      await grab(pg, 'zor', `${t} ${w}x${h}`);
      console.log(t, q, await figInfo(pg));
      await ctx.close();
    }
  }
  await sheet('zor', 3, 0.6);
}
if (process.env.GECIS) {
  const { ctx, pg } = await open(...PC);
  await startGame(pg, 'pinar');
  const plan = await intro(pg, BOSS);
  let at = 10;
  for (const ms of [-60, 10, 50, 90, 130, 180, 260].map((v) => plan.bossAt + v)) {
    await pg.evaluate((dt) => window.__run(dt, 10), ms - at);
    at = ms;
    await grab(pg, 'gecis', `${ms - plan.bossAt} ms`);
  }
  await ctx.close();
  await sheet('gecis', 4, 0.5);
}
if (want('saha')) {
  const { ctx, pg } = await open();
  await startGame(pg, 'pinar');
  await pg.evaluate(() => window.__freeze());
  // bekler, yürür, ilk atış (elden çıkış ve sonrası); kart açılmadan önce biter
  const clip = { x: W / 2 - 97, y: H / 2 - 110, width: 194, height: 200 };
  for (const kip of ['bekler', 'yürür', 'atar', 'atar +']) {
    const f = await pg.evaluate((w) => {
      const G = window.__ofis.scene.getScene('Game'),
        go = (n, stop = () => false) => {
          for (let i = 0; i < n && !stop(); i++) {
            G.p.hp = G.p.maxHp;
            G.step(1 / 60);
            if (i % 6 === 5) window.__run(100, 100);
          }
        };
      if (w === 'yürür') G.joy = { ox: 200, oy: 400, x: 250, y: 420 };
      if (w === 'atar') {
        const a = G.attackAnim.bind(G);
        let hit = false;
        G.attackAnim = () => (a(), (hit = true));
        go(60 * 20, () => hit);
      } else if (w === 'atar +') window.__run(90, 30);
      else go(40);
      G.joy = null;
      window.__run(1, 1);
      return G.ps.frame.name;
    }, kip);
    await grab(pg, 'saha-390', `${kip} ${f}`, clip);
  }
  await ctx.close();
}
await sheet('saha-390', 4);
// KADRO=1: on bir kişi yan yana (seçim, boss sahnesi, saldırı anı), Lodos ve Gül sekiz yönde; ONLY ile parça parça
if (process.env.KADRO) {
  const ids = (process.env.KIM || IDS.join(',')).split(','),
    kad = (n) => !process.env.PARCA || process.env.PARCA.split(',').includes(n);
  if (kad('secim'))
    for (const [group, w, h, d] of [
      ['secim-390', 390, 844, 3],
      ['secim-pc', 1440, 900, 1],
    ]) {
      const { ctx, pg } = await open(w, h, d),
        at = await pg.evaluate(() => {
          window.__freeze();
          return window.__ofis.scene.getScene('Title').pages.map((q) => q.id);
        });
      for (const id of at) {
        if (ids.includes(id)) await grab(pg, group, id);
        await pg.keyboard.press('ArrowRight');
        await pg.evaluate(() => window.__run(420, 20));
      }
      await ctx.close();
    }
  if (kad('vs'))
    for (const [group, w, h, d] of [
      ['vs-390', 390, 844, 3],
      ['vs-pc', 1440, 900, 1],
    ])
      for (const id of ids) {
        const { ctx, pg } = await open(w, h, d);
        await startGame(pg, id);
        const plan = await intro(pg, BOSS);
        // imza vuruşunun içi; ANLAR=1 her imza karesi ve söz
        const seq = await pg.evaluate(() => {
          const L = window.__ofis.scene.getScene('UI').intro.getData('fig');
          return L ? { move: L.move, hit: L.hit } : null;
        });
        const move = seq?.move ?? [[0, 420]],
          hit = seq?.hit ?? 0,
          t0 = (k) => move.slice(0, k).reduce((a, m) => a + m[1], 0) + Math.min(150, move[k][1] / 2);
        let at = 10;
        const go = async (t, label) => {
          await pg.evaluate((dt) => window.__run(dt), Math.max(0, t - at));
          at = Math.max(at, t);
          await grab(pg, group, label);
        };
        if (process.env.ANLAR) {
          for (let k = 0; k < move.length; k++) await go(plan.moveAt + t0(k), `${id} imza ${k}`);
          await go((plan.replyRead || plan.holdMs) - 300, `${id} laf`);
        } else await go(plan.moveAt + t0(hit), id);
        console.log(group, id, await figInfo(pg));
        await ctx.close();
      }
  const clip = { x: W / 2 - 97, y: H / 2 - 110, width: 194, height: 200 };
  if (kad('saha'))
    for (const id of ids) {
      const { ctx, pg } = await open();
      await startGame(pg, id);
      await pg.evaluate(() => {
        window.__freeze();
        const G = window.__ofis.scene.getScene('Game'),
          a = G.attackAnim.bind(G);
        let hit = false;
        G.attackAnim = () => (a(), (hit = true));
        for (let i = 0; i < 1200 && !hit; i++) {
          G.p.hp = G.p.maxHp;
          G.step(1 / 60);
          if (i % 6 === 5) window.__run(100, 100);
        }
        for (let i = 0; i < 3; i++) G.step(1 / 60);
        window.__run(20, 20);
      });
      await grab(
        pg,
        'saha',
        `${id} ${await pg.evaluate(() => window.__ofis.scene.getScene('Game').ps.frame.name)}`,
        clip,
      );
      await ctx.close();
    }
  if (kad('hud'))
    for (const [w, h, d, list] of [
      [390, 844, 3, ids],
      [320, 568, 2, ids.filter((i) => ['pinar', 'mahmut', 'nuri'].includes(i))],
    ])
      for (const id of list) {
        const { ctx, pg } = await open(w, h, d);
        await startGame(pg, id);
        await pg.evaluate(() => (window.__freeze(), window.__run(600, 100)));
        await grab(pg, 'hud-kadro', `${id} ${w}`, { x: 0, y: 0, width: 190, height: 100 });
        await ctx.close();
      }
  // silahı sekiz yönde: yön = son hareket; tek hedef 60 px ötede, başka düşman yok
  const DIRS = [
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [-1, -1],
      [0, -1],
      [1, -1],
    ],
    /** `iv`: Mülakat (Lodos baktığı yöne); yoksa Hikâye (en yakına) */
    eight = async (group, id, w, iv, wait, half = 185) => {
      const { ctx, pg } = await open();
      await startGame(pg, id, iv);
      await pg.evaluate(() => {
        window.__freeze();
        const G = window.__ofis.scene.getScene('Game');
        if (G.iv) G.iv.card = 0;
        G.t = 150;
        window.__run(1500, 100);
      });
      for (const [dx, dy] of DIRS) {
        await pg.evaluate(
          ([x, y, w, k]) => {
            const G = window.__ofis.scene.getScene('Game'),
              p = G.p,
              L = Math.hypot(x, y),
              step = (n, keep) => {
                for (let i = 0; i < n; i++) {
                  G.spawnT = 1e9;
                  for (const e of G.en) if (!e.dead && e !== keep) G.kill(e, true);
                  p.hp = p.maxHp;
                  G.step(1 / 60);
                  window.__run(16, 16);
                }
              };
            G.w = {};
            step(70);
            const e = G.spawn('zombie', p.x + (x / L) * 60, p.y + (y / L) * 60);
            e.maxhp *= 50;
            e.hp = e.maxhp;
            e.spd = 0;
            [p.dx, p.dy] = [x / L, y / L];
            if (x) p.face = x;
            G.w = { ...w };
            for (const q in w) G.wt[q] = 0;
            step(k, e);
          },
          [dx, dy, w, wait],
        );
        await grab(pg, group, `${Object.keys(w)[0]} ${dx},${dy}`, {
          x: W / 2 - half,
          y: H / 2 - half,
          width: half * 2,
          height: half * 2 - 10,
        });
      }
      await ctx.close();
    };
  if (kad('lodos')) {
    await eight('lodos', 'erhan', { lodos: 3 }, true, 6);
    await eight('lodos', 'erhan', { poyraz: 1 }, true, 6);
  }
  if (kad('gul')) await eight('gul', 'nuri', { gul: 1 }, false, 2, 50);
  await sheet('secim-390', 6);
  await sheet('secim-pc', 4, 0.6);
  await sheet('vs-390', 6);
  await sheet('vs-pc', 4, 0.6);
  await sheet('saha', 6);
  await sheet('hud-kadro', 5, 0.7);
  await sheet('lodos', 4);
  await sheet('gul', 4);
}
await b.close();
stop();
console.log('ERR', errs);
process.exit(errs.length ? 1 : 0);
