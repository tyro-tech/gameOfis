// Uygulama / PWA / sekme ikonları: public/icons/*.png + iOS AppIcon/Splash. (Yükleme ekranının katmanları: sync-boot.mjs)
// Kullanım: node tools/make-icons.mjs (npm run game:icons)
// Uygulama ikonu (Cenk 2026-12-23): yarı insan yarı zombi Pınar. Ana görsel docs/art/2026-12-23-brand/icon/icon-p2-1024.png
// (brand-icon-build.mjs); PWA/apple-touch ondan yüksek kaliteli küçültmeyle, iOS AppIcon bayt bayt kopya. Türevleri:
// icon-p2-maskable-1024.png (maskable) ve favicon-512.png (yalnız "OF!" balonu: 16–32 px'te yüz seçilmez).
// iOS açılış görseli: yükleme ekranının laciverti + logo L1 (#boot'a dikişsiz geçiş).
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, readFileSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BRAND = resolve('../docs/art/2026-12-23-brand');
const ICON_DIR = resolve(BRAND, 'icon');
const MASTER = resolve(ICON_DIR, 'icon-p2-1024.png');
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
    dataUrl(resolve(ICON_DIR, 'icon-p2-maskable-1024.png')),
    dataUrl(resolve(ICON_DIR, 'favicon-512.png')),
    dataUrl(resolve(BRAND, 'logo/logo-dark-bg.png')),
  ],
);
await b.close();
const save = (name, url) => writeFileSync(resolve(out, name), Buffer.from(url.split(',')[1], 'base64'));
save('icon-192.png', painted.i192);
save('icon-512.png', painted.i512);
save('maskable-512.png', painted.m512);
save('apple-touch-icon.png', painted.apple);
save('favicon-32.png', painted.fav32);
save('favicon-16.png', painted.fav16);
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
