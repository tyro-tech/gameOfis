#!/usr/bin/env node
// Kart B1 (Faz 2 hazırlığı, yalnız önizleme): boss VS girişi için büst pilotu. Ücretsiz yol: mevcut kodlu büst hattı
// (game/src/ui/pixelkit.ts → heroArt.ts Pınar rev 8, bossArt.ts Hayro Şef); ücretli araç yok. Oyun koduna dokunmaz,
// yalnız okur ve kare basar. Ses yok (--mute-audio).
// Çıktı: docs/art/2026-12-09-bust-pilot/ (anlatım: docs/art/2026-12-09-bust-pilot.md).
// Çalıştır (repo kökünden): node game/tools/playtests/2026-12-09-bust-pilot.mjs
//   COPY_DIR=<klasör>  kareleri ayrıca buraya b1-<ad>.png olarak kopyala (isteğe bağlı).
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const OUT = join(ROOT, 'docs/art/2026-12-09-bust-pilot');
mkdirSync(OUT, { recursive: true });

// Büst ölçüsü (sabit): tuval 64×72 (HERO_W/H = BUST_W/H). Ekran ölçeği tam sayı, ekran kısa kenarına göre:
//   telefon dikey: sc = floor(min(W·0,66/64, H·0,36/72))  → 402×874: ×4 (256×288 CSS px)
//   PC yatay:      sc = floor(min(W·0,30/64, H·0,45/72))  → 1920×1080: ×6 (384×432), 1366×768: ×4
const BW = 64,
  BH = 72;
const scalePhone = (W, H) => Math.max(3, Math.floor(Math.min((W * 0.66) / BW, (H * 0.36) / BH)));
const scalePC = (W, H) => Math.max(3, Math.floor(Math.min((W * 0.3) / BW, (H * 0.45) / BH)));

// Metin: yalnız oyunda zaten onaylı olanlar (ad, saat etiketi, bossq.json "first" satırı).
const bossq = JSON.parse(readFileSync(join(ROOT, 'game/src/data/bossq.json'), 'utf8'));
const QUOTE = bossq.kuyruk?.first ?? Object.values(bossq)[0].first;
const PINAR = { name: 'ICE LATTE PINAR', col: '#ff8fb1', dark: '#3a1a2a' };
const HAYRO = { name: 'HAYRO ŞEF', tag: '⚠ BOSS · 12:00', col: '#ffd34d', dark: '#3a3110' };

const kit = (
  await build({
    stdin: {
      contents: `import { heroBust } from './game/src/ui/heroArt.ts';
        import { bossBust } from './game/src/ui/bossArt.ts';
        window.K = { pinar: () => heroBust('pinar', { look: 'headphones' }).canvas.toDataURL(),
                     hayro: () => bossBust('kuyruk').canvas.toDataURL() };`,
      resolveDir: ROOT,
    },
    bundle: true,
    write: false,
    format: 'iife',
    loader: { '.json': 'json' },
  })
).outputFiles[0].text;

const font = (pkg, file) =>
  'data:font/woff2;base64,' +
  readFileSync(join(ROOT, 'node_modules/@fontsource', pkg, 'files', file)).toString('base64');
const LAT =
    'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212,U+FEFF,U+FFFD',
  EXT =
    'U+0100-0130,U+0132-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0';
// unicode-range fontsource'tan (Türkçe ı latin dosyasında, Ş/ğ latin-ext'te)
const FONTS = `
@font-face{font-family:Pix;font-weight:700;src:url(${font('pixelify-sans', 'pixelify-sans-latin-700-normal.woff2')});unicode-range:${LAT}}
@font-face{font-family:Pix;font-weight:700;src:url(${font('pixelify-sans', 'pixelify-sans-latin-ext-700-normal.woff2')});unicode-range:${EXT}}
@font-face{font-family:Body;font-weight:800;src:url(${font('rubik', 'rubik-latin-800-normal.woff2')});unicode-range:${LAT}}
@font-face{font-family:Body;font-weight:800;src:url(${font('rubik', 'rubik-latin-ext-800-normal.woff2')});unicode-range:${EXT}}`;

const browser = await chromium.launch({ args: ['--mute-audio'] });
const page0 = await browser.newPage();
await page0.setContent('<body></body>');
await page0.addScriptTag({ content: kit });
const img = await page0.evaluate(() => ({ pinar: K.pinar(), hayro: K.hayro() }));
await page0.close();

const CSS = `${FONTS}
*{box-sizing:border-box}body{margin:0;overflow:hidden;background:#0f0d16;font-family:Body,sans-serif}
.st{position:relative;overflow:hidden}
.bust{position:absolute;image-rendering:pixelated}
.half{position:absolute;inset:0}
.name{position:absolute;font:700 var(--fs) Pix,monospace;color:#fff;letter-spacing:1px;
  text-shadow:3px 0 #000,-3px 0 #000,0 3px #000,0 -3px #000,3px 3px #000,-3px -3px #000,3px -3px #000,-3px 3px #000;line-height:1}
.tag{position:absolute;font:800 var(--ts) Body;letter-spacing:.5px}
.vs{position:absolute;font:700 var(--vs) Pix,monospace;color:#fff;line-height:1;transform:translate(-50%,-50%) rotate(var(--rot));
  text-shadow:4px 0 #15171c,-4px 0 #15171c,0 4px #15171c,0 -4px #15171c,4px 4px #15171c,-4px -4px #15171c,4px -4px #15171c,-4px 4px #15171c,8px 8px rgba(0,0,0,.5)}
.bub{position:absolute;background:#fff;border:4px solid var(--bc);border-radius:14px;color:#120e1c;
  font:800 var(--bs) Body;text-align:center;padding:12px 16px}
.bub:before{content:'';position:absolute;left:var(--tx);top:-16px;border:12px solid transparent;border-bottom:16px solid var(--bc);border-top:0}
.bub:after{content:'';position:absolute;left:calc(var(--tx) + 6px);top:-9px;border:6px solid transparent;border-bottom:10px solid #fff;border-top:0}
.speed{position:absolute;height:2px;background:#fff}`;

// diyagonal: (x0,y0) → (x1,y1), ekranı iki yarıya böler; bant kalınlığı t
const poly = (pts) => `polygon(${pts.map(([x, y]) => `${x}px ${y}px`).join(',')})`;
function speed(W, H, n, seed, rot, cx, cy, len) {
  let s = seed,
    out = '';
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const x = r() * W * 1.2 - W * 0.1,
      y = r() * H,
      l = 20 + r() * len,
      a = 0.08 + r() * 0.22;
    out += `<div class="speed" style="left:${x}px;top:${y}px;width:${l}px;opacity:${a};transform:rotate(${rot}rad);transform-origin:${cx - x}px ${cy - y}px"></div>`;
  }
  return out;
}

/** Telefon dikey. v='a': tam büst ×sc, her biri kendi yarısında; v='b': ×(sc+1) yakın plan, köşeden taşar. */
function phone(v) {
  const W = 402,
    H = 874,
    top = 59, // güvenli alan (iPhone dikey)
    bot = 34;
  const sc = scalePhone(W, H) + (v === 'b' ? 1 : 0);
  const bw = BW * sc,
    bh = BH * sc;
  const yL = v === 'b' ? 500 : 486,
    yR = v === 'b' ? 384 : 398; // diyagonal sol/sağ uç (yukarı Pınar, aşağı Hayro)
  const dy = (x) => yL + ((yR - yL) * x) / W;
  const rot = Math.atan2(yR - yL, W);
  // Pınar: sol üst, altı diyagonalde kesilir
  const px = v === 'b' ? -28 : 6,
    pBottom = dy(Math.max(0, px)) + 2, // en alçak nokta: alt kenarı baştan sona diyagonal keser
    py = Math.round(pBottom - bh);
  // Hayro: sağ alt, üstü diyagonalde kesilir; altı balona yer bırakır
  const hx = W - bw - (v === 'b' ? -28 : 6),
    hy = v === 'b' ? 402 : 418;
  const bubTop = hy + bh - (v === 'b' ? 8 : 6);
  const t = 8; // bant yarı kalınlığı
  const upper = poly([
    [0, 0],
    [W, 0],
    [W, yR - t],
    [0, yL - t],
  ]);
  const lower = poly([
    [0, yL + t],
    [W, yR + t],
    [W, H],
    [0, H],
  ]);
  const band = poly([
    [0, yL - t],
    [W, yR - t],
    [W, yR + t],
    [0, yL + t],
  ]);
  const html = `<div class="st" style="width:${W}px;height:${H}px;--fs:24px;--ts:13px;--vs:64px;--bs:16px;--rot:${rot}rad">
    <div class="half" style="clip-path:${upper};background:linear-gradient(160deg,#2a1622,${PINAR.dark})">${speed(W, H, 26, 7, rot, W / 2, dy(W / 2), 80)}</div>
    <div class="half" style="clip-path:${lower};background:linear-gradient(160deg,${HAYRO.dark},#1e1a0c)">${speed(W, H, 26, 11, rot, W / 2, dy(W / 2), 80)}</div>
    <div class="half" style="clip-path:${band};background:#f4f1e8"></div>
    <div class="half" style="clip-path:${upper}"><img class="bust" src="${img.pinar}" style="left:${px}px;top:${py}px;width:${bw}px;height:${bh}px"></div>
    <div class="half" style="clip-path:${lower}"><img class="bust" src="${img.hayro}" style="left:${hx}px;top:${hy}px;width:${bw}px;height:${bh}px"></div>
    <div class="tag" style="left:0;right:0;top:${top + 4}px;text-align:center;color:${HAYRO.col}">${HAYRO.tag}</div>
    <div class="name" style="right:12px;top:${dy(W) - 74}px;text-align:right;color:${PINAR.col};--fs:22px">ICE LATTE<br>PINAR</div>
    <div class="name" style="left:12px;top:${dy(0) + 22}px;color:#fff;--fs:30px">HAYRO<br>ŞEF</div>
    <div class="vs" style="left:${W / 2}px;top:${dy(W / 2)}px">VS</div>
    <div class="bub" style="left:16px;right:16px;top:${Math.min(bubTop + 16, H - bot - 70)}px;--bc:${HAYRO.col};--tx:${Math.round(hx + bw * 0.45 - 16)}px">${QUOTE}</div>
  </div>`;
  return { W, H, html, sc };
}

/** PC yatay 1920×1080: sol Pınar, sağ Hayro, dikeye yakın diyagonal. */
function pc() {
  const W = 1920,
    H = 1080;
  const sc = scalePC(W, H);
  const bw = BW * sc,
    bh = BH * sc;
  const xT = 1040,
    xB = 880; // diyagonal üst/alt uç
  const dx = (y) => xT + ((xB - xT) * y) / H;
  const rot = Math.atan2(xB - xT, H); // VS yazısı bant boyunca değil, hafif eğik
  const t = 12;
  const left = poly([
    [0, 0],
    [xT - t, 0],
    [xB - t, H],
    [0, H],
  ]);
  const right = poly([
    [xT + t, 0],
    [W, 0],
    [W, H],
    [xB + t, H],
  ]);
  const band = poly([
    [xT - t, 0],
    [xT + t, 0],
    [xB + t, H],
    [xB - t, H],
  ]);
  const by = 300;
  const px = 470 - bw / 2,
    hx = 1450 - bw / 2;
  const html = `<div class="st" style="width:${W}px;height:${H}px;--fs:48px;--ts:22px;--vs:128px;--bs:26px;--rot:${-rot}rad">
    <div class="half" style="clip-path:${left};background:linear-gradient(160deg,#2a1622,${PINAR.dark})">${speed(W, H, 40, 7, 0, 0, 0, 220)}</div>
    <div class="half" style="clip-path:${right};background:linear-gradient(160deg,${HAYRO.dark},#1e1a0c)">${speed(W, H, 40, 11, 0, 0, 0, 220)}</div>
    <div class="half" style="clip-path:${band};background:#f4f1e8"></div>
    <div class="half" style="clip-path:${left}"><img class="bust" src="${img.pinar}" style="left:${px}px;top:${by}px;width:${bw}px;height:${bh}px"></div>
    <div class="half" style="clip-path:${right}"><img class="bust" src="${img.hayro}" style="left:${hx}px;top:${by}px;width:${bw}px;height:${bh}px"></div>
    <div class="tag" style="left:${hx}px;width:${bw}px;top:96px;text-align:center;color:${HAYRO.col}">${HAYRO.tag}</div>
    <div class="name" style="left:${px - 100}px;width:${bw + 200}px;top:${by - 110}px;text-align:center;color:${PINAR.col};--fs:44px">ICE LATTE PINAR</div>
    <div class="name" style="left:${hx - 100}px;width:${bw + 200}px;top:${by - 140}px;text-align:center;--fs:72px">HAYRO ŞEF</div>
    <div class="vs" style="left:${dx(H / 2)}px;top:${H / 2}px">VS</div>
    <div class="bub" style="left:${hx - 40}px;width:${bw + 80}px;top:${by + bh + 28}px;--bc:${HAYRO.col};--tx:${Math.round(bw * 0.45 + 40 - 16)}px">${QUOTE}</div>
  </div>`;
  return { W, H, html, sc };
}

async function shot(name, { W, H, html }, dpr) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  await page.setContent(`<style>${CSS}</style>${html}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(OUT, name) });
  await ctx.close();
}

const A = phone('a'),
  B = phone('b'),
  P = pc();
await shot('vs-phone-a.png', A, 3);
await shot('vs-phone-b.png', B, 3);
await shot('vs-pc.png', P, 1);

// büst kâğıdı: ×1, telefon ölçeği, PC ölçeği; oyun zemini #29233a üzerinde
{
  const cell = (src, s, label) =>
    `<figure><div style="background:#29233a;padding:${Math.max(4, s * 2)}px"><img src="${src}" style="width:${BW * s}px;height:${BH * s}px;image-rendering:pixelated;display:block"></div><figcaption>${label}</figcaption></figure>`;
  const row = (src, who) =>
    `<div class="r">${cell(src, 1, `${who} 64×72 ×1`)}${cell(src, A.sc, `×${A.sc} telefon`)}${cell(src, B.sc, `×${B.sc} telefon B`)}${cell(src, P.sc, `×${P.sc} PC 1080p`)}</div>`;
  const html = `<style>${CSS} body{background:#1a1c24;color:#d5d7ea;font:800 16px Body;padding:24px}
    .r{display:flex;align-items:flex-end;gap:24px;margin-bottom:24px}figure{margin:0}figcaption{margin-top:8px}</style>
    ${row(img.pinar, 'Pınar')}${row(img.hayro, 'Hayro Şef')}`;
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const { w, h } = await page.evaluate(() => ({
    w: document.body.scrollWidth,
    h: document.body.scrollHeight,
  }));
  await page.setViewportSize({ width: w + 24, height: h });
  await page.screenshot({ path: join(OUT, 'busts.png') });
  await page.close();
}
await browser.close();

if (process.env.COPY_DIR) {
  mkdirSync(process.env.COPY_DIR, { recursive: true });
  for (const n of ['busts', 'vs-phone-a', 'vs-phone-b', 'vs-pc'])
    copyFileSync(join(OUT, `${n}.png`), join(process.env.COPY_DIR, `b1-${n}.png`));
}
console.log(`ölçek: telefon ×${A.sc} (B ×${B.sc}), PC ×${P.sc}; satır: ${QUOTE}`);
