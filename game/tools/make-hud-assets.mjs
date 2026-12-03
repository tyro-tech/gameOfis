// HUD BitmapText atlası (R14) + partikül dokuları (R15). Tekrar üretilebilir, elle PNG yok.
//   node game/tools/make-hud-assets.mjs        → game/public/assets/of-num.png + of-num.xml (BMFont XML)
//                                                game/public/assets/fx.png + fx.json (Phaser atlas, hash)
//   PREVIEW=dosya.png                          → ×6 önizleme sayfası (font + partiküller)
// Font: Tiny5 (@fontsource, OFL; "OF Rakam") kendi pixel ızgarasında, 8 px = 1 sanat pikseli (büyük harf 5 px).
// Glif alfa ≥ 128 eşiğiyle ikili (yumuşatma yok), dolgu BEYAZ (renk setTint ile), 1 px `#15171c` kontur (8 komşu)
// glife pişirilir: BitmapText stroke bilmez. ★ Tiny5'te yok: elle (5×5). Boy seçimi `docs/art/hud-bitmap-font.md`.
// Partiküller `src/ui/particle-art.ts`'ten (tek kaynak) pişirilir.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(GAME, '..');
const OUT = resolve(GAME, 'public/assets');
const font = (p) => readFileSync(resolve(ROOT, 'node_modules/@fontsource/tiny5/files', p)).toString('base64');

// HUD'da gereken her şey: rakamlar, işaretler, ₺, SV, Türkçe büyük/küçük harfler.
const CHARS = [
  '0123456789',
  ' :/%+-−×.,·₺★!?()#\'"',
  'ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZ',
  'abcçdefgğhıijklmnoöpqrsştuüvwxyz',
].join('');

// Tiny5'te olmayan glifler: satırlar taban çizgisinin 5 px üstünden başlar (büyük harf boyu).
const HAND = {
  '★': ['..#..', '..#..', '#####', '.###.', '.#.#.'],
  // ₺: Tiny5'inki 5 px'te "t" okunuyordu; çapraz iki çizgi + kıvrık taban
  '₺': ['.#...', '.#.#.', '.##..', '##..#', '.###.'],
};

const { outputFiles } = await build({
  stdin: {
    contents: `export { particleSheet } from './src/ui/particle-art.ts';`,
    resolveDir: GAME,
    loader: 'ts',
  },
  bundle: true,
  format: 'iife',
  globalName: 'FX',
  write: false,
});

const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage();
await pg.addScriptTag({ content: outputFiles[0].text });
const res = await pg.evaluate(
  async ({ lat, ext, CHARS, HAND, preview }) => {
    const add = async (d, ur) => {
      const ff = new FontFace('T5', `url(data:font/woff2;base64,${d})`, ur ? { unicodeRange: ur } : {});
      await ff.load();
      document.fonts.add(ff);
    };
    await add(lat);
    await add(ext, 'U+0100-02BA,U+20A0-20C0');
    const SIZE = 8, // Tiny5 doğal boyu: 1 px = 1 sanat pikseli
      ASC = 7, // fontBoundingBoxAscent (8 px)
      DESC = 2,
      INK = '#15171c';
    // 1) her glifi ikili maskeye çıkar
    const cv = document.createElement('canvas');
    cv.width = cv.height = 32;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.font = `${SIZE}px T5`;
    g.textBaseline = 'alphabetic';
    const BX = 8,
      BY = 20; // taban çizgisi
    const glyphs = [];
    for (const ch of [...CHARS]) {
      let adv = Math.round(g.measureText(ch).width);
      const on = new Set();
      if (HAND[ch]) {
        HAND[ch].forEach((row, j) =>
          [...row].forEach((c, i) => c === '#' && on.add(`${BX + i},${BY - 5 + j}`)),
        );
        adv = HAND[ch][0].length + 1;
      } else {
        g.clearRect(0, 0, 32, 32);
        g.fillStyle = '#fff';
        g.fillText(ch, BX, BY);
        const d = g.getImageData(0, 0, 32, 32).data;
        for (let y = 0; y < 32; y++)
          for (let x = 0; x < 32; x++) if (d[(y * 32 + x) * 4 + 3] >= 128) on.add(`${x},${y}`);
      }
      // kontur: dolgu piksellerinin 8 komşusu
      const ring = new Set();
      for (const k of on) {
        const [x, y] = k.split(',').map(Number);
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const n = `${x + dx},${y + dy}`;
            if (!on.has(n)) ring.add(n);
          }
      }
      let x0 = 99,
        y0 = 99,
        x1 = -1,
        y1 = -1;
      for (const k of ring) {
        const [x, y] = k.split(',').map(Number);
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
      if (!on.size) x0 = y0 = x1 = y1 = 0; // boşluk
      glyphs.push({
        ch,
        adv: adv + 1,
        on,
        ring,
        x0,
        y0,
        w: on.size ? x1 - x0 + 1 : 0,
        h: on.size ? y1 - y0 + 1 : 0,
      });
    }
    // 2) satır satır paketle (1 px boşluk)
    const W = 128;
    let px = 0,
      py = 0,
      rowH = 0;
    for (const gl of glyphs) {
      if (!gl.w) {
        gl.ax = gl.ay = 0;
        continue;
      }
      if (px + gl.w > W) {
        px = 0;
        py += rowH + 1;
        rowH = 0;
      }
      gl.ax = px;
      gl.ay = py;
      px += gl.w + 1;
      rowH = Math.max(rowH, gl.h);
    }
    const H = 2 ** Math.ceil(Math.log2(py + rowH));
    const at = document.createElement('canvas');
    at.width = W;
    at.height = H;
    const a = at.getContext('2d');
    const top = BY - ASC; // satır üstü
    let xml = `<?xml version="1.0"?>\n<font>\n  <info face="OF Rakam" size="${SIZE}" bold="0" italic="0" charset="" unicode="1" stretchH="100" smooth="0" aa="1" padding="0,0,0,0" spacing="1,1" outline="1"/>\n`;
    xml += `  <common lineHeight="${ASC + DESC + 2}" base="${ASC + 1}" scaleW="${W}" scaleH="${H}" pages="1" packed="0"/>\n  <pages>\n    <page id="0" file="of-num.png"/>\n  </pages>\n  <chars count="${glyphs.length}">\n`;
    for (const gl of glyphs) {
      a.fillStyle = INK;
      for (const k of gl.ring) {
        const [x, y] = k.split(',').map(Number);
        a.fillRect(gl.ax + x - gl.x0, gl.ay + y - gl.y0, 1, 1);
      }
      a.fillStyle = '#ffffff';
      for (const k of gl.on) {
        const [x, y] = k.split(',').map(Number);
        a.fillRect(gl.ax + x - gl.x0, gl.ay + y - gl.y0, 1, 1);
      }
      const xo = gl.w ? gl.x0 - BX : 0,
        yo = gl.w ? gl.y0 - top : 0;
      xml += `    <char id="${gl.ch.codePointAt(0)}" x="${gl.ax}" y="${gl.ay}" width="${gl.w}" height="${gl.h}" xoffset="${xo}" yoffset="${yo}" xadvance="${gl.adv}" page="0" chnl="15"/>\n`;
    }
    xml += `  </chars>\n</font>\n`;

    // 3) partiküller
    const { canvas: fx, frames } = window.FX.particleSheet(document);
    const json = { frames: {}, meta: { image: 'fx.png', size: { w: fx.width, h: fx.height }, scale: '1' } };
    for (const f of frames)
      json.frames[f.name] = {
        frame: { x: f.x, y: f.y, w: f.w, h: f.h },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: f.w, h: f.h },
        sourceSize: { w: f.w, h: f.h },
      };

    // 4) önizleme: koyu zeminde örnek HUD yazıları (×3, ×2) + atlas + partiküller ×6
    let prev = null;
    if (preview) {
      const S = 6,
        P = document.createElement('canvas');
      P.width = 1200;
      P.height = 640;
      const p = P.getContext('2d');
      p.imageSmoothingEnabled = false;
      p.fillStyle = '#2c3e66';
      p.fillRect(0, 0, P.width, P.height);
      const byCh = new Map(glyphs.map((gl) => [gl.ch, gl]));
      const tint = (hex) => {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const t = c.getContext('2d');
        t.drawImage(at, 0, 0);
        t.globalCompositeOperation = 'multiply';
        t.fillStyle = hex;
        t.fillRect(0, 0, W, H);
        t.globalCompositeOperation = 'destination-in';
        t.drawImage(at, 0, 0);
        return c;
      };
      const write = (s, x, y, k, hex = '#ffffff') => {
        const src = hex === '#ffffff' ? at : tint(hex);
        for (const ch of [...s]) {
          const gl = byCh.get(ch);
          if (!gl) continue;
          if (gl.w)
            p.drawImage(
              src,
              gl.ax,
              gl.ay,
              gl.w,
              gl.h,
              x + (gl.x0 - BX) * k,
              y + (gl.y0 - top) * k,
              gl.w * k,
              gl.h * k,
            );
          x += gl.adv * k;
        }
      };
      write('09:41', 16, 16, 4);
      write('SV 12', 260, 16, 2, '#ffd84d');
      write('+₺520', 420, 16, 3, '#5be0a3');
      write('−%8 ×2 ★', 700, 16, 3, '#ff6b7d');
      write('148', 16, 90, 2, '#8fb8ff');
      write('1.250', 120, 90, 3, '#ff9a3c');
      write('TERFİ HAZIR · ULTİ', 340, 90, 2);
      write('Çağrı Şükrü Gölgeİ ığüşöç', 16, 140, 2);
      p.drawImage(at, 16, 190, W * 4, H * 4);
      p.drawImage(fx, 560, 200, fx.width * S, fx.height * S);
      prev = P.toDataURL().split(',')[1];
    }
    return {
      png: at.toDataURL().split(',')[1],
      xml,
      fx: fx.toDataURL().split(',')[1],
      json,
      W,
      H,
      n: glyphs.length,
      prev,
    };
  },
  {
    lat: font('tiny5-latin-400-normal.woff2'),
    ext: font('tiny5-latin-ext-400-normal.woff2'),
    CHARS,
    HAND,
    preview: !!process.env.PREVIEW,
  },
);
await b.close();
mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, 'of-num.png'), Buffer.from(res.png, 'base64'));
writeFileSync(resolve(OUT, 'of-num.xml'), res.xml);
writeFileSync(resolve(OUT, 'fx.png'), Buffer.from(res.fx, 'base64'));
writeFileSync(resolve(OUT, 'fx.json'), JSON.stringify(res.json, null, 2) + '\n');
if (res.prev) writeFileSync(resolve(process.env.PREVIEW), Buffer.from(res.prev, 'base64'));
console.log(`of-num: ${res.n} glif, ${res.W}×${res.H} · fx: ${Object.keys(res.json.frames).length} kare`);
