/**
 * Prolog sahnelerinin tuvali (Cenk 2026-12-22, "boss girişlerindeki gibi"): 288×162 düz renk tamponu, sahne ışığı ve
 * figür yerleştirme. Figürler `heroFigure`'den iki kat ayrıntıyla gelir (`art/cel-fine.ts`), sahnenin tek ışığı `relight`
 * ile üstlerine düşer: ortam rengi çarpan, ışık kaynağı kademeli (3 basamak), silüetin ışığa bakan kenarı çizgi alır.
 * Saf (DOM yok); tuvale `ui`/`scenes` tarafı koyar.
 */
import { Cel, record, type Pt, type Tones } from './cel';
import { fine, repaint, tapeOf, type Bitmap, type Ink } from './cel-fine';
import { DRAWN_LOOKS } from './hero-looks';
import { INK_PAL } from './pinar-ink';
import type { PersonaId } from '../data';
import type { SceneOpts } from './cutscenes';

export type { Bitmap } from './cel-fine';
/**
 * Güvenli kadraj: PC'de ve yatay ekranda görünen kutu; sahne koordinatı (0, 0) sol üst köşesi. Dikey telefonda sahne
 * dört yana uzar (`SIDE`, `TOP`, `BOT`): gerçek mekân sürer ama önemli hiçbir şey güvenli kadrajın dışında kalmaz.
 */
export const PW = 288,
  PH = 162,
  SIDE = 18,
  TOP = 70,
  BOT = 80,
  SW = PW + SIDE * 2,
  SH = TOP + PH + BOT;
export type RGB = readonly [number, number, number];
export const INK = 0x15171c;
export const hx = (c: string) => parseInt(c.slice(1), 16);
const ch = (c: number, s: number) => (c >> s) & 255;
/** a → b karışım (k 0..1) */
export function mix(a: number, b: number, k: number) {
  const r = (a >> 16) & 255,
    g = (a >> 8) & 255,
    l = a & 255;
  return (
    (((r + (((b >> 16) & 255) - r) * k + 0.5) | 0) << 16) |
    (((g + (((b >> 8) & 255) - g) * k + 0.5) | 0) << 8) |
    ((l + ((b & 255) - l) * k + 0.5) | 0)
  );
}
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** yumuşak geçiş (0..1) */
export const ease = (t: number) => {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
};
/** `t` anında [a, b] aralığının ilerlemesi */
export const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));

/** Bir kez hesapla (`warm` listesindeki işler de bunu çağırır). */
export function lazy<T>(f: () => T): () => T {
  let v: { x: T } | undefined;
  return () => (v ??= { x: f() }).x;
}

/** Sahnenin kare deposu: anahtarla bir kez üretilir. */
export function store() {
  const m = new Map<string, Bitmap>();
  return (k: string, f: () => Bitmap): Bitmap => {
    let b = m.get(k);
    if (!b) m.set(k, (b = f()));
    return b;
  };
}

/** Sahne: `draw` her karede; `warm` ağır karelerin üretimi, sahne sürerken birer birer çağrılır. */
export interface PrologScene {
  draw(s: Stage, t: number, o: SceneOpts): void;
  /** `true` dönen iş yarımdır: aynı iş yeniden çağrılır (parça parça üretilen portre) */
  warm: readonly ((o: SceneOpts) => unknown)[];
  /** ilk kare için hazır olması gereken iş sayısı (`warm`ın başından); oynatıcı o ana dek kapağı kapalı tutar */
  first?: (o: SceneOpts) => number;
}

// ---------------------------------------------------------------- bit eşlem işleri
export function bitmap(w: number, h: number, f?: (x: number, y: number) => number): Bitmap {
  const px = new Int32Array(w * h).fill(-1);
  if (f) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = f(x, y);
  return { w, h, px };
}
/** Hacimli çizim, tuval çözünürlüğünde (1:1), mürekkep dilinde (`Ink`: 1 arka plan, 2 ön plan). */
export function cel(w: number, h: number, draw: (c: Cel) => void, ink: Ink = 1): Bitmap {
  let c!: Cel;
  const tape = record(() => {
    c = new Cel(w, h);
    draw(c);
  });
  return repaint(tape.get(c)!, w, h, 1, ink);
}
/** Sahne boyu katman: uzun kadrajın tamamı, koordinatlar güvenli kadrajdan. */
export function full(draw: (c: Cel) => void, ink: Ink = 1): Bitmap {
  let c!: Cel;
  const tape = record(() => {
    c = new Cel(4, 4);
    draw(c);
  });
  return { ...repaint(tape.get(c)!, SW, SH, 1, ink, SIDE, TOP), x0: -SIDE, y0: -TOP };
}
export const fullInk = (draw: (c: Cel) => void) => full(draw, 2);
/** Ön plan parçası: iç çizgiler de mürekkep. */
export const celInk = (w: number, h: number, draw: (c: Cel) => void) => cel(w, h, draw, 2);
/** Dış kontur `out` px kalınlaşır, mürekkep gölge `[sx, sy]` px sağ alta kayar (ön plan; ışıktan SONRA). */
export function inked(b: Bitmap, out = 1, sx = 2, sy = 2): Bitmap {
  const { w, h, px } = b,
    r = Object.assign(bitmap(w, h), { x0: b.x0, y0: b.y0 }),
    disc: Pt[] = [];
  r.px.set(px);
  for (let v = -out; v <= out; v++)
    for (let u = -out; u <= out; u++) if (u * u + v * v <= out * out + 0.3) disc.push([u, v]);
  const put = (x: number, y: number) => {
    if (x >= 0 && y >= 0 && x < w && y < h && px[y * w + x] < 0) r.px[y * w + x] = INK;
  };
  // dolu pikselden dışa: iç pikseller yalnız kaymış gölgesini, kenar pikselleri fırçanın tamamını basar
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (px[i] < 0) continue;
      put(x + sx, y + sy);
      if (
        x &&
        y &&
        x < w - 1 &&
        y < h - 1 &&
        px[i - 1] >= 0 &&
        px[i + 1] >= 0 &&
        px[i - w] >= 0 &&
        px[i + w] >= 0
      )
        continue;
      for (const [u, v] of disc) {
        put(x + u, y + v);
        put(x + u + sx, y + v + sy);
      }
    }
  return r;
}
/** Figürün gövdesini `n` satır aşağı uzat: mürekkebi en az satırın kumaşı sürer (uzun kadrajda kesik görünmez). */
export function taller(b: Bitmap, n: number): Bitmap {
  const { w, h, px } = b;
  let row = h - 1,
    best = 1e9;
  for (let y = h - 1; y > h - 9; y--) {
    let k = 0;
    for (let x = 0; x < w; x++) if (px[y * w + x] === INK) k++;
    if (k < best) [row, best] = [y, k];
  }
  return bitmap(w, h + n, (x, y) => px[Math.min(y, row) * w + x]);
}
/** Kutuyu kes; `keep` (x, y kaynak pikseli) false dönerse piksel boşalır. */
export function crop(
  b: Bitmap,
  x0: number,
  y0: number,
  w: number,
  h: number,
  keep?: (x: number, y: number) => boolean,
) {
  return bitmap(w, h, (x, y) => {
    const X = x + x0,
      Y = y + y0;
    return X < 0 || Y < 0 || X >= b.w || Y >= b.h || (keep && !keep(X, Y)) ? -1 : b.px[Y * b.w + X];
  });
}
/** 90° saat yönünde çevir (kayıpsız): baş tepesi sağa bakar, yüz yan yatar. */
export const turnCW = (b: Bitmap) => bitmap(b.h, b.w, (x, y) => b.px[(b.h - 1 - x) * b.w + y]);
export const mirror = (b: Bitmap) => bitmap(b.w, b.h, (x, y) => b.px[y * b.w + b.w - 1 - x]);

export interface Light {
  /** ortam: renk çarpanı */
  amb: RGB;
  /** ışık kaynağı (bit eşlem pikseli): yarıçap içinde 3 basamak; `col` çarpan, `k` en yakın basamağın gücü */
  key?: { x: number; y: number; r: number; col: RGB; k: number };
  /** silüetin ışığa bakan kenarı: yön (piksel), renk, güç */
  rim?: { dx: number; dy: number; col: string; k: number; n?: number };
  /** çizimde hazır duran arka ışığın (`INK_PAL.rim`) bu sahnedeki rengi; verilmezse `rim.col` */
  back?: string;
}
/** Figürü sahnenin ışığına al. Dış çizgi mürekkep kalır. */
export function relight(b: Bitmap, l: Light): Bitmap {
  const { w, h, px } = b,
    out = Object.assign(bitmap(w, h), { x0: b.x0, y0: b.y0 }),
    [X0, Y0] = [b.x0 ?? 0, b.y0 ?? 0],
    rim = l.rim && { ...l.rim, c: hx(l.rim.col) },
    back = l.back ?? l.rim?.col,
    BACK = hx(INK_PAL.rim),
    solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[y * w + x] >= 0;
  const memo = new Map<number, number>(),
    R = l.key ? [0.45, 0.72, 1].map((q) => (q * l.key!.r) ** 2) : [],
    rims = rim
      ? Array.from({ length: rim.n ?? 2 }, (_, j) => [
          Math.round(rim.dx * (j + 1)) + Math.sign(rim.dx),
          Math.round(rim.dy * (j + 1)) + Math.sign(rim.dy),
        ])
      : [];
  let lastId = -1,
    lastV = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = px[y * w + x];
      if (c < 0) continue;
      let step = 0;
      if (l.key) {
        const d = (x + X0 - l.key.x) ** 2 + (y + Y0 - l.key.y) ** 2;
        step = d < R[0] ? 3 : d < R[1] ? 2 : d < R[2] ? 1 : 0;
      }
      const id = c * 4 + step;
      let v = id === lastId ? lastV : memo.get(id);
      if (v === undefined) {
        const a = l.amb,
          k = step && l.key ? (l.key.k * step) / 3 : 0,
          q = (s: number, i: number) => {
            const e = ch(c, s),
              m = a[i] * (1 - k) + (l.key ? l.key.col[i] * k : 0);
            return Math.round(clamp(e * m, 0, 255));
          };
        // mürekkep çizgi ortamla kaybolmaz
        v = c === INK ? INK : c === BACK && back ? hx(back) : (q(16, 0) << 16) | (q(8, 1) << 8) | q(0, 2);
        memo.set(id, v);
      }
      lastId = id;
      lastV = v;
      if (rim && c !== INK)
        for (let j = 0; j < rims.length; j++)
          if (!solid(x + rims[j][0], y + rims[j][1])) {
            v = mix(v, rim.c, rim.k * (j ? 0.55 : 1));
            break;
          }
      out.px[y * w + x] = v;
    }
  return out;
}

// ---------------------------------------------------------------- tuval
export class Stage {
  readonly px = new Int32Array(SW * SH);
  /** çizilen pencere (sahne koordinatı): uzun kadraj ya da yalnız güvenli kadraj */
  private x0 = -SIDE;
  private x1 = PW + SIDE;
  private y0 = -TOP;
  private y1 = PH + BOT;
  private vig?: { key: string; m: Uint8Array };
  /** Çizilecek pencere: güvenli kadrajın çevresindeki paylar (yatay ekranda 0, dikeyde `TOP`/`BOT`/`SIDE`e kadar). */
  frame(top = TOP, bot = BOT, side = SIDE) {
    this.x0 = -side;
    this.x1 = PW + side;
    this.y0 = -top;
    this.y1 = PH + bot;
    return this;
  }
  get w() {
    return this.x1 - this.x0;
  }
  get h() {
    return this.y1 - this.y0;
  }
  /** Pencereyi RGBA (küçük uçlu 32 bit) tampona aktar; `fade` > 0: son satırlar basamaklarla `to` rengine erir. */
  out(to32: Uint32Array, fade = 0, to = 0x0e0c16) {
    let n = 0;
    for (let y = this.y0; y < this.y1; y++) {
      const left = this.y1 - 1 - y,
        k = left < fade ? Math.ceil(((fade - left) / fade) * 4) / 4.4 : 0;
      for (let x = this.x0, i = Stage.at(x, y); x < this.x1; x++, i++) {
        const c = k ? mix(this.px[i], to, k) : this.px[i];
        to32[n++] = 0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16);
      }
    }
  }
  /** Göz kapağı: üstten ve alttan iner; `k` 1 = ince aralık kalana dek kapalı */
  lids(k: number, c = 0x07060c) {
    const { x0, x1, y0, y1 } = this,
      h = Math.round(k * ((y1 - y0) / 2 - 4));
    return this.rect(c, x0, y0, x1 - x0, h).rect(c, x0, y1 - h, x1 - x0, h);
  }
  /** (x, y) sahne pikselinin tampondaki yeri */
  static at(x: number, y: number) {
    return (y + TOP) * SW + x + SIDE;
  }
  /** tamponun kendisi, katman olarak */
  bmp(): Bitmap {
    return { w: SW, h: SH, px: this.px, x0: -SIDE, y0: -TOP };
  }
  /** penceredeki her piksel (boş ve mürekkep dahil); istenirse yalnız bir kutu [x0, y0, x1, y1] */
  each(f: (c: number, x: number, y: number) => number, box?: readonly [number, number, number, number]) {
    const x0 = Math.max(this.x0, box?.[0] ?? -1e9),
      x1 = Math.min(this.x1, box?.[2] ?? 1e9),
      y1 = Math.min(this.y1, box?.[3] ?? 1e9);
    for (let y = Math.max(this.y0, box?.[1] ?? -1e9); y < y1; y++)
      for (let x = x0, i = Stage.at(x, y); x < x1; x++, i++) this.px[i] = f(this.px[i], x, y);
    return this;
  }
  copy(from: Int32Array) {
    this.px.set(from);
    return this;
  }
  rect(c: number, x: number, y: number, w: number, h: number, k = 1) {
    const x0 = Math.max(this.x0, Math.round(x)),
      y0 = Math.max(this.y0, Math.round(y)),
      x1 = Math.min(this.x1, Math.round(x) + Math.round(w)),
      y1 = Math.min(this.y1, Math.round(y) + Math.round(h));
    for (let Y = y0; Y < y1; Y++)
      for (let X = x0; X < x1; X++) {
        const i = Stage.at(X, Y);
        this.px[i] = k < 1 ? mix(this.px[i], c, k) : c;
      }
    return this;
  }
  /** Düşey geçiş, sert basamaklarla: [y, renk] durakları */
  bands(stops: readonly (readonly [number, string])[], step = 5, x = -SIDE, w = SW) {
    for (let y = stops[0][0]; y < stops[stops.length - 1][0]; y++) {
      const q = Math.floor(y / step) * step;
      let i = 0;
      while (i < stops.length - 2 && q >= stops[i + 1][0]) i++;
      const [a, ca] = stops[i],
        [b, cb] = stops[i + 1];
      this.rect(mix(hx(ca), hx(cb), clamp((q - a) / (b - a))), x, y, w, 1);
    }
    return this;
  }
  poly(c: number, p: readonly Pt[], k = 1) {
    const ys = p.map((q) => q[1]),
      y0 = Math.max(this.y0, Math.floor(Math.min(...ys))),
      y1 = Math.min(this.y1 - 1, Math.ceil(Math.max(...ys)));
    for (let y = y0; y <= y1; y++) {
      const cut: number[] = [],
        Y = y + 0.5;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++)
        if (p[i][1] > Y !== p[j][1] > Y)
          cut.push(((p[j][0] - p[i][0]) * (Y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]);
      cut.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cut.length; i += 2) {
        const a = Math.round(cut[i]);
        this.rect(c, a, y, Math.round(cut[i + 1]) - a, 1, k);
      }
    }
    return this;
  }
  line(c: number, a: Pt, b: Pt, k = 1) {
    const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let i = 0; i <= n; i++)
      this.rect(c, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, 1, 1, k);
    return this;
  }
  blit(b: Bitmap, x: number, y: number, k = 1) {
    const X0 = Math.round(x) + (b.x0 ?? 0),
      Y0 = Math.round(y) + (b.y0 ?? 0),
      x0 = Math.max(0, this.x0 - X0),
      x1 = Math.min(b.w, this.x1 - X0),
      y1 = Math.min(b.h, this.y1 - Y0);
    for (let v = Math.max(0, this.y0 - Y0); v < y1; v++)
      for (let u = x0; u < x1; u++) {
        const c = b.px[v * b.w + u];
        if (c < 0) continue;
        const i = Stage.at(u + X0, v + Y0);
        this.px[i] = k < 1 ? mix(this.px[i], c, k) : c;
      }
    return this;
  }
  /** Işık havuzu: elips içinde sert basamaklarla renge doğru karışım (0 = kaynak, 1 = kenar) */
  glow(c: number, cx: number, cy: number, rx: number, ry: number, k: number, steps = 4) {
    for (let y = Math.max(this.y0, Math.floor(cy - ry)); y < Math.min(this.y1, cy + ry); y++)
      for (let x = Math.max(this.x0, Math.floor(cx - rx)); x < Math.min(this.x1, cx + rx); x++) {
        const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
        if (d >= 1) continue;
        const i = Stage.at(x, y);
        this.px[i] = mix(this.px[i], c, (k * Math.ceil((1 - d) * steps)) / steps);
      }
    return this;
  }
  /** Kenar karartması: köşelerde birikir (süper elips), üç yumuşak basamak; görünen pencereye göre */
  vignette(c: number, k = 0.35) {
    const { x0, x1, y0, y1 } = this,
      W = x1 - x0,
      key = `${x0},${y0},${y1}`;
    if (this.vig?.key !== key) {
      // basamak haritası pencere başına bir kez
      const m = new Uint8Array(W * (y1 - y0));
      for (let y = y0, n = 0; y < y1; y++) {
        const v = Math.abs((y + 0.5 - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** 3;
        for (let x = x0; x < x1; x++, n++) {
          const d = v + Math.abs((x + 0.5 - (x0 + x1) / 2) / (W / 2)) ** 3;
          m[n] = d < 0.9 ? 0 : d < 1.15 ? 1 : d < 1.45 ? 2 : 3;
        }
      }
      this.vig = { key, m };
    }
    const { m } = this.vig,
      q = [0, k * 0.3, k * 0.62, k];
    for (let y = y0, n = 0; y < y1; y++)
      for (let x = x0, i = Stage.at(x0, y); x < x1; x++, i++, n++)
        if (m[n]) this.px[i] = mix(this.px[i], c, q[m[n]]);
    return this;
  }
}

// ---------------------------------------------------------------- kahraman
/** `<ad>-art.ts` figürü 164×116 tuvale çizip [13, 6]'dan keser; iki kat ayrıntıda bu pay iki katıdır. */
export const FIG_CROP: Pt = [13, 6];
const FINE = new Map<string, Bitmap>();
/**
 * Figürün karesi, giriş figürüyle aynı köşeden: `k` 2 (yakın plan, iki kat ayrıntı) ya da 1; (x, y) → (kx, ky).
 * `shut`: gözler kapalı.
 */
export function heroFine(id: PersonaId, frame: number, k: 1 | 2 = 2, shut = false): Bitmap {
  const key = `${id}:${frame}:${k}:${shut}`,
    hit = FINE.get(key);
  if (hit) return hit;
  const f = DRAWN_LOOKS[id]!.figure,
    b = crop(
      fine(f.frames[frame], { k, ink: 2, shut: shut ? '#d9a27c' : undefined }),
      FIG_CROP[0] * k,
      FIG_CROP[1] * k,
      f.w * k,
      f.h * k,
    );
  // yalnız oynanan personanın kareleri tutulur (kare başına ~0,17 MB)
  for (const q of FINE.keys()) if (!q.startsWith(`${id}:`)) FINE.delete(q);
  FINE.set(key, b);
  return b;
}

/** Yüzün ortası, iki kat karede. */
export const faceAt = (id: PersonaId): Pt => {
  const [x, y] = DRAWN_LOOKS[id]!.figure.face;
  return [x * 2, y * 2];
};

/** Figürün ten rampası: yanaktaki en üst parçanın tonları (çizim değişirse kendiliğinden izler). */
export function skinOf(id: PersonaId): Tones {
  const f = DRAWN_LOOKS[id]!.figure,
    x = f.face[0] + FIG_CROP[0] - 5.5,
    y = f.face[1] + FIG_CROP[1] + 5.5;
  let out: Tones | undefined;
  for (const s of tapeOf(f.frames[f.idle])[1]) if (s[0] === 'fill' && s[3](x, y) > 0) out = s[1];
  return out!;
}

/** Omuzdaki en üst kumaş rampası: kol kendi giysisinden. */
export function sleeveOf(id: PersonaId): Tones {
  const f = DRAWN_LOOKS[id]!.figure,
    x = f.face[0] + FIG_CROP[0] - 27.5,
    y = 100.5;
  let out: Tones | undefined;
  for (const s of tapeOf(f.frames[f.idle])[1]) if (s[0] === 'fill' && s[3](x, y) > 0) out = s[1];
  return out ?? skinOf(id);
}

/** 7 parçalı saat rakamı: uçları pahlı, `w`×`h`, kalınlık `th`; `off` verilirse sönük parçalar da görünür. */
const SEG: Record<string, string> = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgedc',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
};
export function clockText(
  s: Stage,
  str: string,
  x: number,
  y: number,
  w: number,
  h: number,
  th: number,
  c: number,
) {
  const mid = Math.round((h - th) / 2),
    H = (X: number, Y: number) => {
      for (let j = 0; j < th; j++) {
        const q = Math.abs(j - (th - 1) / 2);
        s.rect(c, X + 1 + q, Y + j, w - 2 - 2 * q, 1);
      }
    },
    V = (X: number, Y: number, l: number) => {
      for (let j = 0; j < th; j++) {
        const q = Math.abs(j - (th - 1) / 2);
        s.rect(c, X + j, Y + 1 + q, 1, l - 2 - 2 * q);
      }
    };
  for (const g of str) {
    if (g === ':') {
      s.rect(c, x, y + Math.round(h * 0.28), th, th).rect(c, x, y + Math.round(h * 0.62), th, th);
      x += th + 4;
      continue;
    }
    for (const k of SEG[g] ?? '') {
      if (k === 'a') H(x, y);
      if (k === 'g') H(x, y + mid);
      if (k === 'd') H(x, y + h - th);
      if (k === 'f') V(x, y, mid + th);
      if (k === 'b') V(x + w - th, y, mid + th);
      if (k === 'e') V(x, y + mid, h - mid);
      if (k === 'c') V(x + w - th, y + mid, h - mid);
    }
    x += w + 4;
  }
}

/** Yağmur: pencere boyunca iki hızda eğik çizgi (`k` yoğunluk). */
export function rainOn(s: Stage, t: number, c = 0xb4c6f0, k = 1) {
  for (let i = 0; i < 84 * k; i++) {
    const v = i % 3 ? 1 : 1.5,
      y = ((i * 47 + t * 190 * v) % (SH + 12)) - TOP - 6,
      x = ((((i * 71 - t * 52 * v) % (SW + 8)) + SW + 8) % (SW + 8)) - SIDE;
    s.line(c, [x, y], [x - 2 * v, y + 6 * v], i % 3 ? 0.35 : 0.6);
  }
}
/** Işıklı pencereli blok dizisi: [x, en, tepe y]; `base` taban. */
export function blocks(
  s: Stage,
  list: readonly (readonly [number, number, number])[],
  base: number,
  o: { body: string; side: string; lit: readonly string[]; dark: string; k: number; r: () => number },
) {
  for (const [x, w, y] of list) {
    s.rect(hx(o.body), x, y, w, base - y)
      .rect(hx(o.side), x, y, 3, base - y)
      .rect(hx(o.side), x, y, w, 2);
    for (let v = y + 7; v < base - 6; v += 10)
      for (let u = x + 7; u < x + w - 7; u += 9) {
        const on = o.r() < o.k;
        s.rect(hx(on ? o.lit[Math.floor(o.r() * o.lit.length)] : o.dark), u, v, 5, 6);
        if (on) s.rect(0xffffff, u, v, 5, 1, 0.25);
      }
  }
}
