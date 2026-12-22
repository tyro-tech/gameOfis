import type Phaser from 'phaser';
import { Cel, tones, toneOf, type Pt, type Tones } from './cel';

/**
 * BEDO AI v2 (Cenk 2026-12-22: "diğer bossları da çiz"; ölçüt Mute Bey v2, `art/mute-art.ts`): "yeni dijital çalışan",
 * insansı android. Kimlik aynı (story-bible): lacivert takım, mavi kurumsal kravat, yakada konuşma balonu rozeti;
 * kafa açıkça makine: saçsız metal kafatası, panel ek yerleri, koyu göz bandında ışık yarıkları, hoparlör ızgarası
 * ağız, kulak diskleri, halkalı boyun. Sakinken camgöbeği, öfkede (`…A`) kırmızı yanar: yüz aynı kalır (çatık göz ve
 * diş yok), bant titreyip dilim dilim bozulur, kulak diskleri uyarı yayar, duruş öne çöker (Cenk 2026-12-22). Özgün çizim, film/oyun robotu
 * benzetmesi yok. Komikliği görevden gelir: elinde hep "yazıyor…" balonu, saldırırken klavyeye basar, yükleniyor
 * halkası çevirir, maiyeti eğilerek buyur eder.
 *
 * Kareler 72×72, ayak tabanı y=66, çapa (36, 69) kare verisinde (`customPivot`): 56×56 atlas karesindeki (28, 53) ile
 * aynı dünya yeri (ayak çapanın 3 px üstünde). Sağa bakan 3/4 önden, çizim `art/cel.ts`, poz = iskelet (`Pose`):
 * - `bedo_0..7` yürüyüş: gövde inip kalkar, baş yerinde kalır (boyun halkaları açılıp kapanır);
 * - `bedoT_*` balonu açıkken konuşarak yürüyüş; `bedoA_*` öfkeli yürüyüş;
 * - `bedoL_*` göz lazeri: boyun uzar, bant açılır, baş öne fırlar; `bedoP_*` prompt: hologram klavye, Enter'a basar;
 * - `bedoR_*` halka (yalnız öfke): kapanır, dört yana açılır; `bedoC_*` bot çağırma: parmağında yükleniyor halkası;
 * - `bedoK_*` maiyet: kravatını düzeltir, eğilip buyur eder. `L`, `C`, `K`'nin öfkeli kopyası `…A`.
 * Saldırı kareleri fps ile değil saldırının kendi saatiyle seçilir (`BEDO_ATK`, `bedoFrame`): vuruş karesi uyarının
 * bittiği anda gelir. Göz yarıkları kare başına veri: `BEDO_EYES` (göz lazeri çizimi buradan okur).
 */
const SUIT = tones('#080b1c', '#111a38', '#1c2957', '#2c4180', '#4b6ab0', '#8fb0e6');
const SUIT_FAR = tones('#070916', '#0d142c', '#162044', '#223263', '#37508c', '#5674b4');
const LAPEL = tones('#060815', '#0f1733', '#17224a', '#22346a', '#3f5b9e', '#7f9fd9');
const PANTS = tones('#060815', '#0d132b', '#151e42', '#203060', '#354c88', '#5a79ba');
const PANTS_FAR = tones('#050712', '#0a0f22', '#101733', '#18244b', '#263a6c', '#3f5b9e');
const SHOE = tones('#05060b', '#0b0d16', '#151927', '#252c42', '#4a5680', '#b3c2e6');
const SHIRT = tones('#5a6488', '#8e9abb', '#bcc8de', '#e6ecf5', '#fbfbf7', '#ffffff');
const TIE = tones('#071a52', '#0d2f8f', '#1546c4', '#2b6bff', '#6f9dff', '#c8dcff');
const MASK = tones('#3b4461', '#7480a0', '#a3afc9', '#d0d9e6', '#f0f3f7', '#ffffff');
const SHELL = tones('#1f2438', '#30374f', '#4c5672', '#717d9b', '#a0adc6', '#e0e7f0');
const STEEL = tones('#1d2133', '#434b66', '#6f7996', '#a0abc3', '#d2d9e6', '#ffffff');
const DARK = tones('#07080f', '#0c0e19', '#141826', '#20263a', '#35405c', '#6a779a');
const CYAN = tones('#0a4562', '#1386b8', '#1fa9dc', '#2fd0ff', '#8fe8ff', '#e8fcff');
const SHADOW = tones('#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420');
/** ışık rengi: sakin camgöbeği, öfke kırmızı (`hi` çekirdek, `c` ana, `d` koyu, `k` sönük) */
const LIT = {
  calm: { hi: '#e8fcff', p: '#8fe8ff', c: '#2fd0ff', d: '#1386b8', k: '#0d3a52' },
  rage: { hi: '#fff0ea', p: '#ff9a9a', c: '#ff3b4e', d: '#b01636', k: '#4a0c1e' },
};

type Lit = (typeof LIT)['calm'];

/** Kare boyu, ayak tabanı satırı, çapa satırı (56×56 atlasında ayak 50, çapa 53). */
export const BEDO_SIZE = 72,
  BEDO_FOOT = 66,
  BEDO_PIVOT = 69;

type Eyes = 'calm' | 'wide' | 'off' | 'happy' | 'rage' | 'charge' | 'blast';
type Mouth = 'shut' | 'low' | 'talk' | 'loud' | 'open';
type Hand = 'fist' | 'open' | 'claw' | 'point' | 'palm' | 'none';
interface Arm {
  /** omza göre dirsek ve bilek */
  el: Pt;
  ha: Pt;
  hand?: Hand;
  /** el yönü (radyan); yoksa ön kolun yönü */
  dir?: number;
}
interface Pose {
  /** gövdenin kayması (ağırlık), omuzların öne eğimi, omuz çökmesi (+ ezilme, − uzama) */
  x?: number;
  y?: number;
  lean?: number;
  sq?: number;
  /** ceket eteğinin gecikmesi (x açılma, y) */
  hem?: Pt;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  /** başın yeri: gövdeden bağımsız kayma; boyun aradaki farkı halkalarla kapatır */
  head?: Pt;
  eyes?: Eyes;
  /** kaş plakası: + kalkık (hiç çatılmaz) */
  brow?: number;
  mouth?: Mouth;
  /** ağız çubuklarının evresi */
  beat?: number;
  /** alt çene düşmesi (px) */
  jaw?: number;
  tie?: Pt;
  near: Arm;
  far: Arm;
  /** rozetteki yanan nokta (0–2; −1 hiçbiri, 3 hepsi) */
  dot?: number;
  rage?: boolean;
  /** yakın kol gövdenin arkasında; uzak kol gövdenin önünde */
  nearBack?: boolean;
  farFront?: boolean;
  under?: (c: Cel, at: At) => unknown;
  /** kollardan önce, gövde ve başın önünde */
  mid?: (c: Cel, at: At) => unknown;
  after?: (c: Cel, at: At) => unknown;
}
interface At {
  /** karenin ışık rengi (öfkede kırmızı) */
  L: Lit;
  near: Pt;
  far: Pt;
  head: Pt;
}

const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const lit = (o: { rage?: boolean }) => (o.rage ? LIT.rage : LIT.calm);

// ---------- parçalar ----------
/** Bacak: ütülü pantolon, parlak siyah ayakkabı; `lift` ayağı yerden kaldırır. */
function leg(c: Cel, ramp: Tones, hip: Pt, foot: Pt) {
  const [fx, lift] = foot,
    y = BEDO_FOOT - lift,
    kn: Pt = [(hip[0] + fx) / 2 + (lift > 0 ? 1.6 : 0.4), (hip[1] + y - 4) / 2 - lift * 0.2];
  const id = c.limb(ramp, [
    [hip[0], hip[1], 5],
    [kn[0], kn[1], 4.2],
    [fx - 0.2, y - 3.6, 3.6],
  ]);
  // ütü çizgisi + paça kırığı
  c.crease(id, 1, [
    [kn[0] - 1, kn[1] - 2],
    [fx - 1, y - 6],
  ]);
  c.crease(id, -1, [
    [fx - 3, y - 4],
    [fx + 1, y - 5],
    [fx + 3, y - 4],
  ]);
  c.fill(SHOE, [fx - 5, y - 4, fx + 9, y], (px, py) => {
    const nx = (px - fx - 1.8) / 6.4,
      ny = (py - y - 0.6) / 3.8;
    return nx * nx + ny * ny <= 1 && py < y + 1 ? toneOf(nx * 0.8, ny * 0.9 + 0.1) : 0;
  });
  c.line('#05060b', [
    [fx - 4, y],
    [fx + 7, y],
  ]);
  c.px('#b3c2e6', fx + 3, y - 2).px('#7384b4', fx + 4, y - 2);
}

/** Omuz → dirsek → bilek (ceket kolu), gömlek manşeti, metal el. */
function arm(c: Cel, s: Pt, a: Arm, far = false): Pt {
  const el = add(s, a.el),
    ha = add(s, a.ha),
    k = far ? 0.88 : 1,
    ramp = far ? SUIT_FAR : SUIT,
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    ux = (ha[0] - el[0]) / d,
    uy = (ha[1] - el[1]) / d,
    wr: Pt = [ha[0] - ux * 3.4, ha[1] - uy * 3.4];
  // manşet + el önce: kol ağzı üstüne biner
  hand(c, ha, a.dir ?? Math.atan2(uy, ux), a.hand ?? 'fist', k);
  c.limb(SHIRT, [
    [wr[0], wr[1], 3.3 * k],
    [wr[0] - ux, wr[1] - uy, 3.3 * k],
  ]);
  const id = c.limb(
    ramp,
    [
      [s[0], s[1], 5.8 * k],
      [el[0], el[1], 4.7 * k],
      [wr[0] - ux * 1.6, wr[1] - uy * 1.6, 4.1 * k],
    ],
    { cast: far ? undefined : [1, 2] },
  );
  // dirsek kırışığı
  c.crease(id, -1, [
    [el[0] - uy * 3, el[1] + ux * 3],
    [el[0] + uy * 1.5, el[1] - ux * 1.5],
  ]);
  c.crease(id, 1, [
    [el[0] - uy * 3 + ux, el[1] + ux * 3 + uy],
    [el[0] + ux, el[1] + uy],
  ]);
  return ha;
}

/** Metal el: boğumlu parmaklar; `dir` parmakların yönü. */
function hand(c: Cel, h: Pt, dir: number, kind: Hand, k = 1) {
  if (kind === 'none') return;
  const ux = Math.cos(dir),
    uy = Math.sin(dir),
    finger = (a: number, l: number, r = 1.15, hook = 0) => {
      const x = Math.cos(dir + a),
        y = Math.sin(dir + a),
        m: Pt = [h[0] + x * l * 0.6, h[1] + y * l * 0.6],
        e: Pt = [m[0] + Math.cos(dir + a + hook) * l * 0.42, m[1] + Math.sin(dir + a + hook) * l * 0.42];
      c.limb(
        STEEL,
        [
          [h[0] + x, h[1] + y, r + 0.25],
          [m[0], m[1], r],
          [e[0], e[1], r * 0.9],
        ],
        { edge: 'shade' },
      );
      c.px('#434b66', m[0], m[1]);
    };
  if (kind === 'open' || kind === 'claw') {
    const hook = kind === 'claw' ? 0.9 : 0;
    for (const [a, l] of [
      [-0.62, 5.6],
      [-0.2, 6.8],
      [0.22, 6.6],
      [0.62, 5.4],
    ])
      finger(a, l * k, 1.1, hook);
    finger(-1.35, 4.6 * k, 1.2, hook);
    c.ball(STEEL, h[0], h[1], 3.1 * k, 3.1 * k, { edge: 'none' });
    return;
  }
  if (kind === 'palm') {
    // avuç yukarı: dört parmak öne, başparmak yukarı
    c.limb(STEEL, [
      [h[0] - 1.5, h[1] + 0.6, 2.3],
      [h[0] + 2, h[1] + 0.8, 2],
      [h[0] + 5.4, h[1] - 0.6, 1.3],
    ]);
    c.limb(STEEL, [
      [h[0] - 1.6, h[1] - 0.6, 1.3],
      [h[0] - 2.4, h[1] - 3, 1],
    ]);
    c.px('#434b66', h[0] + 3, h[1] + 1).px('#434b66', h[0] + 1, h[1] + 2);
    return;
  }
  c.ball(STEEL, h[0], h[1], 3.3 * k, 3.1 * k);
  if (kind === 'point') {
    c.limb(STEEL, [
      [h[0] + ux * 2, h[1] + uy * 2, 1.4],
      [h[0] + ux * 5, h[1] + uy * 5, 1.25],
      [h[0] + ux * 7.6, h[1] + uy * 7.6, 1.1],
    ]);
    c.px('#434b66', h[0] + ux * 5, h[1] + uy * 5);
  }
  // boğumlar
  const px = -uy,
    py = ux;
  for (const t of [-1.4, 0.2, 1.8]) c.px('#434b66', h[0] + ux * 1.4 + px * t, h[1] + uy * 1.4 + py * t);
}

/** Konuşma balonu: köşeleri yuvarlak kutu + aşağı kuyruk, üç "yazıyor…" noktası (`dot` yanan; 3 hepsi). */
function bubble(c: Cel, x: number, y: number, w: number, h: number, dot: number, tail = -1, ramp = CYAN) {
  const X = Math.round(x - w / 2),
    Y = Math.round(y - h / 2);
  c.fill(ramp, [X, Y, X + w, Y + h + 4], (a, b) => {
    const cx = Math.min(a - X, X + w - a),
      cy = Math.min(b - Y, Y + h - b);
    if (cx > 0 && cy > 0 && !(cx < 1 && cy < 1))
      return b < Y + 1 ? 5 : a < X + 1 || b < Y + 2 ? 4 : b > Y + h - 1 || a > X + w - 1 ? 2 : 3;
    // kuyruk: tutan ele iner
    const t = b - (Y + h),
      tx = X + w / 2 + tail * 1.5;
    return t > 0 && t < 3 && a > tx - 2 + (tail > 0 ? t : 0) && a < tx + 2 - (tail > 0 ? 0 : t) ? 2 : 0;
  });
  const s = w > 9 ? 2 : 1,
    gap = w > 15 ? 5 : w > 9 ? 3 : 2,
    x0 = X + Math.round((w - (gap * 2 + s)) / 2),
    y0 = Y + Math.round((h - s) / 2);
  for (let i = 0; i < 3; i++) {
    const on = i === dot || dot === 3 || (dot > 3 && i <= dot - 4);
    c.box(on ? '#ffffff' : '#0b2a4a', x0 + i * gap, y0 - (i === dot ? 1 : 0), s, s);
  }
}

/** Gövde: ters üçgen ceket (vatka, bel, etek), gömlek, kravat, klapalar, rozet. */
function torso(c: Cel, o: Pose, T: (x: number, y: number) => Pt) {
  const [hx, hy] = o.hem ?? [0, 0],
    at = (x: number, y: number): Pt => {
      const p = T(x, y),
        k = Math.max(0, (y - 47) / 8);
      return [p[0] + (hx + (x < 37 ? -Math.abs(hx) : Math.abs(hx)) * 0.5) * k, p[1] + hy * k];
    },
    chest = T(34, 38),
    waist = at(37, 51);
  const id = c.poly(
    SUIT,
    [
      at(17.6, 37),
      at(19.4, 33),
      at(26, 31),
      at(36, 30.4),
      at(46, 31),
      at(52.4, 33),
      at(53.8, 37),
      at(51.4, 42.5),
      at(48.6, 46.6),
      at(49.6, 53.2),
      at(44, 54.6),
      at(33, 54.8),
      at(23.8, 53.4),
      at(24.8, 46.6),
      at(20.6, 42.5),
    ],
    (x, y) => {
      const ax = (x - chest[0]) / 20,
        ay = (y - chest[1] + 1) / 11.5,
        bx = (x - waist[0]) / 14.5,
        bb = (y - waist[1] - 1) / 11,
        q = ax * ax + ay * ay,
        r = bx * bx + bb * bb,
        za = 11 * Math.sqrt(Math.max(0, 1 - q)),
        zb = 10 * Math.sqrt(Math.max(0, 1 - r)) - 1.4,
        [nx, ny, m] = za > zb || (r > 1 && q < r) ? [ax, ay, q] : [bx, bb, r],
        s = m > 0.98 ? 0.99 / Math.sqrt(m) : 1;
      return toneOf(nx * s, ny * s);
    },
    undefined,
    true,
  );
  const cr = (d: number, ...p: Pt[]) =>
    c.crease(
      id,
      d,
      p.map((q) => at(q[0], q[1])),
    );
  // koltuk altı çekmesi, düğmeye toplanan kıvrımlar, etek yırtmacı, cep kapağı
  cr(-1, [23, 41], [26, 44], [31, 46]);
  cr(1, [23, 40], [27, 43], [32, 45]);
  cr(-1, [27, 48], [33, 47.4], [39, 47.4]);

  cr(-1, [51, 41], [47, 45], [44, 47]);
  cr(-1, [27.6, 51], [27, 55]);
  cr(-1, [29, 50.4], [34, 51], [34, 52.4]);

  // ön kapanış
  c.line('#080b1c', [at(42, 47), at(41.6, 50), at(39.6, 55)], id);
  // gömlek V'si
  const sh = c.poly(SHIRT, [T(33.6, 30), T(47, 30), T(45, 37), T(42.2, 46)], (x) =>
    x < T(39, 0)[0] ? 3 : x < T(43, 0)[0] ? 4 : 2,
  );
  c.crease(sh, -1, [T(37, 36), T(41, 44)]);
  // kravat
  const [tx, ty] = o.tie ?? [0, 0],
    K = T(41.2, 33.4),
    M = add(T(42, 38.6), [tx * 0.4, ty * 0.3]),
    E = add(T(42.4, 44), [tx, ty]);
  c.poly(
    TIE,
    [
      [K[0] - 1.3, K[1]],
      [K[0] + 1.5, K[1]],
      [M[0] + 2.7, M[1]],
      [E[0] + 2.6, E[1] - 0.6],
      [E[0] + 0.2, E[1] + 2.2],
      [E[0] - 2.4, E[1] - 0.6],
      [M[0] - 2, M[1]],
    ],
    (x, y) => {
      const u =
        x -
        (y < M[1]
          ? K[0] + ((M[0] - K[0]) * (y - K[1])) / Math.max(1, M[1] - K[1])
          : M[0] + ((E[0] - M[0]) * (y - M[1])) / Math.max(1, E[1] - M[1]));
      return u < -0.6 ? 5 : u < 1.2 ? 3 : 2;
    },
    { cast: [1, 1] },
  );
  // klapalar: yakın geniş ve çentikli, uzak dar
  const lp = c.poly(
    LAPEL,
    [T(46.4, 30.4), T(49.6, 32), T(49.4, 37.6), T(47.4, 38.4), T(47.6, 40.4), T(42.6, 47.6), T(44.6, 38)],
    () => 2,
  );
  c.crease(lp, 1, [T(46, 33), T(44, 42)]);
  const ln = c.poly(
    LAPEL,
    [T(33.4, 29.6), T(29.4, 31.4), T(30.4, 37.6), T(33, 38), T(32, 40.4), T(41.6, 48), T(40, 42)],
    (x, y) => (x + y < T(35, 36)[0] + T(35, 36)[1] ? 4 : 3),
    { cast: [-1, 1] },
  );
  c.crease(ln, 1, [T(33.6, 31), T(39, 42), T(41, 46)]);
  c.crease(ln, -1, [T(31, 38), T(34, 38.6)]);
  // düğme
  const B = at(41.4, 48.4).map(Math.round) as Pt;
  c.box('#05060b', B[0], B[1], 2, 2).px('#8fb0e6', B[0], B[1]);
  // yaka rozeti: konuşma balonu
  const R = T(31.4, 37.6);
  bubble(c, R[0], R[1], 9, 6, o.dot ?? -1, -1);
}

/** Halkalı boyun: `b` yakadan `j` çeneye; mesafe açıldıkça halkalar ayrılır, arada ışıklı mil görünür. */
function neck(c: Cel, b: Pt, j: Pt, o: Pose) {
  const L = lit(o),
    d = Math.hypot(j[0] - b[0], j[1] - b[1]),
    bend: Pt = [(b[0] + j[0]) / 2 - (j[0] - b[0]) * 0.28, (b[1] + j[1]) / 2 - Math.abs(j[0] - b[0]) * 0.22],
    q = (t: number) => mix(mix(b, bend, t), mix(bend, j, t), t);
  c.limb(
    DARK,
    [0, 0.33, 0.66, 1].map((t) => [...q(t), 3] as [number, number, number]),
  );
  if (d > 9)
    c.line(
      L.c,
      [0, 0.25, 0.5, 0.75, 1].map((t) => add(q(t), [-1, 0])),
    );
  const n = Math.max(2, Math.min(5, Math.round(d / 2.8)));
  for (let i = 0; i <= n; i++) {
    const p = q(i / n);
    c.ball(STEEL, p[0], p[1], 5 - 0.5 * (i / n), 1.75);
  }
}

/** Göz çizimi: yakın 6×4, uzak 4×4 (bant içi); renkler `LIT`. H çekirdek, p açık, c ana, d koyu. */
const EYE: Record<Eyes, [string[], string[]]> = {
  calm: [
    ['......', 'cppppc', 'dccccd', '......'],
    ['....', 'cppc', 'dccd', '....'],
  ],
  wide: [
    ['cppppc', 'pHHHHp', 'pHHHHp', 'cppppc'],
    ['cppc', 'pHHp', 'pHHp', 'cppc'],
  ],
  off: [
    ['......', '......', 'kkkkkk', '......'],
    ['....', '....', 'kkkk', '....'],
  ],
  happy: [
    ['.cppc.', 'cp..pc', 'c....c', '......'],
    ['.pp.', 'c..c', 'c..c', '....'],
  ],
  // öfke: `GLITCH` çizilir; buradaki yarıklar yalnız sakin eşlenik
  rage: [
    ['......', 'cppppc', 'dccccd', '......'],
    ['....', 'cppc', 'dccd', '....'],
  ],
  charge: [
    ['d....d', 'cpHHpc', 'cpHHpc', 'd....d'],
    ['d..d', 'pHHp', 'pHHp', 'd..d'],
  ],
  blast: [
    ['pHHHHH', 'HHHHHH', 'HHHHHH', 'pHHHHH'],
    ['HHHp', 'HHHH', 'HHHH', 'HHHp'],
  ],
};
/** Yakın ve uzak yarığın baş ortasına göre yeri (sol üst); lazerin okuduğu satır `EYE_ROW`. */
const EYE_N: Pt = [0, -3],
  EYE_F: Pt = [8, -3],
  EYE_ROW = 1;

/** Başın satır satır profili (−13…11): [sol, sağ, yüz maskesinin sol kenarı]; sağ uç açık. */
const SKULL: [number, number, number][] = [
  [-3, 5, 9],
  [-6, 8, 1],
  [-7, 9, -1],
  [-8, 10, -2],
  [-9, 11, -3],
  [-10, 11, -3],
  [-10, 12, -4],
  [-11, 12, -4],
  [-11, 12, -4],
  [-11, 12, -4],
  [-11, 12, -4],
  [-11, 12, -4],
  [-11, 12, -4],
  [-11, 12, -4],
  [-10, 12, -4],
  [-10, 13, -4],
  [-9, 13, -3],
  [-8, 12, -3],
  [-6, 11, -3],
  [-4, 11, -2],
  [-3, 11, -1],
  [-2, 11, 0],
  [-1, 10, 1],
  [0, 9, 2],
  [2, 7, 3],
];
/** çenenin ayrıldığı satır (ağız düştüğünde altı iner) */
const JAW = 8;

/**
 * Ses seviyesi: petek deliklerin ortadan yana kaçı yanar (çift, tek satır; yarı genişlik), üç vuruş. Çubuk ve zikzak
 * metal kafada diş ya da dudak gibi okunuyordu; ağız her hâlde delikli hoparlör kalır, öfkede yalnız ışığı kırmızı.
 */
const LEVEL: Record<'low' | 'talk' | 'loud', [number, number][]> = {
  low: [
    [0, 1],
    [2, 1],
    [0, 3],
  ],
  talk: [
    [2, 3],
    [4, 1],
    [2, 1],
  ],
  loud: [
    [4, 3],
    [2, 3],
    [4, 1],
  ],
};
/** Öfkede göz bandının üç bozuk hâli (13×4, bant içi): yarıklar dilim dilim kayar, kopar, tarama parçaları kalır. */
const GLITCH = [
  ['...........dd', '.ccHHpc..cpHc', '...dcccpc..dc', 'dd...........'],
  ['...cc........', 'cpHHcc..cHpc.', '..dccHHc..cHc', '........ddd..'],
  ['.........c...', '.cc.pHHc.ccHp', 'dccc.ccd.c.cc', '....dd......d'],
];

/** Öfkede kulak diskinden yayılan uyarı yayları (gövdenin arkasında): vuruşla dışarı kayar. */
function alarm(c: Cel, x: number, y: number, beat: number) {
  c.light((px, py) => {
    const d = Math.hypot(px - x, py - y),
      a = Math.abs(Math.atan2(py - y, x - px)),
      r = 7.4 + (beat % 3) * 1.6;
    if (a > 0.78) return null;
    return Math.abs(d - r) < 0.85 ? LIT.rage.c : Math.abs(d - r - 3.4) < 0.7 && a < 0.55 ? LIT.rage.d : null;
  });
}

/** Baş: koyu çelik kafatası kabuğu, açık yüz maskesi, göz bandı, kaş kapakları, hoparlör ızgarası, kulak diski. */
function headOf(c: Cel, hx: number, hy: number, o: Pose) {
  const L = lit(o),
    off = o.eyes === 'off',
    U = (u: number, v: number): Pt => [hx + u, hy + v],
    jw = o.jaw ?? 0,
    row = (y: number) => {
      const v = Math.floor(y - hy);
      return v < -13 ? null : v < JAW ? SKULL[v + 13] : v < JAW + jw ? SKULL[JAW + 12] : SKULL[v - jw + 13];
    },
    tone = (x: number, y: number) => {
      const v = Math.floor(y - hy),
        w = v >= JAW ? y - jw : y;
      return toneOf((x - hx - 0.4) / 12.6, (w - hy + 1) / 13.6);
    },
    gap = (y: number) => jw > 0 && y - hy >= JAW - 1 && y - hy < JAW - 1 + jw,
    box: [number, number, number, number] = [hx - 12, hy - 13, hx + 13, hy + 12 + jw];
  if (o.rage) alarm(c, hx - 6.5, hy + 0.5, o.beat ?? 0);
  const shell = c.fill(
    SHELL,
    box,
    (x, y) => {
      const q = row(y);
      return q && x > hx + q[0] && x < hx + q[1] ? tone(x, y) : 0;
    },
    { cast: [0, 2] },
  );
  // kabuk ek yerleri + perçin
  c.line('#30374f', [U(-4, -13), U(-6, -10), U(-7, -5)], shell);
  c.line('#a0adc6', [U(-5, -11), U(-6, -8)], shell);
  c.line('#1f2438', [U(-7, 6), U(-4, 8)], shell);
  c.px('#e0e7f0', ...U(-9, -6), shell);
  // maske alttan da aydınlık kalır (porselen), yalnız uzak kenarı ve çene altı koyulaşır
  const id = c.fill(MASK, box, (x, y) => {
    const q = row(y);
    if (!q || gap(y) || x < hx + q[2] || x > hx + q[1]) return 0;
    const v = y - hy;
    return toneOf(((x - hx - 1.6) / 11) * 0.92, v < 0 ? (v + 1) / 14 : (v / 12) ** 2 * 0.7);
  });
  if (jw > 0) c.box('#0c0e19', hx + 0, hy + JAW - 1, 10, jw);
  // maskenin dikişi: alın ortası, çene menteşesi
  const seam = '#7480a0';
  c.line(seam, [U(6, -13), U(7, -11), U(7, -9)], id);
  c.line(seam, [U(-2, 4), U(0, 6), U(0, 10 + jw)], id);
  c.line(seam, [U(11, 5), U(10, 9 + jw)], id);
  c.px('#5a6483', ...U(-2, -7), id).px('#5a6483', ...U(-1, 9 + jw), id);
  // durum ışığı (alında)
  c.box('#3b4461', hx + 1, hy - 11, 4, 3)
    .box(off ? L.k : L.c, hx + 2, hy - 10, 2, 1)
    .px(off ? L.d : L.hi, hx + 2, hy - 10);
  // göz bandı: maskeye gömülü koyu cam, uzak kenarda silueti keser
  c.fill(
    DARK,
    [hx - 2, hy - 4, hx + 13, hy + 2],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      if (u < -2 || u > 12 || v < -4 || v > 2) return 0;
      if (u < -1 && (v < -3 || v > 1)) return 0;
      return v < -3 ? 1 : v > 1 ? 4 : 2;
    },
    { edge: 'none' },
  );
  const [n, f] = EYE[o.eyes ?? 'calm'],
    key = { H: L.hi, p: L.p, c: L.c, d: L.d, k: L.k };
  if (o.eyes === 'rage') c.stamp(hx - 1, hy + EYE_N[1], GLITCH[(o.beat ?? 0) % 3], key);
  else c.stamp(hx + EYE_N[0], hy + EYE_N[1], n, key).stamp(hx + EYE_F[0], hy + EYE_F[1], f, key);
  // kaş kapakları: koyu çelik iki çubuk, hep düz (çatılmaz); şaşkında kalkar (+)
  const b = Math.max(0, o.brow ?? 0);
  for (const [v, col] of [
    [0, '#3b4461'],
    [1, '#151a2b'],
  ] as [number, string][]) {
    c.line(col, [U(-1, -7 - b + v), U(5, -7 - (b >> 1) + v)]);
    c.line(col, [U(8, -7 - (b >> 1) + v), U(11, -7 - b + v)]);
  }
  // hoparlör ızgarası: köşeli koyu panel, petek delikler; ses seviyesi ortadan yana deliklerin arkasında yanar
  const gy = hy + 5,
    M = o.mouth ?? 'shut',
    B = o.beat ?? 0,
    gh = 4 + (jw > 0 ? jw : 0);
  c.box('#0c0e19', hx, gy, 11, gh);
  for (let y = 0; y < gh; y++) {
    const w = M === 'shut' ? 0 : M === 'open' ? 5 : LEVEL[M][B % 3][y & 1];
    for (let x = 1 + (y & 1); x < 10; x += 2) {
      const k = Math.abs(x - 5);
      c.px(off || k > w ? '#39415f' : k > 2 ? L.c : o.rage ? L.c : L.p, hx + x, gy + y);
    }
  }
  // kulak diski: ince çelik halka, ışıklı iç halka, göbek
  c.ball(SHELL, ...U(-6.5, 0.5), 4.4, 4.9);
  c.stamp(hx - 10, hy - 3, ['..kkk..', '.kpck..', 'kp.s.dk', 'kcssgdk', 'kc.g.dk', '.kddk..', '..kkk..'], {
    k: '#1b2033',
    p: off ? L.d : L.p,
    c: off ? L.k : L.c,
    d: off ? L.k : L.d,
    s: o.rage && !off ? L.hi : '#c6d0e0',
    g: o.rage && !off ? L.p : '#727e9c',
  });
}

// ---------- kompozisyon ----------
const RISE = 1;
interface Rig {
  T: (x: number, y: number) => Pt;
  H: Pt;
  X: number;
  Y: number;
}
/** Pozun iskeleti: omuz dönüşümü ve tam piksele oturan baş yeri (göz verisi de buradan). */
function rig(o: Pose): Rig {
  const X = o.x ?? 0,
    Y = (o.y ?? 0) + RISE,
    ln = o.lean ?? 0,
    sq = o.sq ?? 0,
    hd = o.head ?? [0, 0];
  return {
    X,
    Y,
    T: (x, y) => {
      const k = Math.max(0, (53 - y) / 20);
      return [x + X + ln * k, y + Y + sq * k];
    },
    H: [Math.round(39 + X + ln * 1.3 + hd[0]), Math.round(18 + hd[1])],
  };
}

function draw(o: Pose): Cel {
  const c = new Cel(BEDO_SIZE, BEDO_SIZE),
    { T, H, X, Y } = rig(o),
    [nf, ff] = o.feet,
    half = Math.max(16, Math.abs(ff[0] - nf[0]) / 2 + 9);
  c.ball(SHADOW, (nf[0] + ff[0]) / 2 + 1, BEDO_FOOT + 2.4, half, 2.5);
  const sn = T(21, 36),
    sf = T(50.6, 36.6),
    at: At = {
      L: lit(o),
      near: add(sn, o.near.ha),
      far: add(sf, o.far.ha),
      head: H,
    };
  o.under?.(c, at);
  if (!o.farFront) arm(c, sf, o.far, true);
  if (o.nearBack) arm(c, sn, o.near);
  leg(c, PANTS_FAR, [41.6 + X, 51 + Y], ff);
  leg(c, PANTS, [32 + X, 51 + Y], nf);
  torso(c, o, T);
  neck(c, T(40, 32.6), [H[0] + 2, H[1] + 8], o);
  // gömlek yakası boynun önünde
  c.poly(
    SHIRT,
    [T(33.6, 29.4), T(35.4, 28.8), T(41, 33.8), T(37.6, 36.4)],
    (x) => (x < T(36, 0)[0] ? 4 : 3),
    {
      cast: [1, 1],
    },
  );
  c.poly(SHIRT, [T(47.4, 29.4), T(46, 28.8), T(42, 33.8), T(44.8, 36)], () => 2);
  // kravat düğümü yakanın önünde
  const K = T(41.4, 33.4);
  c.poly(
    TIE,
    [
      [K[0] - 2.4, K[1] - 1.4],
      [K[0] + 2.4, K[1] - 1.4],
      [K[0] + 1.4, K[1] + 1.8],
      [K[0] - 1.2, K[1] + 1.8],
    ],
    (x) => (x < K[0] ? 4 : 3),
  );
  headOf(c, H[0], H[1], o);
  o.mid?.(c, at);
  if (o.farFront) arm(c, sf, o.far, true);
  if (!o.nearBack) arm(c, sn, o.near);
  o.after?.(c, at);
  return c;
}

const TAU = Math.PI * 2;

/** Yürüyüş iskeleti (`f`/8): ağırlık basan ayağa kayar, gövde inişte ezilir, baş yerinde kalır, etek geriden gelir. */
function stride(f: number, k = 1): Pose {
  const ph = (f / 8) * TAU,
    bob = (q: number) => [0, 1, 0, -1][(q + 8) % 4],
    sw = Math.sin(ph),
    co = Math.cos(ph),
    b = bob(f),
    lag = bob(f - 1);
  return {
    x: Math.round(-1.2 * sw),
    y: b,
    sq: b > 0 ? 0.8 : b < 0 ? -0.6 : 0,
    lean: 1.2,
    hem: [-1.4 * co, lag * 0.8],
    feet: [
      [33 + 7.2 * k * co, co < 0.95 && sw < -0.1 ? Math.round(-3.4 * k * sw) : 0],
      [39.6 - 7.2 * k * co, sw > 0.1 ? Math.round(3.4 * k * sw) : 0],
    ],
    head: [Math.round(1.2 * sw), 0],
    tie: [-sw - 0.5, -lag * 0.8],
    near: { el: [-3.4 - 2.6 * co, 8], ha: [-2.6 - 6.4 * co, 18.4 - Math.abs(co) * 1.4] },
    far: { el: [4.2, 8.4], ha: [9, 2 + b * 0.6], hand: 'palm' },
    after: (c, at) => bubble(c, at.far[0] + 1, at.far[1] - 11 + (lag > 0 ? 1 : 0), 15, 9, (f >> 1) % 4, -1),
    dot: (f >> 1) % 4,
  };
}

/** Konuşarak yürüyüş: ızgara ses çubuğu olur, yakın el "arz ederim" gibi önde açılır. */
function talkF(f: number): Pose {
  const s = stride(f);
  return {
    ...s,
    near: {
      el: [-6.4, 6.4],
      ha: [-12, f % 4 > 1 ? -3 : -1],
      hand: 'open',
      dir: -1.9 + (f % 4 > 1 ? 0.25 : 0),
    },
    mouth: f % 4 === 3 ? 'low' : 'talk',
    beat: f,
    eyes: f === 6 ? 'happy' : 'calm',
    brow: f % 8 < 4 ? 1 : 0,
  };
}

/** Öfkeli yürüyüş: baş öne ve aşağı, omuzlar kalkık, iki pençe, uzun adım; ışıklar kırmızı. */
function rageF(f: number): Pose {
  const s = stride(f, 1.35),
    ph = (f / 8) * TAU,
    co = Math.cos(ph),
    b = [0, 1, 0, -1][f % 4];
  return {
    ...s,
    lean: 4.4,
    sq: (s.sq ?? 0) + 0.6,
    head: [1.6, 3 + (b > 0 ? 1 : 0)],
    tie: [-4.4 + Math.sin(ph * 2) * 1.2, -2.6],
    near: { el: [-7.6 - 1.6 * co, 5.6], ha: [-4 - 5 * co, 16], hand: 'claw', dir: 1.2 },
    far: { el: [6.4 + co, 6.4], ha: [8.4 + 2.4 * co, 12], hand: 'claw', dir: 0.8 },
    eyes: 'rage',
    mouth: 'loud',
    beat: f,
    jaw: f % 4 === 1 ? 1 : 0,
    rage: true,
    after: undefined,
    dot: 3,
  };
}

// ---------- saldırılar ----------
const STAND: Pose = {
  feet: [
    [29, 0],
    [44, 0],
  ],
  near: { el: [-5, 8], ha: [-4, 18] },
  far: { el: [5, 8], ha: [6, 17] },
};

/** Göz lazeri: durur, boynu içeri çeker, bant kararır; boyun uzar, bant açılır; baş öne fırlar, ışın; buhar, iner. */
function laser(f: number): Pose {
  const temple = (x: number, y: number): Arm => ({ el: [-6, 1.6], ha: [x, y], hand: 'point', dir: -0.9 });
  const shot = (k: number): Pose => ({
    ...STAND,
    x: -2 + k,
    y: 2,
    sq: 1.4,
    lean: 0.6 - k,
    hem: [-2.6, -1],
    feet: [
      [23, 0],
      [48, 0],
    ],
    head: [8 + k, -3 + k],
    tie: [-6 + k, -4],
    near: { el: [-8.4, 5], ha: [-11.4, 12.6 - k], hand: 'open', dir: 2.4 },
    far: { el: [6, 6], ha: [10.6, 13 + k], hand: 'claw', dir: 0.9 },
    eyes: 'blast',
    brow: 2,
    mouth: 'open',
    jaw: 2,
    dot: 3,
    under: (c, at) => flare(c, at.head[0] + 5, at.head[1] - 1, k ? 13 : 15, at.L),
  });
  const P: Pose[] = [
    // 0 durur, dikleşir
    { ...STAND, y: 0, lean: 0, head: [0, 0], eyes: 'calm', brow: 1, near: { el: [-6, 7], ha: [-1, 13] } },
    // 1 boyun içeri çekilir, ışıklar söner
    {
      ...STAND,
      y: 2,
      sq: 1.6,
      lean: 1.4,
      hem: [0.6, 1],
      head: [0, 5],
      eyes: 'off',
      near: { el: [-6, 7], ha: [2, 13] },
      far: { el: [5, 8], ha: [4, 15] },
      tie: [0, 1],
      dot: -1,
    },
    // 2 boyun uzar
    {
      ...STAND,
      y: 1,
      lean: 0,
      head: [0, -2],
      eyes: 'calm',
      brow: 1,
      near: temple(9, -9),
      tie: [0.6, 0],
      dot: 0,
    },
    // 3–5 sonuna kadar açık boyun, bant dolar, ışık toplanır
    {
      ...STAND,
      y: 3,
      sq: 0.6,
      lean: -1,
      head: [1, -4],
      eyes: 'charge',
      brow: 2,
      near: temple(9.6, -12),
      tie: [1, 0],
      dot: 1,
      under: (c, at) => gather(c, at.head[0] + 5, at.head[1] - 2, 0, at.L),
    },
    {
      ...STAND,
      x: -1,
      y: 3,
      sq: 0.8,
      lean: -1.6,
      head: [1, -4],
      eyes: 'wide',
      brow: 2,
      near: temple(10, -12),
      tie: [1.4, 0],
      dot: 2,
      under: (c, at) => gather(c, at.head[0] + 5, at.head[1] - 2, 1, at.L),
    },
    {
      ...STAND,
      x: -2,
      y: 4,
      sq: 1.4,
      lean: -2.6,
      feet: [
        [26, 0],
        [47, 2],
      ],
      head: [-1, -4],
      eyes: 'blast',
      brow: 2,
      near: temple(9.4, -13),
      tie: [2.4, -0.6],
      dot: 3,
      under: (c, at) => gather(c, at.head[0] + 5, at.head[1] - 2, 2, at.L),
    },
    // 6–7 ışın: baş boynun ucunda önde, gövde geri teper
    shot(0),
    shot(1),
    // 8 söner: baş sarkar, kulaklardan buhar
    {
      ...STAND,
      x: 0,
      y: 2,
      sq: 1.6,
      lean: 3,
      feet: [
        [26, 0],
        [47, 0],
      ],
      head: [5, 6],
      eyes: 'off',
      mouth: 'low',
      near: { el: [-5, 8], ha: [-2, 18], hand: 'open', dir: 1.6 },
      far: { el: [5, 8], ha: [6, 17], hand: 'none' },
      tie: [1.6, 1],
      under: (c, at) => steam(c, at.head[0] - 8, at.head[1] - 2),
      dot: -1,
    },
  ];
  return P[f];
}
/** Göze toplanan ışık: dışarıdan içeri kısalan kesikler. */
function gather(c: Cel, x: number, y: number, k: number, L: Lit) {
  c.light((px, py) => {
    const dx = px - x,
      dy = py - y,
      d = Math.hypot(dx, dy),
      a = (Math.atan2(dy, dx) + TAU + k * 0.2) % (TAU / 12),
      r = 27 - k * 3.6;
    if (Math.abs(a - TAU / 24) * d > 1.15 || d < r - 8 || d > r) return null;
    return d < r - 4 ? L.hi : L.c;
  });
}
/** Işın anında gözlerin arkasında patlayan hâle + yatay parlama çizgisi. */
function flare(c: Cel, x: number, y: number, r: number, L: Lit) {
  c.light((px, py) => {
    const dx = Math.abs(px - x),
      dy = Math.abs(py - y),
      d = Math.hypot(dx, dy),
      w = 4.4 * (1 - dx / 34);
    if (dy < w) return dy < w * 0.45 ? '#ffffff' : dy < w * 0.75 ? L.p : L.c;
    return d > r ? null : d > r - 1.6 ? L.c : d > r - 4 ? L.p : L.hi;
  });
}
/** Kulak diskinden çıkan buhar: çizgisiz, büyüyüp dağılan topaklar (figürün arkasında). */
function steam(c: Cel, x: number, y: number) {
  const P: [number, number, number][] = [
    [x - 1, y - 2, 2.2],
    [x - 5, y - 7, 3.2],
    [x - 10, y - 12.4, 2.4],
  ];
  c.light((px, py) => {
    for (const [cx, cy, r] of P) {
      const d = Math.hypot(px - cx, py - cy);
      if (d <= r) return px - cx + (py - cy) > r * 0.5 ? '#a0abc3' : '#eff2f7';
    }
    return null;
  });
}

/** Hologram klavye: önünde eğik ışık levhası, üç sıra tuş; `hot` Enter anı (levha beyaz). */
function keyboard(c: Cel, x: number, y: number, t: number, hot = false) {
  const id = c.poly(
    CYAN,
    [
      [x, y],
      [x + 21, y],
      [x + 24, y + 8],
      [x + 1, y + 8],
    ],
    (_, b) => (hot ? 4 : b > y + 7 ? 3 : 1),
  );
  for (let r = 0; r < 3; r++)
    for (let k = 0; k < 7; k++) {
      const on = (k * 3 + r * 5 + t * 4) % 9 === 0;
      c.box(hot ? '#ffffff' : on ? '#ffffff' : '#2fd0ff', x + 2 + k * 3 + r * 0.6, y + 1 + r * 2, 2, 1);
    }
  void id;
}
/** Prompt: hologram klavyede iki elle yazar, balon noktaları dolar; yumruğunu kaldırır, Enter'a iner, balonlar fırlar. */
function prompts(f: number): Pose {
  const KB: Pt = [45, 47];
  const type = (t: number, w: number, dot: number): Partial<Pose> => ({
    farFront: true,
    near: { el: [-1, 9], ha: [t % 2 ? 26 : 24.4, t % 2 ? 6.4 : 4], hand: 'claw', dir: 0.9 },
    far: { el: [5.4, 5], ha: [t % 2 ? 9 : 10.4, t % 2 ? 3 : 5.4], hand: 'claw', dir: 1.3 },
    mid: (c) => keyboard(c, KB[0], KB[1], t),
    after: (c) => bubble(c, 70.5 - w / 2, 27 - w * 0.5, w, Math.round(w * 0.62), dot, -1),
  });
  const P: Pose[] = [
    // 0 klavye açılır
    { ...STAND, y: 1, lean: 1.6, head: [0, 1], eyes: 'happy', ...type(0, 9, -1) },
    // 1–3 yazar, noktalar birer birer yanar
    { ...STAND, y: 1, lean: 2.2, sq: 0.6, head: [-1, 1], eyes: 'calm', ...type(1, 11, 4) },
    { ...STAND, y: 1, lean: 2.4, sq: 0.6, head: [-2, 2], eyes: 'calm', ...type(2, 13, 5) },
    { ...STAND, y: 1, lean: 2.4, sq: 0.6, head: [-2, 2], eyes: 'calm', brow: 1, ...type(3, 15, 3) },
    // 4 el havada: bekleyiş
    {
      ...STAND,
      x: -1,
      y: 0,
      lean: -2,
      sq: -0.6,
      head: [0, -2],
      feet: [
        [28, 0],
        [46, 3],
      ],
      eyes: 'wide',
      brow: 2,
      ...type(3, 15, 3),
      tie: [2, -1],
      nearBack: true,
      near: { el: [-8, -5], ha: [-6, -17], hand: 'fist' },
      dot: 3,
    },
    // 5 vuruş: Enter; klavye beyaz, balon üç ize bölünüp fırlar
    {
      ...STAND,
      x: 1,
      y: 3,
      lean: 4,
      sq: 2,
      head: [-1, 5],
      feet: [
        [24, 2],
        [48, 0],
      ],
      eyes: 'happy',
      mouth: 'talk',
      tie: [-3, -3],
      hem: [-2, -1],
      farFront: true,
      far: { el: [4, 6], ha: [1, 6], hand: 'none' },
      near: { el: [13, 1], ha: [30, 6], hand: 'fist' },
      mid: (c) => keyboard(c, KB[0], KB[1] + 3, 0, true),
      after: sent,
      dot: 3,
    },
    // 6 toparlanma: elini çeker, klavye kapanır
    {
      ...STAND,
      x: 1,
      y: 1,
      lean: 2.6,
      sq: 1,
      head: [1, 2],
      eyes: 'happy',
      brow: 1,
      near: { el: [0, 9], ha: [12, 9], hand: 'open', dir: -0.5 },
      far: { el: [5, 8], ha: [8, 12], hand: 'open', dir: -0.4 },
      tie: [1.6, 0],
    },
  ];
  return P[f];
}
/** Fırlayan üç balon + arkalarında hız kesikleri. */
function sent(c: Cel) {
  c.light((px, py) => {
    for (const [y, x0] of [
      [6, 38],
      [15, 34],
      [24, 40],
    ])
      if (Math.abs(py - y) < 1.1 && px > x0 && px < 62)
        return Math.floor(px) % 5 === 4 ? null : px > 56 ? '#e8fcff' : '#2fd0ff';
    return null;
  });
  bubble(c, 64.5, 6, 9, 6, -1);
  bubble(c, 66.5, 15, 9, 6, -1);
  bubble(c, 64.5, 24.5, 9, 6, -1);
}

/** Halka (öfke): kollarını göğsünde çaprazlar, çöker, titrer; dört yana açılıp patlar. */
function ring(f: number): Pose {
  const base: Pose = { ...STAND, rage: true, eyes: 'rage', beat: f, mouth: 'low' };
  const hug = (k: number, y: number): Pose => ({
    ...base,
    x: k,
    y: 3 + y,
    sq: 3 + y,
    lean: 1.6,
    head: [0, 8 + y * 1.6],
    feet: [
      [25, 0],
      [47, 0],
    ],
    hem: [2, 1.4],
    eyes: y > 0 ? 'off' : 'rage',
    farFront: true,
    far: { el: [1, 10], ha: [-21, -3], hand: 'fist' },
    near: { el: [-1, 10.4], ha: [23.6, -3], hand: 'fist' },
    dot: 3,
    under: (c) => shell(c, 36, 41, 29 - y * 5, false),
  });
  const burst = (k: number): Pose => ({
    ...base,
    y: k ? 0 : -1,
    sq: -1.4 + k,
    lean: -1,
    head: [0, -2 + k],
    feet: [
      [22, k ? 0 : 1],
      [50, k ? 0 : 1],
    ],
    hem: [3 - k, -2],
    tie: [5 - k * 9, -9 + k * 2],
    eyes: 'rage',
    mouth: 'open',
    jaw: 3 - k,
    near: { el: [-7, -6], ha: [-13, -15 + k * 2], hand: 'open', dir: -2 },
    far: { el: [7.6, -6], ha: [14.4, -15 + k * 2], hand: 'open', dir: -0.9 },
    dot: 3,
    under: (c) => shell(c, 36, 42, k ? 33 : 28, true),
  });
  const P: Pose[] = [
    // 0 kollar toplanır
    {
      ...base,
      y: 1,
      sq: 1,
      lean: 2,
      head: [1, 3],
      farFront: true,
      far: { el: [6, 6], ha: [-2, 3], hand: 'claw', dir: 2.6 },
      near: { el: [-6, 6], ha: [8, 4], hand: 'claw', dir: 0.4 },
    },
    // 1–3 kapanır, titrer, ışıkları söner
    hug(0, 0),
    hug(-1, 1),
    hug(1, 1),
    // 4–5 patlar
    burst(0),
    burst(1),
    // 6 toparlanır
    {
      ...base,
      y: 2,
      sq: 1.4,
      lean: 4,
      head: [1.6, 4],
      feet: [
        [26, 0],
        [47, 0],
      ],
      mouth: 'loud',
      near: { el: [-8, 5], ha: [-9, 15], hand: 'claw', dir: 1.3 },
      far: { el: [7, 6], ha: [11, 13], hand: 'claw', dir: 0.9 },
      tie: [-3, -1],
      hem: [2, 1],
      under: (c, at) => steam(c, at.head[0] - 9, at.head[1]),
    },
  ];
  return P[f];
}
/** Gövdeyi saran ışık halkası: 10 kesik; kapanırken ince camgöbeği, patlarken kalın ve beyaz çekirdekli. */
function shell(c: Cel, x: number, y: number, r: number, burst: boolean) {
  c.light((px, py) => {
    const dx = px - x,
      dy = (py - y) * 1.04,
      d = Math.hypot(dx, dy),
      a = (((Math.atan2(dy, dx) + TAU) % (TAU / 10)) / TAU) * 10,
      w = burst ? 2.6 : 1;
    if (py > BEDO_FOOT || Math.abs(d - r) > w || a < 0.14 || a > 0.86) return null;
    const e = (d - r) / w;
    return burst ? (e > 0.4 ? '#2fd0ff' : e > -0.5 ? '#ffffff' : '#8fe8ff') : '#2fd0ff';
  });
}

/** Yükleniyor halkası: 8 dilim, `n` dolu; ucu beyaz, `done` hepsi yanar. */
function loader(c: Cel, x: number, y: number, n: number, done = false) {
  c.fill(CYAN, [x - 8, y - 8, x + 8, y + 8], (a, b) => {
    const d = Math.hypot(a - x, b - y);
    if (d > 7.2 || d < 3.2) return 0;
    const k = (((Math.atan2(b - y, a - x) + TAU * 1.25) % TAU) / TAU) * 8,
      i = Math.floor(k);
    return done ? (d > 6 || d < 4.2 ? 3 : 5) : i >= n ? 1 : i === n - 1 ? 5 : d > 6 ? 4 : 3;
  });
  if (!done)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - Math.PI / 2;
      for (const d of [3.8, 4.8, 5.8, 6.8])
        c.px('#0b2a4a', x - 0.5 + Math.cos(a) * d, y - 0.5 + Math.sin(a) * d);
    }
}
/** Bot çağırma: parmağını kaldırır, ucunda yükleniyor halkası dolar; dolunca yere indirir. */
function summon(f: number): Pose {
  const up = (n: number, k: number, more: Partial<Pose> = {}): Pose => ({
    ...STAND,
    y: k,
    lean: -1,
    sq: -0.4 + k * 0.6,
    head: [1, k ? 1 : 0],
    eyes: 'calm',
    brow: 1,
    nearBack: true,
    near: { el: [-7, -5], ha: [-6, -15.4 + k], hand: 'point', dir: -Math.PI / 2 },
    far: { el: [6, 7], ha: [-1, 12], hand: 'fist' },
    dot: Math.min(3, n >> 1),
    after: (c, at) => loader(c, at.near[0], at.near[1] - 12.8, n, n >= 8),
    ...more,
  });
  const P: Pose[] = [
    // 0 el kalkar
    {
      ...STAND,
      y: 1,
      sq: 0.8,
      lean: 0.6,
      head: [0, 1],
      eyes: 'happy',
      near: { el: [-7, 3], ha: [-6, -7], hand: 'point', dir: -Math.PI / 2 },
      far: { el: [6, 7], ha: [1, 12], hand: 'fist' },
    },
    // 1–4 halka dolar
    up(1, 0),
    up(3, 1),
    up(6, 0),
    up(8, 0, { eyes: 'wide', brow: 2, x: -1, lean: -2.4, tie: [1.4, -1] }),
    // 5 vuruş: halka yere iner, parmak zeminde, dizler kırık
    {
      ...STAND,
      x: 2,
      y: 5,
      sq: 3.4,
      lean: 7,
      head: [1, 9],
      feet: [
        [22, 1],
        [48, 0],
      ],
      hem: [-3, -1.4],
      tie: [2, 3],
      eyes: 'wide',
      brow: 1,
      mouth: 'loud',
      near: { el: [9, 5.4], ha: [25, 8.6], hand: 'point', dir: 0.95 },
      far: { el: [4, 7], ha: [-3, 9], hand: 'fist' },
      dot: 3,
      under: (c) => spark(c, 61, 62),
      after: (c) => floorRing(c, 61, 64),
    },
    // 6 kalkar
    {
      ...STAND,
      x: 1,
      y: 2,
      sq: 1.4,
      lean: 3,
      head: [1, 4],
      eyes: 'happy',
      near: { el: [2, 9], ha: [12, 14], hand: 'open', dir: 0.2 },
      far: { el: [5, 8], ha: [6, 15] },
      tie: [1, 1],
    },
  ];
  return P[f];
}
/** Yere inen yükleniyor halkası: tamamlanmış halka zeminde yassı durur. */
function floorRing(c: Cel, x: number, y: number) {
  c.fill(CYAN, [x - 10, y - 5, x + 10, y + 5], (a, b) => {
    const e = Math.hypot((a - x) / 8.8, (b - y) / 3.6);
    return e > 1 || e < 0.5 ? 0 : e > 0.8 ? 3 : 5;
  });
}
/** Halkadan yukarı açılan ışık kesikleri. */
function spark(c: Cel, x: number, y: number) {
  c.light((px, py) => {
    const dx = px - x,
      dy = py - y,
      d = Math.hypot(dx, dy * 0.8);
    if (dy > -4 || d < 8 || d > 19) return null;
    for (const t of [-0.75, -0.25, 0.25]) {
      const off = Math.abs(dx - t * -dy);
      if (off < 1.1) return d < 13 ? '#e8fcff' : '#2fd0ff';
    }
    return null;
  });
}

/** Maiyet: kravatını iki eliyle düzeltir, dikleşir, eğilip "buyurun" der gibi kolunu açar. */
function bow(f: number): Pose {
  const P: Pose[] = [
    {
      ...STAND,
      lean: 0.4,
      head: [0, 1],
      eyes: 'calm',
      farFront: true,
      near: { el: [-3, 9], ha: [18, 0.6], hand: 'fist' },
      far: { el: [3.6, 8], ha: [-5.6, 0.4], hand: 'fist' },
    },
    {
      ...STAND,
      y: -1,
      lean: -1.4,
      sq: -1,
      head: [0, -3],
      eyes: 'happy',
      brow: 1,
      farFront: true,
      near: { el: [-4, 7], ha: [19, -2], hand: 'fist' },
      far: { el: [4.6, 6], ha: [-5, -2.4], hand: 'fist' },
      tie: [0, -1],
    },
    {
      ...STAND,
      y: 1,
      lean: 2,
      sq: 0.8,
      head: [1, 2],
      eyes: 'happy',
      near: { el: [-2, 9], ha: [12, 8], hand: 'open', dir: 0 },
      far: { el: [5.4, 6], ha: [12.4, 4], hand: 'palm' },
    },
    // 3–4 vuruş: eğilir, uzak kol sonuna kadar açık
    {
      ...STAND,
      x: -2,
      y: 3,
      sq: 4.4,
      lean: 8,
      head: [2, 13],
      feet: [
        [27, 0],
        [45, 0],
      ],
      eyes: 'happy',
      brow: 1,
      mouth: 'talk',
      hem: [-3, -2],
      tie: [3, 3],
      near: { el: [-1, 10], ha: [14, 12], hand: 'open', dir: 0.1 },
      far: { el: [2, 9], ha: [9, 13], hand: 'palm' },
    },
    {
      ...STAND,
      y: 1,
      lean: 2,
      sq: 1,
      head: [1, 3],
      eyes: 'calm',
      near: { el: [-4, 9], ha: [2, 16], hand: 'open', dir: 1.2 },
      far: { el: [5, 8], ha: [10, 10], hand: 'palm' },
    },
  ];
  return P[f];
}

/** Öfkede sakin pozların ışığı kırmızı, bandı bozuk, omuzları kalkık; duruş ve zamanlama aynı. */
const mad =
  (p: (i: number) => Pose) =>
  (i: number): Pose => {
    const o = p(i),
      soft = !o.eyes || o.eyes === 'calm' || o.eyes === 'happy';
    return { ...o, rage: true, beat: i, eyes: soft ? 'rage' : o.eyes, mouth: o.mouth ?? 'low' };
  };

type Atk = { tele: number; end: number; hit: string; keys: [number, string][] };
/**
 * Saldırı zaman çizelgesi: `[başlangıç ms, kare]`. Uyarı (`tele`) `data/boss-attacks.json` ile aynıdır (`minions` üst
 * düzeydeki çağırma ritminden; test); `hit` karesi tam o anda gelir. Lazerde ışın sürerken (`beam` 700) baş titrer.
 */
export const BEDO_ATK: Record<string, Atk> = {
  lead: {
    tele: 600,
    end: 1120,
    hit: 'bedoK_3',
    keys: [
      [0, 'bedoK_0'],
      [200, 'bedoK_1'],
      [460, 'bedoK_2'],
      [600, 'bedoK_3'],
      [980, 'bedoK_4'],
    ],
  },
  laser: {
    tele: 900,
    end: 1900,
    hit: 'bedoL_6',
    keys: [
      [0, 'bedoL_0'],
      [100, 'bedoL_1'],
      [260, 'bedoL_2'],
      [380, 'bedoL_3'],
      [520, 'bedoL_4'],
      [640, 'bedoL_3'],
      [740, 'bedoL_5'],
      [900, 'bedoL_6'],
      ...[1, 2, 3, 4, 5, 6].map((i): [number, string] => [900 + i * 100, i % 2 ? 'bedoL_7' : 'bedoL_6']),
      [1600, 'bedoL_8'],
    ],
  },
  prompts: {
    tele: 600,
    end: 940,
    hit: 'bedoP_5',
    keys: [
      [0, 'bedoP_0'],
      [90, 'bedoP_1'],
      [190, 'bedoP_2'],
      [290, 'bedoP_3'],
      [420, 'bedoP_4'],
      [600, 'bedoP_5'],
      [780, 'bedoP_6'],
    ],
  },
  ring: {
    tele: 600,
    end: 1000,
    hit: 'bedoR_4',
    keys: [
      [0, 'bedoR_0'],
      [100, 'bedoR_1'],
      [260, 'bedoR_2'],
      [350, 'bedoR_3'],
      [440, 'bedoR_2'],
      [520, 'bedoR_3'],
      [600, 'bedoR_4'],
      [700, 'bedoR_5'],
      [840, 'bedoR_6'],
    ],
  },
  minions: {
    tele: 800,
    end: 1180,
    hit: 'bedoC_5',
    keys: [
      [0, 'bedoC_0'],
      [120, 'bedoC_1'],
      [290, 'bedoC_2'],
      [460, 'bedoC_3'],
      [630, 'bedoC_4'],
      [800, 'bedoC_5'],
      [1000, 'bedoC_6'],
    ],
  },
};

/** Süren saldırı pozu: saldırı kimliği + başladığı an (oyun saati, sn). */
export interface BedoPose {
  id: string;
  at: number;
}
/**
 * Bedo'nun o anki pozu (saf). `live`: uyarısı (lazerde ışını da) süren saldırılar → geçen sn, `now`: oyun saati.
 * Lazer boss'u durdurur ve öteki sayaçları dondurur, bu yüzden hep önce gelir. Süren poz uyarı + toparlanma boyunca
 * kalır; aynı anda birden çok uyarı varsa önce vuracak olan oynar. Vurmadan kesilen uyarı (öfkeye geçiş) düşer.
 * null → yürüyüş.
 */
export function bedoPose(cur: BedoPose | null, live: Record<string, number>, now: number): BedoPose | null {
  const ids = Object.keys(live).filter((id) => BEDO_ATK[id]);
  if (!ids.length) {
    if (!cur) return null;
    const ms = (now - cur.at) * 1000,
      a = BEDO_ATK[cur.id];
    return ms >= a.tele - 34 && ms < a.end ? cur : null;
  }
  const left = (id: string) => BEDO_ATK[id].tele / 1000 - live[id],
    id =
      live.laser !== undefined
        ? 'laser'
        : cur && live[cur.id] !== undefined
          ? cur.id
          : ids.reduce((a, b) => (left(b) < left(a) ? b : a));
  return { id, at: now - live[id] };
}
/** Pozun karesi (saf); öfkede varsa kırmızı kopyası (`bedoL_3` → `bedoLA_3`). */
export function bedoFrame(p: BedoPose, now: number, rage = false): string {
  const ms = (now - p.at) * 1000 + 1e-6,
    K = BEDO_ATK[p.id].keys;
  let f = K[0][1];
  for (const [t, n] of K) if (ms >= t) f = n;
  const r = f.replace('_', 'A_');
  return rage && BEDO_POSES[r] ? r : f;
}

export const BEDO_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; pose: (i: number) => Pose; name: (i: number) => string }
> = Object.fromEntries(
  (
    [
      ['bedo', 8, 9, -1, stride],
      ['bedoT', 8, 9, -1, talkF],
      ['bedoA', 8, 12, -1, rageF],
      ['bedoL', 9, 8, 0, laser],
      ['bedoLA', 9, 8, 0, mad(laser)],
      ['bedoP', 7, 8, 0, prompts],
      ['bedoR', 7, 8, 0, ring],
      ['bedoC', 7, 8, 0, summon],
      ['bedoCA', 7, 8, 0, mad(summon)],
      ['bedoK', 5, 8, 0, bow],
      ['bedoKA', 5, 8, 0, mad(bow)],
    ] as [string, number, number, number, (i: number) => Pose][]
  ).map(([k, n, fps, repeat, pose]) => [k, { n, fps, repeat, pose, name: (i: number) => `${k}_${i}` }]),
);

const BEDO_POSES: Record<string, () => Pose> = Object.fromEntries(
  Object.values(BEDO_ANIMS).flatMap((d) =>
    Array.from({ length: d.n }, (_, i) => [d.name(i), () => d.pose(i)] as const),
  ),
);
/** Kare adı → çizim (saf; testte `pixels()` okunur). */
export const BEDO_FRAMES: Record<string, () => Cel> = Object.fromEntries(
  Object.entries(BEDO_POSES).map(([k, p]) => [k, () => draw(p())]),
);

/** Kare başına göz yarıkları (72×72 kare pikseli): `[x0, x1]` dahil yatay aralık (yakın, uzak), `row` üst satır, `h` yükseklik. */
export interface BedoEye {
  slits: [[number, number], [number, number]];
  row: number;
  h: number;
  /** göz parlamasının rengi (0xRRGGBB): çekirdek, ana, açık; öfkeli karelerde kırmızı */
  col: { core: number; main: number; pale: number };
}
export const BEDO_EYES: Record<string, BedoEye> = Object.fromEntries(
  Object.entries(BEDO_POSES).map(([k, p]) => {
    const o = p(),
      [x, y] = rig(o).H,
      L = lit(o),
      n = (q: string) => parseInt(q.slice(1), 16);
    return [
      k,
      {
        slits: [
          [x + EYE_N[0], x + EYE_N[0] + 5],
          [x + EYE_F[0], x + EYE_F[0] + 3],
        ],
        row: y + EYE_N[1] + EYE_ROW,
        h: 2,
        col: { core: n(L.hi), main: n(L.c), pale: n(L.p) },
      } as BedoEye,
    ];
  }),
);

/** `GameScene.Enemy.atk`'nin buradan okunan dilimi (`systems/boss-attacks.ts AtkState`). */
interface AtkClock {
  t: Record<string, number>;
  beam?: Record<string, { t: number }>;
}
/**
 * Süren uyarılar (saf): sayaçlı saldırılarda `t` sıfıra inerken son `tele` ms, lazerde hattın kendi saati. `rage`
 * kapalıyken halka, açıkken prompt işlemez; `lead` maiyet çağrılabiliyor mu (`leadReady`, yoksa sayacı donuk kalır).
 */
export function bedoLive(atk: AtkClock, o: { rage: boolean; lead: boolean }): Record<string, number> {
  const live: Record<string, number> = {};
  for (const [id, a] of Object.entries(BEDO_ATK)) {
    if (id === 'laser') {
      const b = atk.beam?.laser;
      if (b) live.laser = b.t;
      continue;
    }
    if ((id === 'prompts' && o.rage) || (id === 'ring' && !o.rage) || (id === 'lead' && !o.lead)) continue;
    const t = atk.t[id],
      T = a.tele / 1000;
    if (t > 0 && t < T) live[id] = T - t;
  }
  return live;
}

/** Doku anahtarı (kareler `bedo_0`…`bedoKA_4`, 8 sütunlu ızgara). */
export const BEDO_TEX = 'boss_bedo';

/**
 * Boot: kareleri bir kez üretip `boss_bedo` dokusuna diz, animasyonları kur. Atlastaki eski `bedo`/`bedoA`
 * animasyonlarının yerine geçer (atlas animasyonlarından SONRA çağrılır; atlas kareleri durur). Çapa kare verisinde.
 */
export function buildBedo(scene: Phaser.Scene) {
  const tex = scene.textures;
  if (tex.exists(BEDO_TEX)) return;
  const names = Object.keys(BEDO_FRAMES),
    S = BEDO_SIZE,
    cols = 8,
    cv = document.createElement('canvas');
  cv.width = S * cols;
  cv.height = S * Math.ceil(names.length / cols);
  const cx = cv.getContext('2d')!,
    img = cx.createImageData(cv.width, cv.height);
  names.forEach((n, i) => {
    const d = BEDO_FRAMES[n]().pixels(),
      ox = (i % cols) * S,
      oy = Math.floor(i / cols) * S;
    for (let y = 0; y < S; y++)
      img.data.set(d.subarray(y * S * 4, (y + 1) * S * 4), ((oy + y) * cv.width + ox) * 4);
  });
  cx.putImageData(img, 0, 0);
  const t = tex.addCanvas(BEDO_TEX, cv)!;
  names.forEach((n, i) => {
    const f = t.add(n, 0, (i % cols) * S, Math.floor(i / cols) * S, S, S);
    if (!f) return;
    f.customPivot = true;
    f.pivotX = 0.5;
    f.pivotY = BEDO_PIVOT / S;
  });
  for (const [key, d] of Object.entries(BEDO_ANIMS)) {
    if (scene.anims.exists(key)) scene.anims.remove(key);
    scene.anims.create({
      key,
      frames: Array.from({ length: d.n }, (_, i) => ({ key: BEDO_TEX, frame: d.name(i) })),
      frameRate: d.fps,
      repeat: d.repeat,
    });
  }
}

/** Boss başına süren poz (Herkes Davetli kopyası olabilir). */
const POSES = new WeakMap<object, BedoPose>();
/**
 * Sahadaki Bedo'nun karesi: saldırırken saldırının kendi saatinden, yoksa öfkeli / konuşan / sakin yürüyüş.
 * Yalnız çizim: simülasyona, zamanlamaya ve RNG'ye dokunmaz.
 */
export function poseBedo(
  e: { spr: Phaser.GameObjects.Sprite },
  live: Record<string, number>,
  now: number,
  rage: boolean,
  talking: boolean,
) {
  const { spr } = e,
    pose = bedoPose(POSES.get(e) ?? null, live, now);
  if (pose) {
    POSES.set(e, pose);
    const f = bedoFrame(pose, now, rage);
    if (spr.anims.isPlaying) spr.anims.stop();
    if (spr.texture.key !== BEDO_TEX) spr.setTexture(BEDO_TEX, f);
    else if (spr.frame.name !== f) spr.setFrame(f);
    return;
  }
  POSES.delete(e);
  const want = rage ? 'bedoA' : talking ? 'bedoT' : 'bedo',
    a = spr.anims;
  if (a.isPlaying && a.currentAnim?.key === want) return;
  // üç yürüyüş aynı adımdan geçer: geçişte ayak sıçramaz
  const i = a.isPlaying ? (a.currentFrame?.index ?? 1) - 1 : 0;
  spr.play({ key: want, startFrame: i % BEDO_ANIMS[want].n });
}
