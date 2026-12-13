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
import { decode, encode, hex, outline, recolor, set } from './png-rgba.mjs';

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
