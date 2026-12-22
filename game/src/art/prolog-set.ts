/**
 * Prolog ikinci tur sahnelerinin ortak parçaları: boss'un büyük figürü, tuval yazısı, buhar, zarf, monitör, sıra insanlar.
 * Boss'lar giriş sahnesindeki figürün kendisidir (`<boss>-entrance.ts`), burada iki kat ayrıntı ve sahnenin ışığını alır.
 */
import { BEDO_ENTRANCE } from './bedo-entrance';
import { tones, type Cel, type Pt } from './cel';
import { fine } from './cel-fine';
import { CEO_ENTRANCE } from './ceo-entrance';
import { ptext } from './cutscenes.js';
import type { EntranceArt } from './entrance-art';
import { HAYRO_ENTRANCE } from './hayro-entrance';
import { IK_ENTRANCE } from './ik-entrance';
import { commuter, type Commuter } from './prolog-crowd';
import { INK, celInk, hx, inked, mix, relight, type Bitmap, type Light, type Stage } from './prolog-kit';

const BOSS: Record<'bedo' | 'gm' | 'can' | 'kuyruk', EntranceArt> = {
  bedo: BEDO_ENTRANCE,
  gm: CEO_ENTRANCE,
  can: IK_ENTRANCE,
  kuyruk: HAYRO_ENTRANCE,
};
/** Boss figürü (iki kat ayrıntı), sahne ışığında */
export const bossFig = (k: keyof typeof BOSS, f: string, l: Light): Bitmap =>
  inked(relight(fine(BOSS[k].frames[f], { k: 2, ink: 2 }), l));

/** Tuvaldeki eski piksel yazı (yalnız bugünkü tabelalar; yeni metin yok) */
export const sign = (s: Stage, w: string, x: number, y: number, c: string, k = 1) => {
  const g = {
    fillStyle: '',
    fillRect: (a: number, b: number, d: number, e: number) => void s.rect(hx(c), a, b, d, e),
  } as unknown as CanvasRenderingContext2D;
  ptext(g, w, x, y, c, k);
};
/** Kıvrılan buhar: tabandan yukarı incelip söner */
export const wisp = (s: Stage, x: number, y: number, h: number, t: number, c = 0xffffff, k = 0.5, w = 3) => {
  for (let i = 0; i < h; i++) {
    const q = i / h,
      a = k * (q < 0.15 ? q / 0.15 : Math.ceil((1 - q) * 4) / 4),
      W = Math.max(1, Math.round(w * (0.6 + q)));
    s.rect(c, x + Math.sin(i * 0.16 - t * 2.6) * (1.5 + q * 5) - W / 2, y - i, W, 1, a);
  }
};
/** Kapalı zarf (mail): `n` 1 = kırmızı ünlemli, 2 = açık mavi */
const PAPER = tones('#6a7088', '#b4bace', '#d4d9e6', '#eef1f7', '#ffffff', '#ffffff');
export const envelope = (n: 0 | 1 | 2) =>
  celInk(44, 32, (c) => {
    c.poly(
      n === 2 ? tones('#2a5a7a', '#5aa8cc', '#88cde8', '#b4e4f6', '#dcf6ff', '#ffffff') : PAPER,
      [
        [3, 4],
        [40, 4],
        [40, 27],
        [3, 27],
      ],
      (x, y) => (y > 24 ? 2 : x > 37 ? 2 : 3),
    );
    c.line('#8a92aa', [
      [4, 26],
      [16, 15],
    ]).line('#8a92aa', [
      [39, 26],
      [27, 15],
    ]);
    c.line(n === 1 ? '#c02a42' : '#5b6579', [
      [4, 5],
      [21, 18],
      [39, 5],
    ]);
    if (n === 1)
      c.ball(tones('#4c0a1a', '#a01f36', '#d43a50', '#ea4257', '#ff7b81', '#ffd0c8'), 21, 17, 4.4, 4.4);
  });
/** Monitör arkası (bize sırtı dönük): ayak, gövde, yapışkan notlar */
export const monitorBack = (w: number, h: number, notes = true) =>
  celInk(w + 8, h + 26, (c) => {
    const D = tones('#0b0d16', '#1a1e2e', '#262c40', '#343c55', '#4c5674', '#7a86a8');
    c.poly(
      D,
      [
        [w / 2 - 5, h],
        [w / 2 + 13, h],
        [w / 2 + 13, h + 16],
        [w / 2 - 5, h + 16],
      ],
      () => 2,
    );
    c.poly(
      D,
      [
        [w / 2 - 20, h + 15],
        [w / 2 + 28, h + 15],
        [w / 2 + 34, h + 22],
        [w / 2 - 26, h + 22],
      ],
      (_, y) => (y < h + 18 ? 4 : 2),
    );
    const b = c.poly(
      D,
      [
        [4, 3],
        [w + 3, 3],
        [w + 3, h + 2],
        [4, h + 2],
      ],
      (x, y) => (y < 6 ? 5 : x < 7 ? 4 : x > w - 2 ? 1 : y > h - 5 ? 2 : 3),
    );
    c.crease(b, -1, [
      [w * 0.24, h * 0.3],
      [w * 0.8, h * 0.3],
      [w * 0.8, h * 0.78],
      [w * 0.24, h * 0.78],
      [w * 0.24, h * 0.3],
    ]);
    if (notes)
      for (const [x, y, q] of [
        [w * 0.1, h * 0.12, '#ffd84d'],
        [w * 0.84, h * 0.5, '#ff9ab4'],
      ] as const) {
        c.box(q, x, y, 9, 9);
        c.line('#8a6a2a', [
          [x + 2, y + 3],
          [x + 6, y + 3],
        ]).line('#8a6a2a', [
          [x + 2, y + 6],
          [x + 5, y + 6],
        ]);
      }
  });
/** Kalabalıktan biri, tek kat (baş ~45 px) ya da iki kat (~90 px); ışık dışarıdan */
export const person = (o: Commuter, l: Light, k: 1 | 2 = 1) =>
  inked(
    relight(
      fine(() => commuter(o), { k, ink: k === 2 ? 2 : 1 }),
      l,
    ),
    1,
    k,
    k,
  );
/** Yedi parçalı küçük gösterge kutusu */
export const board = (s: Stage, x: number, y: number, w: number, h: number, c = '#12141f') =>
  s
    .rect(INK, x - 2, y - 2, w + 4, h + 4)
    .rect(mix(hx(c), 0xffffff, 0.25), x - 1, y - 1, w + 2, 1)
    .rect(hx(c), x, y, w, h);
export type Draw = (c: Cel) => void;
export type { Pt };
