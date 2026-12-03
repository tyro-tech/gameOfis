#!/usr/bin/env node
// <id>.png kareleri + önce referansları -> contact-sheet.png. Önce: 2026-12-03-faz-cd-render.mjs
// Repo kökünden: node game/tools/playtests/2026-12-03-faz-cd-contact-sheet.mjs
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeFileSync, unlinkSync } from 'node:fs';
import path from 'node:path';
// kayıt klasörü (mock.html, kareler): docs/ux/playtests/2026-12-03-faz-cd/
const here = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../docs/ux/playtests/2026-12-03-faz-cd',
);
const B = '../2026-12-03-layout/';
const fig = (src, w, h, cap, tag) =>
  `<figure style="margin:0;width:${w}px"><div style="position:relative"><img src="${src}" style="width:${w}px;height:${h}px;display:block;background:#222">${tag ? `<span style="position:absolute;left:6px;top:6px;background:${tag === 'ÖNCE' ? '#d63a52' : '#2f9e6b'};color:#fff;font:800 12px Rubik;padding:3px 6px">${tag}</span>` : ''}</div><figcaption style="color:#d8d2ea;font:700 13px/1.35 Rubik;padding:5px 2px">${cap}</figcaption></figure>`;
const row = (...f) => `<div style="display:flex;gap:16px;align-items:flex-start">${f.join('')}</div>`;
const h2 = (t) => `<div style="color:#ffd84d;font:800 22px Rubik;margin-top:10px">${t}</div>`;
const pcW = 1160,
  pcH = 653,
  phW = 380,
  phH = 827;
const sheet = `<body style="margin:0;background:#15131c;font-family:Rubik,system-ui,sans-serif"><link rel="stylesheet" href="${B}fonts.css"><div style="padding:20px;width:2400px;display:flex;flex-direction:column;gap:16px">
<div style="color:#ffd84d;font:800 24px Rubik">Faz C/D · Ulti hazır göstergesi + terfi ekranı redesign · 2026-12-03 · HTML mock (oyun fontu + palet + gerçek dünya katmanı; ikon ve alev yer tutucu)</div>
${h2('C · Ulti hazır göstergesi: telefon sol alt, PC sol orta, aynı bileşen')}
${row(
  fig(
    'ulti-sheet.png',
    1000,
    600,
    'Durum şeridi: aynı bileşen Ø80 (PC) ve Ø64 (telefon). Alev 6×10 (×2), 3 kare; nabız 3 kare halka, ölçeksiz.',
  ),
  `<div style="display:flex;flex-direction:column;gap:12px">${fig('ulti-pc-fill.png', 640, 360, 'PC · doluyor (%42): halka + E kapağı + ad', 'SONRA')}${fig('ulti-pc-hazir.png', 640, 360, 'PC · HAZIR: alev + nabız + "HAZIR" + ipucu', 'SONRA')}</div>`,
  fig('ulti-ph-fill.png', 266, 578, 'Telefon · doluyor', 'SONRA'),
  fig('ulti-ph-hazir.png', 266, 578, 'Telefon · HAZIR (şerit de dolu + "HAZIR")', 'SONRA'),
)}
${h2('D · Terfi ekranı PC 1920×1080 (mantıksal 960×540, uiScale 2)')}
${row(fig(B + 'before-pc1920-cards.png', pcW, pcH, 'Bugün: kartlar telefon kolonunda, metin küçük, Tadil A/B aynı ikon, "İkram" etiketi anlaşılmıyor', 'ÖNCE'), fig('pc-terfi-tadil.png', pcW, pcH, 'Cenk senaryosu: Tadil A/B + normal. Dal rozeti (kare A / daire B) + plaka rengi + davranış glifi; nadirlik bandı + elmaslar; departman rozeti kutulu', 'SONRA'))}
${row(fig('pc-terfi-normal.png', pcW, pcH, 'Normal terfi: 3 farklı ikon, şu an → sonra, departman ilerlemesi (İkram ■□ = 1/2)', 'SONRA'), fig('pc-terfi-toplu.png', pcW, pcH, 'Toplu terfi ×3 (1/3) + 4 kart: Ortak Proje (iki departman birden), nadirlik 4 basamak (evrim = EFSANE)', 'SONRA'))}
${row(fig('pc-terfi-ayrinti.png', pcW, pcH, 'Ayrıntı (hover 500 ms ya da I): kart yüzü yerinde döner, düzen kaymaz. Tüm sayılar + departman bonusu açıklaması', 'SONRA'))}
${h2('D · Terfi ekranı telefon 402×874 (iPhone 17, güvenli alan 47/34)')}
${row(
  fig(B + 'before-phone390-cards.png', phW, phH, 'Bugün (390×844)', 'ÖNCE'),
  fig(
    'ph-terfi-normal.png',
    phW,
    phH,
    'Normal: kart 370×116, tüm kart dokunma hedefi; eylem satırları 44 px; "Basılı tut" ipucu',
    'SONRA',
  ),
  fig('ph-terfi-tadil.png', phW, phH, 'Tadil A + kilitli B şeridi + 2 normal kart', 'SONRA'),
  fig('ph-terfi-danisman.png', phW, phH, 'Danışman 1/2 + Ortak Proje bant etiketi', 'SONRA'),
  fig(
    'ph-terfi-ayrinti.png',
    phW,
    phH,
    'Basılı tut: ayrıntı sayfası (BUNU SEÇ ayrı düğme; bırakınca seçmez)',
    'SONRA',
  ),
)}
</div></body>`;
writeFileSync(path.join(here, '_sheet.html'), sheet);
const b2 = await chromium.launch();
const p2 = await (
  await b2.newContext({ viewport: { width: 2440, height: 1000 }, deviceScaleFactor: 1 })
).newPage();
await p2.goto(pathToFileURL(path.join(here, '_sheet.html')).href);
await p2.evaluate(() => document.fonts.ready);
await p2.waitForTimeout(600);
await p2.screenshot({ path: path.join(here, 'contact-sheet.png'), fullPage: true });
await b2.close();
unlinkSync(path.join(here, '_sheet.html'));
console.log('contact-sheet.png');
