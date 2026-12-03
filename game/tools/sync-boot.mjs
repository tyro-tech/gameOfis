#!/usr/bin/env node
// Yükleme ekranını (#boot) Hale'nin referans sayfasından oyuna taşır (kart FO2, Cenk 2026-12-03: "app için yaptığımız
// kapağı ilk giriş açılışta kullanalım ... ekranı tam kaplayan güzel bir loading ekranı"; başlık B2: küçük SURVIVORS).
// Kaynak: docs/art/2026-12-03-opening-v3/loading.html (artist; game/tools/opening-v3-loading-build.mjs üretir).
// Referans sayfa zemini ve figürü SVG süzgeçleriyle (feTurbulence doku, feDisplacementMap pürüz) çizer: WebKit'te
// (iPhone) tam ekran süzgeç kare başına yeniden hesaplanıyor, ölçümde 2 fps (yanıp sönen "Devam için dokun" bile
// takılıyordu). Bu yüzden WebP'ye basılır: public/icons/boot-bg.webp (kare, kapla; dokusuz), boot-grain.webp (256 px
// dikişsiz doku karosu, CSS'te zeminle çarpılır: tek seferlik boyama), boot-fig.webp (saydam, dokusu içinde); başlık balonu süzgeçsiz olduğu için satır içi SVG kalır (ilk boyamada hazır, ağ beklemez).
// Hedef: game/index.html `<!-- boot:start -->` … `<!-- boot:end -->` arası. CSS index.html'de elle tutulur.
// Kullanım (repo kökünden): node game/tools/sync-boot.mjs [--check]   (--check: işaret arası ve görseller güncel mi)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(here, '../../docs/art/2026-12-03-opening-v3/loading.html');
const dst = path.resolve(here, '../index.html');
const icons = path.resolve(here, '../public/icons');
const html = readFileSync(src, 'utf8');
const between = (s, a, b, from = 0) => {
  const i = s.indexOf(a, from);
  const j = s.indexOf(b, i + a.length);
  if (i < 0 || j < 0) throw new Error(`loading.html yapısı değişmiş: ${a} … ${b}`);
  return { text: s.slice(i, j + b.length), end: j + b.length };
};
const bg = between(html, '<div class="bg">', '</svg>');
const fig = between(html, '<div class="fig"', '</svg>', bg.end);
const head = between(html, '<div class="head">', '<small', fig.end);
const svgOf = (t) => t.slice(t.indexOf('<svg'));
// başlık bloğu: balon SVG'si (süzgeçsiz) + şerit + slogan + çubuk; alt satır main.ts'in sistem satırları
let headHtml = head.text.slice(0, -'<small'.length).trimEnd();
headHtml = headHtml
  .replace(/<div class="rib[^"]*" id="rib"><\/div>/, '<div class="rib big">SURVIVORS</div>')
  .replace(/<div class="slog" id="slog"><\/div>/, '<div class="slog">Beyaz yaka paça hayatta kal.</div>')
  .replace(/ id="(rib|slog|line)"/g, '');
if (/filter=/.test(headHtml))
  throw new Error('başlık bloğunda SVG süzgeci var: satır içi kalamaz, basılmalı');
if (!/class="load"/.test(headHtml)) throw new Error('loading.html: yükleme çubuğu (.load) yok');
const body = `      <div class="bg"></div>
      <img class="fig" src="./icons/boot-fig.webp" alt="Ice Latte Pınar" decoding="async" />
      ${headHtml}
        <small></small>
      </div>`;

const cur = readFileSync(dst, 'utf8');
const S = '<!-- boot:start -->',
  E = '<!-- boot:end -->';
const s = cur.indexOf(S),
  e = cur.indexOf(E);
if (s < 0 || e < s) throw new Error('index.html: boot:start/boot:end işaretleri yok');
const next = `${cur.slice(0, s + S.length)}\n${body}\n      ${cur.slice(e)}`;
const out = {
  bg: path.join(icons, 'boot-bg.webp'),
  grain: path.join(icons, 'boot-grain.webp'),
  fig: path.join(icons, 'boot-fig.webp'),
};
if (process.argv.includes('--check')) {
  const okHtml = next === cur,
    okImg = Object.values(out).every((f) => existsSync(f));
  if (!okHtml)
    console.log('FARK: index.html #boot loading.html ile aynı değil (node game/tools/sync-boot.mjs)');
  if (!okImg) console.log('EKSİK: public/icons/boot-{bg,grain,fig}.webp');
  if (!okHtml || !okImg) process.exit(1);
  console.log('OK  #boot güncel');
  process.exit(0);
}

// --- WebP'ye bas (Chromium, ses yok). Doku: referans sayfanın .grain katmanı (fractalNoise, çarpma, %50), görsel
// başına ekrandaki ölçeğe göre sıklık (telefonda CSS pikseli başına ≈ 0,85) ---
const { chromium } = await import('playwright');
const b = await chromium.launch({ args: ['--mute-audio'] });
try {
  const pg = await b.newPage();
  const bake = (svg, w, h, freq, alpha) =>
    pg.evaluate(
      async ({ svg, w, h, freq, alpha }) => {
        const load = (src) =>
          new Promise((res, rej) => {
            const i = new Image();
            i.onload = () => res(i);
            i.onerror = rej;
            i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
          });
        const sized = svg
          ? svg.replace('<svg ', `<svg width="${w}" height="${h}" `)
          : `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#fff"/></svg>`;
        const grain = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.16  0 0 0 0 0.05  0 0 0 0.9 -0.28"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>`;
        const [art, gr] = await Promise.all([load(sized), load(grain)]);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d');
        g.drawImage(art, 0, 0, w, h);
        g.globalCompositeOperation = 'multiply';
        g.globalAlpha = 0.5;
        if (freq > 0) g.drawImage(gr, 0, 0, w, h);
        if (alpha) {
          g.globalAlpha = 1;
          g.globalCompositeOperation = 'destination-in';
          g.drawImage(art, 0, 0, w, h);
        }
        return c.toDataURL('image/webp', 0.86).split(',')[1];
      },
      { svg, w, h, freq, alpha },
    );
  // zemin: kare 1024 görünüm kutusu, ekranı kaplar; dokusuz (yumuşak geçiş küçük sıkışır), doku ayrı karo
  writeFileSync(out.bg, Buffer.from(await bake(svgOf(bg.text), 1536, 1536, 0, false), 'base64'));
  // doku karosu (256 CSS px, dikişsiz): beyaz üstüne %50 doku → CSS'te zeminle çarpılır (background-blend-mode)
  writeFileSync(out.grain, Buffer.from(await bake(null, 256, 256, 0.85, false), 'base64'));
  // figür: 780×904 kutu, telefonda ≈ 510 CSS px yükseklik (DPR 3'te ≈ 1530 cihaz px) → 2× (1560×1808)
  writeFileSync(out.fig, Buffer.from(await bake(svgOf(fig.text), 1560, 1808, 0.85 / 3.5, true), 'base64'));
} finally {
  await b.close();
}
writeFileSync(dst, next);
const kb = (f) => Math.round(readFileSync(f).length / 1024);
console.log(
  `#boot yazıldı: başlık ${Math.round(headHtml.length / 1024)} KB satır içi, boot-bg.webp ${kb(out.bg)} KB, boot-grain.webp ${kb(out.grain)} KB, boot-fig.webp ${kb(out.fig)} KB`,
);
