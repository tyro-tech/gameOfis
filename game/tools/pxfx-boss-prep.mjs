// T8b boss saldırı şeritleri: PixelLab dalga 2 (`docs/generated/pixellab-wave2/bosses/final`, gitignore) →
// `game/src/assets/vfx/*.png`. Tekrar üretilebilir; elle PNG rötuşu yok, hepsi burada.
//   node game/tools/pxfx-boss-prep.mjs [--src <final klasörü>]
// Rötuşlar (koordinatör şartları, T8b):
//  - PixelLab parçacıkları (isabetler, sütun, yarık, kepçe yayı): 1 px #15171c dış çizgi (4 komşu, kare içinde;
//    zaten çizgi olan kenara ikinci kat eklenmez).
//  - can_band_hit: beyaz çekirdek #f2a7ff'ye (tam ekran flaş gibi okunmasın; WCAG 2.3.1 ruhu).
//  - lead_tell_kuyruk: Hayro'nun zemin halkası da altın; öncü uyarısının koyu altın kesikleri beyaza (kesikli
//    beyaz halka + altın oklar, düz altın halkadan ayrılır).
//  - kuyruk_tray_proj: oval + tek kırmızı nokta "göz" gibi okunuyordu → yandan görülen çelik tepsi + iki ince belli
//    çay bardağı (yeniden çizim, 16×10, 4 kare dönme).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync, deflateSync, crc32 } from 'node:zlib';

const GAME = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(GAME, '..');
const arg = process.argv.indexOf('--src');
const SRC =
  arg > 0 ? resolve(process.argv[arg + 1]) : resolve(ROOT, 'docs/generated/pixellab-wave2/bosses/final');
const OUT = resolve(GAME, 'src/assets/vfx');
if (!existsSync(resolve(SRC, 'manifest.json'))) {
  console.error(`kaynak yok: ${SRC} (--src ile ana checkout'taki final klasörünü ver)`);
  process.exit(1);
}
const M = JSON.parse(readFileSync(resolve(SRC, 'manifest.json'), 'utf8'));

/** RGBA 8 bit, taramasız PNG çöz. */
function decode(file) {
  const b = readFileSync(file);
  const w = b.readUInt32BE(16),
    h = b.readUInt32BE(20);
  if (b[24] !== 8 || b[25] !== 6 || b[28] !== 0) throw new Error(`${file}: RGBA8 taramasız değil`);
  const idat = [];
  for (let i = 8; i < b.length;) {
    const len = b.readUInt32BE(i),
      tag = b.subarray(i + 4, i + 8).toString('latin1');
    if (tag === 'IDAT') idat.push(b.subarray(i + 8, i + 8 + len));
    i += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)),
    st = w * 4,
    px = Buffer.alloc(st * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)];
    for (let x = 0; x < st; x++) {
      const v = raw[y * (st + 1) + 1 + x],
        a = x >= 4 ? px[y * st + x - 4] : 0,
        u = y > 0 ? px[(y - 1) * st + x] : 0,
        c = x >= 4 && y > 0 ? px[(y - 1) * st + x - 4] : 0,
        pa = Math.abs(u - c),
        pb = Math.abs(a - c),
        pc = Math.abs(a + u - 2 * c),
        pr = pa <= pb && pa <= pc ? a : pb <= pc ? u : c;
      px[y * st + x] = (v + [0, a, u, (a + u) >> 1, pr][f]) & 255;
    }
  }
  return { w, h, px };
}
function encode({ w, h, px }) {
  const chunk = (t, d) => {
    const l = Buffer.alloc(4),
      c = Buffer.alloc(4),
      td = Buffer.concat([Buffer.from(t, 'latin1'), d]);
    l.writeUInt32BE(d.length);
    c.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([l, td, c]);
  };
  const hd = Buffer.alloc(13);
  hd.writeUInt32BE(w, 0);
  hd.writeUInt32BE(h, 4);
  hd[8] = 8;
  hd[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', hd),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
const hex = (s) => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
const OL = hex('15171c');
const get = (im, x, y) => im.px.readUInt32BE((y * im.w + x) * 4);
const set = (im, x, y, rgb, a = 255) => {
  const i = (y * im.w + x) * 4;
  im.px[i] = rgb[0];
  im.px[i + 1] = rgb[1];
  im.px[i + 2] = rgb[2];
  im.px[i + 3] = a;
};
const isOl = (v) => (v & 255) === 255 && v >>> 8 === 0x15171c;

/** Kare içinde 1 px dış çizgi: saydam piksel, çizgi olmayan opak 4-komşuya değiyorsa #15171c. */
function outline(im, fw) {
  const add = [];
  for (let y = 0; y < im.h; y++)
    for (let x = 0; x < im.w; x++) {
      if ((get(im, x, y) & 255) !== 0) continue;
      const f0 = Math.floor(x / fw) * fw;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const X = x + dx,
          Y = y + dy;
        if (X < f0 || X >= f0 + fw || Y < 0 || Y >= im.h) continue;
        const v = get(im, X, Y);
        if ((v & 255) !== 0 && !isOl(v)) {
          add.push([x, y]);
          break;
        }
      }
    }
  for (const [x, y] of add) set(im, x, y, OL);
  return add.length;
}
function recolor(im, from, to) {
  const f = parseInt(from, 16),
    t = hex(to);
  let n = 0;
  for (let y = 0; y < im.h; y++)
    for (let x = 0; x < im.w; x++) {
      const v = get(im, x, y);
      if ((v & 255) !== 0 && v >>> 8 === f) {
        set(im, x, y, t);
        n++;
      }
    }
  return n;
}

/**
 * Çay tepsisi (16×10, 4 kare): 3/4 açıdan çelik tepsi (arka kenar, yüzey, ön kenar) + üstünde iki ince belli çay
 * bardağı (ağız, çay, bel, çay, dip). Dönme: kare 0/2 geniş, 1/3 dar (yandan); parlama kenarda kayar. Dış çizgi
 * `outline` ile.
 */
function drawTray() {
  const W = 16,
    H = 10,
    im = { w: W * 4, h: H, px: Buffer.alloc(W * 4 * H * 4) };
  const C = {
    g: hex('5c6270'),
    o: hex('c9d1de'),
    b: hex('b4c0ce'),
    W: hex('ffffff'),
    R: hex('ff5d73'),
    r: hex('94405c'),
    d: hex('5a1622'),
  };
  const glass = ['oWo', 'RRr', '.d.', 'RRr', 'ggg']; // satır 2..6
  const frames = [
    // [tepsi sol, sağ (yüzey), bardak x'leri, parlama x]
    [1, 14, [3, 10], 2],
    [3, 12, [4, 9], 11],
    [1, 14, [3, 10], 13],
    [3, 12, [4, 9], 4],
  ];
  frames.forEach(([l, r, gx, sx], f) => {
    const X0 = f * W,
      put = (x, y, c) => set(im, X0 + x, y, C[c]);
    for (let x = l + 1; x <= r - 1; x++) put(x, 5, 'g');
    for (let x = l; x <= r; x++) {
      put(x, 6, 'o');
      put(x, 7, 'b');
    }
    for (let x = l + 1; x <= r - 1; x++) put(x, 8, 'g');
    put(sx, 6, 'W');
    for (const g0 of gx)
      glass.forEach((row, yy) =>
        [...row].forEach((ch, xx) => {
          if (ch !== '.') put(g0 + xx, 2 + yy, ch);
        }),
      );
  });
  outline(im, W);
  return im;
}

// PixelLab parçacıkları (README "PixelLab" işaretli) + ortak kıvılcım: dış çizgi
const OUTLINE = new Set([
  'boss_hit',
  'can_grade_hit',
  'can_band_hit',
  'summon_mark_gold',
  'summon_mark_orange',
  'summon_mark_cyan',
  'm55_rush_hit',
  'kuyruk_portion_hit',
  'kuyruk_ladle_swing',
  'kuyruk_tray_hit',
  'bedo_prompt_hit',
  'gm_dash_hit',
]);
const kebab = (k) => k.replace(/_/g, '-') + '.png';
const log = [];
for (const [k, d] of Object.entries(M)) {
  let im = k === 'kuyruk_tray_proj' ? drawTray() : decode(resolve(SRC, d.file));
  const notes = [];
  if (k === 'can_band_hit') notes.push(`beyaz→f2a7ff ${recolor(im, 'ffffff', 'f2a7ff')}`);
  if (OUTLINE.has(k)) notes.push(`çizgi +${outline(im, d.frameW)}`);
  if (k === 'kuyruk_tray_proj') notes.push('yeniden çizim');
  writeFileSync(resolve(OUT, kebab(k)), encode(im));
  log.push(`${kebab(k)} ${notes.join(', ')}`);
  if (k === 'lead_tell') {
    // Hayro varyantı: koyu altın kesikler (8a6d00) beyaz; oklar altın kalır
    im = decode(resolve(SRC, d.file));
    const n = recolor(im, '8a6d00', 'ffffff');
    writeFileSync(resolve(OUT, kebab('lead_tell_kuyruk')), encode(im));
    log.push(`${kebab('lead_tell_kuyruk')} kesik→beyaz ${n}`);
  }
}
console.log(log.join('\n'));
