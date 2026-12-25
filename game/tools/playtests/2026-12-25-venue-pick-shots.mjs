#!/usr/bin/env node
// Survivor mekân seçimi: kat düğmesi ve sayfası, her boyda kare + taşma denetimi. Önce `npm run game:build`.
// Sessiz: ?test + of_mute=1 + --mute-audio. Bir çakışma ya da konsol hatası varsa çıkış 1.
//   DIST=game/dist OUT=docs/generated/mekan-secimi node game/tools/playtests/2026-12-25-venue-pick-shots.mjs [boy …]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const gameDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  DIST = path.resolve(process.env.DIST ?? path.join(gameDir, 'dist')),
  OUT = path.resolve(process.env.OUT ?? path.join(gameDir, '../docs/generated/mekan-secimi'));
mkdirSync(OUT, { recursive: true });
const phone = (width, height, deviceScaleFactor = 3) => ({
    viewport: { width, height },
    deviceScaleFactor,
    hasTouch: true,
    isMobile: true,
  }),
  pc = (width, height, deviceScaleFactor = 1) => ({ viewport: { width, height }, deviceScaleFactor }),
  VIEWS = {
    'telefon-320x568': [phone(320, 568, 2), '0,0'],
    'telefon-402x874': [phone(402, 874), '0,0'],
    'telefon-402x874-ana-ekran': [phone(402, 874), '62,34'],
    'yatay-667x375': [phone(667, 375, 2), '0,0'],
    'yatay-874x402': [phone(874, 402), '0,21,62,62'],
    'tablet-820x1180': [phone(820, 1180, 2), '24,20'],
    'pc-960x540': [pc(960, 540), '0,0'],
    'pc-1440x900': [pc(1440, 900, 2), '0,0'],
    'pc-1440x900-1x': [pc(1440, 900), '0,0'],
  },
  pickd = process.argv.slice(2).filter((a) => VIEWS[a]);
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn(
  process.execPath,
  [
    path.join(gameDir, '../node_modules/vite/bin/vite.js'),
    'preview',
    '--port',
    String(PORT),
    '--strictPort',
    '--outDir',
    DIST,
  ],
  { cwd: gameDir },
);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 40000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
process.on('exit', () => server.kill());
const SAVE = JSON.parse(readFileSync(path.join(gameDir, 'tests/fixtures/saves/v13-form-open.json'), 'utf8'));
const b = await chromium.launch({ args: ['--mute-audio'] });
let bad = 0;
const say = (m) => (bad++, console.log('  KIRMIZI', m)),
  cut = (a, c) =>
    a.x < c.x + c.w - 0.5 && c.x < a.x + a.w - 0.5 && a.y < c.y + c.h - 0.5 && c.y < a.y + a.h - 0.5;
for (const name of pickd.length ? pickd : Object.keys(VIEWS)) {
  const [vp, sa] = VIEWS[name],
    ctx = await b.newContext(vp),
    pg = await ctx.newPage(),
    shot = (s) => pg.screenshot({ path: path.join(OUT, `${name}-${s}.png`) });
  pg.setDefaultTimeout(90000);
  pg.on('pageerror', (e) => say(`${name} ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && say(`${name} ${m.text()}`));
  const up = () =>
    pg.waitForFunction(
      () => window.__ofis?.scene.isActive('Modes') || window.__ofis?.scene.isActive('Title'),
    );
  await pg.goto(`http://localhost:${PORT}/?test&iv=1&menu&sa=${sa}`);
  await up();
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await up();
  await pg.evaluate(() => window.__ofis.scene.getScene('Modes').scene.start('Title', { mode: 'survivor' }));
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('Title') && window.__ofis.scene.getScene('Title').probe?.ready,
  );
  await pg.waitForTimeout(1600); // imza hareketi bitsin
  const probe = () =>
      pg.evaluate(() => {
        const T = window.__ofis.scene.getScene('Title'),
          { W, H, start, panel, boxes } = T.probe;
        return {
          W,
          H,
          start,
          panel,
          boxes,
          btn: T.venueBtn && { box: T.venueBtn.box, text: T.venueBtn.text() },
          v: structuredClone(T.venueProbe),
        };
      }),
    p = await probe(),
    k = vp.viewport.width / p.W,
    tap = async (r) => {
      const x = (r.x + r.w / 2) * k,
        y = (r.y + r.h / 2) * k;
      await (vp.hasTouch ? pg.touchscreen.tap(x, y) : pg.mouse.click(x, y));
      await pg.waitForTimeout(350);
    };
  await shot('kapali');
  if (!p.btn) {
    say(`${name}: kat düğmesi yok`);
    continue;
  }
  if (cut(p.btn.box, p.start)) say(`${name}: düğme × BAŞLA`);
  if (vp.hasTouch && Math.min(p.btn.box.w, p.btn.box.h) < 44) say(`${name}: düğme < 44`);
  await tap(p.btn.box);
  const o = (await probe()).v;
  if (!o.open) say(`${name}: sayfa açılmadı`);
  await shot('acik');
  const P = o.panel,
    [st, sb] = sa.split(',').map(Number);
  if (P.x < 0 || P.x + P.w > p.W || P.y < st || P.y + P.h > p.H - sb) say(`${name}: sayfa taşıyor`);
  console.log(
    `${name}: ${Math.round(p.W)}×${Math.round(p.H)} düğme ${JSON.stringify(p.btn)} BAŞLA ${p.start.w} kart ${o.cards.map((c) => `${c.floor}/${c.name} ${c.box.w}×${c.box.h}${c.on ? '*' : ''}`)}`,
  );
  const c = o.cards.find((q) => !q.on);
  await tap({ ...c.box, y: o.top + 2 + c.box.y - o.scroll });
  const e = await probe();
  if (e.v.open || e.btn.text[0] !== c.floor) say(`${name}: seçim düğmeye yazılmadı (${e.btn.text})`);
  await shot('secildi');
  await ctx.close();
}
await b.close();
server.kill();
console.log(bad ? `KIRMIZI: ${bad}` : 'temiz');
process.exit(bad ? 1 : 0);
