// PWA / ana ekran ve iOS ikonlarını kapak resminden üretir (public/icons/*.png + iOS AppIcon).
// Kullanım: node tools/make-icons.mjs   (önce: npm run game:export ile atlas güncel olsun)
// İkon: kapak resminin (src/art/keyart.ts, başlık ekranıyla aynı kod) kule kırpması — yanan 24. kat ve
// "24" tabelası, önde Ice Latte Pınar ve EYT Mahmut. Tam sayı ölçek, yumuşatma yok.
import { chromium } from 'playwright';
import { transformWithEsbuild } from 'vite';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const atlas = JSON.parse(readFileSync(resolve('public/assets/sprites.json'), 'utf8'));
const png = 'data:image/png;base64,' + readFileSync(resolve('public/assets/sprites.png')).toString('base64');
const src = resolve('src/art/keyart.ts');
const { code: keyart } = await transformWithEsbuild(readFileSync(src, 'utf8'), src, {
  loader: 'ts',
  format: 'iife',
  globalName: 'KA',
});
const out = resolve('public/icons');
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage();
await pg.addScriptTag({ content: keyart });
const res = await pg.evaluate(
  async ({ png, frames }) => {
    const { KA_H, KA_SKY_TOP, keyArtLayout, drawKeyArt } = window.KA;
    const img = new Image();
    img.src = png;
    await img.decode();
    // sahne 1× (ikon kırpması ana kuleyi ortalar)
    const L = keyArtLayout(320),
      art = document.createElement('canvas');
    art.width = L.w;
    art.height = KA_H;
    drawKeyArt(art.getContext('2d'), L);
    const { x0, x1 } = L.tower,
      mid = Math.round((x0 + x1 + 12) / 2), // tabela sağda: biraz sağa kaydır
      floor = 121; // kırpmanın alt kenarı (kaldırım)
    const sprite = (g, name, cx, feet, flip) => {
      const f = frames[name].frame;
      g.save();
      g.translate(cx, feet - f.h);
      if (flip) {
        g.scale(-1, 1);
        g.drawImage(img, f.x, f.y, f.w, f.h, -f.w / 2, 0, f.w, f.h);
      } else g.drawImage(img, f.x, f.y, f.w, f.h, -f.w / 2, 0, f.w, f.h);
      g.restore();
    };
    // size: kenar (px), view: kırpılan sanat pikseli (yaklaşık; tam sayı ölçeğe yuvarlanır)
    const make = (size, view) => {
      const k = Math.max(1, Math.round(size / view)),
        n = Math.ceil(size / k);
      const crop = document.createElement('canvas');
      crop.width = crop.height = n;
      const g = crop.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.fillStyle = KA_SKY_TOP;
      g.fillRect(0, 0, n, n);
      const left = mid - Math.floor(n / 2),
        top = floor - n;
      g.drawImage(art, -left, -top);
      // önde iki kahraman, kulenin önünde sırt sırta
      sprite(g, 'pinar_idle_0', n / 2 - 13, n - 2, true);
      sprite(g, 'mahmut_idle_0', n / 2 + 13, n - 2, false);
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const o = c.getContext('2d');
      o.imageSmoothingEnabled = false;
      o.drawImage(crop, Math.floor((size - n * k) / 2), Math.floor((size - n * k) / 2), n * k, n * k);
      return c.toDataURL('image/png');
    };
    return {
      // büyükler: kule tepesi (kartal) + 24. kat + kahramanlar; küçükler: kahramanlar daha iri
      i192: make(192, 96),
      i512: make(512, 128),
      m512: make(512, 160), // maskable: içerik ortadaki %80'de kalsın
      apple: make(180, 90),
      ios: make(1024, 128),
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
