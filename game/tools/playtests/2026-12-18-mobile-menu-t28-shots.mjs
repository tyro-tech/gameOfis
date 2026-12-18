// T28 mobil menü (lobi) kareleri: Safari sekmesi boyunda (araç çubuklu iPhone, 390×780 DPR 3) lobi 3× ekran genişliğini
// doldurmalı, iki yanda siyah çerçeve kalmamalı; PC 1920×1080 aynı. Kare + ölçü (sanatın sol/sağ siyah payı, CSS px).
// Önce `npm run game:build`. Sessiz (?test, --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-18-mobile-menu-t28-shots.mjs [klasör]   (DIST=<dist>, TAG=after, VIEWS=390,pc)
//   → <klasör>/<TAG>-<390|pc>.png, <TAG>-probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/mobile-menu-t28'));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const TAG = process.env.TAG || 'after';
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--outDir', DIST], {
  cwd: here,
});
const stop = () => server.exitCode === null && server.kill();
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const ALL = {
  // Safari sekmesi: araç çubukları açıkken iPhone 390 genişlikte görünür alan ~780 (menuFit eskiden 2× seçiyordu)
  390: { viewport: { width: 390, height: 780 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
  pc: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
};
const views = (process.env.VIEWS || '390,pc').split(',');
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = { dist: DIST, tag: TAG };
let bad = 0;
for (const name of views) {
  const ctx = await b.newContext(ALL[name]);
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => {
    bad++;
    console.error(name, 'PAGE', e.message);
  });
  await pg.goto(`http://localhost:${PORT}/?test`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Modes'), null, { timeout: 30000 });
  await pg.waitForTimeout(1500);
  const file = path.join(OUT, `${TAG}-${name}.png`);
  await pg.screenshot({ path: file, scale: 'css' });
  // sanat kutusu (ModeScene.probe.art) ve iki yanındaki pay (CSS px), kamera zoom'u ve tuval boyu ile
  probe[name] = await pg.evaluate(() => {
    const g = window.__ofis,
      sc = g.scene.getScene('Modes'),
      c = g.canvas,
      r = c.getBoundingClientRect();
    return {
      zoom: sc.cameras.main.zoom,
      canvas: [c.width, c.height],
      css: [r.width, r.height],
      inner: [innerWidth, innerHeight],
      art: sc.probe?.art,
      // sanatın sol/sağında kalan zemin payı (mantıksal px; ≤ 6 telefonda tam genişlik)
      frame: sc.probe?.art && [
        sc.probe.art.x,
        g.scale.width / sc.cameras.main.zoom - sc.probe.art.x - sc.probe.art.w,
      ],
    };
  });
  if (name !== 'pc' && !(Math.max(...(probe[name].frame ?? [99])) <= 6)) {
    bad++;
    console.error(name, 'ÇERÇEVE', probe[name].frame);
  }
  console.log(name, JSON.stringify(probe[name]));
  await ctx.close();
}
writeFileSync(path.join(OUT, `${TAG}-probe.json`), JSON.stringify(probe, null, 2));
await b.close();
process.exit(bad ? 1 : 0);
