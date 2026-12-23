/**
 * OF!İŞ balon logosu, piksel hâli (Cenk 2026-12-23: L1 "Balon" seçildi). Boyalı balonun küçültmesi değil, iki boyda elle
 * piksel: `sign` lobideki ışıklı tabela (büyük harf 14 px), `park` büyük boy (büyük harf 19 px; eski açılış parkı, bugün yalnız ikon şeridi). Kimlik aynı:
 * yuvarlak köşeli krem balon, sol altta kuyruk, kırmızı tok harfler, çatıyı kaldıran siyah ünlem ve İ noktası.
 *
 * Saf: Phaser ve DOM yok. Çıktı rol haritasıdır (`Role`), rengi kullanan verir (`art/lobby-art.ts` ışıklı kutu,
 * `ui/openingArt.ts openingLogo`). 1 px dış çizgi, ışık sol üst (harfin üst kenarı açık, sağ altı koyu).
 */
export type LogoSize = 'sign' | 'park';
/** `halo`: ünlemin bölmesi (balonun parçası; tabelada ampulü ayrı titrer), `rim`/`haloRim`: dış çizginin hemen içi */
export const ROLE = {
  none: 0,
  out: 1,
  side: 2,
  fill: 3,
  rim: 4,
  halo: 5,
  red: 6,
  hi: 7,
  dark: 8,
  bang: 9,
  haloRim: 10,
} as const;
export type Role = (typeof ROLE)[keyof typeof ROLE];

interface Glyph {
  /** sol sütun ve ilk satır (büyük harf tavanına göre) */
  x: number;
  y: number;
  rows: readonly string[];
}
interface Spec {
  w: number;
  h: number;
  /** balon gövdesi (dış çizgi hariç) ve köşe girintileri (üstten alta) */
  body: { x: number; y: number; w: number; h: number };
  round: readonly number[];
  /** "OF!" karesinde gövdenin sağ sınırı (ünlemden sonra biter) */
  shortW: number;
  /** kuyruk: gövdenin altındaki satırlar [ilk sütun, genişlik] */
  tail: readonly (readonly [number, number])[];
  /** harf tavanı satırı */
  cap: number;
  /** harf gölgesi (sağ alt) ve balonun kalın kenarı */
  shade: number;
  side: number;
  /** ünlem ve İ noktasının çevresindeki boşluk (çatı bu kadar kalkar) */
  air: number;
  /** ünlemin üstündeki boşluk (tabelada 1: çentikli telefonda üst düğmelere pay) */
  roof: number;
  O: Glyph;
  F: Glyph;
  bang: Glyph;
  dot: Glyph;
  I: Glyph;
  S: Glyph;
  /** Ş'nin çengeli: kendi gölgesi 1 px ve kancanın içine düşmez (küçükte de seçilsin) */
  ced: Glyph;
}

const bar = (n: number, row: string) => Array.from({ length: n }, () => row);

const SPEC: Readonly<Record<LogoSize, Spec>> = {
  sign: {
    w: 72,
    h: 37,
    body: { x: 1, y: 6, w: 68, h: 23 },
    round: [4, 2, 1, 1],
    shortW: 41,
    tail: [
      [8, 8],
      [8, 7],
      [8, 5],
      [7, 4],
      [6, 3],
      [5, 2],
    ],
    cap: 9,
    shade: 1,
    side: 2,
    air: 2,
    roof: 1,
    O: {
      x: 4,
      y: 0,
      rows: [
        '...########...',
        '.############.',
        '.############.',
        '######..######',
        ...bar(6, '#####....#####'),
        '######..######',
        '.############.',
        '.############.',
        '...########...',
      ],
    },
    F: {
      x: 20,
      y: 0,
      rows: [
        ...bar(4, '###########'),
        ...bar(3, '#####......'),
        ...bar(3, '##########.'),
        ...bar(4, '#####......'),
      ],
    },
    bang: {
      x: 34,
      y: -7,
      rows: [
        '######.',
        ...bar(4, '#######'),
        ...bar(5, '.#####.'),
        ...bar(4, '.####..'),
        '.......',
        '.......',
        '..###..',
        '.#####.',
        '.#####.',
        '.#####.',
        '..###..',
      ],
    },
    dot: { x: 45, y: -6, rows: ['.###.', '#####', '#####', '.###.'] },
    I: { x: 45, y: 0, rows: bar(14, '#####') },
    S: {
      x: 53,
      y: 0,
      rows: [
        '..#########..',
        '.###########.',
        '#############',
        '####.....####',
        '####.........',
        '########.....',
        '.##########..',
        '..##########.',
        '.....########',
        '.........####',
        '####.....####',
        '#############',
        '.###########.',
        '..#########..',
      ],
    },
    ced: {
      x: 56,
      y: 14,
      rows: ['..###....', '..######.', '.....###.', '#######..'],
    },
  },
  park: {
    w: 88,
    h: 50,
    body: { x: 1, y: 8, w: 83, h: 32 },
    round: [6, 4, 2, 1, 1],
    shortW: 50,
    tail: [
      [11, 11],
      [11, 10],
      [11, 8],
      [11, 6],
      [10, 5],
      [9, 4],
      [7, 4],
    ],
    cap: 12,
    shade: 2,
    side: 2,
    air: 2,
    roof: 2,
    O: {
      x: 4,
      y: 0,
      rows: [
        '....#########....',
        '..#############..',
        '.###############.',
        '.###############.',
        '#######...#######',
        '######.....######',
        ...bar(7, '######.....######'),
        '######.....######',
        '#######...#######',
        '.###############.',
        '.###############.',
        '..#############..',
        '....#########....',
      ],
    },
    F: {
      x: 24,
      y: 0,
      rows: [
        ...bar(5, '#############'),
        ...bar(4, '######.......'),
        ...bar(4, '###########..'),
        ...bar(6, '######.......'),
      ],
    },
    bang: {
      x: 41,
      y: -9,
      rows: [
        '.#######.',
        ...bar(6, '#########'),
        ...bar(5, '.#######.'),
        ...bar(4, '.######..'),
        ...bar(3, '..#####..'),
        '.........',
        '.........',
        '.........',
        '..####...',
        '.######..',
        '.######..',
        '.######..',
        '.######..',
        '..####...',
      ],
    },
    dot: { x: 54, y: -8, rows: ['.####.', '######', '######', '######', '.####.'] },
    I: { x: 54, y: 0, rows: bar(19, '######') },
    S: {
      x: 64,
      y: 0,
      rows: [
        '...##########...',
        '.##############.',
        '################',
        '################',
        '######....######',
        '#####......#####',
        '#####......#####',
        '######..........',
        '##########......',
        '.#############..',
        '...#############',
        '.......#########',
        '#####......#####',
        '#####......#####',
        '######....######',
        '################',
        '################',
        '.##############.',
        '...##########...',
      ],
    },
    ced: {
      x: 68,
      y: 19,
      rows: ['..####.....', '..####.....', '..#######..', '......####.', '#########..', '.######....'],
    },
  },
};

export interface LogoArt {
  w: number;
  h: number;
  /** satır satır `Role` */
  role: Uint8Array;
  /** balon gövdesi (dış çizgi dahil, çıkıntı ve kuyruk hariç) */
  body: { x: number; y: number; w: number; h: number };
}

function build(size: LogoSize, short: boolean): LogoArt {
  const s = SPEC[size],
    { w, h } = s,
    n = w * h,
    set = () => new Uint8Array(n),
    at = (m: Uint8Array, x: number, y: number) => (x >= 0 && y >= 0 && x < w && y < h ? m[y * w + x] : 0),
    // 1 = dolu, 2 = harfin o sütundaki en üst pikseli (ışık yalnız dış üst kenarda, sayaçların içinde değil)
    stamp = (m: Uint8Array, g: Glyph) => {
      for (let i = 0; i < g.rows[0].length; i++) {
        let top = 2;
        g.rows.forEach((row, j) => {
          if (row[i] !== '#') return;
          m[(s.cap + g.y + j) * w + g.x + i] = top;
          top = 1;
        });
      }
    };
  const red = set(),
    bang = set(),
    dot = set(),
    ced = set();
  for (const g of short ? [s.O, s.F] : [s.O, s.F, s.I, s.S]) stamp(red, g);
  stamp(bang, s.bang);
  if (!short) {
    stamp(dot, s.dot);
    stamp(ced, s.ced);
  }
  // balonun içi: gövde + kuyruk + ünlem ve noktanın çevresi (çatı onlarla kalkar)
  const near = (m: Uint8Array, x: number, y: number, r: number, up = r) => {
    for (let j = -r; j <= up; j++)
      for (let i = -r; i <= r; i++) if (Math.abs(i) + Math.abs(j) < r * 2 && at(m, x + i, y + j)) return true;
    return false;
  };
  const { body: B } = s,
    bw = short ? s.shortW : B.w,
    inside = set();
  for (let j = 0; j < B.h; j++) {
    const k = s.round[Math.min(j, B.h - 1 - j)] ?? 0;
    for (let i = k; i < bw - k; i++) inside[(B.y + j) * w + B.x + i] = 1;
  }
  s.tail.forEach(([x, tw], j) => {
    for (let i = 0; i < tw; i++) inside[(B.y + B.h + j) * w + x + i] = 1;
  });
  const halo = set();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (near(bang, x, y, s.air, s.roof)) halo[i] = inside[i] = 1;
      else if (near(dot, x, y, s.air)) inside[i] = 1;
    }
  const role = set(),
    edge = (x: number, y: number) =>
      at(inside, x - 1, y) || at(inside, x + 1, y) || at(inside, x, y - 1) || at(inside, x, y + 1);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (inside[i]) {
        const rim =
          !at(inside, x - 1, y) || !at(inside, x + 1, y) || !at(inside, x, y - 1) || !at(inside, x, y + 1);
        role[i] = halo[i] ? (rim ? ROLE.haloRim : ROLE.halo) : rim ? ROLE.rim : ROLE.fill;
      } else if (edge(x, y)) role[i] = ROLE.out;
    }
  // kalın kenar: gövde + çizginin sağ alta kayığı
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (role[i]) continue;
      for (let k = 1; k <= s.side && !role[i]; k++) {
        const r = at(role, x - k, y - k);
        if (r && r !== ROLE.side) role[i] = ROLE.side;
      }
    }
  // harfler: önce sağ alt gölge, sonra yüz; yüzün üst kenarı ışık
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        f = red[i] || dot[i];
      if (bang[i]) role[i] = ROLE.bang;
      else if (f) role[i] = f === 2 ? ROLE.hi : ROLE.red;
      else if (ced[i]) role[i] = ROLE.red;
      else if (at(ced, x - 1, y - 1) && !at(ced, x, y + 1)) role[i] = ROLE.dark;
      else
        for (let k = 1; k <= s.shade; k++)
          if (at(red, x - k, y - k) || at(dot, x - k, y - k)) {
            // sayacın içinde gölge 1 px kalır: Ş ve F'nin boşlukları kapanmasın
            if (k === 1 || at(dot, x - k, y - k) || ![1, 2, 3].some((d) => at(red, x, y + d)))
              role[i] = ROLE.dark;
            break;
          }
    }
  return { w, h, role, body: { x: B.x - 1, y: B.y - 1, w: bw + 2, h: B.h + 2 } };
}

const cache = new Map<string, LogoArt>();
/** `text` 'OF!' → İŞ henüz çakılmamış: balon ünlemden sonra biter, sol üst köşe aynı yerde */
export function logoArt(size: LogoSize, text: 'OF!İŞ' | 'OF!' = 'OF!İŞ'): LogoArt {
  const key = `${size}|${text}`;
  let a = cache.get(key);
  if (!a) cache.set(key, (a = build(size, text === 'OF!')));
  return a;
}
