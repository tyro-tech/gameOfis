// T9 kahraman silah şeritleri: PixelLab dalga 2 (`docs/generated/pixellab-wave2/heroes/final`, gitignore) →
// `game/src/assets/vfx/*.png` (kebab-case ad). Tekrar üretilebilir; elle PNG rötuşu yok, hepsi burada.
//   node game/tools/pxfx-hero-prep.mjs [--src <final klasörü>]
// Rötuş (koordinatör şartı, T9): PixelLab kaynaklı şeritler (manifest `source: "PixelLab"`: Lodos/Poyraz rüzgârı,
// iki isabet, çay sıçraması) 1 px #15171c dış çizgi (4 komşu, kare içinde; çizgili kenara ikinci kat yok). Elle
// çizilenler zaten çizgili, olduğu gibi kopyalanır.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, encode, outline } from './png-rgba.mjs';

const GAME = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(GAME, '..');
const arg = process.argv.indexOf('--src');
const SRC =
  arg > 0 ? resolve(process.argv[arg + 1]) : resolve(ROOT, 'docs/generated/pixellab-wave2/heroes/final');
const OUT = resolve(GAME, 'src/assets/vfx');
if (!existsSync(resolve(SRC, 'manifest.json'))) {
  console.error(`kaynak yok: ${SRC} (--src ile ana checkout'taki final klasörünü ver)`);
  process.exit(1);
}
const M = JSON.parse(readFileSync(resolve(SRC, 'manifest.json'), 'utf8'));
const kebab = (k) => k.replace(/_/g, '-') + '.png';
const log = [];
for (const [k, d] of Object.entries(M)) {
  const im = decode(resolve(SRC, d.file));
  if (im.w !== d.frameW * d.frames || im.h !== d.frameH) throw new Error(`${k}: boyut manifestle uyuşmuyor`);
  const notes = [];
  if (d.source === 'PixelLab') notes.push(`çizgi +${outline(im, d.frameW)}`);
  writeFileSync(resolve(OUT, kebab(k)), encode(im));
  log.push(`${kebab(k)} ${notes.join(', ')}`);
}
console.log(log.join('\n'));
