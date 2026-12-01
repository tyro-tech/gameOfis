// Oyunun varlıklarını promo/public'e kopyalar (tek kaynak oyun: atlas, fontlar, ses). Kopyalar git'te değil.
// Atlas değişince (npm run game:export) yeniden çalıştır: `npm run sync` (promo/).
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)),
  root = join(here, '..', '..'),
  pub = join(here, '..', 'public');
const cp = (from, to) => {
  mkdirSync(dirname(join(pub, to)), { recursive: true });
  cpSync(join(root, from), join(pub, to));
};
cp('game/public/assets/sprites.png', 'assets/sprites.png');
cp('game/public/assets/sprites.json', 'assets/sprites.json');
const fs = 'node_modules/@fontsource';
for (const sub of ['latin', 'latin-ext']) {
  for (const w of [400, 700])
    cp(
      `${fs}/pixelify-sans/files/pixelify-sans-${sub}-${w}-normal.woff2`,
      `fonts/pixelify-${sub}-${w}.woff2`,
    );
  for (const w of [600, 800])
    cp(`${fs}/rubik/files/rubik-${sub}-${w}-normal.woff2`, `fonts/rubik-${sub}-${w}.woff2`);
}
cp(`${fs}/tiny5/files/tiny5-latin-400-normal.woff2`, 'fonts/tiny5.woff2');
for (const a of [
  'mus_title.mp3',
  'mus_boss.mp3',
  'boom.wav',
  'lvl.wav',
  'boss.wav',
  'swing.wav',
  'pick.wav',
  'win.wav',
  'evo.wav',
])
  cp(`game/src/assets/audio/${a}`, `audio/${a}`);
console.log('promo/public eşitlendi');
