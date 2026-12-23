#!/usr/bin/env node
// Yükleme ekranını (#boot) kapağın çiziminden oyuna taşır: kapaktaki asansör sahnesi, kapı kapalıyken başlar (Cenk
// 2026-12-23, kapak için: "bunu loadingede uyarlayamazmıyız"). Parçalar: brand-cover/boot.mjs; ad: logo-survivors-dark-bg.svg.
// Kapak kenarları ve dokuyu SVG süzgeçleriyle çizer (feTurbulence, feDisplacementMap): WebKit'te (iPhone) süzgeç kare
// başına yeniden hesaplanıyor, eski ekranda 2 fps ölçülmüştü. Bu yüzden her parça dokusuyla birlikte WebP katmana
// basılır (public/icons/boot-*.webp); hareket yalnız `transform` ve `opacity`. Satır içi SVG kalanlar süzgeçsiz: oda,
// kasa, kat rakamları, oklar, düğme ışığı, logo.
// Hedef: game/index.html `<!-- boot:start -->` … `<!-- boot:end -->` arası. CSS ve kat betiği index.html'de elle tutulur.
// Kullanım (repo kökünden): node game/tools/sync-boot.mjs [--check]
//   --check: işaret arası kaynakla aynı mı, görseller bu kaynaktan mı basılmış (data-src özeti), hepsi yerinde mi
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as B from './brand-cover/boot.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dst = path.resolve(here, '../index.html');
const icons = path.resolve(here, '../public/icons');
const logo = readFileSync(
  path.resolve(here, '../../docs/art/2026-12-23-brand/logo/logo-survivors-dark-bg.svg'),
  'utf8',
).trim();
const slog = 'Beyaz yaka paça hayatta kal.';

/** kapak birimi başına görsel pikseli: telefonda birim ≈ 0,3 CSS px, DPR 3'te ≈ 0,9 cihaz px */
const PX = 0.9;
/** kâğıt dokusu: karo (oda) ve parçalar */
const GRAIN = { size: 200, tile: 0.2, a: 0.22 };
const LAYERS = B.bootLayers();
const file = (n) => path.join(icons, `boot-${n}.webp`);
const NAMES = ['grain', ...Object.keys(LAYERS)];

// --- işaretleme ---
const n2 = (v) => +v.toFixed(3);
const pos = ([x0, y0, x1, y1], [a0, b0, a1, b1] = B.FIG) => {
  const w = a1 - a0,
    h = b1 - b0;
  return `left:${n2(((x0 - a0) / w) * 100)}%;top:${n2(((y0 - b0) / h) * 100)}%;width:${n2(((x1 - x0) / w) * 100)}%;height:${n2(((y1 - y0) / h) * 100)}%`;
};
const img = (n, cls = 'ly', parent) =>
  `<img class="${cls}" src="./icons/boot-${n}.webp" alt="" decoding="async" style="${pos(LAYERS[n].box, parent)}" />`;
const [fx0, fy0, fx1, fy1] = B.FIG;
/** sahne kutusunun tamamını kaplayan satır içi SVG */
const svg = (cls, inner) =>
  `<svg class="ly ${cls}" style="inset:0;width:100%;height:100%" viewBox="${fx0} ${fy0} ${fx1 - fx0} ${fy1 - fy0}">${inner}</svg>`;
const inline = B.room + B.frame + B.lamp + B.push + B.ticks + B.digits + B.arrows.join('') + B.down + logo;
if (/filter|mask/.test(inline)) throw new Error('satır içi parçada SVG süzgeci ya da maskesi var: basılmalı');

const hash = createHash('sha256')
  .update(JSON.stringify([LAYERS, GRAIN, PX]))
  .digest('hex')
  .slice(0, 12);
const raw = `      <div class="fig" aria-hidden="true" data-src="${hash}">
        ${svg('room', B.room)}
        <div class="grain"></div>
        <div class="in">
          <div class="open" style="${pos(B.OPEN)}">
            ${img('crowd', 'ly', B.OPEN)}
            ${img('leaf-l', 'ly leaf dl', B.OPEN)}
            ${img('leaf-r', 'ly leaf dr', B.OPEN)}
            <i></i>
          </div>
          ${svg('frame', B.frame)}
          ${img('sign')}
          ${B.arrows.map((a, i) => svg(`arr a${i}`, a)).join('\n          ')}
          ${svg('floor', B.digits)}
          ${svg('hot down', B.down)}
          ${img('plate')}
          ${svg('hot', B.lamp)}
          ${svg('push', B.push)}
          ${img('arm-l', 'ly arm al')}
          ${img('arm-r', 'ly arm ar')}
          ${img('hair', 'ly nod')}
          ${img('torso')}
          ${img('press', 'ly press')}
          ${img('head', 'ly nod')}
          ${img('latte')}
          ${svg('hot ticks', B.ticks)}
        </div>
      </div>
      <div class="head">
        <div class="title">${logo}</div>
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

// --- WebP'ye bas (Chromium, ses yok). Doku: kapağın kâğıt greni (fractalNoise, çarpma), saydam parçada parçanın kendi
// alfasıyla kesilir; oda için ayrıca dikişsiz siyah alfa karo ---
const { chromium } = await import('playwright');
const b = await chromium.launch({ args: ['--mute-audio'] });
const sizes = {};
try {
  const pg = await b.newPage();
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
      const { w, h } = o;
      // koyuluk = gürültü × a (siyah, alfa)
      const grain = `<svg xmlns="${NS}" width="${w}" height="${h}"><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.27" numOctaves="1" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.9 0.9 0 0 -0.62"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>`;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      const gr = await load(grain);
      if (!o.svg) {
        g.globalAlpha = o.a;
        g.drawImage(gr, 0, 0, w, h);
        return c.toDataURL('image/webp', 0.7).split(',')[1];
      }
      const a = await load(o.svg.replace('<svg ', `<svg width="${w}" height="${h}" `));
      g.drawImage(a, 0, 0, w, h);
      g.globalAlpha = o.a;
      g.globalCompositeOperation = 'source-atop';
      g.drawImage(gr, 0, 0, w, h);
      return c.toDataURL('image/webp', o.q).split(',')[1];
    }, o);
  const put = async (name, o) => {
    const buf = Buffer.from(await bake({ a: GRAIN.a, ...o }), 'base64');
    writeFileSync(file(name), buf);
    sizes[name] = +(buf.length / 1024).toFixed(1);
  };
  await put('grain', { w: GRAIN.size, h: GRAIN.size, a: GRAIN.tile });
  for (const [n, { box, q, svg }] of Object.entries(LAYERS))
    await put(n, { svg, q, w: Math.round((box[2] - box[0]) * PX), h: Math.round((box[3] - box[1]) * PX) });
} finally {
  await b.close();
}
writeFileSync(dst, next);
const total = Object.values(sizes).reduce((a, v) => a + v, 0);
console.log(
  `#boot yazıldı: index.html ${Math.round(next.length / 1024)} KB, görseller ${total.toFixed(0)} KB`,
  sizes,
);
