// OF!İŞ yükleme (loading) ekranı önizlemesi, kart FO1: uygulama ikonunun boyalı Pınar'ı (kıyafet B) ekranı tam
// kaplayan kapak olarak + oyunun adı + slogan + yükleme çubuğu. Figür ikonla birebir aynı çizim: ikonun kaynağı
// (../2026-12-03-painted-icon/icon.svg) okunur, zemin ekrana göre uzar, figür alta sabitlenir.
// Çıktı: loading.html (duyarlı referans sayfa; ?p=0..100 ilerleme, ?ready=1 dokunuş bekler),
// loading-figure.svg (saydam figür), loading-{phone,pc}-b2.jpg (tek sürüm: B, küçük SURVIVORS kutusu), loading-b-vs-b2.jpg (önizleme; JPEG: doku yüzünden PNG 4 MB). Ses yok.
// Çalıştır (repo kökünden): node game/tools/opening-v3-loading-build.mjs
import { chromium } from 'playwright';
import { format, resolveConfig } from 'prettier';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// çıktılar ve girdiler belge klasöründe kalır (ADR 0015: araç game/tools/'ta)
const HERE = join(dirname(fileURLToPath(import.meta.url)), '../../docs/art/2026-12-03-opening-v3');
const INK = '#15171c';
const icon = readFileSync(join(HERE, '../2026-12-03-painted-icon/icon.svg'), 'utf8');
const defs = icon.slice(icon.indexOf('<defs>') + 6, icon.indexOf('</defs>'));
const fig0 = icon.indexOf('<g filter="url(#rough)">');
const figure = icon.slice(fig0, icon.lastIndexOf('<rect width="1024" height="1024" filter="url(#grain)"'));
if (fig0 < 0 || !figure.includes('</g>')) throw new Error('icon.svg yapısı değişmiş: figür grubu bulunamadı');

// figür: saydam zemin, ikonla aynı çizim; viewBox başın üstünden alt kenara (gövde alttan taşar)
const FIG_VB = [130, 120, 780, 904];
const figureSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FIG_VB.join(' ')}"><defs>${defs}</defs>${figure}</svg>`;
writeFileSync(join(HERE, 'loading-figure.svg'), figureSvg);

// zemin: ikonun sarısı; ışık sol üstten, sol altta koyu kama + tarama, sağ altta nokta dokusu. Kenarlara taşar.
const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>
<rect x="-2000" y="-2000" width="5024" height="5024" fill="url(#bgG)"/>
<rect x="-2000" y="-2000" width="5024" height="5024" fill="#f6c63e" opacity="0"/>
<path d="M -2000 -912 L 470 1024 L 470 3024 L -2000 3024 Z" fill="#f0b834" opacity="0.9"/>
<path d="M -2000 -1090 L 330 1024 L 330 3024 L -2000 3024 Z" fill="#e8a82c" opacity="0.9"/>
<path d="M -2000 -912 L 470 1024 L 380 1024 L -2000 -830 Z" fill="url(#hatch)" opacity="0.5"/>
<rect x="-2000" y="-2000" width="5024" height="5024" fill="url(#dots)" opacity="0.13"/>
<g fill="#fff6c4">
  <path d="M -400 -300 L -160 -300 L 620 330 L 580 348 Z" opacity="0.26"/>
  <path d="M -400 -120 L -400 -190 L 330 352 L 310 374 Z" opacity="0.2"/>
  <path d="M 62 84 L 128 112 L 122 126 L 58 102 Z"/><path d="M 112 128 L 170 152 L 165 165 L 108 144 Z"/>
  <path d="M 160 170 L 212 192 L 207 204 L 156 185 Z" opacity="0.9"/><path d="M 206 212 L 250 230 L 246 241 L 202 225 Z" opacity="0.75"/>
  <path d="M 250 252 L 284 266 L 281 275 L 247 263 Z" opacity="0.55"/>
</g></svg>`;

// başlık: ikonun balonuyla aynı dil (kalın mürekkep kontur, kırmızı harf, koyu kırmızı gölge, pembe parıltı).
// Harfler kontur çizgisiyle kurulur: O F ! İ Ş (İ noktalı, Ş çengelli).
const strokes = `<ellipse cx="60" cy="162" rx="33" ry="47"/><path d="M 135 222 L 135 114 L 174 114 M 135 164 L 166 164"/>
<path transform="translate(-16)" d="M 300 222 L 300 114"/><path transform="translate(-22)" d="M 409 134 Q 402 115 379 115 Q 350 115 350 139 Q 350 158 380 163 Q 411 168 411 188 Q 411 209 379 209 Q 354 209 347 191"/>`;
const fills = `<g transform="translate(-8)"><path d="M 211 100 L 249 100 L 239 184 L 221 184 Z"/><circle cx="230" cy="211" r="15"/></g><circle cx="284" cy="78" r="15"/>
<path d="M 350 232 L 368 232 L 359 258 L 343 258 Z"/>`;
const letters = `<g stroke-linejoin="miter" stroke-linecap="butt" fill="none">
<g transform="translate(5,6)"><g stroke="#7d0f22" stroke-width="27">${strokes}</g><g fill="#7d0f22">${fills}</g></g>
<g stroke="#e3233d" stroke-width="27">${strokes}</g><g fill="#e3233d">${fills}</g>
<g stroke="#ff8d86" stroke-width="5" stroke-linecap="round"><path d="M 39 138 Q 45 122 57 118"/><path d="M 127 118 L 127 150"/><path d="M 276 120 L 276 152"/><path d="M 338 132 Q 342 122 354 120"/></g></g>`;
const titleSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 560" role="img" aria-label="OF!İŞ">
<g>
  <path d="M 70 46 L 930 30 Q 968 30 970 66 L 978 392 Q 978 428 940 430 L 470 444 L 372 540 L 392 446 L 86 454 Q 48 454 46 418 L 32 84 Q 32 48 70 46 Z" fill="${INK}" stroke="${INK}" stroke-width="16" stroke-linejoin="round" transform="translate(12,15)"/>
  <path id="ttlBub" d="M 70 46 L 930 30 Q 968 30 970 66 L 978 392 Q 978 428 940 430 L 470 444 L 372 540 L 392 446 L 86 454 Q 48 454 46 418 L 32 84 Q 32 48 70 46 Z" fill="#fffdf6"/>
  <clipPath id="ttlBubC"><use href="#ttlBub"/></clipPath>
  <path d="M 990 250 L 990 470 L 30 470 L 44 396 L 820 376 Q 916 370 928 280 Z" fill="#d9dce8" clip-path="url(#ttlBubC)"/>
  <use href="#ttlBub" fill="none" stroke="${INK}" stroke-width="16" stroke-linejoin="round"/>
</g>
<g transform="rotate(-2.5 500 250) translate(120 -38) scale(1.78)">${letters}</g></svg>`;

const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>OF!İŞ yükleme ekranı (önizleme)</title>
<style>
  html,body{margin:0;height:100%;background:#f6c63e}
  #boot{position:fixed;inset:0;overflow:hidden;background:#f6c63e;font-family:-apple-system,system-ui,"Segoe UI",sans-serif;color:${INK}}
  #boot .bg,#boot .bg svg{position:absolute;inset:0;width:100%;height:100%}
  /* figür alta sabit, gövde alt kenardan taşar; dikeyde ortada, yatayda solda */
  #boot .fig{position:absolute;bottom:0;left:50%;height:min(60vh,124vw);aspect-ratio:${FIG_VB[2]}/${FIG_VB[3]};transform:translateX(-50%)}
  #boot .fig svg{width:100%;height:100%;display:block}
  #boot .head{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 6.5vh);width:min(90vw,46vh);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center}
  #boot .title{width:100%;display:block}
  #boot .rib{margin-top:-7%;background:${INK};color:#fffdf6;font-weight:800;letter-spacing:.04em;padding:.5em .9em .55em;border-radius:.35em;transform:rotate(-2deg);font-size:clamp(11px,3.6vw,22px);white-space:nowrap;box-shadow:.22em .26em 0 #c97f16}
  /* SURVIVORS kutusu küçük (Cenk 2026-12-03: eski B'nin ≈ %72'si); OF!İŞ balonu baskın */
  #boot .rib.big{font-size:clamp(11px,4vw,24px);letter-spacing:.3em;padding-left:1.1em;font-weight:900}
  #boot .slog{margin-top:.8em;font-weight:800;font-size:clamp(11px,3.4vw,20px);letter-spacing:.02em;color:#3a2c0c}
  /* yükleme çubuğu: mürekkep konturlu hap, krem yuva, kırmızı taramalı dolgu; altında sistem satırı */
  #boot .load{margin-top:1.5em;width:74%;height:clamp(12px,1.7vh,18px);border:3px solid ${INK};border-radius:99px;background:#fffdf6;box-shadow:3px 4px 0 ${INK};overflow:hidden;position:relative}
  #boot .load i{position:absolute;inset:0;width:var(--p,0%);background:repeating-linear-gradient(-52deg,#e3233d 0 7px,#c81c34 7px 11px);border-right:3px solid ${INK};transition:width .25s ease-out}
  #boot .load i::after{content:"";position:absolute;left:6px;right:8px;top:2px;height:2px;border-radius:2px;background:#ff8d86}
  #boot small{margin-top:.95em;font-weight:700;font-size:12px;letter-spacing:.06em;color:#5a4410;min-height:1em;white-space:nowrap}
  #boot.ready small{color:${INK};animation:tap 1.2s ease-in-out infinite}
  @keyframes tap{50%{opacity:.35}}
  .grain{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply;opacity:.5;pointer-events:none}
  @media (min-aspect-ratio:1/1){
    #boot .fig{left:31%;height:94vh}
    #boot .head{left:69%;top:50%;width:min(46vw,78vh);transform:translate(-50%,-54%)}
    #boot .rib{font-size:clamp(13px,1.9vw,26px)} #boot .rib.big{font-size:clamp(13px,2.1vw,29px)} #boot .slog{font-size:clamp(12px,1.6vw,22px)}
    #boot small{font-size:13px}
  }
  @media (prefers-reduced-motion:reduce){#boot.ready small{animation:none}}
</style></head><body>
<div id="boot">
  <div class="bg">${bgSvg}</div>
  <div class="fig" role="img" aria-label="Ice Latte Pınar">${figureSvg}</div>
  <div class="head">
    <div class="title">${titleSvg}</div>
    <div class="rib big">SURVIVORS</div>
    <div class="slog">Beyaz yaka paça hayatta kal.</div>
    <div class="load"><i></i></div>
    <small id="line"></small>
  </div>
  <svg class="grain"><filter id="gr2" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.16  0 0 0 0 0.05  0 0 0 0.9 -0.28"/></filter><rect width="100%" height="100%" filter="url(#gr2)"/></svg>
</div>
<script>
  // önizleme parametreleri. Metinler onaylı: ad, slogan, opening.json boot[0] ve continue.touch
  var q = new URLSearchParams(location.search), boot = document.getElementById('boot');
  boot.style.setProperty('--p', (q.get('p') || '62') + '%');
  if (q.get('ready')) { boot.classList.add('ready'); boot.style.setProperty('--p', '100%'); document.getElementById('line').textContent = 'Devam için dokun'; }
  else document.getElementById('line').textContent = "VPN'e bağlanılıyor…";
</script></body></html>`;
// repo biçim denetimi (prettier --check) üretilen sayfayı da okur: yazmadan önce biçimle
writeFileSync(
  join(HERE, 'loading.html'),
  await format(html, { ...(await resolveConfig(join(HERE, 'loading.html'))), parser: 'html' }),
);

const browser = await chromium.launch({ args: ['--mute-audio'] });
const url = pathToFileURL(join(HERE, 'loading.html')).href;
for (const dev of [
  { id: 'phone', w: 402, h: 874, dpr: 3 },
  { id: 'pc', w: 1280, h: 800, dpr: 1 },
]) {
  const page = await browser.newPage({
    viewport: { width: dev.w, height: dev.h },
    deviceScaleFactor: dev.dpr,
  });
  await page.goto(url);
  await page.waitForTimeout(350);
  await page.screenshot({ path: join(HERE, `loading-${dev.id}-b2.jpg`), type: 'jpeg', quality: 90 });
  if (dev.id === 'phone') {
    await page.goto(`${url}?ready=1`);
    await page.waitForTimeout(100);
    await page.screenshot({ path: join(HERE, 'loading-phone-ready.jpg'), type: 'jpeg', quality: 90 });
  }
  await page.close();
}
// eski B ile yan yana (karar kaydı); eski kareler klasörde durur
{
  const b64 = (f) => 'data:image/jpeg;base64,' + readFileSync(join(HERE, f)).toString('base64');
  const page = await browser.newPage({ viewport: { width: 1500, height: 760 }, deviceScaleFactor: 1 });
  const cell = (f, label, h) =>
    `<figure><img src="${b64(f)}" style="height:${h}px"><figcaption>${label}</figcaption></figure>`;
  await page.setContent(`<style>body{margin:0;background:#1a1c24;color:#d5d7ea;font:600 15px -apple-system,sans-serif;padding:20px;display:flex;gap:18px;align-items:flex-start;width:max-content}
figure{margin:0}img{display:block;border-radius:4px}figcaption{margin-top:8px}</style>
${cell('loading-phone-b.jpg', 'eski B · telefon', 680)}${cell('loading-phone-b2.jpg', 'B2 · telefon (SURVIVORS kutusu küçük)', 680)}
${cell('loading-pc-b.jpg', 'eski B · PC', 420)}${cell('loading-pc-b2.jpg', 'B2 · PC', 420)}`);
  await page.waitForTimeout(300);
  const box = await page.evaluate(() => [document.body.scrollWidth + 40, document.body.scrollHeight + 40]);
  await page.setViewportSize({ width: box[0], height: box[1] });
  await page.screenshot({ path: join(HERE, 'loading-b-vs-b2.jpg'), type: 'jpeg', quality: 88 });
  await page.close();
}
await browser.close();
console.log('loading önizleme →', HERE);
