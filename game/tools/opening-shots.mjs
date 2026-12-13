#!/usr/bin/env node
// Açılış v3 akış kareleri (kart FO2 → FO5 rev 2 → FO6): #boot yükleniyor, #boot dolu, güneşli broşür parkı (1400 ms,
// latte yudumu; maske satırı yok, yalnız logo + "Geç ›"), ilk yıldırım makineye, makine çalışır + gökte büyük 09:00 girer, koşu
// sonu (09:00 yerinde, Pınar kamerada; sağ altta "Geç ›"), karakter seçimi; telefon 402×874 (DPR 3, dokunmatik) ve PC 1440×900 (DPR 1).
// Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1). Kullanım: node game/tools/opening-shots.mjs [klasör]
// (varsayılan docs/art/2026-12-03-opening-v3, dosyalar flow-<cihaz>-<n>-<an>.png; #boot kareleri .jpg). Sahne `window.__coverHold` ile
// istenen olay anında durur (CoverScene.hold: 'cloud' | 'strike' | 'power' | 'clock' | 'end'; güneşli kare çizelgenin 1400. ms'sinde
// sayfa içinden duraklatılır), kare alınır, sürer.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const out = path.resolve(process.argv[2] ?? path.join(gameDir, '../docs/art/2026-12-03-opening-v3'));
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
const URL = `http://localhost:${PORT}/?test&cover`;
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
let n = 0;
try {
  for (const dev of [
    { id: 'phone', w: 402, h: 874, dpr: 3, touch: true },
    { id: 'pc', w: 1440, h: 900, dpr: 1, touch: false },
  ]) {
    const ctx = await b.newContext({
      viewport: { width: dev.w, height: dev.h },
      deviceScaleFactor: dev.dpr,
      hasTouch: dev.touch,
      isMobile: dev.touch,
    });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${dev.id} PAGE ${e.message}`));
    let i = 0;
    // boyalı #boot kareleri JPEG (doku yüzünden PNG ~4 MB), pixel sahne PNG
    const shot = async (name, jpg = false) => {
      const file = `flow-${dev.id}-${++i}-${name}.${jpg ? 'jpg' : 'png'}`;
      await pg.screenshot({ path: path.join(out, file), ...(jpg ? { type: 'jpeg', quality: 82 } : {}) });
      n++;
      console.log('  ', file);
    };
    const hold = (h) => pg.evaluate((h) => (window.__coverHold = h), h);
    const paused = () =>
      pg.waitForFunction(() => window.__ofis?.scene.isPaused('Cover'), null, { timeout: 15000 });
    const resume = () => pg.evaluate(() => window.__ofis.scene.resume('Cover'));

    // 1) #boot yükleniyor: modül yüklenmesin, çubuk ~%60
    await pg.route('**/assets/index-*.js', (r) => r.abort());
    await pg.goto(URL);
    await pg.waitForTimeout(1300);
    await pg.evaluate(() => {
      window.__bootTook = true;
      document.getElementById('boot').style.setProperty('--p', '62%');
      document.querySelector('#boot small').textContent = "VPN'e bağlanılıyor…";
    });
    await pg.waitForTimeout(400);
    await shot('loading', true);
    await pg.unroute('**/assets/index-*.js');

    await pg.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
    });
    await pg.addInitScript(() => (window.__coverHold = 'strike'));
    await pg.goto(URL);
    // 2) ilk açılış: çubuk 5 sn'de dolar, dokunuşsuz parka geçer (kart FO4); dolmak üzereyken kare
    await pg.waitForFunction(
      () => parseInt(getComputedStyle(document.getElementById('boot')).getPropertyValue('--p')) >= 90,
      null,
      { timeout: 20000, polling: 50 },
    );
    await shot('full', true);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Cover'), null, { timeout: 20000 });
    // 3) güneşli broşür (bulutlar gelirken), 4) ilk yıldırım makineye, 5) makine çalışır + büyük 09:00 girer,
    // 6) koşu sonu (09:00 yerinde, Pınar kamerada)
    // güneşli broşür: çizelge 1400 ms'ye gelince kare kare izleyen sayfa içi döngü sahneyi durdurur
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
    await paused();
    await shot('sunny');
    await resume();
    await paused();
    await shot('strike');
    await hold('power');
    await resume();
    await paused();
    await shot('clock');
    await hold('end');
    await resume();
    await paused();
    await shot('run');
    await hold(null);
    await resume();
    // 7) plaza ana menüsü (T6) → BAŞLA → karakter seçimi (yağmursuz)
    await pg.waitForFunction(() => window.__ofis.scene.getScene('Cover').probe().menu, null, {
      timeout: 15000,
    });
    await pg.waitForTimeout(600);
    await shot('menu');
    await pg.evaluate(() => window.__ofis.scene.getScene('Cover').press('start'));
    await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 15000 });
    await pg.waitForTimeout(1200);
    await shot('select');
    await ctx.close();
  }
  console.log(`${n} kare → ${out}`);
  if (errs.length) console.log('ERR', errs);
} finally {
  await b.close();
  server.kill('SIGTERM');
}
