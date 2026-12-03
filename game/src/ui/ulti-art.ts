import type Phaser from 'phaser';
import { quantize } from '../art/palette';
import { ICON_PX } from './icons';

/**
 * Ulti ikonları (Kart T5): Artist'in 24×24 ikonları gelene kadar `ui/icons.ts` diliyle kodla çizilmiş 18×18 doku
 * (ASCII harita, 1 px `#15171c` dış çizgi, OF!İŞ paletine indirgeme). Doku `ic_ulti_<persona>`; ikonu olmayan
 * persona `ic_ulti` (şimşek). Artist atlası aynı adla doku kurarsa o kullanılır (ilk kuran kazanır).
 */
const PAL: Record<string, string> = {
  w: '#ffffff',
  l: '#eceef2',
  g: '#b4c0ce',
  d: '#5c6270',
  y: '#ffd84d',
  Y: '#e3bf55',
  r: '#ff5d73',
  t: '#4fd3ff',
  b: '#8fb8ff',
  N: '#6a4a32',
};
const ROWS: Record<string, string[]> = {
  // şimşek: genel ulti
  ulti: [
    '.......yyy..',
    '......yyy...',
    '.....yyy....',
    '....yyy.....',
    '...yyyyyyy..',
    '.....yyy....',
    '....yyy.....',
    '...yyy......',
    '..yyy.......',
    '..yy........',
  ],
  // Pınar: kum saati (zaman yavaşlar)
  pinar: [
    'NNNNNNNNNNNN',
    '.NyyyyyyyyN.',
    '.NlyyyyyylN.',
    '..NlyyyylN..',
    '...NlyylN...',
    '....NyyN....',
    '....NlyN....',
    '...NllylN...',
    '..NlllyllN..',
    '.NllyyyyllN.',
    '.NyyyyyyyyN.',
    'NNNNNNNNNNNN',
  ],
  // Mahmut · dilekçe: kâğıt + kırmızı ıslak imza damgası
  mahmut: [
    'wwwwwwwww...',
    'wgggggggww..',
    'wwwwwwwwwww.',
    'wgggggwwwww.',
    'wwwwwwwwwww.',
    'wggggggggww.',
    'wwwwwwwwwww.',
    'wwwwwrrrrww.',
    'wwwwrwwwwrw.',
    'wwwwrwrrwrw.',
    'wwwwrwwwwrw.',
    'wwwwwrrrrww.',
  ],
  // İbrahim · Rollback: geri al oku
  ibo: [
    '...t........',
    '..tt........',
    '.tttttttt...',
    'tttttttttt..',
    '.tttttttttt.',
    '..tt.....ttt',
    '...t......tt',
    '..........tt',
    '.........ttt',
    '....ttttttt.',
    '....tttttt..',
  ],
  // Serkan · toplantı: takvim daveti, ortada sarı nokta (herkes oraya)
  serkan: [
    '..d.....d...',
    'rrdrrrrrdrrr',
    'rrrrrrrrrrrr',
    'wwwwwwwwwwww',
    'wgwgwgwgwgww',
    'wwwwwyywwwww',
    'wgwgyyyywgww',
    'wwwwyyyywwww',
    'wgwgwyywwgww',
    'wwwwwwwwwwww',
  ],
  // Hale · uçak modu: uçak silueti
  hale: [
    '.....bb.....',
    '.....bb.....',
    '.....bb.....',
    '....bbbb....',
    '..bbbbbbbb..',
    'bbbbbbbbbbbb',
    '.....bb.....',
    '.....bb.....',
    '....bbbb....',
    '...bbbbbb...',
  ],
  // Hüseyin · toplu duyuru: üç zarf zincirle bağlı
  huseyin: [
    'wwww........',
    'wyyw........',
    'wwwwy.......',
    '.....y......',
    '....wwww....',
    '....wyyw....',
    '....wwwwy...',
    '.........y..',
    '........wwww',
    '........wyyw',
    '........wwww',
  ],
  // Erhan · fırtına: rüzgâr çizgileri
  erhan: [
    'tttttttt....',
    '........t...',
    '.tttttttt...',
    '............',
    'tttttttttt..',
    '..........t.',
    '...ttttttt..',
    '............',
    '.ttttttt....',
    '........t...',
    '..ttttt.....',
  ],
  // Mehmet · gizli görev: üç silüet (ortadaki soluk)
  mehmet: [
    '.dd..gg..dd.',
    'dddd.gg.dddd',
    '.dd.gggg.dd.',
    'dddd.gg.dddd',
    'dddd.gg.dddd',
    'dddd.gg.dddd',
    '.d.d.g.g.d.d',
    '.d.d.g.g.d.d',
  ],
  // Timur · sükûnet: kum saati yerine durgun su halkası
  timur: [
    '....YYYY....',
    '..YY....YY..',
    '.Y..llll..Y.',
    'Y..l....l..Y',
    'Y.l..yy..l.Y',
    'Y.l..yy..l.Y',
    'Y..l....l..Y',
    '.Y..llll..Y.',
    '..YY....YY..',
    '....YYYY....',
  ],
  // Nuri · kahve: fincan + buhar
  nuri: [
    '...r..r.....',
    '..r..r......',
    '...r..r.....',
    '............',
    'wwwwwwwww...',
    'wNNNNNNNwww.',
    'wNNNNNNNw.w.',
    'wwwwwwwwwww.',
    '.wwwwwwww...',
    '..wwwwww....',
  ],
  // Murat Bey · Çay Molası: iki katlı çaydanlık, demlik buharlı (herkes durur)
  murat: [
    '...l..l.....',
    '....l..l....',
    '...l..l.....',
    '.....dd.....',
    '...gggggg...',
    '..gwllllgg.d',
    '..glllllggd.',
    '...gggggggd.',
    '.dddddddddd.',
    'gwllllllllgg',
    'gwlllllllllg',
    'glllllllllgg',
    '.gllllllllg.',
    '..gggggggg..',
  ],
};

function draw(rows: string[]) {
  const W = ICON_PX,
    cv = document.createElement('canvas');
  cv.width = cv.height = W;
  const g = cv.getContext('2d')!,
    w = Math.max(...rows.map((r) => r.length)),
    ox = Math.floor((W - w) / 2),
    oy = Math.floor((W - rows.length) / 2);
  const solid = (x: number, y: number) => {
    const r = rows[y - oy];
    return !!r && x - ox >= 0 && x - ox < r.length && r[x - ox] !== '.';
  };
  g.fillStyle = '#15171c';
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)))
        g.fillRect(x, y, 1, 1);
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (ch === '.') return;
      g.fillStyle = PAL[ch] ?? '#ff00ff';
      g.fillRect(ox + x, oy + y, 1, 1);
    }),
  );
  const im = g.getImageData(0, 0, W, W);
  quantize(im.data);
  g.putImageData(im, 0, 0);
  return cv;
}

/** Personanın ulti ikonunun doku adı (gerekirse bir kez üretir). */
export function ultiIcon(scene: Phaser.Scene, persona: string) {
  const id = ROWS[persona] ? persona : 'ulti',
    key = id === 'ulti' ? 'ic_ulti' : `ic_ulti_${id}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, draw(ROWS[id]));
  return key;
}
