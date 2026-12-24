import { bit, bitAt, hsh, star, Pad, HOT, LIT, MAIN, DEEP, INK } from './brush-fx';
import type { Bit, Material } from './brush-fx';
import { deskPiece } from './brush-desk';
import type { DeskStuff } from './brush-desk';

/**
 * Fırça efektlerinin malzeme şekilleri (grup 1): sıvı sıçraması (Pınar), kart kesiği ve yelpazesi (Serkan), söz balonu
 * patlaması + onay darbesi (Serkan "Hallederiz"), zarf ve zemin çatlağı (Hüseyin), yaprak ve kâğıt (Erhan). Saf dosya;
 * kare takımları `brush-table.ts`, gerçek açıda çizilen şimşek ve rüzgâr `brush-line.ts`.
 *
 * Şekil tarifleri slashfx'ten uyarlandı, kod ve görsel alınmadı: yırtılan perde + topuzlu parmaklar (`pieces.rs`
 * splash), az sayıda büyük öbek (`pieces.rs` cluster/shards), iki tonlu yüz (`body.rs` facets), vuruşta en büyük sonra
 * çöken yıldız (`burst.rs`). slashfx, Copyright (c) 2026 KanghyuckMoon, MIT (THIRD_PARTY_NOTICES.md).
 */

/** Malzemeye özel ek renkler (`BrushSpec.accent`): buz, yaprak, altın. */
export const ACC1 = 6,
  ACC2 = 7,
  ACC3 = 8;
const TAU = Math.PI * 2;

/** `min` pikselden küçük kümeleri sil (8 komşu): tek başına piksel kir gibi durur. */
export function clean(p: Pad, min = 3) {
  const { n, d } = p,
    seen = new Uint8Array(d.length),
    st: number[] = [];
  for (let i = 0; i < d.length; i++) {
    if (!d[i] || seen[i]) continue;
    const g = [i];
    seen[i] = 1;
    st.push(i);
    while (st.length) {
      const q = st.pop()!,
        x = q % n;
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const o = q + b * n + a;
          if (x + a < 0 || x + a >= n || o < 0 || o >= d.length || !d[o] || seen[o]) continue;
          seen[o] = 1;
          g.push(o);
          st.push(o);
        }
    }
    if (g.length < min) for (const q of g) d[q] = 0;
  }
  return p;
}
/** Kabartma: ışık sol üst. Sağ alt kenar koyulur, sol üst kenar parlar. */
export function relief(p: Pad, lit = HOT, dark = INK) {
  const { n, d } = p,
    s = d.slice();
  for (let y = 1; y < n - 1; y++)
    for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      if (!s[i]) continue;
      if (!s[i + n] || !s[i + 1] || !s[i + n + 1]) d[i] = dark;
      else if (!s[i - n - 1] || !s[i - n]) d[i] = lit;
    }
  return p;
}

export interface Splash {
  /** tam boyun payı (0–1) */
  size: number;
  /** ortadaki boşluk (perde içten yırtılır, 0–1) */
  hole: number;
  /** parmakların boynu kopar (0–1): uçtaki topuz ayrı damla kalır */
  neck: number;
  /** yırtık (0–1) */
  tear: number;
  heat: number;
}
/**
 * Sıvı tacı: iki üç öbekte toplanan topuzlu parmaklar, en uzunu tam `R`; aralarında perde sarkar. İçi koyu kahve, dışa
 * doğru karamel → krem, dudak beyaz.
 */
export function splash(p: Pad, R: number, seed: number, o: Splash) {
  const n = R < 17 ? 6 : R < 26 ? 8 : 10,
    S = R * o.size,
    lob = 2 + (seed % 2), // perdenin sarktığı taraf sayısı
    ph = hsh(seed, 90) * TAU,
    // öbek: parmaklar lobların tepesine çekilir, araları açık kalır
    ang = (i: number) => {
      const a = ((i + (hsh(seed, i) - 0.5) * 0.7) / n) * TAU;
      return a - (0.62 / lob) * Math.sin(lob * (a - ph));
    },
    body = (a: number) => S * (0.52 + 0.17 * Math.cos(lob * (a - ph)) + 0.05 * Math.sin(5 * a + ph)),
    F = Array.from({ length: n }, (_, i) => {
      const a = ang(i),
        near = 0.5 + 0.5 * Math.cos(lob * (a - ph)),
        l = S * (0.62 + 0.36 * near * (0.55 + 0.45 * hsh(seed + 1, i)));
      return {
        c: Math.cos(a),
        s: Math.sin(a),
        l,
        k: (1.2 + 1.7 * hsh(seed + 4, i) ** 2) * (0.7 + R / 55),
        b: S * (0.14 + 0.12 * near),
        rb: body(a),
      };
    }),
    top = F.reduce((q, f) => (f.l > q.l ? f : q));
  top.l = S;
  top.k = Math.max(top.k, 2.2 * (0.7 + R / 60));
  // yırtık perdenin deliği ortada değil: bir yanı kalın kalır
  const hx = Math.cos(ph + 2) * S * 0.14 * Math.min(1, o.hole * 2),
    hy = Math.sin(ph + 2) * S * 0.14 * Math.min(1, o.hole * 2);
  p.fill(
    (x, y) => {
      const r = Math.hypot(x, y),
        a = Math.atan2(y, x);
      if (r > S) return 0;
      let m = body(a) - r;
      for (const f of F) {
        const u = x * f.c + y * f.s,
          v = Math.abs(y * f.c - x * f.s);
        if (u <= 0) continue;
        const k = f.k - Math.hypot(u - (f.l - f.k), v);
        if (k > m) m = k;
        const q = (u - f.rb * 0.6) / Math.max(1, f.l - f.k - f.rb * 0.6);
        if (q < 0 || q > 1 || (o.neck > 0 && q > 0.75 - o.neck * 0.7)) continue;
        const h = f.b * (1 - q) ** 1.7 + 0.8 - v;
        if (h > m) m = h;
      }
      if (m <= 0) return 0;
      const lane = Math.floor(((a + Math.PI) / TAU) * n * 3),
        st = hsh(seed + 7, lane) - 0.5;
      if (Math.hypot(x - hx, y - hy) < S * o.hole * (0.8 + st * 0.3)) return 0;
      if (
        o.tear > 0 &&
        r < S * 0.8 &&
        hsh(seed + 9, Math.floor(((a + 4) * 9) / 4), Math.floor(r / 5)) < o.tear * 1.2
      )
        return 0;
      const t = (r / S) * 0.7 + (r / (body(a) + 4)) * 0.3 + st * 0.2 + o.heat;
      return t > 0.9 ? HOT : t > 0.66 ? LIT : t > 0.42 ? MAIN : DEEP;
    },
    -S,
    -S,
    S,
    S,
  );
}
/** Bardak dibi izi: yatık halka, bir yeri açık; `eat` kurur. */
export function cupRing(p: Pad, rx: number, seed: number, eat: number) {
  const ry = rx * 0.5,
    gap = hsh(seed, 1) * TAU;
  p.fill((x, y) => {
    const q = Math.hypot(x / rx, y / ry),
      a = Math.atan2(y / ry, x / rx),
      off = Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap)));
    if (q > 1 || q < 0.74 - 0.08 * Math.sin(a + 1) || off < 0.22 + eat * 0.9) return 0;
    if (hsh(seed + 3, Math.floor((a + 4) * 4)) < eat * 1.15 - 0.3) return 0;
    return y > ry * 0.25 ? INK : DEEP;
  });
  if (eat < 0.5)
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
    ] as const)
      p.set(rx + 2 + x, 1 + y, INK);
}

/** Dolu çokgen (dışbükey): `f` rengi. */
export function poly(p: Pad, P: readonly (readonly [number, number])[], f: (x: number, y: number) => number) {
  const xs = P.map((q) => q[0]),
    ys = P.map((q) => q[1]);
  p.fill(
    (x, y) => {
      let s = 0;
      for (let i = 0; i < P.length; i++) {
        const [ax, ay] = P[i],
          [bx, by] = P[(i + 1) % P.length],
          k = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
        if (Math.abs(k) < 1e-6) continue;
        if (s && k > 0 !== s > 0) return 0;
        s = k;
      }
      return f(x, y);
    },
    Math.min(...xs),
    Math.min(...ys),
    Math.max(...xs),
    Math.max(...ys),
  );
}
const card = (cx: number, cy: number, a: number, L: number, W: number) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return (
    [
      [-L, -W],
      [L, -W],
      [L, W],
      [-L, W],
    ] as const
  ).map(([u, v]) => [cx + (u * c - v * s) / 2, cy + (u * s + v * c) / 2] as const);
};
/** Kart: koyu kenar, köşegenle ikiye bölünmüş iki tonlu yüz. */
export function drawCard(
  p: Pad,
  cx: number,
  cy: number,
  a: number,
  L: number,
  W: number,
  hot: boolean,
  gold = true,
) {
  poly(p, card(cx, cy, a, L + 2.4, W + 2.4), () => INK);
  const c = Math.cos(a),
    s = Math.sin(a);
  poly(p, card(cx, cy, a, L, W), (x, y) => {
    const u = (x - cx) * c + (y - cy) * s,
      v = -(x - cx) * s + (y - cy) * c;
    if (u > L / 2 - 1.7) return gold ? HOT : LIT; // uç kenar: varak
    const up = u / L + v / W < 0.05;
    if (!gold) return hot ? (up ? HOT : ACC1) : up ? ACC1 : ACC2;
    return up ? (hot ? HOT : LIT) : hot ? LIT : MAIN;
  });
}
/** Kart yelpazesi: el hizasında kapalıdan açığa; `brk` dağılma. */
export function fan(p: Pad, dir: number, open: number, brk: number, hot: boolean, rich: boolean) {
  const n = rich ? 7 : 5;
  for (let j = 0; j < n; j++) {
    // dıştan içe: ortadaki kart üstte
    const i = j % 2 ? n - 1 - (j >> 1) : j >> 1,
      k = i - (n - 1) / 2,
      sz = (0.82 + 0.34 * hsh(31, i)) * (1 - brk * 0.45),
      a = dir + k * (rich ? 0.36 : 0.42) * open,
      r = 9 + 7 * open + brk * (9 + 9 * hsh(33, i));
    if (brk > 0.7 && i % 2) continue;
    drawCard(
      p,
      Math.cos(a) * r,
      Math.sin(a) * r,
      a + brk * (hsh(34, i) - 0.5) * 3,
      13 * sz,
      7.5 * sz,
      hot,
      rich,
    );
  }
}
/** Kart kesiği: yön boyunca ince mercek + iki üç büyük düzensiz kıymık. */
export function cut(p: Pad, dir: number, seed: number, f: number, rich: boolean) {
  const c = Math.cos(dir),
    s = Math.sin(dir),
    L = [11, 14, 12, 7][f] * (rich ? 1.2 : 1),
    w = [3.2, 2.7, 1.5, 0.8][f],
    lean = (hsh(seed, 1) - 0.5) * 0.7,
    c2 = Math.cos(dir + lean),
    s2 = Math.sin(dir + lean);
  if (f < 2) star(p, rich ? 12 : 10, 7, dir, seed, f ? 0.4 : 0, f ? 0.3 : 0.7);
  p.fill((x, y) => {
    const u = (x * c2 + y * s2) / L,
      v = Math.abs(-x * s2 + y * c2),
      h = w * (1 - u * u);
    if (Math.abs(u) > 1 || v > h + 0.4) return 0;
    return v < h * 0.45 ? HOT : f < 2 ? LIT : MAIN;
  });
  const n = rich ? 4 : 3;
  for (let i = 0; i < n && f; i++) {
    const a = dir + (i - (n - 1) / 2) * 0.85 + (hsh(seed + 2, i) - 0.5) * 0.4,
      r = 5 + f * (4 + 3 * hsh(seed + 3, i)),
      z = (i % 2 ? 3.4 : 5.6) * [0, 1, 0.9, 0.55][f],
      t = a + f * (hsh(seed + 4, i) - 0.5) * 1.6,
      x = Math.cos(a) * r,
      y = Math.sin(a) * r,
      P = (k: number) =>
        [
          [x + Math.cos(t) * z * k, y + Math.sin(t) * z * k],
          [x + Math.cos(t + 2.2) * z * 0.75 * k, y + Math.sin(t + 2.2) * z * 0.75 * k],
          [x + Math.cos(t - 2.5) * z * 0.6 * k, y + Math.sin(t - 2.5) * z * 0.6 * k],
        ] as const;
    poly(p, P(1.45), () => INK);
    poly(p, P(1), (px, py) => ((px - x) * s - (py - y) * c > 0 ? (f === 1 ? HOT : LIT) : MAIN));
  }
}
/** Yerde kalan kart: yatık, kuruyup silinir. */
export function flatCard(p: Pad, seed: number, eat: number) {
  const k = seed % 2 ? 1 : -1;
  p.fill((x, y) => {
    const u = x + y * 0.8 * k;
    if (Math.abs(y) > 3 || Math.abs(u) > 7) return 0;
    if (hsh(seed + 40, (x + 40) >> 1, (y + 40) >> 1) < eat) return 0;
    if (y === 3 || Math.abs(u) > 6 || y === -3) return INK;
    return y === 0 && Math.abs(u) < 4 ? DEEP : y < 0 ? LIT : MAIN;
  });
}

/** Kalın fırça çizgisi (kırık çizgi): `from`–`to` boyuna pay; ortası `a`, kenarı `b`, dışı mürekkep. */
export function stroke(
  p: Pad,
  P: readonly (readonly [number, number])[],
  w: number,
  from: number,
  to: number,
  col: readonly [number, number, number],
  seed: number,
  wear: number,
) {
  const seg = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])),
    T = seg.reduce((a, b) => a + b, 0),
    m = w + 2,
    xs = P.map((q) => q[0]),
    ys = P.map((q) => q[1]);
  p.fill(
    (x, y) => {
      let best = 1e9,
        at = 0,
        side = 0,
        acc = 0;
      for (let i = 0; i < seg.length; i++) {
        const [ax, ay] = P[i],
          ux = (P[i + 1][0] - ax) / seg[i],
          uy = (P[i + 1][1] - ay) / seg[i],
          u = Math.max(0, Math.min(seg[i], (x - ax) * ux + (y - ay) * uy)),
          d = Math.hypot(x - ax - ux * u, y - ay - uy * u);
        if (d < best) {
          best = d;
          at = (acc + u) / T;
          side = -(x - ax) * uy + (y - ay) * ux;
        }
        acc += seg[i];
      }
      if (at < from || at > to) return 0;
      // baskı: girişte dolu, uçta incelir
      const h = (w / 2) * (1 - 0.55 * Math.max(0, (at - 0.6) / 0.4)) * (1 - wear * 0.4);
      if (best > h + 1) return 0;
      if (best > h) return wear > 0.5 ? 0 : col[2];
      const lane = Math.floor(side + 20);
      if (hsh(seed, lane, Math.floor((at * T) / 4)) < wear * 0.75 * (1.2 - at)) return 0;
      return side < -h * 0.1 ? col[0] : col[1];
    },
    Math.min(...xs) - m,
    Math.min(...ys) - m,
    Math.max(...xs) + m,
    Math.max(...ys) + m,
  );
}
/**
 * Söz balonu patlaması: kuyruklu yuvarlak balon açılır, içi boşalır, kenarı tam `R`'de kopup kısa yaylara ayrılır.
 * `rim` kenar kalınlığı (0 = dolu), `arcs` kalan yay payı (1 = bütün).
 */
export function bubble(
  p: Pad,
  R: number,
  seed: number,
  size: number,
  rim: number,
  arcs: number,
  heat: number,
) {
  const S = R * size,
    n = R < 20 ? 6 : 8,
    ta = 2.25; // kuyruk sol altta
  p.fill(
    (x, y) => {
      const r = Math.hypot(x, y),
        a = Math.atan2(y, x),
        d = Math.abs(Math.atan2(Math.sin(a - ta), Math.cos(a - ta)));
      // kuyruk yalnız balon bütünken
      const q0 = (r - S) / Math.max(1, R - S),
        lim = arcs >= 1 && size > 0.6 && size < 0.95 && d < 0.34 * (1 - q0) ? R : S;
      if (r > lim || (rim > 0 && r < S - rim)) return 0;
      if (arcs < 1) {
        const q = ((a + Math.PI) / TAU) * n + hsh(seed, 3),
          f = q - Math.floor(q),
          w = arcs * (0.75 + 0.5 * hsh(seed + 1, Math.floor(q) % n));
        if (Math.abs(f - 0.5) * 2 > w) return 0;
      }
      const t = (rim > 0 ? 1 - (S - r) / rim : r / S) + heat;
      return t > 0.55 ? HOT : t > 0.25 ? LIT : MAIN;
    },
    -R,
    -R,
    R,
    R,
  );
  relief(p, HOT, INK);
}

const ENV = [
  '.iiiiiiiiiii.',
  'ihhhhhhhhhhhi',
  'ilmhhhhhhhmli',
  'illmhhhhhmlli',
  'illlmhhhmllli',
  'illllmmmlllli',
  'illllllllllli',
  'iaaaaaaaaaaai',
  '.iiiiiiiiiii.',
];
const KEY: Record<string, number> = { i: INK, h: HOT, l: LIT, m: DEEP, a: MAIN, x: ACC1, y: ACC2, z: ACC3 };
/** Yazıyla çizilmiş küçük damga; `k` eğim (satır kayması). */
function stamp(p: Pad, rows: readonly string[], cx: number, cy: number, lean = 0, flip = false) {
  rows.forEach((r, j) =>
    [...r].forEach((ch, i) => {
      if (!KEY[ch]) return;
      const u = i - (r.length - 1) / 2;
      p.set(
        Math.round(cx) + (flip ? -u : u) + Math.round((j - rows.length / 2) * lean),
        Math.round(cy) + j - (rows.length >> 1),
        KEY[ch],
      );
    }),
  );
}
/**
 * Mesajın ulaştığı yer: mavi kenarlı yıldız + yanında zarf (hasar sayısı üstte kalır). `last` zincirin ucu: tam zarf,
 * yoksa kapak köşesi.
 */
export function mail(p: Pad, v: number, f: number, last: boolean, rich: boolean) {
  star(
    p,
    [13, 17, 15, 10][f] + (last ? 3 : 0) + (rich ? 2 : 0),
    9,
    v * 0.7 - 0.8,
    500 + v * 17,
    [0, 0.12, 0.45, 0.78][f],
    [0.5, 0.36, 0.1, 0][f],
    0.7,
  );
  relief(p, MAIN, DEEP);
  if (f < 1) return;
  const s = v ? -1 : 1;
  if (last)
    stamp(p, f === 3 ? ENV.filter((_, j) => j % 2 === 0) : ENV, s * (10 + f), 1 - f * 2, s * -0.25, !!v);
  else if (f < 3) {
    // zarf köşesi: katlı üçgen
    const x = s * (8 + f),
      y = -1 - f * 2;
    poly(
      p,
      [
        [x - 6, y - 3],
        [x + 6, y - 3],
        [x, y + 5],
      ],
      () => INK,
    );
    poly(
      p,
      [
        [x - 4, y - 2],
        [x + 4, y - 2],
        [x, y + 3],
      ],
      (_, py) => (py < y ? HOT : LIT),
    );
  }
}
/** Zeminde yatık çatlak: birkaç kalın kol, ucuna doğru ince (slashfx `trunks`). */
export function crack(p: Pad, seed: number, f: number) {
  for (let i = 0; i < 5; i++) {
    const a = ((i + 0.7 * hsh(seed, i)) / 5) * TAU,
      L = (9 + 9 * hsh(seed + 1, i)) * [1, 1, 0.75, 0.45][f];
    let x = 0,
      y = 0;
    for (let k = 1; k <= 3; k++) {
      const b = a + (hsh(seed + 2, i, k) - 0.5) * 1.5,
        nx = x + (Math.cos(b) * L) / 3,
        ny = y + (Math.sin(b) * L * 0.5) / 3;
      p.line(x, y + 1, nx, ny + 1, INK);
      if (k < 3 || f < 2) p.line(x, y, nx, ny, f === 0 ? LIT : f === 1 ? MAIN : DEEP);
      x = nx;
      y = ny;
    }
  }
}
/** Rüzgâr isabeti: küçük kıvrım. */
export function curl(p: Pad, v: number, f: number) {
  const s = v ? -1 : 1,
    n = 26,
    a = [0, 0.15, 0.45][f],
    pt = (u: number): [number, number] => {
      const t = u * 4.6,
        r = 9 * (1 - u * 0.72);
      return [Math.cos(t - 2.4) * r, Math.sin(t - 2.4) * r * s];
    };
  for (const [dy, c] of [
    [1, DEEP],
    [0, f ? LIT : HOT],
  ] as const)
    for (let i = Math.floor(a * n); i < n; i++)
      p.line(pt(i / n)[0], pt(i / n)[1] + dy, pt((i + 1) / n)[0], pt((i + 1) / n)[1] + dy, c);
}
/** Yerde üç nokta ("yazıyor" izi). */
export function dots(p: Pad, f: number) {
  [-6, 0, 6].forEach((x, i) => {
    if (i > 3 - f) return;
    for (let y = -1; y <= 1; y++)
      for (let k = -2; k <= 2; k++)
        if (Math.abs(k) + Math.abs(y) * 1.5 < 3.2) p.set(x + k, y, y > 0 ? INK : f < 2 ? MAIN : DEEP);
  });
}

/** Sarmal şerit: ulti dönüşleri ve faks kâğıdı. */
export interface Ribbon {
  R: number;
  /** başlangıç açısı ve dönüş yönü */
  from: number;
  dir: 1 | -1;
  tail: number;
  head: number;
  /** tur başına içe sarma payı (0–1): kuyruk içeride kalır */
  coil: number;
  /** genişlik ve dış kenar oynaması (`s` tur) */
  w: (s: number, q: number) => number;
  edge?: (s: number, q: number) => number;
}
/** Sarmal şerit: her piksel için şeritteki yeri `q` (0 kuyruk, 1 baş), dış kenardan derinliği `v`. */
export function ribbon(p: Pad, o: Ribbon, paint: (q: number, v: number, w: number, along: number) => number) {
  const lo = o.R * Math.min(1, 1 - o.coil * (o.head - o.tail)) + Math.min(0, o.edge?.(o.head, 1) ?? 0) - 56;
  p.fill((x, y) => {
    const r = Math.hypot(x, y);
    if (r > o.R + 8 || r < lo) return 0;
    const b = ((((Math.atan2(y, x) - o.from) * o.dir) % TAU) + TAU) % TAU;
    for (let k = 1; k >= 0; k--) {
      const s = b / TAU + k;
      if (s < o.tail || s > o.head) continue;
      const q = (s - o.tail) / (o.head - o.tail),
        w = o.w(s, q),
        v = o.R * (1 - o.coil * (o.head - s)) + (o.edge?.(s, q) ?? 0) - r;
      if (v < 0 || v >= w) continue;
      const c = paint(q, v, w, s * TAU * o.R);
      if (c) return c;
    }
    return 0;
  });
}
/** Baş dolu ve küt, kuyruk tel. */
export const body = (q: number) => Math.min(1, 0.12 + q * 1.5) * Math.min(1, 0.35 + (1 - q) * 9);

export type Stuff = Material | 'latte' | 'card' | 'talk' | 'mail' | 'leaf' | DeskStuff;
const CUBE = ['.iiiii.', 'ixxxxyi', 'ixxxyyi', 'ixxyyzi', 'iyyyzzi', 'iyyzzzi', '.iiiii.'],
  CHIP = ['.ii.', 'ixyi', 'iyzi', '.ii.'],
  LEAF = [
    ['..iii', '.ixyi', 'ixyyi', 'iyyi.', '.ii..'],
    ['.....', 'iiiii', 'xxyyz', '.iii.'],
    ['.ii..', 'ixyi.', 'iyyzi', '.iyzi', '..ii.'],
  ],
  PAPER = [
    ['iiiiii.', 'ihhhhhi', 'ihhhhli', '.illlli', '..iiii.'],
    ['..iiii', '.ihhli', 'ihhlli', 'illli.', 'iiii..'],
  ];
/** Uçan parça: malzemeye göre. Eski malzemeler (`ink`, `sound`) `brush-fx.ts bit`. */
export function piece(p: Pad, m: Stuff, b: Bit, t: number, g: number, i: number) {
  if (m === 'ink' || m === 'sound') return bit(p, m, b, t, g);
  if (m === 'paper' || m === 'code' || m === 'shade' || m === 'petal' || m === 'tea')
    return deskPiece(p, m, b, t, g, i);
  const u = t / b.life;
  if (u >= 1) return;
  const [x, y] = bitAt(b, t, g),
    dot = (r: number, c: number, hi: number) => {
      for (let j = -r - 1; j <= r + 1; j++)
        for (let k = -r - 1; k <= r + 1; k++) {
          const q = Math.hypot(j, k);
          if (q <= r + 0.3) p.set(x + k, y + j, k + j < 0 || !r ? hi : c);
          else if (q <= r + 1 && k + j > 0) p.set(x + k, y + j, INK);
        }
    };
  if (m === 'latte') {
    if (i < 3) {
      // buz küpü: tek parça uçar, sonra ikiye kırılır
      if (u < 0.5) stamp(p, CUBE, x, y);
      else {
        stamp(p, CHIP, x - 2 - u * 3, y + 1);
        if (u < 0.85) stamp(p, CHIP, x + 2 + u * 3, y - 1, 0, true);
      }
    } else dot(u < 0.55 ? (b.k < 0.5 ? 2 : 1) : u < 0.8 ? 1 : 0, u < 0.5 ? LIT : MAIN, u < 0.7 ? HOT : LIT);
  } else if (m === 'card') {
    if (u < 0.85)
      drawCard(
        p,
        x,
        y,
        b.k * 6 + u * 5,
        8 * (1 - u * 0.4),
        5 * Math.abs(Math.cos(u * 7 + b.k * 6)) + 1,
        u < 0.25,
      );
  } else if (m === 'talk') dot(u < 0.4 ? 2 : 1, u < 0.6 ? LIT : MAIN, HOT);
  else if (m === 'mail') {
    // elektrik kıymığı: iki kırıklı kısa hat, uçuş yönünde
    const [x2, y2] = bitAt(b, Math.max(0, t - 0.03), g),
      D = Math.hypot(x - x2, y - y2) || 1,
      c = (x - x2) / D,
      s = (y - y2) / D,
      l = (4 + b.k * 4) * (1 - u * 0.6),
      q = b.k < 0.5 ? 2 : -2,
      P = [
        [-l, 0],
        [-l * 0.2, q],
        [l * 0.1, -q],
        [l, 0],
      ].map(([a, e]) => [x + a * c - e * s, y + a * s + e * c]);
    for (const [dy, col] of [
      [1, u < 0.6 ? DEEP : INK],
      [0, u < 0.4 ? HOT : u < 0.7 ? LIT : MAIN],
    ])
      for (let k = 1; k < 4; k++) p.line(P[k - 1][0], P[k - 1][1] + dy, P[k][0], P[k][1] + dy, col);
  } else {
    const k = Math.floor(u * 6 + b.k * 3);
    if (i % 3 === 0) stamp(p, PAPER[k % 2], x, y + Math.sin(u * 9 + b.k * 6) * 3, 0, k % 4 > 1);
    else stamp(p, LEAF[k % 3], x, y + Math.sin(u * 8 + b.k * 6) * 4, 0, k % 2 > 0);
  }
}
