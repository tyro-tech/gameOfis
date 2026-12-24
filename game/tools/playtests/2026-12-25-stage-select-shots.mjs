#!/usr/bin/env node
// Sahneli karakter seçimi: 11 karakter × her boy taşma denetimi + kareler + (--perf) açılış ve sayfa çevirme süresi.
// Sessiz: ?test + of_mute=1 + --mute-audio. Denetim: panodaki hiçbir parça ötekine binmez, metin kutusundan taşmaz; yüzler
// ızgarası, BAŞLA ve figür kuralları (`T.probe`). Bir binme varsa çıkış 1.
//   DIST=game/dist OUT=/tmp/kare node game/tools/playtests/2026-12-25-stage-select-shots.mjs [boy …] [--perf] [--all]
//   Q='&locks' kilitli görünüm, Q='&f3=daily' Vaka düğmesi (adres eki); NAME=-kilitli kare adına ek
//   OUT yoksa docs/generated/karakter-sahnesi/oyunda; varsayılan kareler pinar, hale, huseyin; --all: 11'i de
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const gameDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  DIST = path.resolve(process.env.DIST ?? path.join(gameDir, 'dist')),
  OUT = path.resolve(process.env.OUT ?? path.join(gameDir, '../docs/generated/karakter-sahnesi/oyunda')),
  args = process.argv.slice(2),
  flag = (f) => args.includes(f);
mkdirSync(OUT, { recursive: true });
const phone = (width, height, deviceScaleFactor = 3) => ({
    viewport: { width, height },
    deviceScaleFactor,
    hasTouch: true,
    isMobile: true,
  }),
  pc = (width, height, deviceScaleFactor = 1) => ({ viewport: { width, height }, deviceScaleFactor }),
  VIEWS = {
    '402x874': [phone(402, 874), '0,0'],
    '402x874-ana-ekran': [phone(402, 874), '62,34'],
    '402x714-safari': [phone(402, 714), '0,0'],
    '375x667': [phone(375, 667, 2), '0,0'],
    '375x553-safari': [phone(375, 553, 2), '0,0'],
    '320x568': [phone(320, 568, 2), '0,0'],
    'yatay-874x402': [phone(874, 402), '0,21,62,62'],
    'yatay-667x375': [phone(667, 375, 2), '0,0'],
    'pc-960x540': [pc(960, 540), '0,0'],
    'pc-1366x768': [pc(1366, 768), '0,0'],
    'pc-1440x900': [pc(1440, 900, 2), '0,0'],
    'pc-1920x1080': [pc(1920, 1080), '0,0'],
    'tablet-820x1180': [phone(820, 1180, 2), '24,20'],
  },
  IDS = ['pinar', 'serkan', 'mahmut', 'ibo', 'hale', 'huseyin', 'erhan', 'mehmet', 'timur', 'nuri', 'murat'],
  SHOW = flag('--all') ? IDS : ['pinar', 'hale', 'huseyin'],
  sizes = args.filter((a) => VIEWS[a]);
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--outDir', DIST], {
  cwd: gameDir,
});
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 40000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
process.on('exit', () => server.kill());
const SAVE = {
  ...JSON.parse(readFileSync(path.join(gameDir, 'tests/fixtures/saves/v13-form-open.json'), 'utf8')),
};
const b = await chromium.launch({ args: ['--mute-audio'] });
let bad = 0;
const cut = (a, c) =>
  a.x < c.x + c.w - 0.5 && c.x < a.x + a.w - 0.5 && a.y < c.y + c.h - 0.5 && c.y < a.y + a.h - 0.5;
async function open(vp, sa, q = '') {
  const ctx = await b.newContext(vp),
    pg = await ctx.newPage();
  pg.setDefaultTimeout(90000);
  pg.on('pageerror', (e) => (bad++, console.log('  HATA', e.message)));
  pg.on('console', (m) => m.type() === 'error' && (bad++, console.log('  KONSOL', m.text())));
  await pg.goto(`http://localhost:${PORT}/?test&iv=1&menu&sa=${sa}${q}`);
  await pg.waitForFunction(
    () => window.__ofis?.scene.isActive('Modes') || window.__ofis?.scene.isActive('Title'),
  );
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(
    () => window.__ofis?.scene.isActive('Modes') || window.__ofis?.scene.isActive('Title'),
  );
  return { ctx, pg };
}
/** mod ekranından Personel Dosyası'na */
const title = (pg) =>
  pg.evaluate(() => window.__ofis.scene.getScene('Modes').scene.start('Title', { mode: 'survivor' }));
const ready = (pg) =>
  pg.waitForFunction(() => {
    const T = window.__ofis.scene.getScene('Title');
    return window.__ofis.scene.isActive('Title') && T.probe?.ready;
  });

if (!flag('--perf'))
  for (const name of sizes.length ? sizes : Object.keys(VIEWS)) {
    const [vp, sa] = VIEWS[name],
      { ctx, pg } = await open(vp, sa, process.env.Q ?? '');
    await title(pg);
    for (const [i, id] of IDS.entries()) {
      await pg.waitForFunction(() => window.__ofis.scene.getScene('Title').stage);
      await pg.evaluate((n) => window.__ofis.scene.getScene('Title').stage.goTo(n), i);
      await ready(pg);
      const p = await pg.evaluate(() => {
          const { panel, strip, start, boxes, info, figure, thumb, W, H } =
            window.__ofis.scene.getScene('Title').probe;
          return { panel, strip, start, boxes, info, figure, thumb, W, H };
        }),
        say = (m) => (bad++, console.log(`  ÇAKIŞMA ${name} ${id}: ${m}`));
      p.boxes.forEach((x, m) => p.boxes.slice(m + 1).forEach((y) => cut(x, y) && say(`${x.k} × ${y.k}`)));
      for (const x of p.boxes) {
        if (x.x + x.w > p.panel.x + p.panel.w - 3) say(`${x.k} panodan taşıyor (${Math.round(x.x + x.w)})`);
        if (cut(x, p.strip)) say(`${x.k} × yüzler`);
      }
      if (cut(p.strip, p.start) || cut(p.info, p.start)) say('BAŞLA');
      const seen =
        (Math.min(p.start.y > p.panel.y + p.panel.h ? p.start.y : p.H, p.figure.y + p.figure.h) -
          p.figure.y) /
        p.figure.h;
      if (seen < 0.7) say(`figürün yalnız %${Math.round(seen * 100)}'i görünüyor`);
      if (i === 0)
        console.log(
          `${name}: ${Math.round(p.W)}×${Math.round(p.H)} yüz ${p.thumb} figür %${Math.round(seen * 100)} pano ${JSON.stringify(p.panel)}`,
        );
      const drop = ['quote', 'desc'].filter((q) => !p.boxes.some((x) => x.k === q));
      if (drop.length) console.log(`  ${id}: düştü ${drop.join(', ')}`);
      if (SHOW.includes(id)) {
        await pg.waitForTimeout(450);
        await pg.screenshot({ path: path.join(OUT, `${name}${process.env.NAME ?? ''}-${id}.png`) });
      }
    }
    await ctx.close();
  }
else {
  // telefon, CPU 4× yavaş: mod ekranından ilk açılış ve sayfa çevirme; ölçü = en uzun kare ve iş (rAF aralığı)
  const [vp, sa] = VIEWS['402x874'],
    { ctx, pg } = await open(vp, sa),
    cdp = await ctx.newCDPSession(pg);
  await pg.waitForTimeout(1500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const run = (what, n, ms) =>
    pg.evaluate(
      async ([what, n, ms]) => {
        const g = window.__ofis,
          gaps = [];
        let prev = performance.now(),
          on = true;
        const tasks = [],
          po = new PerformanceObserver((l) =>
            l.getEntries().forEach((e) => tasks.push(Math.round(e.duration))),
          );
        po.observe({ type: 'longtask' });
        const raf = (t) => {
          gaps.push(t - prev);
          prev = t;
          if (on) requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
        const t0 = performance.now();
        let first = 0,
          full = 0;
        if (what === 'open') g.scene.getScene('Modes').scene.start('Title', { mode: 'survivor' });
        const watch = setInterval(() => {
          const T = g.scene.getScene('Title');
          if (!first && g.scene.isActive('Title') && T.pages.length) first = performance.now() - t0;
          if (!full && T.probe?.ready) full = performance.now() - t0;
        }, 4);
        if (what === 'flip')
          for (let i = 0; i < n; i++) {
            window.dispatchEvent(
              new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 }),
            );
            window.dispatchEvent(
              new KeyboardEvent('keyup', { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 }),
            );
            await new Promise((r) => setTimeout(r, ms));
          }
        else await new Promise((r) => setTimeout(r, ms));
        on = false;
        clearInterval(watch);
        po.disconnect();
        const s = gaps.slice(1).sort((a, c) => c - a);
        return {
          first: Math.round(first),
          full: Math.round(full),
          worst: s.slice(0, 5).map(Math.round),
          med: Math.round(s[s.length >> 1]),
          tasks: tasks.sort((a, c) => c - a).slice(0, 6),
          page: g.scene.getScene('Title').persona,
        };
      },
      [what, n, ms],
    );
  console.log('açılış', JSON.stringify(await run('open', 0, 5000)));
  console.log('8 sayfa çevirme', JSON.stringify(await run('flip', 8, 900)));
  await ctx.close();
}
await b.close();
console.log(bad ? `KIRMIZI: ${bad}` : 'temiz');
process.exit(bad ? 1 : 0);
