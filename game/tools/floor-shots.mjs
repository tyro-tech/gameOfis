#!/usr/bin/env node
// F6M kat planı: önce/sonra kareleri + ofis katmanı ölçümü (nesne sayısı, Graphics komutu, Office.update süresi).
// E6: GameScene.step ortalaması (stepMsAvg, duvar çarpışması dahil) ve kurulan duvar ızgarası bloğu (wallBlocks).
// Telefon 402×874 DPR 3 dokunmatik ve PC 1920×1080 DPR 1. Dünya `manual: true`, tohum 7: iki sürümde aynı run.
// Kareler: oyun başı (lobi) ve 2 dk (oyun içi 120 sn simülasyon, sağ alta yürüyüş) sonra uzak bölge.
// Sessiz: ?test, of_mute=1, --mute-audio.
// WALLS=1 / WALLS=0: duvar çarpışması zorla açık / kapalı (`?walls=`); yoksa veri bayrağı (E6b önce/sonra ölçümü).
// Kullanım: node game/tools/floor-shots.mjs <çıktı> ad=dist-klasörü [ad=dist-klasörü…]
//   → <çıktı>/f6m-<ad>-<cihaz>-<lobby|far>.png, iki ad verilirse <çıktı>/f6m-compare-<cihaz>.png; ölçüm stdout'a JSON
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const [outArg, ...distArgs] = process.argv.slice(2);
const WALLQ = process.env.WALLS === '1' ? '&walls=1' : process.env.WALLS === '0' ? '&walls=0' : '';
const OUT = path.resolve(outArg ?? path.join(gameDir, 'tests/shots-floor'));
mkdirSync(OUT, { recursive: true });
const DISTS = (distArgs.length ? distArgs : [`after=${path.join(gameDir, 'dist')}`]).map((a) => {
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
const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 2,
  gold: 640,
  earned: 900,
  runs: 3,
  wins: 3,
  kills: 420,
};
const DEVICES = [
  { id: 'phone', w: 402, h: 874, dsf: 3, touch: true, sa: '47,34' },
  { id: 'pc', w: 1920, h: 1080, dsf: 1, touch: false, sa: '0,0' },
];
const b = await chromium.launch({
  args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const errs = [];
const results = [];

/** ofis katmanını say: zemin/mobilya derinliği (< −8,5e5) ya da monitör ışığı; Graphics komutları */
const COUNT = `(() => {
  const G = window.__ofis.scene.getScene('Game');
  let objects = 0, cmds = 0;
  for (const o of G.children.list) {
    if (!(o.depth < -8.5e5 || o.name === 'light')) continue;
    objects++;
    if (o.commandBuffer) cmds += o.commandBuffer.length;
  }
  return { objects, cmds };
})()`;

async function capture(dist, port, dev) {
  const ctx = await b.newContext({
    viewport: { width: dev.w, height: dev.h },
    deviceScaleFactor: dev.dsf,
    hasTouch: dev.touch,
    isMobile: dev.touch,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${dist.name} ${dev.id} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${dist.name} ${dev.id} CONSOLE ${m.text()}`));
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 30000 });
  const go = async (from, to, data) => {
    for (let k = 0; k < 4; k++) {
      await pg.evaluate(([f, t, d]) => window.__ofis.scene.getScene(f).scene.start(t, d), [from, to, data]);
      const ok = await pg
        .waitForFunction((t) => window.__ofis?.scene.isActive(t), to, { timeout: 6000 })
        .then(() => true)
        .catch(() => false);
      if (ok) return;
    }
    throw new Error(`sahne açılmadı: ${to} ${JSON.stringify(errs)}`);
  };
  const shot = (name) => pg.screenshot({ path: path.join(OUT, `f6m-${dist.name}-${dev.id}-${name}.png`) });
  await pg.goto(`http://localhost:${port}/?test&modes=0&sa=${dev.sa}${WALLQ}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await active('Title');
  await pg.waitForTimeout(1200);
  await go('Title', 'Game', { persona: 'pinar', seed: 7, manual: true });
  await active('UI');
  await pg.waitForTimeout(800);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    for (let i = 0; i < 30; i++) G.step(1 / 60);
  });
  await pg.waitForTimeout(1500);
  await shot('lobby');

  // ölçüm: Office.update'i sar; her karede 3 adım yürüyüş (≈ 3 × telefon hızı), 400 kare
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      o = G.office,
      f = o.update.bind(o);
    window.__fm = { n: 0, sum: 0, max: 0, over1: 0, step: 0, steps: 0 };
    o.update = (t) => {
      const a = performance.now();
      f(t);
      const d = performance.now() - a,
        m = window.__fm;
      m.n++;
      m.sum += d;
      m.max = Math.max(m.max, d);
      if (d > 1) m.over1++;
    };
  });
  const samples = [];
  for (let k = 0; k < 400; k++) {
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      const m = window.__fm;
      for (let i = 0; i < 3; i++) {
        G.joy = { ox: 200, oy: 400, x: 240, y: 430 };
        G.p.hp = G.p.maxHp;
        const a = performance.now();
        G.step(1 / 60);
        m.step += performance.now() - a;
        m.steps++;
        if (G.choosing) G.choose(G.options[0]);
      }
      return new Promise((r) => requestAnimationFrame(() => r()));
    });
    if (k % 20 === 0) samples.push(await pg.evaluate(COUNT));
  }
  const fm = await pg.evaluate(() => window.__fm);
  const travel = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    return Math.round(Math.hypot(G.p.x, G.p.y));
  });
  // 2 dk: oyun içi 120 sn (kalan adımlar), aynı yöne yürüyüş
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.timeline.q = []; // boss/olay kartı kareyi kapatmasın (yalnız zemin görüntüsü)
    // E2 rozeti (ve F6S grubu) kat kapısına oturuyor mu (gate-door pickDoor): uyarı başına kapı ve ikon say
    window.__warn = { n: 0, door: 0, icons: {} };
    for (let i = 1200; i < 7200; i++) {
      if (i % 30 === 0 && G.waves)
        for (const w of G.waves.warnings(G.t, false)) {
          const m = window.__warn;
          m.n++;
          if (w.door) m.door++;
          m.icons[w.icon] = (m.icons[w.icon] ?? 0) + 1;
        }
      G.joy = { ox: 200, oy: 400, x: 240, y: 430 };
      G.p.hp = G.p.maxHp;
      G.step(1 / 60);
      if (G.choosing) G.choose(G.options[0]);
    }
    G.joy = null;
  });
  await pg.waitForTimeout(1500);
  await shot('far');
  const far = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    return { x: Math.round(G.p.x), y: Math.round(G.p.y), clock: G.t, warn: window.__warn };
  });
  const avg = (k) => Math.round(samples.reduce((s, x) => s + x[k], 0) / samples.length);
  const max = (k) => Math.max(...samples.map((x) => x[k]));
  results.push({
    dist: dist.name,
    dev: dev.id,
    objectsAvg: avg('objects'),
    objectsMax: max('objects'),
    cmdsAvg: avg('cmds'),
    cmdsMax: max('cmds'),
    updateMsAvg: +(fm.sum / fm.n).toFixed(3),
    updateMsMax: +fm.max.toFixed(2),
    updateOver1ms: fm.over1,
    frames: fm.n,
    stepMsAvg: +(fm.step / fm.steps).toFixed(3),
    wallBlocks: await pg.evaluate(() => window.__ofis.scene.getScene('Game').walls?.built ?? null),
    walk400: travel,
    far,
  });
  await ctx.close();
}

for (const d of DISTS) {
  const srv = await serve(d.dir);
  try {
    for (const dev of DEVICES) await capture(d, srv.port, dev);
  } finally {
    srv.stop();
  }
}
// yan yana: önce lobi | sonra lobi | önce uzak | sonra uzak
if (DISTS.length === 2) {
  const pg = await b.newPage();
  for (const dev of DEVICES) {
    await pg.setViewportSize({ width: 4 * (dev.id === 'pc' ? 960 : 402) + 32, height: 600 });
    const names = [];
    for (const n of ['lobby', 'far'])
      for (const d of DISTS) names.push([`${d.name} ${n}`, `f6m-${d.name}-${dev.id}-${n}.png`]);
    const imgs = names.map(([l, f]) => [
      l,
      'data:image/png;base64,' + readFileSync(path.join(OUT, f)).toString('base64'),
    ]);
    await pg.setContent(
      `<body style="margin:0;background:#111;display:flex;gap:8px;font:20px sans-serif;color:#fc0">` +
        imgs
          .map(
            ([l, s]) =>
              `<div><div style="padding:4px">${l}</div><img src="${s}" style="width:${dev.id === 'pc' ? 960 : 402}px;display:block"></div>`,
          )
          .join('') +
        '</body>',
    );
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(OUT, `f6m-compare-${dev.id}.png`), fullPage: true });
  }
}
await b.close();
console.log(JSON.stringify(results, null, 1));
if (errs.length) {
  console.error('HATA', errs);
  process.exit(1);
}
process.exit(0);
