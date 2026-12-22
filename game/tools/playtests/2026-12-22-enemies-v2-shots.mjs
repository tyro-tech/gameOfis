// Düşman v2, bütün sıradan düşmanlar (Cenk 2026-12-22) sahada, ÖNİZLEME: oyun kodu değişmez. Atlas isteği yolda yakalanır: iki sette de Pınar v2, yalnız `new` setinde yeni düşman kareleri
// (`game/tools/enemy-atlas.mjs`). IT kadrosunun dokuları (`zw_*`) açılıştan sonra yerinde boyanır (aynı ölçü ve kare
// düzeni; ölüm 7 → 4 kare, artan yerler son karenin kopyası), böcek ve davet dokuları (`bug_*`) da aynı yolla; böylece çizim çağrısı ve doku sayısı iki sette aynıdır.
//   node game/tools/playtests/2026-12-22-enemies-v2-shots.mjs [klasör]   (BENCH=0 ölçümü, DARK=0 koyu zemini atlar, SECS=6)
//   → crowd-390-3.png (tüm tipler, Mute Bey, XP kâğıdı, latte), crowd-dark.png (koyu halı ve koridor, yakın plan),
//     220 düşmanla kare süresi (konsol).
// Tarayıcı bir kez açılır, sessiz (?test, --mute-audio, of_mute=1). Önce `npm run game:build`.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { enemyFrames } from '../enemy-atlas.mjs';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/enemies-v2-pilot'));
mkdirSync(OUT, { recursive: true });
const SECS = +(process.env.SECS ?? 6),
  BENCH = process.env.BENCH !== '0',
  DARK = process.env.DARK !== '0';
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };

const js = await build({
  stdin: {
    contents: `export * from './pinar-art'; export { LOOKS } from './roster';`,
    resolveDir: path.join(here, 'src/art'),
  },
  bundle: true,
  write: false,
  format: 'esm',
});
const art = await import(
  `data:text/javascript;base64,${Buffer.from(js.outputFiles[0].text).toString('base64')}`
);
const raw = (f, anchor) => {
  const c = f();
  return { w: c.w, h: c.h, d: Buffer.from(c.pixels()).toString('base64'), anchor };
};
const set = (o, anchor) => Object.fromEntries(Object.entries(o).map(([n, f]) => [n, raw(f, anchor)]));
const PINAR = set(art.PINAR_FRAMES, art.PINAR_ANCHOR),
  crew = new RegExp(`^(${art.LOOKS.map((L) => L.id).join('|')})_`),
  FOES = {},
  BUGS = {},
  CREW = Object.fromEntries(art.LOOKS.map((L) => [L.id, {}]));
for (const [n, f] of Object.entries(await enemyFrames())) {
  const v = { w: f.w, h: f.h, d: f.px.toString('base64'), anchor: f.anchor },
    id = crew.exec(n)?.[1];
  // açılışta tuvale çizilen dokular atlasa değil kendi dokusuna: `spawn` atlas karesini ararsa çapa ve fps değişir
  const bug = /^(hamam|fitne|kene|salyangoz|sinek|sahmeran)_walk_|^invite_\d/.test(n) && n.split('_')[0];
  if (id) CREW[id][n] = v;
  else if (bug) (BUGS[bug] ??= {})[n] = v;
  else FOES[n] = v;
}
const ATLAS = {
  png: readFileSync(path.join(here, 'public/assets/sprites.png')).toString('base64'),
  json: JSON.parse(readFileSync(path.join(here, 'public/assets/sprites.json'), 'utf8')),
};

const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: here });
const stop = () => server.exitCode === null && server.kill();
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const b = await chromium.launch({
  args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});

/** Atlasın altına kareleri satır satır dizer (boş sayfada tuvalle); aynı adlı kareler yeni yere bakar. */
async function patch(frames) {
  const pg = await b.newPage();
  const out = await pg.evaluate(
    async ({ frames, atlas }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${atlas.png}`;
      await img.decode();
      const at = {};
      let x = 1,
        y = img.height + 1,
        row = 0;
      for (const [n, f] of Object.entries(frames)) {
        if (x + f.w + 1 > img.width) [x, y, row] = [1, y + row + 2, 0];
        at[n] = [x, y];
        x += f.w + 2;
        row = Math.max(row, f.h);
      }
      const cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = y + row + 1;
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0);
      const json = atlas.json;
      for (const [n, { w, h, d, anchor }] of Object.entries(frames)) {
        const [fx, fy] = at[n];
        g.putImageData(
          new ImageData(
            Uint8ClampedArray.from(atob(d), (c) => c.charCodeAt(0)),
            w,
            h,
          ),
          fx,
          fy,
        );
        json.frames[n] = {
          frame: { x: fx, y: fy, w, h },
          rotated: false,
          trimmed: false,
          spriteSourceSize: { x: 0, y: 0, w, h },
          sourceSize: { w, h },
          anchor,
        };
      }
      json.meta.size = { w: cv.width, h: cv.height };
      return { json, png: cv.toDataURL('image/png').split(',')[1], size: [cv.width, cv.height] };
    },
    { frames, atlas: ATLAS },
  );
  await pg.close();
  return out;
}

const errs = [];
const AT = { old: await patch(PINAR), new: await patch({ ...PINAR, ...FOES }) };
console.log('atlas (önizleme):', AT.old.size, '→', AT.new.size);

async function open(name) {
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
  });
  const pg = await ctx.newPage(),
    at = AT[name];
  pg.setDefaultTimeout(60000);
  pg.on('pageerror', (e) => errs.push(`${name} ${e.message}`));
  await pg.route('**/assets/sprites.png*', (r) =>
    r.fulfill({ contentType: 'image/png', body: Buffer.from(at.png, 'base64') }),
  );
  await pg.route('**/assets/sprites.json*', (r) => r.fulfill({ json: at.json }));
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&ocak=0&seed=7`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0);
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
  await pg.waitForTimeout(500);
  // kadro dokuları: yerinde boya (walk 6 + death 7, 40 px adım)
  if (name === 'new')
    await pg.evaluate((crew) => {
      for (const [id, fr] of Object.entries(crew)) {
        const t = window.__ofis.textures.get(`zw_${id}`),
          g = t.getContext();
        g.clearRect(0, 0, t.width, t.height);
        const names = [
          ...[0, 1, 2, 3, 4, 5].map((i) => `${id}_walk_${i}`),
          ...[0, 1, 2, 3, 3, 3, 3].map((i) => `${id}_death_${i}`),
        ];
        names.forEach((n, i) => {
          const { w, h, d } = fr[n];
          g.putImageData(
            new ImageData(
              Uint8ClampedArray.from(atob(d), (c) => c.charCodeAt(0)),
              w,
              h,
            ),
            i * w,
            0,
          );
        });
        t.refresh();
      }
    }, CREW);
  if (name === 'new')
    await pg.evaluate((bugs) => {
      for (const [id, fr] of Object.entries(bugs)) {
        const t = window.__ofis.textures.get(`bug_${id}`),
          g = t.getContext();
        g.clearRect(0, 0, t.width, t.height);
        Object.values(fr).forEach(({ w, h, d }, i) =>
          g.putImageData(
            new ImageData(
              Uint8ClampedArray.from(atob(d), (c) => c.charCodeAt(0)),
              w,
              h,
            ),
            i * w,
            0,
          ),
        );
        t.refresh();
      }
    }, BUGS);
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.evaluate(() => (window.__ofis.scene.getScene('Game').iv.card = 0)); // Mülakat açılış kartı kapansın
  await pg.waitForTimeout(400);
  return { ctx, pg };
}

/** n düşmanı görüş kutusuna sabit tohumla dizer (sarsılmış ızgara); boss isteğe bağlı. */
const stage = (pg, n, boss, dx = 0, dy = 0) =>
  pg.evaluate(
    async ([n, boss, dx, dy]) => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        p = G.p,
        raf = () => new Promise((res) => requestAnimationFrame(res));
      G.w = {};
      G.spawnT = 1e9;
      G.timeline.q = [];
      for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
      G.step(1 / 60);
      let bo;
      if (boss) {
        G.runEvent({ t: G.t, do: 'boss', type: 'mute', time: '00:00', quote: '' });
        U.intro?.destroy();
        U.intro = undefined;
        G.holdForReveal(false);
        G.slowmo = 0;
        bo = G.bosses.find((e) => e.type === 'mute' && !e.dead);
        for (const e of [...G.en]) if (!e.dead && e !== bo) G.kill(e, true);
      }
      p.x += dx;
      p.y += dy;
      for (let i = 0; i < 60; i++) {
        p.hp = p.maxHp;
        if (bo) {
          bo.x = p.x + 62;
          bo.y = p.y - 24;
          for (const k of Object.keys(bo.atk.t)) bo.atk.t[k] = 99;
        }
        G.step(1 / 60);
      }
      for (let i = 0; i < 4; i++) await raf();
      const SPECIAL =
        'yalaka dakika torpilli kidemli fikir hediye kseg dasher wa cal onay invite hamam fitne kene salyangoz sinek sahmeran'.split(
          ' ',
        );
      let s = 11;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
        v = G.cameras.main.worldView,
        q = Math.sqrt((v.width * v.height) / (n * 1.22)),
        at = [];
      for (let y = v.y + 14; y < v.bottom + 10; y += q)
        for (let x = v.x + 6; x < v.right; x += q)
          at.push([x + (rnd() - 0.5) * q * 0.9, y + (rnd() - 0.5) * q * 0.9, rnd()]);
      // kahraman ve boss çevresi açık: silahlı oyundaki halka boşluk
      const free = at.filter(
        ([x, y]) =>
          Math.hypot(x - p.x, (y - p.y) * 1.1) > 34 && (!bo || Math.hypot(x - bo.x, y - bo.y + 18) > 36),
      );
      while (free.length > n) free.splice(Math.floor(rnd() * free.length), 1);
      for (const [x, y, k] of free) {
        // üçte biri zombi ve kadrosu, onda biri mail/bot, kalanı özel tipler (oyundakinden sık: hepsi görünsün)
        const e = G.spawn(
          k < 0.34
            ? 'zombie'
            : k < 0.4
              ? 'mail'
              : k < 0.45
                ? 'bot'
                : SPECIAL[Math.floor(((k - 0.45) / 0.55) * SPECIAL.length)],
          x,
          y,
        );
        e.face = x > p.x ? -1 : 1;
        e.spr.anims.setProgress(rnd()); // adımlar karışık
      }
      p.face = 1;
      p.hurt = 0;
      G.bubbles = [];
      return { zoom: G.cameras.main.zoom, view: [v.width, v.height], en: G.en.filter((e) => !e.dead).length };
    },
    [n, boss, dx, dy],
  );

{
  const { ctx, pg } = await open('new'),
    settle = () =>
      pg.evaluate(async () => {
        const G = window.__ofis.scene.getScene('Game'),
          raf = () => new Promise((res) => requestAnimationFrame(res)),
          p = G.p;
        // yerde XP kâğıtları, havada latte: düşmanın önünde okunuyor mu
        for (let i = 0; i < 26; i++) {
          const a = i * 2.4,
            d = 26 + i * 4.6;
          G.addGem(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 1.3, i % 5 ? 1 : 5);
        }
        G.step(1 / 60);
        for (const [x, y] of [
          [30, -40],
          [-34, -22],
          [-46, 30],
          [38, 34],
          [8, 58],
        ])
          G.add.image(p.x + x, p.y + y, 'pxfx', 'latte_proj_0').setDepth(1e5);
        p.hurt = 0;
        p.hp = p.maxHp;
        G.bubbles = [];
        for (let i = 0; i < 20; i++) await raf();
        const spr = G.ps;
        spr.play = () => spr;
        spr.anims.stop();
        spr.setFrame('pinar_walk_1');
        for (let i = 0; i < 3; i++) await raf();
      }),
    r = await stage(pg, 200, true);
  await settle();
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: path.join(OUT, 'crowd-390-3.png') });
  console.log('kalabalık', JSON.stringify(r));
  await ctx.close();
}
if (DARK) {
  // koyu halı: Pınar sağdaki lacivert odaya; HUD dışında kalan orta bölge
  const d = await open('new'),
    q = await stage(d.pg, 200, false, +(process.env.DX ?? 320), +(process.env.DY ?? 0));
  await d.pg.waitForTimeout(500);
  await d.pg.screenshot({
    path: path.join(OUT, 'crowd-dark.png'),
    clip: { x: 0, y: 120, width: 390, height: 480 },
  });
  console.log('koyu zemin', JSON.stringify(q));
  await d.ctx.close();
}

// kare süresi: 220 düşman, gerçek döngü, silahsız; A/B/A/B (makine yükü kayması dengelensin)
if (BENCH) {
  const all = { old: [], new: [] };
  for (const name of ['old', 'new', 'old', 'new']) {
    const { ctx, pg } = await open(name);
    const cdp = await ctx.newCDPSession(pg);
    await stage(pg, 220, false);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const r = await pg.evaluate(
      (secs) =>
        new Promise((res) => {
          const game = window.__ofis,
            G = game.scene.getScene('Game'),
            ft = [],
            work = [];
          G.manual = false;
          G.loop.reset();
          let t0 = 0,
            last = 0;
          const pre = () => (t0 = performance.now()),
            post = () => t0 && work.push(performance.now() - t0),
            keep = setInterval(() => (G.p.hp = G.p.maxHp), 40),
            begin = performance.now() + 1500;
          game.events.on('prestep', pre);
          game.events.on('postrender', post);
          const loop = (t) => {
            if (t < begin) work.length = 0;
            else ft.push(t - last);
            last = t;
            if (t < begin + secs * 1000) return requestAnimationFrame(loop);
            game.events.off('prestep', pre);
            game.events.off('postrender', post);
            clearInterval(keep);
            const q = (a, p) => +[...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))].toFixed(2);
            res({
              n: ft.length,
              ft50: q(ft, 0.5),
              ft95: q(ft, 0.95),
              work50: q(work, 0.5),
              work95: q(work, 0.95),
              en: G.en.filter((e) => !e.dead).length,
            });
          };
          requestAnimationFrame(loop);
        }),
      SECS,
    );
    all[name].push(r);
    console.log('ölçüm', name, JSON.stringify(r));
    await ctx.close();
  }
}
await b.close();
stop();
console.log(`kareler: ${OUT} · hata ${errs.length}`, errs.slice(0, 3));
