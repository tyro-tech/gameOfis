// Uygulama / PWA / sekme ikonları: public/icons/*.png + iOS AppIcon. Kullanım: node tools/make-icons.mjs
// Tasarım (2026-11-30, Cenk "favicon, app resmi güzel olsun"): ikon küçükte okunmalı → tek odak, yüksek kontrast.
// Post-it sarısı zemin + Ice Latte Pınar'ın büstü (ui/heroArt.ts, mesai başı cut-in'iyle aynı çizim) + sağ üstte
// "OF!" konuşma balonu. Sekme ikonu (favicon) yalnızca balon: 16–32 px'te büst seçilmez. Tam sayı ölçek, yumuşatma yok.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const { outputFiles } = await build({
  stdin: {
    contents: `export { heroBust, HERO_W, HERO_H } from './src/ui/heroArt.ts';
               export { ptext } from '../shared/cutscenes.js';`,
    resolveDir: resolve('.'),
    loader: 'ts',
  },
  bundle: true,
  format: 'iife',
  globalName: 'ART',
  write: false,
});
const out = resolve('public/icons');
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage();
await pg.addScriptTag({ content: outputFiles[0].text });
const res = await pg.evaluate(() => {
  const { heroBust, HERO_W, HERO_H, ptext } = window.ART;
  const N = 80; // sanat pikseli kenarı
  /** "OF!" balonu (sol alt kuyruklu), sol üst köşesi (x, y) */
  const bubble = (g, x, y) => {
    const w = 31,
      h = 17;
    g.fillStyle = '#15171c';
    g.fillRect(x + 1, y, w - 2, h);
    g.fillRect(x, y + 1, w, h - 2);
    g.fillRect(x + 3, y + h, 6, 2);
    g.fillRect(x + 2, y + h + 2, 3, 2);
    g.fillStyle = '#ffffff';
    g.fillRect(x + 2, y + 1, w - 4, h - 2);
    g.fillRect(x + 1, y + 2, w - 2, h - 4);
    g.fillRect(x + 4, y + h - 1, 4, 2);
    g.fillRect(x + 3, y + h + 1, 1, 1);
    ptext(g, 'OF!', x + 4, y + 4, '#d63a52', 2);
  };
  const art = (withBust, opt) => {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    // zemin: post-it sarısı, altta koyu sarı çapraz bant (derinlik), ince ışık çizgileri
    g.fillStyle = '#ffd84d';
    g.fillRect(0, 0, N, N);
    g.fillStyle = '#f2b93a';
    for (let y = 0; y < N; y++) g.fillRect(0, y, Math.max(0, y - 34), 1);
    g.fillStyle = '#ffe98a';
    for (let i = 0; i < 6; i++) g.fillRect(4 + i * 3, 6 + i * 3, 2, 1);
    if (withBust) {
      const { canvas } = heroBust('pinar', opt);
      g.drawImage(canvas, Math.round((N - HERO_W) / 2) - 6, N - HERO_H + 6);
    }
    return c;
  };
  const scaled = (src, size, pad = 0) => {
    const k = Math.floor((size * (1 - 2 * pad)) / src.width),
      c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#ffd84d';
    g.fillRect(0, 0, size, size);
    const s = src.width * k,
      o = Math.floor((size - s) / 2);
    g.drawImage(src, o, o, s, s);
    return c.toDataURL('image/png');
  };
  const full = art(true);
  bubble(full.getContext('2d'), 46, 3);
  // sekme ikonu: yalnızca balon, 32×32 sanat pikseli
  const fav = document.createElement('canvas');
  fav.width = fav.height = 32;
  const fg = fav.getContext('2d');
  fg.fillStyle = '#ffd84d';
  fg.fillRect(0, 0, 32, 32);
  bubble(fg, 0, 5);
  // maskable: içerik ortadaki güvenli %80'de kalsın → %10 kenar payı
  return {
    i192: scaled(full, 192),
    i512: scaled(full, 512),
    m512: scaled(full, 512, 0.1),
    apple: scaled(full, 180),
    ios: scaled(full, 1024),
    fav32: scaled(fav, 32),
    fav16: scaled(fav, 16),
    preview: scaled(full, 640),
    // açılış ekranı: Pınar lattesini içer (6 kare, 192 px; kahve azalır). index.html #boot .tile CSS steps(6).
    sip: (() => {
      const F = [
        {},
        { sip: true, level: 0.9 },
        { sip: true, level: 0.65 },
        { sip: true, level: 0.4 },
        { sip: true, level: 0.15 },
        { level: 0.15 },
      ];
      const sheet = document.createElement('canvas');
      sheet.width = 192 * F.length;
      sheet.height = 192;
      const sg = sheet.getContext('2d');
      sg.imageSmoothingEnabled = false;
      F.forEach((o, i) => {
        const a = art(true, o);
        bubble(a.getContext('2d'), 46, 3);
        const k = Math.floor(192 / N),
          sz = N * k,
          off = Math.floor((192 - sz) / 2);
        sg.fillStyle = '#ffd84d';
        sg.fillRect(i * 192, 0, 192, 192);
        sg.drawImage(a, i * 192 + off, off, sz, sz);
      });
      return sheet.toDataURL('image/png');
    })(),
    // iOS açılış görseli (Capacitor Splash, 2732²): oyunun koyu zemini, ortada ikon ×6 + koyu gölge
    splash: (() => {
      const S = 2732,
        K = 6,
        c = document.createElement('canvas');
      c.width = c.height = S;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#29233a';
      g.fillRect(0, 0, S, S);
      const s = N * K,
        o = Math.floor((S - s) / 2);
      g.fillStyle = '#15171c';
      g.fillRect(o + K * 2, o + K * 2, s, s); // pixel gölge
      g.drawImage(full, o, o, s, s);
      return c.toDataURL('image/png');
    })(),
  };
});
await b.close();
const save = (name, url) => writeFileSync(resolve(out, name), Buffer.from(url.split(',')[1], 'base64'));
save('icon-192.png', res.i192);
save('icon-512.png', res.i512);
save('maskable-512.png', res.m512);
save('apple-touch-icon.png', res.apple);
save('favicon-32.png', res.fav32);
save('favicon-16.png', res.fav16);
save('splash-sip.png', res.sip); // açılış ekranı: Pınar lattesini içer (6 kare)
// iOS uygulama ikonu (Xcode 14+: tek 1024 px, saydamlıksız)
const iosSet = resolve('ios/App/App/Assets.xcassets/AppIcon.appiconset');
mkdirSync(iosSet, { recursive: true });
save('../../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png', res.ios);
writeFileSync(
  resolve(iosSet, 'Contents.json'),
  JSON.stringify(
    {
      images: [{ filename: 'AppIcon-1024.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }],
      info: { author: 'xcode', version: 1 },
    },
    null,
    2,
  ) + '\n',
);
// iOS açılış görseli (Capacitor varsayılanı beyazdı)
const splashSet = resolve('ios/App/App/Assets.xcassets/Splash.imageset');
for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'])
  writeFileSync(resolve(splashSet, f), Buffer.from(res.splash.split(',')[1], 'base64'));
if (process.env.PREVIEW) writeFileSync(process.env.PREVIEW, Buffer.from(res.preview.split(',')[1], 'base64'));
console.log(
  'icons: public/icons/{icon-192,icon-512,maskable-512,apple-touch-icon,favicon-32,favicon-16}.png + iOS AppIcon',
);
