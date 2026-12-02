#!/usr/bin/env node
// Açılış önizleme kareleri (2026-12-02): #boot, #boot dokunuş bekler, vitrin + kart, sürükleme, şimşek anı, gri +
// maske satırı + "Devam için dokun", karanlık Personel Dosyası, kısa açılış; telefon 402×874 (DPR 3) ve PC 1280×800.
// Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1). Kullanım: node game/tools/opening-shots.mjs <klasör>
// Sahne `window.__coverHold` ile istenen anda durur (CoverScene.hold), kare alınır, sürdürülür. Açılışta kendiliğinden
// geçiş yok (Cenk 2026-12-02, data/opening.json autoAdvance): her geçişte dokunuş simüle edilir.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const out = path.resolve(process.argv[2] ?? path.join(gameDir, '../docs/ux/playtests/2026-12-02-opening'));
mkdirSync(out, { recursive: true });
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const URL = `http://localhost:${PORT}/`;
const b = await chromium.launch({ args: ['--mute-audio'] });
const shots = [];
const errs = [];
try {
  for (const dev of [
    { id: 'phone', w: 402, h: 874, dpr: 3, touch: true },
    { id: 'pc', w: 1280, h: 800, dpr: 1, touch: false },
  ]) {
    const ctx = await b.newContext({
      viewport: { width: dev.w, height: dev.h },
      deviceScaleFactor: dev.dpr,
      hasTouch: dev.touch,
    });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${dev.id} PAGE ${e.message}`));
    const shot = async (name, label) => {
      const file = `${dev.id}-${name}.png`;
      await pg.screenshot({ path: path.join(out, file) });
      shots.push({
        file,
        label: dev.id === 'pc' ? `${label} · 1280×800` : name === '1-boot' ? `${label} · 402×874` : label,
        dev: dev.id,
      });
    };
    const hold = (h) => pg.evaluate((h) => (window.__coverHold = h), h);
    const paused = () =>
      pg.waitForFunction(() => window.__ofis?.scene.isPaused('Cover'), null, { timeout: 15000 });
    const resume = () => pg.evaluate(() => window.__ofis.scene.resume('Cover'));
    const probe = () => pg.evaluate(() => window.__ofis.scene.getScene('Cover').probe());
    const bootReady = () =>
      pg.waitForFunction(() => document.getElementById('boot')?.classList.contains('ready'), null, {
        timeout: 20000,
      });
    const tapCenter = () => pg.mouse.click(dev.w / 2, dev.h / 2);

    // 1) #boot: modül yüklenmesin (yalnız #boot), dolgu ~%60
    await pg.route('**/assets/index-*.js', (r) => r.abort());
    await pg.goto(URL + '?test&cover');
    await pg.waitForTimeout(1300);
    await pg.evaluate(() => {
      window.__bootTook = true;
      const s = +getComputedStyle(document.getElementById('boot')).getPropertyValue('--s') || 3;
      document.getElementById('boot-fill').style.width = 60 * s + 'px';
    });
    await shot('1-boot', '#boot');
    await pg.unroute('**/assets/index-*.js');

    // temiz kayıt, sessiz
    await pg.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
    });
    await pg.addInitScript(() => (window.__coverHold = 'card'));
    await pg.goto(URL + '?test&cover');
    // 1b) yükleme bitti: #boot "Devam için dokun" ile bekler
    await bootReady();
    await pg.waitForTimeout(300);
    await shot('1b-ready', '#boot: dokunuş bekler');
    await tapCenter();
    await paused();
    await pg.waitForTimeout(150);
    await shot('2-vitrin', 'vitrin + yaka kartı');
    await hold(null);
    await resume();
    await pg.waitForTimeout(500); // dokunuş kalkanı
    // 3) sürükleme: kart okuyucuya yarı yolda (fare basılı)
    const P = await probe();
    const lerp = (f) => ({
      x: P.home.x + (P.reader.x - P.home.x) * f,
      y: P.home.y + (P.reader.y - P.home.y) * f,
    });
    await pg.mouse.move(P.home.x, P.home.y);
    await pg.mouse.down();
    for (const f of [0.1, 0.2, 0.3, 0.45]) await pg.mouse.move(lerp(f).x, lerp(f).y);
    await pg.waitForTimeout(120);
    await shot('3-drag', 'sürükleme (okuyucu sarı)');
    // 4) şimşek anı
    await hold('flash');
    for (const f of [0.6, 0.75]) await pg.mouse.move(lerp(f).x, lerp(f).y);
    await paused();
    await shot('4-flash', 'okutma anı: LED yeşil + şimşek');
    await pg.mouse.up();
    // 5) gri + yağmur + maske satırı
    await hold('line');
    await resume();
    await paused();
    await shot('5-mask', 'maske düştü: satır + "Devam için dokun"');
    await hold(null);
    await resume();
    await pg.mouse.click(30, 120); // dokunuş Personel Dosyası'na geçirir
    // 6) karanlık Personel Dosyası
    await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 15000 });
    await pg.waitForTimeout(900);
    await shot('6-title', 'karanlık Personel Dosyası');
    // 7) kısa açılış (gördü): dokunuş kartı okutur, satırdan sonra yine dokunuş bekler
    await pg.addInitScript(() => (window.__coverHold = 'line'));
    await pg.reload();
    await bootReady();
    await tapCenter();
    await pg.waitForFunction(
      () => window.__ofis?.scene.isActive('Cover') && window.__ofis.scene.getScene('Cover').probe().ms > 600,
      null,
      {
        timeout: 15000,
      },
    );
    await pg.mouse.click(30, 120);
    await paused();
    await shot('7-short', 'kısa açılış (tekrar)');
    await hold(null);
    await resume();
    await ctx.close();
  }

  // temas sayfası: telefon satırı + PC satırı, etiketli
  const page = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const imgs = shots.map((s) => ({
    ...s,
    src: 'data:image/png;base64,' + readFileSync(path.join(out, s.file)).toString('base64'),
  }));
  const png = await page.evaluate(async (imgs) => {
    const load = (src) =>
      new Promise((r) => {
        const i = new Image();
        i.onload = () => r(i);
        i.src = src;
      });
    const rows = [imgs.filter((i) => i.dev === 'phone'), imgs.filter((i) => i.dev === 'pc')];
    const RH = [520, 270],
      PAD = 16,
      LAB = 22;
    const loaded = await Promise.all(rows.map((r) => Promise.all(r.map((i) => load(i.src)))));
    const rowW = rows.map((r, j) =>
      loaded[j].reduce((a, im) => a + Math.round((im.width / im.height) * RH[j]) + PAD, PAD),
    );
    const c = document.createElement('canvas');
    c.width = Math.max(...rowW.map((w, j) => (j ? Math.ceil(w / 2) : w)));
    // PC satırı iki satıra bölünür (geniş kareler)
    const pcRows = [loaded[1].slice(0, 4), loaded[1].slice(4)];
    const pcLab = [rows[1].slice(0, 4), rows[1].slice(4)];
    c.height = PAD + LAB + RH[0] + (PAD + LAB + RH[1]) * pcRows.length + PAD;
    const g = c.getContext('2d');
    g.fillStyle = '#15171c';
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingEnabled = true;
    g.font = '600 15px system-ui';
    const put = (ims, labs, y, h) => {
      let x = PAD;
      ims.forEach((im, i) => {
        const w = Math.round((im.width / im.height) * h);
        g.fillStyle = '#e8edf3';
        g.save();
        g.beginPath();
        g.rect(x, y, w, LAB);
        g.clip();
        g.fillText(labs[i].label, x, y + 16);
        g.restore();
        g.drawImage(im, x, y + LAB, w, h);
        x += w + PAD;
      });
    };
    g.fillStyle = '#e8edf3';
    put(loaded[0], rows[0], PAD, RH[0]);
    pcRows.forEach((r, j) => put(r, pcLab[j], PAD + LAB + RH[0] + PAD + j * (LAB + RH[1] + PAD), RH[1]));
    return c.toDataURL('image/png').split(',')[1];
  }, imgs);
  writeFileSync(path.join(out, 'contact-sheet.png'), Buffer.from(png, 'base64'));
  console.log(`${shots.length} kare + contact-sheet.png → ${out}`);
  if (errs.length) console.log('ERR', errs);
} finally {
  await b.close();
  server.kill('SIGTERM');
}
