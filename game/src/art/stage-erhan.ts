import type { Pt } from './cel';
import { ERHAN_INK_POSES, ERHAN_PAL as P, erhanInkPose } from './erhan-ink-figure';
import { any, INK, InkPad, lee, MID, type InkFrame } from './pinar-ink';
import { CANVAS, stageFrame } from './stage-kit';
import {
  both,
  dab,
  ink,
  lift,
  limb,
  loc,
  out,
  poly,
  soft,
  tallPad,
  taper,
  type Loc,
  type Path,
  type Spot,
} from './stage-mehmet';

/**
 * Lodos Erhan, boydan (kayıt: `stage-look.ts`). Baş, kapüşon, ipler ve radar tutan el onaylı büyük figürden
 * (`erhan-ink-figure.ts`) piksel piksel alınır; önü yarı açık mont, kazak, kot ve spor ayakkabı burada. Duruş: ağırlık
 * sağdaki bacakta, öbürü rüzgâra karşı yana açık; bir elde radar, öbür el kotun cebinde (başparmak dışarıda). Rüzgâr
 * sağdan eser: saç, ipler ve montun eteği hep sola gider. Boy 6,2 baş.
 */
const ROW = 5,
  WIND = -0.75,
  JEAN = { base: '#456aa3', sh: '#2c4674', hi: '#7b9ed2', roll: '#9dbbe4', stitch: '#d9a55c' },
  KNIT = { base: '#efe7d3', sh: '#bfb499' },
  SHOE = { base: '#66708c', sh: '#454d68', hi: '#a3aecb', sole: '#f4f6fb', soleSh: '#b9c0d2' };

/** kalınlıklı yolun arası yumuşar */
const smoothPath = (p: Path, n = 5): Path =>
  p.slice(1).flatMap((c, i): Path => {
    const b = p[i],
      a = p[i - 1] ?? b,
      d = p[i + 2] ?? c;
    return Array.from({ length: i === p.length - 2 ? n + 1 : n }, (_, q): [number, number, number] => {
      const t = q / n,
        f = (k: 0 | 1 | 2) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      return [f(0), f(1), Math.max(0.6, f(2))];
    });
  });

// ---------- bacaklar
function shoes(pad: InkPad) {
  const one = (m: ReturnType<typeof soft>, soleY: number, cap: ReturnType<typeof soft>, rim: boolean) =>
    ink(pad, m, SHOE.base, [
      [SHOE.sh, lee(m, 7, 3)],
      [SHOE.sole, both(m, cap)],
      ...(rim ? ([[P.rim, both(lee(m, 1.9, 0), (_, y) => y < soleY)]] as Spot[]) : []),
      [SHOE.sole, (_, y) => y > soleY],
      [
        SHOE.soleSh,
        both(
          (_, y) => y > soleY,
          any((_, y) => y > soleY + 3.4, lee(m, 8, 0)),
        ),
      ],
    ]);
  one(
    soft(
      [-32, 538],
      [-29, 552],
      [-31, 563],
      [-50, 565],
      [-74, 565],
      [-85, 562],
      [-87, 555],
      [-80, 549],
      [-70, 543],
      [-64, 536],
    ),
    558,
    soft([-92, 546], [-76, 548], [-73, 558], [-92, 566]),
    false,
  );
  one(
    soft(
      [9, 540],
      [7, 554],
      [9, 566],
      [30, 568.4],
      [50, 568],
      [58, 564],
      [58, 557],
      [53, 551],
      [47, 545],
      [44, 538],
    ),
    561,
    soft([62, 548], [49, 551], [46, 561], [62, 570]),
    true,
  );
}
function jeans(pad: InkPad) {
  // basan bacak
  const r = soft(
    [-4, 256],
    [42, 256],
    [49, 296],
    [51, 336],
    [47, 388],
    [42, 430],
    [42, 474],
    [45, 516],
    [47, 546],
    [27, 549],
    [7, 546],
    [6, 516],
    [4, 474],
    [3, 430],
    [3, 388],
    [2, 336],
    [-2, 304],
  );
  ink(pad, r, JEAN.base, [
    [JEAN.sh, lee(r, 11, 0)],
    [JEAN.hi, soft([17, 330], [22, 328], [24, 384], [21, 418], [17, 380])],
    [JEAN.hi, soft([18, 452], [21, 452], [23, 500], [20, 526], [17, 500])],
    [JEAN.sh, limb(1, [38, 428], [27, 434], [16, 433])],
    [JEAN.sh, limb(0.9, [36, 440], [28, 443])],
    [JEAN.sh, soft([10, 520], [26, 528], [43, 520], [42, 526], [26, 534], [11, 527])],
    [P.rim, both(lee(r, 1.9, 0), (_, y) => y > 330)],
  ]);
  // yana açık bacak: rüzgâr kumaşı arkaya iter
  const l = soft(
    [-40, 256],
    [4, 256],
    [1, 304],
    [-6, 338],
    [-14, 388],
    [-20, 430],
    [-25, 474],
    [-29, 516],
    [-32, 544],
    [-50, 548],
    [-71, 543],
    [-70, 516],
    [-65, 490],
    [-64, 466],
    [-58, 430],
    [-56, 388],
    [-51, 338],
    [-46, 296],
  );
  ink(pad, l, JEAN.base, [
    [JEAN.sh, lee(l, 10, 1)],
    [JEAN.hi, soft([-34, 326], [-29, 328], [-32, 384], [-38, 420], [-37, 380])],
    [JEAN.hi, soft([-43, 452], [-39, 452], [-43, 500], [-48, 526], [-48, 500])],
    [JEAN.sh, limb(1, [-22, 432], [-34, 438], [-46, 436])],
    [JEAN.sh, limb(0.9, [-58, 470], [-50, 476], [-42, 476])],
    [JEAN.sh, soft([-67, 516], [-50, 526], [-33, 518], [-33, 524], [-50, 532], [-67, 522])],
  ]);
  // kıvrık paça: denimin açık içi
  for (const m of [
    soft([-73, 534], [-50, 540], [-29, 535], [-30, 546], [-50, 551], [-74, 545]),
    soft([5, 536], [26, 541], [48, 536], [49, 547], [27, 552], [5, 548]),
  ])
    ink(pad, m, JEAN.roll, [[JEAN.hi, lee(m, 9, 2)]]);
}
function knit(pad: InkPad) {
  const m = soft([-38, 196], [38, 196], [41, 232], [42, 262], [0, 268], [-41, 262], [-40, 232]);
  ink(pad, m, KNIT.base, [
    [KNIT.sh, (u) => u > 4],
    [KNIT.sh, limb(0.9, [-26, 238], [-16, 243], [-6, 242])],
    // lastikli etek
    [
      KNIT.sh,
      both(
        (_, y) => y > 257,
        (u) => (Math.floor(u) & 3) < 2,
      ),
    ],
    [KNIT.sh, limb(0.6, [-42, 255.6], [0, 260], [42, 255.6])],
  ]);
}

// ---------- mont
/** iki halin arası: nokta nokta (`b` 0 duran kumaş, 1 bora) */
const mix = (b: number, ...p: [calm: Pt, blown?: Pt][]): Pt[] =>
  p.map(([a, c]): Pt => (b && c ? [a[0] + (c[0] - a[0]) * b, a[1] + (c[1] - a[1]) * b] : a));
/** eteğin arkası: bacakların gerisinde uçuşan iç yüz. `g` 0…1 rüzgârın dalgası, `b` 0…1 bora */
function tail(pad: InkPad, g: number, b: number) {
  const m = soft(
    ...mix(
      b,
      [[-46, 236]],
      [
        [-60, 270],
        [-66, 262],
      ],
      [
        [-78 - g * 3, 298],
        [-95, 282 - g * 4],
      ],
      [
        [-88 - g * 4, 318 - g * 4],
        [-106, 288 - g * 7],
      ],
      [
        [-87 - g * 4, 321 - g * 4],
        [-105, 292 - g * 7],
      ],
      [
        [-72, 327 - g * 2],
        [-92, 312 - g * 3],
      ],
      [
        [-52, 336],
        [-66, 330],
      ],
      [
        [-24, 334],
        [-34, 335],
      ],
      [[10, 330]],
      [[38, 332]],
      [[48, 300]],
      [[46, 236]],
    ),
  );
  ink(pad, m, P.hoodIn, [
    [P.hoodSh, limb(1.4, [-52, 268], [-68, 296], [-74, 316])],
    [P.hoodSh, limb(1.2, [-10, 300], [-14, 326])],
  ]);
}
function coat(pad: InkPad, g: number, b: number) {
  // sağ ön: rüzgâr bedene yapıştırır, kenarı sola döner
  const r = soft(
    [10, 122],
    [36, 122],
    [52, 128],
    [62, 137],
    [57, 168],
    [53, 205],
    [51, 246],
    [55, 288],
    [58, 322],
    [44, 330],
    [24 - b * 4, 326],
    [6 - g * 4 - b * 14, 331 - b * 3],
    [2 - g * 3 - b * 14, 318 - b * 4],
    [11 - b * 6, 290],
    [12, 258],
    [3, 216],
    [0, 196],
    [0, 140],
  );
  ink(pad, r, P.hood, [
    [P.hoodSh, soft([36, 150], [64, 140], [64, 336], [42, 336], [38, 290], [32, 244], [40, 200])],
    [P.hoodSh, soft([10, 246], [22, 238], [38, 236], [24, 244], [15, 254])],
    [P.hoodSh, limb(1.2, [20, 326], [26, 304], [25, 280])],
    [P.hoodHi, soft([15, 262], [18, 262], [20, 292], [14, 314], [16, 290])],
    [P.rim, both(lee(r, 2.2, 0), (u, y) => y > 210 && u > 40)],
  ]);
  // sol ön: önü açılır, eteği uçar
  const l = soft(
    [-8, 122],
    [-36, 122],
    [-52, 128],
    [-62, 137],
    [-57, 168],
    [-53, 204],
    [-52, 238],
    ...mix(
      b,
      [
        [-60, 262],
        [-63, 253],
      ],
      [
        [-72 - g, 280 - g * 2],
        [-79, 262 - g * 2],
      ],
      [
        [-86 - g * 3, 290 - g * 5],
        [-96, 261 - g * 7],
      ],
      [
        [-95 - g * 2, 292 - g * 8],
        [-105, 254 - g * 12],
      ],
      [
        [-96 - g * 2, 294 - g * 8],
        [-107, 257 - g * 12],
      ],
      [
        [-90 - g * 2, 306 - g * 5],
        [-107, 273 - g * 8],
      ],
      [
        [-82 - g, 308 - g],
        [-99, 280 - g * 5],
      ],
      [
        [-74, 318 - g * 2],
        [-95, 294 - g * 4],
      ],
      [
        [-62, 330],
        [-81, 310 - g * 2],
      ],
      [
        [-52, 323],
        [-69, 304],
      ],
      [
        [-44, 292],
        [-55, 282],
      ],
      [
        [-33, 262],
        [-37, 258],
      ],
    ),
    [-15, 234],
    [0, 212],
    [2, 190],
    [2, 140],
  );
  ink(pad, l, P.hood, [
    [P.hoodHi, soft([-46, 140], [-38, 134], [-34, 138], [-40, 150], [-46, 166])],
    [P.hoodHi, soft([-36, 168], [-26, 162], [-16, 163], [-27, 169], [-34, 182])],
    [P.hoodSh, soft([-66, 172], [-50, 190], [-42, 226], [-50, 252], [-60, 262], [-66, 230])],
    [P.hoodSh, soft([-8, 214], [-24, 226], [-40, 250], [-34, 236], [-22, 218], [-10, 206])],
    // eteğin dalgası: iki kıvrım
    ...((b < 0.5
      ? [
          [
            P.hoodSh,
            soft([-54, 262], [-66, 284], [-90, 299 - g * 6], [-82, 306 - g], [-68, 294], [-58, 274]),
          ],
          [P.hoodHi, soft([-50, 268], [-53, 292], [-64, 316], [-61, 294], [-54, 274])],
          [P.hoodHi, soft([-66, 274], [-78 - g, 288 - g * 2], [-92 - g, 294 - g * 7], [-80, 291 - g * 2])],
        ]
      : [
          // borada kumaş gerilir: kalçadan uca uzun kıvrımlar
          [P.hoodSh, soft([-58, 256], [-78, 272], [-106, 264 - g * 9], [-99, 280 - g * 4], [-80, 282])],
          [P.hoodSh, soft([-52, 264], [-66, 288], [-90, 298 - g * 4], [-78, 309], [-68, 300])],
          [P.hoodHi, limb(1.5, [-66, 257], [-84, 264 - g * 2], [-104, 257 - g * 11])],
          [P.hoodHi, limb(1.3, [-60, 268], [-74, 285], [-92, 288 - g * 4])],
        ]) as Spot[]),
  ]);
  // açılan kenarın dönen iç yüzü
  const f = soft(
    [0, 208],
    [-12, 226],
    ...mix(
      b,
      [
        [-31, 254],
        [-35, 251],
      ],
      [
        [-43, 288],
        [-55, 280],
      ],
      [
        [-52, 321],
        [-70, 303],
      ],
      [
        [-45, 316],
        [-62, 301],
      ],
      [
        [-35, 288],
        [-46, 276],
      ],
      [
        [-23, 256],
        [-26, 252],
      ],
    ),
    [-6, 232],
    [3, 216],
  );
  ink(
    pad,
    f,
    P.hoodIn,
    [[P.hoodSh, limb(0.9, [-4, 218], [-25 - b * 5, 252 - b], [-39 - b * 12, 288 - b * 10])]],
    1,
  );
  // fermuar: göğse kadar kapalı
  dab(pad, limb(0.9, [0.6, 146], [0.6, 212]), INK);
  dab(pad, limb(0.6, [3, 154], [3, 208]), P.hoodSh, [P.hood]);
  ink(pad, poly([-1.6, 208], [3.4, 208], [4, 219], [-2.2, 219]), P.cord, [[P.cordSh, (u) => u > 1.4]], 1);
}

// ---------- kollar
/** `turn`: kol omuzdan yana açılır (rad) */
function upper(pad: InkPad, s: 1 | -1, turn = 0) {
  const c = Math.cos(turn),
    n = Math.sin(turn),
    S = (...p: Pt[]) =>
      p.map(([u, y]): Pt => {
        const q: Pt = [-u * s, y];
        if (!turn) return q;
        const [dx, dy] = [q[0] - 56 * s, y - 142];
        return [56 * s + dx * c + dy * n * s, 142 + dy * c - dx * n * s];
      }),
    m = soft(
      ...S(
        [-44, 126],
        [-55, 129],
        [-65, 137],
        [-71, 150],
        [-76, 180],
        [-84, 210],
        [-94, 234],
        [-93, 250],
        [-82, 255],
        [-69, 248],
        [-60, 222],
        [-55, 194],
        [-51, 168],
        [-49, 146],
      ),
    );
  ink(pad, m, P.hood, [
    [P.hoodSh, lee(m, s > 0 ? 10 : 7, 2)],
    [P.hoodHi, both(m, limb(s < 0 ? 2.2 : 1.3, ...S([-51, 131], [-61, 138], [-66, 150], [-70, 174])))],
    [P.hoodSh, limb(1, ...S([-84, 226], [-74, 230], [-66, 228]))],
    ...(s > 0 ? ([[P.rim, lee(m, 2.2, 0)]] as Spot[]) : []),
  ]);
}
/** Cepteki el: sırtı ve başparmağı görünür, dört parmak kotun içinde. */
function pocket(pad: InkPad) {
  const f: Loc = { o: [-37, 262], a: 0.86 },
    b = loc(f, soft([-8, -7], [5, -9], [16, -11.6], [28, -10], [30, 10], [16, 11], [5, 9], [-8, 7]));
  ink(pad, b, P.skin, [[P.skinSh, lee(b, -1, 5)]]);
  // cebin ağzı parmakları örter
  const denim = loc(f, poly([15, -16], [40, -16], [40, 15], [13, 13.6]));
  dab(pad, denim, JEAN.base, [P.skin, P.skinSh, INK]);
  dab(pad, loc(f, limb(1.1, [15.4, -15], [14.4, 0], [13, 12.6])), INK);
  dab(pad, loc(f, limb(0.6, [18, -14], [17, 0], [15.6, 11])), JEAN.stitch, [JEAN.base, JEAN.sh]);
  // başparmak dışarıda, kotun üstünde
  const th = loc(f, taper([4, -5.6, 4.2], [14, -12, 3.6], [24, -12.6, 2.8]));
  ink(pad, th, P.skin, [[P.skinSh, lee(th, 0.6, 2.4)]]);
  dab(pad, loc(f, limb(2.6, [3, -3.6], [7, -5])), P.skin, [INK]);
  // ön kol
  const e: Pt = [-80, 240],
    w = out(f, [-14, 0]),
    m = taper([...e, 14.8], [(e[0] + w[0]) / 2, (e[1] + w[1]) / 2 + 2, 13.6], [...w, 11]),
    body = both(
      m,
      loc(f, (x) => x < -9),
    ),
    cuff = loc(f, poly([-15, -10.4], [-7, -9.4], [-7, 9.4], [-15, 10.4]));
  ink(pad, body, P.hood, [
    [P.hoodSh, lee(m, 2, 7)],
    [P.hoodHi, both(m, (x, y) => m(x - 1, y - 4) && !m(x - 1.6, y - 6.4))],
    [P.hoodSh, limb(0.9, [-70, 234], [-68, 242], [-72, 248])],
  ]);
  ink(pad, cuff, P.hood, [[P.hoodSh, lee(cuff, 0, 5)]]);
  for (const y of [-6, -2, 2, 6]) dab(pad, loc(f, limb(0.6, [-14, y], [-8, y])), P.hoodSh, [P.hood]);
  dab(pad, limb(6.4, [-81, 241], [-79, 234]), P.hood, [INK]);
}

/** Borada kapüşon: ensenin arkasında havayla dolar, ucu sola savrulur; ağzı üstte karanlık. `b` 0…1 */
function billow(pad: InkPad, b: number, g: number) {
  const L = (x: number, y: number, x1: number, y1: number): Pt => [
      x + (x1 - x) * b,
      y + (y1 - y) * b - g * 3,
    ],
    m = soft(
      [-24, 128],
      [-24, 100],
      L(-38, 97, -46, 87),
      L(-50, 95, -68, 80),
      L(-58, 98, -86, 70),
      L(-61, 101, -97, 66),
      L(-61, 106, -92, 80),
      L(-60, 113, -84, 98),
      L(-58, 122, -72, 113),
      [-52, 134],
    );
  ink(pad, m, P.hood, [
    [P.hoodSh, lee(m, -4, 8)],
    [P.hoodHi, limb(1.7, L(-48, 102, -62, 90), L(-56, 102, -80, 81), L(-59, 104, -91, 72))],
    [P.hoodSh, limb(1, [-40, 116], L(-52, 110, -66, 99), L(-59, 106, -86, 82))],
    [P.hoodIn, soft([-24, 100], L(-38, 97, -46, 87), L(-50, 95, -68, 79), L(-46, 98, -56, 88), [-34, 102])],
  ]);
}
/** borada kapüşonun ipleri: düğümden sola, havada */
function cords(pad: InkPad, g: number) {
  for (const p of [
    [
      [13, 142, 1.8],
      [4, 149, 1.7],
      [-9, 149 - g, 1.7],
      [-19, 153 - g * 3, 2.7],
    ],
    [
      [-13, 142, 1.8],
      [-24, 147, 1.7],
      [-36, 142 - g, 1.7],
      [-47, 143 - g * 5, 2.7],
    ],
  ] as Path[]) {
    const m = taper(...p);
    ink(pad, m, P.cord, [[P.cordSh, lee(m, 0.6, 1.2)]], 1);
  }
}
/** borada başın arkasından kopan uzun tutamlar */
function tufts(pad: InkPad, b: number, w: number) {
  const list: Path[] = [
      [
        [-6, 34, 8],
        [-38, 19, 6.4],
        [-60, 14, 3.6],
        [-78, 17, 1],
      ],
      [
        [-14, 40, 8],
        [-44, 29, 6.6],
        [-70, 28, 3.6],
        [-90, 34, 1],
      ],
      [
        [-18, 48, 7],
        [-44, 43, 5.6],
        [-66, 46, 3.2],
        [-83, 56, 1],
      ],
      [
        [-22, 56, 6],
        [-40, 57, 4.4],
        [-56, 64, 2.4],
        [-66, 74, 0.9],
      ],
    ],
    all = list.map((q, i) =>
      taper(
        ...smoothPath(
          q.map(([x, y, r], k): [number, number, number] => {
            const s = k / 3;
            return [x * (1 - s * 0.35 * (1 - b)), y + Math.sin(w * 1.7 + i * 2 + s * 2.4) * 4 * s, r];
          }),
        ),
      ),
    );
  ink(pad, any(...all), P.hair);
  for (const m of all) {
    dab(pad, both(m, lee(m, 0, 2.4)), P.hairMid, [P.hair]);
    dab(
      pad,
      both(m, (x, y) => m(x, y - 1.6) && !m(x, y - 3)),
      P.hairHi,
      [P.hair],
    );
  }
}

/** kapüşon, boyun, ipler: büyük figürün gövdesinden aynen */
const HOOD = any(
    soft(
      [-55, 90],
      [55, 90],
      [55, 122],
      [40, 137],
      [24, 146],
      [6, 153],
      [-6, 153],
      [-24, 146],
      [-40, 137],
      [-55, 122],
    ),
    limb(3.7, [-13, 140], [-15, 156], [-26, 164]),
    limb(3.7, [13, 140], [11, 154], [0, 161]),
  ),
  /** ipler hariç: borada `cords` çizer */
  COLLAR = soft(
    [-55, 90],
    [55, 90],
    [55, 122],
    [40, 137],
    [24, 146],
    [6, 153],
    [-6, 153],
    [-24, 146],
    [-40, 137],
    [-55, 122],
  );
/** radar tutan kolun büyük figürdeki yerinden kayması (px) */
const HELD: Pt = [-1, 36],
  /** büyük figürde radarın ortası; bilek ondan bu kadar aşağıda */
  RADAR: Pt = [83, 121],
  WRIST = 51;
/** ekran bir basamak parlar */
const BRIGHT: Record<string, string> = {
  [P.glass]: P.glassHi,
  [P.glassHi]: P.boxSh,
  [P.ring]: P.sweep,
  [P.sweep]: '#ffffff',
};
type Look = Omit<Parameters<typeof erhanInkPose>[0], 'front' | 'under' | 'body' | 'head'>;
/** Bir pozun değişen yanları; boş poz bekleyişin 0. karesidir. Yüz, oran, kıyafet, cepteki el ve ayaklar hep aynı. */
export interface ErhanPose extends Look {
  /** gövde ve başın inişi, omuzun yana kayması (px); etek ve ayaklar yerinde */
  dip?: number;
  lean?: number;
  /** eteğin dalgası 0…1; bora 0…1: etek uçar, kapüşon dolar, ipler gerilir */
  gust?: number;
  blow?: number;
  /** radarın tarama adımı 0–4: beşi bir tam tur */
  sweep?: number;
  /** radar kalkar: ortası ve dirsek (büyük figürün pikseli); `lit` ekran parlar */
  held?: { o: Pt; elbow: Pt; lit?: boolean };
  /** gövdenin arkasında / en önde, figür kaymadan (tuvalde sabit) */
  under?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
/** kalkan ön kol: dirsekten bileğe, ucunda lastikli manşet */
function foreUp(pad: InkPad, e: Pt, w: Pt) {
  const f: Loc = { o: w, a: Math.atan2(w[1] - e[1], w[0] - e[0]) },
    m = taper([...e, 15], [(e[0] + w[0]) / 2 + 1, (e[1] + w[1]) / 2, 13.8], [...w, 11.2]),
    body = both(
      m,
      loc(f, (x) => x < -4),
    ),
    cuff = loc(f, poly([-7, -11.4], [3, -10.2], [3, 10.2], [-7, 11.4]));
  ink(pad, body, P.hood, [
    [P.hoodSh, lee(m, 7, 3)],
    [P.hoodHi, both(m, (x, y) => m(x - 4, y) && !m(x - 7, y))],
    [P.hoodSh, limb(0.9, [e[0] - 10, e[1] - 16], [e[0] - 3, e[1] - 12], [e[0] + 4, e[1] - 14])],
    [P.rim, lee(m, 2.2, 0)],
  ]);
  ink(pad, cuff, P.hood, [[P.hoodSh, lee(cuff, 5, 2)]]);
  for (const y of [-6, -2, 2, 6]) dab(pad, loc(f, limb(0.6, [-6, y], [2, y])), P.hoodSh, [P.hood]);
}
/** Tek kare. */
export function erhanPose({
  dip = 0,
  lean = 0,
  gust = 0,
  blow = 0,
  sweep = 0,
  held,
  under,
  over,
  ...face
}: ErhanPose = {}): InkFrame {
  const pad = tallPad(ROW),
    look = { wind: WIND, wave: 0, look: 2, ...face },
    at: Pt = [lean, dip],
    free = [0, 0] as Pt,
    // omuz tam, kalça hiç: gövde belden yatar
    warp =
      lean &&
      ((x: number, y: number): Pt => {
        const q = Math.max(0, Math.min(1, (y - 1100) / 1000));
        return [x - (lean / CANVAS.k) * (1 - q * q * (3 - 2 * q)), y];
      });
  under?.(pad);
  pad.shift = [0, dip];
  tail(pad, gust, blow);
  pad.shift = free;
  shoes(pad);
  jeans(pad);
  pad.warp = warp || null;
  pad.shift = [0, dip];
  knit(pad);
  coat(pad, gust, blow);
  // gövde ve baş ayrı alınır: istenmeyen yarı tuvalin dışına kayar
  pad.warp = null;
  pad.shift = at;
  if (blow) billow(pad, blow, gust);
  erhanInkPose({ ...look, head: [900, 0], front: (p) => lift(pad, p, ROW, blow ? COLLAR : HOOD) });
  if (blow) cords(pad, gust);
  pad.warp = warp || null;
  pad.shift = [0, dip];
  upper(pad, -1);
  upper(pad, 1, held ? 0.1 : 0);
  pocket(pad);
  pad.warp = null;
  pad.shift = at;
  if (blow) tufts(pad, blow, look.wave);
  erhanInkPose({ ...look, body: [900, 0], head: [-900, 0], front: (p) => lift(pad, p, ROW) });
  const arm = new InkPad(CANVAS.w, 290, CANVAS.k, [MID, 44], [CANVAS.at[0], 1], 2, 3);
  ERHAN_INK_POSES[sweep].front(arm);
  if (held) {
    const { o, lit } = held,
      elbow: Pt = [held.elbow[0] - lean * 0.85, held.elbow[1]];
    if (lit) arm.d.forEach((c, i) => c && BRIGHT[c] && (arm.d[i] = BRIGHT[c]));
    // dirsek kalçaya yakın: gövde yatarken az kayar
    foreUp(pad, elbow, [o[0] + 1, o[1] + WRIST]);
    dab(pad, limb(7, [elbow[0] - 5, elbow[1] - 4], [elbow[0] - 9, elbow[1] - 14]), P.hoodSh, [INK]);
    pad.shift = [at[0] + Math.round(o[0] - RADAR[0]), at[1] + Math.round(o[1] - RADAR[1])];
    lift(pad, arm, ROW, (u, y) => u > 44 && y < RADAR[1] + WRIST - 3);
  } else {
    pad.shift = [HELD[0] + lean, HELD[1] + dip];
    lift(pad, arm, ROW, (u) => u > 44);
  }
  pad.shift = free;
  over?.(pad);
  return stageFrame(pad);
}
export interface ErhanIdle {
  /** nefes: üst gövde 1 px iner */
  t?: 0 | 1;
  blink?: boolean;
  /** saç tutamlarının dalgası */
  wave?: number;
  gust?: number;
  sweep?: 0 | 1 | 2 | 3 | 4;
}
export const stageErhan = ({ t = 0, blink = false, ...o }: ErhanIdle = {}): InkFrame =>
  erhanPose({ ...o, dip: t, eyes: blink ? 'shut' : 'calm' });
export const ERHAN_IDLE: readonly (() => InkFrame)[] = [
  () => stageErhan(),
  () => stageErhan({ wave: 1, gust: 0.5, sweep: 1 }),
  () => stageErhan({ t: 1, wave: 2, gust: 1, sweep: 2 }),
  () => stageErhan({ t: 1, wave: 3, gust: 0.6, sweep: 3 }),
  () => stageErhan({ blink: true, wave: 4, gust: 0.2, sweep: 4 }),
];
/** tabanların [x, y, yarı en]i: eksene ve taban satırına göre piksel */
export const ERHAN_FEET: [number, number, number][] = [
  [-58, -3, 27],
  [33, 0, 25],
];
/** taban satırı (tuvalde) */
export const ERHAN_SOLE = 568 + ROW;
