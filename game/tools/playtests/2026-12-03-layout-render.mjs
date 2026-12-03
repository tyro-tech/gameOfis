#!/usr/bin/env node
// mock.html -> after-*.png (PC dsf 1, telefon/iPad dsf 2) + contact-sheet.png (önce | sonra).
// Önce kareleri: 2026-12-03-layout-capture-before.mjs (gerçek oyun). Dünya katmanı: 2026-12-03-layout-capture-world.mjs.
// Repo kökünden: node game/tools/playtests/2026-12-03-layout-render.mjs
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeFileSync, unlinkSync } from 'node:fs';
import path from 'node:path';
// kayıt klasörü (mock.html, kareler): docs/ux/playtests/2026-12-03-layout/
const here = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../docs/ux/playtests/2026-12-03-layout',
);
const b = await chromium.launch();
const ids = [];
for (const dsf of [1, 2]) {
  const pg = await (
    await b.newContext({ viewport: { width: 2000, height: 1300 }, deviceScaleFactor: dsf })
  ).newPage();
  await pg.goto(pathToFileURL(path.join(here, 'mock.html')).href);
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(600);
  const list = await pg.$$eval('.scr', (els) =>
    els.map((e) => [e.id, Number(e.dataset.dpr), e.dataset.info]),
  );
  for (const [id, d, info] of list) {
    if (d !== dsf) continue;
    await (await pg.$('#' + id)).screenshot({ path: path.join(here, `after-${id}.png`) });
    ids.push(id);
    console.log(id.padEnd(16), info);
  }
}
await b.close();

// ---- contact sheet ----
const fig = (src, w, h, cap, tag) =>
  `<figure style="margin:0;width:${w}px"><div style="position:relative"><img src="${src}" style="width:${w}px;height:${h}px;display:block;background:#222">${tag ? `<span style="position:absolute;left:6px;top:6px;background:${tag === 'ÖNCE' ? '#d63a52' : '#2f9e6b'};color:#fff;font:800 11px Rubik;padding:3px 6px">${tag}</span>` : ''}</div><figcaption style="color:#d8d2ea;font:700 12px/1.3 Rubik;padding:5px 2px">${cap}</figcaption></figure>`;
const pcW = 580,
  pcH = 326;
const row = (...f) => `<div style="display:flex;gap:16px;align-items:flex-start">${f.join('')}</div>`;
const pc = (b, a, c) => [
  fig(`before-${b}.png`, pcW, pcH, c + ' · bugün', 'ÖNCE'),
  fig(`after-${a}.png`, pcW, pcH, c + ' · öneri', 'SONRA'),
];
const sheet = `<body style="margin:0;background:#15131c;font-family:Rubik,system-ui,sans-serif"><link rel="stylesheet" href="fonts.css"><div style="padding:20px;width:2400px;display:flex;flex-direction:column;gap:18px">
<div style="color:#ffd84d;font:800 20px Rubik">FB1 · Düzen sistemi önizleme · 2026-12-03 · gerçek bugünkü kare (?test, sessiz) ↔ HTML mock (oyun fontu + palet + gerçek dünya katmanı)</div>
${row(...pc('pc1920-game', 'pc1920-oyun', 'PC 1920×1080 oyun içi'), ...pc('pc1920-cards', 'pc1920-terfi', 'PC 1920×1080 terfi'))}
${row(...pc('pc1920-title', 'pc1920-title', 'PC 1920×1080 Title'), ...pc('pc1366-game', 'pc1366-oyun', 'PC 1366×768 oyun içi (kompakt)'))}
${row(
  fig(
    'after-pc1920-bolgeler.png',
    1160,
    653,
    'PC 1920×1080 bölge haritası (A–H) · profil DESKTOP, uiScale 2, mantıksal 960×540, m=24',
    'SONRA',
  ),
  `<div style="width:1160px;color:#d8d2ea;font:600 14px/1.55 Rubik">
  <b style="color:#ffd84d">Okuma notu.</b> Önce: HUD iki kenara gerilmiş şerit (can çubuğu 1050 px, saat köşede 12 px yazı); ulti 480 px'lik telefon kolonunun içinde, ekranın ortasında; terfi kartları telefon kolonunda alt alta, klavye ipucu yok.<br>
  Sonra: kenar boşluğu simetrik (24 mantıksal = 48 px), HUD köşe kümeleri (sol kimlik+can+terfi, orta saat, sağ ticket+mola), ulti sol ortada Ø80, terfi kartları yan yana ve tam ekran, tuş ipuçları gerekli yerde (E, Esc, 1-2-3).<br>
  Telefon: HUD şeridi bugünküyle aynı iskelet; fark margin 10→12, mola düğmesi görünür 44×44, bölge numaraları 4/8 ızgarasına oturur. Terfi kartları başparmak bölgesine (alt %60) iner. Title değişmez (kare zaten güvenli alan içinde).
  </div>`,
)}
<div style="color:#ffd84d;font:800 16px Rubik;margin-top:6px">Telefon / SE / iPad (mantıksal ölçüler şartnamede)</div>
${row(
  fig('before-phone390-game.png', 215, 465, 'Telefon oyun içi · bugün', 'ÖNCE'),
  fig('after-phone390-oyun.png', 215, 465, 'Telefon oyun içi · öneri', 'SONRA'),
  fig('before-phone390-cards.png', 215, 465, 'Telefon terfi · bugün', 'ÖNCE'),
  fig('after-phone390-terfi.png', 215, 465, 'Telefon terfi · öneri (kartlar başparmak bölgesinde)', 'SONRA'),
  fig('before-phone390-title.png', 215, 465, 'Telefon Title · bugün', 'ÖNCE'),
  fig('before-phone390-title.png', 215, 465, 'Telefon Title · değişmez (yalnız token oturması)', 'SONRA'),
  fig('before-se375-game.png', 215, 382, 'SE 375×667 oyun içi · bugün', 'ÖNCE'),
  fig('after-se375-oyun.png', 215, 382, 'SE oyun içi · öneri', 'SONRA'),
  fig('before-ipad820-game.png', 232, 334, 'iPad dikey 820×1180 · bugün', 'ÖNCE'),
  fig('after-ipad820-oyun.png', 232, 334, 'iPad dikey · öneri (uiScale 1,5)', 'SONRA'),
)}
</div></body>`;
writeFileSync(path.join(here, '_sheet.html'), sheet);
const b2 = await chromium.launch();
const p2 = await (
  await b2.newContext({ viewport: { width: 2440, height: 1000 }, deviceScaleFactor: 1 })
).newPage();
await p2.goto(pathToFileURL(path.join(here, '_sheet.html')).href);
await p2.evaluate(() => document.fonts.ready);
await p2.waitForTimeout(500);
await p2.screenshot({ path: path.join(here, 'contact-sheet.png'), fullPage: true });
await b2.close();
unlinkSync(path.join(here, '_sheet.html'));
console.log('contact-sheet.png');
