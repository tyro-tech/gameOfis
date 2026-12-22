/**
 * Açılış parkındaki Pınar'ın başı (Cenk 2026-12-22: "kapak resmindeki kız güzel"). Ölçü boyalı kapaktaki kız
 * (`docs/art/2026-12-03-opening-v3/loading-phone-b2.jpg`): oval yüz, alçak ve yarı kapalı badem göz, düz kısa kaş,
 * ortadan ayrık koyu saç, küçük topuz, pembe kulaklık. Yüz yalnız burada: oturan, koşan ve yakın plan aynı baştan,
 * her boyda yeniden çizilir (piksel büyütme yok). Küçük boyda göz piksel piksel (`stamp`), büyükte eğriyle.
 * Birim: yüz yarı genişliği 15, saç tepesi -20, çene 19; `K` birim başına piksel. Saf (DOM yok).
 */
import { type Cel, type Node, type Pt, tones, toneOf } from './cel';
import type { PinarPose } from './opening-v3';
import { F_CUSH, F_PINK, F_SKIN, HAIR } from './pinar-art';

const STEEL = tones('#565c70', '#7d8498', '#a7aec0', '#cfd5e2', '#eef1f7', '#ffffff');
export interface FaceOpt {
  eyes: PinarPose['eyes'] | 'fierce';
  look: PinarPose['look'];
  brows: PinarPose['brows'];
  mouth: PinarPose['mouth'];
  /** saç: 0 aşağı iner … 1 rüzgârda sağa savrulur */
  flow: number;
  /** savrulmanın evresi (kare) */
  phase: number;
  /** uçların rüzgâr kayması (px; yalnız `flow` 0) */
  sw?: number;
}
const LASH = '#1a0f1c',
  FOLD = '#c47a58';

const at =
  (x: number, y: number, K: number) =>
  (u: number, v: number): Pt => [x + u * K, y + v * K];

/** Arkaya inen ya da savrulan saç: gövdeden önce çizilir. */
export function hairBack(c: Cel, x: number, y: number, K: number, o: FaceOpt) {
  const H = at(x, y, K),
    sw = (o.sw ?? 0) / K;
  if (o.flow < 0.5) {
    const id = c.poly(
      HAIR,
      [
        H(-14, -8),
        H(-16.6, 8),
        H(-17 + sw * 0.2, 30),
        H(-15 + sw * 0.7, 50),
        H(-11 + sw, 60),
        H(-7 + sw, 53),
        H(8 + sw * 0.8, 53),
        H(12.4 + sw, 58),
        H(16 + sw * 0.7, 46),
        H(17 + sw * 0.2, 26),
        H(16.4, 8),
        H(15, -8),
      ],
      (X) => (X < x - 11 * K ? 3 : 2),
    );
    c.crease(id, 1, [H(-15, 14), H(-15.4 + sw * 0.3, 34), H(-13 + sw * 0.8, 52)]);
    return;
  }
  // koşu: tutamlar başın arkasından sağa, dalga dalga; uçlar incelir
  const f = o.flow,
    ph = o.phase * 1.7;
  const rows: [number, number, number, number, number][] = [
    // kök u, v, uzunluk, yön (derece), kalınlık: arkadan öne; kökler üst üste biner, yalnız uçlar ayrılır
    [2, 14, 36, 70, 6],
    [6, 12, 46, 52, 7],
    [8, -8, 46, 8, 6.4],
    [8, 8, 54, 36, 7.6],
    [8, -2, 54, 14, 7.6],
    [8, 4, 60, 24, 7.6],
    [-12, 14, 26, 82, 4.4],
  ];
  rows.forEach(([u, v, len, deg, r], i) => {
    const a = ((deg + (1 - f) * (88 - deg) * 0.8) * Math.PI) / 180,
      n: Node[] = [];
    for (let k = 0; k <= 7; k++) {
      const q = k / 7,
        w = Math.sin(q * 4.6 - ph + i * 1.3) * 4.4 * q,
        px = u + Math.cos(a) * len * q - Math.sin(a) * w,
        py = v + Math.sin(a) * len * q + Math.cos(a) * w;
      n.push([...H(px, py), Math.max(0.5, r * K * (1 - q ** 1.5 * 0.94))]);
    }
    const id = c.limb(HAIR, n, { edge: 'shade' });
    if (K > 1.1)
      for (const s of K > 1.5 ? [-0.6, -0.3, 0.1, 0.45] : [-0.45, 0.25])
        c.crease(
          id,
          s < -0.4 || s === 0.1 ? 1 : -1,
          n.slice(0, 7).map(([X, Y, R]) => [X + R * s * Math.sin(a), Y + R * s * Math.cos(a)] as Pt),
        );
  });
}

/** Küçük boy göz (7×5, üstte kıvrım): `l` kapak, `W/w` ak, `E/I/i` iris, `g` parıltı. */
const KEY: Record<string, string> = {
  l: LASH,
  c: FOLD,
  w: '#fffaf0',
  W: '#dccfd2',
  E: '#1d0d0b',
  I: '#5a2d17',
  i: '#94552b',
  g: '#ffffff',
  u: '#c98462',
};
function smallEye(kind: FaceOpt['eyes'], look: number): string[] {
  const row = (iris: string, base = '.wwwww.') => {
    const r = [...base];
    [...iris].forEach((q, i) => (r[2 + look + i] = q));
    return r.join('');
  };
  switch (kind) {
    case 'open':
      return ['.ccccc.', 'lllllll', row('EEE'), row('gEI'), '..iii..'];
    case 'half':
      return ['.ccccc.', '.......', 'lllllll', row('gEI'), '..iii..'];
    case 'up':
      return ['lllllll', row('gEE'), row('EEI'), '.wwwww.', '..uuu..'];
    case 'wide':
      return ['.lllll.', '.wwwww.', row('EE'), row('EI'), '..www..'];
    case 'squint':
      return ['.......', '.ccccc.', 'lllllll', row('EEI', '.l...l.'), '..uuu..'];
    case 'closed':
      return ['.......', '.ccccc.', '.......', 'l.....l', '.lllll.'];
    case 'fierce':
      return ['.......', '.......', 'lllllll', row('gEI'), '..iii..'];
  }
}
/** Büyük boy göz: düz kapak çizgisi, altı badem; iris kapağın altına yarı gömülü. `s`: -1 sol, 1 sağ göz. */
function bigEye(c: Cel, ex: number, ey: number, K: number, s: -1 | 1, o: FaceOpt) {
  const kind = o.eyes,
    open = { open: 4.2, half: 3.3, up: 4.4, wide: 6, squint: 1.7, closed: 0, fierce: 3.3 }[kind],
    tilt = kind === 'fierce' ? 0.1 : kind === 'squint' ? 0.1 : 0,
    hw = 5.4,
    ir = kind === 'wide' ? 2.2 : 3.1,
    iy = kind === 'up' ? 0.7 : kind === 'wide' ? 2.6 : 1.1,
    ix = o.look * 1.5;
  for (let Y = Math.floor(ey - 6 * K); Y <= ey + 8 * K; Y++)
    for (let X = Math.floor(ex - 8 * K); X <= ex + 8 * K; X++) {
      const U = (X + 0.5 - ex) / K,
        V = (Y + 0.5 - ey) / K,
        u = U / hw,
        out = u * s, // dışa doğru +
        base = -out * hw * tilt,
        yu = base - 0.8 * (1 - Math.min(1, u * u)) - (kind === 'wide' ? 1.4 * (1 - Math.min(1, u * u)) : 0),
        th = kind === 'wide' ? 0.8 : 1.35;
      if (kind === 'closed') {
        const yc = 2 + 1.3 * (1 - u * u);
        if (Math.abs(u) <= 1.05 && Math.abs(V - yc) < 0.6) c.px(LASH, X, Y);
        continue;
      }
      // kapak çizgisi + dışta kalkık kirpik ucu
      const lash =
        (Math.abs(u) <= 1 && V >= yu - th && V < yu + 0.12) ||
        (out > 0.9 && out < 1.34 && Math.abs(V - (yu - 0.5 - (out - 0.9) * 2.4)) < 0.75 * (1.42 - out) * 1.7);
      if (lash) {
        c.px(LASH, X, Y);
        continue;
      }
      if (Math.abs(u) < 0.96) {
        const yl = yu + open * (1 - Math.abs(u) ** 2.4) ** 0.62;
        if (V >= yu && V < yl) {
          const dx = U - ix,
            dy = V - iy,
            r = Math.hypot(dx, dy);
          let q = V < yu + 0.7 ? '#dccfd2' : '#fffaf0';
          if (r < ir) q = r > ir - 0.62 || r < 1.25 ? '#1d0d0b' : dy > 0.5 ? '#94552b' : '#5a2d17';
          if (r < ir && Math.hypot(dx + 1.2, dy - 0.1) < 0.86) q = '#ffffff';
          c.px(q, X, Y);
          continue;
        }
        if (V >= yl && V < yl + 0.55 && Math.abs(u) < 0.8) c.px('#d08a66', X, Y);
      }
      if (kind !== 'wide' && Math.abs(u) < 0.86 && Math.abs(V - (yu - 3.1)) < 0.34) c.px(FOLD, X, Y);
    }
}
/** kaş: düz, kısa, kalın */
function brow(c: Cel, H: (u: number, v: number) => Pt, K: number, s: -1 | 1, o: FaceOpt, id: number) {
  const lift = { '-1': 0.6, 0: 0, 1: -1.6, 2: -3, 3: s > 0 ? -2.4 : 0 }[o.brows] ?? 0,
    tilt = o.eyes === 'fierce' ? 1.5 : o.brows === -1 ? 1.4 : o.brows === 2 ? -1 : 0,
    v = -5.6 + lift,
    th = Math.max(1, Math.round(1.15 * K));
  const [x0, y0] = H(s * 3.8, v + tilt),
    [x1, y1] = H(s * 12.2, v - tilt * 0.35);
  for (let q = 0; q < th; q++)
    c.line(
      q === th - 1 && th > 1 ? '#2b1c26' : LASH,
      [
        [x0, y0 + q],
        [x1, y1 + q * 0.8],
      ],
      id,
    );
}
const MOUTH: Record<PinarPose['mouth'], string[]> = {
  flat: ['.rrr.', 'ddddd', '.....'],
  o: ['.ddd.', '.dmd.', '.ddd.'],
  tight: ['.....', 'ddddd', '..u..'],
  sigh: ['.....', 'ddddd', '.dmd.'],
};
const MKEY = { d: '#6a2430', r: '#d0737a', m: '#6a1420', u: '#d08a66' };

/** Baş, yüz, kulaklık, öne inen tutamlar. */
export function head(c: Cel, x: number, y: number, K: number, o: FaceOpt) {
  const H = at(x, y, K),
    big = K > 0.86,
    sw = (o.sw ?? 0) / K;
  // topuz: küçük, sarılı, bir uç kaçmış
  if (K > 1.1) c.poly(HAIR, [H(-3, -26), H(-6.6, -26.8), H(-8.6, -25.2), H(-6, -24), H(-3, -22.6)], () => 3);
  {
    const id = c.ball(HAIR, ...H(0, -24), 6.2 * K, 4.9 * K);
    c.crease(id, -1, [H(-4.8, -21.6), H(-1.6, -25), H(3, -25), H(4, -22.6)]);
    c.crease(id, 1, [H(-4.2, -24.4), H(-1.2, -27), H(1.6, -27.2)]);
    if (K > 1.5)
      c.crease(id, 1, [H(-3, -21.8), H(0, -24), H(3.4, -23.6)]).crease(id, -1, [
        H(-3.4, -23),
        H(0, -25.8),
        H(3.4, -25.8),
      ]);
  }
  c.ball(HAIR, ...H(0, -3), 16.8 * K, 16.8 * K);
  // yüz: oval, çene yumuşak
  const face = c.poly(
    F_SKIN,
    [
      H(-14.4, -6),
      H(-14.9, 2),
      H(-13.6, 8.4),
      H(-9.6, 14.6),
      H(-4, 18.6),
      H(0, 19.4),
      H(4, 18.6),
      H(9.6, 14.6),
      H(13.6, 8.4),
      H(14.9, 2),
      H(14.4, -6),
      H(9, -15),
      H(0, -17.4),
      H(-9, -15),
    ],
    (X, Y) => {
      const u = (X - x) / K,
        v = (Y - y) / K;
      if (u > 12.4 - Math.max(0, v - 5) * 0.62 || v > 17.6 || (v > 14 && u > 5.4)) return 2;
      return ((u + 3) / 5.4) ** 2 + ((v + 10.4) / 3) ** 2 < 1 ||
        ((u + 11.4) / 2.6) ** 2 + ((v - 5.4) / 4) ** 2 < 1
        ? 4
        : 3;
    },
    { cast: [0, Math.max(1, Math.round(2 * K))] },
    true,
  );
  // iki perde: ortadan ayrık, şakaktan yanağa iner
  const fold = (p: Pt[], dark: boolean) =>
    c.poly(
      HAIR,
      p,
      (X, Y) => Math.min(dark ? 3 : 4, toneOf(((X - x) / K / 20) * 0.95, ((Y - y) / K + 1) / 24)),
      { cast: [dark ? -1 : 1, Math.max(1, Math.round(1.4 * K))] },
      K > 1.2,
    );
  const A = fold(
      [
        H(0.6, -20),
        H(-7, -19),
        H(-13.6, -13.6),
        H(-16.8, -3),
        H(-17, 12),
        H(-15.8, 21),
        H(-14.2, 13),
        H(-14.2, 3),
        H(-11.8, -4.6),
        H(-7, -10.6),
        H(0.6, -16),
      ],
      false,
    ),
    B = fold(
      [
        H(0.6, -20),
        H(8, -19),
        H(14, -13.4),
        H(16.8, -3),
        H(17, 12),
        H(15.8, 21),
        H(14.4, 13),
        H(14.4, 3),
        H(12.2, -4.6),
        H(7.6, -10.6),
        H(0.6, -16),
      ],
      true,
    );
  c.crease(A, 1, [H(-3.6, -18), H(-10, -13), H(-14.6, -4)]).crease(B, 1, [H(6, -17.6), H(12, -11.6)]);
  c.crease(A, -1, [H(-0.6, -17.4), H(-8, -11.6), H(-13.4, -3), H(-15.8, 9)]);
  c.crease(B, -1, [H(2, -17.4), H(9, -11.6), H(14, -3), H(16, 9)]);
  if (K > 1.5) {
    for (const d of [0, 1, 2])
      c.crease(A, 1, [H(-4 - d, -16.6 + d), H(-10.6 - d * 0.5, -11 + d), H(-14 - d * 0.3, -3 + d)]);
    c.crease(A, -1, [H(-2, -18.6), H(-9.4, -14.6), H(-15.4, -5)]).crease(B, -1, [
      H(4, -18.8),
      H(11.4, -14),
      H(16, -4),
    ]);
    c.crease(B, 1, [H(4, -16.4), H(10, -12), H(14, -5)]);
  }
  // göz, kaş
  const ly = o.eyes === 'up' || o.eyes === 'wide' ? 0.4 : 1.2;
  if (big) {
    bigEye(c, ...H(-7.7, ly), K, -1, o);
    bigEye(c, ...H(7.7, ly), K, 1, o);
  } else {
    const [ax, ay] = H(-7.7, ly),
      [bx] = H(7.7, ly),
      rows = smallEye(o.eyes, o.look),
      X0 = Math.round(ax - 3.5),
      X1 = Math.round(bx - 3.5),
      Y0 = Math.round(ay) - 2;
    c.stamp(X0, Y0, rows, KEY).stamp(X1, Y0, rows, KEY);
  }
  brow(c, H, K, -1, o, face);
  brow(c, H, K, 1, o, face);
  // burun
  if (K > 1.5) {
    c.poly(F_SKIN, [H(0.6, 3), H(1.6, 5), H(3, 8.6), H(0.8, 9)], () => 2, { edge: 'none' });
    c.line('#ffe8c8', [H(-0.8, 4), H(-0.9, 7.6)]);
    c.line('#5a2a22', [H(-2.4, 9.2), H(-1.2, 10), H(1.2, 10), H(2.4, 9.2)]);
    if (K > 2.2) c.line('#5a2a22', [H(-1.4, 10.4), H(1.4, 10.4)]);
  } else {
    c.line('#d58d64', [H(1.2, 5), H(1.9, 7.4)]);
    c.line('#8c4a3a', big ? [H(-1.6, 9.4), H(1.8, 9.4)] : [H(-0.6, 8.8), H(1.2, 8.8)]);
  }
  // allık: basık leke + iki çapraz tarama
  for (const s of [-1, 1]) {
    for (let Y = Math.floor(y + 6 * K); Y < y + 12 * K; Y++)
      for (let X = Math.floor(x + (s * 10.6 - 4) * K); X < x + (s * 10.6 + 4) * K; X++) {
        const u = ((X + 0.5 - x) / K - s * 10.6) / 3.7,
          v = ((Y + 0.5 - y) / K - 8.6) / 1.7;
        if (u * u + v * v < 1) c.px('#f09a86', X, Y, face);
      }
    if (big)
      for (const d of [-1.3, 0.7])
        c.line('#dc6468', [H(s * 10.6 + d - 0.7, 9.8), H(s * 10.6 + d + 0.9, 7.4)], face);
  }
  // ağız: düz, dudak üstte
  if (big) {
    const w = o.mouth === 'tight' ? 3.6 : 4;
    if (o.mouth === 'o')
      c.ball(
        tones('#4a1018', '#6a1420', '#6a1420', '#8c2a34', '#8c2a34', '#8c2a34'),
        ...H(0, 14),
        2 * K,
        2.2 * K,
      );
    else {
      c.poly(
        tones('#a84a56', '#a84a56', '#b9565f', '#c9666c', '#de8a88', '#f2a0a4'),
        [H(-2.8, 13.8), H(-1.2, 12.7), H(0, 13.1), H(1.2, 12.7), H(2.8, 13.8), H(1.4, 15.1), H(-1.4, 15.1)],
        (_, Y) => (Y > y + 13.9 * K ? 4 : 2),
        { edge: 'none' },
      );
      for (let q = 0; q < Math.max(1, Math.round(0.62 * K)); q++)
        c.line(
          '#3a1420',
          [H(-w, 13.8), H(-1.4, 13.8), H(1.4, 13.8), H(w, 13.8)].map(([a, b]) => [a, b + q] as Pt),
        );
      c.line('#c98462', [H(-1.8, 16.4), H(1.8, 16.4)], face);
    }
  } else {
    const [mx, my] = H(0, 13.6);
    c.stamp(Math.round(mx - 2.5), Math.round(my) - 1, MOUTH[o.mouth], MKEY);
  }
  // kulaklık: bant, metal kol, iki yastık
  const band = (
    [
      [-16.8, -1, 1.5],
      [-17, -7, 1.7],
      [-13.4, -15.2, 1.9],
      [-6.6, -19.6, 2],
      [0, -20.8, 2],
      [6.6, -19.6, 2],
      [13.4, -15.2, 1.9],
      [17, -7, 1.7],
      [16.8, -1, 1.5],
    ] as Node[]
  ).map(([u, v, r]) => [...H(u, v), Math.max(1.15, r * K * 0.92)] as Node);
  c.limb(F_PINK, band);
  if (K > 1.5)
    for (const s of [-1, 1])
      c.limb(STEEL, [
        [...H(s * 16.9, -6), 1.2 * K],
        [...H(s * 17.2, 0), 1.2 * K],
      ]);
  c.ball(F_CUSH, ...H(15.4, 5.6), 2.4 * K, 6.6 * K);
  c.ball(F_PINK, ...H(18, 5.6), 3.5 * K, 7.2 * K);
  c.ball(F_CUSH, ...H(-15.4, 5.6), 2.4 * K, 6.6 * K);
  const pad = c.ball(F_PINK, ...H(-18, 5.6), 3.5 * K, 7.2 * K);
  if (K > 1.5)
    c.crease(pad, 1, [H(-20, 1.6), H(-20.4, 5), H(-20, 8)]).line('#ffffff', [H(-19.6, 0.6), H(-19.8, 2)]);
  // öne inen tutamlar
  const lock = (p: Pt[], mid: number) =>
    c.poly(HAIR, p, (X, Y) => toneOf((((X - x) / K - mid) / 5) * 0.95, (Y - y) / K / 80 - 0.25), {
      cast: [1, Math.max(1, Math.round(K))],
    });
  if (o.flow < 0.5) {
    const a = lock(
        [
          H(-19, 12.6),
          H(-13.4, 13),
          H(-13.4 + sw * 0.2, 28),
          H(-13 + sw * 0.6, 42),
          H(-15.4 + sw, 55),
          H(-18.4 + sw * 0.8, 43),
          H(-19.2 + sw * 0.3, 28),
        ],
        -16.4,
      ),
      b = lock(
        [
          H(13.6, 13),
          H(18.8, 12.6),
          H(19 + sw * 0.3, 28),
          H(17.8 + sw * 0.7, 42),
          H(16 + sw, 52),
          H(13.6 + sw * 0.6, 40),
          H(13.6 + sw * 0.2, 26),
        ],
        16,
      );
    c.crease(a, 1, [H(-17.4, 15), H(-17.4 + sw * 0.3, 30), H(-16.6 + sw * 0.8, 44)]);
    c.crease(b, 1, [H(15.6, 15), H(16 + sw * 0.4, 32)]);
    return;
  }
  // savrulan ön tutamlar: ikisi de sağa; yüzün önünden geçmez
  const ph = o.phase * 1.7;
  for (const [u, v, len, deg, r] of [
    [16, 12, 34, 48, 2.8],
    [17, 9, 40, 24, 2.2],
    [-16.4, 13, 24, 74, 2.8],
  ]) {
    const a = (deg * Math.PI) / 180,
      n: Node[] = [];
    for (let k = 0; k <= 7; k++) {
      const q = k / 7,
        w = Math.sin(q * 5 - ph + u) * 4 * q;
      n.push([
        ...H(u + Math.cos(a) * len * q - Math.sin(a) * w, v + Math.sin(a) * len * q + Math.cos(a) * w),
        Math.max(0.5, r * K * (1 - q ** 1.6 * 0.92)),
      ]);
    }
    const id = c.limb(HAIR, n);
    if (K > 1.1)
      c.crease(
        id,
        1,
        n.slice(0, 5).map(([X, Y]) => [X - 1, Y - 1] as Pt),
      );
  }
}
