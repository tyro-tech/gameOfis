// T28 / T28b mobil menü (lobi) kareleri: her ekranda lobi sahnesi pencerenin tamamını kaplamalı, kenarlarda siyah ya da
// gövde rengi bant (T28b, Cenk 2026-12-18 "çevresi siyah ekran kalın pencere gibi") ≤ 2 px. Kare + ölçü: ekran
// görüntüsünün dört kenarından içeri, satırın/sütunun ≥ %60'ı koyu düz renk (#000, sahne arka planı #0e0f16, gövde
// #29233a) olan bantların kalınlığı (CSS px). Eşik %60: bandın üstündeki HUD düğmeleri (₺, Eve dön, Ayarlar) bandı
// saklamasın (%99'da 390tb'nin ~65 px yan bandı 8 px sayılıyordu); sahnenin hiçbir rengi bu üç tona ±6 yakın değil.
// İkinci ölçü probe: arka katmanın kutusu (`probe.fill`) pencereyi kaplamalı.
// Önce `npm run game:build`. Sessiz (?test, --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-18-mobile-menu-t28-shots.mjs [klasör]   (DIST=<dist>, TAG=after, VIEWS=390tb,se,..)
//   → <klasör>/<TAG>-<görünüm>.png, <TAG>-probe.json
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
/** kenar bandı sınırı (CSS px) */
const MAX_BAND = 2;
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
const phone = (width, height, dpr = 3) => ({
  viewport: { width, height },
  deviceScaleFactor: dpr,
  hasTouch: true,
  isMobile: true,
});
/** görünüm → tarayıcı bağlamı + güvenli alan (`?sa=üst,alt`) */
const ALL = {
  // Safari sekmesi, araç çubukları açık (iPhone 390 genişlikte görünür alan)
  '390tb': { ctx: phone(390, 664) },
  390: { ctx: phone(390, 844) },
  402: { ctx: phone(402, 874) },
  se: { ctx: phone(375, 667, 2) },
  430: { ctx: phone(430, 932) },
  // ana ekrana eklenmiş uygulama (standalone): tam boy, çentik + ev çubuğu güvenli alanı
  pwa: { ctx: phone(402, 874), sa: '62,34' },
  pc: { ctx: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } },
  pc1080: { ctx: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 } },
};
const views = (process.env.VIEWS || Object.keys(ALL).join(',')).split(',');
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = { dist: DIST, tag: TAG };
let bad = 0;
for (const name of views) {
  const v = ALL[name];
  if (!v) throw new Error(`görünüm yok: ${name}`);
  const ctx = await b.newContext(v.ctx);
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => {
    bad++;
    console.error(name, 'PAGE', e.message);
  });
  const url = `http://localhost:${PORT}/?test${v.sa ? `&sa=${v.sa}` : ''}`;
  await pg.goto(url);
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
  const shot = await pg.screenshot({ path: file, scale: 'css' });
  const info = await pg.evaluate(() => {
    const g = window.__ofis,
      sc = g.scene.getScene('Modes'),
      c = g.canvas,
      r = c.getBoundingClientRect();
    return {
      zoom: sc.cameras.main.zoom,
      canvas: [c.width, c.height],
      css: [r.x, r.y, r.width, r.height],
      inner: [innerWidth, innerHeight],
      art: sc.probe?.art,
      fill: sc.probe?.fill,
      W: sc.scale.width / sc.cameras.main.zoom,
      H: sc.scale.height / sc.cameras.main.zoom,
    };
  });
  // kenar bantları: ekran görüntüsünü sayfada çöz, dört kenardan içeri koyu düz satır/sütun say
  info.bands = await pg.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = img.width;
    cv.height = img.height;
    const cx = cv.getContext('2d');
    cx.drawImage(img, 0, 0);
    const { data, width: w, height: h } = cx.getImageData(0, 0, img.width, img.height);
    const DARK = [
      [0, 0, 0],
      [0x0e, 0x0f, 0x16],
      [0x29, 0x23, 0x3a],
    ];
    const dark = (i) =>
      DARK.some(
        ([r, g, b2]) =>
          Math.abs(data[i] - r) <= 6 && Math.abs(data[i + 1] - g) <= 6 && Math.abs(data[i + 2] - b2) <= 6,
      );
    const flat = (n, at) => {
      let d = 0;
      for (let j = 0; j < n; j++) if (dark(at(j))) d++;
      return d >= n * 0.6;
    };
    const run = (n, len, at) => {
      let k = 0;
      while (k < n && flat(len, (j) => at(k, j))) k++;
      return k;
    };
    return {
      left: run(w, h, (x, y) => (y * w + x) * 4),
      right: run(w, h, (x, y) => (y * w + (w - 1 - x)) * 4),
      top: run(h, w, (y, x) => (y * w + x) * 4),
      bottom: run(h, w, (y, x) => ((h - 1 - y) * w + x) * 4),
    };
  }, shot.toString('base64'));
  probe[name] = info;
  // arka katman pencereyi kaplıyor mu (mantıksal px; 1 px pay)
  const f = info.fill;
  if (!f || f.x > 1 || f.y > 1 || f.x + f.w < info.W - 1 || f.y + f.h < info.H - 1) {
    bad++;
    console.error(name, 'DOLGU', JSON.stringify({ fill: f, W: info.W, H: info.H }));
  }
  const worst = Math.max(...Object.values(info.bands));
  if (worst > MAX_BAND) {
    bad++;
    console.error(name, 'BANT', JSON.stringify(info.bands));
  }
  console.log(name, JSON.stringify(info));
  await ctx.close();
}
writeFileSync(path.join(OUT, `${TAG}-probe.json`), JSON.stringify(probe, null, 2));
await b.close();
process.exit(bad ? 1 : 0);
