import { Cel, tones, toneOf, type Node, type Pt, type Tones } from './cel';
import type { EntranceArt } from './entrance-art';
import { MUTE_FRAMES } from './mute-art';

/**
 * Mute Bey'in boss giriş sahnesi (Cenk 2026-12-22: "anime gibi imza hareketiyle giriş yapsın"): kapalı dizüstünü
 * belindeki kılıç gibi çeker, tek savuruşta açar, ekranından davetler saçılır; öbür eliyle "bir şey daha" parmağı.
 * Saha sprite'ının büyütülmüşü değil: aynı kimlik ve palet (art/mute-art.ts), 120×140 karede yeniden çizilmiş tam figür,
 * sola (kahramana) bakan 3/4 ön. Büst pikseliyle aynı yoğunluk (telefonda ×4), VS'te aynı figürün üst yarısı kalır.
 *
 * Kareler: `prep0..1` kın duruşu (baş önde, camlar parlak), `draw0..2` çekiş ve açış (iz ışığı), `hit0..2` donan poz,
 * `vs0..3` VS duruşu (ağız açık, geniş, kapalı, göz kırpma). Poz = eklem noktaları (`Rig`); yeni boss kendi rig'ini yazar,
 * motor yalnız `EntranceArt`'ı bilir (ui/boss-entrance.ts).
 */
const SHIRT = tones('#363a5e', '#5d668f', '#8c97bb', '#bcc7dd', '#e4eaf3', '#fffdf4');
const CUFF = tones('#4a5078', '#7d88ad', '#aab5d0', '#dbe2ee', '#f6f7f6', '#ffffff');
const PANTS = tones('#0f0f1e', '#1a1b31', '#292c49', '#3c4266', '#566088', '#7682a8');
const PANTS_FAR = tones('#0c0c18', '#131426', '#1e2038', '#2b2f4d', '#3c4266', '#566088');
const SHOE = tones('#120a0c', '#27151a', '#452428', '#6b3a36', '#97594a', '#d49a78');
const SKIN = tones('#5e2a30', '#96493f', '#c67458', '#e79d76', '#f8c397', '#ffe7c6');
const STUB = tones('#4e2832', '#7c4448', '#a5695e', '#c88d79', '#dcab92', '#f0cdb2');
const HAIR = tones('#120f18', '#211b29', '#372d3e', '#524658', '#726578', '#988b9c');
const TIE = tones('#25060f', '#470c1c', '#6d1629', '#952339', '#bf4452', '#ea8d86');
const SET = tones('#0a0b13', '#181a28', '#292d41', '#414863', '#69718f', '#b0bbd4');
const METAL = tones('#262a3e', '#4b526b', '#7a849d', '#a9b3c7', '#d6dde8', '#ffffff');
const BELT = tones('#0e0809', '#23130f', '#3d211a', '#5b3426', '#84513a', '#c08a62');
const INK = '#15171c',
  LIVE = '#5be37d',
  LIVE_HI = '#c9ffd2',
  LIVE_LO = '#2f9f5c',
  REC_ON = '#ff3b4a',
  REC_OFF = '#6e1a24';

export const ENT_W = 120,
  ENT_H = 140;

type Eyes = 'glare' | 'wide' | 'smug' | 'blink';
type Mouth = 'grit' | 'smirk' | 'open' | 'shout';
type Hand = 'fist' | 'up' | 'none';
type Quad = [Pt, Pt, Pt, Pt];
interface Limb {
  el: Pt;
  ha: Pt;
  hand: Hand;
  /** gövdenin arkasında çizilir */
  back?: boolean;
}
interface Rig {
  hip: Pt;
  /** boyun dibi ve gövde açısı (radyan; + sağa yatar) */
  chest: Pt;
  tilt: number;
  head: Pt;
  nod: number;
  eyes: Eyes;
  mouth: Mouth;
  /** kaş: iç ucun inişi (çatık +) */
  brow: number;
  /** kravat ucu, orta noktası (boyun dibine göre) */
  tie: [Pt, Pt];
  /** izleyicinin solundaki (L) ve sağındaki (R) kol, bacak: diz, ayak */
  L: Limb;
  R: Limb;
  legL: [Pt, Pt];
  legR: [Pt, Pt];
  rec: boolean;
  /** açık dizüstü: ekran dörtgeni (sü, sağü, sağa, sola) ve klavyenin ön kenarı; `speak` konuşan kutu */
  lap?: { scr: Quad; lip: [Pt, Pt]; speak: number; grip: Pt[]; cols?: number };
  /** kapalı dizüstü: iki uç */
  shut?: [Pt, Pt];
  shutBack?: boolean;
  /** savuruş izi: arkadan (`glow`) ya da önden (`slash`) */
  glow?: (x: number, y: number) => string | null;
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

/** Şerit (kravat): omurga noktaları ve yarı genişlikler. */
function ribbon(p: Pt[], w: number[]): Pt[] {
  const a: Pt[] = [],
    b: Pt[] = [];
  p.forEach((q, i) => {
    const u = p[Math.max(0, i - 1)],
      v = p[Math.min(p.length - 1, i + 1)],
      d = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1,
      nx = -(v[1] - u[1]) / d,
      ny = (v[0] - u[0]) / d;
    a.push([q[0] + nx * w[i], q[1] + ny * w[i]]);
    b.unshift([q[0] - nx * w[i], q[1] - ny * w[i]]);
  });
  return [...a, ...b];
}

/** Dörtgenin içini (s, t) ∈ [0,1]² ile boyar (ters çift doğrusal). */
function quad(c: Cel, q: Quad, f: (s: number, t: number) => string | null) {
  const [A, B, C, D] = q,
    xs = q.map((p) => p[0]),
    ys = q.map((p) => p[1]),
    ex = B[0] - A[0],
    ey = B[1] - A[1],
    fx = D[0] - A[0],
    fy = D[1] - A[1],
    gx = A[0] - B[0] + C[0] - D[0],
    gy = A[1] - B[1] + C[1] - D[1],
    k2 = gx * fy - gy * fx;
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      const hx = x + 0.5 - A[0],
        hy = y + 0.5 - A[1],
        k1 = ex * fy - ey * fx + hx * gy - hy * gx,
        k0 = hx * ey - hy * ex;
      let t: number;
      if (Math.abs(k2) < 1e-4) t = -k0 / k1;
      else {
        const w = k1 * k1 - 4 * k0 * k2;
        if (w < 0) continue;
        const r = Math.sqrt(w);
        t = (-k1 - r) / (2 * k2);
        if (t < 0 || t > 1) t = (-k1 + r) / (2 * k2);
      }
      const dx = ex + gx * t,
        dy = ey + gy * t,
        s = Math.abs(dx) > Math.abs(dy) ? (hx - fx * t) / dx : (hy - fy * t) / dy;
      if (s < 0 || s > 1 || t < 0 || t > 1) continue;
      const col = f(s, t);
      if (col) c.px(col, x, y);
    }
}

// ---------- parçalar ----------
function leg(c: Cel, ramp: Tones, hip: Pt, knee: Pt, foot: Pt, dir: number) {
  const ank: Pt = [foot[0], foot[1] - 7],
    // ayakkabı: burun dışa, topuk içe; tabanı düz
    [x, y] = foot;
  c.poly(
    SHOE,
    [
      [x - 6 * dir, y - 9],
      [x + 5 * dir, y - 9],
      [x + 13 * dir, y - 5],
      [x + 14 * dir, y - 1],
      [x + 13 * dir, y],
      [x - 6 * dir, y],
      [x - 7 * dir, y - 4],
    ],
    (_, b) => (b > y - 1.6 ? 1 : b > y - 4 ? 3 : b > y - 7 ? 4 : 3),
  );
  c.line('#d49a78', [
    [x + 6 * dir, y - 6],
    [x + 9 * dir, y - 5],
  ]);
  const id = c.limb(ramp, [
    [hip[0], hip[1], 9],
    [...lerp(hip, knee, 0.55), 8.6],
    [...knee, 7.6],
    [...lerp(knee, ank, 0.55), 6.7],
    [...ank, 6.2],
  ]);
  // diz arkası ve paça kıvrımları, ütü çizgisi
  c.crease(id, -1, [
    [knee[0] - 6, knee[1] + 1],
    [knee[0], knee[1] + 3],
    [knee[0] + 5, knee[1] + 1],
  ]);
  c.crease(id, 1, [
    [knee[0] - 4, knee[1] - 3],
    [knee[0] + 2, knee[1] - 2],
  ]);
  c.crease(id, -1, [
    [ank[0] - 5, ank[1] - 1],
    [ank[0] + 4, ank[1] - 3],
  ]);
  c.crease(id, -1, [
    [ank[0] - 5, ank[1] - 6],
    [ank[0] + 1, ank[1] - 5],
  ]);
}

function arm(c: Cel, s: Pt, l: Limb) {
  const m = lerp(l.el, l.ha, 0.22),
    id = c.limb(
      SHIRT,
      [
        [...s, 7.6],
        [...lerp(s, l.el, 0.5), 7],
        [...l.el, 6.2],
      ],
      { cast: [1, 2] },
    ),
    d = lerp(s, l.el, 0.62);
  c.crease(id, -1, [
    [d[0] - 5, d[1] - 2],
    [d[0] + 1, d[1] + 2],
    [d[0] + 6, d[1] + 1],
  ]);
  c.crease(id, 1, [
    [d[0] - 5, d[1] - 4],
    [d[0] + 1, d[1] - 1],
  ]);
  c.limb(SKIN, [
    [...m, 4.6],
    [...lerp(l.el, l.ha, 0.55), 4.5],
    [...l.ha, 3.5],
  ]);
  // sıvanmış manşet: iki kat
  c.limb(CUFF, [
    [...lerp(l.el, l.ha, 0.02), 6.1],
    [...lerp(l.el, l.ha, 0.2), 5.7],
  ]);
}

function hand(c: Cel, l: Limb) {
  const [x, y] = l.ha;
  if (l.hand === 'none') return;
  if (l.hand === 'up') {
    // "bir şey daha": işaret parmağı dik, üç parmak kapalı, başparmak önde
    c.limb(SKIN, [
      [x - 1.6, y - 3, 2.4],
      [x - 1.8, y - 10, 2.2],
      [x - 1.2, y - 16, 1.9],
    ]);
    c.ball(SKIN, x + 0.4, y, 5.6, 5.2, { edge: 'shade' });
    for (const [a, b] of [
      [2, -3.4],
      [3.4, -0.6],
      [3, 2.2],
    ] as Pt[])
      c.ball(SKIN, x + a, y + b, 2.7, 1.9);
    c.limb(SKIN, [
      [x - 4, y + 2, 1.9],
      [x - 0.6, y + 0.2, 1.7],
    ]);
    c.px('#fff3e0', x - 2, y - 16).px('#fff3e0', x - 2, y - 15);
    c.px('#96493f', x - 3, y - 9).px('#96493f', x - 2, y - 9);
    return;
  }
  c.ball(SKIN, x, y, 5.4, 5);
  for (let i = 0; i < 4; i++) c.ball(SKIN, x - 4 + i * 2.7, y + 1.6, 1.8, 2.7);
  c.limb(SKIN, [
    [x - 3.5, y - 2.4, 1.8],
    [x + 1.8, y - 2, 1.7],
  ]);
}

function torso(c: Cel, r: Rig) {
  const T = rot(r.chest, r.tilt),
    P = T.to,
    len = Math.hypot(r.hip[0] - r.chest[0], r.hip[1] - r.chest[1]);
  // pantolonun üstü (gömleğin altında)
  c.poly(
    PANTS,
    [P(-16, len - 6), P(17, len - 6), P(17, len + 7), P(4, len + 11), P(-5, len + 11), P(-17, len + 7)],
    (x, y) => {
      const u = T.from(x, y)[0];
      return toneOf(u / 19, 0.15);
    },
    {},
    false,
  );
  const id = c.poly(
    SHIRT,
    [
      P(-7, -5),
      P(-18, -1),
      P(-22, 7),
      P(-18.5, 16),
      P(-19.5, len - 12),
      P(-17.5, len),
      P(17.5, len),
      P(20.5, len - 12),
      P(18.5, 16),
      P(22, 7),
      P(18, -1),
      P(8, -5),
    ],
    (x, y) => {
      const [u, v] = T.from(x, y),
        k = v / len,
        // göğüs iki kütle, bel altında gömlek torbalanır: tek düz eğim yerine iki tümsek
        bump = Math.sin(Math.min(1, Math.max(0, k)) * Math.PI * 1.7) * 0.28;
      return toneOf(u / 23 + (u > 0 ? 0.05 : -0.05), (k - 0.42) * 0.95 - bump * 0.6);
    },
    { cast: [1, 2] },
    true,
  );
  // kumaş: koltuk altından göğse, belden yukarı açılan kıvrımlar
  const cr = (d: number, ...p: Pt[]) =>
    c.crease(
      id,
      d,
      p.map(([u, v]) => P(u, v)),
    );
  cr(-1, [-18, 12], [-12, 15], [-7, 14]);
  cr(1, [-17, 10], [-11, 13]);
  cr(-1, [18, 12], [12, 17], [8, 17]);
  cr(-1, [18, 17], [13, 21]);
  cr(-1, [-18, len - 10], [-11, len - 7], [-6, len - 8]);
  cr(1, [-17, len - 12], [-10, len - 9]);
  cr(-1, [-15, len - 3], [-9, len - 5]);
  cr(-1, [18, len - 8], [11, len - 4], [6, len - 5]);
  cr(-1, [19, len - 14], [13, len - 11]);
  cr(1, [16, len - 11], [10, len - 7]);
  // düğme patı
  c.line(
    '#8c97bb',
    [2, 14, 26, len - 3].map((v) => P(2.4, v)),
    id,
  );
  for (const v of [18, 27]) if (v < len - 5) c.px('#5d668f', ...P(4.4, v), id);
  // cep + kayıt noktası
  c.line('#5d668f', [P(8, 11), P(17, 11)], id)
    .line('#8c97bb', [P(8, 12), P(8, 19), P(12.5, 21), P(17, 19), P(17, 12)], id)
    .line('#fffdf4', [P(9, 10), P(16, 10)], id);
  const [dx, dy] = P(12.5, 15.4).map(Math.round) as Pt;
  c.box(INK, dx - 2, dy - 2, 5, 5).box(r.rec ? REC_ON : REC_OFF, dx - 1, dy - 1, 3, 3);
  if (r.rec) c.px('#ffc2b8', dx - 1, dy - 1);
  // kemer + toka
  c.poly(BELT, [P(-17.5, len - 1), P(17.5, len - 1), P(17.5, len + 3.6), P(-17.5, len + 3.6)], (x, y) =>
    toneOf(T.from(x, y)[0] / 20, -0.1),
  );
  c.poly(METAL, [P(-2, len - 1.6), P(6, len - 1.6), P(6, len + 4), P(-2, len + 4)], flat(4));
  c.poly(BELT, [P(0, len), P(4, len), P(4, len + 2.4), P(0, len + 2.4)], flat(2), { edge: 'none' });
  // boyun, yaka, kravat
  c.limb(SKIN, [
    [...P(0, -9), 6.4],
    [...P(0, 0), 6.2],
  ]);
  c.poly(SKIN, [P(-4, -1), P(4, -1), P(1, 7), P(-1, 7)], flat(2), { edge: 'none' });
  const k0 = P(0.4, 5),
    mid = P(...r.tie[0]),
    end = P(...r.tie[1]),
    b = ribbon([P(0.4, 7), mid, lerp(mid, end, 0.72), end], [1.9, 3.6, 4.4, 0.4]),
    tid = c.poly(TIE, b, (x, y) => toneOf((x - mid[0]) / 11, (y - mid[1]) / 40 - 0.1), { cast: [2, 2] });
  // çizgili kravat: gövdesine çapraz açık şeritler
  for (const t of [0.3, 0.62, 0.94, 1.3, 1.62]) {
    const q = t < 1 ? lerp(P(0.4, 7), mid, t) : lerp(mid, end, t - 1);
    c.crease(tid, 1, [
      [q[0] - 4, q[1] + 1],
      [q[0] + 4, q[1] - 2],
    ]);
  }
  c.poly(CUFF, [P(-8, -7), P(-3, -3), P(-0.6, 4.4), P(-8, 8), P(-12, -1)], flat(4), { cast: [0, 1] });
  c.poly(CUFF, [P(8, -7), P(4, -3), P(1.6, 4.4), P(8.4, 8), P(13, -1)], flat(3), { cast: [0, 1] });
  c.poly(TIE, [P(-2.6, 3), P(3.4, 3), P(2.4, 8.6), P(-1.4, 8.6)], (x) =>
    x < k0[0] - 0.5 ? 4 : x < k0[0] + 1.4 ? 3 : 2,
  );
}

function headOf(c: Cel, r: Rig) {
  const H = rot(r.head, r.nod),
    P = H.to,
    [hx, hy] = r.head,
    box: [number, number, number, number] = [hx - 21, hy - 21, hx + 21, hy + 24];
  const skull = (x: number, y: number) => {
    const [u, v] = H.from(x, y),
      ax = u / 15,
      ay = (v + 1) / 15.2,
      bx = (u + 2.2) / 12.6,
      by = (v - 7.5) / 11.8,
      q = ax * ax + ay * ay,
      j = bx * bx + by * by;
    if (q > 1 && j > 1) return 0;
    return q <= 1 && (j > 1 || v < 5) ? toneOf(ax * 0.97, ay * 0.9) : toneOf(bx * 0.97, by * 0.62 + 0.06);
  };
  // uzak kulak yastığı (yüzün arkasında ince dilim)
  c.ball(SET, ...P(-14.2, 2), 3.6, 6.4);
  const id = c.fill(SKIN, box, skull, { cast: [1, 3] });
  c.fill(
    STUB,
    box,
    (x, y) => {
      const [u, v] = H.from(x, y);
      return v > 8.6 - Math.max(0, u - 3) * 0.75 && v > 8 - Math.max(0, -8 - u) * 0.4 && u < 10.5
        ? skull(x, y)
        : 0;
    },
    { edge: 'none' },
  );
  // yan saç (yakın kulağın çevresi)
  c.fill(
    HAIR,
    box,
    (x, y) => {
      const [u, v] = H.from(x, y),
        ax = u / 15.4,
        ay = (v + 1) / 15.5;
      return ax * ax + ay * ay <= 1 &&
        u > 9.2 - Math.max(0, v - 2) * 0.1 + Math.max(0, -3 - v) * 0.7 &&
        v < 12
        ? toneOf(ax * 0.6, ay * 0.7)
        : 0;
    },
    { edge: 'none' },
  );
  // tepe parıltısı + alın kırışıkları (kaş kalkınca belirgin)
  c.line('#fff6e4', [P(-8, -11), P(-5, -12.6)], id).px('#fff6e4', ...P(-9, -9), id);
  c.crease(id, -1, [P(-9, -9.4), P(-3, -10), P(4, -9.4)]);
  if (r.brow <= 0) c.crease(id, -1, [P(-8, -12), P(-2, -12.6), P(3, -12)]);
  // elmacık + yanak
  c.crease(id, -1, [P(4, 7), P(3, 9), P(3, 12)]);
  c.crease(id, 1, [P(3, 5.4), P(7, 5.4)]);

  // gözlük: kalın çerçeve, içinde göz
  const lens = (u0: number, u1: number, v0: number, v1: number, near: boolean) => {
    const Q = (a: number, b: number, d: number, e: number): Quad => [P(a, d), P(b, d), P(b, e), P(a, e)];
    c.poly(SET, Q(u0, u1, v0, v1), flat(1), { edge: 'none' });
    c.line('#4b5270', [P(u0 + 1, v0 + 0.6), P(u1 - 2, v0 + 0.6)]);
    const a = u0 + (near ? 2 : 1.6),
      b = u1 - 2,
      d = v0 + 2.2,
      e = v1 - 1.8,
      cu = a + (b - a) * (near ? 0.4 : 0.42),
      cv = (d + e) / 2;
    if (r.eyes === 'glare') {
      // cam parlaması: göz görünmez, çapraz beyaz ışık
      quad(c, Q(a, b, d, e), (s, t) =>
        s + t * 0.55 < 0.5
          ? '#ffffff'
          : s + t * 0.55 < 0.86
            ? '#c9ffd2'
            : s + t * 0.55 < 1.1
              ? '#ffffff'
              : '#7ee79a',
      );
      return;
    }
    const lid = r.eyes === 'smug' ? 0.34 : r.eyes === 'blink' ? 1 : 0,
      h = e - d,
      m = (a + b) / 2;
    quad(c, Q(a, b, d, e), (_, t) =>
      t < lid ? (t > lid * 0.6 && lid < 1 ? '#c67458' : '#f0b088') : t > 0.88 && lid ? '#d98a68' : '#ffffff',
    );
    if (r.eyes === 'blink') {
      c.line(INK, [P(a + 0.6, cv + 0.6), P(m, cv + 1.6), P(b - 0.6, cv + 0.6)]);
      return;
    }
    if (lid) c.line(INK, [P(a + 0.4, d + h * lid + 0.4), P(b - 0.4, d + h * lid + 0.4)]);
    const n = r.eyes === 'wide' ? 2 : 3,
      [px, py] = P(cu, r.eyes === 'smug' ? d + h * lid + 2 : cv).map(Math.round) as Pt;
    c.box('#7a4426', px - 1, py - 1, n + 1, n + (r.eyes === 'wide' ? 1 : 0))
      .box('#0e0a12', px - 1, py - 1, n, n)
      .px('#ffffff', px - 1, py - 1);
    // cam yansıması: üst köşede açık çizgi
    c.px('#bfe9f5', ...P(b - 1, d + 0.6)).px('#bfe9f5', ...P(b - 2, d + 0.6));
  };
  c.limb(SET, [
    [...P(8, -1.6), 1.2],
    [...P(14, -1.4), 1.2],
  ]);
  lens(-15.6, -6.6, -6, 5.2, false);
  lens(-4.2, 9.4, -6, 5.6, true);
  c.poly(SET, [P(-7.4, -3), P(-3.6, -3), P(-3.6, -0.8), P(-7.4, -0.8)], flat(1), { edge: 'none' });
  // burun
  c.limb(
    SKIN,
    [
      [...P(-6, 0.6), 1.5],
      [...P(-7.6, 4), 2.2],
      [...P(-8.4, 6.4), 3],
    ],
    { edge: 'shade' },
  );
  c.line('#ffe7c6', [P(-7.6, 2), P(-9, 5.4)])
    .px('#5e2a30', ...P(-7, 8.6))
    .px('#5e2a30', ...P(-10, 8.4));

  // kaşlar: kalın, çerçevenin üstünde
  const b = r.brow;
  for (const [d, col] of [
    [0, '#1d1723'],
    [1, '#1d1723'],
    [-1, '#524658'],
  ] as [number, string][]) {
    c.line(
      col,
      [P(-3.4, -7.6 + b * 1.6 + d), P(2, -8.8 + d), P(d < 0 ? 6.5 : 8, -8.6 - Math.max(0, b) * 1.3 + d)],
      id,
    );
    c.line(
      col,
      [P(-13, -8.4 - Math.max(0, b) * 0.8 + d), P(-10.6, -8.8 + d), P(-7.8, -7.6 + b * 1.6 + d)],
      id,
    );
  }

  // ağız
  const M = (p: Pt[]) => p.map(([u, v]) => P(u, v));
  if (r.mouth === 'shout' || r.mouth === 'open') {
    const big = r.mouth === 'shout',
      w = big ? 7.4 : 5.4,
      y0 = big ? 9.6 : 10.6,
      y1 = big ? 19 : 16.2,
      MO = tones('#33090f', '#33090f', '#4a0d18', '#6a1420', '#6a1420', '#6a1420');
    c.poly(
      MO,
      M([
        [-5 - w, y0 + 0.6],
        [-5, y0 - 0.8],
        [-5 + w, y0],
        [-5 + w * 0.92, y0 + (y1 - y0) * 0.6],
        [-5 + w * 0.4, y1],
        [-5 - w * 0.5, y1],
        [-5 - w * 0.95, y0 + (y1 - y0) * 0.6],
      ]),
      flat(3),
      {},
      true,
    );
    c.poly(
      METAL,
      M([
        [-5 - w + 1.4, y0 + 0.4],
        [-5 + w - 1.4, y0 + 0.2],
        [-5 + w - 2, y0 + (big ? 3 : 2.2)],
        [-5 - w + 2, y0 + (big ? 3 : 2.2)],
      ]),
      flat(5),
      { edge: 'none' },
    );
    if (big) {
      const g = c.ball(
        tones('#8a2a3a', '#b8404f', '#d8606a', '#e87a80', '#f4a0a0', '#ffc2b8'),
        ...P(-5.4, y1 - 1.6),
        4.6,
        2.6,
        {
          edge: 'none',
        },
      );
      c.crease(g, -1, [P(-5.4, y1 - 3), P(-5.4, y1)]);
    }
    c.line(
      '#7c4448',
      M([
        [-5 - w * 0.4, y1 + 1.4],
        [-5 + w * 0.4, y1 + 1.4],
      ]),
      id,
    );
  } else if (r.mouth === 'grit') {
    c.poly(
      SET,
      M([
        [-11.4, 10.4],
        [1.8, 9.8],
        [1.8, 15],
        [-11, 15.4],
      ]),
      flat(1),
      { edge: 'none' },
    );
    quad(
      c,
      M([
        [-10, 11.8],
        [0.4, 11.4],
        [0.4, 13.6],
        [-9.6, 13.8],
      ]) as Quad,
      (s, t) => (Math.abs(((s * 5) % 1) - 0.5) > 0.4 ? '#8c97bb' : t > 0.6 ? '#dbe2ee' : '#ffffff'),
    );
  } else {
    // kendinden memnun yarım gülüş
    c.line(
      '#33090f',
      M([
        [-11, 12.6],
        [-6, 13.4],
        [-1, 12.6],
        [2, 10.6],
      ]),
    ).line(
      '#7c4448',
      M([
        [-7, 15.4],
        [-3, 15.2],
      ]),
    );
    c.px('#96493f', ...P(3, 9.8));
  }

  // kulaklık: bant tepeyi aşar, yakın yastık iki kat, ışık, mikrofon kolu + sünger
  c.limb(SET, [
    [...P(-14.2, -3), 1.4],
    [...P(-13, -9.6), 1.8],
    [...P(-7.6, -15), 2.1],
    [...P(0, -17.2), 2.3],
    [...P(7.6, -15.2), 2.3],
    [...P(13, -9.6), 2.2],
    [...P(14.6, -3), 2],
  ]);
  c.line('#8b94b2', [P(-6, -16.8), P(0, -18.6), P(4, -18)]);
  c.limb(
    SET,
    [
      [...P(12.6, 8), 1.5],
      [...P(10.6, 15), 1.5],
      [...P(5, 19), 1.4],
      [...P(2.4, 18.4), 1.4],
    ],
    { cast: [0, 1] },
  );
  c.ball(SET, ...P(1.6, 17), 3.6, 3.2, { edge: 'all' });
  c.px('#8b94b2', ...P(0.4, 15.4))
    .px('#8b94b2', ...P(2.4, 16.4))
    .px('#0a0b13', ...P(2.4, 18.4));
  c.ball(SET, ...P(13.4, 2), 5.6, 8.6, { cast: [-1, 1] });
  c.ball(SET, ...P(14.8, 1.8), 3.8, 6);
  const [gx, gy] = P(15, 0).map(Math.round) as Pt;
  c.box(r.rec ? LIVE : LIVE_LO, gx - 1, gy, 3, 3);
  if (r.rec) c.px(LIVE_HI, gx - 1, gy);
}

/** Kutular: jenerik katılımcı silueti (yüz yok, uygulama arayüzü yok). */
const TILE: [string, string][] = [
  ['#2b6f8c', '#8fd3e8'],
  ['#7a3f77', '#e5a3d6'],
  ['#99622d', '#ffcf87'],
  ['#3c4f99', '#a9b9ff'],
  ['#2f7a55', '#a4eabb'],
  ['#8c3a45', '#ffb0a4'],
];
function screen(c: Cel, q: Quad, speak: number, cols = 3, rows = 2) {
  quad(c, q, (s, t) => {
    if (s < 0.035 || s > 0.965 || t < 0.05 || t > 0.95) return INK;
    const a = (s - 0.05) / 0.9,
      b = (t - 0.07) / 0.86,
      i = Math.min(cols - 1, Math.max(0, Math.floor(a * cols))),
      j = Math.min(rows - 1, Math.max(0, Math.floor(b * rows))),
      u = a * cols - i,
      v = b * rows - j,
      n = j * cols + i,
      [bg, fg] = TILE[n % TILE.length],
      gap = 0.07;
    if (u < gap || u > 1 - gap || v < gap || v > 1 - gap) return n === speak ? LIVE_HI : '#0f1a2c';
    if (n === speak && (u < gap * 2.3 || u > 1 - gap * 2.3 || v < gap * 2.6 || v > 1 - gap * 2.6))
      return LIVE;
    const hd = Math.hypot((u - 0.5) * 1.15, v - 0.42),
      sh = Math.hypot((u - 0.5) * 0.95, (v - 1.02) * 1.1);
    if (hd < 0.2 || sh < 0.38) return hd < 0.2 && u < 0.46 && v < 0.42 ? '#ffffff' : fg;
    return u + v < 0.62 ? lightOf(bg) : bg;
  });
}
const lightOf = (h: string) => {
  const n = parseInt(h.slice(1), 16),
    f = (k: number) => Math.min(255, ((n >> k) & 255) + 26);
  return '#' + ((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0');
};

function laptop(c: Cel, l: NonNullable<Rig['lap']>) {
  const [a, b, d, e] = l.scr,
    [lb, la] = l.lip,
    grow = (p: Pt, q: Pt, k: number): Pt => [p[0] + (p[0] - q[0]) * k, p[1] + (p[1] - q[1]) * k],
    // kapak: ekranın çevresinde metal çerçeve
    fr: Pt[] = [grow(a, d, 0.055), grow(b, e, 0.055), grow(d, a, 0.055), grow(e, b, 0.055)];
  c.poly(METAL, fr, (x, y) => (x + y < a[0] + a[1] + 30 ? 5 : 4), { cast: [2, 3] });
  screen(c, l.scr, l.speak, l.cols);
  // klavye tablası: öne doğru kısalır
  c.poly(
    METAL,
    [grow(e, b, 0.055), grow(d, a, 0.055), lb, la],
    (_, y) => (y > Math.min(la[1], lb[1]) - 1 ? 3 : 4),
    {
      cast: [1, 3],
    },
  );
  quad(c, [lerp(e, la, 0.28), lerp(d, lb, 0.28), lerp(d, lb, 0.8), lerp(e, la, 0.8)] as Quad, (s, t) => {
    if (s < 0.08 || s > 0.92) return null;
    return (s * 11) % 1 < 0.24 || (t * 3) % 1 < 0.2 ? null : '#414863';
  });
  for (const g of l.grip) c.limb(SKIN, [[g[0], g[1], 2.2] as Node, [g[0] + 0.6, g[1] + 4.6, 2] as Node]);
}

/** Kapalı dizüstü: iki kat metal, arada ışık sızan yarık. */
function shut(c: Cel, [a, b]: [Pt, Pt], leak: boolean) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
    nx = -(b[1] - a[1]) / d,
    ny = (b[0] - a[0]) / d,
    q = (k: number, m: number): Pt[] => [
      [a[0] + nx * k, a[1] + ny * k],
      [b[0] + nx * k, b[1] + ny * k],
      [b[0] + nx * m, b[1] + ny * m],
      [a[0] + nx * m, a[1] + ny * m],
    ];
  c.poly(METAL, q(-4.2, 0.2), (x, y) => ((x - a[0]) * nx + (y - a[1]) * ny < -2 ? 5 : 4), { cast: [1, 2] });
  c.poly(METAL, q(0.6, 4.2), flat(2));
  if (leak) c.line(LIVE_HI, [a, b]).line(LIVE, [lerp(a, b, 0.05), lerp(a, b, 0.5)]);
}

function draw(r: Rig): Cel {
  const c = new Cel(ENT_W, ENT_H);
  if (r.glow) c.light(r.glow);
  const T = rot(r.chest, r.tilt).to,
    sL = T(-17.5, 5),
    sR = T(17.5, 5),
    hL: Pt = [r.hip[0] - 9, r.hip[1] + 2],
    hR: Pt = [r.hip[0] + 9, r.hip[1] + 2];
  if (r.shut && r.shutBack) shut(c, r.shut, r.rec);
  leg(c, PANTS_FAR, hR, r.legR[0], r.legR[1], 1);
  leg(c, PANTS, hL, r.legL[0], r.legL[1], -1);
  for (const [s, l] of [
    [sR, r.R],
    [sL, r.L],
  ] as [Pt, Limb][])
    if (l.back) {
      arm(c, s, l);
      hand(c, l);
    }
  torso(c, r);
  headOf(c, r);
  if (r.shut && !r.shutBack) shut(c, r.shut, r.rec);
  for (const [s, l] of [
    [sR, r.R],
    [sL, r.L],
  ] as [Pt, Limb][])
    if (!l.back) {
      arm(c, s, l);
      if (l.hand !== 'none') hand(c, l);
    }
  if (r.lap) laptop(c, r.lap);
  if (r.slash) c.flare(r.slash);
  return c;
}

/** Savuruş izi: merkez çevresinde hilal (iç yarıçap uçta incelir); `a0 → a1` açı (derece, saat yönü artı). */
function arc(cx: number, cy: number, ro: number, th: number, a0: number, a1: number, flat = 1) {
  return (x: number, y: number) => {
    const d = Math.hypot(x - cx, (y - cy) * flat);
    let a = (Math.atan2((y - cy) * flat, x - cx) * 180) / Math.PI;
    while (a < a0) a += 360;
    if (a > a1) return null;
    const k = (a - a0) / (a1 - a0),
      w = th * k;
    if (d > ro || d < ro - w) return null;
    const e = (ro - d) / Math.max(1, w);
    return e < 0.22 ? '#ffffff' : e < 0.5 ? LIVE_HI : e < 0.8 ? LIVE : LIVE_LO;
  };
}

// ---------- pozlar ----------
const prep = (f: number): Rig => ({
  hip: [66, 98 + f * 2],
  chest: [57, 66 + f * 3],
  tilt: -0.24,
  head: [47, 46 + f * 4],
  nod: -0.2,
  eyes: 'glare',
  mouth: 'grit',
  brow: 1.4,
  tie: [
    [-3 - f, 18],
    [-9 - f * 2, 34],
  ],
  L: { el: [31, 84 + f * 3], ha: [57, 95 + f * 2], hand: 'fist' },
  R: { el: [92, 82 + f * 2], ha: [79, 98 + f * 2], hand: 'fist' },
  legL: [
    [37, 110 + f],
    [27, 134],
  ],
  legR: [
    [91, 113 + f],
    [97, 134],
  ],
  rec: f === 1,
  shut: [
    [50, 90 + f * 2],
    [106, 110 + f * 2],
  ],
});

const DRAW: Rig[] = [
  // çekiş: gövde açılır, dizüstü sola doğru yatay savrulur
  {
    hip: [63, 95],
    chest: [60, 63],
    tilt: -0.1,
    head: [51, 40],
    nod: -0.12,
    eyes: 'glare',
    mouth: 'grit',
    brow: 1.4,
    tie: [
      [5, 17],
      [18, 27],
    ],
    L: { el: [30, 76], ha: [26, 90], hand: 'fist' },
    R: { el: [96, 78], ha: [101, 95], hand: 'fist', back: true },
    legL: [
      [35, 111],
      [27, 134],
    ],
    legR: [
      [90, 113],
      [97, 134],
    ],
    rec: true,
    shut: [
      [34, 96],
      [4, 74],
    ],
    slash: arc(61, 84, 58, 24, -24, 186, 2.3),
  },
  // yukarı savuruş: tam uzama, dizüstü tepede açılmaya başlar
  {
    hip: [62, 92],
    chest: [62, 58],
    tilt: 0.06,
    head: [58, 35],
    nod: -0.04,
    eyes: 'wide',
    mouth: 'open',
    brow: 1,
    tie: [
      [7, 13],
      [20, 13],
    ],
    L: { el: [32, 44], ha: [32, 24], hand: 'fist', back: true },
    R: { el: [96, 74], ha: [102, 90], hand: 'fist', back: true },
    legL: [
      [38, 110],
      [28, 134],
    ],
    legR: [
      [88, 111],
      [96, 134],
    ],
    rec: true,
    shut: [
      [36, 26],
      [24, 2],
    ],
    glow: arc(64, 66, 58, 24, 130, 262),
  },
];

/** donan poz; `f` 0 vuruş, 1–2 rüzgâr (kravat, konuşan kutu, kayıt noktası) */
const hit = (f: number): Rig => ({
  hip: [64, 96],
  chest: [66, 64],
  tilt: 0.1,
  head: [62, 39],
  nod: -0.1,
  eyes: 'wide',
  mouth: 'shout',
  brow: 1.2,
  tie: [
    [6 + f, 15 - f],
    [21 + (f % 2) * 2, 21 - f * 3],
  ],
  L: { el: [35, 84], ha: [38, 102], hand: 'none' },
  R: { el: [99, 58], ha: [96.5, 36], hand: 'up', back: true },
  legL: [
    [39, 113],
    [27, 134],
  ],
  legR: [
    [92, 112],
    [99, 134],
  ],
  rec: f !== 1,
  lap: {
    scr: [
      [15, 67.5],
      [57, 61.5],
      [61, 92],
      [19, 101.5],
    ],
    lip: [
      [68, 98],
      [22, 110.5],
    ],
    speak: [0, 4, 2][f],
    grip: [
      [32, 104.6],
      [37, 103.6],
      [42, 102.2],
      [47, 101],
    ],
  },
});

/**
 * VS duruşu: üst gövde görünür (alt yarıyı şimşek keser). Dizüstü yüzün sağında, yan dönük (dar ama aynı boy: telefonda
 * ekranın kenarına sığar, şimşeğin ve VS damgasının üstünde kalır); sol yan boş,
 * ad plakası ve ipucu sütunu oraya gelir.
 */
const vs = (mouth: Mouth, eyes: Eyes, f: number): Rig => ({
  hip: [60, 98],
  chest: [60, 64],
  tilt: 0.02,
  head: [58, 38],
  nod: mouth === 'shout' ? -0.05 : 0,
  eyes,
  mouth,
  brow: eyes === 'wide' ? -0.6 : 0.3,
  tie: [
    [-1, 18],
    [-2, 33],
  ],
  L: { el: [35, 86], ha: [40, 101], hand: 'fist' },
  R: { el: [92, 84], ha: [82, 70], hand: 'none' },
  legL: [
    [46, 114],
    [42, 134],
  ],
  legR: [
    [74, 114],
    [78, 134],
  ],
  rec: f % 2 === 0,
  lap: {
    scr: [
      [72.5, 45.5],
      [88, 38.5],
      [88.6, 60.5],
      [73, 61.5],
    ],
    lip: [
      [89.6, 65],
      [71, 66],
    ],
    speak: [0, 3, 1, 2][f],
    cols: 2,
    grip: [
      [77.5, 63.4],
      [81.5, 63.2],
      [85.5, 62.8],
    ],
  },
});

const FRAMES: Record<string, () => Cel> = {
  prep0: () => draw(prep(0)),
  prep1: () => draw(prep(1)),
  draw0: () => draw(DRAW[0]),
  draw1: () => draw(DRAW[1]),
  hit0: () => draw(hit(0)),
  hit1: () => draw(hit(1)),
  hit2: () => draw(hit(2)),
  vs0: () => draw(vs('open', 'smug', 0)),
  vs1: () => draw(vs('shout', 'wide', 1)),
  vs2: () => draw(vs('smirk', 'smug', 2)),
  vs3: () => draw(vs('smirk', 'blink', 3)),
};

export const MUTE_ENTRANCE: EntranceArt = {
  w: ENT_W,
  h: ENT_H,
  foot: 134,
  core: 96,
  frames: FRAMES,
  move: [
    { ms: 0, f: 'prep0' },
    { ms: 240, f: 'prep1' },
    { ms: 440, f: 'draw0' },
    { ms: 505, f: 'draw1' },
  ],
  hitAt: 575,
  hold: ['hit0', 'hit1', 'hit2'],
  holdMs: 95,
  glint: { ms: 250, at: [53, 47], f: 'prep1', eye: [24, 39, 48, 19] },
  burst: [38, 81],
  main: [12, 17, 92, 94],
  // dizüstü telefonda ekranın sağ kenarı (kare sütunu 91) ile yüz arasına sığar; VS damgası ondan kaçar (`keep`)
  vs: {
    at: [26, 8],
    talk: ['vs1', 'vs0', 'vs2', 'vs0'],
    rest: 'vs2',
    blink: 'vs3',
    keep: [71, 37, 20, 30],
  },
  quick: 'draw1',
  // metal parıltı → sıyrılan metalin yükselen hışırtısı → kapak "tak", gövde ve sönen metal çınlama
  sound: {
    glint: [
      { f: 3140, d: 0.16, v: 0.022 },
      { f: 4710, d: 0.1, v: 0.012, at: 0.02 },
    ],
    draw: [
      { type: 'noise', f: 1700, f2: 6800, q: 3.5, d: 0.17, v: 0.1, in: 0.08 },
      { type: 'triangle', f: 930, f2: 2350, d: 0.15, v: 0.018, in: 0.06 },
      { type: 'triangle', f: 1390, f2: 3510, d: 0.15, v: 0.012, in: 0.06 },
    ],
    hit: [
      { type: 'noise', f: 2400, q: 0.8, d: 0.035, v: 0.08 },
      { type: 'triangle', f: 150, f2: 52, d: 0.2, v: 0.06 },
      { type: 'triangle', f: 310, f2: 540, d: 0.1, v: 0.045, at: 0.03 },
      { f: 1245, d: 0.42, v: 0.03, at: 0.01 },
      { f: 1968, d: 0.3, v: 0.02, at: 0.01 },
      { f: 3015, d: 0.2, v: 0.014, at: 0.01 },
    ],
  },
  // saçılan davetler: sahadaki maiyetin kartı (aynı kareler)
  prop: { frames: Array.from({ length: 6 }, (_, i) => MUTE_FRAMES[`invite_${i}`]), n: 11 },
};
