// Balon logosu (L1, Cenk 2026-12-23) oyunun içinde: lobi tabelası (üç gök, ünlem sönük an) ve açılış parkı (güneş, fırtına).
// Önce `npm run game:build`. Sessiz (?test, --mute-audio, of_mute=1).
//   DIST=<dist> TAG=after node game/tools/playtests/2026-12-23-brand-logo-shots.mjs [klasör]
//   → <klasör>/<TAG>-lobi-<boy>[-<mod>].png, <TAG>-park-<boy>-<an>.png   (varsayılan klasör docs/generated/brand)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/brand'));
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
process.on('exit', () => server.exitCode === null && server.kill());
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const touch = (width, height, deviceScaleFactor) => ({
  viewport: { width, height },
  deviceScaleFactor,
  hasTouch: true,
  isMobile: true,
});
const VIEWS = {
  390: touch(390, 844, 3),
  402: { ...touch(402, 874, 3), notch: '62,34' }, // çentikli: üst düğmeler aşağı iner
  320: touch(320, 568, 2),
  1440: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
};
const b = await chromium.launch({ args: ['--mute-audio'] });
let bad = 0;
for (const [name, view] of Object.entries(VIEWS)) {
  const { notch, ...opt } = view,
    ctx = await b.newContext(opt),
    pg = await ctx.newPage(),
    shot = (f) => pg.screenshot({ path: path.join(OUT, `${TAG}-${f}.png`) });
  pg.on('pageerror', (e) => {
    bad++;
    console.error(name, 'PAGE', e.message);
  });
  const home = `http://localhost:${PORT}/?test${notch ? `&sa=${notch}` : ''}`;
  await pg.goto(home);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  // --- lobi: her mod kendi göğüyle (Hikâye sabah, Survivor gündüz, Fazla Mesai gece) ---
  await pg.goto(home);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Modes'), null, { timeout: 30000 });
  await pg.waitForTimeout(1200);
  const plates = await pg.evaluate(() => {
    const sc = window.__ofis.scene.getScene('Modes'),
      r = window.__ofis.canvas.getBoundingClientRect(),
      k = r.width / (sc.scale.width / sc.cameras.main.zoom);
    return sc.probe.plates.map((p) => ({
      mode: p.mode,
      x: r.x + (p.x + p.w / 2) * k,
      y: r.y + (p.y + p.h / 2) * k,
    }));
  });
  for (const p of plates) {
    if (view.hasTouch) await pg.touchscreen.tap(p.x, p.y);
    else await pg.mouse.move(p.x, p.y);
    await pg.waitForTimeout(1300);
    await shot(`lobi-${name}-${p.mode}`);
  }
  // --- park: güneş (1400 ms) ve yıldırım anı ---
  await pg.goto('about:blank');
  await pg.addInitScript(() => (window.__coverHold = 'strike'));
  await pg.goto(`${home}&cover`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Cover'), null, { timeout: 30000 });
  await pg.evaluate(
    () =>
      new Promise((res) => {
        const w = () => {
          const g = window.__ofis;
          if (g.scene.getScene('Cover').probe().tl >= 1400) {
            g.scene.pause('Cover');
            return res(true);
          }
          requestAnimationFrame(w);
        };
        requestAnimationFrame(w);
      }),
  );
  await pg.waitForTimeout(200);
  await shot(`park-${name}-gunes`);
  await pg.evaluate(() => window.__ofis.scene.resume('Cover'));
  await pg.waitForFunction(() => window.__ofis.scene.isPaused('Cover'), null, { timeout: 15000 });
  await pg.waitForTimeout(200);
  await shot(`park-${name}-firtina`);
  await ctx.close();
}
await b.close();
server.kill();
if (bad) process.exitCode = 1;
console.log(`${TAG} → ${OUT}`);
