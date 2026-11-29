// PWA / ana ekran ikonlarını sprite atlasından üretir (public/icons/*.png).
// Kullanım: node tools/make-icons.mjs   (önce: npm run game:export ile atlas güncel olsun)
// İkon: koyu zemin, üstte Kartal Yuvası "24" tabelası, altta Ice Latte Pınar ve EYT Mahmut. Tam sayı ölçek, yumuşatma yok.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const atlas = JSON.parse(readFileSync(resolve('public/assets/sprites.json'), 'utf8'));
const png = 'data:image/png;base64,' + readFileSync(resolve('public/assets/sprites.png')).toString('base64');
const out = resolve('public/icons');
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage();
const res = await pg.evaluate(
  async ({ png, frames }) => {
    const img = new Image();
    img.src = png;
    await img.decode();
    const draw = (g, name, x, y, k) => {
      const f = frames[name].frame;
      g.drawImage(img, f.x, f.y, f.w, f.h, x, y, f.w * k, f.h * k);
    };
    // size: kenar, pad: maskable için güvenli alan oranı
    const make = (size, pad) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#29233a';
      g.fillRect(0, 0, size, size);
      const inner = size * (1 - pad * 2),
        k = Math.max(1, Math.floor(inner / 90)); // 40 px tabela + 2×40 px karakter ≈ 90 birim genişlik
      const sw = 40 * k,
        cw = 40 * k,
        total = 22 * k + 6 * k + 34 * k,
        top = (size - total) / 2;
      draw(g, 'psign_0', (size - sw) / 2, top, k);
      const y = top + 28 * k;
      draw(g, 'pinar_idle_0', size / 2 - cw - 2 * k, y, k);
      draw(g, 'mahmut_idle_0', size / 2 + 2 * k, y, k);
      return c.toDataURL('image/png');
    };
    return {
      i192: make(192, 0.04),
      i512: make(512, 0.04),
      m512: make(512, 0.12),
      apple: make(180, 0.06),
      ios: make(1024, 0.1),
    };
  },
  { png, frames: atlas.frames },
);
await b.close();
const save = (name, url) => writeFileSync(resolve(out, name), Buffer.from(url.split(',')[1], 'base64'));
save('icon-192.png', res.i192);
save('icon-512.png', res.i512);
save('maskable-512.png', res.m512);
save('apple-touch-icon.png', res.apple);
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
console.log('icons: public/icons/{icon-192,icon-512,maskable-512,apple-touch-icon}.png + iOS AppIcon');
