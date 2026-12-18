// T29 lobi turnikeleri (Cenk 2026-12-18: "turnikeler butonlar biraz ux olarak yayalım onlar dar kalmış onu da responsive
// uyarla"): turnike sırası ekran genişliğine yayılır, plaka yazısı tek satır ≥ 12 px. T28 kare aracının (kenar bandı
// ≤ 2 px, dolgu pencereyi kaplar) üstüne turnike ölçüleri: her plaka tek satır, boy ≥ 12, yazı plakanın içinde; sıra
// dokunma alanları ≥ 44 pt, ekranda, birbirine binmez, aynı zemin çizgisinde; telefonda sıra ekran genişliğinin ≥ %75'i.
// Önce `npm run game:build`. Sessiz (?test, --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-18-lobby-t29-shots.mjs [klasör]   (DIST=<dist>, TAG=after, VIEWS=390tb,se,pc)
//   → <klasör>/<TAG>-<görünüm>.png, <TAG>-probe.json   (varsayılan klasör docs/generated/lobby-t29)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/lobby-t29'));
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
const views = (process.env.VIEWS || '390tb,se,pc').split(',');
/** telefonda turnike sırası (ilk dokunma alanının solundan son dokunma alanının sağına) ekranın en az bu payı */
const MIN_SPREAD = 0.75;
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
      kind: sc.probe?.kind,
      u: sc.probe?.u,
      art: sc.probe?.art,
      fill: sc.probe?.fill,
      lanes: sc.probe?.lanes,
      plates: sc.probe?.plates.map((p) => ({
        mode: p.mode,
        label: p.label,
        box: { x: p.x, y: p.y, w: p.w, h: p.h },
        text: p.text,
        lines: p.lines,
        size: p.size,
      })),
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
  // T29 turnike ölçüleri
  const fail = (what, v) => {
    bad++;
    console.error(name, what, JSON.stringify(v));
  };
  for (const p of info.plates ?? []) {
    if (p.lines !== 1 || p.size < 12) fail('PLAKA', p);
    const t = p.text,
      b2 = p.box;
    if (t.x < b2.x - 0.5 || t.x + t.w > b2.x + b2.w + 0.5) fail('PLAKA TAŞAR', p);
  }
  const L = info.lanes ?? [];
  for (const [i, l] of L.entries()) {
    if (Math.min(l.w, l.h) < 44 - 1e-6) fail('SIRA < 44', l);
    if (l.x < -0.5 || l.x + l.w > info.W + 0.5) fail('SIRA EKRAN DIŞI', l);
    if (i > 0 && l.x < L[i - 1].x + L[i - 1].w - 1e-6) fail('SIRA BİNER', [L[i - 1], l]);
    if (Math.abs(l.y - L[0].y) > 1e-6) fail('SIRA HİZASIZ', l);
  }
  info.spread = L.length ? (L[L.length - 1].x + L[L.length - 1].w - L[0].x) / info.W : 0;
  if (info.kind === 'phone' && info.spread < MIN_SPREAD) fail('SIRA DAR', info.spread);
  console.log(name, JSON.stringify(info));
  await ctx.close();
}
writeFileSync(path.join(OUT, `${TAG}-probe.json`), JSON.stringify(probe, null, 2));
await b.close();
process.exit(bad ? 1 : 0);
