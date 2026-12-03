#!/usr/bin/env node
// Açılış v3 (kart FO3 + FO5 rev 2 + FO6): güneşli broşür parkı (Pınar sakin, latte yudumu), bulutlar ve yağmur,
// fırtınada Pınar'ın oyunculuğu, ilk yıldırım makineye, gökte büyük 09:00 girip
// yerine çarpar (sarsıntı + flaş), kalkıp kameraya ara kareli koşu. Sahne saf veri (game/src/art/opening-v3.ts:
// openingTimeline + pinarAct + compose + v3Shake), burada PNG/GIF'e yazılır; tarayıcı ve ses yok. Çıktı:
// storm-react-strip.png (vuruşlar + yüz/el yakın plan + makine/saat/koşu kareleri, koşuda ×m = figür pikseli başına
// ekran pikseli), storm-react-phone.gif, storm-react-pc.gif (10 fps, repo için hafif; sağ altta "Geç ›" ipucu
// CoverScene'deki yerinde, yaklaşık). Kullanım (repo kökünden): node game/tools/opening-v3-storm-react.mjs [klasör]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OpeningV3, openingTimeline, v3Shake, V3_T } from '../src/art/opening-v3.ts';
import { crop, gif, png, scale } from './opening-v3-preview.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2] ?? path.join(here, '../../docs/art/2026-12-03-opening-v3'));
const PHONE = [201, 437],
  PC = [427, 267];
const T0 = 3000; // sahne saati kayması (bulut/rüzgâr)
const at = (ms) => ({ t: T0 + ms, ...openingTimeline(ms) });

// ---- 3×5 piksel yazı (yalnız önizleme etiketi)
const FONT = {
  A: '010101111101101',
  B: '110101110101110',
  C: '011100100100011',
  F: '111100110100100',
  M: '101111111101101',
  V: '101101101101010',
  Z: '111001010100111',
  D: '110101101101110',
  E: '111100110100111',
  G: '011100101101011',
  H: '101101111101101',
  I: '111010010010111',
  K: '101110100110101',
  L: '100100100100111',
  N: '110101101101101',
  O: '010101101101010',
  P: '110101110100100',
  R: '110101110110101',
  S: '011100010001110',
  T: '111010010010010',
  U: '101101101101111',
  Y: '101101010010010',
  X: '101101010101101',
  0: '111101101101111',
  1: '010110010010111',
  2: '110001010100111',
  3: '110001010001110',
  4: '101101111001001',
  5: '111100110001110',
  6: '011100111101111',
  7: '111001010010010',
  8: '111101111101111',
  9: '111101111001110',
  ' ': '000000000000000',
  '×': '000101010101000',
  '·': '000000010000000',
  Ç: '011100100100011',
  '›': '000100010100000',
};
function text(img, x, y, str, k = 3, c = [233, 228, 214]) {
  for (const ch of str.toUpperCase()) {
    const g = FONT[ch] ?? FONT[' '];
    for (let i = 0; i < 15; i++)
      if (g[i] === '1')
        for (let yy = 0; yy < k; yy++)
          for (let xx = 0; xx < k; xx++) {
            const X = x + ((i % 3) * k + xx),
              Y = y + (Math.floor(i / 3) * k + yy);
            if (X < 0 || Y < 0 || X >= img.w || Y >= img.h) continue;
            img.d.set([...c, 255], (Y * img.w + X) * 4);
          }
    if (ch === 'Ç')
      for (let yy = 0; yy < k; yy++)
        for (let xx = 0; xx < k; xx++) {
          const X = x + k + xx,
            Y = y + 5 * k + yy;
          if (X >= 0 && Y >= 0 && X < img.w && Y < img.h) img.d.set([...c, 255], (Y * img.w + X) * 4);
        }
    x += 4 * k;
  }
}
const canvas = (w, h) => {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) d.set([0x15, 0x17, 0x1c, 255], i * 4);
  return { d, w, h };
};
const paste = (img, src, x0, y0) => {
  for (let y = 0; y < src.h; y++)
    img.d.set(src.d.subarray(y * src.w * 4, (y + 1) * src.w * 4), ((y0 + y) * img.w + x0) * 4);
};
const shot = (sc, st, k, box) => {
  const L = sc.L,
    rgba = sc.render(st),
    [x, y, w, h] = box ? box(L) : [0, 0, L.W, L.H];
  return scale(crop(rgba, L.W, x, y, w, h), w, h, k);
};

// ---- vuruş şeridi (telefon dikey sahne): oturan oyunculuk yakın plan + makine/saat + koşu (ekrandaki gibi, ×2)
{
  const sc = new OpeningV3(...PHONE);
  const beats = [
    ['gunes', 100],
    ['yudum', 1400],
    ['gok', V3_T.cloud + 100],
    ['siper', V3_T.strike - 150],
    ['yildirim', V3_T.strike + 40],
    ['makineye', V3_T.strike + 200],
    ['kalkar', V3_T.power + 40],
    ['dogrulur', V3_T.power + 200],
  ];
  const fig = (L) => [L.cx - 50, L.feetY - 136, 100, 146], // oturan figür + bank ×3
    face = (L) => [L.cx - 25, L.feetY - 132, 50, 44], // yüz + siper eli ×6 (figürün ×2'si)
    hands = (L) => [L.cx - 25, L.feetY - 96, 50, 52]; // latte + serbest el ×6
  const cols = beats.map(([name, ms]) => {
    const st = at(ms);
    return { name, ms, a: shot(sc, st, 3, fig), b: shot(sc, st, 6, face), c: shot(sc, st, 6, hands) };
  });
  // yıldırım → makine + gökte saat → koşu: birleşik kare ×2 (D 2: figür pikseli 2..6 cihaz pikseli)
  const run = [
    ['gunes brosur', 1400],
    ['bulut', V3_T.cloud + 400],
    ['yildirim', V3_T.strike + 30],
    ['0900 buyuk', V3_T.power + 150],
    ['kuculur', V3_T.power + 330],
    ['carpar', V3_T.clock + 40],
    ['saat yanar', V3_T.clock + 500],
    ['kos', V3_T.run + 700],
    ['kos', V3_T.run + 1100],
    ['kos', V3_T.run + 1450],
    ['dolar', V3_T.end - 50],
  ].map(([name, ms]) => {
    const c = sc.compose(at(ms), 2);
    return { name: c.m ? `${name} ×${c.m}` : name, ms, a: c };
  });
  const gap = 12,
    lab = 24,
    colW = Math.max(cols[0].a.w, cols[0].b.w),
    row1 = lab + cols[0].a.h + gap + cols[0].b.h + gap + cols[0].c.h + gap,
    w1 = cols.length * (colW + gap) + gap,
    w2 = run.length * (run[0].a.w + gap) + gap,
    img = canvas(Math.max(w1, w2), row1 + lab + run[0].a.h + gap * 2);
  cols.forEach((c, i) => {
    const x = gap + i * (colW + gap);
    text(img, x, 6, `${c.name} ${c.ms}`);
    paste(img, c.a, x, lab);
    paste(img, c.b, x, lab + c.a.h + gap);
    paste(img, c.c, x, lab + c.a.h + gap + c.b.h + gap);
  });
  run.forEach((c, i) => {
    const x = gap + i * (c.a.w + gap);
    text(img, x, row1 + 6, `${c.name} ${c.ms}`);
    paste(img, c.a, x, row1 + lab);
  });
  png(path.join(out, 'storm-react-strip.png'), img.d, img.w, img.h);
}

// ---- tüm sekans: güneşli park → bulutlar → yıldırım makineye → büyük 09:00 + kalkış → saat çarpar (sarsıntı) → koşu → karartma
// (Personel Dosyası). Kareler ekrandaki gibi birleşik (`compose`, D = 2): koşan Pınar cihaz pikseli adımlı ara ölçekle.
// Sarsıntı: CoverScene'in kamera kayması (v3Shake × D), açılan kenar koyu. "Geç ›": atlama açılınca (0,5 sn) sağ altta.
function shake(big, ms, D) {
  const [dx, dy] = v3Shake(ms - V3_T.clock);
  if (!dx && !dy) return big;
  const o = canvas(big.w, big.h),
    ox = dx * D,
    oy = dy * D;
  for (let y = 0; y < big.h; y++) {
    const sy = y - oy;
    if (sy < 0 || sy >= big.h) continue;
    for (let x = 0; x < big.w; x++) {
      const sx = x - ox;
      if (sx < 0 || sx >= big.w) continue;
      o.d.set(big.d.subarray((sy * big.w + sx) * 4, (sy * big.w + sx) * 4 + 4), (y * big.w + x) * 4);
    }
  }
  return o;
}
function hint(img, tall) {
  // CSS px ≈ gif pikseli (D = 2 ≈ telefon 402 pt genişlik); safe-area: telefonda alt 34, PC'de 0
  const k = 3,
    w = 4 * k * 5 - k,
    x = img.w - 16 - w,
    y = img.h - (tall ? 34 : 0) - 14 - 6 * k;
  for (const [ox, oy] of [
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
    [-2, -2],
    [2, 2],
    [-2, 2],
    [2, -2],
  ])
    text(img, x + ox, y + oy, 'Geç ›', k, [0x15, 0x17, 0x1c]);
  text(img, x, y, 'Geç ›', k, [0xe8, 0xed, 0xf3]);
}
function sequence(file, size, D) {
  const sc = new OpeningV3(...size),
    dt = 100, // 10 fps: repo için hafif (oyun ~20 fps çizer, PARK.frameMs)
    frames = [];
  let w = 0,
    h = 0;
  for (let ms = 0; ms <= V3_T.end + 400; ms += dt) {
    const m = Math.min(ms, V3_T.end),
      big = shake(sc.compose(at(m), D), m, D);
    if (ms >= 500 && ms <= V3_T.end) hint(big, size[1] > size[0]);
    w = big.w;
    h = big.h;
    if (ms > V3_T.end) {
      // CoverScene'in karartma perdesi (420 ms) taklidi
      const a = Math.min(1, (ms - V3_T.end) / 420);
      for (let i = 0; i < big.d.length; i += 4) for (let j = 0; j < 3; j++) big.d[i + j] *= 1 - a;
    }
    frames.push(big.d);
  }
  gif(path.join(out, file), frames, w, h, dt / 10);
}
if (!process.env.NOGIF) sequence('storm-react-phone.gif', PHONE, 2);
if (!process.env.NOGIF) sequence('storm-react-pc.gif', PC, 2);
console.log('storm-react: yazıldı →', out);
