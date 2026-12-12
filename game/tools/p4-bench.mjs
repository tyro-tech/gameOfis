#!/usr/bin/env node
// Phaser 4 geçişi (P4b) kare süresi ölçümü, headless Chromium. Gerçek döngü (manual değil): Pınar, sabit tohum, 16:30
// kalabalığı (saat sabit) + boss, daire yürüyüşü, can sabit, olay çizelgesi boş; `requestAnimationFrame` aralıkları (dünya adımından bağımsız).
// Önce derle (npm run game:build). Birden çok dist verilirse A/B/A/B sırayla koşar (yük kaymasını dengeler).
// Sessiz: ?test, of_mute=1, --mute-audio. Sonuç: ortalama fps, p50/p95/p99 kare süresi, 20/33 ms üstü kare.
// Kullanım: node game/tools/p4-bench.mjs [--secs 60] [--runs 3] [--json çıktı.json] ad=dist-klasörü [ad=dist-klasörü…]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const argv = process.argv.slice(2);
const opt = (k, d) => {
  const i = argv.indexOf(k);
  if (i < 0) return d;
  const v = argv[i + 1];
  argv.splice(i, 2);
  return v;
};
const SECS = +opt('--secs', 60);
const RUNS = +opt('--runs', 3);
const JSON_OUT = opt('--json', '');
const DISTS = (argv.length ? argv : [`v=${path.join(gameDir, 'dist')}`]).map((a) => {
  const [name, dir] = a.split('=');
  return { name, dir: path.resolve(dir) };
});

const freePort = () =>
  new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  });
async function serve(dir) {
  const port = await freePort();
  const p = spawn('npx', ['vite', 'preview', '--outDir', dir, '--port', String(port), '--strictPort'], {
    cwd: gameDir,
  });
  await new Promise((res, rej) => {
    const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
    p.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(to), res()));
  });
  return { port, stop: () => p.kill('SIGTERM') };
}

/** kare süreleri (ms) → özet; saf */
export function summarize(ft) {
  const s = [...ft].sort((a, b) => a - b),
    q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))],
    sum = ft.reduce((a, b) => a + b, 0);
  return {
    frames: ft.length,
    fps: +((1000 * ft.length) / sum).toFixed(1),
    p50: +q(0.5).toFixed(2),
    p95: +q(0.95).toFixed(2),
    p99: +q(0.99).toFixed(2),
    over20: ft.filter((x) => x > 20).length,
    over33: ft.filter((x) => x > 33.4).length,
  };
}

const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 3,
  gold: 0,
  earned: 0,
  up: {},
  runs: 3,
  wins: 3,
  fesih: 0,
};
// GPU (Metal) ile: varsayılan headless SwiftShader (yazılım GL) DPR 3 tuvalde 4-6 fps verir, ölçü anlamsız
const b = await chromium.launch({
  args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const servers = await Promise.all(DISTS.map((d) => serve(d.dir)));
const results = Object.fromEntries(DISTS.map((d) => [d.name, []]));
const works = Object.fromEntries(DISTS.map((d) => [d.name, []]));
/** adım işi (ms): ortalama ve p95 */
function workSum(w) {
  const s = [...w].sort((a, b) => a - b);
  return {
    workAvg: +(w.reduce((a, b) => a + b, 0) / Math.max(1, w.length)).toFixed(2),
    workP95: +(s[Math.floor(0.95 * s.length)] ?? 0).toFixed(2),
  };
}
const errs = [];
let gpu = '';

async function runOnce(i) {
  const ctx = await b.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    hasTouch: true,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${DISTS[i].name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${DISTS[i].name} CONSOLE ${m.text()}`));
  const url = `http://localhost:${servers[i].port}/?test`;
  await pg.goto(url);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate((S) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(S));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  if (!gpu)
    gpu = await pg.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl');
      const ext = gl?.getExtension('WEBGL_debug_renderer_info');
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'bilinmiyor';
    });
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7 }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 30000 });
  // 16:30 kalabalığı: saati ileri al, birkaç saniye yığılsın; tüm silahlar (efekt yükü) + bir boss
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.t = 740;
    G.timeline.q = []; // olay çizelgesi boş: ara sahne/seçim kartı ölçümü durdurmasın
    for (const id of ['latte', 'faks', 'legacy', 'kase', 'excel', 'lazer']) G.w[id] = 3; // son kademe (T30g)
    G.recompute();
    G.spawnRing('gm');
    let f = 0;
    window.__benchTick = setInterval(() => {
      f++;
      G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 9) * 30, y: 400 + Math.sin(f / 7) * 30 };
      G.p.hp = G.p.maxHp;
      G.t = 740; // saat 16:30'da kalır: kalabalık yoğunluğu sabit, gün bitmez
      if (G.choosing) G.choose(G.options[0]);
    }, 100);
  });
  await pg.waitForTimeout(4000); // ısınma
  const r = await pg.evaluate(
    (secs) =>
      new Promise((res) => {
        const ft = [],
          work = [];
        let last = performance.now(),
          t0 = 0;
        // ana iş parçacığı yükü: Phaser adımı (update + render komutları) başından sonuna; vsync'ten bağımsız pay
        const game = window.__ofis;
        const pre = () => (t0 = performance.now()),
          post = () => t0 && work.push(performance.now() - t0);
        game.events.on('prestep', pre);
        game.events.on('postrender', post);
        const end = last + secs * 1000;
        const G = window.__ofis.scene.getScene('Game');
        const loop = (t) => {
          ft.push(t - last);
          last = t;
          if (t < end) requestAnimationFrame(loop);
          else {
            game.events.off('prestep', pre);
            game.events.off('postrender', post);
            res({ ft, work, enemies: G.en.length, bosses: G.bosses.filter((e) => !e.dead).length, t: G.t });
          }
        };
        requestAnimationFrame((t) => {
          last = t;
          requestAnimationFrame(loop);
        });
      }),
    SECS,
  );
  await ctx.close();
  return r;
}

for (let k = 0; k < RUNS; k++)
  for (let i = 0; i < DISTS.length; i++) {
    const r = await runOnce(i);
    const s = { ...summarize(r.ft), ...workSum(r.work) };
    results[DISTS[i].name].push(r.ft);
    works[DISTS[i].name].push(r.work);
    console.log(
      `${DISTS[i].name} koşu ${k + 1}: ${JSON.stringify(s)} düşman ${r.enemies} boss ${r.bosses} saat t=${Math.round(r.t)}`,
    );
  }
console.log('GPU:', gpu);
const table = {};
for (const d of DISTS)
  table[d.name] = { ...summarize(results[d.name].flat()), ...workSum(works[d.name].flat()) };
console.log('TOPLAM', JSON.stringify(table, null, 1));
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ gpu, secs: SECS, runs: RUNS, table }, null, 1));
for (const s of servers) s.stop();
await b.close();
console.log('ERR', JSON.stringify(errs));
process.exit(errs.length ? 1 : 0);
