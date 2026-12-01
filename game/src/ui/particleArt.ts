/**
 * Partikül dokuları (R15): kâğıt, kıvılcım, kahve damlası. Kodla çizilir, tek kaynak burası; PNG atlas
 * (`public/assets/fx.png` + `fx.json`) `tools/make-hud-assets.mjs` ile bundan pişirilir. Renkler
 * `art/palette.json`'dan, ışık sol üst, dış çizgi `#15171c` (kıvılcımda yok: parlak, ADD karışımına uygun).
 * Yerde kalan leke ayrı iş: `systems/debris.ts`.
 *
 * Harita harfleri: `.` boş, `o` dış çizgi, diğerleri PAL'daki renkler.
 */
const PAL: Record<string, string> = {
  o: '#15171c',
  // kâğıt: açık → gölge
  W: '#ffffff',
  w: '#eceef2',
  p: '#c9d1de',
  q: '#b4c0ce',
  // kıvılcım: beyaz çekirdek → sarı → turuncu
  S: '#ffffff',
  y: '#ffd84d',
  r: '#ff9a3c',
  // kahve: parlama → ana → koyu
  h: '#b08a62',
  c: '#6a4a32',
  k: '#2a241f',
};

/** Kare adı → satırlar (hepsi aynı genişlikte). Ad kuralı `fx_<tür>_<i>`. */
export const PARTICLES: Record<string, string[]> = {
  // A4 kâğıt parçası, üç dönüş karesi (düz, eğik, kıvrık): rastgele kare + dönme = savrulma
  fx_paper_0: [
    '........', //
    '.oooooo.',
    '.oWwwwo.',
    '.owqqwo.',
    '.owwwwo.',
    '.owqqpo.',
    '.oooooo.',
    '........',
  ],
  fx_paper_1: [
    '..oo....', //
    '.oWwo...',
    '.owwwoo.',
    'owqqwwo.',
    '.owwqpo.',
    '..owwo..',
    '...oo...',
    '........',
  ],
  fx_paper_2: [
    '........', //
    '..ooooo.',
    '.oWwwpo.',
    '.owqpo..',
    '.owwwo..',
    '..opppo.',
    '...oooo.',
    '........',
  ],
  // kıvılcım: küçük artı (vuruş) ve büyük yıldız (kritik / boss), 12×12
  fx_spark_0: [
    '........', //
    '...y....',
    '...y....',
    '.yySyy..',
    '...y....',
    '...r....',
    '........',
    '........',
  ],
  fx_spark_1: [
    '............', //
    '.....r......',
    '.....y......',
    '..r..y..r...',
    '...yySyy....',
    '.ryySSSyyr..',
    '...yySyy....',
    '..r..y..r...',
    '.....y......',
    '.....r......',
    '............',
    '............',
  ],
  // kahve: düşen damla ve küçük sıçrama
  fx_coffee_0: [
    '...o....', //
    '..oho...',
    '..oco...',
    '.ohcco..',
    '.occco..',
    '.okcko..',
    '..ooo...',
    '........',
  ],
  fx_coffee_1: [
    '........', //
    '.o....o.',
    'oho..oco',
    '.o.oo.o.',
    '..ohco..',
    '.ohccko.',
    '..oooo..',
    '........',
  ],
};

export interface FxFrame {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Tek kareyi (x, y)'ye `scale` tam sayı ölçekle çizer. */
export function drawParticle(g: CanvasRenderingContext2D, name: string, x: number, y: number, scale = 1) {
  const rows = PARTICLES[name];
  if (!rows) return;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const col = PAL[row[i]];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x + i * scale, y + j * scale, scale, scale);
    }
  });
}

/**
 * Bütün kareler tek tuvalde (yan yana, 1 px aralık). Phaser'da:
 * `const s = particleSheet(); const t = scene.textures.addCanvas('fx', s.canvas)!;
 *  s.frames.forEach((f) => t.add(f.name, 0, f.x, f.y, f.w, f.h));`
 */
export function particleSheet(doc: Document = document): { canvas: HTMLCanvasElement; frames: FxFrame[] } {
  const names = Object.keys(PARTICLES);
  const frames: FxFrame[] = [];
  let x = 0,
    h = 0;
  for (const name of names) {
    const rows = PARTICLES[name];
    frames.push({ name, x, y: 0, w: rows[0].length, h: rows.length });
    x += rows[0].length + 1;
    h = Math.max(h, rows.length);
  }
  const canvas = doc.createElement('canvas');
  canvas.width = x - 1;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  for (const f of frames) drawParticle(g, f.name, f.x, f.y);
  return { canvas, frames };
}
