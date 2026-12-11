/**
 * F6W gram altın görselleri (kodla çizilir, elle PNG yok; desen `vfx-art.ts` ile aynı): tek doku `gold`.
 * Kareler: `gold_<çeşit>_0` (durgun), `gold_<çeşit>_1` (parıltı pikselli), toplama parıltısı `gold_glint_0..2`.
 * - gram: 8×6 külçe (üst yüz açık, yan yüz koyu).
 * - çeyrek: 7×7 yuvarlak sikke, düz kabartma (yazı, damga, darphane işareti yok).
 * - tam: 9×9 büyük sikke, kabartma halka.
 * Kurallar (docs/art/pixel-artist-brief.md): ışık sol üst, 1 px `#15171c` dış çizgi; parıltı çizgisiz.
 * Harita harfleri: `.` boş, `o` dış çizgi, diğerleri PAL.
 */
const PAL: Record<string, string> = {
  o: '#15171c',
  S: '#ffffff',
  W: '#fff3b0',
  A: '#ffd84d',
  a: '#e3bf55',
  m: '#a07c1c',
  M: '#8a6d00',
};

export const GOLD_ART: Record<string, string[]> = {
  gold_gram_0: [
    '.oooooo.', //
    'oWWWWAAo',
    'oWAAAAao',
    'oAAAAaao',
    'oaammmMo',
    '.oooooo.',
  ],
  gold_gram_1: [
    '.oooooo.', //
    'oSWWWAAo',
    'oWSAAAao',
    'oAAAAaao',
    'oaammmMo',
    '.oooooo.',
  ],
  gold_ceyrek_0: [
    '..ooo..', //
    '.oWWAo.',
    'oWAaAao',
    'oAaAaao',
    'oAAamao',
    '.oammo.',
    '..ooo..',
  ],
  gold_ceyrek_1: [
    '..ooo..', //
    '.oSWAo.',
    'oSAaAao',
    'oAaAaao',
    'oAAamao',
    '.oammo.',
    '..ooo..',
  ],
  gold_tam_0: [
    '...ooo...', //
    '.ooWWAoo.',
    'oWWaaaAao',
    'oWaAAAaao',
    'oAaAWAamo',
    'oAaAAAamo',
    'oaAaaamMo',
    '.oommMoo.',
    '...ooo...',
  ],
  gold_tam_1: [
    '...ooo...', //
    '.ooSWAoo.',
    'oSWaaaAao',
    'oWaAAAaao',
    'oAaAWAamo',
    'oAaAAAamo',
    'oaAaaamMo',
    '.oommMoo.',
    '...ooo...',
  ],
  gold_glint_0: [
    '.....', //
    '.....',
    '..S..',
    '.....',
    '.....',
  ],
  gold_glint_1: [
    '.....', //
    '..W..',
    '.WSW.',
    '..W..',
    '.....',
  ],
  gold_glint_2: [
    '..A..', //
    '.....',
    'A.W.A',
    '.....',
    '..A..',
  ],
};
export const GOLD_FRAMES = Object.keys(GOLD_ART);

/** Bir karenin pikselleri (renk ya da null); DOM gerektirmez (testler). */
export function goldPixels(name: string): { w: number; h: number; px: (string | null)[] } | null {
  const rows = GOLD_ART[name];
  if (!rows) return null;
  const w = rows[0].length,
    px: (string | null)[] = [];
  for (const r of rows) for (let i = 0; i < w; i++) px.push(r[i] === '.' ? null : (PAL[r[i]] ?? null));
  return { w, h: rows.length, px };
}

/** Phaser'a `gold` dokusunu kurar (kareler yan yana, 1 px aralık). Zaten varsa dokunmaz. */
export function addGoldTexture(scene: {
  textures: {
    exists(k: string): boolean;
    addCanvas(
      k: string,
      c: HTMLCanvasElement,
    ): { add(n: string, s: number, x: number, y: number, w: number, h: number): unknown } | null;
  };
}) {
  if (scene.textures.exists('gold')) return;
  const fr = GOLD_FRAMES.map((n) => ({ n, f: goldPixels(n)! }));
  const W = fr.reduce((a, { f }) => a + f.w + 1, 0),
    H = Math.max(...fr.map(({ f }) => f.h));
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  let x = 0;
  const at: { n: string; x: number; w: number; h: number }[] = [];
  for (const { n, f } of fr) {
    for (let j = 0; j < f.h; j++)
      for (let i = 0; i < f.w; i++) {
        const col = f.px[j * f.w + i];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x + i, j, 1, 1);
      }
    at.push({ n, x, w: f.w, h: f.h });
    x += f.w + 1;
  }
  const t = scene.textures.addCanvas('gold', c);
  if (t) for (const f of at) t.add(f.n, 0, f.x, 0, f.w, f.h);
}
