#!/usr/bin/env node
// mock.html -> 402x874 @2x PNG'ler (Playwright; repo kökünden: node game/tools/playtests/2026-12-02-faz3-goals-render.mjs)
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
// kayıt klasörü (mock.html, kareler): docs/ux/playtests/2026-12-02-faz3-goals/
const here = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../docs/ux/playtests/2026-12-02-faz3-goals',
);
const b = await chromium.launch();
const pg = await (
  await b.newContext({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 })
).newPage();
await pg.goto(pathToFileURL(path.join(here, 'mock.html')).href);
await pg.evaluate(() => document.fonts.ready);
await pg.waitForTimeout(500);
const ids = await pg.$$eval('.scr', (els) => els.map((e) => e.id));
for (const id of ids) await (await pg.$('#' + id)).screenshot({ path: path.join(here, `402-${id}.png`) });
console.log(ids.join('\n'));
await b.close();

// contact sheet: 6 sütun, 402x874 karelerin 0,65 ölçeği
{
  const cap = {
    'sicil-karne': '1 Sicil · Karne sekmesi',
    'sicil-hedefler': '2 Hedefler · sıradaki 3 + akordeon',
    'sicil-hedefler-acik': '3 Hedefler · Tadil B açık, kilitli',
    'sicil-hedefler-bitmis': '4 Hedefler · bitmiş / yeni',
    'terfi-kilitli': '5 Terfi · kilitli kart',
    'terfi-kilitli-baloncuk': '6 Terfi · baloncuk',
    'terfi-kilitli-buyuk-yazi': '7 Terfi · Büyük yazı',
    'tutanak-hedef-bitti': '8 Tutanak · hedef bitti',
    'ozluk-sozlesme': '9 Özlük · sözleşme seçici',
    'ozluk-sozlesme-sayfa': '10 Özlük · sözleşme sayfası',
    'title-vaka': '11 Başlık · Vaka (oynanmadı)',
    'title-vaka-oynandi': '12 Başlık · Vaka (oynandı)',
  };
  const html = `<body style="margin:0;background:#111;font-family:Rubik,system-ui,sans-serif"><div style="display:grid;grid-template-columns:repeat(6,261px);gap:14px;padding:16px;width:max-content">${ids
    .map(
      (id) =>
        `<figure style="margin:0"><img src="402-${id}.png" style="width:261px;height:568px;display:block"><figcaption style="color:#d8d2ea;font-size:13px;font-weight:700;padding:6px 2px">${cap[id]}</figcaption></figure>`,
    )
    .join('')}</div></body>`;
  const { writeFileSync } = await import('node:fs');
  writeFileSync(path.join(here, '_sheet.html'), html);
  const b2 = await chromium.launch();
  const p2 = await (
    await b2.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
  ).newPage();
  await p2.goto(pathToFileURL(path.join(here, '_sheet.html')).href);
  await p2.waitForTimeout(400);
  await p2.screenshot({ path: path.join(here, 'contact-sheet.png'), fullPage: true });
  await b2.close();
  (await import('node:fs')).unlinkSync(path.join(here, '_sheet.html'));
}
