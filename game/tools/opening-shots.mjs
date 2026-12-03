#!/usr/bin/env node
// Açılış v3 akış kareleri (kart FO2): #boot yükleniyor, #boot "Devam için dokun", park (rüzgâr), kart onayı (LED
// yeşil), ilk şimşek, fırtına sonu, karakter seçimi; telefon 402×874 (DPR 3, dokunmatik) ve PC 1440×900 (DPR 1).
// Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1). Kullanım: node game/tools/opening-shots.mjs [klasör]
// (varsayılan docs/art/2026-12-03-opening-v3, dosyalar flow-<cihaz>-<n>-<an>.png; #boot kareleri .jpg). Sahne `window.__coverHold` ile
// istenen anda durur (CoverScene.hold: 'idle' ya da çizelge anı 'ok' | 'bolt1' | 'bolt2' | 'end'), kare alınır, sürer.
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
    const tap = () =>
      dev.touch ? pg.touchscreen.tap(dev.w / 2, dev.h / 2) : pg.mouse.click(dev.w / 2, dev.h / 2);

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
    await pg.addInitScript(() => (window.__coverHold = 'idle'));
    await pg.goto(URL);
    // 2) ilk açılış: çubuk 5 sn'de dolar, dokunuşsuz parka geçer (kart FO4); dolmak üzereyken kare
    await pg.waitForFunction(
      () => parseInt(getComputedStyle(document.getElementById('boot')).getPropertyValue('--p')) >= 90,
      null,
      { timeout: 20000, polling: 50 },
    );
    await shot('full', true);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Cover'), null, { timeout: 20000 });
    // 3) park, rüzgâr (bekleme)
    await paused();
    await shot('park');
    // 4) kart onayı, 5) ilk şimşek, 6) fırtına sonu
    await hold('ok');
    await resume();
    await pg.waitForTimeout(100);
    await tap();
    await paused();
    await shot('ok');
    await hold('bolt1');
    await resume();
    await paused();
    await shot('bolt');
    await hold('end');
    await resume();
    await paused();
    await shot('storm');
    await hold(null);
    await resume();
    // 7) karakter seçimi (yağmursuz)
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
