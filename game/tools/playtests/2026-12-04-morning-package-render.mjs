#!/usr/bin/env node
// Sabah paketi (kart A1, Cenk 2026-12-04): kapak, ikon, Pınar ana persona ve normal son için canlıdaki seçim +
// alternatifler, her biri önizleme karesiyle. Oyun koduna dokunmaz; yalnız okur ve kare basar. Ses yok (--mute-audio).
// Çıktı: docs/art/2026-12-04-morning-package/ (anlatım: docs/art/2026-12-04-morning-package.md).
// Çalıştır (repo kökünden): node game/tools/playtests/2026-12-04-morning-package-render.mjs
//   OUTFITS_DIR=<klasör>  ikon kıyafet denemeleri (outfit-{a,c,e}.png, 1024 px; repoya alınmadı). Yoksa ikon
//                         alternatifleri atlanır, var olan kareler kalır.
//   COPY_DIR=<klasör>     kareleri ayrıca buraya kopyala (isteğe bağlı).
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const OUT = join(ROOT, 'docs/art/2026-12-04-morning-package');
const OPEN = join(ROOT, 'docs/art/2026-12-03-opening-v3');
const ICON = join(ROOT, 'docs/art/2026-12-03-painted-icon');
const OUTFITS = process.env.OUTFITS_DIR || join(ICON, 'outfits');
mkdirSync(OUT, { recursive: true });
const b64 = (p, t = 'image/png') => `data:${t};base64,` + readFileSync(p).toString('base64');
const save = (name, dataUrl) => writeFileSync(join(OUT, name), Buffer.from(dataUrl.split(',')[1], 'base64'));

const browser = await chromium.launch({ args: ['--mute-audio'] });

// ---------------------------------------------------------------- 1. Kapak (boyalı loading, B2)
// Alternatifler aynı referans sayfanın (loading.html) üstüne yalnız CSS ile kurulur: geçiş tek dosyada (#boot CSS).
const COVER = {
  live: '',
  // A: kurumsal mavi vitrin. Zemin sarıdan "kurumsal broşür" mavisine; figür ve balon aynı.
  'alt-a': `#boot,html,body{background:#3d7bd8!important}#boot .bg{filter:hue-rotate(182deg) saturate(1.5) brightness(.74)}
    #boot .slog{color:#0f2a55}#boot small{color:#0f2a55}`,
  // B: yakın plan. Figür büyür (yüz ekranın ortasına), başlık küçülür.
  'alt-b': `#boot .fig{height:min(71vh,140vw)}#boot .head{width:min(66vw,34vh);top:calc(env(safe-area-inset-top,0px) + 4vh)}`,
};
{
  const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const url = pathToFileURL(join(OPEN, 'loading.html')).href + '?p=64';
  for (const [id, css] of Object.entries(COVER)) {
    await page.goto(url);
    if (css) await page.addStyleTag({ content: css });
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(OUT, `cover-${id}.jpg`), type: 'jpeg', quality: 86 });
  }
  // C: eski B (büyük SURVIVORS şeridi; karar kaydı loading-phone-b.jpg), aynı boya indirilir
  await page.setContent(
    `<body style="margin:0"><img src="${b64(join(OPEN, 'loading-phone-b.jpg'), 'image/jpeg')}" style="width:402px;height:874px;display:block"></body>`,
  );
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(OUT, 'cover-alt-c.jpg'), type: 'jpeg', quality: 86 });
  // yan yana
  const cells = ['live', 'alt-a', 'alt-b', 'alt-c']
    .map(
      (k) =>
        `<figure><img src="${b64(join(OUT, `cover-${k}.jpg`), 'image/jpeg')}"><figcaption>${k === 'live' ? 'CANLI' : k.toUpperCase()}</figcaption></figure>`,
    )
    .join('');
  await page.setViewportSize({ width: 4 * 300 + 5 * 20, height: 700 });
  await page.setContent(`<style>body{margin:0;background:#1a1c24;color:#d5d7ea;font:700 16px -apple-system,sans-serif;display:flex;gap:20px;padding:20px}
    figure{margin:0}img{width:300px;height:652px;border-radius:14px;display:block}figcaption{margin-top:8px;text-align:center}</style>${cells}`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, 'cover-compare.jpg'), type: 'jpeg', quality: 86 });
  await ctx.close();
}

// ---------------------------------------------------------------- 2. İkon (boyalı Pınar, kıyafet B)
const ICONS = [['live', join(ICON, 'icon-1024.png'), 'B · çizgili gömlek (canlı)']];
for (const [k, n] of [
  ['a', 'A · bomber + tişört'],
  ['c', 'C · kolej hırka'],
  ['e', 'E · yarım fermuar polar'],
]) {
  const p = join(OUTFITS, `outfit-${k}.png`);
  if (existsSync(p)) ICONS.push([`alt-${k}`, p, n]);
  else console.warn(`ikon: ${p} yok, icon-alt-${k}.png atlandı`);
}
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  // 512 px'e kaliteli küçültme (1024'lük denemeler ≈ 2 MB; paket hafif kalsın)
  for (const [id, p] of ICONS) {
    const url = await page.evaluate(async (src) => {
      const im = new Image();
      im.src = src;
      await im.decode();
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(im, 0, 0, 512, 512);
      return c.toDataURL('image/png');
    }, b64(p));
    save(`icon-${id}.png`, url);
  }
  // ana ekran boyları: 180 (iPhone), 60, 40; iOS köşe maskesi
  const row = ICONS.map(
    ([id, , n]) =>
      `<div class="r"><div class="sz">${[180, 60, 40]
        .map(
          (s) =>
            `<img src="${b64(join(OUT, `icon-${id}.png`))}" style="width:${s}px;height:${s}px;border-radius:${s * 0.2237}px">`,
        )
        .join('')}</div><p>${n}</p></div>`,
  ).join('');
  await page.setContent(`<style>body{margin:0;background:linear-gradient(160deg,#3b4a6b,#1d2233);color:#eef;font:700 15px -apple-system,sans-serif;padding:24px;display:flex;gap:28px}
    .sz{display:flex;align-items:flex-end;gap:14px}.r p{margin:10px 0 0}</style>${row}`);
  await page.waitForTimeout(300);
  const w = await page.evaluate(() => document.body.scrollWidth);
  await page.setViewportSize({ width: w, height: 270 });
  await page.screenshot({ path: join(OUT, 'icon-compare.png') });
  await page.close();
}

// ---------------------------------------------------------------- 3 + 4. Pınar ve normal son: tarayıcıda pixel çizim
const kit = (
  await build({
    stdin: {
      contents: `import { heroBust } from './game/src/ui/heroArt.ts';
        import { digits, ptext, seeded } from './game/src/art/cutscenes.js';
        window.K = { bust: (o) => heroBust('pinar', o).canvas, digits, ptext, seeded };`,
      resolveDir: ROOT,
    },
    bundle: true,
    write: false,
    format: 'iife',
    loader: { '.json': 'json' },
  })
).outputFiles[0].text;
const atlas = JSON.parse(readFileSync(join(ROOT, 'game/public/assets/sprites.json'), 'utf8')).frames;
const page = await browser.newPage();
await page.setContent('<body></body>');
await page.addScriptTag({ content: kit });
const shots = await page.evaluate(
  async ([atlasUrl, FR]) => {
    const im = new Image();
    im.src = atlasUrl;
    await im.decode();
    const { digits, bust } = window.K;
    const INK = '#15171c';
    const out = {};
    const canvas = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      return [c, g];
    };
    /** atlastaki kare → kendi tuvali */
    const fr = (n) => {
      const f = FR[n].frame;
      const [c, g] = canvas(f.w, f.h);
      g.drawImage(im, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      return c;
    };
    const flip = (src) => {
      const [c, g] = canvas(src.width, src.height);
      g.scale(-1, 1);
      g.drawImage(src, -src.width, 0);
      return c;
    };
    /** siluet: kare tek renge boyanır (ters ışık) */
    const sil = (src, col) => {
      const [c, g] = canvas(src.width, src.height);
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = col;
      g.fillRect(0, 0, c.width, c.height);
      return c;
    };
    const up = (src, s, bg) => {
      const [c, g] = canvas(src.width * s, src.height * s);
      if (bg) {
        g.fillStyle = bg;
        g.fillRect(0, 0, c.width, c.height);
      }
      g.drawImage(src, 0, 0, c.width, c.height);
      return c;
    };
    const px = (g, x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    /** konturlu kutu: 1 px mürekkep, sol üst ışık şeridi, sağ alt gölge şeridi */
    const box = (g, x, y, w, h, c, hi, lo) => {
      px(g, x, y, w, h, INK);
      px(g, x + 1, y + 1, w - 2, h - 2, c);
      if (hi) {
        px(g, x + 1, y + 1, w - 2, 1, hi);
        px(g, x + 1, y + 1, 1, h - 2, hi);
      }
      if (lo) {
        px(g, x + 1, y + h - 2, w - 2, 1, lo);
        px(g, x + w - 2, y + 1, 1, h - 2, lo);
      }
    };
    const veil = (g, c) => {
      g.fillStyle = c;
      g.fillRect(0, 0, 160, 90);
    };
    const clock = (g, x, y, s) => {
      box(g, x, y, 23, 9, '#111318');
      digits(g, s, x + 2, y + 2, '#ff9a3c', 1);
    };

    // ------------------------------------------------ Pınar: canlı, alternatif görünümler, çizgili gömlek önerisi
    const P = { idle: fr('pinar_idle_0'), walk: fr('pinar_walk_1'), attack: fr('pinar_attack_2') };
    /** öneri: gömlek kanondaki gibi çizgili. Açık mavi gömlek piksellerinde her 2. sütun bir ton koyu. */
    const striped = (src) => {
      const [c, g] = canvas(src.width, src.height);
      g.drawImage(src, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height);
      for (let y = 0; y < c.height; y++)
        for (let x = 0; x < c.width; x++) {
          const i = (y * c.width + x) * 4,
            [r, gg, b, a] = d.data.slice(i, i + 4);
          // açık mavi: mavi baskın, açık (gömlek ışık + orta ton; tişört beyazı ve kot koyusu dışarıda)
          const shirt = a > 0 && b > 200 && b - r > 28 && r > 140;
          if (shirt && x % 2 === 0) {
            d.data[i] = Math.round(r * 0.8);
            d.data[i + 1] = Math.round(gg * 0.86);
            d.data[i + 2] = Math.round(b * 0.94);
          }
        }
      g.putImageData(d, 0, 0);
      return c;
    };
    const sheet = (sprites, bustCan, label) => {
      const S = 6,
        B = 4,
        W = 3 * (40 * S + 16) + 64 * B + 40,
        H = 72 * B + 40;
      const [c, g] = canvas(W, H);
      g.fillStyle = '#f6c63e';
      g.fillRect(0, 0, W, H);
      let x = 16;
      for (const s of sprites) {
        g.drawImage(s, x, H - 34 * S - 30, 40 * S, 34 * S);
        x += 40 * S + 16;
      }
      g.fillStyle = '#e8a82c';
      g.fillRect(x - 6, 12, 2, H - 24);
      g.drawImage(bustCan, x + 10, 20, 64 * B, 72 * B);
      g.font = '700 15px -apple-system,sans-serif';
      g.fillStyle = INK;
      g.fillText(label, 16, 24);
      return c.toDataURL();
    };
    const sp = [P.idle, P.walk, P.attack];
    out['persona-live.png'] = sheet(sp, bust({}), 'CANLI · saha 40×34 (×6) + büst 64×72 (×4), kulaklık');
    // kanon: büstte kulaklık (heroArt 'phone' / 'screen' görünümleri kanon dışı kaldığı için pakette yok)
    out['persona-alt-a.png'] = sheet(
      sp.map(striped),
      bust({}),
      'A · saha gömleği çizgili (kanon: çizgili gömlek)',
    );
    out['persona-alt-b.png'] = sheet(
      sp,
      bust({ sip: true }),
      'B · büst varsayılanı yudum anı (latte ağızda)',
    );
    {
      // önce/sonra yakın çekim ×10
      const [c, g] = canvas(2 * 400 + 48, 340 + 20);
      g.fillStyle = '#f6c63e';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(P.idle, 16, 10, 400, 340);
      g.drawImage(striped(P.idle), 432, 10, 400, 340);
      out['persona-alt-a-closeup.png'] = c.toDataURL();
    }

    // ------------------------------------------------ Normal son: 160×90 storyboard kareleri
    const MUR = fr('murat_0'),
      MURT = fr('murat_3'),
      PIN = fr('pinar_idle_0'),
      PINL = flip(PIN),
      JUN = sil(fr('ibo_idle_0'), '#232637');
    const SKIN_M = ['#7a4a34', '#c08060', '#e0a47e'],
      SKIN_P = ['#b5744e', '#d79c72', '#ecb68a', '#f8d0a8'],
      NAIL = '#ff5d8f';

    /** çay ocağı: arka duvar fayans, raf + bardaklar, pano (defter ipucu), çaydanlık, tezgâh */
    const cayRoom = (g, morning) => {
      px(g, 0, 0, 160, 90, morning ? '#4a3a2e' : '#3a2a22');
      for (let y = 4; y < 52; y += 6)
        for (let x = (y / 6) % 2 ? 0 : 3; x < 160; x += 6) px(g, x, y, 5, 5, morning ? '#55443a' : '#43322a');
      // raf + ince belli bardaklar
      px(g, 8, 18, 50, 2, '#8a6a4a');
      px(g, 8, 20, 50, 1, INK);
      for (let i = 0; i < 6; i++) {
        px(g, 11 + i * 8, 13, 4, 5, '#c0392b');
        px(g, 11 + i * 8, 13, 1, 5, '#e06a5a');
        px(g, 11 + i * 8, 12, 4, 1, '#f0d9c0');
      }
      // pano: mantar + iğneli kâğıtlar (yazısız çizgiler)
      box(g, 112, 8, 34, 24, '#a87a4e', '#c49766', '#7a5636');
      for (const [x, y, c] of [
        [116, 11, '#f4f1ea'],
        [127, 12, '#ffd84d'],
        [137, 10, '#bfe3ff'],
        [119, 21, '#ffd0e2'],
        [131, 21, '#f4f1ea'],
      ]) {
        px(g, x, y, 8, 8, c);
        px(g, x + 1, y + 3, 6, 1, '#9a8f80');
        px(g, x + 1, y + 5, 4, 1, '#9a8f80');
        px(g, x + 3, y, 2, 1, '#d63a52');
      }
      // zemin
      px(g, 0, 70, 160, 20, morning ? '#6a5040' : '#5a4030');
      for (let x = 0; x < 160; x += 20) px(g, x, 70, 1, 20, morning ? '#5e4636' : '#4e3628');
    };
    const counter = (g, x, w) => {
      px(g, x, 58, w, 14, '#8a6a4a');
      px(g, x, 58, w, 1, INK);
      px(g, x, 55, w, 3, '#a8845e');
      px(g, x, 54, w, 1, INK);
      px(g, x, 55, w, 1, '#c8a47e');
      px(g, x, 71, w, 1, INK);
      for (let i = x + 10; i < x + w; i += 24) px(g, i, 61, 1, 9, '#6e5236');
    };
    const samovar = (g, x, y) => {
      box(g, x, y + 6, 12, 12, '#c9c9c9', '#f0f0f0', '#8e8e8e');
      box(g, x + 2, y, 8, 7, '#c9c9c9', '#f0f0f0', '#8e8e8e');
      px(g, x + 12, y + 9, 3, 2, INK);
    };
    /** açık defter (tezgâhta, yandan): krem sayfalar, cilt, kırmızı ayraç */
    const bookSmall = (g, x, y) => {
      px(g, x, y, 22, 4, INK);
      px(g, x + 1, y + 1, 10, 2, '#efe6cf');
      px(g, x + 11, y + 1, 10, 2, '#e2d6b8');
      px(g, x + 1, y + 1, 10, 1, '#fffaf0');
      px(g, x + 3, y + 2, 6, 1, '#8a7a60');
      px(g, x + 13, y + 2, 6, 1, '#8a7a60');
      px(g, x + 10, y + 4, 2, 3, '#c0392b');
    };
    /** el: bilek → parmaklar (sağa uzanan), deri rampası, kol rengi */
    const hand = (g, x, y, skin, sleeve, nails, left) => {
      const d = left ? -1 : 1,
        X = (v) => (left ? x - v : x + v);
      // kol
      for (let i = 0; i < 26; i++) px(g, left ? x + 26 - i : x - 26 + i, y - 2, 1, 9, INK);
      px(g, left ? x + 1 : x - 25, y - 1, 25, 7, sleeve[1]);
      px(g, left ? x + 1 : x - 25, y - 1, 25, 2, sleeve[2]);
      // avuç + parmaklar
      px(g, Math.min(X(0), X(9)), y - 2, 10, 9, INK);
      px(g, Math.min(X(0), X(8)), y - 1, 9, 7, skin[1]);
      px(g, Math.min(X(0), X(8)), y - 1, 9, 2, skin[2]);
      for (let k = 0; k < 3; k++) {
        const fy = y - 1 + k * 2;
        px(g, Math.min(X(9), X(14)), fy - (k === 0 ? 0 : 0), 6, 2, INK);
        px(g, Math.min(X(9), X(13)), fy, 5, 1, k === 0 ? skin[2] : skin[1]);
        if (nails) px(g, X(13) - (left ? 0 : 0), fy, 1, 1, NAIL);
      }
      // başparmak
      px(g, Math.min(X(4), X(8)), y + 5, 5, 3, INK);
      px(g, Math.min(X(4), X(7)), y + 6, 4, 1, skin[0]);
      return d;
    };
    const tray = (g, x, y) => {
      px(g, x, y, 30, 3, INK);
      px(g, x + 1, y + 1, 28, 1, '#d8dde6');
      for (let i = 0; i < 3; i++) {
        px(g, x + 4 + i * 8, y - 7, 5, 7, INK);
        px(g, x + 5 + i * 8, y - 6, 3, 6, '#c0392b');
        px(g, x + 5 + i * 8, y - 6, 1, 6, '#e06a5a');
        px(g, x + 5 + i * 8, y - 6, 3, 1, '#f0d9c0');
      }
    };
    /** masa + monitör (A1, C1) */
    const deskScene = (g, ev) => {
      px(g, 0, 0, 160, 90, '#29233a');
      for (let x = 0; x < 160; x += 16)
        for (let y = 0; y < 60; y += 16) px(g, x, y, 16, 16, ((x + y) / 16) % 2 ? '#2d2738' : '#29233a');
      // pencere: akşam
      box(g, 92, 6, 60, 32, '#3a2340', null, null);
      for (let i = 0; i < 10; i++) px(g, 94 + ((i * 13) % 54), 20 + ((i * 7) % 16), 2, 2, '#ffd84d');
      px(g, 93, 7, 58, 8, ev ? '#c86a4a' : '#5a3a6a');
      px(g, 121, 7, 1, 30, INK);
      px(g, 0, 60, 160, 30, '#33293f');
      // masa
      px(g, 14, 58, 96, 14, '#c3c9d2');
      px(g, 14, 57, 96, 1, INK);
      px(g, 14, 58, 96, 1, '#e7eaf0');
      px(g, 14, 70, 96, 2, '#8e96a3');
      box(g, 22, 38, 26, 18, '#14161b');
      px(g, 24, 40, 22, 14, '#2a3550');
      px(g, 33, 56, 4, 2, INK);
    };

    const S = 4; // önizleme ölçeği (160×90 → 640×360)
    const frames = {};
    const scene = (id, draw) => {
      const [c, g] = canvas(160, 90);
      draw(g);
      frames[id] = c;
      out[`ending-${id}.png`] = up(c, S).toDataURL();
    };

    // B · Defter (canlı seçim)
    scene('b-1', (g) => {
      cayRoom(g);
      clock(g, 66, 6, '17:55');
      samovar(g, 20, 37);
      g.drawImage(MUR, 50, 26);
      counter(g, 6, 104);
      bookSmall(g, 76, 51);
      g.drawImage(PINL, 108, 38);
      veil(g, 'rgba(255,170,90,.12)');
    });
    scene('b-2', (g) => {
      // yakın çekim: tezgâhta açık defter, son sayfa; Murat'ın eli kalemi uzatır, tepsi kenarda duruyor
      px(g, 0, 0, 160, 90, '#8a6a4a');
      for (let y = 0; y < 90; y += 7) px(g, 0, y, 160, 1, '#7e6042');
      tray(g, 4, 16);
      // defter
      px(g, 30, 10, 102, 74, INK);
      px(g, 31, 11, 49, 72, '#e2d6b8');
      px(g, 82, 11, 49, 72, '#efe6cf');
      px(g, 80, 11, 2, 72, '#a8977a');
      px(g, 82, 11, 49, 1, '#fffaf0');
      const r = window.K.seeded(7);
      for (let row = 0; row < 9; row++) {
        const y = 15 + row * 7;
        px(g, 33, y + 4, 45, 1, '#cbbd9e');
        px(g, 84, y + 4, 45, 1, '#d8ccb0');
        // sol sayfa: geçmiş kayıtlar (yazısız çizgiler + şeker küpleri)
        px(g, 34, y + 1, 6 + Math.floor(r() * 10), 1, '#5a4a38');
        px(g, 52, y + 1, 4 + Math.floor(r() * 12), 1, '#5a4a38');
        for (let k = 0; k < 1 + Math.floor(r() * 3); k++) px(g, 70 + k * 3, y, 2, 2, '#f8f6f0');
        if (row < 6) {
          px(g, 85, y + 1, 8 + Math.floor(r() * 8), 1, '#5a4a38');
          px(g, 100, y + 1, 6 + Math.floor(r() * 10), 1, '#5a4a38');
        }
      }
      // son satır: Pınar'ın kaydı (küçük latte imi + boş satır), vurgulu
      px(g, 84, 57, 45, 7, '#ffe9a8');
      px(g, 86, 57, 3, 5, INK);
      px(g, 87, 58, 1, 3, '#8a5a3a');
      px(g, 88, 55, 1, 2, '#5be0a3');
      px(g, 92, 59, 12, 1, '#5a4a38');
      px(g, 107, 59, 6, 1, '#5a4a38');
      px(g, 117, 58, 2, 2, '#f8f6f0');
      // kırmızı ayraç
      px(g, 120, 82, 3, 6, '#c0392b');
      // Murat'ın eli (soldan) kalemi uzatır
      hand(g, 54, 70, SKIN_M, ['#1d2a4a', '#2c3e6b', '#41588e']);
      px(g, 66, 70, 22, 2, INK);
      px(g, 67, 70, 19, 1, '#2f6bff');
      px(g, 86, 70, 3, 2, '#d8dde6');
      // Pınar'ın eli (sağdan) uzanır, pembe oje
      hand(g, 110, 73, SKIN_P, ['#6f8fba', '#a2bfe2', '#c6dcf3'], true, true);
      veil(g, 'rgba(255,170,90,.10)');
    });
    scene('b-3', (g) => {
      // Pazartesi 08:55: sabah ışığı; Pınar tezgâhta deftere yazar, kapıda yeni junior (ters ışıkta siluet)
      cayRoom(g, true);
      clock(g, 66, 6, '08:55');
      // kapı (sağda, aydınlık koridor)
      px(g, 132, 26, 24, 46, INK);
      px(g, 133, 27, 22, 44, '#f4ecd2');
      px(g, 133, 27, 22, 2, '#fffaf0');
      g.drawImage(JUN, 124, 38);
      px(g, 140, 50, 3, 4, '#ffd84d'); // yeni yaka kartı
      px(g, 140, 50, 3, 1, '#fff3c4');
      g.drawImage(MURT, 4, 36); // arka planda Murat, tepsiyle
      samovar(g, 40, 37);
      g.drawImage(PIN, 70, 26);
      counter(g, 30, 90);
      bookSmall(g, 88, 51);
      px(g, 96, 49, 1, 3, '#2f6bff'); // kalem
      veil(g, 'rgba(255,236,170,.10)');
    });

    // A · İmza
    scene('a-1', (g) => {
      deskScene(g, true);
      g.drawImage(PIN, 44, 26);
      clock(g, 4, 6, '17:55');
      // masaya kadro yazısı gelir (zarf + kâğıt, kenarı mühürlü)
      box(g, 60, 52, 26, 7, '#f4f1ea', '#ffffff', '#c9c3b5');
      px(g, 62, 54, 12, 1, '#9a8f80');
      px(g, 80, 54, 3, 3, '#c0392b');
      veil(g, 'rgba(255,150,80,.10)');
    });
    scene('a-2', (g) => {
      // yakın çekim: yazı (yazısız çizgiler), altta imza karalaması + yanında ince belli bardak izi (Murat)
      px(g, 0, 0, 160, 90, '#c3c9d2');
      px(g, 0, 0, 160, 4, '#e7eaf0');
      box(g, 34, 4, 92, 84, '#f8f6f0', '#ffffff', '#d8d2c8');
      px(g, 35, 5, 90, 8, '#2f6bff');
      const r = window.K.seeded(11);
      for (let row = 0; row < 7; row++) px(g, 40, 18 + row * 6, 40 + Math.floor(r() * 40), 1, '#8a8f9a');
      // imza çizgisi + karalama
      px(g, 82, 76, 36, 1, '#8a8f9a');
      const pts = [
        [84, 74],
        [87, 66],
        [89, 73],
        [92, 64],
        [94, 74],
        [98, 68],
        [101, 72],
        [105, 66],
        [108, 73],
        [114, 70],
      ];
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1],
          [x1, y1] = pts[i],
          n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let k = 0; k <= n; k++)
          px(g, x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, 1, 1, '#1d2a6b');
      }
      // bardak dibi halkası (çay lekesi) imzanın yanında
      for (let a = 0; a < 24; a++) {
        const t = (a / 24) * Math.PI * 2;
        px(g, 60 + Math.cos(t) * 7, 70 + Math.sin(t) * 4, 1, 1, '#b07a4a');
      }
    });
    scene('a-3', (g) => {
      cayRoom(g);
      clock(g, 66, 6, '17:58');
      samovar(g, 20, 37);
      counter(g, 6, 40);
      g.drawImage(MURT, 56, 36);
      g.drawImage(PINL, 98, 38);
      veil(g, 'rgba(255,170,90,.12)');
    });

    // C · Asansör
    scene('c-1', (g) => {
      // yakın çekim: iç zarftan yeni yaka kartı çıkar (mektup yok)
      px(g, 0, 0, 160, 90, '#c3c9d2');
      for (let y = 0; y < 90; y += 9) px(g, 0, y, 160, 1, '#b5bcc6');
      box(g, 22, 30, 96, 52, '#c9a46a', '#e0bd84', '#9a7a48'); // iç zarf
      px(g, 23, 31, 94, 1, '#e0bd84');
      px(g, 66, 34, 6, 6, INK);
      px(g, 67, 35, 4, 4, '#8a6a3a');
      // kart (zarftan yukarı kaymış)
      box(g, 52, 6, 34, 46, '#f8f6f0', '#ffffff', '#d8d2c8');
      px(g, 53, 7, 32, 7, '#15171c');
      px(g, 53, 13, 32, 1, '#e3b23c'); // yeni kart: altın şerit
      box(g, 58, 18, 13, 15, '#9fc6ef'); // foto
      px(g, 60, 20, 9, 5, '#1d1a22');
      px(g, 63, 18, 3, 2, '#1d1a22'); // topuz
      px(g, 61, 24, 7, 5, '#ecb68a');
      px(g, 60, 29, 9, 3, '#c6dcf3');
      px(g, 74, 21, 9, 1, '#8a8f9a');
      px(g, 74, 25, 7, 1, '#8a8f9a');
      px(g, 64, 4, 10, 2, '#2f6bff'); // kordon
      px(g, 66, 2, 6, 3, '#2f6bff');
      px(g, 58, 40, 22, 6, '#e3b23c');
      px(g, 58, 40, 22, 1, '#fff3c4');
      hand(g, 132, 60, SKIN_P, ['#6f8fba', '#a2bfe2', '#c6dcf3'], true, true);
    });
    scene('c-2', (g) => {
      // asansör paneli: okuyucu yeşil, en üst düğme ilk kez yanar
      px(g, 0, 0, 160, 90, '#8a95a8');
      for (let x = 0; x < 160; x += 3) px(g, x, 0, 1, 90, '#7f8a9d');
      box(g, 54, 4, 52, 84, '#b5bfcc', '#dfe6ee', '#7f8a9d');
      const btn = (x, y, lit) => {
        px(g, x, y, 9, 9, INK);
        px(g, x + 1, y + 1, 7, 7, lit ? '#ffb347' : '#5b6577');
        px(g, x + 2, y + 2, 3, 2, lit ? '#fff3c4' : '#7f8a9d');
        if (lit) {
          g.fillStyle = 'rgba(255,190,90,.28)';
          g.fillRect(x - 3, y - 3, 15, 15);
        }
      };
      btn(75, 9, true);
      for (let i = 1; i < 6; i++) btn(75, 9 + i * 11, false);
      digits(g, '24', 62, 22, '#3a3f52', 1);
      // okuyucu
      box(g, 62, 74, 36, 11, '#22252e');
      px(g, 70, 77, 20, 2, '#5be0a3');
      // el + kart okuyucuya
      hand(g, 132, 76, SKIN_P, ['#6f8fba', '#a2bfe2', '#c6dcf3'], true, true);
      box(g, 96, 70, 16, 11, '#f8f6f0', '#ffffff', '#d8d2c8');
      px(g, 97, 71, 14, 2, '#15171c');
      px(g, 97, 73, 14, 1, '#e3b23c');
    });
    scene('c-3', (g) => {
      // gösterge 24'ü geçer: kapı kapanırken çelikte Pınar'ın yansıması
      px(g, 0, 0, 160, 90, '#20232f');
      px(g, 0, 72, 160, 18, '#2c2f3d');
      box(g, 40, 14, 80, 60, '#3a3f52');
      px(g, 44, 18, 36, 56, '#9aa6b8');
      px(g, 80, 18, 36, 56, '#8a95a8');
      px(g, 79, 18, 2, 56, '#5b6577');
      // yansıma: soluk, mavimsi, sol kanatta
      g.globalAlpha = 0.32;
      g.drawImage(sil(PIN, '#3a4a6a'), 46, 36);
      g.globalAlpha = 1;
      // gösterge
      box(g, 66, 3, 28, 10, '#111318');
      digits(g, '25', 72, 5, '#ff9a3c', 1);
      px(g, 84, 6, 1, 5, '#ff9a3c');
      px(g, 83, 7, 3, 1, '#ff9a3c');
      px(g, 82, 8, 5, 1, '#ff9a3c');
      // aşağıda kalan ekip: lobide loş siluetler
      for (const [x, n] of [
        [2, 'zombie_idle_0'],
        [124, 'yalaka_idle_1'],
      ])
        g.drawImage(sil(fr(n), '#2a2e40'), x, 44);
    });

    // şeritler: 3 kare yan yana (×3), arada boşluk
    const strip = (ids) => {
      const s = 3,
        gap = 12,
        [c, g] = canvas(ids.length * 160 * s + (ids.length + 1) * gap, 90 * s + 2 * gap);
      g.fillStyle = '#1a1c24';
      g.fillRect(0, 0, c.width, c.height);
      ids.forEach((id, i) => g.drawImage(frames[id], gap + i * (160 * s + gap), gap, 160 * s, 90 * s));
      return c.toDataURL();
    };
    out['ending-live-strip.png'] = strip(['b-1', 'b-2', 'b-3', 'c-3']);
    out['ending-alt-a-strip.png'] = strip(['a-1', 'a-2', 'a-3']);
    out['ending-alt-c-strip.png'] = strip(['c-1', 'c-2', 'c-3']);
    return out;
  },
  [b64(join(ROOT, 'game/public/assets/sprites.png')), atlas],
);
for (const [n, u] of Object.entries(shots)) save(n, u);
await browser.close();

const files = readdirSync(OUT).sort();
console.log(files.join('\n'));
if (process.env.COPY_DIR) {
  mkdirSync(process.env.COPY_DIR, { recursive: true });
  for (const f of files) copyFileSync(join(OUT, f), join(process.env.COPY_DIR, f));
  console.log('kopya →', process.env.COPY_DIR);
}
