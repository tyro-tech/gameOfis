import { Cel, tones, toneOf, type Pt, type Tones } from './cel';
import type { EntranceArt } from './entrance-art';

/**
 * Sizi Ararız'ın giriş sahnesi (Survivor 18:00 finali, ADR 0022; Cenk 2026-12-22 "anime gibi imza hareketiyle"): bir
 * elinde özgeçmişiniz açık, öbür elinde ahize; gülümseyerek okur, kimseyle konuşmaz. Sonra dosya kapanır ve kapak
 * telefonun kablosunu keser. Ayakları ve gülümsemesi yerinden oynamaz, yalnız gözleri ilk kez açılır: tehdit telaşta
 * değil nezakette. VS'te kesik kablolu ahize hâlâ kulağındadır ("Sizi ararız").
 *
 * Kimlik sahadaki ve büstteki gibi (ui/bossArt.ts `sizi`): mavi-gri takım, koyu mavi kravat, yan ayrımlı kusursuz saç,
 * askıda yazısız yaka kartı, renkli sekmeli mavi aday dosyası, sabit dişli gülümseme. 120×140 kare, sola (kahramana)
 * bakan 3/4 ön; poz = eklem noktaları (`Rig`), motor yalnız `EntranceArt`'ı bilir (ui/boss-entrance.ts).
 *
 * Kareler: `prep0..1` okuma ve kibar baş eğişi, `eye` aralanan göz (bakış kesiti), `snap0..1` dosyanın kapanışı,
 * `cut0..2` donan poz (kablo uçları savrulur), `vs0..3` konuşma, dinleme, göz kırpma; `cv0..5` uçuşan özgeçmiş.
 */
const SUIT = tones('#23283f', '#3a4060', '#565d82', '#7a82a8', '#a0a8c8', '#c9d0e6');
const LAPEL = tones('#1b1f33', '#2e3352', '#474e72', '#676f95', '#8f97ba', '#b6bdd8');
const PANTS = tones('#1c2036', '#2c3150', '#434968', '#5f6689', '#7f87aa', '#a4abca');
const PANTS_FAR = tones('#161a2c', '#232740', '#353a56', '#4a5072', '#5f6689', '#7f87aa');
const SHOE = tones('#0a090d', '#15131a', '#24222e', '#3a3846', '#5a5868', '#a9a8bb');
const SHIRT = tones('#4a5078', '#8c95b8', '#b9c1d9', '#e4e8f2', '#fafbfd', '#ffffff');
const TIE = tones('#0f1233', '#161a40', '#232a66', '#323c90', '#4a57c4', '#8b98f2');
const SKIN = tones('#6b3c2c', '#a5684e', '#cb9072', '#efbd97', '#fbd9b6', '#fff3e0');
/** göz yuvası gölgesi: gözler açılınca alın ve göz çevresi kararır, gülümseme aydınlıkta kalır */
const SHADE = tones('#241c30', '#36293f', '#553d4c', '#7a5656', '#a37562', '#c9967a');
const HAIR = tones('#08090d', '#10111a', '#1b1c29', '#292b3c', '#4b5068', '#8a92b4');
const BLUE = tones('#1d2258', '#2f388a', '#4854c4', '#6a7af2', '#8f9cff', '#d2d8ff');
const PHONE = tones('#06070e', '#10131f', '#1d2236', '#303852', '#59658c', '#c3cdec');
const CORD = tones('#0a0c18', '#1b2140', '#2c3566', '#46518c', '#6a76b4', '#c3cdec');
const PAGE = tones('#6d6757', '#b0a893', '#d3ccb8', '#f0ebdd', '#fbf8ef', '#ffffff');
const MOUTH = tones('#2c0b10', '#2c0b10', '#3a0f16', '#5a1a24', '#7a2a34', '#a04a52');
/** saha çizimiyle ortak renkler (art/sizi-art.ts) */
export const SIZI_TONES = {
  SUIT,
  LAPEL,
  PANTS,
  PANTS_FAR,
  SHOE,
  SHIRT,
  TIE,
  SKIN,
  SHADE,
  HAIR,
  BLUE,
  PHONE,
  CORD,
  PAGE,
};
const INK = '#15171c',
  GLOW = '#7a8cff',
  GLOW_HI = '#d8dfff',
  RULE = '#9a927e',
  COPPER = '#ffb45e',
  TABS = ['#ffd84d', '#5be0a3', '#ff7d8e'];

const W = 120,
  H = 140,
  FOOT = 134;

/** `smile`: kısık yay (bakış okunmaz); `peek` aralık; `slit` gölgede aralık (bakış kesiti); `open` ilk kez açık */
type Eyes = 'smile' | 'peek' | 'slit' | 'open';
type Quad = [Pt, Pt, Pt, Pt];
interface Rig {
  hip: Pt;
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  eyes: Eyes;
  /** ağzın açıklığı (px): 0 sabit gülümseme; köşeler hiç oynamaz */
  jaw: number;
  /** dosyayı tutan kol (izleyicinin solu): dirsek, el */
  L: [Pt, Pt];
  /** ahizeyi tutan kol: dirsek */
  R: Pt;
  /** yaka kartının savruluşu (derece yerine px kayma) */
  sway: number;
  /** ceket eteğinin açılması (px) */
  hem: number;
  /** ahizeden çıkan kablo; `cut` ise ucu kesik ve kıvılcımlı */
  cord: Pt[];
  cut?: boolean;
  /** kablo ahize kolunun arkasından geçer (VS: göğüs kalabalık olmasın) */
  cordBack?: boolean;
  /** kesilen kablonun yerde kalan parçası (ilk nokta kesik uç) */
  tail?: Pt[];
  /** açık dosya: sol ve sağ kapak dörtgeni (sü, sağü, sağa, sola); sırt ortak kenar */
  open?: [Quad, Quad];
  /** kapalı dosya: ön kapak dörtgeni ve kalınlığın kayması */
  shut?: { q: Quad; thick: Pt };
  slash?: (x: number, y: number) => string | null;
}

const rot = (o: Pt, a: number) => {
  const s = Math.sin(a),
    k = Math.cos(a);
  return {
    to: (u: number, v: number): Pt => [o[0] + u * k - v * s, o[1] + u * s + v * k],
    from: (x: number, y: number): Pt => [(x - o[0]) * k + (y - o[1]) * s, -(x - o[0]) * s + (y - o[1]) * k],
  };
};
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const flat = (n: number) => () => n;
/** dörtgenin içinde (s, t) ∈ [0,1]² noktası */
const at = (q: Quad, s: number, t: number): Pt => lerp(lerp(q[0], q[1], s), lerp(q[3], q[2], s), t);
const inset = (q: Quad, a: number, b: number, c: number, d: number): Quad => [
  at(q, a, b),
  at(q, 1 - c, b),
  at(q, 1 - c, 1 - d),
  at(q, a, 1 - d),
];

// ---------- parçalar ----------
function leg(c: Cel, ramp: Tones, hip: Pt, foot: Pt, dir: number) {
  const [x, y] = foot,
    knee = lerp(hip, foot, 0.5);
  // sivri, cilalı ayakkabı: burun dışa
  c.poly(
    SHOE,
    [
      [x - 5 * dir, y - 7],
      [x + 4 * dir, y - 7],
      [x + 12 * dir, y - 4],
      [x + 14 * dir, y - 1],
      [x + 13 * dir, y],
      [x - 6 * dir, y],
      [x - 6 * dir, y - 4],
    ],
    (_, b) => (b > y - 1.4 ? 1 : b > y - 3.4 ? 2 : 3),
  );
  c.line('#a9a8bb', [
    [x + 6 * dir, y - 5],
    [x + 9 * dir, y - 4],
  ]);
  const id = c.limb(ramp, [
    [hip[0], hip[1], 7.8],
    [knee[0], knee[1], 6.4],
    [x, y - 8, 5.6],
  ]);
  // ütü çizgisi: tepeden paçaya tek düz ışık; dizde tek kırık
  c.crease(id, 1, [
    [hip[0] - 1, hip[1] + 6],
    [knee[0] - 1, knee[1]],
    [x - 1, y - 6],
  ]);
  c.crease(id, -1, [
    [knee[0] - 5, knee[1] + 2],
    [knee[0], knee[1] + 3],
  ]);
  c.crease(id, -1, [
    [x - 5, y - 9],
    [x + 4, y - 11],
  ]);
}

function sleeve(c: Cel, s: Pt, el: Pt, ha: Pt) {
  const wr = lerp(el, ha, 0.72),
    id = c.limb(
      SUIT,
      [
        [...s, 7],
        [...lerp(s, el, 0.5), 6.2],
        [...el, 5.3],
        [...lerp(el, wr, 0.6), 5],
        [...wr, 4.7],
      ],
      { cast: [1, 2] },
    ),
    d = lerp(s, el, 0.78);
  c.crease(id, -1, [
    [d[0] - 4, d[1] - 2],
    [d[0] + 1, d[1] + 1],
    [d[0] + 5, d[1]],
  ]);
  c.crease(id, 1, [
    [d[0] - 4, d[1] - 4],
    [d[0] + 1, d[1] - 1],
  ]);
  c.crease(id, -1, [
    [el[0] - 3, el[1] + 2],
    [el[0] + 2, el[1] - 1],
  ]);
  c.limb(SHIRT, [
    [...lerp(el, ha, 0.78), 4.4],
    [...lerp(el, ha, 0.86), 4.3],
  ]);
}

function torso(c: Cel, r: Rig) {
  const T = rot(r.chest, r.tilt),
    P = T.to,
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]),
    e = r.hem;
  const id = c.poly(
    SUIT,
    [
      P(-7, -5),
      P(-17, -1.6),
      P(-22.5, 5),
      P(-19.4, 16),
      P(-17, 27),
      P(-18.4 - e * 0.4, len),
      P(-19.4 - e, len + 9),
      P(-3, len + 11),
      P(4, len + 11),
      P(20.4 + e, len + 9),
      P(19 + e * 0.4, len),
      P(17.4, 27),
      P(19.8, 16),
      P(22.5, 5),
      P(17, -1.6),
      P(8, -5),
    ],
    (x, y) => {
      const [u, v] = T.from(x, y),
        k = v / len;
      return toneOf(u / 25, (k - 0.5) * 0.85 - Math.sin(Math.max(0, k) * Math.PI) * 0.18);
    },
    { cast: [1, 2] },
    true,
  );
  const cr = (d: number, ...p: Pt[]) =>
    c.crease(
      id,
      d,
      p.map(([u, v]) => P(u, v)),
    );
  // ceket: omuz dikişi, düğmeden açılan iki kıvrım, cepler, etek yırtmacı
  cr(-1, [-18, 12], [-13, 15], [-10, 14]);
  cr(-1, [18, 12], [13, 16], [9, 15]);
  cr(-1, [-3, 27], [-9, 24], [-14, 24]);
  cr(1, [-4, 25.6], [-9, 22.6]);
  cr(-1, [2, 28], [9, 26], [15, 27]);
  cr(-1, [-16, 31], [-10, 30]);
  cr(-1, [-2, 30], [-3, len + 3], [-5, len + 11]);
  cr(1, [-19, len], [-20, len + 8]);
  c.line('#3a4060', [P(7, len - 4), P(16, len - 5)], id).line('#a0a8c8', [P(7, len - 5), P(16, len - 6)], id);
  c.line('#3a4060', [P(-15, len - 5), P(-9, len - 4)], id);
  // etekte açılan yırtmaç: pantolon görünür
  c.poly(PANTS, [P(-2, len + 2), P(3.4, len + 12), P(-6.4, len + 12)], flat(2), { edge: 'none' });

  // boyun, gömlek, kravat, yaka
  c.limb(SKIN, [
    [...P(0, -9), 6],
    [...P(0, 0), 5.8],
  ]);
  c.poly(SHIRT, [P(-8, -4), P(7, -4), P(5, 8), P(-1.6, 24), P(-7, 9)], (x) => (x < P(-2, 0)[0] ? 4 : 3), {
    edge: 'shade',
  });
  c.poly(SKIN, [P(-4.6, -4), P(3.6, -4), P(-0.8, 1.6)], flat(2), { edge: 'none' });
  c.poly(TIE, [P(-3, 5), P(1.4, 5), P(2.4, 17), P(-1.4, 23.6), P(-4.6, 17)], (x, y) =>
    toneOf((x - P(-1, 0)[0]) / 5, (y - P(0, 13)[1]) / 26),
  );
  c.poly(TIE, [P(-3.8, 1), P(2.2, 1), P(1.4, 6), P(-3, 6)], (x) => (x < P(-1.4, 0)[0] ? 4 : 3));
  c.poly(SHIRT, [P(-7.4, -6), P(-3.4, -3), P(-1.4, 2), P(-6, 6), P(-9.4, -1)], flat(4), { cast: [0, 1] });
  c.poly(SHIRT, [P(6.6, -6), P(2.6, -3), P(0, 2), P(4.4, 6), P(9, -1)], flat(3), { cast: [0, 1] });
  // yakalar: keskin çentik
  c.poly(
    LAPEL,
    [P(-10, -3), P(-6.4, 6), P(-1.8, 25), P(-7, 20), P(-14.4, 10), P(-11, 7.4), P(-14, 4)],
    (x, y) => {
      const [u, v] = T.from(x, y);
      return u < -9 - (8 - v) * 0.2 ? 5 : 4;
    },
    { cast: [1, 1] },
  );
  c.poly(
    LAPEL,
    [P(9.4, -3), P(5.4, 6), P(-0.6, 25), P(6, 20), P(13.8, 10), P(10.4, 7.4), P(13.4, 4)],
    flat(3),
    {
      cast: [1, 1],
    },
  );
  c.px('#15171c', ...P(-1.4, 27.4))
    .px('#15171c', ...P(-0.4, 27.4))
    .px('#c9d0e6', ...P(-1.4, 26.4));

  // askı + yazısız yaka kartı (fotoğraf karesi ve iki çizgi)
  const b = P(9 + r.sway, 17 - Math.abs(r.sway) * 0.35);
  for (const o of [0, 1]) {
    c.line(o ? '#3e48a8' : GLOW, [P(8 + o, -2), [b[0] + o, b[1]]]);
    c.line(o ? '#3e48a8' : GLOW, [P(-8 + o, -2), P(-9 + o, 6)]);
  }
  const k = rot(b, -r.sway * 0.05).to;
  c.poly(BLUE, [k(-1.6, -1), k(2, -1), k(2, 1.6), k(-1.6, 1.6)], flat(2));
  c.poly(PAGE, [k(-5, 1), k(5.4, 1), k(5.4, 13), k(-5, 13)], flat(4), { cast: [1, 2] });
  c.poly(BLUE, [k(-5, 1), k(5.4, 1), k(5.4, 3.4), k(-5, 3.4)], flat(3), { edge: 'none' });
  c.poly(SUIT, [k(-3.6, 5), k(0, 5), k(0, 10), k(-3.6, 10)], flat(3), { edge: 'none' });
  c.line('#b0a893', [k(1.6, 6), k(4, 6)])
    .line('#b0a893', [k(1.6, 8.4), k(4, 8.4)])
    .line('#b0a893', [k(-3, 11.6), k(3, 11.6)]);
}

function headOf(c: Cel, r: Rig) {
  const R = rot(r.head, r.nod),
    P = R.to,
    [hx, hy] = r.head,
    box: [number, number, number, number] = [hx - 21, hy - 23, hx + 21, hy + 24],
    M = (p: Pt[]) => p.map(([u, v]) => P(u, v));
  const skull = (x: number, y: number) => {
    const [u, v] = R.from(x, y),
      ax = u / 14.2,
      ay = (v + 2) / 15,
      bx = (u + 1.8) / 11.4,
      by = (v - 7) / 12.2,
      q = ax * ax + ay * ay,
      j = bx * bx + by * by;
    if (q > 1 && j > 1) return 0;
    // fazla aydınlık, fazla düzgün: gölge yalnız kenarda
    return q <= 1 && (j > 1 || v < 5) ? toneOf(ax * 0.86, ay * 0.7) : toneOf(bx * 0.88, by * 0.55);
  };
  const id = c.fill(SKIN, box, skull, { cast: [1, 3] });
  // yakın kulak
  c.ball(SKIN, ...P(12.2, 2.6), 3.2, 4.6);
  c.px('#a5684e', ...P(12.4, 2)).px('#a5684e', ...P(12.4, 3.4));

  // gözler açılınca: alın ve göz yuvası gölgeye girer
  const dark = r.eyes === 'open' || r.eyes === 'slit';
  if (dark)
    c.fill(
      SHADE,
      box,
      (x, y) => {
        const [u, v] = R.from(x, y);
        // saç dibinden aşağı basamak basamak açılır, göz altında tene karışır (düz bant maske gibi okunuyordu)
        const e = v - 1.6 + ((u + 3) / 9) ** 2 * 1.5;
        return !skull(x, y) || e > 2.6 ? 0 : e > 1.7 ? 5 : e > 0.5 ? 4 : v > -3.6 ? 3 : v > -7.4 ? 2 : 1;
      },
      { edge: 'none' },
    );

  // saç: tek parça, yandan ayrık; ayrımın sağı yüksek dalga, tek tel oynamaz
  const hair = c.fill(
    HAIR,
    box,
    (x, y) => {
      const [u, v] = R.from(x, y),
        ax = (u - 0.4) / 15.2,
        ay = (v + 2.6) / 15.6,
        wx = (u - 0.6) / 10.4,
        wy = (v + 13.2) / 6.6,
        inn = ax * ax + ay * ay <= 1 || (wx * wx + wy * wy <= 1 && v < -9),
        line = u < -6 ? -10 + (-6 - u) * 0.75 : -11.4 + (u + 6) * 0.26;
      if (!inn || (v > line && !(u > 9.4 && v < 3.6))) return 0;
      return Math.min(4, toneOf(ax * 0.8, (v + 11) / 13));
    },
    { cast: [0, 2] },
  );
  // tarama: ayrımdan arkaya akan paralel çizgiler, üstte tek parıltı bandı
  c.line('#10111a', [P(-4.6, -13.4), P(3, -15.4), P(9.6, -12.6), P(12.8, -7.4)], hair);
  c.line('#4b5068', [P(-4.4, -14.8), P(2.6, -17), P(9, -14.6)], hair);
  c.line('#8a92b4', [P(-2.4, -16), P(2.6, -17.6), P(5.6, -17)], hair);
  c.line('#4b5068', [P(-3.4, -11.8), P(4, -12.6), P(9.6, -9.4)], hair);
  c.line('#4b5068', [P(-12.6, -7.6), P(-10.6, -11.6), P(-8.4, -13.6)], hair);
  c.line('#a5684e', [P(-6, -11), P(-5.4, -13.6)]).line('#08090d', [P(-5.2, -10.6), P(-4.6, -16.4)], hair); // ayrım

  // kaşlar: kibarca yukarı kavisli, hiçbir karede çatılmaz
  for (const p of [
    [P(-2.4, -5.6), P(1.6, -7.6), P(6.6, -6.4)],
    [P(-12.6, -5.8), P(-10.2, -7.4), P(-7.2, -6)],
  ] as Pt[][]) {
    c.line('#10111a', p);
    c.line(
      '#1b1c29',
      p.map(([x, y]) => [x, y + 1] as Pt),
    );
  }

  // gözler
  const eye = (cu: number, w: number) => {
    const v0 = 1,
      hw = w / 2,
      up = (a: number) => v0 - 3 * (1 - a * a);
    if (r.eyes !== 'smile') {
      const slit = r.eyes === 'slit',
        h = slit ? 2.6 : dark ? 4.2 : 1.7;
      c.fill(
        SHIRT,
        box,
        (x, y) => {
          const [u, v] = R.from(x, y),
            a = (u - cu) / hw;
          return Math.abs(a) < 1 &&
            skull(x, y) &&
            v > up(a) - 0.4 &&
            v < up(a) + h * Math.sqrt(1 - a * a) + 0.5
            ? 5
            : 0;
        },
        { edge: 'none' },
      );
      // iğne ucu iris: beyazın ortasında asılı, hep size dönük
      const [ix, iy] = P(cu - 0.6, dark && !slit ? v0 - 0.2 : v0 - 1.2).map(Math.round) as Pt;
      if (slit)
        c.box(GLOW, ix - 1, iy, 3, 2)
          .px(GLOW_HI, ix, iy)
          .px('#4854c4', ix - 1, iy + 1)
          .px('#4854c4', ix + 1, iy + 1);
      else if (dark) {
        for (const [a, b] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ])
          c.px(GLOW, ix + a, iy + b);
        c.px('#0f1233', ix, iy);
        c.line('#36293f', [P(cu - hw + 1.2, v0 + 1.6), P(cu, v0 + 2.4), P(cu + hw - 1.2, v0 + 1.6)]);
      } else c.box(GLOW, ix - 1, iy, 3, 1).px('#ffffff', ix, iy);
    } else c.line(GLOW, [P(cu - 1.6, v0 - 0.8), P(cu + 1.4, v0 - 0.8)]).px(GLOW_HI, ...P(cu - 0.6, v0 - 0.8));
    // üst kapak: gülen yay, kalın
    const arc: Pt[] = [
      [-hw - 0.4, v0 + 1],
      [-hw + 1, v0 - 1],
      [-hw * 0.4, v0 - 2.9],
      [hw * 0.4, v0 - 2.9],
      [hw - 1, v0 - 1],
      [hw + 0.6, v0 + 1],
    ].map(([a, b]) => P(cu + a, b));
    c.line(INK, arc).line(
      INK,
      arc.slice(1, -1).map(([x, y]) => [x, y - 1] as Pt),
    );
  };
  eye(-9.7, 6.6);
  eye(2, 9);

  // burun: ince, düz
  c.limb(
    SKIN,
    [
      [...P(-5.4, dark ? 2.6 : 0.4), 1.1],
      [...P(-6.6, 3.6), 1.7],
      [...P(-7.2, 5), 2.1],
    ],
    { edge: 'shade' },
  );
  c.line('#fff3e0', [P(-6.8, dark ? 3.4 : 1.6), P(-7.8, 4.2)])
    .px('#6b3c2c', ...P(-5.8, 6.8))
    .px('#6b3c2c', ...P(-8.2, 6.8));

  // gülümseme: köşeler sabit ve yukarıda, dişler hep görünür; konuşurken yalnız alt çene iner
  const uL = -13,
    uR = 5.2,
    uM = (uL + uR) / 2,
    half = (uR - uL) / 2,
    J = r.jaw,
    top = (u: number) => 11 - 3.4 * ((u - uM) / half) ** 2,
    low = (u: number) => 11 - 3.4 * ((u - uM) / half) ** 2 + (4.6 + J) * (1 - ((u - uM) / half) ** 2) + 0.7;
  c.fill(MOUTH, box, (x, y) => {
    const [u, v] = R.from(x, y);
    return u > uL && u < uR && v > top(u) - 0.5 && v < low(u) + 0.5 ? (v > top(u) + 4 && J > 2 ? 3 : 1) : 0;
  });
  if (J > 2)
    c.fill(
      tones('#8a2a3a', '#9c3444', '#b8404f', '#cc5560', '#e0757c', '#f4a0a0'),
      box,
      (x, y) => {
        const [u, v] = R.from(x, y),
          a = (u - uM + 0.6) / (half * 0.62),
          b = (v - low(uM) + 0.6) / 2.6;
        return a * a + b * b < 1 && v < low(u) - 0.5 ? 3 : 0;
      },
      { edge: 'none' },
    );
  c.fill(
    SHIRT,
    box,
    (x, y) => {
      const [u, v] = R.from(x, y);
      if (u < uL + 1.3 || u > uR - 1.3) return 0;
      const t = top(u) + 0.7,
        b = J ? Math.min(low(u) - 0.8, t + 3) : low(u) - 0.8;
      if (v < t || v > b) return 0;
      // diş aralıkları; kapalıyken alt-üst diş çizgisi
      if (!J && Math.abs(v - (t + b) / 2 - 0.2) < 0.5) return 3;
      return Math.abs((((u - uM) / 2.7) % 1) + (u < uM ? 1 : 0) - 0.5) > 0.36 ? 3 : 5;
    },
    { edge: 'none' },
  );
  c.line(
    '#6b3c2c',
    M([
      [uR - 0.2, 8],
      [uR + 1, 6.6],
    ]),
  );
  c.crease(id, -1, [P(uM - 3, low(uM) + 2), P(uM + 3, low(uM) + 2)]);
}

/** Ahize: kulaktan çeneye C; el arkasından kavrar. Dönüş: ağızlığın dibi (kablo oradan çıkar). */
function handset(c: Cel, r: Rig) {
  const P = rot(r.head, r.nod).to;
  c.limb(
    PHONE,
    [
      [...P(14.6, -3), 3.4],
      [...P(18.6, 1), 2.9],
      [...P(19.8, 7), 2.8],
      [...P(17.6, 13.4), 2.9],
      [...P(12.4, 17.6), 3.2],
    ],
    { cast: [-1, 2] },
  );
  c.ball(PHONE, ...P(13, -3.4), 3.6, 5, { cast: [-1, 1] });
  c.ball(PHONE, ...P(10.4, 18), 4.6, 3.8, { cast: [-1, 1] });
  c.line('#c3cdec', [P(17.6, -3.6), P(20.2, 0)])
    .px('#59658c', ...P(9, 17))
    .px('#59658c', ...P(11, 17.6));
}
function grip(c: Cel, r: Rig) {
  const P = rot(r.head, r.nod).to;
  // avuç arkada, dört parmak sapın önünde
  c.ball(SKIN, ...P(22, 9), 4.4, 6.4);
  for (let i = 0; i < 4; i++) {
    const [x, y] = P(19.6 - Math.abs(i - 1) * 0.5, 2.8 + i * 3.4);
    c.limb(
      SKIN,
      [
        [x + 3.4, y + 0.4, 2.1],
        [x - 2, y, 1.9],
      ],
      { edge: 'shade' },
    );
  }
}

/** Spiral kablo: tombul boncuk zinciri; kesikse ucunda iki bakır tel. */
function coil(c: Cel, pts: Pt[], cut: boolean) {
  const P = path(pts, 1),
    n = P.length,
    xs = P.map((p) => p[0]),
    ys = P.map((p) => p[1]);
  c.fill(
    CORD,
    [Math.min(...xs) - 3, Math.min(...ys) - 3, Math.max(...xs) + 3, Math.max(...ys) + 3],
    (x, y) => {
      let k = 0,
        q = 1e9;
      for (let i = 0; i < n; i++) {
        const d = (P[i][0] - x) ** 2 + (P[i][1] - y) ** 2;
        if (d < q) {
          q = d;
          k = i;
        }
      }
      const a = P[Math.max(0, k - 1)],
        b = P[Math.min(n - 1, k + 1)],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        // kablonun ışık yanı: üst sol kenar
        side = ((b[0] - a[0]) * (y - P[k][1]) - (b[1] - a[1]) * (x - P[k][0])) / L,
        lit = (b[0] - a[0] || 0.01) > 0 ? -side : side,
        // yay halkaları: eksene dik açık sıralar şişer, aralarında ince koyu çekirdek
        ring = (((k + side * 0.3) % 4) + 4) % 4 < 2.4;
      if (Math.sqrt(q) > (ring ? 3 : 1.4)) return 0;
      return ring ? (lit > 0.6 ? 5 : lit > -1.4 ? 4 : 3) : 1;
    },
    { cast: [1, 2] },
  );
  if (!cut) return;
  const e = P[n - 1],
    q = P[Math.max(0, n - 4)],
    a = Math.atan2(e[1] - q[1], e[0] - q[0]);
  for (const s of [-0.55, 0.1, 0.7]) {
    const L = s === 0.1 ? 5 : 4;
    c.line(COPPER, [
      [e[0] + Math.cos(a + s) * 1.5, e[1] + Math.sin(a + s) * 1.5],
      [e[0] + Math.cos(a + s) * L, e[1] + Math.sin(a + s) * L],
    ]);
    c.px('#fff1c4', e[0] + Math.cos(a + s) * L, e[1] + Math.sin(a + s) * L);
  }
}
/** açık Catmull-Rom, yaklaşık `step` px aralıkla */
function path(p: Pt[], step: number): Pt[] {
  const raw: Pt[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)],
      b = p[i],
      c = p[i + 1],
      d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < 24; k++) {
      const t = k / 24,
        f = (q: 0 | 1) =>
          0.5 *
          (2 * b[q] +
            (c[q] - a[q]) * t +
            (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t +
            (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      raw.push([f(0), f(1)]);
    }
  }
  raw.push(p[p.length - 1]);
  const out: Pt[] = [raw[0]];
  let acc = 0;
  for (let i = 1; i < raw.length; i++) {
    acc += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    if (acc >= step) {
      out.push(raw[i]);
      acc -= step;
    }
  }
  out.push(raw[raw.length - 1]);
  return out;
}

/** Özgeçmiş sayfası: fotoğraf karesi, satır çizgileri, boş damga halkası. Yazı yok. */
function sheet(c: Cel, q: Quad, photo: boolean) {
  c.poly(PAGE, q, (x, y) => (x + y < q[0][0] + q[0][1] + 14 ? 5 : 4), { edge: 'none' });
  if (photo) {
    c.poly(SUIT, inset(q, 0.12, 0.1, 0.5, 0.56), flat(4), { edge: 'none' });
    const h = at(q, 0.31, 0.22),
      s = at(q, 0.31, 0.38);
    c.ball(PANTS, h[0], h[1] + 1, 1.8, 2, { edge: 'none' });
    c.ball(PANTS, s[0], s[1] + 1, 3, 2, { edge: 'none' });
  }
  const row = (a: number, b: number, t: number) => c.line(RULE, [at(q, a, t), at(q, b, t)]);
  if (photo) {
    row(0.6, 0.88, 0.14);
    row(0.6, 0.8, 0.26);
    row(0.6, 0.88, 0.38);
  } else {
    row(0.12, 0.88, 0.14);
    row(0.12, 0.7, 0.26);
    row(0.12, 0.88, 0.38);
  }
  row(0.12, 0.88, 0.58);
  row(0.12, 0.76, 0.7);
  if (photo) row(0.12, 0.5, 0.82);
  else {
    const d = at(q, 0.66, 0.8);
    for (let k = 0; k < 10; k++)
      c.px(GLOW, d[0] + Math.cos((k / 10) * 6.283) * 3, d[1] + Math.sin((k / 10) * 6.283) * 2.6);
  }
}

function folder(c: Cel, r: Rig) {
  if (r.open) {
    const [a, b] = r.open;
    // sekmeler sağ sayfanın üstünden taşar
    TABS.forEach((t, i) => {
      const p = at(b, 0.18 + i * 0.26, 0);
      c.box(INK, p[0] - 1, p[1] - 4, 6, 5).box(t, p[0], p[1] - 3, 4, 4);
    });
    c.poly(BLUE, a, (x) => (x < a[0][0] + 3 ? 5 : 4), { cast: [2, 3] });
    c.poly(BLUE, b, flat(3), { cast: [2, 3] });
    sheet(c, inset(a, 0.1, 0.07, 0.04, 0.09), true);
    sheet(c, inset(b, 0.04, 0.07, 0.1, 0.09), false);
    c.line('#2f388a', [a[1], a[2]]).line(RULE, [at(b, 0.05, 0.08), at(b, 0.05, 0.9)]);
  }
  if (r.shut) {
    const { q, thick: d } = r.shut,
      back = q.map(([x, y]) => [x + d[0], y + d[1]] as Pt) as Quad;
    TABS.forEach((t, i) => {
      const p = at(back, 1, 0.16 + i * 0.24);
      c.box(INK, p[0] - 1, p[1] - 1, 5, 7).box(t, p[0], p[1], 3, 5);
    });
    c.poly(BLUE, back, flat(2), { cast: [2, 3] });
    const mid = q.map(([x, y]) => [x + d[0] * 0.5, y + d[1] * 0.5] as Pt) as Quad;
    c.poly(PAGE, inset(mid, -0.02, 0.02, -0.03, 0.03), flat(4), { edge: 'all' });
    c.poly(BLUE, q, (x, y) => {
      const s = x + y - q[0][0] - q[0][1];
      return s < 9 ? 5 : s < 44 ? 4 : 3;
    });
    // boş etiket ve boş damga halkası
    c.poly(BLUE, inset(q, 0.2, 0.2, 0.2, 0.56), flat(5), { edge: 'all' });
    c.line('#6a7af2', [at(q, 0.3, 0.32), at(q, 0.7, 0.32)]);
    const o = at(q, 0.62, 0.72);
    for (let k = 0; k < 18; k++)
      c.px('#d2d8ff', o[0] + Math.cos((k / 18) * 6.283) * 5.2, o[1] + Math.sin((k / 18) * 6.283) * 4.8);
  }
}

function draw(r: Rig): Cel {
  const c = new Cel(W, H),
    T = rot(r.chest, r.tilt).to,
    P = rot(r.head, r.nod).to;
  if (r.slash) c.light(r.slash);
  if (r.tail) coil(c, [...r.tail].reverse(), true);
  leg(c, PANTS_FAR, [r.hip[0] + 8, r.hip[1] + 4], [r.hip[0] + 11, FOOT], 1);
  leg(c, PANTS, [r.hip[0] - 8, r.hip[1] + 4], [r.hip[0] - 11, FOOT], -1);
  torso(c, r);
  headOf(c, r);
  if (r.cordBack) coil(c, [P(9.6, 21), ...r.cord], true);
  // ahize kolu: dirsek dışarıda, el başın yanında
  sleeve(c, T(18, 6), r.R, P(22, 11));
  handset(c, r);
  grip(c, r);
  if (r.cut && !r.cordBack) coil(c, [P(9.6, 21), ...r.cord], true);
  // dosya kolu, dosya, önden kavrayan parmaklar
  const [el, ha] = r.L;
  sleeve(c, T(-18, 6), el, ha);
  c.ball(SKIN, ha[0], ha[1], 5, 4.6);
  folder(c, r);
  // sağlam kablo açık sayfaların üstünden geçer: kapak onu ısıracak
  if (!r.cut) coil(c, [P(9.6, 21), ...r.cord], false);
  for (let i = 0; i < 4; i++) {
    const x = ha[0] - 5.4 + i * 3.6,
      y = ha[1] - 1 - i * (r.shut ? 0.5 : 0);
    c.limb(
      SKIN,
      [
        [x, y + 2.6, 2.1],
        [x + 0.3, y - 1.8, 1.9],
      ],
      { edge: 'shade' },
    );
  }
  return c;
}

// ---------- pozlar ----------
/** `f` 0: okuyor; 1: kibarca baş eğer, kablo sayfaların üstünde */
const prep = (f: number): Rig => ({
  hip: [62, 86],
  chest: [62 - f, 49 + f * 3],
  tilt: 0,
  head: [61 - f * 3, 26 + f * 9],
  nod: -0.06 - f * 0.07,
  eyes: 'smile',
  jaw: 0,
  L: [
    [34, 73 + f * 2],
    [42, 91 + f * 2],
  ],
  R: [90, 71],
  sway: 0,
  hem: 0,
  cord: [
    [67 - f * 2, 57 + f * 7],
    [56, 70 + f * 3],
    [40, 78 + f * 2],
    [26, 86],
    [18, 104],
    [9, 126],
    [1, 131],
  ],
  open: [
    [
      [17, 61 + f * 2],
      [41, 66 + f * 2],
      [41, 93 + f * 2],
      [17, 87 + f * 2],
    ],
    [
      [41, 66 + f * 2],
      [65, 60 + f * 2],
      [65, 86 + f * 2],
      [41, 93 + f * 2],
    ],
  ],
});

const SNAP: Rig[] = [
  // kapaklar kanat gibi açılır, kablo gerilir
  {
    ...prep(1),
    head: [60, 28],
    nod: -0.12,
    eyes: 'peek',
    chest: [62, 49],
    L: [
      [31, 69],
      [36, 88],
    ],
    sway: -2,
    hem: 1,
    cord: [
      [66, 57],
      [52, 66],
      [34, 74],
      [16, 80],
      [6, 104],
      [1, 128],
    ],
    open: [
      [
        [6, 52],
        [35, 63],
        [35, 93],
        [6, 78],
      ],
      [
        [35, 63],
        [63, 49],
        [63, 77],
        [35, 93],
      ],
    ],
  },
  // çene kapanıyor: iki kapak kablonun iki yanında, aradan ışık
  {
    ...prep(1),
    head: [59, 27],
    nod: -0.1,
    eyes: 'peek',
    chest: [61, 49],
    tilt: -0.03,
    L: [
      [29, 76],
      [30, 94],
    ],
    sway: -4,
    hem: 3,
    cord: [
      [64, 60],
      [50, 68],
      [30, 76],
      [12, 82],
      [5, 106],
      [1, 126],
    ],
    open: [
      [
        [13, 53],
        [28, 66],
        [28, 102],
        [13, 84],
      ],
      [
        [28, 66],
        [45, 51],
        [45, 82],
        [28, 102],
      ],
    ],
    // kapağın geldiği yol: sol kenarın dışında uçlara doğru incelen ışık
    slash: (x, y) => {
      const k = 1 - ((y - 67) / 19) ** 2,
        d = 14 - x;
      if (k <= 0 || d < 0 || d > 11 * k) return null;
      return d < 3 * k ? '#ffffff' : d < 6.5 * k ? GLOW_HI : GLOW;
    },
  },
];

/** donan poz: dosya kapalı, uzatılmış; gözler açık. `f` 1–2 yalnız kablo, kart ve etek kımıldar */
const cut = (f: number): Rig => ({
  hip: [62, 86],
  chest: [60, 49],
  tilt: -0.04,
  head: [58, 26],
  nod: -0.13,
  eyes: 'open',
  jaw: 0,
  L: [
    [31, 69],
    [28, 98],
  ],
  R: [89, 71],
  sway: [-5, -3, -4][f],
  hem: [5, 3, 4][f],
  cord: [
    [
      [70, 55],
      [82, 63],
      [93, 58],
      [98, 44],
      [104, 33],
    ],
    [
      [70, 56],
      [81, 66],
      [94, 63],
      [100, 50],
      [103, 38],
    ],
    [
      [70, 55],
      [82, 64],
      [94, 60],
      [100, 47],
      [106, 39],
    ],
  ][f] as Pt[],
  cut: true,
  tail: [
    [
      [15, 107],
      [25, 113],
      [26, 122],
      [14, 128],
      [1, 131],
    ],
    [
      [18, 109],
      [27, 116],
      [24, 125],
      [12, 128],
      [1, 131],
    ],
    [
      [16, 111],
      [26, 115],
      [26, 124],
      [13, 129],
      [1, 131],
    ],
  ][f] as Pt[],
  shut: {
    q: [
      [13, 58],
      [41, 52],
      [47, 92],
      [16, 101],
    ],
    thick: [5, -3],
  },
});

/**
 * VS: ahize kulakta, kesik kablo kolun üstünden sarkar; dosya göğse yaslı (sekmeleri görünür). Sol yan boş: ad plakası
 * ve ipucu sütunu orada.
 */
const vs = (jaw: number, eyes: Eyes, f: number): Rig => ({
  hip: [60, 86],
  chest: [60, 49],
  tilt: 0,
  head: [56, 26 - (jaw > 3 ? 1 : 0)],
  nod: jaw > 3 ? -0.08 : -0.04,
  eyes,
  jaw,
  L: [
    [38, 72],
    [48, 84],
  ],
  R: [83, 69],
  sway: 0,
  hem: 0,
  cord: [
    [72, 55],
    [80, 60],
    [87, 58 - (f % 2)],
    [89, 50],
    [87 + (f % 2), 43 - (f % 2)],
  ],
  cut: true,
  cordBack: true,
  shut: {
    q: [
      [38, 53],
      [62, 51],
      [64, 85],
      [40, 88],
    ],
    thick: [3, -3],
  },
});

/** Uçuşan özgeçmiş: altı karelik dönüş (ön, 3/4, kenar, boş arka, kenar, 3/4). */
function cv(f: number): Cel {
  const c = new Cel(22, 26),
    w = [15, 10, 3, 11, 3, 9][f],
    dy = [0, 0, -1, -1, 0, 1][f],
    sk = [0, 1.5, 0, -1.5, 0, 1][f],
    x = 11 - w / 2,
    q: Quad = [
      [x, 3 + dy + sk],
      [x + w, 3 + dy - sk],
      [x + w, 23 + dy - sk],
      [x, 23 + dy + sk],
    ];
  if (w < 5 || f === 3) {
    c.poly(PAGE, q, (a) => (a < 11 ? 4 : 3));
    return c;
  }
  sheet(c, q, true);
  const [ox, oy] = at(q, 0.74, 0.84);
  c.px(GLOW, ox - 1, oy)
    .px(GLOW, ox, oy - 1)
    .px(GLOW, ox + 1, oy)
    .px(GLOW, ox, oy + 1);
  return c;
}

const FRAMES: Record<string, () => Cel> = {
  prep0: () => draw(prep(0)),
  prep1: () => draw(prep(1)),
  eye: () => draw({ ...prep(1), nod: -0.03, eyes: 'slit' }),
  snap0: () => draw(SNAP[0]),
  snap1: () => draw(SNAP[1]),
  cut0: () => draw(cut(0)),
  cut1: () => draw(cut(1)),
  cut2: () => draw(cut(2)),
  vs0: () => draw(vs(2.4, 'smile', 0)),
  vs1: () => draw(vs(5.4, 'smile', 1)),
  vs2: () => draw(vs(0, 'open', 2)),
  vs3: () => draw(vs(0, 'smile', 3)),
};

export const SIZI_ENTRANCE: EntranceArt = {
  w: W,
  h: H,
  foot: FOOT,
  core: 96,
  frames: FRAMES,
  // ötekilerden daha uzun sessizlik: hareket son 130 ms'ye sıkışır
  move: [
    { ms: 0, f: 'prep0' },
    { ms: 250, f: 'prep1' },
    { ms: 455, f: 'snap0' },
    { ms: 520, f: 'snap1' },
  ],
  hitAt: 575,
  hold: ['cut0', 'cut1', 'cut2'],
  holdMs: 110,
  glint: { ms: 250, at: [62, 66], f: 'eye', eye: [34, 26, 48, 19] },
  burst: [27, 80],
  main: [12, 5, 74, 97],
  // damga ahizeyi ve kablonun kesik ucunu örtmez
  vs: { at: [29, 1], talk: ['vs1', 'vs0', 'vs3', 'vs0'], rest: 'vs2', blink: 'vs3', keep: [68, 12, 24, 40] },
  quick: 'snap1',
  // hafif çevir sesi (tek ton) → dosya kapanınca kuru "şak" ile kesilir → sessizlik
  sound: {
    glint: [
      { f: 425, d: 0.325, v: 0.011, in: 0.05, flat: true },
      { type: 'triangle', f: 425, d: 0.325, v: 0.003, in: 0.05, flat: true },
    ],
    hit: [
      { type: 'noise', f: 1800, q: 0.7, d: 0.032, v: 0.08 },
      { type: 'triangle', f: 220, f2: 95, d: 0.07, v: 0.05 },
      { type: 'noise', f: 3600, q: 2, d: 0.016, v: 0.04, at: 0.014 },
    ],
  },
  prop: { frames: Array.from({ length: 6 }, (_, i) => () => cv(i)), n: 11 },
};
