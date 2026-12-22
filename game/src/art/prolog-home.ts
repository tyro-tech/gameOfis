/**
 * Ev, 05:40 (prolog). Üç plan, tek ışık (çalar saat → telefon ekranı):
 *  A  0–3,1 sn  komodin önde: uyku, alarm (1,2 sn), yorganın altından el çıkar, yoklar, saate iner
 *  B  3,1–5,3   yastıkta yüz yakından; telefon ışığı yanar, gözler zorla açılır
 *  C  5,3 →     doğrulmuş, yorgana sarılı; oturduğu yerde yine dalar, irkilir (döngü)
 * Akşam (`ev`, 23:50): B planı, telefon elinde. Pınar'da ayak ucunda tekir kedi: alarmda başını kaldırır, B'de bakar,
 * C'de yanına oturur; akşam kıvrılıp uyur. Komodindeki eşya kişiye göre değişir (`PROP`).
 */
import type { PersonaId } from '../data';
import { Cel, toneOf, tones, type Pt, type Tones } from './cel';
import { fine } from './cel-fine';
import { seeded } from './cutscenes.js';
import type { SceneOpts } from './cutscenes';
import { castOf } from './prolog-cast';
import { bigCat, type CatShape } from './prolog-cat';
import {
  BOT,
  PH,
  SIDE,
  SW,
  TOP,
  Stage,
  full,
  fullInk,
  clamp,
  clockText,
  crop,
  ease,
  hx,
  inked,
  lazy,
  mix,
  relight,
  span,
  turnCW,
  type Bitmap,
  type Light,
  type PrologScene,
} from './prolog-kit';

/** plan başları (sn) ve alarmın çaldığı an */
export const HOME_T = { ring: 1.2, slap: 2.55, face: 3.1, up: 5.3 } as const;
const CYAN = hx('#7fd0ff');
/** alarmdan önce zaten uyanık olanlar (data/morning.json) */
const AWAKE: ReadonlySet<PersonaId> = new Set(['mahmut', 'mehmet', 'timur']);
/** yorganın yüzde çıktığı yer (baş pikseli, çeneden yukarı) */
const COVER: Partial<Record<PersonaId, number>> = { huseyin: 13 };

const DUVET = tones('#231c44', '#382e66', '#4a3e82', '#61529f', '#8272c0', '#a99ce0'),
  DUVET_IN = tones('#3a3460', '#6a6298', '#8b84b8', '#b0aad4', '#cfcaea', '#ece9fb'),
  LINEN = tones('#5a5a86', '#9a9ac2', '#b9b9d8', '#d6d6ea', '#eeeefa', '#ffffff'),
  WOOD = tones('#1c1320', '#3a2830', '#523a3c', '#6e4e48', '#8c6858', '#ac8670'),
  PLASTIC = tones('#0d0f1c', '#1b2036', '#29304c', '#3a4364', '#566186', '#8390b8'),
  PJ = tones('#4a5a86', '#8194c0', '#a3b4d8', '#c4d2ec', '#e2eafa', '#ffffff');

const NIGHT: Light = { amb: [0.4, 0.44, 0.74] };
const DIM: Light = { amb: [0.5, 0.55, 0.86] };

/** Pencere: şafak öncesi gökyüzü, bloklar, tek tük ışık. */
function window_(s: Stage, x: number, y: number, w: number, h: number, dawn: number, seed = 5) {
  const top = mix(hx('#10143c'), hx('#3a4488'), dawn),
    bot = mix(hx('#3c3a78'), hx('#f0a27a'), dawn);
  for (let v = 0; v < h; v++) s.rect(mix(top, bot, clamp(Math.floor((v / h) * 7) / 6)), x, y + v, w, 1);
  const r = seeded(seed);
  for (let u = 0; u < w;) {
    const bw = Math.min(w - u, 9 + Math.floor(r() * 12)),
      bh = Math.floor(h * (0.24 + r() * 0.42)),
      c = mix(hx('#171a40'), hx('#3a335e'), dawn);
    s.rect(c, x + u, y + h - bh, bw, bh).rect(mix(c, 0xffffff, 0.09), x + u, y + h - bh, 2, bh);
    for (let q = y + h - bh + 4; q < y + h - 2; q += 5)
      for (let p = u + 4; p < u + bw - 2; p += 4)
        if (r() < 0.2) s.rect(hx(r() < 0.7 ? '#ffcf7a' : '#8fc4ff'), x + p, q, 2, 2);
    u += bw;
  }
  const f = hx('#4a4c84'),
    d = hx('#1a1c44');
  s.rect(d, x - 4, y - 4, w + 8, 4).rect(d, x - 4, y + h, w + 8, 2);
  s.rect(d, x - 4, y, 3, h).rect(d, x + w + 1, y, 3, h);
  s.rect(f, x - 3, y - 3, w + 6, 2)
    .rect(f, x - 3, y, 2, h)
    .rect(hx('#363870'), x + w + 1, y, 2, h);
  s.rect(d, x + Math.floor(w / 2) - 1, y, 4, h).rect(f, x + Math.floor(w / 2), y, 2, h);
  s.rect(f, x - 7, y + h + 1, w + 14, 3).rect(d, x - 7, y + h + 4, w + 14, 2);
}
/** Askıda yaka kartı: iş hep orada. */
function badge(s: Stage, x: number, y: number, k = 1) {
  const c = (h: string) => mix(hx('#141838'), hx(h), k);
  s.rect(c('#8a919d'), x - 1, y, 3, 3);
  s.line(c('#2f6bff'), [x, y + 3], [x - 5, y + 22]).line(c('#2f6bff'), [x + 1, y + 3], [x + 6, y + 22]);
  s.line(c('#1f4ab8'), [x + 1, y + 3], [x - 4, y + 22]).line(c('#1f4ab8'), [x + 2, y + 3], [x + 7, y + 22]);
  s.rect(0x15171c, x - 9, y + 22, 20, 26).rect(c('#dfe5f2'), x - 8, y + 23, 18, 24);
  s.rect(c('#2f6bff'), x - 8, y + 23, 18, 5);
  s.rect(c('#8a93b0'), x - 5, y + 30, 6, 8)
    .rect(c('#5c6270'), x + 3, y + 31, 5, 1)
    .rect(c('#5c6270'), x + 3, y + 34, 4, 1);
  s.rect(c('#5c6270'), x - 5, y + 41, 12, 1).rect(c('#5c6270'), x - 5, y + 44, 9, 1);
}

// ---------------------------------------------------------------- komodindeki eşya (32×34, alt orta (16, 32))
const T1 = (a: string, b: string, d: string, e: string, f: string) => tones('#15171c', a, b, d, e, f);
const GLASS_ = T1('#5a6f96', '#7f98c0', '#a8c0e0', '#d2e4f8', '#ffffff'),
  CER = T1('#8a8fa8', '#b4b9cc', '#d8dce8', '#f4f6fb', '#ffffff'),
  TEA = T1('#6a1c12', '#96301c', '#bf4a26', '#e0743c', '#ffb27a');
const PROP: Record<PersonaId, (c: Cel) => void> = {
  // dünden kalan latte: buz erimiş
  pinar: (c) => {
    c.limb(T1('#2f8a5a', '#37a86c', '#37c07a', '#7be0a6', '#c4f5d8'), [
      [17, 12, 1],
      [21, 0, 1],
    ]);
    c.poly(
      GLASS_,
      [
        [7, 8],
        [25, 8],
        [23, 32],
        [9, 32],
      ],
      (x) => (x < 11 ? 5 : x > 20 ? 2 : 3),
    );
    c.poly(
      T1('#4a2c1c', '#6e4428', '#946038', '#b98452', '#dcb080'),
      [
        [9, 21],
        [23, 21],
        [22, 31],
        [10, 31],
      ],
      (x) => (x < 13 ? 4 : 3),
      { edge: 'none' },
    );
    c.rect(CER, 5, 6, 22, 4, (x) => (x < 12 ? 5 : 3));
  },
  mahmut: (c) => {
    const id = c.poly(
      T1('#8a8676', '#b0ab98', '#d4cfbc', '#eeead9', '#ffffff'),
      [
        [2, 24],
        [28, 21],
        [31, 30],
        [5, 33],
      ],
      () => 4,
    );
    for (const v of [0, 3, 6])
      c.line(
        '#5a5648',
        [
          [7 + v * 0.3, 26 + v],
          [24, 24 + v],
        ],
        id,
      );
    c.poly(
      T1('#7a5012', '#a87018', '#d09028', '#eab44c', '#ffe09a'),
      [
        [3, 24],
        [28, 21],
        [29, 23],
        [4, 26],
      ],
      () => 3,
    );
  },
  ibo: (c) => {
    c.poly(
      T1('#4a5264', '#6b7488', '#8d97ac', '#b4bdd0', '#dfe5f0'),
      [
        [1, 27],
        [28, 24],
        [31, 30],
        [4, 33],
      ],
      (x) => (x < 14 ? 4 : 3),
    );
    c.box('#ff5d73', 27, 28, 2, 1);
  },
  serkan: (c) => {
    for (let i = 0; i < 4; i++)
      c.poly(
        CER,
        [
          [5 - i * 0.7, 28 - i * 3],
          [26 + i, 26 - i * 3],
          [28 + i, 30 - i * 3],
          [7 - i * 0.7, 32 - i * 3],
        ],
        () => 4,
      );
    c.line('#2f6bff', [
      [9, 20],
      [19, 19],
    ]);
  },
  murat: (c) => {
    c.ball(CER, 16, 30, 11, 2.8);
    c.poly(
      TEA,
      [
        [11, 12],
        [21, 12],
        [19, 20],
        [21, 29],
        [11, 29],
        [13, 20],
      ],
      (x) => (x < 14 ? 5 : x > 18 ? 2 : 3),
      {},
      true,
    );
    c.rect(GLASS_, 10, 9, 12, 4, (x) => (x < 14 ? 5 : 3));
  },
  hale: (c) => {
    c.limb(CER, [
      [8, 16, 1.8],
      [3, 19, 1.8],
      [4, 25, 1.8],
      [9, 27, 1.8],
    ]);
    c.rect(CER, 8, 12, 18, 20, (x) => (x < 12 ? 5 : x > 21 ? 2 : 4));
    c.rect(T1('#5a3a9e', '#7650c0', '#9068dc', '#b48cff', '#dcc8ff'), 8, 22, 18, 4, (x) => (x < 12 ? 4 : 3));
  },
  huseyin: (c) => {
    c.limb(T1('#8a5a10', '#b87a18', '#e09a28', '#ffc04c', '#ffe09a'), [
      [10, 26, 1],
      [4, 20, 1],
      [10, 14, 1],
      [20, 16, 1],
      [22, 24, 1],
    ]);
    c.poly(
      CER,
      [
        [13, 22],
        [28, 20],
        [30, 31],
        [15, 33],
      ],
      () => 4,
    );
    c.box('#e0742a', 17, 25, 4, 5)
      .line('#5c6270', [
        [23, 25],
        [27, 24.6],
      ])
      .line('#5c6270', [
        [23, 28],
        [27, 27.6],
      ]);
  },
  timur: (c) => {
    c.ball(CER, 15, 30, 13, 3);
    c.poly(
      CER,
      [
        [7, 17],
        [23, 17],
        [21, 27],
        [17, 30],
        [12, 30],
        [9, 27],
      ],
      (x) => (x < 12 ? 5 : x > 19 ? 2 : 4),
      {},
      true,
    );
    c.limb(CER, [
      [23, 20, 1.5],
      [27, 22, 1.5],
      [22, 26, 1.5],
    ]);
  },
  erhan: (c) => {
    c.rect(T1('#0a2a22', '#123c30', '#1c5442', '#2c7a5e', '#5be0a3'), 3, 12, 25, 20, (x, y) =>
      x < 6 || y < 15 ? 4 : 2,
    );
    for (const r of [3, 6])
      for (let a = 0; a < 6.28; a += 0.24) c.px('#3fc08a', 15.5 + Math.cos(a) * r, 22 + Math.sin(a) * r);
    c.line('#a6ffd8', [
      [15.5, 22],
      [20, 17],
    ]);
  },
  mehmet: (c) => {
    c.limb(PLASTIC, [
      [3, 26, 1.2],
      [28, 24, 1.2],
    ]);
    c.ball(PLASTIC, 9, 28, 6, 4.4);
    c.ball(PLASTIC, 23, 27, 6, 4.4);
    c.line('#8390b8', [
      [6, 27],
      [9, 25],
    ]).line('#8390b8', [
      [20, 26],
      [23, 24],
    ]);
  },
  nuri: (c) => {
    c.limb(T1('#1c4a2a', '#2a6a3a', '#3a8a4c', '#5cb06c', '#a0e0a8'), [
      [16, 22, 1.2],
      [15, 10, 1.2],
    ]);
    const id = c.ball(T1('#6a1022', '#941a30', '#c42844', '#e8506a', '#ff9aa8'), 15, 6, 6.4, 5.6);
    c.crease(id, -1, [
      [11, 5],
      [15, 8],
      [19, 5],
    ]).crease(id, -1, [
      [13, 2],
      [16, 4],
    ]);
    c.poly(
      GLASS_,
      [
        [12, 16],
        [20, 16],
        [23, 26],
        [21, 32],
        [11, 32],
        [9, 26],
      ],
      (x) => (x < 13 ? 5 : x > 19 ? 2 : 3),
      {},
      true,
    );
  },
};

// ---------------------------------------------------------------- A: komodin
/** elin sahibi: ten, ince parmak, oje */
interface Hand {
  skin: Tones;
  slim?: boolean;
  nail?: string;
}
/** yorganın altından çıkan kol: [bilek, avuç açısı]; saatin üstüne inince parmaklar öne sarkar */
function arm({ skin, slim, nail }: Hand, W: Pt, a: number, spread: number, hand = true): Bitmap {
  const g = slim ? 0.72 : 1;
  return fullInk((c) => {
    const S: Pt = [196, 106],
      el: Pt = [(S[0] + W[0]) / 2 + 12, (S[1] + W[1]) / 2 - 8],
      [ca, sa] = [Math.cos(a), Math.sin(a)],
      P = (u: number, v: number): Pt => [W[0] + u * ca - v * sa, W[1] + u * sa + v * ca];
    c.limb(skin, [
      [...el, 8.4 * (slim ? 0.8 : 1)],
      [...W, 6.4 * g],
    ]);
    const sl = c.limb(
      PJ,
      [
        [...S, 14],
        [...el, 11.4],
        [el[0] + (W[0] - el[0]) * 0.42, el[1] + (W[1] - el[1]) * 0.42, 10],
      ],
      { cast: [0, 2] },
    );
    for (const k of [-0.6, 0, 0.6])
      c.crease(sl, -1, [
        [S[0] - 4, S[1] + k * 13],
        [el[0], el[1] + k * 11],
        [el[0] + (W[0] - el[0]) * 0.4, el[1] + (W[1] - el[1]) * 0.4 + k * 9],
      ]);
    if (!hand) return;
    // el: avuç, dört parmak, başparmak
    [-6.4, -2.2, 2.2, 6.2].forEach((v, i) => {
      const L = [20, 23.6, 22.6, 18][i],
        q = v * spread;
      c.limb(skin, [
        [...P(7, v * g), 3 * (slim ? 0.66 : 1)],
        [...P(15, q * 1.1 * g), 2.8 * (slim ? 0.62 : 1)],
        [...P(L, q * 1.24 * g), 2.3 * (slim ? 0.54 : 1)],
      ]);
      if (nail) c.box(nail, ...(P(L, q * 1.24 * g).map((n) => Math.round(n) - 1) as Pt), 2, 2);
    });
    c.ball(skin, ...P(5, 0), 8.4 * (slim ? 0.86 : 1), 7.8 * g, { edge: 'shade' });
    c.limb(skin, [
      [...P(1, 6 * g), 3.4 * g],
      [...P(9, 11.4 * spread * g), 2.8 * g],
      [...P(14, 12.6 * spread * g), 2.2 * g],
    ]);
  });
}
/** saate inmiş elin öne sarkan parmakları (saatin önünde) */
const drape = ({ skin, slim, nail }: Hand, x: number, y: number) =>
  fullInk((c) => {
    const r = slim ? 0.6 : 1,
      gap = slim ? 5.6 : 8;
    [0, 1, 2, 3].forEach((i) => {
      const L = [12, 16, 15, 10][i],
        d = i * gap + (slim ? 3 : 0);
      const id = c.limb(skin, [
        [x + d + 3, y - 3, 4.2 * r],
        [x + d, y + 3, 3.9 * r],
        [x + d - 1, y + L, 3.1 * (slim ? 0.52 : 1)],
      ]);
      if (!slim)
        c.crease(id, -1, [
          [x + d - 3, y + 6],
          [x + d + 3, y + 6],
        ]);
      if (nail) c.box(nail, x + d - 2, y + L - 1, 2, 3);
      else
        c.line(
          '#ffe9dc',
          [
            [x + d - 2, y + L],
            [x + d, y + L + 1],
          ],
          id,
        );
    });
    c.ball(skin, x + (slim ? 14 : 17), y - 6, slim ? 12 : 16, slim ? 5.4 : 6.6, { edge: 'shade' });
  });

const CLK = { x: 18, y: 64, w: 104, h: 60 };
/** çalar saat gövdesi (ekran ayrı çizilir) */
const clockBody = lazy(() =>
  fullInk((c) => {
    const { x, y, w, h } = CLK;
    c.poly(
      PLASTIC,
      [
        [x + w - 4, y + 5],
        [x + w + 9, y + 1],
        [x + w + 9, y + h - 8],
        [x + w - 4, y + h],
      ],
      () => 2,
    );
    c.poly(
      PLASTIC,
      [
        [x + 4, y + 5],
        [x + 17, y],
        [x + w + 9, y],
        [x + w - 3, y + 6],
      ],
      () => 5,
    );
    // erteleme düğmesi: geniş, aşınmış
    c.poly(
      tones('#4a1420', '#8e2438', '#b8304a', '#e04860', '#ff7a88', '#ffc0c4'),
      [
        [x + 34, y - 4],
        [x + 84, y - 4],
        [x + 90, y + 3],
        [x + 28, y + 3],
      ],
      (_, b) => (b < y - 1 ? 4 : 3),
    );
    c.poly(
      PLASTIC,
      [
        [x + 5, y + 4],
        [x + w - 5, y + 4],
        [x + w, y + 9],
        [x + w, y + h - 6],
        [x + w - 5, y + h],
        [x + 5, y + h],
        [x, y + h - 6],
        [x, y + 9],
      ],
      (a, b) => (b < y + 7 ? 5 : a < x + 4 ? 4 : b > y + h - 6 ? 2 : 3),
    );
    c.rect(PLASTIC, x + 8, y + 12, w - 16, 36, () => 1);
    for (let i = 0; i < 9; i++) c.box('#1b2036', x + 32 + i * 5, y + 52, 2, 3);
    c.ball(PLASTIC, x + 14, y + h + 1, 6, 3);
    c.ball(PLASTIC, x + w - 14, y + h + 1, 6, 3);
  }),
);
/** ekran: `lit` parlak camgöbeği, yoksa sönük */
function screen(s: Stage, dx: number, dy: number, lit: boolean, txt: string) {
  const x = CLK.x + 9 + dx,
    y = CLK.y + 13 + dy;
  s.rect(hx(lit ? '#8fdcff' : '#2c4a78'), x, y, 86, 34);
  s.rect(hx(lit ? '#c8f0ff' : '#3a5c90'), x, y, 86, 2).rect(
    hx(lit ? '#62b8ea' : '#223c64'),
    x,
    y + 31,
    86,
    3,
  );
  clockText(s, txt, x + 7, y + 6, 13, 22, 4, hx(lit ? '#0a1a34' : '#0b1430'));
  if (lit)
    s.poly(
      0xffffff,
      [
        [x + 62, y],
        [x + 74, y],
        [x + 60, y + 34],
        [x + 48, y + 34],
      ],
      0.16,
    );
}

/** Tavan: kartonpiyer, sokaktan giren ışığın tavana düşen kırık penceresi, sönük lamba. */
function ceiling(s: Stage, y: number, wall: string, lamp: number, lit: string, k: number) {
  const w = hx(wall);
  s.rect(mix(w, 0x05061a, 0.45), -SIDE, -TOP, SW, y + TOP);
  s.rect(mix(w, 0xffffff, 0.12), -SIDE, y, SW, 2).rect(mix(w, 0x05061a, 0.6), -SIDE, y + 2, SW, 1);
  s.rect(mix(w, 0xffffff, 0.05), -SIDE, y + 3, SW, 3).rect(mix(w, 0x05061a, 0.35), -SIDE, y + 6, SW, 1);
  for (const [a, b] of [
    [0, 34],
    [40, 76],
  ])
    s.poly(
      hx(lit),
      [
        [lamp - 150 + a, y - 2],
        [lamp - 150 + b, y - 2],
        [lamp - 188 + b * 1.3, -TOP],
        [lamp - 188 + a * 1.3, -TOP],
      ],
      k,
    );
}
const roomA = lazy(() => {
  const s = new Stage();
  s.bands(
    [
      [-TOP, '#10143a'],
      [0, '#161a44'],
      [130, '#23275c'],
      [PH + BOT, '#23275c'],
    ],
    12,
  );
  ceiling(s, -48, '#1c2050', 262, '#5a66b8', 0.32);
  // pencere: üstte vasistas, altta iki kanat
  window_(s, 96, -30, 84, 30, 0, 7);
  window_(s, 96, 9, 84, 50, 0);
  badge(s, 250, 3, 0.66);
  // perde: iki yanda kıvrım
  for (const [x, w] of [
    [80, 13],
    [184, 15],
  ])
    for (let i = 0; i < w; i++)
      s.rect(hx(['#2a2e68', '#343a7c', '#3e4690', '#2f3472'][(i >> 1) % 4]), x + i, -39, 1, 104 - (i % 3));
  s.rect(0x15171c, 70, -42, 140, 4).rect(hx('#4a4c84'), 70, -41, 140, 2);
  for (let x = 82; x < 200; x += x === 94 ? 92 : 4) s.rect(hx('#6a6eb0'), x, -39, 2, 2);
  // duvarda küçük manzara tablosu (tatil: çerçevenin içinde)
  s.rect(hx('#2f3472'), 10, -22, 34, 26)
    .rect(hx('#4a4c84'), 10, -22, 34, 2)
    .rect(hx('#1a1c44'), 13, -18, 28, 19);
  s.poly(hx('#363c80'), [
    [13, 1],
    [22, -11],
    [28, -4],
    [33, -9],
    [41, 1],
  ]);
  return s.px;
});
const bedBack = lazy(() =>
  relight(
    full((c) => {
      c.poly(
        WOOD,
        [
          [268, 34],
          [310, 27],
          [310, 206],
          [268, 206],
        ],
        (x) => (x < 272 ? 4 : 3),
      );
      c.poly(
        LINEN,
        [
          [150, 108],
          [310, 104],
          [310, 176],
          [150, 176],
        ],
        () => 3,
      );
      const p = c.poly(
        LINEN,
        [
          [196, 92],
          [204, 76],
          [226, 66],
          [256, 64],
          [278, 70],
          [284, 90],
          [280, 112],
          [254, 120],
          [216, 120],
          [198, 110],
        ],
        (x, y) => toneOf((x - 238) / 56, (y - 88) / 38),
        {},
        true,
      );
      c.crease(p, -1, [
        [262, 74],
        [252, 84],
        [256, 98],
      ])
        .crease(p, -1, [
          [274, 88],
          [262, 96],
        ])
        .crease(p, -1, [
          [212, 112],
          [234, 114],
          [252, 108],
        ]);
    }),
    DIM,
  ),
);
/** yorgan: `b` nefes (0..1), omuz ve kalça tümseği, ışık alan kıvrımlar */
const duvetA = (b: number, lit: boolean) =>
  relight(
    full((c) => {
      const y = -b * 1.6;
      const id = c.poly(
        DUVET,
        [
          [-24, 76],
          [18, 62],
          [52, 52 + y],
          [88, 48 + y],
          [118, 56 + y * 0.6],
          [142, 60 + y],
          [168, 54 + y * 1.4],
          [190, 52 + y * 1.4],
          [206, 60 + y],
          [212, 76],
          [208, 96],
          [212, 116],
          [204, 170],
          [214, 206],
          [206, 214],
          [-24, 214],
        ],
        (x, Y) => toneOf((x - 96) / 190, (Y - 88) / 70),
        { cast: [3, 2] },
        true,
      );
      // ters çevrilmiş kenar (astar) yüzün altında
      const lip = c.poly(
        DUVET_IN,
        [
          [190, 53 + y],
          [204, 58 + y],
          [213, 74],
          [210, 96],
          [214, 118],
          [202, 122],
          [198, 98],
          [200, 76],
        ],
        (x) => (x > 206 ? 4 : 3),
        { cast: [2, 1] },
        true,
      );
      c.crease(lip, -1, [
        [202, 66],
        [205, 84],
        [203, 108],
      ]);
      for (const [q, d] of [
        [
          [
            [150, 62],
            [138, 84],
            [142, 112],
            [130, 140],
          ],
          -1,
        ],
        [
          [
            [170, 58],
            [178, 82],
            [172, 104],
            [182, 130],
          ],
          -1,
        ],
        [
          [
            [160, 62],
            [152, 82],
            [156, 100],
          ],
          1,
        ],
        [
          [
            [104, 54],
            [118, 78],
            [128, 118],
          ],
          -1,
        ],
        [
          [
            [96, 54],
            [108, 74],
            [116, 96],
          ],
          1,
        ],
        [
          [
            [186, 58],
            [190, 80],
            [186, 100],
          ],
          1,
        ],
        [
          [
            [40, 60],
            [22, 84],
            [6, 96],
          ],
          -1,
        ],
      ] as [Pt[], number][])
        c.crease(id, d, q).crease(
          id,
          d,
          q.map(([a, e]): Pt => [a + 1, e]),
        );
    }),
    lit ? { amb: [0.52, 0.56, 0.9], key: { x: 112, y: 92, r: 104, col: [0.74, 1.12, 1.5], k: 0.85 } } : DIM,
  );
const stand = (id: PersonaId, lit: boolean) =>
  relight(
    fullInk((c) => {
      const t = c.poly(
        WOOD,
        [
          [-24, 116],
          [178, 116],
          [204, 150],
          [204, 156],
          [-24, 156],
        ],
        (_, y) => (y < 120 ? 5 : y < 136 ? 4 : 3),
      );
      // ön yüz: kenar pervazı, iki çekmece, kulplar
      c.poly(
        WOOD,
        [
          [-24, 157],
          [204, 157],
          [204, 164],
          [-24, 164],
        ],
        (_, y) => (y < 159 ? 5 : 3),
      );
      c.poly(
        WOOD,
        [
          [-24, 165],
          [198, 165],
          [198, 250],
          [-24, 250],
        ],
        (x) => (x > 190 ? 1 : 2),
      );
      for (const [y, h] of [
        [171, 34],
        [211, 40],
      ]) {
        const d = c.rect(WOOD, -26, y, 212, h, (x, Y) => (Y < y + 2 ? 4 : x > 182 ? 2 : 3));
        c.crease(d, -1, [
          [20, y + 11],
          [70, y + 13],
          [150, y + 10],
        ]).crease(d, -1, [
          [4, y + 23],
          [90, y + 21],
          [170, y + 25],
        ]);
        c.limb(PLASTIC, [
          [70, y + 13, 2.2],
          [74, y + 18, 2.2],
          [98, y + 18, 2.2],
          [102, y + 13, 2.2],
        ]);
      }
      for (const [y, a, b] of [
        [126, 4, 120],
        [133, 60, 190],
        [142, 0, 90],
        [150, 70, 200],
        [156, 20, 150],
      ])
        c.crease(t, -1, [
          [a, y],
          [(a + b) / 2, y + 1],
          [b, y],
        ]);
      // eşya
      const o = new Cel(32, 34);
      PROP[id](o);
      const d = o.pixels();
      for (let y = 0; y < 34; y++)
        for (let x = 0; x < 32; x++) {
          const i = (y * 32 + x) * 4;
          if (d[i + 3])
            c.px(
              '#' + ((1 << 24) | (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).slice(1),
              139 + x,
              94 + y,
            );
        }
    }),
    lit ? { amb: [0.5, 0.54, 0.84], key: { x: 74, y: 108, r: 150, col: [0.72, 1.08, 1.42], k: 0.9 } } : NIGHT,
  );

/** elin yolu: [an, bilek x, y, açı, parmak açıklığı] */
const REACH: readonly [number, number, number, number, number][] = [
  [1.62, 186, 104, 3.0, 0.8],
  [1.78, 172, 92, 3.05, 1.15],
  [1.94, 168, 84, 2.9, 1.3],
  [2.08, 170, 93, 2.75, 1],
  [2.22, 162, 80, 2.95, 1.3],
  [2.36, 132, 46, 3.3, 1.3],
];

// ---------------------------------------------------------------- B: yastıkta yüz
const bedB = lazy(() =>
  full((c) => {
    // duvar, yatak başı, çarşaf; yastığın kenarı okunur
    c.poly(
      tones('#1a1d44', '#1f2350', '#252a5c', '#2b3068', '#343a7a', '#4a5296'),
      [
        [-24, -76],
        [312, -76],
        [312, 250],
        [-24, 250],
      ],
      (_, y) => (y < 14 ? 3 : 2),
    );
    c.poly(
      WOOD,
      [
        [246, -40],
        [312, -48],
        [312, 250],
        [246, 250],
      ],
      (x, y) => (y < -36 ? 5 : x < 262 ? 2 : 3),
    );
    c.line('#1c1320', [
      [276, -38],
      [276, 248],
    ]);
    // çarşaf: başın üstünde ve altında sürer; öbür yastık boş
    c.poly(
      LINEN,
      [
        [-24, -44],
        [246, -52],
        [246, 250],
        [-24, 250],
      ],
      (_, y) => (y < 4 || y > 140 ? 2 : 1),
    );
    const free = c.poly(
      LINEN,
      [
        [96, -90],
        [230, -90],
        [244, -52],
        [236, -20],
        [210, -10],
        [120, -12],
        [90, -26],
      ],
      (x, y) => toneOf((x - 190) / 110, (y + 40) / 50) - 1,
      {},
      true,
    );
    c.crease(free, -1, [
      [214, -44],
      [228, -38],
      [240, -40],
    ]).crease(free, -1, [
      [140, -20],
      [170, -26],
      [196, -20],
    ]);
    for (const q of [
      [
        [130, 172],
        [176, 180],
        [236, 174],
      ],
      [
        [150, 196],
        [190, 206],
        [240, 204],
      ],
      [
        [132, 224],
        [168, 232],
        [214, 228],
      ],
    ] as Pt[][])
      c.line('#3a3f78', q).line(
        '#8a90cc',
        q.map(([a, b]): Pt => [a, b + 1]),
      );
    const p = c.poly(
      LINEN,
      [
        [60, 14],
        [120, 2],
        [196, 4],
        [238, 14],
        [256, 40],
        [260, 82],
        [254, 124],
        [234, 146],
        [190, 156],
        [120, 154],
        [60, 146],
      ],
      (x, y) => toneOf((x - 170) / 122, (y - 78) / 88),
      {},
      true,
    );
    for (const q of [
      [
        [224, 26],
        [234, 42],
        [230, 58],
      ],
      [
        [218, 132],
        [232, 120],
        [244, 124],
      ],
      [
        [222, 74],
        [238, 80],
        [254, 78],
      ],
      [
        [218, 92],
        [234, 100],
        [246, 112],
      ],
      [
        [140, 14],
        [164, 18],
        [190, 14],
      ],
      [
        [136, 142],
        [166, 136],
        [196, 142],
      ],
    ] as Pt[][])
      c.crease(p, -1, q)
        .crease(
          p,
          -1,
          q.map(([a, b]): Pt => [a, b + 1]),
        )
        .crease(
          p,
          1,
          q.map(([a, b]): Pt => [a, b + 3]),
        );
  }),
);
const duvetB = (cover: number) =>
  fullInk((c) => {
    const k = cover,
      id = c.poly(
        DUVET,
        [
          [-24, -78],
          [48, -78],
          [66, -40],
          [76, 0],
          [98 + k, 30],
          [104 + k, 66],
          [100 + k, 104],
          [104 + k, 136],
          [98 + k, 180],
          [112 + k, 250],
          [-24, 250],
        ],
        (x, y) => toneOf((x - 40) / 110, (y - 70) / 100),
        { cast: [4, 2] },
        true,
      ),
      lip = c.poly(
        DUVET_IN,
        [
          [44, -78],
          [58, -78],
          [80, -34],
          [94 + k, 24],
          [110 + k, 52],
          [106 + k, 84],
          [110 + k, 112],
          [104 + k, 142],
          [102 + k, 180],
          [118 + k, 250],
          [102 + k, 250],
          [88 + k, 178],
          [90 + k, 130],
          [88 + k, 92],
          [92 + k, 60],
          [80 + k, 30],
          [66, -26],
        ],
        (x, y) => (x > 100 + k ? 4 : y > 130 ? 2 : 3),
        { cast: [3, 1] },
        true,
      );
    c.crease(lip, -1, [
      [96 + k, 42],
      [100 + k, 70],
      [97 + k, 100],
      [99 + k, 134],
    ]).crease(lip, -1, [
      [97 + k, 42],
      [101 + k, 70],
      [98 + k, 100],
    ]);
    for (const [q, d] of [
      [
        [
          [60, 14],
          [66, 44],
          [52, 80],
          [60, 120],
        ],
        -1,
      ],
      [
        [
          [30, 14],
          [26, 50],
          [36, 90],
        ],
        -1,
      ],
      [
        [
          [74, 20],
          [78, 52],
          [70, 84],
        ],
        1,
      ],
      [
        [
          [8, 26],
          [2, 70],
          [14, 120],
        ],
        1,
      ],
      [
        [
          [40, 100],
          [56, 130],
          [48, 160],
        ],
        -1,
      ],
    ] as [Pt[], number][])
      c.crease(id, d, q)
        .crease(
          id,
          d,
          q.map(([a, e]): Pt => [a + 1, e]),
        )
        .crease(
          id,
          d,
          q.map(([a, e]): Pt => [a + 2, e]),
        );
  });
/** telefon arkadan, elde: ışığı yüze bakan kenardan taşar */
const phoneB = ({ skin, slim, nail }: Hand, lit: boolean) =>
  fullInk((c) => {
    const O: Pt = [62, 112],
      a = -0.34,
      [ca, sa] = [Math.cos(a), Math.sin(a)],
      P = (u: number, v: number): Pt => [O[0] + u * ca - v * sa, O[1] + u * sa + v * ca];
    // bilek + pijama
    c.limb(skin, [
      [...P(-6, 34), slim ? 7.6 : 11],
      [...P(-4, 62), slim ? 9 : 12],
    ]);
    const id = c.limb(PJ, [
      [...P(-5, 50), 16],
      [...P(-4, 80), 19],
      [...P(-10, 150), 24],
    ]);
    for (const u of [-10, -2, 6])
      c.crease(id, -1, [P(u, 38), P(u, 74)]).crease(id, -1, [P(u + 1, 38), P(u + 1, 74)]);
    c.ball(skin, ...P(-6, slim ? 19 : 22), slim ? 13 : 17, slim ? 13 : 17);
    // parmaklar arkadan sarar
    if (lit)
      c.poly(
        tones('#7fd0ff', '#7fd0ff', '#a8e4ff', '#d6f4ff', '#ffffff', '#ffffff'),
        [P(17, -37), P(23, -34), P(23, 30), P(17, 33)],
        () => 4,
        { edge: 'none' },
      );
    const B = c.poly(
      PLASTIC,
      [P(-17, -40), P(15, -40), P(19, -36), P(19, 32), P(15, 36), P(-17, 36), P(-21, 32), P(-21, -36)],
      (x, y) => toneOf((x - O[0]) / 60 - 0.1, (y - O[1]) / 80),
    );
    c.crease(B, 1, [P(-19, -34), P(-19, 30)]);
    c.poly(PLASTIC, [P(-16, -35), P(-2, -35), P(-2, -17), P(-16, -17)], () => 2);
    for (const v of [-30.5, -21.6]) {
      c.ball(PLASTIC, ...P(-9, v), 3.6, 3.6);
      c.px('#a8c8ff', ...P(-10, v - 1));
    }
    const r = slim ? 0.68 : 1;
    (slim ? [1, 7.4, 13.6, 19.4] : [-6, 4, 14, 23]).forEach((v, i) => {
      const L = [6, 9, 8, 3][i],
        f = c.limb(skin, [
          [...P(slim ? -21 : -25, v + 2), 5.2 * r],
          [...P(-12, v), 5 * r],
          [...P(L, v - 1), 4.2 * (slim ? 0.56 : 1)],
        ]);
      if (!slim) c.crease(f, -1, [P(-12, v - 4), P(-13, v + 4)]);
      c.limb(
        nail
          ? tones('#8a2a50', '#d8487c', nail, nail, '#ff9abc', '#ffffff')
          : tones('#8a4a40', '#e8b9a4', '#f4cbb8', '#ffdccc', '#ffeee4', '#ffffff'),
        [
          [...P(L - 1, v - 1), slim ? 1.4 : 2.4],
          [...P(L + 1.4, v - 1), slim ? 1.2 : 2.2],
        ],
        { edge: 'none' },
      );
    });
  });

// ---------------------------------------------------------------- C: doğrulmuş, yorgana sarılı
const roomC = lazy(() => {
  const s = new Stage();
  s.bands(
    [
      [-TOP, '#1a1f50'],
      [0, '#20265c'],
      [120, '#343a7c'],
      [PH + BOT, '#343a7c'],
    ],
    12,
  );
  ceiling(s, -50, '#262c68', 220, '#e8a088', 0.3);
  window_(s, 196, -34, 84, 36, 0.62, 5);
  // tavan lambası: kapalı, kordonu kapı esintisinde durur
  s.rect(0x15171c, 109, -TOP, 3, 34).rect(0x15171c, 93, -20, 35, 3);
  s.poly(0x15171c, [
    [103, -37],
    [118, -37],
    [130, -18],
    [91, -18],
  ]);
  s.poly(hx('#5660aa'), [
    [104, -36],
    [117, -36],
    [127, -19],
    [94, -19],
  ]).poly(hx('#7f88d0'), [
    [104, -36],
    [109, -36],
    [102, -19],
    [94, -19],
  ]);
  s.rect(hx('#2a2f6a'), 106, -17, 9, 4);
  window_(s, 196, 12, 84, 70, 0.62, 8);
  s.rect(0x15171c, 172, -44, 134, 4).rect(hx('#4a4c84'), 172, -43, 134, 2);
  for (let i = 0; i < 17; i++)
    s.rect(hx(['#3a4080', '#4a5296', '#5660aa', '#424a8a'][(i >> 1) % 4]), 176 + i, -41, 1, 133 - (i % 3));
  badge(s, 40, 8, 0.8);
  // yatak başı + yastık
  const b = relight(
    full((c) => {
      c.poly(
        WOOD,
        [
          [8, 96],
          [310, 96],
          [310, 250],
          [8, 250],
        ],
        (_, y) => (y < 100 ? 5 : 3),
      );
      for (const x of [60, 104, 186, 230])
        c.line('#1c1320', [
          [x, 102],
          [x, 248],
        ]);
      const p = c.poly(
        LINEN,
        [
          [190, 126],
          [214, 112],
          [262, 112],
          [286, 128],
          [290, 176],
          [292, 250],
          [180, 250],
        ],
        (x, y) => toneOf((x - 236) / 60, (y - 140) / 40),
        {},
        true,
      );
      c.crease(p, -1, [
        [236, 118],
        [246, 136],
        [240, 156],
      ]);
    }),
    { amb: [0.62, 0.66, 0.98] },
  );
  s.blit(b, 0, 0);
  return s.px;
});
const cape = lazy(() =>
  fullInk((c) => {
    // arka: başın iki yanında kabaran yorgan
    const id = c.poly(
      DUVET,
      [
        [100, 96],
        [82, 100],
        [58, 116],
        [40, 142],
        [24, 176],
        [6, 210],
        [-6, 250],
        [294, 250],
        [282, 210],
        [264, 176],
        [248, 142],
        [230, 116],
        [206, 100],
        [188, 96],
        [168, 108],
        [144, 113],
        [120, 108],
      ],
      (x, y) => toneOf((x - 134) / 112, (y - 138) / 50),
      { cast: [0, 3] },
      true,
    );
    const lip = c.poly(
      DUVET_IN,
      [
        [98, 95],
        [110, 98],
        [128, 107],
        [144, 110],
        [160, 107],
        [178, 98],
        [190, 95],
        [186, 108],
        [166, 120],
        [150, 136],
        [147, 176],
        [154, 250],
        [134, 250],
        [136, 176],
        [138, 138],
        [122, 121],
        [102, 108],
      ],
      (x) => (x < 140 ? 4 : 3),
      { cast: [2, 3] },
      true,
    );
    c.crease(lip, -1, [
      [112, 106],
      [130, 116],
      [142, 134],
    ]).crease(lip, -1, [
      [176, 106],
      [160, 114],
      [148, 130],
    ]);
    for (const [q, d] of [
      [
        [
          [60, 172],
          [44, 206],
          [40, 246],
        ],
        -1,
      ],
      [
        [
          [98, 168],
          [92, 206],
          [104, 246],
        ],
        -1,
      ],
      [
        [
          [226, 170],
          [244, 206],
          [246, 246],
        ],
        -1,
      ],
      [
        [
          [188, 166],
          [196, 204],
          [184, 246],
        ],
        -1,
      ],
      [
        [
          [92, 104],
          [72, 124],
          [66, 160],
        ],
        -1,
      ],
      [
        [
          [110, 116],
          [98, 136],
          [96, 162],
        ],
        -1,
      ],
      [
        [
          [126, 126],
          [120, 144],
          [124, 162],
        ],
        1,
      ],
      [
        [
          [82, 108],
          [62, 130],
          [56, 160],
        ],
        1,
      ],
      [
        [
          [196, 104],
          [214, 124],
          [222, 160],
        ],
        -1,
      ],
      [
        [
          [178, 116],
          [190, 138],
          [190, 162],
        ],
        -1,
      ],
      [
        [
          [164, 128],
          [166, 146],
          [160, 162],
        ],
        -1,
      ],
      [
        [
          [204, 108],
          [226, 132],
          [234, 160],
        ],
        1,
      ],
    ] as [Pt[], number][])
      c.crease(id, d, q).crease(
        id,
        d,
        q.map(([a, e]): Pt => [a + 1, e]),
      );
  }),
);

// ================================================================ sahne
export function homeScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    cat = id === 'pinar',
    H = (): Hand => ({ skin: who.skin(), slim: who.slim, nail: who.nail }),
    cache = new Map<string, Bitmap>(),
    get = (k: string, f: () => Bitmap) => {
      let b = cache.get(k);
      if (!b) cache.set(k, (b = f()));
      return b;
    },
    [fx, fy] = who.face,
    // baş kutusu (iki kat piksel): çene altı ve yanlardaki eşya dışarıda
    CHIN = fy + 40,
    HALF = who.half,
    head = (k: 1 | 2, shut: boolean) =>
      get(`h${k}${shut}`, () => {
        const b = who.bust(k, shut),
          q = k / 2,
          x0 = Math.round((fx - HALF) * q);
        return crop(
          b,
          x0,
          0,
          HALF * k,
          Math.round(CHIN * q),
          (x, y) => Math.abs(x / q - fx) <= HALF - Math.max(0, y / q - fy - 12) * 0.5,
        );
      });
  const lying = (k: 1 | 2, shut: boolean, l: string, L: Light) =>
    get(`l${k}${shut}${l}`, () => who.light(turnCW(head(k, shut)), L));
  const catBmp = (p: CatShape, k: 1 | 2, l: string, L: Light) =>
    get(`c${p}${k}${l}`, () =>
      inked(
        relight(
          fine(() => bigCat(p), { k, ink: 2 }),
          L,
        ),
      ),
    );
  // B planının ışığı: telefon, sol alttan; baş dokusunda kaynak çenenin dibinde
  const PHONE_L: Light = {
      amb: [0.34, 0.4, 0.76],
      key: { x: -6, y: 58, r: 118, col: [0.98, 1.04, 1.12], k: 0.92 },
      rim: { dx: -1, dy: 0, col: '#d8f4ff', k: 0.7, n: 2 },
      back: '#8f9cf0',
    },
    OFF_L: Light = { amb: [0.42, 0.46, 0.78] },
    bLight = (on: boolean): Light =>
      on
        ? { amb: [0.36, 0.4, 0.7], key: { x: 92, y: 96, r: 170, col: [0.72, 0.96, 1.16], k: 0.9 } }
        : { amb: [0.38, 0.42, 0.7] };
  const planB = (on: boolean) =>
      get(`B${on}`, () => {
        const s = new Stage();
        s.blit(relight(bedB(), bLight(on)), 0, 0);
        return s.bmp();
      }),
    duvB = (on: boolean) =>
      get(`D${on}`, () => {
        const L = bLight(on);
        return inked(relight(duvetB(COVER[id] ? COVER[id]! * 2 : 0), { ...L, amb: [0.5, 0.52, 0.8] }));
      }),
    phone = (on: boolean) =>
      get(`P${on}`, () =>
        inked(
          relight(
            phoneB(H(), on),
            on
              ? { amb: [0.5, 0.55, 0.86], key: { x: 96, y: 96, r: 62, col: [0.9, 1.14, 1.3], k: 0.8 } }
              : { amb: [0.4, 0.44, 0.72] },
          ),
        ),
      );
  const HAND_L: Light = {
    amb: [0.62, 0.66, 0.96],
    key: { x: 84, y: 92, r: 110, col: [0.94, 1.06, 1.18], k: 0.75 },
  };
  const armAt = (i: number) =>
      get(`a${i}`, () => {
        const [, x, y, a, q] = REACH[i];
        return inked(relight(arm(H(), [x, y], a, q), HAND_L));
      }),
    slapArm = () => get('as', () => inked(relight(arm(H(), [88, 57], 3.18, 1, false), HAND_L))),
    fingers = () => get('fs', () => inked(relight(drape(H(), 58, 62), HAND_L)));
  const C_L: Light = {
      amb: [0.66, 0.68, 0.98],
      key: { x: 47, y: 118, r: 92, col: [0.92, 1.02, 1.16], k: 0.7 },
      rim: { dx: 1, dy: 0, col: '#ffb38a', k: 0.9, n: 2 },
    },
    capeC = () =>
      get('cape', () =>
        inked(
          relight(cape(), {
            amb: [0.72, 0.72, 1],
            key: { x: 144, y: 132, r: 70, col: [0.94, 1.06, 1.24], k: 0.6 },
            rim: { dx: 1, dy: -1, col: '#ffc9a0', k: 0.45, n: 1 },
          }),
        ),
      ),
    headC = (shut: boolean) => get(`hc${shut}`, () => who.light(head(2, shut), C_L));

  const awake = AWAKE.has(id),
    headA = () =>
      lying(1, !awake, 'A', {
        amb: [0.56, 0.6, 0.9],
        rim: { dx: 0, dy: -1, col: '#8fa4e8', k: 0.4, n: 1 },
      }),
    clock = () => get('ck', () => inked(relight(clockBody(), { amb: [0.74, 0.8, 1.05] }))),
    catA = (p: CatShape, lit: boolean) =>
      cat &&
      catBmp(
        p,
        1,
        `A${lit}`,
        lit
          ? { amb: [0.62, 0.7, 1.04], rim: { dx: 0, dy: 1, col: '#9fdcff', k: 0.4, n: 1 } }
          : { amb: [0.56, 0.58, 0.9] },
      );
  const drawA = (s: Stage, t: number, calm: boolean) => {
    const ringing = t >= HOME_T.ring && t < HOME_T.slap,
      hit = t >= HOME_T.slap,
      // 2,5 Hz yanıp sönme (WCAG 2.3.1 sınırının altında)
      lit = ringing ? calm || Math.floor((t - HOME_T.ring) * 5) % 2 === 0 : hit,
      sh = ringing && !calm ? (Math.floor(t * 24) % 2 ? 1 : -1) : 0,
      sq = hit && t < HOME_T.slap + 0.12 ? 2 : 0;
    s.copy(roomA());
    s.blit(bedBack(), 0, 0);
    const br = ringing || hit ? 0 : Math.round((Math.sin(t * 3) + 1) / 2);
    s.blit(headA(), 202 - (COVER[id] ?? 0), 90 - 23 - 4 + (ringing && !awake ? -Math.floor(t * 12) % 2 : 0));
    s.blit(
      get(`dv${br}${lit}`, () => duvetA(br, lit)),
      0,
      0,
    );
    if (cat) {
      const p: CatShape = t < HOME_T.ring + 0.35 ? (br ? 'breath' : 'curl') : 'look';
      s.blit(catA(p, lit) as Bitmap, 44, 13 - (p === 'look' ? 0 : br));
    }
    let k = -1;
    REACH.forEach((r, i) => {
      if (t >= r[0]) k = i;
    });
    s.blit(
      get(`st${lit}`, () => stand(id, lit)),
      0,
      0,
    );
    if (lit) s.glow(CYAN, 70, 126, 96, 22, 0.3, 4);
    if (!hit && k >= 0) s.blit(armAt(k), 0, 0);
    if (hit) s.blit(slapArm(), 0, sq);
    s.blit(clock(), sh, sq);
    screen(s, sh, sq, lit, '05:40');
    if (hit) s.blit(fingers(), 0, sq);
    if (ringing) {
      // ses çizgileri: iki yanda üçer yay, saatle birlikte titrer
      const c = hx('#ffe08a');
      for (const d of [-1, 1])
        for (let i = 0; i < 2; i++) {
          const X = d < 0 ? 10 - i * 6 : 134 + i * 6,
            g = (Math.floor(t * 10) + i) % 2;
          for (let v = -9 - i * 3; v <= 9 + i * 3; v++)
            s.rect(c, X + d * (g + 3 - Math.round((v * v) / (26 + i * 16))), 90 + v, 2, 1);
        }
    } else if (hit && t < HOME_T.slap + 0.2) {
      const c = hx('#ffffff');
      for (const [a, b, d, e] of [
        [46, 52, 36, 42],
        [70, 44, 68, 32],
        [100, 46, 106, 35],
        [124, 54, 135, 47],
      ])
        s.line(c, [a, b], [d, e]).line(c, [a + 1, b], [d + 1, e]);
    } else if (!awake && t < HOME_T.ring + 0.1) zzz(s, t);
    s.vignette(hx('#070818'), 0.5);
  };
  const zzz = (s: Stage, t: number) => {
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.7 + i / 3) % 1,
        n = 4 + Math.round(k * 5),
        x = 214 + k * 16 + i * 2,
        y = 56 - k * 30,
        c = hx('#d6d0ff'),
        q = 1 - k * 0.75;
      s.rect(c, x, y, n, 2, q).rect(c, x, y + n, n, 2, q);
      for (let j = 0; j < n - 2; j++) s.rect(c, x + n - 2 - j, y + 2 + j, 2, 1, q);
    }
  };
  const drawB = (s: Stage, t: number, ev: boolean) => {
    const on = ev || t > 0.35,
      open = ev ? t % 3.4 > 0.16 : (t > 1.05 && t < 1.35) || (t > 1.5 && t % 2.6 > 0.14),
      br = Math.round(Math.sin(t * 2.2) * 0.8);
    s.copy(planB(on).px);
    if (ev) {
      // 23:50: komodin saati arkada
      s.rect(0x15171c, 210, 25, 96, 6)
        .rect(hx('#4a3a5c'), 210, 26, 96, 2)
        .rect(hx('#33284a'), 210, 28, 96, 2);
      s.rect(0x15171c, 218, -2, 66, 27)
        .rect(hx('#29304c'), 219, -1, 64, 25)
        .rect(hx('#56618a'), 219, 23, 64, 1);
      s.rect(hx('#1c3258'), 223, 2, 56, 18);
      clockText(s, '23:50', 228, 5, 8, 12, 2, hx('#8fdcff'));
    }
    const jolt = !ev && t > 1.05 && t < 1.2 ? -2 : 0;
    s.blit(lying(2, !open, `B${on}`, on ? PHONE_L : OFF_L), 104, 80 - HALF + jolt);
    if (cat) {
      const p: CatShape = ev ? (br > 0 ? 'breath' : 'curl') : 'look';
      s.blit(duvB(on), 0, br);
      s.blit(
        catBmp(p, 2, 'B', {
          amb: [0.56, 0.6, 0.92],
          key: { x: 96, y: 96, r: 90, col: [0.84, 1.08, 1.24], k: 0.8 },
        }),
        -24,
        -9 + br,
      );
    } else s.blit(duvB(on), 0, br);
    const tap = ev ? Math.round(Math.max(0, Math.sin(t * 5)) * 1) : 0,
      rise = ev ? 0 : Math.round((1 - span(t, 0.1, 0.4)) * 46);
    if (on) s.glow(CYAN, 100, 92, 66, 56, 0.2, 4);
    s.blit(phone(on), tap, rise + br);
    s.vignette(hx('#070818'), 0.5);
  };
  const drawC = (s: Stage, t: number) => {
    // dalar: baş 1,6 sn'de öne düşer, gözler kapanır; irkilip kalkar
    const q = t % 4.6,
      drop = q < 1.4 ? 0 : q < 3 ? ease((q - 1.4) / 1.6) : q < 3.12 ? 0.3 : 0,
      shut = (q > 1.7 && q < 3) || (q > 0.7 && q < 0.82),
      up = t < 0.25 ? Math.round((1 - ease(t / 0.25)) * 14) : 0,
      jerk = q > 3 && q < 3.14 ? -2 : 0;
    s.copy(roomC());
    s.blit(headC(shut), 144 - HALF, (cat ? 4 : 6) + (COVER[id] ? 18 : 0) + Math.round(drop * 6) + jerk + up);
    s.blit(capeC(), 0, up + (jerk ? -1 : 0) + (cat ? 9 : 0));
    if (cat) {
      const p: CatShape =
        q > 3 && q < 3.8
          ? 'sit'
          : Math.floor(t * 1.4) % 3 === 0
            ? 'sitTail'
            : q > 2 && q < 2.2
              ? 'sitBlink'
              : 'sit';
      s.blit(
        catBmp(p, 2, 'C', { amb: [0.74, 0.74, 0.98], rim: { dx: 1, dy: 0, col: '#ffc9a0', k: 0.5, n: 1 } }),
        178,
        84,
      );
    }
    s.vignette(hx('#0a0c22'), 0.45);
  };
  return {
    first: (o) => (o.ev ? 1e9 : who.small.length + 6),
    warm: [
      // sabah: önce A (açılışta görünür), sonra B ve C
      ...who.small.map((f) => (o: SceneOpts) => !o.ev && f()),
      ...[
        () => roomA(),
        () => bedBack(),
        () => get('dv0false', () => duvetA(0, false)),
        () => get('stfalse', () => stand(id, false)),
        () => catA('curl', false) && clock(),
        () => headA(),
        () => get('dv0true', () => duvetA(0, true)),
        () => get('sttrue', () => stand(id, true)),
        () => get('dv1false', () => duvetA(1, false)),
        ...REACH.map((_, i) => () => armAt(i)),
        () => slapArm(),
        () => fingers(),
        () => planB(false),
        () => duvB(false),
        () => phone(false),
      ].map((f) => (o: SceneOpts) => !o.ev && f()),
      ...who.warm,
      () => head(2, true),
      () => head(2, false),
      () => planB(true),
      () => duvB(true),
      () => phone(true),
      () => lying(2, false, 'Btrue', PHONE_L),
      () => lying(2, true, 'Btrue', PHONE_L),
      ...[() => roomC(), () => capeC(), () => headC(false), () => headC(true)].map(
        (f) => (o: SceneOpts) => !o.ev && f(),
      ),
    ],
    draw(s, t, o) {
      if (o.ev) return drawB(s, t, true);
      const { face, up } = HOME_T;
      if (t < face) drawA(s, t, !!o.calm);
      else if (t < up) drawB(s, t - face, false);
      else drawC(s, t - up);
      // plan geçişi göz kırpma gibi: iki kapak iner, kalkar (arada hep ince bir aralık kalır)
      for (const c of [face, up]) {
        const d = Math.abs(t - c);
        if (d < 0.13) {
          s.lids(1 - d / 0.13);
        }
      }
    },
  };
}
