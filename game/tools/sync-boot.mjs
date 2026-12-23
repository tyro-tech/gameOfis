#!/usr/bin/env node
// Yükleme ekranını (#boot, Y2 "Asansör"; Cenk 2026-12-23 "K1, L1, Y2") çizim kaynağından oyuna taşır.
// Kaynak: docs/art/2026-12-23-brand/loading/loading.html (parçalar `data-layer` ile işaretli) + wall-tile.svg (dikişsiz duvar).
// Kaynak sayfa kenarları ve dokuyu SVG süzgeçleriyle çizer (feTurbulence, feDisplacementMap): WebKit'te (iPhone) süzgeç
// kare başına yeniden hesaplanıyor, eski ekranda 2 fps ölçülmüştü. Bu yüzden her parça dokusuyla birlikte WebP katmana
// basılır (public/icons/boot-*.webp); hareket yalnız `transform` ve `opacity`. Satır içi SVG kalanlar süzgeçsiz: logo L1,
// kat rakamları, oklar, ensedeki ışık çizgileri.
// Hedef: game/index.html `<!-- boot:start -->` … `<!-- boot:end -->` arası. CSS ve kat betiği index.html'de elle tutulur.
// Kullanım (repo kökünden): node game/tools/sync-boot.mjs [--check]
//   --check: işaret arası kaynakla aynı mı, görseller bu kaynaktan mı basılmış (data-src özeti), hepsi yerinde mi
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(here, '../../docs/art/2026-12-23-brand/loading');
const src = path.join(srcDir, 'loading.html');
const wallSrc = path.join(srcDir, 'wall-tile.svg');
const dst = path.resolve(here, '../index.html');
const icons = path.resolve(here, '../public/icons');
const html = readFileSync(src, 'utf8');

// --- katmanlar: bölge = figür kutusunda (780×904) [sol, üst, sağ, alt]; px = birim başına piksel (telefonda figür birimi
// ≈ 0,53 CSS px, DPR 3'te ≈ 1,6 cihaz px); q = WebP kalitesi ---
const FIG = [0, 0, 780, 904];
const OPEN = [110, 184, 670, 912]; // kapı boşluğu (kaynakta clipPath "opn")
const LEAF = { l: [104, 176, 390, 912], r: [390, 176, 676, 912] };
const WIN = { l: [146, 236, 222, 706], r: [558, 236, 634, 706] }; // kanat camı (kanatta delik, altından katlar geçer)
const ROOMS = 1020; // üç katlık şerit karosu (340 × 3)
const LAYERS = {
  frame: { box: [54, 128, 734, 912], px: 1.6, q: 0.8 },
  panel: { box: [216, -30, 566, 150], px: 1.6, q: 0.8 },
  'leaf-l': { box: LEAF.l, px: 1.4, q: 0.72, win: WIN.l },
  'leaf-r': { box: LEAF.r, px: 1.4, q: 0.72, win: WIN.r },
  strip: { box: [0, 0, 80, ROOMS], px: 1.2, q: 0.7 },
  girl: { box: [184, 284, 596, 916], px: 1.6, q: 0.8 },
  crowd: { box: OPEN, px: 1.6, q: 0.78 },
  'arm-l': { box: [-30, 300, 300, 740], px: 1.5, q: 0.78 },
  'arm-r': { box: [500, 380, 800, 760], px: 1.5, q: 0.78 },
};
const WALL = { px: 1.6, size: 312, q: 0.8 };
const GRAIN = 0.42; // kaynak sayfanın .grain opaklığı
const file = (n) => path.join(icons, `boot-${n}.webp`);
const NAMES = ['wall', ...Object.keys(LAYERS)];

// --- işaretleme ---
const n2 = (v) => +v.toFixed(3);
const pos = ([x0, y0, x1, y1], [a0, b0, a1, b1] = FIG) => {
  const w = a1 - a0,
    h = b1 - b0;
  return `left:${n2(((x0 - a0) / w) * 100)}%;top:${n2(((y0 - b0) / h) * 100)}%;width:${n2(((x1 - x0) / w) * 100)}%;height:${n2(((y1 - y0) / h) * 100)}%`;
};
const vb = ([x0, y0, x1, y1]) => `viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}"`;
const img = (n, cls, parent) =>
  `<img class="${cls}" src="./icons/boot-${n}.webp" alt="" decoding="async" style="${pos(LAYERS[n].box, parent)}" />`;
/** kaynaktaki `data-layer` grubunun tam metni (iç içe <g> sayılır) */
const group = (name) => {
  const i = html.indexOf(`<g data-layer="${name}"`);
  if (i < 0) throw new Error(`loading.html: data-layer="${name}" yok`);
  const re = /<g[\s>]|<\/g>/g;
  re.lastIndex = i;
  for (let d = 0, m; (m = re.exec(html));) {
    d += m[0] === '</g>' ? -1 : 1;
    if (!d) return html.slice(i, re.lastIndex);
  }
  throw new Error(`loading.html: ${name} kapanmıyor`);
};
const title = html.match(/<div class="title">(<svg[\s\S]*?<\/svg>)<\/div>/)?.[1];
const slog = html.match(/<div class="slog">([^<]+)<\/div>/)?.[1];
if (!title || !slog) throw new Error('loading.html: logo ya da slogan yok');

const digits = group('digits');
const open = '<g transform="skewX(-5) translate(10 0)"';
const arrows = [...digits.match(/<g class="arr"[\s\S]*?<\/g>/)[0].matchAll(/<path[^>]*\/>/g)].map(
  (m) => m[0],
);
const dg = [...digits.matchAll(/<g class="dg"[\s\S]*?<\/g>/g)].map((m) => m[0]);
if (arrows.length !== 3 || dg.length !== 2) throw new Error('loading.html: kat göstergesi değişmiş');
const DISP = [280, 10, 530, 126];
const RIM = [196, 700, 584, 912];
const rim = group('rim').replace(/ (data-layer|class)="[^"]*"/g, '');
const inline = title + arrows + dg + rim;
if (/filter/.test(inline)) throw new Error('satır içi parçada SVG süzgeci var: basılmalı');

const leaf = (s) => `<div class="leaf d${s}" style="${pos(LEAF[s], OPEN)}">
            <div class="win" style="${pos(WIN[s], LEAF[s])}"><i></i></div>
            ${img(`leaf-${s}`, 'ly', LEAF[s])}
          </div>`;
const hash = createHash('sha256')
  .update(html)
  .update(readFileSync(wallSrc))
  .update(JSON.stringify([LAYERS, WALL, GRAIN]))
  .digest('hex')
  .slice(0, 12);
const raw = `      <div class="wall"></div>
      <div class="fig" aria-hidden="true" data-src="${hash}">
        <div class="open" style="${pos(OPEN)}">
          ${img('crowd', 'ly', OPEN)}
          ${leaf('l')}
          ${leaf('r')}
        </div>
        ${img('frame', 'ly')}
        <div class="glow"></div>
        ${img('panel', 'ly')}
        ${arrows.map((a, i) => `<svg class="ly arr a${i}" style="${pos(DISP)}" ${vb(DISP)}>${open} fill="#ff5a4a">${a}</g></svg>`).join('\n        ')}
        <svg class="ly floor" style="${pos(DISP)}" ${vb(DISP)}>${open}>${dg.join('')}</g></svg>
        ${img('arm-l', 'ly arm al')}
        ${img('arm-r', 'ly arm ar')}
        <div class="girl">
          ${img('girl', 'ly')}
          <svg class="ly rim" style="${pos(RIM)}" ${vb(RIM)}>${rim}</svg>
        </div>
      </div>
      <div class="head">
        <div class="title">${title}</div>
        <div class="slog">${slog}</div>
        <small></small>
      </div>`;
// üretilen blok da Prettier'dan geçer (npm run format:check index.html'i denetler)
const prettier = await import('prettier');
const cur = readFileSync(dst, 'utf8');
const S = '<!-- boot:start -->',
  E = '<!-- boot:end -->';
const s = cur.indexOf(S),
  e = cur.indexOf(E);
if (s < 0 || e < s) throw new Error('index.html: boot:start/boot:end işaretleri yok');
const next = await prettier.format(`${cur.slice(0, s + S.length)}\n${raw}\n      ${cur.slice(e)}`, {
  ...(await prettier.resolveConfig(dst)),
  filepath: dst,
});
if (process.argv.includes('--check')) {
  const miss = NAMES.filter((n) => !existsSync(file(n)));
  if (next !== cur) console.log('FARK: index.html #boot kaynakla aynı değil (node game/tools/sync-boot.mjs)');
  if (miss.length) console.log(`EKSİK: public/icons/${miss.map((n) => `boot-${n}.webp`).join(', ')}`);
  if (next !== cur || miss.length) process.exit(1);
  console.log('OK  #boot güncel');
  process.exit(0);
}

// --- WebP'ye bas (Chromium, ses yok). Doku: kaynağın .grain katmanı (fractalNoise, çarpma), telefonda CSS pikseli başına
// 0,85 sıklık; saydam parçada parçanın kendi alfasıyla kesilir ---
const { chromium } = await import('playwright');
const b = await chromium.launch({ args: ['--mute-audio'] });
const sizes = {};
try {
  const pg = await b.newPage();
  await pg.goto(`${pathToFileURL(src).href}?p=0`);
  const bake = (o) =>
    pg.evaluate(async (o) => {
      const NS = 'http://www.w3.org/2000/svg';
      const load = (t) =>
        new Promise((res, rej) => {
          const i = new Image();
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t);
        });
      const w = Math.round((o.box[2] - o.box[0]) * o.px),
        h = Math.round((o.box[3] - o.box[1]) * o.px);
      let art = o.svg;
      if (!art) {
        const g = document.querySelector(`[data-layer="${o.name}"]`).cloneNode(true);
        g.removeAttribute('class');
        let body;
        if (o.win) {
          // kanat: cam delik (altından kat şeridi geçer), parıltı ve pervaz camın üstünde kalır
          const [x0, y0, x1, y1] = o.win;
          g.querySelector('.strip').parentNode.remove();
          const kids = [...g.children],
            ink = kids.findIndex((k) => k.tagName === 'rect');
          kids[ink].remove();
          const ser = (l) => l.map((k) => new XMLSerializer().serializeToString(k)).join('');
          body = `<mask id="hole" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="1000"><path d="M0 0H800V1000H0Z" fill="#fff"/><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="22"/></mask><g mask="url(#hole)">${ser(kids.slice(0, ink))}</g>${ser(kids.slice(ink + 1))}`;
        } else body = new XMLSerializer().serializeToString(g);
        const defs = [...document.querySelectorAll('#boot .fig defs')].map((d) => d.innerHTML).join('');
        art = `<svg xmlns="${NS}" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${o.box[0]} ${o.box[1]} ${o.box[2] - o.box[0]} ${o.box[3] - o.box[1]}"><defs>${defs}</defs>${body}</svg>`;
      }
      const sized = art.replace('<svg ', `<svg width="${w}" height="${h}" `);
      const grain = `<svg xmlns="${NS}" width="${w}" height="${h}"><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${o.freq}" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.16  0 0 0 0 0.05  0 0 0 0.9 -0.28"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>`;
      const [a, gr] = await Promise.all([load(sized), load(grain)]);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.drawImage(a, 0, 0, w, h);
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = o.grain;
      g.drawImage(gr, 0, 0, w, h);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(a, 0, 0, w, h);
      return c.toDataURL('image/webp', o.q).split(',')[1];
    }, o);
  const put = async (name, o) => {
    const freq = +((0.85 * 0.53) / o.px).toFixed(3); // CSS pikseli başına 0,85 → görsel pikseli başına
    const buf = Buffer.from(await bake({ name, freq, grain: GRAIN, ...o }), 'base64');
    writeFileSync(file(name), buf);
    sizes[name] = +(buf.length / 1024).toFixed(1);
  };
  await put('wall', { ...WALL, box: [0, 0, WALL.size, WALL.size], svg: readFileSync(wallSrc, 'utf8') });
  for (const [n, o] of Object.entries(LAYERS)) await put(n, o);
} finally {
  await b.close();
}
writeFileSync(dst, next);
const total = Object.values(sizes).reduce((a, v) => a + v, 0);
console.log(
  `#boot yazıldı: index.html ${Math.round(next.length / 1024)} KB, görseller ${total.toFixed(0)} KB`,
  sizes,
);
