/**
 * Plaza lobisi çizimi (v3, Cenk 2026-12-22: "boss cutscenelerindeki gibi kaliteli iş çıkaralım"). Saf: Phaser ve DOM yok;
 * çıktı RGBA tamponu (sanat pikseli), sahne tam sayı ölçekle büyütür. Yerleşim `lobby-layout.ts`, figürler
 * `lobby-people.ts`.
 *
 * Tek ışık: güneş sol arkada, boydan camın dışında. Zemindeki her piksel camdaki kaynağına geri izlenir; kayıtlar, yatay
 * kayıt ve asansör çekirdeği aynı yönde uzun gölge bırakır, nesneler de aynı yöne. Günün saati moda göre (`skyAt`):
 * Hikâye altın sabah, Survivor gündüz, Fazla Mesai gece. Cilalı mermer arka duvarı ters yansıtır.
 *
 * Kare iki parça: durağan taban (`base`, gökyüzü başına bir kez çizilir ve saklanır) + üstüne her karede birkaç küçük
 * canlı parça (metrobüs, kat göstergesi, kapı aralığı, danışman, turnike). `front` yalnız turnike bloğudur: arkasından
 * geçen figür önce, önünde bekleyen sonra çizilir. Aynı (kind, state, h, pad, row) → aynı kare.
 */
import { menuLoops, type SkyMode, type SkyState } from '../ui/menu-art';
import type { MenuMode } from '../systems/mode-menu';
import { MODE_COL } from '../ui/menu-art';
import {
  LOBBY_CFG,
  lobbyLayout,
  padOf,
  pedW,
  pedX,
  type GateRow,
  type LobbyCfg,
  type LobbyKind,
  type LobbyLayout,
  type LobbyPad,
} from './lobby-layout';
import {
  CLERK_FPS,
  CLERK_H,
  CLERK_W,
  CLERK_WAIST,
  PLANT,
  PLANT_H,
  PLANT_W,
  SOFA_H,
  clerkForm,
  clerkFrame,
  sofa,
} from './lobby-people';
import { thicken, type Img } from './lobby-ink';
import { logoArt, ROLE } from './logo-art';

const hex = (s: string) => parseInt(s.slice(1), 16);
const OUT = 0x15171c;

// ---------------------------------------------------------------- tuval
const lerp = (a: number, b: number, k: number) => {
  const r = (a >> 16) + ((b >> 16) - (a >> 16)) * k,
    g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * k,
    c = (a & 255) + ((b & 255) - (a & 255)) * k;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(c);
};
/** RGBA tampon; sanat (0, 0) tamponun (ox, oy) pikselinde. */
class Px {
  readonly d: Uint8ClampedArray<ArrayBuffer>;
  constructor(
    readonly w: number,
    readonly h: number,
    readonly ox = 0,
    readonly oy = 0,
  ) {
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  i(x: number, y: number) {
    x += this.ox;
    y += this.oy;
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : (y * this.w + x) * 4;
  }
  dot(x: number, y: number, c: number, a = 255) {
    const i = this.i(x, y),
      d = this.d;
    if (i < 0) return;
    d[i] = c >> 16;
    d[i + 1] = (c >> 8) & 255;
    d[i + 2] = c & 255;
    d[i + 3] = a;
  }
  /** var olan renge `k` kadar karıştır; boş piksele `k` saydamlıkla koyar */
  mix(x: number, y: number, c: number, k: number) {
    const i = this.i(x, y),
      d = this.d;
    if (i < 0 || k <= 0) return;
    if (!d[i + 3]) return void this.dot(x, y, c, Math.round(k * 255));
    d[i] += ((c >> 16) - d[i]) * k;
    d[i + 1] += (((c >> 8) & 255) - d[i + 1]) * k;
    d[i + 2] += ((c & 255) - d[i + 2]) * k;
  }
  get(x: number, y: number) {
    const i = this.i(x, y),
      d = this.d;
    return i < 0 || !d[i + 3] ? -1 : (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.dot(i, j, c);
  }
  h1(x0: number, x1: number, y: number, c: number) {
    for (let i = x0; i <= x1; i++) this.dot(i, y, c);
  }
  v1(x: number, y0: number, y1: number, c: number) {
    for (let j = y0; j <= y1; j++) this.dot(x, j, c);
  }
  frame(x: number, y: number, w: number, h: number, c: number) {
    this.h1(x, x + w - 1, y, c);
    this.h1(x, x + w - 1, y + h - 1, c);
    this.v1(x, y, y + h - 1, c);
    this.v1(x + w - 1, y, y + h - 1, c);
  }
  img(s: Img, dx: number, dy: number, rows = s.h) {
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < s.w; x++) {
        const k = (y * s.w + x) * 4;
        if (s.px[k + 3])
          this.dot(dx + x, dy + y, (s.px[k] << 16) | (s.px[k + 1] << 8) | s.px[k + 2], s.px[k + 3]);
      }
  }
  /** cilalı zemin: `y` satırının üstündeki görüntü, altına ters ve sönerek */
  mirror(x: number, w: number, y: number, n: number, k: number) {
    for (let j = 0; j < n; j++) {
      const q = k * (1 - Math.floor((j / n) * 4) / 4);
      for (let i = x; i < x + w; i++) {
        const c = this.get(i, y - j);
        if (c >= 0) this.mix(i, y + 1 + j, c, q);
      }
    }
  }
}
function h01(a: number, b = 0, c = 0): number {
  let t =
    Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x7f4a7c15, 1597334677) ^ Math.imul(c, 374761393);
  t ^= t >>> 15;
  t = Math.imul(t, 2246822519);
  t ^= t >>> 13;
  return (t >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- renk
/** cephe rampası: [gölge yüz, ön yüz, cam şeridi, güneş alan kenar] */
type Face = [number, number, number, number];
interface Look {
  sky: number[];
  sun: { core: number; ring: number; halo: number } | null;
  cloud: [number, number, number];
  far: Face;
  mid: Face;
  near: Face;
  /** yanan pencere rengi ve oranı */
  lit: [number, number];
  deck: [number, number, number];
  ground: [number, number, number];
  leaf: [number, number, number];
  /** mermer: gölgede ve ışıkta; ışığın karoda derinlik başına yatay ve dikey kayması (alçak güneş = küçük `rise`) */
  shade: number;
  glow: number;
  slope: number;
  rise: number;
  /** güneşin gücü (0–1), yansımanın gücü */
  power: number;
  gloss: number;
  /** iç mekânın genel tonu (çekirdek, doğrama) bu renge kayar */
  tint: [number, number];
}
const P3 = (...a: string[]) => a.map(hex);
const LOOK: Record<SkyMode, Look> = {
  dawn: {
    sky: P3('#6f86c9', '#93a0d8', '#bfb2dc', '#e8bfc4', '#ffcf9f', '#ffe2a8', '#fff0c4'),
    sun: { core: hex('#fffbe4'), ring: hex('#fff0b8'), halo: hex('#ffe3a0') },
    cloud: P3('#fff1d8', '#f9cdb4', '#d9a6b4') as [number, number, number],
    far: P3('#e2b4b2', '#ecc1b2', '#f0cbb6', '#ffdcb4') as Face,
    mid: P3('#a98aa6', '#c09aa8', '#d3adae', '#ffd9a4') as Face,
    near: P3('#6d6186', '#837291', '#a78d9c', '#ffcf94') as Face,
    lit: [hex('#ffedb0'), 0.05],
    deck: P3('#6a5f80', '#94849a', '#ffd7a2') as [number, number, number],
    ground: P3('#a58a92', '#d7b39c', '#ffdfa8') as [number, number, number],
    leaf: P3('#3c5a55', '#5f8460', '#b7b96a') as [number, number, number],
    shade: hex('#a29bb6'),
    glow: hex('#ffe0ab'),
    slope: 9,
    rise: 8.6,
    power: 0.92,
    gloss: 0.42,
    tint: [hex('#ffcf94'), 0.05],
  },
  noon: {
    sky: P3('#3f8bdc', '#5da3e8', '#7fbaf1', '#a1cff7', '#c0e1fb', '#d9eefd', '#ecf7fe'),
    sun: null,
    cloud: P3('#ffffff', '#e3eefa', '#b9d2ec') as [number, number, number],
    far: P3('#abc8e2', '#b8d3ea', '#c6def1', '#e2f0fa') as Face,
    mid: P3('#7497ba', '#87abcb', '#a6c8e2', '#e3f1fa') as Face,
    near: P3('#466382', '#587a9b', '#86acca', '#d6e8f4') as Face,
    lit: [hex('#ffffff'), 0.04],
    deck: P3('#5b6e84', '#8e9fb2', '#e8f0f6') as [number, number, number],
    ground: P3('#8896a2', '#bcc6c9', '#e9ece4') as [number, number, number],
    leaf: P3('#2c6a4c', '#46935a', '#8cc46a') as [number, number, number],
    shade: hex('#98a6c0'),
    glow: hex('#fbf0d6'),
    slope: 8,
    rise: 10.6,
    power: 0.9,
    gloss: 0.4,
    tint: [hex('#d9eefd'), 0.04],
  },
  night: {
    sky: P3('#0c1130', '#121a42', '#1b2352', '#2a2c62', '#3f366f', '#584278', '#754f7c'),
    sun: null,
    cloud: P3('#3b3f73', '#2f3365', '#262a58') as [number, number, number],
    far: P3('#2c2f5c', '#333768', '#3c4175', '#4c518a') as Face,
    mid: P3('#1a1f46', '#212755', '#2a3164', '#46508c') as Face,
    near: P3('#0f1430', '#151b3c', '#1e264e', '#35407a') as Face,
    lit: [hex('#ffd27a'), 0.34],
    deck: P3('#12162f', '#262c50', '#58619a') as [number, number, number],
    ground: P3('#1a1f3c', '#2a3156', '#57608e') as [number, number, number],
    leaf: P3('#12302f', '#1d4a42', '#3a7258') as [number, number, number],
    shade: hex('#3d4468'),
    glow: hex('#7d8cc4'),
    slope: 6,
    rise: 22,
    power: 0.4,
    gloss: 0.5,
    tint: [hex('#141a3c'), 0.22],
  },
};
const SLATE = P3('#141a2e', '#1d2540', '#273253', '#334067', '#4a5a86');
const BRASS = P3('#5d3d18', '#8c5f26', '#c08e3e', '#ecc26a', '#ffe9ac');
const BRONZE = P3('#1f1a20', '#3a3034', '#5d4c48', '#8c7564');
const STEEL = P3('#3a4256', '#5a6479', '#828da1', '#b0bac8', '#dbe2ea', '#ffffff');
const GLASSY = P3('#0b0f1c', '#141b2e', '#22304a');
const WARM = P3('#c9742a', '#ffb648', '#ffdc86', '#fff6d6');
const GREEN = P3('#0f5a40', '#1fa468', '#4ff09a', '#d2ffe4');
const MARBLE = P3('#a89d92', '#d3c8ba', '#efe6d8', '#fffaf0');
const WALNUT = P3('#2e1c16', '#4c2f22', '#6f4730', '#946342', '#bb8658');
const PURPLE = P3('#3c2468', '#7a4ad0', '#b48cff', '#f0e8ff');
const LANE = Object.fromEntries(Object.entries(MODE_COL).map(([m, c]) => [m, hex(c)])) as Record<
  MenuMode,
  number
>;

// ---------------------------------------------------------------- şehir
/** uzaktaki kule: x, genişlik, tepe satırı, tepe biçimi (0 düz, 1 sola eğik, 2 sağa eğik, 3 basamaklı, 4 anten) */
type Tower = [number, number, number, number];
/** 'x g tepe biçim | …' */
const set = (q: string) => q.split(' | ').map((v) => v.split(' ').map(Number) as Tower);
const CITY: Record<
  LobbyKind,
  { far: Tower[]; mid: Tower[]; near: Tower[]; sun: [number, number]; clouds: number[][] }
> = {
  phone: {
    far: set(
      '-40 13 60 0 | -22 10 48 4 | -9 12 66 1 | 6 8 54 0 | 16 12 40 3 | 30 10 62 0 | 88 9 52 2 | 99 11 66 0 | 112 9 34 4 | 124 14 58 1 | 141 11 46 0 | 155 14 64 3',
    ),
    mid: set(
      '-34 14 70 3 | -13 11 58 0 | 1 12 46 1 | 23 13 68 3 | 90 11 70 0 | 103 13 50 2 | 121 11 72 3 | 135 13 56 0 | 152 13 74 1',
    ),
    near: set(
      '-38 20 88 0 | -8 18 84 3 | 12 15 92 0 | 30 14 86 0 | 88 13 90 0 | 110 22 82 3 | 134 16 90 0 | 152 20 84 0',
    ),
    sun: [20, 62],
    clouds: set('2 24 15 | 112 30 17 | -26 40 12 | 150 22 14 | 30 12 12 | 98 14 10'),
  },
  pc: {
    far: set(
      '-60 16 30 0 | -38 12 18 4 | -20 18 38 1 | 6 12 26 0 | 22 16 12 3 | 46 14 34 0 | 66 12 20 2 | 84 16 32 0 | 104 14 24 4 | 200 14 30 1 | 218 14 14 4 | 238 16 32 0 | 258 13 20 3 | 276 16 34 0 | 298 14 16 2 | 318 18 30 0 | 342 14 22 4 | 362 18 34 0',
    ),
    mid: set(
      '-52 18 40 3 | -26 14 26 0 | -6 18 44 1 | 18 14 22 0 | 38 20 40 3 | 64 15 28 2 | 86 20 46 0 | 204 18 40 3 | 228 15 24 1 | 250 20 44 0 | 276 15 30 2 | 296 20 42 3 | 322 15 26 0 | 344 20 42 1',
    ),
    near: set(
      '-60 30 58 0 | -24 26 52 3 | 8 24 60 0 | 34 28 54 0 | 70 24 60 3 | 96 26 54 0 | 200 26 58 0 | 230 26 52 3 | 262 24 60 0 | 288 30 54 0 | 324 26 60 3 | 352 30 54 0',
    ),
    sun: [58, 32],
    clouds: set('14 14 20 | 84 8 16 | 236 10 22 | 296 18 16 | -34 10 16 | 350 8 18'),
  },
};
const viaduct = (K: LobbyCfg) => K.wallY - (K.w === 320 ? 22 : 27);

function city(b: Px, K: LobbyCfg, m: SkyMode, p: LobbyPad) {
  const L = LOOK[m],
    C = CITY[K.w === 320 ? 'pc' : 'phone'],
    x0 = -p.l,
    x1 = K.w + p.r,
    G = K.wallY - 13,
    n = L.sky.length,
    H = G - 8;
  // gök: düz bantlar, sınırda tek sıra nokta geçişi
  for (let y = -p.t; y < K.wallY; y++) {
    const t = Math.max(0, Math.min(n - 1.001, (y / H) * n)),
      k = Math.floor(t),
      edge = k < n - 1 && ((k + 1) * H) / n - y <= 1;
    for (let x = x0; x < x1; x++) b.dot(x, y, edge && (x & 1) === 0 ? L.sky[k + 1] : L.sky[k]);
  }
  if (m === 'night')
    for (let k = 0; k < 90; k++) {
      const x = Math.floor(h01(5, k) * (x1 - x0)) + x0,
        y = Math.floor(h01(7, k) * (H * 0.55 + p.t)) - p.t;
      b.mix(x, y, 0xd8e0ff, k % 5 ? 0.45 : 1);
    }
  if (L.sun) {
    const [sx, sy] = C.sun;
    for (let y = sy - 22; y <= sy + 22; y++)
      for (let x = sx - 22; x <= sx + 22; x++) {
        const d = Math.hypot(x - sx + 0.5, y - sy + 0.5);
        if (d < 6.2) b.dot(x, y, L.sun.core);
        else if (d < 8.4) b.mix(x, y, L.sun.ring, 0.85);
        else if (d < 14) b.mix(x, y, L.sun.halo, 0.45);
        else if (d < 21) b.mix(x, y, L.sun.halo, 0.2);
      }
  }
  // bulut: tabanı düz küme, güneş tarafı açık
  for (const [cx, cy, r] of C.clouds)
    for (let y = -Math.ceil(r * 0.62); y <= 1; y++)
      for (let x = -r; x <= r; x++) {
        let hit = 0;
        for (const [ox, oy, q] of [
          [0, -r * 0.2, r * 0.42],
          [-r * 0.46, -r * 0.06, r * 0.28],
          [r * 0.42, -r * 0.08, r * 0.32],
          [-r * 0.74, 0, r * 0.2],
          [r * 0.76, 0.4, r * 0.18],
        ]) {
          const dx = (x - ox) / q,
            dy = (y - oy) / q;
          if (dx * dx + dy * dy <= 1) hit = Math.max(hit, dx * 0.5 + dy * 0.9 < -0.35 ? 3 : 2);
        }
        if (Math.abs(x) < r * 0.86 && y >= 0) hit = Math.max(hit, 1);
        if (hit) b.dot(cx + x, cy + y, L.cloud[3 - hit]);
      }
  const tower = ([x, w, top, cap]: Tower, f: Face, seed: number, style: number) => {
    for (let i = x; i < x + w; i++) {
      const u = i - x,
        side = w > 11 ? Math.ceil(w * 0.3) : 2,
        t =
          top +
          (cap === 1
            ? Math.round((u * 7) / w)
            : cap === 2
              ? Math.round(((w - 1 - u) * 7) / w)
              : cap === 3
                ? u < 2 || u >= w - 2
                  ? 6
                  : u < 4 || u >= w - 4
                    ? 3
                    : 0
                : 0);
      for (let y = t; y < G; y++) {
        const v = y - top;
        let c = u >= w - side ? f[0] : f[1];
        // cephe ritmi: yatay kat bandı ya da dikey fin; gölge yüzde sönük
        const pane =
          style === 0 ? v % 3 === 1 && u > 0 : style === 1 ? u % 2 === 1 : v % 4 < 2 && u % 3 !== 0;
        if (pane) c = u >= w - side ? lerp(f[0], f[1], 0.35) : lerp(f[1], f[2], 0.6);
        if (u === 0) c = f[3];
        if (y === t) c = u >= w - side ? f[1] : f[3];
        if (pane && u > 0 && h01(seed, Math.floor(u / (style ? 2 : 3)), Math.floor(v / 3)) < L.lit[1])
          c = lerp(c, L.lit[0], style === 1 ? 0.55 : 0.8);
        b.dot(i, y, c);
      }
    }
    if (cap === 4) {
      const ax = x + (w >> 1);
      b.v1(ax, top - 9, top - 1, f[0]);
      b.h1(ax - 1, ax + 1, top - 1, f[1]);
      if (m === 'night') b.dot(ax, top - 10, 0xff5a5a);
    }
  };
  C.far.forEach((t, k) => tower(t, L.far, 11 + k, k % 2));
  // pus: kulelerin eteği ufka doğru gök rengine karışır
  const haze = L.sky[n - 1];
  for (let y = Math.round(G * 0.52); y < G; y++) {
    const k = Math.min(0.6, Math.floor(((y - G * 0.52) / (G * 0.48)) * 5) * 0.14);
    for (let x = x0; x < x1; x++) b.mix(x, y, haze, k);
  }
  C.mid.forEach((t, k) => tower(t, L.mid, 31 + k, (k + 1) % 3));
  for (let y = Math.round(G * 0.7); y < G; y++) {
    const k = Math.min(0.5, Math.floor(((y - G * 0.7) / (G * 0.3)) * 4) * 0.14);
    for (let x = x0; x < x1; x++) b.mix(x, y, haze, k);
  }
  C.near.forEach((t, k) => tower(t, L.near, 53 + k, k % 2 ? 0 : 2));
  // meydan: ışıklı taş, taflan, ağaç
  for (let y = G; y < K.wallY; y++)
    for (let x = x0; x < x1; x++)
      b.dot(
        x,
        y,
        y === G
          ? L.ground[2]
          : y < G + 5
            ? L.ground[1]
            : (x + (y - G) * 2) % 23 < 9
              ? L.ground[2]
              : L.ground[1],
      );
  // viyadük (metrobüs yolu): korkuluk, tabliye, ayaklar
  const D = viaduct(K);
  for (let x = x0; x < x1; x++) {
    b.dot(x, D, L.deck[2]);
    b.dot(x, D + 1, L.deck[1]);
    b.dot(x, D + 2, L.deck[1]);
    b.dot(x, D + 3, L.deck[0]);
    b.mix(x, D + 4, L.deck[0], 0.4);
    const q = (((x + 6) % 26) + 26) % 26;
    if (q < 4)
      for (let y = D + 4; y < G + 1; y++) b.dot(x, y, q === 0 ? L.deck[2] : q === 3 ? L.deck[0] : L.deck[1]);
  }
  const bush = (cx: number, cy: number, rx: number, ry: number, s: number) => {
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) {
        const nx = x / rx,
          ny = y / ry,
          e = nx * nx + ny * ny + 0.16 * Math.sin((x + s) * 1.9) * Math.cos(y * 1.7 + s);
        if (e > 1) continue;
        const l = -0.6 * nx - 0.75 * ny + 0.25 * Math.sin((x - y + s) * 1.3);
        b.dot(cx + x, cy + y, L.leaf[l > 0.42 ? 2 : l > -0.25 ? 1 : 0]);
      }
  };
  const step = K.w === 320 ? 46 : 33;
  for (let k = Math.floor(x0 / step) - 1; k * step < x1 + step; k++) {
    const x = k * step + (K.w === 320 ? 14 : 8);
    // ince gövde, yuvarlak taç
    b.v1(x, G - 6, G + 7, L.leaf[0]);
    b.v1(x + 1, G - 4, G + 7, lerp(L.leaf[0], OUT, 0.3));
    bush(x, G - 8, 6, 6, k * 3);
    // taflan saksısı
    for (let i = 0; i < 4; i++) bush(x + 12 + i * 4, G + 6, 3, 3, k + i * 2);
    b.rect(x + 9, G + 9, 19, 3, L.deck[1]);
    b.h1(x + 9, x + 27, G + 9, L.deck[2]);
  }
}

/** kayıtların x'i (çekirdekten dışa eşit aralık): cam ve güneş gölgesi aynı listeyi kullanır */
function mullions(K: LobbyCfg, p: LobbyPad) {
  const out: number[] = [];
  for (let x = K.core.x - K.mullion; x > -p.l - 2; x -= K.mullion) out.push(x);
  for (let x = K.core.x + K.core.w + K.mullion - 1; x < K.w + p.r + 2; x += K.mullion) out.push(x);
  return out;
}
/** üst panjur: güneş kırıcı kanatlar (üst kümenin arkası sakin ve koyu kalır) */
const louvreY = (K: LobbyCfg) => (K.w === 320 ? 2 : 22);

function glazing(b: Px, K: LobbyCfg, m: SkyMode, p: LobbyPad, zone: Uint8Array) {
  const L = LOOK[m],
    x0 = -p.l,
    x1 = K.w + p.r,
    solid = (x: number, y: number, c: number) => {
      b.dot(x, y, lerp(c, L.tint[0], L.tint[1]));
      const i = b.i(x, y);
      if (i >= 0) zone[i >> 2] = 0;
    };
  // camın kendisi: geniş iki parıltı bandı, aynı eğim
  for (let y = -p.t; y < K.wallY - 2; y++)
    for (let x = x0; x < x1; x++) {
      const q = (((x + y * 0.55) % 61) + 61) % 61;
      if (q < 9 || (q > 12 && q < 15)) b.mix(x, y, 0xffffff, m === 'night' ? 0.05 : 0.13);
    }
  // panjur kanatları: yukarıda sık ve kalın, aşağıda ince
  const LY = louvreY(K);
  for (let y = -p.t; y < LY; y++) {
    const up = LY - y,
      fin = up % 6 === 0 ? 2 : up % 6 === 5 || (up > 9 && up % 6 === 4) ? 1 : 0;
    for (let x = x0; x < x1; x++)
      if (fin) solid(x, y, fin === 2 ? BRONZE[2] : BRONZE[0]);
      else b.mix(x, y, 0x232a48, Math.min(0.62, 0.16 + Math.floor(up / 6) * 0.13));
  }
  for (const mx of mullions(K, p))
    for (let y = -p.t; y < K.wallY; y++) {
      solid(mx, y, BRONZE[3]);
      solid(mx + 1, y, BRONZE[1]);
      solid(mx + 2, y, BRONZE[0]);
    }
  for (let x = x0; x < x1; x++) {
    solid(x, K.transom, BRONZE[3]);
    solid(x, K.transom + 1, BRONZE[0]);
    solid(x, K.wallY - 2, BRONZE[2]);
    solid(x, K.wallY - 1, BRONZE[0]);
  }
}

// ---------------------------------------------------------------- iç mekân
const LOGO = logoArt('sign');
/** balonun panodaki yeri: gövde `K.sign` kutusunun tabanına oturur, çatı çıkıntısı üstüne, kuyruk altına taşar */
export const signAt = (K: LobbyCfg) => ({
  x: K.sign.x,
  y: K.sign.y + K.sign.h - LOGO.body.h - LOGO.body.y,
});
/** ışıklı balonun renkleri (ROLE sırası): içeriden yanan krem yüz, sıcak kenar, çelik yan yüz */
const SIGN_ON: readonly number[] = [
  0,
  OUT,
  STEEL[0],
  WARM[3],
  WARM[2],
  WARM[3],
  0xe3233d,
  0xff6a6f,
  0x8f1027,
  OUT,
  WARM[2],
];
/** ünlemin ampulü sönükken yalnız kendi bölmesi (ve kenarı) kararır; siyah ünlem okunur kalır */
const SIGN_OFF: Readonly<Record<number, number>> = { [ROLE.halo]: 0x8b7f74, [ROLE.haloRim]: 0x5d4c48 };
/** balonun siluetini saran ışık halkası: 1. ve 2. pikselin karışım payı */
const SIGN_GLOW = [0.42, 0.18];
/**
 * Pano: ışıklı kutu tabela olarak balon logosu (Cenk 2026-12-23, L1; `art/logo-art.ts`). `halo`: durağan bütün;
 * değilse yalnız ünlemin sönen bölmesi.
 */
function sign(b: Px, K: LobbyCfg, bang: boolean, halo: boolean, p: LobbyPad, zone?: Uint8Array) {
  const g = K.sign,
    { x: x0, y: y0 } = signAt(K),
    B = { x: x0 + LOGO.body.x, y: y0 + LOGO.body.y, w: LOGO.body.w, h: LOGO.body.h },
    role = (i: number, j: number) =>
      i >= 0 && j >= 0 && i < LOGO.w && j < LOGO.h ? LOGO.role[j * LOGO.w + i] : 0;
  if (halo) {
    for (const rx of [g.x + 9, g.x + g.w - 11]) {
      b.v1(rx, -p.t, B.y - 1, BRONZE[2]);
      b.v1(rx + 1, -p.t, B.y - 1, BRONZE[0]);
    }
    // panonun duvara vuran ışığı
    for (let y = B.y - 6; y < B.y + B.h + 7; y++)
      for (let x = B.x - 7; x < B.x + B.w + 7; x++) {
        const dx = Math.max(B.x - x, x - B.x - B.w + 1, 0),
          dy = Math.max(B.y - y, y - B.y - B.h + 1, 0),
          d = Math.hypot(dx, dy);
        if (x >= K.core.x && x < K.core.x + K.core.w && d < 7) b.mix(x, y, WARM[0], d < 3 ? 0.3 : 0.14);
      }
    // siluetin çevresinde ince ışık halkası (camın önünde de)
    for (let j = -2; j < LOGO.h + 2; j++)
      for (let i = -2; i < LOGO.w + 2; i++) {
        if (role(i, j)) continue;
        const d1 = role(i - 1, j) || role(i + 1, j) || role(i, j - 1) || role(i, j + 1),
          d2 =
            role(i - 2, j) ||
            role(i + 2, j) ||
            role(i, j - 2) ||
            role(i, j + 2) ||
            role(i - 1, j - 1) ||
            role(i + 1, j - 1) ||
            role(i - 1, j + 1) ||
            role(i + 1, j + 1);
        if (d1 || d2) b.mix(x0 + i, y0 + j, WARM[1], SIGN_GLOW[d1 ? 0 : 1]);
      }
  }
  for (let j = 0; j < LOGO.h; j++)
    for (let i = 0; i < LOGO.w; i++) {
      const r = role(i, j),
        off = SIGN_OFF[r];
      if (!r || (!halo && off === undefined)) continue;
      const x = x0 + i,
        y = y0 + j,
        q = b.i(x, y);
      b.dot(x, y, bang || off === undefined ? SIGN_ON[r] : off);
      // kuyruk ve çıkıntı da metrobüsün önünde
      if (zone && q >= 0) zone[q >> 2] = 0;
    }
}

/** 3×5 rakamlar (satır başına 3 bit) */
const DIGIT: readonly number[][] = [
  [7, 5, 5, 5, 7],
  [2, 6, 2, 2, 7],
  [7, 1, 7, 4, 7],
  [7, 1, 7, 1, 7],
  [5, 5, 7, 1, 1],
  [7, 4, 7, 1, 7],
  [7, 4, 7, 5, 7],
  [7, 1, 1, 1, 1],
  [7, 5, 7, 5, 7],
  [7, 5, 7, 1, 7],
];

/** Asansör turu: 24'te bekler, iner, kapı aralanır (kimse inmez), geri çıkar. `gap` kapı aralığı (px). */
export const LIFT_PERIOD = 17;
export function liftAt(t: number): { floor: number; dir: -1 | 0 | 1; gap: number } {
  const c = ((t % LIFT_PERIOD) + LIFT_PERIOD) % LIFT_PERIOD,
    TOP = 24;
  if (c < 4) return { floor: TOP, dir: 0, gap: 1 };
  if (c < 7.6) return { floor: Math.round(TOP * (1 - (c - 4) / 3.6)), dir: -1, gap: 1 };
  if (c < 11.4) {
    const u = c - 7.6,
      k = Math.max(0, Math.min(1, Math.min((u - 0.3) / 0.5, (3.6 - u) / 0.5)));
    return { floor: 0, dir: 0, gap: 1 + 2 * Math.round(k * 4) };
  }
  if (c < 15) return { floor: Math.round((TOP * (c - 11.4)) / 3.6), dir: 1, gap: 1 };
  return { floor: TOP, dir: 0, gap: 1 };
}

/** fırçalanmış çelik kanadın yatay ton profili (0 dış kenar … 1 birleşme) */
const BRUSH = [1, 2, 3, 4, 5, 4, 3, 2, 2, 3, 3, 2, 1, 2, 3, 4, 3, 2];
function door(b: Px, K: LobbyCfg, gap: number, m: SkyMode) {
  const D = K.door,
    L = LOOK[m],
    half = D.w >> 1,
    g = gap >> 1,
    cx = D.x + half;
  // kabin: sıcak ışık, aynalı arka duvar, tutamak
  for (let x = cx - g - 1; x < cx + g + 1; x++)
    for (let y = D.y; y < D.y + D.h - 2; y++) {
      const e = Math.min(x - (cx - g - 1), cx + g - x);
      b.dot(
        x,
        y,
        gap < 3
          ? WARM[3]
          : y < D.y + 3
            ? 0xffffff
            : y > D.y + D.h - 7
              ? WARM[1]
              : y === D.y + 26 || y === D.y + 27
                ? BRASS[2]
                : e < 1
                  ? WARM[3]
                  : WARM[2],
      );
    }
  for (const s of [-1, 1])
    for (let u = 0; u < half - g - 1; u++) {
      // kanat dışa kayar: profil birleşme kenarına bağlı
      const x = s < 0 ? cx - g - 2 - u : cx + g + 1 + u,
        q = BRUSH[Math.min(BRUSH.length - 1, s < 0 ? half - 2 - u : u + 1)] ?? 2;
      for (let y = D.y; y < D.y + D.h - 2; y++) {
        const v = (y - D.y) / D.h;
        let c = STEEL[Math.max(0, Math.min(5, q + (v < 0.16 ? 1 : v > 0.78 ? -1 : 0)))];
        c = lerp(c, v < 0.5 ? L.sky[4] : L.shade, v < 0.5 ? 0.22 : 0.16);
        if (y === D.y + 17 || y === D.y + 31) c = STEEL[0];
        if (y === D.y + 18 || y === D.y + 32) c = lerp(c, 0xffffff, 0.35);
        if (u < 3) c = lerp(c, WARM[1], [0.75, 0.42, 0.18][u]);
        b.dot(x, y, c);
      }
    }
}
function liftSign(b: Px, K: LobbyCfg, floor: number, dir: number, blink: boolean) {
  const g = K.lift;
  b.rect(g.x, g.y, g.w, g.h, GLASSY[0]);
  const s = String(floor),
    x0 = g.x + 12 + (s.length < 2 ? 2 : 0);
  [...s].forEach((ch, i) =>
    DIGIT[+ch].forEach((row, r) => {
      for (let k = 0; k < 3; k++) if (row & (4 >> k)) b.dot(x0 + i * 4 + k, g.y + 1 + r, WARM[r < 2 ? 2 : 1]);
    }),
  );
  for (let r = 0; r < 3; r++) {
    const on = (d: number) => (dir === d && !blink ? GREEN[2] : 0x1d3a34);
    for (let k = -r; k <= r; k++) if (r < 3 && Math.abs(k) <= r) b.dot(g.x + 5 + k, g.y + r, on(1));
  }
  // aşağı ok: yukarı okun altında, tek satır boşlukla
  for (let r = 0; r < 3; r++)
    for (let k = -(2 - r); k <= 2 - r; k++)
      b.dot(g.x + 5 + k, g.y + 4 + r, dir === -1 && !blink ? GREEN[2] : 0x1d3a34);
}

/** asansör çekirdeği: koyu arduvaz, pirinç derz, basamaklı bronz kapı kasası, kasayı dolanan ışık */
function core(b: Px, K: LobbyCfg, m: SkyMode, p: LobbyPad, zone: Uint8Array) {
  const { x, w } = K.core,
    D = K.door,
    L = LOOK[m],
    put = (i: number, y: number, c: number) => {
      b.dot(i, y, lerp(c, L.tint[0], L.tint[1]));
      const q = b.i(i, y);
      if (q >= 0) zone[q >> 2] = 0;
    };
  for (let y = -p.t; y < K.wallY; y++)
    for (let i = x; i < x + w; i++) {
      const u = i - x,
        pu = u < w / 2 ? u : w - 1 - u,
        // ışık soldan: sol kenar açık, sağa doğru kademe kademe kararır
        q = u < 2 ? 4 : u < w * 0.3 ? 3 : u < w * 0.72 ? 2 : u < w - 2 ? 1 : 0;
      let c = SLATE[q];
      // büyük arduvaz levhalar: dikey derz iki yanda, yatay derz seyrek
      if (pu === 8 || ((K.wallY - y) % 38 === 37 && u > 1)) c = BRASS[q > 2 ? 2 : 1];
      put(i, y, c);
    }
  for (let y = -p.t; y < K.wallY; y++) {
    put(x - 1, y, OUT);
    put(x + w, y, OUT);
  }
  // kasa: dışta bronz basamak, içte pirinç, kapıyı saran ışık çizgisi
  const F = { x: D.x - 5, y: K.lift.y - 2, w: D.w + 10, h: K.wallY - K.lift.y + 2 };
  for (let r = 6; r > 0; r -= 2)
    for (let y = F.y - r; y < K.wallY; y++)
      for (let i = F.x - r; i < F.x + F.w + r; i++) if (i >= x && i < x + w) b.mix(i, y, WARM[0], 0.1);
  b.rect(F.x, F.y, F.w, F.h, OUT);
  b.rect(F.x + 1, F.y + 1, F.w - 2, F.h - 1, BRONZE[1]);
  b.h1(F.x + 1, F.x + F.w - 2, F.y + 1, BRASS[3]);
  b.v1(F.x + 1, F.y + 1, K.wallY - 1, BRASS[3]);
  b.v1(F.x + 2, F.y + 2, K.wallY - 1, BRASS[1]);
  b.v1(F.x + F.w - 2, F.y + 2, K.wallY - 1, BRONZE[0]);
  b.v1(F.x + F.w - 3, F.y + 2, K.wallY - 1, BRASS[1]);
  b.rect(D.x - 2, D.y - 2, D.w + 4, D.h + 2, WARM[2]);
  b.rect(D.x - 1, D.y - 1, D.w + 2, D.h + 1, OUT);
  // eşik: pirinç bant, altında koyu derz (kapı zemine akmasın)
  b.h1(D.x - 1, D.x + D.w, K.wallY - 2, BRASS[3]);
  b.h1(D.x - 1, D.x + D.w, K.wallY - 1, OUT);
  // çağrı paneli
  const c = K.call;
  b.rect(c.x, c.y, c.w, c.h, OUT);
  b.rect(c.x + 1, c.y + 1, c.w - 2, c.h - 2, STEEL[3]);
  b.v1(c.x + 1, c.y + 1, c.y + c.h - 2, STEEL[4]);
  b.rect(c.x + 2, c.y + 2, 1, 2, WARM[1]);
  b.rect(c.x + 2, c.y + c.h - 4, 1, 2, STEEL[1]);
  // süpürgelik
  for (let i = x; i < x + w; i++) if (i < F.x || i >= F.x + F.w) put(i, K.wallY - 1, BRASS[1]);
}

/** sarkan ışık tüpleri: ince tel, bronz başlık, içeriden yanan cam */
function tubes(b: Px, K: LobbyCfg, m: SkyMode, p: LobbyPad) {
  const k = m === 'night' ? 1.6 : 1;
  for (const { x, y } of K.tubes) {
    const top = y - 13;
    for (let j = -p.t; j < top; j++) b.dot(x, j, BRONZE[1]);
    for (let j = top - 3; j < y + 4; j++)
      for (let i = x - 4; i <= x + 4; i++) {
        const d = Math.hypot(i - x, Math.max(0, top - j, j - y));
        if (d < 4.4) b.mix(i, j, WARM[2], (d < 2.6 ? 0.36 : 0.16) * k);
      }
    b.rect(x - 1, top - 1, 3, 2, BRONZE[0]);
    b.v1(x - 1, top + 1, y, WARM[3]);
    b.v1(x, top + 1, y, 0xffffff);
    b.v1(x + 1, top + 1, y, WARM[1]);
    b.dot(x, y + 1, WARM[2]);
  }
}

// ---------------------------------------------------------------- zemin
/** kaçış: ölçek duvar dibinde 1, öne geldikçe büyür (figür boyu sabit, eğim hafif) */
const VP = 150,
  DEEP = 17,
  SLAB = 24;
function floor(b: Px, K: LobbyCfg, Lay: LobbyLayout, m: SkyMode, p: LobbyPad) {
  const L = LOOK[m],
    x0 = -p.l,
    x1 = K.w + p.r,
    W = x1 - x0,
    y1 = Lay.h + p.b,
    H = y1 - K.wallY,
    cx = K.door.x + K.door.w / 2,
    vy = K.wallY - VP,
    mull = mullions(K, p),
    lit = new Uint8Array(W * H),
    LY = louvreY(K);
  const open = (sx: number, sy: number) => {
    if (sy < LY || Math.abs(sy - K.transom) < 1.2) return false;
    if (sx > K.core.x - 2 && sx < K.core.x + K.core.w + 2) return false;
    for (const q of mull) if (sx > q - 0.6 && sx < q + 3.2) return false;
    return true;
  };
  for (let y = 0; y < H; y++) {
    const s = (y + 0.5 + VP) / VP,
      z = DEEP * (1 - 1 / s);
    for (let x = 0; x < W; x++) {
      const X = (x + x0 + 0.5 - cx) / s + cx,
        sx = X - z * L.slope,
        sy = K.wallY - z * L.rise;
      if (open(sx, sy)) lit[y * W + x] = 2;
    }
  }
  // nesne gölgeleri: ayak izi, ışığın yönünde yüksekliği kadar sürünür
  const cast = (x: number, w: number, yF: number, d: number, h: number, soft = 0) => {
    const s = (yF - vy) / VP,
      dz = h / L.rise,
      dx = dz * L.slope * s,
      dy = dz * (VP / DEEP) * s * s,
      n = Math.max(1, Math.ceil(Math.max(dx, dy)));
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        r = soft * t;
      for (let j = Math.round(yF - d + dy * t); j <= Math.round(yF + dy * t); j++)
        for (let i = Math.round(x + dx * t + r); i < Math.round(x + w + dx * t - r); i++) {
          const a = i - x0,
            q = j - K.wallY;
          if (a >= 0 && a < W && q >= 0 && q < H) lit[q * W + a] = lit[q * W + a] ? 1 : 0;
        }
    }
  };
  const D = K.desk,
    S = K.sofa;
  cast(D.x, D.w, D.yF, D.d, D.h);
  cast(S.x + 1, S.w - 2, S.yF, S.d, S.h + 7);
  for (const q of K.plants) {
    cast(q.x - 4, 9, q.y, 3, 10);
    cast(q.x - 1, 3, q.y, 2, 34);
  }
  for (let i = 0; i <= Lay.lanes.length; i++)
    cast(pedX(Lay.row, i), pedW(Lay.row, i), K.gate.yF, K.gate.d, K.gate.hp);
  for (const l of Lay.lanes) for (const q of [l.feet[0], l.mate]) cast(q.x - 6, 13, q.y + 1, 4, 34, 2);

  const wall = (x: number, y: number) => b.get(x, y);
  for (let y = 0; y < H; y++) {
    const Y = K.wallY + y,
      s = (y + 0.5 + VP) / VP,
      z = DEEP * (1 - 1 / s),
      zu = DEEP * (1 - 1 / ((y - 0.5 + VP) / VP)),
      row = Math.floor(z),
      seam = y > 0 && Math.floor(zu) !== row,
      fade = z > 9 ? 0.72 : z > 5.5 ? 0.86 : 1,
      rk = y < 1 ? 0 : L.gloss * Math.max(0, 1 - Math.floor(y / 7) / 9);
    for (let x = 0; x < W; x++) {
      const X = x + x0,
        u = ((X + 0.5 - cx) / s + SLAB / 2 + SLAB * 40) / SLAB,
        col = Math.floor(u),
        fu = u - col,
        fz = z - row,
        q = lit[y * W + x],
        tone = 1 + (h01(col, row, 3) - 0.5) * 0.075;
      // damar: levha başına en çok bir çatlak; çapraz, iki kırıklı, ucu levhada söner
      const a = h01(col, row, 9),
        run = h01(col, row, 17),
        g = run * 0.7 - 0.1 + fu * (0.5 + a * 0.5) + (fu > 0.35 ? 0.09 : 0) - (fu > 0.7 ? 0.16 : 0),
        thick = 0.62 * Math.max(DEEP / (VP * s * s), (0.5 + a * 0.5) / (SLAB * s)),
        vein = a > 0.62 && fu > 0.08 && fu < 0.5 + run * 0.4 && Math.abs(fz - g) < thick;
      let c = lerp(L.shade, L.glow, q === 2 ? L.power * fade : q === 1 ? 0.1 : 0.06);
      if (q === 2 && (x === 0 || lit[y * W + x - 1] !== 2 || (x < W - 1 && lit[y * W + x + 1] !== 2)))
        c = lerp(L.shade, L.glow, L.power * 0.62);
      c = lerp(c, tone > 1 ? 0xffffff : 0x1c2040, Math.abs(tone - 1));
      if (vein) c = q === 2 ? lerp(c, L.shade, 0.26) : lerp(c, 0xffffff, 0.09);
      if (fu * SLAB * s < 1 || seam) c = lerp(c, 0x232848, q === 2 ? 0.16 : 0.2);
      // cila: arka duvarın ters görüntüsü
      if (rk > 0) {
        const r = wall(X, K.wallY - 1 - Math.round(y * 1.08));
        if (r >= 0) c = lerp(c, r, rk * (q === 2 ? 0.62 : 1));
      }
      if (y === 0) c = lerp(c, 0x1c2040, 0.4);
      b.dot(X, Y, c);
    }
  }
  // nesnelerin dibi: temas gölgesi
  const pool = (cx2: number, cy: number, rx: number, ry: number, k: number) => {
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) {
        const e = (x / rx) ** 2 + (y / ry) ** 2;
        if (e <= 1 && cy + y >= K.wallY) b.mix(cx2 + x, cy + y, 0x1c2040, e < 0.5 ? k : k * 0.5);
      }
  };
  for (const l of Lay.lanes) for (const q of [l.feet[0], l.mate]) pool(q.x, q.y + 1, 10, 2, 0.42);
  for (const q of K.plants) pool(q.x + 1, q.y, 8, 2, 0.4);
  pool(D.x + (D.w >> 1), D.yF + 1, (D.w >> 1) + 2, 2, 0.4);
  pool(S.x + (S.w >> 1), S.yF, (S.w >> 1) + 1, 3, 0.45);
}

/**
 * Resepsiyon (mürekkep dili): mermer tezgâh, yivli ceviz ön, tezgâh altından sızan ışık. Tuval her yanda 2 px pay
 * taşır (`thicken`).
 */
function counter(K: LobbyCfg): Img {
  const S = K.desk,
    H = S.h + S.d + 2,
    b = new Px(S.w, H),
    yF = 1 + S.d,
    turn = Math.round(S.w * 0.66);
  b.rect(0, 0, S.w, H, OUT);
  b.rect(1, 1, S.w - 2, S.d, MARBLE[2]);
  // tezgâhta tek sert gölge (sağda, eğik) ve tek parlama
  for (let y = 1; y < yF; y++) b.h1(turn + 6 - y, S.w - 2, y, MARBLE[1]);
  b.h1(3, 12, 2, MARBLE[3]);
  b.h1(1, S.w - 2, yF, MARBLE[3]);
  b.h1(1, S.w - 2, yF + 1, MARBLE[0]);
  b.h1(1, S.w - 2, yF + 2, OUT);
  b.h1(2, S.w - 3, yF + 3, WARM[2]);
  for (let y = yF + 4; y < H - 1; y++)
    for (let x = 1; x < S.w - 1; x++)
      b.dot(x, y, (x - 2) % 5 === 4 || y === yF + 4 ? WALNUT[1] : x > turn ? WALNUT[2] : WALNUT[3]);
  b.v1(3, yF + 6, H - 5, WALNUT[4]);
  b.h1(1, S.w - 2, H - 2, BRASS[2]);
  return thicken({ w: b.w, h: b.h, px: b.d });
}

/** tezgâhın üstündekiler (geniş bankoda): telefon, damgalı form yığını (kimse okumadığı için yükselir) */
function clutter(b: Px, K: LobbyCfg) {
  const S = K.desk,
    yT = S.yF - S.h - S.d + 2,
    sx = S.x + S.w - 11;
  if (S.w < 50) return;
  b.rect(sx - 3, yT - 10, 13, 15, OUT);
  for (let k = 0; k < 6; k++) {
    const y = yT + 3 - k * 2,
      j = k % 2;
    b.h1(sx - 1 + j, sx + 7 + j, y, k === 5 ? 0xffffff : MARBLE[2]);
    b.h1(sx + 4 + j, sx + 5 + j, y, 0xe0364a);
  }
  const tx = S.x + 3;
  b.rect(tx, yT - 1, 10, 6, OUT);
  b.rect(tx + 1, yT, 7, 3, 0x4a5066);
  b.h1(tx + 1, tx + 4, yT, 0x8b94a9);
  b.dot(tx + 6, yT + 2, GREEN[2]);
}

/** evrak kutusu: danışmanın itip düşürdüğü formlar doğrudan buraya */
const BIN: Img = (() => {
  const b = new Px(9, 14);
  b.rect(0, 4, 9, 10, OUT);
  b.rect(1, 5, 7, 8, STEEL[3]);
  b.rect(5, 5, 3, 8, STEEL[2]);
  b.v1(3, 6, 11, STEEL[1]);
  b.v1(1, 6, 9, STEEL[5]);
  // buruşuk formlar ağzından taşar
  b.rect(1, 2, 7, 3, OUT);
  b.rect(2, 1, 5, 2, OUT);
  b.rect(2, 2, 3, 2, 0xffffff);
  b.rect(5, 3, 2, 1, MARBLE[1]);
  b.dot(3, 1, 0xffffff);
  return thicken({ w: b.w, h: b.h, px: b.d });
})();

function bubble(b: Px, q: { x: number; y: number; w: number; h: number }) {
  b.rect(q.x + 1, q.y, q.w - 2, q.h, OUT);
  b.rect(q.x, q.y + 1, q.w, q.h - 2, OUT);
  b.rect(q.x + 1, q.y + 1, q.w - 2, q.h - 2, PURPLE[2]);
  b.h1(q.x + 1, q.x + q.w - 2, q.y + 1, PURPLE[3]);
  b.h1(q.x + 1, q.x + q.w - 2, q.y + q.h - 2, PURPLE[1]);
  for (const [x, y, c] of [
    [1, 0, PURPLE[1]],
    [2, 0, PURPLE[1]],
    [0, 0, OUT],
    [3, 0, OUT],
    [1, 1, PURPLE[1]],
    [0, 1, OUT],
    [2, 1, OUT],
    [1, 2, OUT],
  ])
    b.dot(q.x + 1 + x, q.y + q.h - 1 + y, c);
  const gx = q.x + (q.w >> 1) - 2,
    gy = q.y + 2;
  for (const [x, y] of [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [3, 1],
    [2, 2],
    [1, 2],
    [1, 3],
    [1, 5],
  ])
    b.dot(gx + x, gy + y, PURPLE[0]);
}

// ---------------------------------------------------------------- turnike
/** kanat açısı (0 kapalı … 3 açık): yatay açılım ve asansöre doğru dönüşün yükselişi, geçit yarısına oranla */
const WING: readonly [number, number][] = [
  [1, 0],
  [0.8, 0.18],
  [0.45, 0.36],
  [0.12, 0.44],
];
function gates(b: Px, K: LobbyCfg, L: LobbyLayout, selI: number, wings: readonly number[], pulse: number) {
  const G = K.gate,
    yFace = G.yF - G.hp + 1,
    yT = yFace - G.d,
    yG = G.yF - (G.d >> 1),
    R = L.row,
    n = L.lanes.length,
    top = L.lanes[0].gate.y,
    bot = top + G.lintelH - 1,
    lx0 = pedX(R, 0) + 1,
    lx1 = pedX(R, n) + pedW(R, n) - 2;
  L.lanes.forEach((l, i) => {
    const on = i === selI,
      half = R.lw / 2,
      [kx, ky] = WING[wings[i]],
      w = Math.max(3, Math.round((half - 1) * kx)),
      rise = Math.round(half * ky * 0.5);
    for (const s of [0, 1])
      for (let u = 0; u < w; u++) {
        const x = s ? l.gate.x + R.lw - 1 - u : l.gate.x + u,
          lift = Math.round((u / Math.max(1, w - 1)) * rise),
          // serbest uç yuvarlak omuzlu
          cut = u > w - 3 ? (u === w - 1 ? 3 : 1) : 0,
          y0 = yG - G.wingH + 1 - lift + cut,
          y1 = yG - 1 - lift;
        for (let y = y0; y <= y1; y++) {
          const edge = y === y0 || u === w - 1,
            shine = (u + (y - y0)) % 15 < 3;
          if (edge) b.dot(x, y, on ? GREEN[y === y0 ? 3 : 2] : 0xe6f6fb);
          else b.mix(x, y, on ? 0x8af5c0 : shine ? 0xffffff : 0xa6d3e4, shine ? 0.5 : on ? 0.3 : 0.34);
        }
        b.dot(x, y1 + 1, on ? GREEN[1] : 0x6f98ac);
      }
  });
  for (let i = 0; i <= n; i++) {
    const x = pedX(R, i),
      w = pedW(R, i),
      lit = i === selI || i === selI + 1;
    // üst yüz: çelik çerçeveli siyah cam
    for (let y = yT; y < yFace; y++)
      for (let k = 1; k < w - 1; k++)
        b.dot(
          x + k,
          y,
          k === 1 || y === yT
            ? STEEL[5]
            : k === w - 2
              ? STEEL[2]
              : lit && y > yT + 2 && y < yFace - 1
                ? GREEN[1]
                : GLASSY[1],
        );
    if (lit) for (let k = 2; k < w - 2; k++) b.dot(x + k, yT + 3 + (pulse % 4) + 1, GREEN[3]);
    // ön yüz
    b.h1(x + 1, x + w - 2, yFace, STEEL[4]);
    for (let y = yFace + 1; y <= G.yF; y++)
      for (let k = 1; k < w - 1; k++) {
        const v = (y - yFace) / G.hp;
        let c =
          k === 1 ? STEEL[4] : k === w - 2 ? STEEL[0] : v < 0.35 ? STEEL[3] : v < 0.75 ? STEEL[2] : STEEL[1];
        if (w > 10 && k > 2 && k < w - 3 && y > yFace + 2 && y < G.yF - 2)
          c = v < 0.5 ? GLASSY[2] : GLASSY[1];
        if (y >= G.yF - 1) c = BRONZE[0];
        b.dot(x + k, y, c);
      }
    b.frame(x, yT - 1, w, G.yF - yT + 3, OUT);
    // iki şerit arası genişse (telefon) gövdenin içi alçak bir yeşillik
    if (w > 16) {
      for (let y = yT + 1; y < yFace; y++)
        for (let k = 4; k < w - 4; k++) b.dot(x + k, y, y < yT + 3 ? 0x2a1c18 : WALNUT[1]);
      for (let k = 0; k * 4 < w - 10; k++) {
        const bx = x + 6 + k * 4,
          by = yT + 4 - ((k * 5) % 3);
        for (let j = -4; j <= 4; j++)
          for (let q = -3; q <= 3; q++) {
            const e = (q / 3.2) ** 2 + (j / 4.4) ** 2;
            if (e > 1) continue;
            const v = -0.5 * q - 0.6 * j + 1.4 * Math.sin((q + k) * 2.1 + j * 1.7);
            b.dot(
              bx + q,
              by + j,
              e > 0.8 && j > -2 ? 0x12392a : v > 1.5 ? 0x8cc46a : v > -0.6 ? 0x37884d : 0x1b5237,
            );
          }
      }
    }
    // geçide bakan yüzde durum çizgisi
    for (const [k, a] of [
      [1, i - 1],
      [w - 2, i],
    ])
      if (a >= 0 && a < n) b.v1(x + k, yFace + 2, G.yF - 3, a === selI ? GREEN[2] : STEEL[3]);
    const px = x + (w >> 1) - 1;
    for (let y = bot + 1; y < yT - 1; y++) {
      b.dot(px - 1, y, OUT);
      b.dot(px, y, STEEL[4]);
      b.dot(px + 1, y, STEEL[1]);
      b.dot(px + 2, y, OUT);
    }
  }
  // tabela: siyah cam kiriş; üst kenarı ışığı alır, seçili bölmenin altı mod renginde yanar
  b.rect(lx0 - 1, top - 1, lx1 - lx0 + 3, G.lintelH + 2, OUT);
  b.rect(lx0, top, lx1 - lx0 + 1, G.lintelH, GLASSY[0]);
  b.h1(lx0, lx1, top, STEEL[1]);
  for (let i = 1; i < n; i++) {
    const px = pedX(R, i) + (pedW(R, i) >> 1) - 1;
    b.v1(px, top, bot, STEEL[2]);
    b.v1(px + 1, top, bot, STEEL[0]);
  }
  L.lanes.forEach((l, i) => {
    const q = l.plate,
      on = i === selI;
    if (on) b.rect(q.x, q.y + 1, q.w, q.h - 2, GLASSY[1]);
    b.h1(q.x, q.x + q.w - 1, q.y + q.h - 1, on ? LANE[l.mode] : GLASSY[2]);
  });
}

/** şerit zemini: iki kenarda gömme ışık, seçilide yeşil akış ve asansöre giden noktalar */
function lanes(b: Px, K: LobbyCfg, L: LobbyLayout, selI: number, chase: number) {
  const cx = K.door.x + K.door.w / 2,
    vy = K.wallY - VP,
    ex = L.lanes[0].mat,
    y1 = ex.y + ex.h;
  L.lanes.forEach((l, i) => {
    const on = i === selI,
      M = l.mat;
    for (let y = M.y; y < y1; y++) {
      const s = (y - vy) / (M.y - vy),
        a = Math.round(cx + (M.x + 1 - cx) * s),
        e = Math.round(cx + (M.x + M.w - 2 - cx) * s);
      if (on) {
        // kahramanın altında ışık havuzu, kenarda yeşil parıltı
        const f = l.feet[0];
        for (let x = a; x <= e; x++) {
          const q = ((x - f.x) / (M.w * 0.42)) ** 2 + ((y - f.y) / 9) ** 2;
          b.mix(x, y, q < 1 ? 0xffffff : GREEN[2], q < 0.45 ? 0.3 : q < 1 ? 0.16 : 0.12);
        }
        if (y === y1 - 1) for (let x = a; x <= e; x++) b.mix(x, y, GREEN[2], 0.5);
        const hot = (y + chase * 2) % 12 < 4;
        for (const x of [a, e]) {
          b.dot(x, y, hot ? GREEN[3] : GREEN[2]);
          b.mix(x + (x === a ? 1 : -1), y, GREEN[2], 0.42);
          b.mix(x + (x === a ? 2 : -2), y, GREEN[2], 0.18);
          b.mix(x + (x === a ? -1 : 1), y, GREEN[2], 0.3);
        }
      } else {
        for (const x of [a, e]) b.mix(x, y, BRASS[3], 0.6);
      }
    }
  });
  // zemine gömülü yön çizgisi: turnikeden asansöre tek kıvrım, içinden ışık akar
  const l = L.lanes[selI],
    x0 = l.gate.x + L.row.lw / 2,
    y0 = K.gate.yF - K.gate.d - 3,
    ty = K.wallY + 3;
  let px = Math.round(x0);
  for (let y = y0; y >= ty; y--) {
    const t = (y0 - y) / (y0 - ty),
      x = Math.round(x0 + (cx - x0) * (t * t * (3 - 2 * t))),
      hot = (y + chase * 2) % 16 < 4;
    for (let i = Math.min(x, px); i <= Math.max(x, px); i++) {
      b.mix(i, y, hot ? GREEN[3] : GREEN[2], hot ? 0.95 : 0.5);
      b.mix(i, y + 1, GREEN[0], 0.22);
    }
    if (hot) for (const i of [Math.min(x, px) - 1, Math.max(x, px) + 1]) b.mix(i, y, GREEN[2], 0.35);
    px = x;
  }
}

/** metrobüs: körüklü, camları dolu; yalnız dışarının görünen pikseline çizilir */
const BUS_W = 46;
export const BUS_PERIOD = 11;
export const busX = (t: number, w: number) =>
  Math.round(w + 30 - (((t + 3) % BUS_PERIOD) / 5.2) * (w + 2 * BUS_W + 30));
function bus(b: Px, zone: Uint8Array, K: LobbyCfg, x0: number, m: SkyMode) {
  const y0 = viaduct(K) - 8,
    night = m === 'night';
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < BUS_W; x++) {
      const i = b.i(x0 + x, y0 + y);
      if (i < 0 || !zone[i >> 2]) continue;
      const fold = x === 22 || x === 23 || x === 24,
        win = y >= 2 && y <= 4 && x > 0 && x < BUS_W - 1 && !fold;
      let c = y === 0 ? 0xffffff : y < 6 ? (night ? 0x9aa6c8 : 0xe7edf2) : y === 6 ? 0x2c9c8c : 0x20263a;
      if (fold) c = 0x3a4058;
      if (win) c = x % 5 === 0 ? 0x5a6880 : night ? 0xffe6a0 : y === 2 ? 0x6d8fb0 : 0x34486a;
      // içerisi tıka basa: camda kafalar
      if (win && y > 2 && x % 5 !== 0 && h01(x, 77) < 0.62) c = night ? 0x54406a : 0x1d2740;
      if (y === 7 && (x % 11 === 4 || x % 11 === 5)) c = 0x0c0e16;
      if (x === 0 && y === 5) c = 0xfff6c8;
      if ((x === 0 || x === BUS_W - 1) && y === 0) continue;
      b.dot(x0 + x, y0 + y, c);
    }
  for (let k = 1; k < 9; k++) {
    const i = b.i(x0 - k, y0 + 5);
    if (i >= 0 && zone[i >> 2]) b.mix(x0 - k, y0 + 5, 0xfff0b0, 0.7 - k * 0.075);
  }
}

// ---------------------------------------------------------------- kare
export interface LobbyState {
  sel: MenuMode;
  sky: SkyState;
  /** menü açılalı geçen sn (bütün döngüler) */
  t: number;
  /** önceki seçim ve seçimden beri geçen sn: kanatlar döner (yoksa seçili şerit açık durur) */
  prev?: MenuMode;
  since?: number;
  /** BAŞLA'ya basıldı: asansör kapısı da açılır */
  open?: boolean;
}
export interface LobbyFrame {
  w: number;
  h: number;
  layout: LobbyLayout;
  /** arka katman (opak, her şey dahil) */
  back: Uint8ClampedArray<ArrayBuffer>;
  /** ön katman: yalnız turnike bloğu (boş piksel saydam); `frontBox` sanat koordinatında yeri */
  front: Uint8ClampedArray<ArrayBuffer>;
  frontBox: { x: number; y: number; w: number; h: number };
  /** kenar dolgusu: `back` tamponu (w + l + r) × (h + t + b), sanat (0, 0) tamponda (l, t) */
  pad: LobbyPad;
  backW: number;
  backH: number;
}
interface Base {
  b: Px;
  /** 1 = dışarısı (gök, kuleler, viyadük üstü): metrobüs yalnız buraya çizilir */
  zone: Uint8Array;
}
/** kanat dönüşü (sn / adım) */
const WING_STEP = 0.07;
/** karede değişen her şeyin anahtarı: aynıysa sahne yeniden çizmez */
export function lobbyKey(st: LobbyState): string {
  const l = liftAt(st.t),
    lo = menuLoops(st.t, 'phone');
  return [
    st.sel,
    `${st.sky.from}>${st.sky.to}:${st.sky.mix}`,
    Math.min(3, Math.floor((st.since ?? 9) / WING_STEP)),
    +!!st.open,
    l.floor,
    l.dir ? Math.floor(st.t * 4) % 2 : 2,
    l.gap,
    +lo.bang,
    Math.floor(st.t * CLERK_FPS),
    Math.floor(st.t * 8),
  ].join('|');
}

/**
 * Lobi ressamı: tabanları saklar, `paint` yalnız canlı parçaları çizer (telefonda kare başına ~1 ms). Bir sahne için bir
 * örnek; `warm` öteki modun tabanını boşta hazırlar (ilk seçimde takılma olmasın).
 */
export class LobbyPainter {
  readonly layout: LobbyLayout;
  private readonly K: LobbyCfg;
  private readonly pad: LobbyPad;
  private readonly bases = new Map<SkyMode, Base>();
  private readonly out: Px;
  private readonly front: Px;
  private readonly fbox: { x: number; y: number; w: number; h: number };
  private readonly desk: Img;
  constructor(
    readonly kind: LobbyKind,
    h?: number,
    pad?: LobbyPad,
    row?: GateRow,
  ) {
    this.K = LOBBY_CFG[kind];
    this.layout = lobbyLayout(kind, h, row);
    const p = (this.pad = padOf(pad)),
      L = this.layout,
      R = L.row,
      n = L.lanes.length,
      x0 = Math.max(-p.l, pedX(R, 0) - 1),
      x1 = Math.min(L.w + p.r, pedX(R, n) + pedW(R, n) + 1),
      y0 = L.lanes[0].gate.y - 1;
    this.fbox = { x: x0, y: y0, w: x1 - x0, h: L.gateY + 2 - y0 };
    this.out = new Px(L.w + p.l + p.r, L.h + p.t + p.b, p.l, p.t);
    this.front = new Px(this.fbox.w, this.fbox.h, -x0, -y0);
    this.desk = counter(this.K);
  }
  warm(m: SkyMode) {
    this.base(m);
  }
  private base(m: SkyMode): Base {
    const hit = this.bases.get(m);
    if (hit) return hit;
    const { K, pad: p, layout: L } = this,
      b = new Px(this.out.w, this.out.h, p.l, p.t),
      zone = new Uint8Array(b.w * b.h);
    city(b, K, m, p);
    for (let y = -p.t; y < viaduct(K); y++) for (let x = -p.l; x < K.w + p.r; x++) zone[b.i(x, y) >> 2] = 1;
    glazing(b, K, m, p, zone);
    core(b, K, m, p, zone);
    door(b, K, 1, m);
    liftSign(b, K, 24, 0, false);
    sign(b, K, true, true, p, zone);
    tubes(b, K, m, p);
    // pano ve tüpler de metrobüsün önünde
    for (let y = -p.t; y < K.wallY; y++)
      for (let x = K.sign.x; x < K.sign.x + K.sign.w; x++)
        if (y < K.sign.y + K.sign.h) zone[b.i(x, y) >> 2] = 0;
    floor(b, K, L, m, p);
    for (const q of K.plants) {
      b.img(PLANT(), q.x - (PLANT_W >> 1) - 2, q.y - PLANT_H);
      b.mirror(q.x - 6, 13, q.y, 7, 0.3);
      for (let y = q.y - PLANT_H; y < q.y; y++)
        for (let x = q.x - (PLANT_W >> 1); x < q.x + (PLANT_W >> 1); x++) {
          const i = b.i(x, y);
          if (i >= 0) zone[i >> 2] = 0;
        }
    }
    const S = K.sofa;
    b.img(sofa(S.w), S.x - 2, S.yF - SOFA_H);
    b.mirror(S.x, S.w, S.yF, 6, 0.28);
    const D = K.desk;
    b.img(this.desk, D.x - 2, D.yF - this.desk.h + 4);
    b.mirror(D.x, D.w, D.yF, 9, 0.34);
    const made = { b, zone };
    this.bases.set(m, made);
    return made;
  }

  paint(st: LobbyState): LobbyFrame {
    const { K, layout: L, out: b, front: f, pad: p } = this,
      mix = st.sky.mix,
      m = mix >= 0.5 ? st.sky.to : st.sky.from,
      A = this.base(m);
    if (mix >= 1 || mix <= 0 || st.sky.from === st.sky.to) b.d.set(A.b.d);
    else {
      const a = this.base(st.sky.from).b.d,
        c = this.base(st.sky.to).b.d,
        d = b.d;
      for (let i = 0; i < d.length; i++) d[i] = a[i] + (c[i] - a[i]) * mix;
    }
    const lo = menuLoops(st.t, this.kind),
      lift = liftAt(st.t),
      selI = Math.max(
        0,
        L.lanes.findIndex((l) => l.mode === st.sel),
      ),
      prevI = st.prev === undefined ? -1 : L.lanes.findIndex((l) => l.mode === st.prev),
      step = Math.min(3, Math.floor((st.since ?? 9) / WING_STEP)),
      wings = L.lanes.map((_l, i) => (i === selI ? step : i === prevI ? 3 - step : 0)),
      chase = Math.floor(st.t * 8);
    bus(b, A.zone, K, busX(st.t, K.w), m);
    const gap = st.open ? 17 : lift.gap;
    if (gap !== 1) door(b, K, gap, m);
    this.spill(b, gap);
    liftSign(
      b,
      K,
      st.open ? 0 : lift.floor,
      st.open ? 1 : lift.dir,
      !st.open && Math.floor(st.t * 4) % 2 === 1,
    );
    if (!lo.bang) sign(b, K, false, false, p);
    lanes(b, K, L, selI, chase);
    this.clerk(b, st.t);
    f.d.fill(0);
    gates(f, K, L, selI, wings, chase);
    const F = this.fbox;
    // arka katmanda da aynısı (tek katmanlı önizleme bununla yeter) + zemindeki yansıması
    for (let y = 0; y < F.h; y++)
      for (let x = 0; x < F.w; x++) {
        const i = (y * F.w + x) * 4,
          a = f.d[i + 3];
        if (a) b.mix(F.x + x, F.y + y, (f.d[i] << 16) | (f.d[i + 1] << 8) | f.d[i + 2], a / 255);
      }
    for (let i = 0; i <= L.lanes.length; i++) b.mirror(pedX(L.row, i), pedW(L.row, i), L.gateY + 1, 9, 0.34);
    return {
      w: L.w,
      h: L.h,
      layout: L,
      back: b.d,
      front: f.d,
      frontBox: { ...F },
      pad: p,
      backW: b.w,
      backH: b.h,
    };
  }
  /** kapı aralığından mermere dökülen ışık: uzaklaştıkça genişler ve söner */
  private spill(b: Px, gap: number) {
    const K = this.K,
      cx = K.door.x + (K.door.w >> 1);
    for (let y = 0; y < 34; y++) {
      const w = gap / 2 + y * 0.22,
        k = (gap > 1 ? 0.62 : 0.34) * (1 - Math.floor(y / 5) / 7);
      for (let x = Math.round(cx - w); x < cx + w; x++) b.mix(x, K.wallY + y, WARM[2], k);
    }
  }
  /** danışman ve masası: gövde bankonun arkasında, eller ve form tezgâhın üstünde */
  private clerk(b: Px, t: number) {
    const K = this.K,
      D = K.desk,
      L = this.layout,
      n = Math.floor(t * CLERK_FPS),
      x = L.clerk.x - (CLERK_W >> 1),
      y = L.clerk.y - CLERK_WAIST,
      fr = clerkFrame(n),
      form = clerkForm(n),
      can = () => b.img(BIN, D.x - 12, D.yF - 15);
    if (!form?.fall) can();
    b.img({ w: CLERK_W, h: CLERK_H, px: fr.body }, x, y);
    b.img(this.desk, D.x - 2, D.yF - this.desk.h + 4);
    clutter(b, K);
    if (form) {
      // form: tezgâhta damgalanır, sola itilir, kutunun arkasından içine düşer
      const fx = form.fall ? D.x - 9 : L.clerk.x - 5 + form.x,
        fy = form.fall ? D.yF - D.h - D.d + form.fall * 4 - 2 : L.clerk.y + 1,
        [w, h] = form.fall ? [6, 6] : [10, 4];
      b.rect(fx - 1, fy - 1, w + 2, h + 2, OUT);
      b.rect(fx, fy, w, h, 0xffffff);
      b.h1(fx + 1, fx + w - 5, fy + 1, 0xa7abc0);
      b.h1(fx + 1, fx + w - 5, fy + 3, 0xa7abc0);
      if (form.mark) b.rect(fx + w - 4, fy + 1, 3, 2, 0xe0364a);
      if (form.fall) can();
    }
    b.img({ w: CLERK_W, h: CLERK_H, px: fr.hands }, x, y);
    bubble(b, L.bubble);
  }
}

/** Tek kare (saf; önizleme ve testler). Sahne `LobbyPainter` örneğini saklar. */
export function lobbyArt(
  kind: LobbyKind,
  st: LobbyState,
  h?: number,
  pad?: LobbyPad,
  row?: GateRow,
): LobbyFrame {
  return new LobbyPainter(kind, h, pad, row).paint(st);
}
