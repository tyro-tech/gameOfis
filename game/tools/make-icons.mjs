// Uygulama / PWA / sekme ikonları + açılış katmanları: public/icons/*.png + iOS AppIcon/Splash.
// Kullanım: node tools/make-icons.mjs (npm run game:icons)
// Uygulama ikonu (Cenk 2026-12-23): "B, tek zombi". Ana görsel docs/art/2026-12-23-brand/icon/icon-b-1024.png (kaynağı
// brand-icon-build.mjs); PWA/apple-touch ondan yüksek kaliteli küçültmeyle, iOS AppIcon bayt bayt kopya. Türevleri:
// icon-b-maskable-1024.png (maskable) ve favicon-512.png (yalnız "OF!" balonu: 16–32 px'te yüz seçilmez).
// iOS açılış görseli: yükleme ekranının laciverti + logo L1 (#boot'a dikişsiz geçiş).
// Açılış (boot) ve kapak katmanları PIXEL kalır (stil kararı): Post-it sarısı zemin + Pınar büstü (ui/heroArt.ts) +
// "OF!" balonu; tam sayı ölçek, yumuşatma yok.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { writeFileSync, mkdirSync, readFileSync, copyFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { resolve } from 'node:path';

const { outputFiles } = await build({
  stdin: {
    contents: `export { heroBust, HERO_W, HERO_H } from './src/ui/heroArt.ts';
               export { ptext } from './src/art/cutscenes.js';
               export { bootHeroSheet, bootLogoSheet } from './src/ui/openingArt.ts';`,
    resolveDir: resolve('.'),
    loader: 'ts',
  },
  bundle: true,
  format: 'iife',
  globalName: 'ART',
  write: false,
});
const BRAND = resolve('../docs/art/2026-12-23-brand');
const ICON_DIR = resolve(BRAND, 'icon');
const MASTER = resolve(ICON_DIR, 'icon-b-1024.png');
/** PNG başlığından boyut ve renk tipi (alfa var mı?) */
const pngInfo = (buf) => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), colorType: buf[25] });
const master = readFileSync(MASTER),
  mi = pngInfo(master);
// App Store: 1024×1024, saydamlıksız (renk tipi 2 = RGB, 0 = gri). Alfa kanalı (4/6) ya da palet (3, tRNS olabilir) red.
if (mi.w !== 1024 || mi.h !== 1024 || (mi.colorType !== 2 && mi.colorType !== 0))
  throw new Error(`ikon ana görseli 1024×1024 alfasız olmalı: ${mi.w}×${mi.h}, renk tipi ${mi.colorType}`);
const out = resolve('public/icons');
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage();
await pg.addScriptTag({ content: outputFiles[0].text });
const res = await pg.evaluate(() => {
  const { heroBust, HERO_W, HERO_H, ptext } = window.ART;
  const N = 80; // sanat pikseli kenarı
  /** "OF!" balonu (sol alt kuyruklu), sol üst köşesi (x, y). `txt`/`w`/`tail`: açılışın sonundaki "OF!İŞ" balonu
   *  (Cenk 2026-12-02) daha geniş, kuyruğu topuzun üstüne binmesin diye sağda. */
  const bubble = (g, x, y, txt = 'OF!', w = 26, tail = 3, h = 17, ty = 4) => {
    // w 26: "OF!" ile sıkı, sağda boş beyaz kalmasın (Cenk 2026-12-02)
    g.fillStyle = '#15171c';
    g.fillRect(x + 1, y, w - 2, h);
    g.fillRect(x, y + 1, w, h - 2);
    g.fillRect(x + tail, y + h, 6, 2);
    g.fillRect(x + tail - 1, y + h + 2, 3, 2);
    g.fillStyle = '#ffffff';
    g.fillRect(x + 2, y + 1, w - 4, h - 2);
    g.fillRect(x + 1, y + 2, w - 2, h - 4);
    g.fillRect(x + tail + 1, y + h - 1, 4, 2);
    g.fillRect(x + tail, y + h + 1, 1, 1);
    ptext(g, txt, x + 4, y + ty, '#d63a52', 2);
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
      const { canvas } = heroBust('pinar', opt); // kulaklıklı Pınar (varsayılan, Cenk 2026-12-02)
      g.drawImage(canvas, Math.round((N - HERO_W) / 2), N - HERO_H + 6); // ortada (Cenk 2026-12-02)
    }
    return c;
  };
  // Açılış kapağı katmanları (index.html #boot .cover, Cenk 2026-12-02): arkada balonsuz latte içme şeridi
  // (6 kare), önde iki saydam balon katmanı: önce "OF!", sonda yumuşak geçişle "OF!İŞ".
  const K = Math.floor(512 / N),
    O = Math.floor((512 - N * K) / 2);
  const big = (src, fill) => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    if (fill) {
      g.fillStyle = '#ffd84d';
      g.fillRect(0, 0, 512, 512);
    }
    g.drawImage(src, O, O, N * K, N * K);
    return c;
  };
  const layer = (draw) => {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    draw(c.getContext('2d'));
    return big(c, false).toDataURL('image/png');
  };
  const SIP = [
    {},
    { sip: true, level: 0.9 },
    { sip: true, level: 0.65 },
    { sip: true, level: 0.4 },
    { sip: true, level: 0.15 },
    { level: 0.15 },
  ];
  const coverSip = (() => {
    const sh = document.createElement('canvas');
    sh.width = 512 * SIP.length;
    sh.height = 512;
    const g = sh.getContext('2d');
    g.imageSmoothingEnabled = false;
    SIP.forEach((o, i) => g.drawImage(big(art(true, o), true), i * 512, 0));
    return sh.toDataURL('image/png');
  })();
  const bubOf = layer((g) => bubble(g, 52, 2));
  const bubOfis = layer((g) => bubble(g, 37, 0, 'OF!İŞ', 42, 30, 20, 6)); // İ noktası ve Ş çengeli balona sığsın
  // #boot kahraman (6 kare 112×132) ve logo (OF! → OF!İŞ) şeritleri, ui/openingArt.ts; saydam, Node'da indeksli PNG
  const raw = (c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let bin = '';
    for (let i = 0; i < d.length; i++) bin += String.fromCharCode(d[i]);
    return { w: c.width, h: c.height, rgba: btoa(bin) };
  };
  const bootSheet = raw(window.ART.bootHeroSheet()),
    bootLogo = raw(window.ART.bootLogoSheet());
  return {
    bootSheet,
    bootLogo,
    coverSip,
    bubOf,
    bubOfis,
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
        bubble(a.getContext('2d'), 52, 2);
        const k = Math.floor(192 / N),
          sz = N * k,
          off = Math.floor((192 - sz) / 2);
        sg.fillStyle = '#ffd84d';
        sg.fillRect(i * 192, 0, 192, 192);
        sg.drawImage(a, i * 192 + off, off, sz, sz);
      });
      return sheet.toDataURL('image/png');
    })(),
  };
});
// Çizim ikonu: yüksek kaliteli küçültme (yarıya yarıya, her adım imageSmoothingQuality 'high'; tek adım 1024→32 dişli olur)
const dataUrl = (p) => 'data:image/png;base64,' + readFileSync(p).toString('base64');
const painted = await pg.evaluate(
  async ([iconSrc, maskSrc, favSrc, logoSrc]) => {
    const load = async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    };
    const [icon, mask, fav, logo] = await Promise.all([iconSrc, maskSrc, favSrc, logoSrc].map(load));
    const canvasOf = (w) => {
      const c = document.createElement('canvas');
      c.width = c.height = w;
      return c;
    };
    /** kare görseli size×size'a indir */
    const down = (img, size) => {
      let cur = img;
      while (cur.width / 2 >= size) {
        const n = canvasOf(Math.round(cur.width / 2)),
          g = n.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(cur, 0, 0, n.width, n.height);
        cur = n;
      }
      const c = canvasOf(size),
        g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(cur, 0, 0, size, size);
      return c.toDataURL('image/png');
    };
    return {
      i192: down(icon, 192),
      i512: down(icon, 512),
      m512: down(mask, 512), // maskable: build.mjs türevi (zemin taşar, içerik güvenli dairede)
      apple: down(icon, 180),
      fav32: down(fav, 32), // favicon: build.mjs türevi, yalnız "OF !" balonu
      fav16: down(fav, 16),
      preview: down(icon, 640),
      // iOS açılış görseli (Capacitor Splash, 2732²): dik telefonda yalnız ortadaki ~1260 px görünür, logo ona sığar
      splash: (() => {
        const S = 2732,
          w = 900,
          h = Math.round((w * logo.height) / logo.width),
          c = canvasOf(S),
          g = c.getContext('2d', { alpha: false });
        g.fillStyle = '#2a2f57';
        g.fillRect(0, 0, S, S);
        g.imageSmoothingQuality = 'high';
        g.drawImage(logo, (S - w) / 2, (S - h) / 2, w, h);
        return c.toDataURL('image/png');
      })(),
    };
  },
  [
    dataUrl(MASTER),
    dataUrl(resolve(ICON_DIR, 'icon-b-maskable-1024.png')),
    dataUrl(resolve(ICON_DIR, 'favicon-512.png')),
    dataUrl(resolve(BRAND, 'logo/logo-dark-bg.png')),
  ],
);
await b.close();
const save = (name, url) => writeFileSync(resolve(out, name), Buffer.from(url.split(',')[1], 'base64'));
save('icon-192.png', painted.i192);
save('icon-512.png', painted.i512);
// açılış kapağı katmanları (index.html #boot .cover)
save('cover-sip.png', res.coverSip);
save('cover-bubble-of.png', res.bubOf);
save('cover-bubble-ofis.png', res.bubOfis);
save('maskable-512.png', painted.m512);
save('apple-touch-icon.png', painted.apple);
save('favicon-32.png', painted.fav32);
save('favicon-16.png', painted.fav16);
save('splash-sip.png', res.sip); // açılış ekranı: Pınar lattesini içer (6 kare)
// #boot kahraman şeridi: indeksli (palet + tRNS) PNG, ≤ 15 KB hedefi
writeFileSync(resolve(out, 'boot-hero.png'), indexedPng(res.bootSheet));
writeFileSync(resolve(out, 'boot-logo.png'), indexedPng(res.bootLogo)); // kare 0 OF!, kare 1 OF!İŞ
// iOS uygulama ikonu (Xcode 14+: tek 1024 px, saydamlıksız): ana görselin kendisi, yeniden kodlamadan
const iosSet = resolve('ios/App/App/Assets.xcassets/AppIcon.appiconset');
mkdirSync(iosSet, { recursive: true });
copyFileSync(MASTER, resolve(iosSet, 'AppIcon-1024.png'));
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
  writeFileSync(resolve(splashSet, f), Buffer.from(painted.splash.split(',')[1], 'base64'));
if (process.env.PREVIEW)
  writeFileSync(process.env.PREVIEW, Buffer.from(painted.preview.split(',')[1], 'base64'));
console.log(
  'icons: public/icons/{icon-192,icon-512,maskable-512,apple-touch-icon,favicon-32,favicon-16}.png + iOS AppIcon',
);

/** RGBA → 8 bit indeksli PNG (≤ 256 renk; saydamlık tRNS). Pixel art'ta toDataURL'in RGBA PNG'sinden çok küçük. */
function indexedPng({ w, h, rgba }) {
  const px = Buffer.from(rgba, 'base64'),
    pal = new Map(),
    idx = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) {
    idx[y * (w + 1)] = 0; // filtre yok
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        a = px[i + 3],
        key = a ? px.readUInt32BE(i) : 0;
      if (!pal.has(key)) pal.set(key, pal.size);
      idx[y * (w + 1) + 1 + x] = pal.get(key);
    }
  }
  if (pal.size > 256) throw new Error(`boot-hero: ${pal.size} renk (> 256)`);
  const keys = [...pal.keys()],
    plte = Buffer.alloc(keys.length * 3),
    trns = Buffer.alloc(keys.length);
  keys.forEach((k, i) => {
    plte[i * 3] = (k >>> 24) & 255;
    plte[i * 3 + 1] = (k >>> 16) & 255;
    plte[i * 3 + 2] = (k >>> 8) & 255;
    trns[i] = k & 255;
  });
  const chunk = (type, data) => {
    const len = Buffer.alloc(4),
      crc = Buffer.alloc(4),
      td = Buffer.concat([Buffer.from(type), data]);
    len.writeUInt32BE(data.length);
    crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 3;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('PLTE', plte),
    chunk('tRNS', trns),
    chunk('IDAT', deflateSync(idx, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
