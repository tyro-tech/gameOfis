import type { HeroFigure } from '../art/hero-look';

/**
 * Boss VS girişi yerleşimi (vizyon §7 [ONAYLI], ADR 0018 §6; kart F2A, dövüş oyunu sahnesi F5M). Saf: Phaser yok
 * (Vitest `vs-layout.test.ts`). Tüm konumlar arayüz (mantıksal) pikseli; büst ölçeği cihaz pikselinde TAM SAYI.
 *
 * Telefonda da PC'de de aynı çapraz düzen (Cenk 2026-12-09: "sağ üstten boss, sol alttan bizim karakter, ikisi arasında
 * çapraz yıldırım"): ekranı soldan sağa geçen zigzag ŞİMŞEK kesiti (`bolt`, sağa doğru iner) ikiye böler; BOSS üst
 * yarıda SAĞ ÜSTTE, KAHRAMAN alt yarıda SOL ALTTA. Kesitten 3 ince dal çatallanır (`branches`).
 *
 * - **Telefon (dikey):** boss lafı balonu üst kenarda (kuyruk boss'un ağzına), altında boss büstü; boss ad plakası +
 *   alt yazı + ipucu büstün solundaki sütunda. Kahraman büstü kesitin hemen altında (yüzü kesite değmez), ad plakası
 *   sağ sütunda, karşı laf balonu büstün altında (taşarsa çeneye kadar çıkar; yine taşarsa büst ölçeği küçülür).
 * - **PC (yatay):** boss büstü sağ üst köşede, solunda plaka + alt yazı + balon (kuyruk sağa, ağza); kahraman büstü
 *   sol alt köşede (alt kenara oturur), sağında plaka + alt yazı + balon (kuyruk sola). Kesit iki yüzün arasından geçer.
 *
 * Büst ölçeği (CSS px): telefon `floor(min(W·0,66/64, H·0,36/72))`, PC `floor(min(W·0,36/64, H·0,62/72))`, en az ×3;
 * sığmazsa bir basamak küçülür. Cihaz ölçeği = CSS ölçeği × DPR (DPR tam sayı değilse cihaz pikselinde taban).
 *
 * Kahraman figürü 120 birimlik ölçüyle yerleşir; iki kat ayrıntılı figür (240×184, mürekkep seti) aynı ölçüye bölünür,
 * figür pikseli yine tam sayı cihaz pikselidir (`figUnits`, `figScale`).
 *
 * PC'de figürlü kahraman (2026-12-23): önce figürler ölçeklenir, balon artan yere oturur (`placePc`): kahraman ekranın
 * ~%50–60'ı, sol alta basar; boss giriş sahnesindeki ölçeğiyle sağ üstte, görünen boyu ~%60 (altı kesitin arkasında).
 */
export const VS_BW = 64,
  VS_BH = 72;
/** büstte yüz kutusu (büst pikseli; tüm büstler için tutucu: kaşlar–ağız). Balon, plaka, VS damgası buraya girmez. */
export const VS_FACE = { x: 14, y: 12, w: 36, h: 36 } as const;
/** ağız yüksekliği (büst pikseli; balon kuyruğu buraya bakar) */
export const VS_MOUTH = 40;
/** telefonda kesitin eğimi (sağa doğru px/px iniş) */
export const VS_TILT = 0.22;
/** şimşek: zigzag genliği, beyaz çekirdeğin yarı kalınlığı, renkli parıltının kalınlığı (her yanda) */
export const VS_AMP = 18,
  VS_CORE = 4,
  VS_GLOW = 9;
/** şimşeğin dış soluk parıltısı (renkli parıltının ötesi, her yanda), yeniden çakmada titreşim (± px), dal kalınlığı
 * (ui/vs-fx.ts `drawBolt`/`drawBranch` ve ui/vs-intro.ts bunlarla çizer; `vsBand` aynı ölçülerle ölçer) */
export const VS_GLOW_OUT = 7,
  VS_JITTER = 4,
  VS_BRANCH_W = 10;
/** büst ölçeğinin kural tabanı (CSS px) ve sığmayınca inilebilecek en küçük basamak (`vsLayout` `minK`) */
export const VS_K_RULE = 3,
  VS_K_MIN = 2;
/** telefonda kahraman balonunun altında gündem plakasına bırakılan pay */
export const VS_PLATE_RESERVE = 56;
/** balonun sivri kenar payı (dikdörtgenin dışına taşan diken boyu) */
export const VS_SPIKE = 7;
/** PC'de ad plakası bloğu (plaka 58 + alt yazı 22); alçak pencerede (< 640 mantıksal px) plaka 46 */
export const VS_PLATE_PC = 58,
  VS_PLATE_PC_LOW = 46,
  VS_SUB = 22;

export interface VsIn {
  /** mantıksal ekran */
  W: number;
  H: number;
  /** arayüz ölçeği (CSS px / mantıksal px; telefonda 1) */
  s: number;
  /** cihaz piksel oranı */
  dpr: number;
  safe: { top: number; bottom: number; left: number; right: number };
  /** kahramanın büyük figürü (art/hero-look.ts); yoksa 64×72 büst ve bugünkü yerleşim */
  fig?: Pick<HeroFigure, 'w' | 'h' | 'face' | 'body' | 'wide' | 'top'> | null;
  /**
   * PC: boss figürünün büst kutusuna göre sınırları (kare pikseli) ve CSS ölçeği (giriş sahnesindeki ölçek: kesitte boy
   * sıçramaz; ui/entrance-layout.ts `stageFit`). Yoksa 64×72 büst.
   */
  boss?: { x0: number; x1: number; y0: number; k: number } | null;
  /** PC: ölçülen balon kartlarının eni (yoksa en geniş hal) */
  card?: { boss: number; hero: number };
  /** PC: gündem plakası var, kahraman balonunun sağında ona yer ayrılır */
  mod?: boolean;
  /** PC: boss ad plakası balonun solunda (üstünde değil): balonun altında ipuçlarına yer açar */
  side?: boolean;
}
export interface VsFrame {
  mode: 'phone' | 'pc';
  /** büst pikseli başına CSS px (tam sayı, ≥ 3) ve cihaz px (tam sayı) */
  kCss: number;
  kDev: number;
  /** görüntünün mantıksal ölçeği (`kDev / (dpr · s)`) */
  sc: number;
  /** büst boyu (mantıksal) */
  bw: number;
  bh: number;
  /** balon genişlikleri (metin ölçümü için; büst ölçeğinden bağımsız) */
  bossBubW: number;
  heroBubW: number;
  /** PC ad plakası yüksekliği (yazı boyu buna göre seçilir; telefonda sütuna göre) */
  plateH: number;
  /** PC'de alçak mantıksal ekran (1440×900'de 450): balon ve plaka yazısı telefon boyunda */
  small: boolean;
}
export interface Pt {
  x: number;
  y: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Bub extends Rect {
  /** kuyruk hangi kenardan çıkar ve ucu (ağza doğru) */
  tail: 'up' | 'down' | 'left' | 'right';
  tip: Pt;
  /** eğik duruş (radyan; okunurluk için küçük) */
  rot: number;
}
export interface Col {
  x: number;
  y: number;
  w: number;
  /** sütunun alt sınırı (plaka + alt yazı + ipucu buraya kadar) */
  bottom: number;
  align: 'left' | 'right';
}
export interface Line {
  c: Pt;
  m: number;
}
export interface VsLayout extends VsFrame {
  /** büstlerin sol üst köşesi (64×72 büst; rim konturu 1 büst pikseli dışarı taşar) */
  hero: Pt;
  boss: Pt;
  /** büyük figür: karenin sol üst köşesi, ölçeği (mantıksal px / figür pikseli) ve gövde kutusu */
  heroFig?: Pt & { sc: number; box: Rect };
  /** yüz kutuları (ekran) */
  heroFace: Rect;
  bossFace: Rect;
  /** şimşek kesiti: soldan sağa x'te artan zigzag (ekranın iki yanından taşar); düz taban çizgisi `base` */
  bolt: Pt[];
  branches: Pt[][];
  base: Line;
  /** yarıların çokgenleri (kesitle sınırlı; içbükey olabilir) */
  heroPoly: Pt[];
  bossPoly: Pt[];
  /** radyal hız çizgilerinin kaynağı (boss: sağ üst köşe, kahraman: sol alt köşe) */
  bossRay: Pt;
  heroRay: Pt;
  /** girişin geldiği yön (birim vektöre yakın; boss sağ üstten, kahraman sol alttan) */
  bossFrom: Pt;
  heroFrom: Pt;
  bossBub: Bub;
  heroBub: Bub;
  /** ad plakası + alt yazı (+ boss'ta ipucu) sütunları */
  bossCol: Col;
  heroCol: Col;
  vs: Pt & { rot: number; size: number };
  /** geçme etiketi satırının yüksekliği (T30 "Geç ▸ …", sağ köşede: `intro-tips.ts skipHintBox`); `hintTop` ayrılır */
  hint: Pt;
  hintTop: number;
  /** gündem maddesi plakası sol üst köşesi ve genişliği (yüksekliği çağıran bilir) */
  plate: { x: number; y: number; w: number };
  /** PC figürlü yerleşim: ipucu sütunu (boss balonunun altında, sağa yaslı) */
  tipCol?: { x: number; w: number };
}

const fin = (v: number, d: number) => (Number.isFinite(v) ? v : d);
const r = (v: number) => Math.round(v);
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Ekran yönü, kural ölçeği ve balon genişlikleri. `k` verilirse o CSS ölçeği (küçültme denemesi). */
export function vsFrame(inp: VsIn, k?: number): VsFrame {
  const W = Math.max(1, fin(inp.W, 1)),
    H = Math.max(1, fin(inp.H, 1)),
    s = fin(inp.s, 0) > 0 ? inp.s : 1,
    dpr = fin(inp.dpr, 0) > 0 ? inp.dpr : 1,
    mode = W > H ? 'pc' : 'phone',
    Wc = W * s,
    Hc = H * s,
    rule =
      mode === 'phone'
        ? Math.min((Wc * 0.66) / VS_BW, (Hc * 0.36) / VS_BH)
        : Math.min((Wc * 0.36) / VS_BW, (Hc * 0.62) / VS_BH),
    // kural ölçeği en az ×3; açık basamak (küçültme denemesi) en az ×2
    kCss =
      k == null ? Math.max(VS_K_RULE, Math.floor(rule)) : Math.max(VS_K_MIN, Math.floor(fin(k, VS_K_RULE))),
    kDev = Number.isInteger(dpr) ? kCss * dpr : Math.max(3, Math.floor(kCss * dpr)),
    sc = kDev / (dpr * s),
    L = fin(inp.safe.left, 0),
    R = W - fin(inp.safe.right, 0);
  const bub = mode === 'phone' ? R - L - 28 : Math.max(220, Math.min(400, (R - L) * 0.42)),
    small = mode === 'pc' && !!inp.fig && H < 480;
  let heroBub = bub;
  if (mode === 'pc' && inp.fig) {
    const room = R - 16 - pcHero(inp).right,
      side = room - PC_MOD_W - 12;
    // gündem plakası sığmayacak kadar darsa balon bütün sütunu alır (plaka balonun üstüne çıkar: `introFit`)
    heroBub = Math.max(200, Math.min(400, inp.mod && side >= 280 ? side : room));
  }
  const plateH = mode === 'pc' && H < 640 ? VS_PLATE_PC_LOW : VS_PLATE_PC;
  return {
    mode,
    kCss,
    kDev,
    sc,
    bw: VS_BW * sc,
    bh: VS_BH * sc,
    bossBubW: r(bub),
    heroBubW: r(heroBub),
    plateH,
    small,
  };
}

/** Kozmetik sabit tohumlu sayı üreteci (yerleşim her açılışta aynı) */
export function lcg(seed: number) {
  let v = Math.max(1, Math.floor(seed) % 2147483647);
  return () => ((v = (v * 16807) % 2147483647) - 1) / 2147483646;
}

/**
 * Zigzag şimşek: `base` doğrusu boyunca x0 → x1, düzensiz adımlarla ± `amp` sapan kırık çizgi + 3 ince dal (çeyrek,
 * orta, üç çeyrek noktalarından; sırayla yukarı/aşağı). x'te kesin artan (yarılar `boltY` ile ayrılır).
 */
export function vsBolt(base: Line, x0: number, x1: number, amp = VS_AMP, seed = 7) {
  const rnd = lcg(seed),
    y = (x: number) => base.c.y + base.m * (x - base.c.x),
    span = Math.max(1, x1 - x0),
    n = Math.max(8, Math.round(span / 38)),
    step = span / n,
    pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const edge = i === 0 || i === n,
      x = edge ? x0 + step * i : x0 + step * (i + (rnd() - 0.5) * 0.5),
      sg = i % 2 ? 1 : -1,
      // ara sıra büyük kırılma (şimşek düzenli testere dişi değil)
      k = edge ? 0.3 : rnd() < 0.25 ? 1 : 0.35 + rnd() * 0.5;
    pts.push({ x: r1(x), y: r1(y(x) + sg * amp * k) });
  }
  const branches: Pt[][] = [];
  [0.22, 0.52, 0.8].forEach((fr, j) => {
    const i = Math.min(n - 1, Math.max(1, Math.round(n * fr))),
      o = pts[i],
      up = j % 2 === 0 ? -1 : 1, // −1: boss yarısına (yukarı), +1: kahraman yarısına
      len = Math.min(140, Math.max(60, span * 0.16)),
      ang = Math.atan(base.m) + up * (0.5 + rnd() * 0.35),
      br: Pt[] = [o];
    for (let s = 1; s <= 4; s++) {
      const d = (len * s) / 4,
        jit = (rnd() - 0.5) * 24;
      br.push({
        x: r1(o.x + Math.cos(ang) * d - Math.sin(ang) * jit),
        y: r1(o.y + Math.sin(ang) * d + Math.cos(ang) * jit),
      });
    }
    branches.push(br);
  });
  return { pts, branches };
}

/** Kesitin x'teki yüksekliği (doğrusal ara değer; uçların dışında uç değeri) */
export function boltY(pts: Pt[], x: number) {
  if (!pts.length) return 0;
  if (x <= pts[0].x) return pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i];
    if (x <= b.x) return a.y + ((b.y - a.y) * (x - a.x)) / Math.max(1e-9, b.x - a.x);
  }
  return pts[pts.length - 1].y;
}
/** [x0, x1] aralığında kesitin en yüksek noktası (`lo`, en küçük y) ve en alçak noktası (`hi`, en büyük y) */
export function boltSpan(pts: Pt[], x0: number, x1: number) {
  let lo = Math.min(boltY(pts, x0), boltY(pts, x1)),
    hi = Math.max(boltY(pts, x0), boltY(pts, x1));
  for (const p of pts)
    if (p.x > x0 && p.x < x1) {
      lo = Math.min(lo, p.y);
      hi = Math.max(hi, p.y);
    }
  return { lo, hi };
}

/** Işın `o + s·d` taban doğrusuna (± pay) değene dek kaç px (hız çizgileri kendi yarısında kalsın) */
export function rayLen(o: Pt, d: Pt, base: Line, side: 'above' | 'below', pad: number, max: number) {
  // g(s) = (o.y + s·d.y) − (c.y + m·(o.x + s·d.x − c.x)); above: g ≤ −pad, below: g ≥ pad
  const g0 = o.y - (base.c.y + base.m * (o.x - base.c.x)),
    gd = d.y - base.m * d.x,
    lim = side === 'above' ? -pad : pad,
    inside = (g: number) => (side === 'above' ? g <= lim : g >= lim);
  if (!inside(g0)) return 0;
  if (Math.abs(gd) < 1e-9) return max;
  const s = (lim - g0) / gd;
  return s > 0 ? Math.min(max, s) : max;
}

const face = (p: Pt, sc: number): Rect => ({
  x: p.x + VS_FACE.x * sc,
  y: p.y + VS_FACE.y * sc,
  w: VS_FACE.w * sc,
  h: VS_FACE.h * sc,
});

type Fig = NonNullable<VsIn['fig']>;
/** Yerleşimin figür eni (birim); daha ayrıntılı figürün birim başına piksel sayısı `den` */
const FIG_UNITS = 120;
/** Figürün ölçüleri 120 birimlik tuvalde; `den` = birim başına figür pikseli (eski figürde 1: ölçüler aynen). */
function figUnits(g: Fig): { den: number; u: Fig } {
  const den = Math.max(1, Math.round(g.w / FIG_UNITS)),
    d = (p: Fig['face']): Fig['face'] => [p[0] / den, p[1] / den];
  return den === 1
    ? { den, u: g }
    : {
        den,
        u: {
          w: g.w / den,
          h: g.h / den,
          face: d(g.face),
          body: d(g.body),
          wide: d(g.wide),
          top: g.top / den,
        },
      };
}
/**
 * Birim ölçeği (mantıksal px): büstün cihaz ölçeğine sığan en büyük tam sayı figür pikseli. Ayrıntılı figür `room`'a da
 * sığar (bütün kareler ekranda: fırlatılan eşya kenarda kesilmez); eski figür dar ekranda `FIG_SPILL` kadar taşabilir.
 */
function figScale(u: Fig, den: number, kDev: number, inp: VsIn, room: number) {
  const pr = (fin(inp.dpr, 0) > 0 ? inp.dpr : 1) * (fin(inp.s, 0) > 0 ? inp.s : 1);
  if (den === 1) return kDev / pr;
  const fit = Math.floor((room * pr) / (u.w * den)); // tuval eni: herkes aynı ölçekte (kişinin `wide`'ı değil)
  return (Math.max(1, Math.min(Math.floor(kDev / den), fit)) * den) / pr;
}

/** figürün yüz kutusu: büst yüzüyle aynı boy, yüz merkezinde */
const FACE_C = { x: 32, y: 30 };
/** figürün tepesiyle yüz kutusunun üstü arası (büst pikseli) */
const crown = (g: Fig) => Math.max(0, g.face[1] - FACE_C.y + VS_FACE.y - g.top);
/** dar ekranda figürün iki kenarından en çok bu kadar sütun (omuz, dirsek, parmak ucu) taşabilir */
export const FIG_SPILL = 10;
const figFace = (x: number, y: number, sc: number, g: Fig) =>
  face({ x: x + (g.face[0] - FACE_C.x) * sc, y: y + (g.face[1] - FACE_C.y) * sc }, sc);
/**
 * Figürün yatay yeri: bütün kareler (`wide`) sığıyorsa sol kenara oturur; sığmıyorsa ortalanır, iki kenarından eşit
 * taşar (en çok `FIG_SPILL` sütun; yüz ve elindeki eşya ekranda kalır). Kareye göre oynamaz.
 */
function figX(g: Fig, sc: number, L: number, R: number, m: number) {
  const fits = (g.wide[1] - g.wide[0]) * sc <= R - L - 2 * m;
  return { x: r(fits ? L + m - g.wide[0] * sc : (L + R) / 2 - ((g.wide[0] + g.wide[1]) / 2) * sc) };
}
/** gövde kutusu; `cut`: figürün altı en çok buraya iner (balonun arkasında biter, alttaki ipucuna binmez) */
const figBox = (g: Fig, x: number, y: number, sc: number, cut = Infinity): Rect => ({
  x: x + g.wide[0] * sc,
  y: y + g.top * sc,
  w: (g.wide[1] - g.wide[0]) * sc,
  h: Math.min((g.h - g.top) * sc, cut - y - g.top * sc),
});

/** PC: gündem plakasının en az eni */
export const PC_MOD_W = 200;
/** figürün 120 birimlik tuvaldeki anılan boyu: herkes aynı ölçeğe gelir (kişiden kişiye büyüklük sıçramaz) */
const FIG_H = 90;
/**
 * PC'de kahraman figürü: birim başına çift sayıda cihaz pikseli (iki kat ayrıntılı figür de tam sayı kalır, iki tür aynı
 * boyda). Ekranın %60'ını aşmayan en büyük ölçek; o %48'in altında kalıyorsa bir üstü, fazlası ekranın altına iner.
 */
function pcHero(inp: VsIn) {
  const { den, u } = figUnits(inp.fig!),
    H = Math.max(1, fin(inp.H, 1)),
    L = fin(inp.safe.left, 0),
    R = Math.max(1, fin(inp.W, 1)) - fin(inp.safe.right, 0),
    bot = H - fin(inp.safe.bottom, 0),
    pr = (fin(inp.dpr, 0) > 0 ? inp.dpr : 1) * (fin(inp.s, 0) > 0 ? inp.s : 1),
    px = H * pr;
  let k = Math.max(2, 2 * Math.floor((0.605 * px) / FIG_H / 2));
  if (k * FIG_H < 0.48 * px) k += 2;
  const sc = k / pr,
    sink = Math.max(0, FIG_H * sc - 0.605 * H),
    { x } = figX(u, sc, L, R, 8);
  return { u, den, sc, x, y: r(bot - u.h * sc + sink), right: r(x + u.wide[1] * sc + 14) };
}

function polys(bolt: Pt[], W: number, H: number) {
  const P = 40;
  return {
    bossPoly: [{ x: -P, y: -P }, { x: W + P, y: -P }, ...[...bolt].reverse()],
    heroPoly: [...bolt, { x: W + P, y: H + P }, { x: -P, y: H + P }],
  };
}

/**
 * Ayırıcı şeridin [x0, x1] aralığındaki dikey kapsamı (T23): şimşek çekirdeği + renkli ve dış parıltı + yeniden çakma
 * titreşimi (`top`–`bottom`, kesitin en yüksek/en alçak noktasından pay kadar) ve bu aralığa giren dallar (kalınlığın
 * yarısı + 1). İpucu ve yazılar bu bandın dışında kalır. Saf (vs-layout.test / intro-tips.test).
 */
export function vsBand(L: { bolt: Pt[]; branches: Pt[][] }, x0: number, x1: number) {
  const pad = VS_CORE + VS_GLOW + VS_GLOW_OUT + VS_JITTER,
    hw = VS_BRANCH_W / 2 + 1,
    a0 = Math.min(x0, x1),
    a1 = Math.max(x0, x1),
    s = boltSpan(L.bolt, a0, a1);
  let top = s.lo - pad,
    bottom = s.hi + pad;
  for (const br of L.branches)
    for (let i = 1; i < br.length; i++) {
      const a = br[i - 1],
        b = br[i],
        lo = Math.max(Math.min(a.x, b.x), a0 - hw),
        hi = Math.min(Math.max(a.x, b.x), a1 + hw);
      if (lo > hi) continue;
      const dx = b.x - a.x,
        yAt = (x: number) => (Math.abs(dx) < 1e-9 ? a.y : a.y + ((b.y - a.y) * (x - a.x)) / dx),
        ys = Math.abs(dx) < 1e-9 ? [a.y, b.y] : [yAt(lo), yAt(hi)];
      top = Math.min(top, ...ys.map((y) => y - hw));
      bottom = Math.max(bottom, ...ys.map((y) => y + hw));
    }
  return { top, bottom };
}

/**
 * Tam yerleşim. `bossBubH` / `heroBubH`: ölçülen balon boyları (laf yoksa 0). Sığmazsa büst ölçeği bir basamak küçülür
 * (en az `minK`, kural ×3; T23: VS ipucu için ×2'ye inilebilir); yine de taşarsa en az taşan seçilir, ipucu satırı
 * gizlenir (`hintTop` karşılaştırması çağıranda).
 */
export function vsLayout(inp: VsIn, bossBubH: number, heroBubH: number, minK = VS_K_RULE): VsLayout {
  const f0 = vsFrame(inp);
  if (f0.mode === 'pc' && inp.fig) return placePc(inp, bossBubH, heroBubH);
  const kLo = Math.max(VS_K_MIN, Math.min(f0.kCss, Math.floor(fin(minK, VS_K_RULE))));
  let best: { L: VsLayout; over: number } | null = null;
  for (let k = f0.kCss; k >= kLo; k--) {
    const t = place(inp, vsFrame(inp, k), bossBubH, heroBubH);
    if (t.over <= 0) return t.L;
    if (!best || t.over < best.over) best = t;
  }
  return (best ?? place(inp, f0, bossBubH, heroBubH)).L;
}

function place(
  inp: VsIn,
  f: VsFrame,
  bossBubH: number,
  heroBubH: number,
  ex = { a: 0, b: 0 },
): { L: VsLayout; over: number } {
  const W = Math.max(1, fin(inp.W, 1)),
    H = Math.max(1, fin(inp.H, 1)),
    L = fin(inp.safe.left, 0),
    R = W - fin(inp.safe.right, 0),
    top = fin(inp.safe.top, 0),
    bot = H - fin(inp.safe.bottom, 0),
    bB = Math.max(0, fin(bossBubH, 0)),
    hB = Math.max(0, fin(heroBubH, 0)),
    { bw, bh, sc } = f,
    fu = inp.fig ? figUnits(inp.fig) : null,
    fig = fu?.u ?? null,
    den = fu?.den ?? 1,
    hintY = r(bot - 14),
    hintTop = hintY - 10,
    clear = VS_CORE + VS_GLOW + 4; // kesitten güvenli uzaklık
  if (f.mode === 'phone') {
    const e = 6,
      mid = (L + R) / 2,
      bossX = r(R - e - bw),
      heroX = r(L + e),
      bubX = r(L + 14),
      bubY0 = r(top + 12),
      bossTop = r(bubY0 + (bB > 0 ? bB + VS_SPIKE + 16 : 0) + ex.a),
      // taban: boss büstünün sağ alt köşesinin biraz üstünden sağa doğru iner (büstün alt kenarı kesitle kesilir)
      base: Line = { c: { x: mid, y: bossTop + bh - 6 - VS_TILT * (bossX + bw - mid) }, m: VS_TILT },
      { pts, branches } = vsBolt(base, L - 30, R + 30),
      // kahramanın birim ölçeği: figürde figürünki, büstte büstünki
      hs = fig ? figScale(fig, den, f.kDev, inp, R - L - 8) : sc,
      hh = VS_BH * hs,
      fx = fig && figX(fig, hs, L, R, 4),
      hfx = fig ? figFace(fx!.x, 0, hs, fig).x : heroX + VS_FACE.x * sc,
      // kahraman yüzü kesitin altında kalır (yüz kutusunun üstü ≥ kesitin o aralıktaki en alçak noktası + pay)
      heroTop = r(boltSpan(pts, hfx - 4, hfx + VS_FACE.w * hs + 4).hi + clear - VS_FACE.y * hs + ex.b),
      faceBot = heroTop + (VS_FACE.y + VS_FACE.h) * hs;
    let heroBubY = r(heroTop + hh + VS_SPIKE + 16);
    // figür büstten uzun: yer varsa balon onun da altına iner, yoksa bacaklarının üstüne biner
    const figY = fig ? r(heroTop + (FACE_C.y - fig.face[1]) * hs) : 0;
    const bub0 = heroBubY;
    if (fig)
      heroBubY += r(
        Math.max(
          0,
          Math.min(
            figY + fig.h * hs - heroTop - hh,
            hintTop - 4 - VS_PLATE_RESERVE - (heroBubY + hB + VS_SPIKE),
          ),
        ),
      );
    // balon "Dokun" satırına taşıyorsa çeneye kadar çıkar (göğsün üstüne biner, yüze değmez)
    if (hB > 0 && heroBubY + hB + VS_SPIKE > hintTop - 4)
      heroBubY = r(Math.max(faceBot + VS_SPIKE + 18, hintTop - 4 - hB - VS_SPIKE));
    const over = hB > 0 ? heroBubY + hB + VS_SPIKE - (hintTop - 4) : 0;
    // uzun ekranda boşluk altta yığılmasın: artan yüksekliğin bir kısmı boss büstünün üstüne ve kesitle kahraman
    // arasına dağılır (altta gündem plakası için pay kalır)
    const slack = hintTop - 4 - VS_PLATE_RESERVE - (hB > 0 ? bub0 + hB + VS_SPIKE : heroTop + hh);
    if (ex.a === 0 && ex.b === 0 && slack > 12)
      return place(
        inp,
        f,
        bossBubH,
        heroBubH,
        // figürün topuzu yüz payının üstünde kalır: artan yer önce onu şimşeğin altından çıkarır
        fig
          ? { a: r(Math.min(48, slack * 0.1)), b: r(Math.min(crown(fig) * hs, slack * 0.85)) }
          : { a: r(Math.min(48, slack * 0.3)), b: r(Math.min(64, slack * 0.4)) },
      );
    const colX = r(L + 10),
      hcolX = r(heroX + bw + 6),
      bossFace = face({ x: bossX, y: bossTop }, sc),
      heroFace = fig ? figFace(fx!.x, figY, hs, fig) : face({ x: heroX, y: heroTop }, sc),
      heroLow = r(Math.min(heroTop + (fig ? fig.h * hs : bh), heroBubY - VS_SPIKE - 6)),
      // VS damgası: kesitin üstünde, kahraman yüzünün sağında (iki yüzün arasındaki boşluk)
      // T23: büst ×3'ün altındaysa damga da orantılı küçülür; boss yüzüne binerse yüzün soluna kayar (iki yüzün arası)
      vsSize = sc < VS_K_RULE ? r((72 * sc) / VS_K_RULE) : 72,
      vsAt = (x: number): Rect => ({
        x: x - vsSize * 0.75,
        y: boltY(pts, x) - vsSize * 0.55,
        w: vsSize * 1.5,
        h: vsSize * 1.1,
      }),
      vsX0 = r(Math.max(mid + 20, (heroFace.x + heroFace.w + R) / 2 - 6)),
      vsX =
        [vsX0, r(bossFace.x - vsSize * 0.75 - 4)].find(
          (x) => !overlap(vsAt(x), bossFace) && !overlap(vsAt(x), heroFace),
        ) ?? vsX0;
    const Lo: VsLayout = {
      ...f,
      hero: { x: heroX, y: heroTop },
      ...(fig && {
        heroFig: {
          x: fx!.x,
          y: figY,
          sc: hs / den,
          box: figBox(fig, fx!.x, figY, hs, hB > 0 ? heroBubY + hB / 2 : Infinity),
        },
      }),
      boss: { x: bossX, y: bossTop },
      heroFace,
      bossFace,
      bolt: pts,
      branches,
      base,
      ...polys(pts, W, H),
      bossRay: { x: R, y: top },
      heroRay: { x: L, y: bot },
      bossFrom: { x: 0.8, y: -0.6 },
      heroFrom: { x: -0.8, y: 0.6 },
      bossBub: {
        x: bubX,
        y: bubY0,
        w: f.bossBubW,
        h: bB,
        tail: 'down',
        tip: { x: r(bossX + bw * 0.4), y: r(bubY0 + bB + VS_SPIKE + 14) },
        rot: -0.025,
      },
      heroBub: {
        x: bubX,
        y: heroBubY,
        w: f.heroBubW,
        h: hB,
        tail: 'up',
        tip: { x: r(fig ? heroFace.x + heroFace.w : heroX + bw * 0.58), y: r(heroBubY - VS_SPIKE - 14) },
        rot: 0.02,
      },
      bossCol: {
        x: colX,
        y: r(bossTop + 4),
        // plaka büstün yüzsüz sol kenarına biraz binebilir (yüz kutusuna değmez)
        w: Math.max(60, r(bossFace.x - 6 - colX)),
        bottom: r(boltSpan(pts, colX, bossX).lo - clear),
        align: 'left',
      },
      // figürde plaka elindeki eşyayı örtmesin: balonun (yoksa figürün) altında, solda; yeri `systems/intro-tips.ts heroPlateY`
      heroCol: fig
        ? {
            x: bubX,
            y: r(hB > 0 ? heroBubY + hB + 8 : heroLow + 6),
            w: f.heroBubW,
            bottom: hintTop,
            align: 'left',
          }
        : {
            x: Math.min(hcolX, r(heroFace.x + heroFace.w + 6)),
            y: r(boltSpan(pts, hcolX, R).hi + clear + 4),
            w: Math.max(60, r(R - 8) - Math.min(hcolX, r(heroFace.x + heroFace.w + 6))),
            bottom: heroLow,
            align: 'right',
          },
      vs: { x: vsX, y: r(boltY(pts, vsX)), rot: -0.16, size: vsSize },
      hint: { x: r(mid), y: hintY },
      hintTop,
      plate: { x: bubX, y: r(heroBubY + (hB > 0 ? hB + VS_SPIKE + 8 : 0)), w: f.heroBubW },
    };
    return { L: Lo, over };
  }
  // PC, figürü olmayan kahraman (yedek yol): boss sağ üst köşe, kahraman sol alt köşe; kesit iki yüzün arasından geçer
  const cx = (L + R) / 2,
    cy = (top + bot) / 2,
    m = Math.max(0.22, Math.min(0.42, (0.62 * (bot - top)) / (R - L))),
    bossX = r(R - 10 - bw),
    bossY = r(top + 10),
    heroX = r(L + 22),
    heroY = r(bot - bh),
    bossFace = face({ x: bossX, y: bossY }, sc),
    heroFace = face({ x: heroX, y: heroY }, sc),
    yAt = (x: number) => cy + m * (x - cx),
    // taban kayması: boss yüzünün sol altı kesitin üstünde, kahraman yüzünün sağ üstü altında kalsın
    offMin = bossFace.y + bossFace.h + VS_AMP + clear - yAt(bossFace.x),
    offMax = heroFace.y - VS_AMP - clear - yAt(heroFace.x + heroFace.w),
    off = offMin > offMax ? (offMin + offMax) / 2 : 0 < offMin ? offMin : 0 > offMax ? offMax : 0,
    base: Line = { c: { x: cx, y: cy + off }, m },
    { pts, branches } = vsBolt(base, L - 30, R + 30, VS_AMP + 2, 11),
    gap = 18,
    bw2 = f.bossBubW,
    // boss: plaka + alt yazı, altında balon; hepsi büstün solunda, kesitin üstünde
    bRight = bossX - gap,
    bubBX = r(bRight - bw2),
    bubBY = r(bossY + 8 + f.plateH + VS_SUB + 12 + VS_SPIKE),
    bossLim = boltSpan(pts, bubBX, bRight).lo - clear,
    // kahraman: plaka + alt yazı kesitin altında, sonra balon; büstün sağında
    hLeft = r(heroX + bw + gap),
    heroPlateY = r(Math.max(boltSpan(pts, hLeft, hLeft + f.heroBubW).hi + clear, top)),
    mouthH = heroY + VS_MOUTH * sc;
  let bubHY = r(heroPlateY + f.plateH + VS_SUB + 12 + VS_SPIKE);
  if (hB > 0) bubHY = r(Math.max(bubHY, Math.min(mouthH - hB / 2, hintTop - 4 - hB - VS_SPIKE)));
  const over = Math.max(
    bB > 0 ? bubBY + bB + VS_SPIKE - bossLim : 0,
    hB > 0 ? bubHY + hB + VS_SPIKE - (hintTop - 4) : 0,
  );
  const mouthB = bossY + VS_MOUTH * sc,
    hRight = hLeft + f.heroBubW,
    plateW = r(Math.max(200, Math.min(320, R - 16 - (hRight + 24)))),
    plateX = r(Math.min(R - 16 - plateW, hRight + 24));
  const Lo: VsLayout = {
    ...f,
    hero: { x: heroX, y: heroY },
    boss: { x: bossX, y: bossY },
    heroFace,
    bossFace,
    bolt: pts,
    branches,
    base,
    ...polys(pts, W, H),
    bossRay: { x: R, y: top },
    heroRay: { x: L, y: bot },
    bossFrom: { x: 0.85, y: -0.5 },
    heroFrom: { x: -0.85, y: 0.5 },
    bossBub: {
      x: bubBX,
      y: bubBY,
      w: bw2,
      h: bB,
      tail: 'right',
      tip: { x: r(bossX + 10 * sc), y: r(Math.max(bubBY + 14, Math.min(bubBY + bB + 20, mouthB))) },
      rot: -0.025,
    },
    heroBub: {
      x: hLeft,
      y: bubHY,
      w: f.heroBubW,
      h: hB,
      tail: 'left',
      tip: { x: r(hLeft - gap - 10 * sc), y: r(Math.max(bubHY - 20, Math.min(bubHY + hB - 6, mouthH))) },
      rot: 0.02,
    },
    bossCol: { x: bubBX, y: r(bossY + 8), w: bw2, bottom: r(bossLim), align: 'right' },
    heroCol: { x: hLeft, y: heroPlateY, w: f.heroBubW, bottom: r(bubHY - 6), align: 'left' },
    vs: { x: r(cx), y: r(boltY(pts, cx)), rot: -0.14, size: 104 },
    hint: { x: r(R - 110), y: hintY },
    hintTop,
    plate: { x: plateX, y: r(Math.max(bubHY, boltY(pts, plateX + plateW) + clear)), w: plateW },
  };
  return { L: Lo, over };
}

/** kahramanın ad etiketi (balonun üst kenarına oturur) ve üstündeki pay */
const TAG = 16;
/**
 * PC, figürlü kahraman: figürlerin yeri sabit (`pcHero`, `inp.boss`); kesitin eğimi, iki balon ve plakalar kalan yere göre
 * seçilir. En dik eğimden başlanır, balonlarla plakaların kendi yarısına sığdığı ilk eğim alınır; hiçbiri sığmazsa en az
 * taşan (plaka kesitin üstüne biner; yüze, ele, fırlatmaya yine binmez: hepsi figür sütunlarının dışında).
 */
function placePc(inp: VsIn, bossBubH: number, heroBubH: number): VsLayout {
  const H = Math.max(1, fin(inp.H, 1)),
    W = Math.max(1, fin(inp.W, 1)),
    L = fin(inp.safe.left, 0),
    R = W - fin(inp.safe.right, 0),
    top = fin(inp.safe.top, 0),
    bot = H - fin(inp.safe.bottom, 0),
    bB = Math.max(0, fin(bossBubH, 0)),
    hB = Math.max(0, fin(heroBubH, 0)),
    f0 = vsFrame(inp),
    B = inp.boss ?? {
      x0: 0,
      x1: VS_BW,
      y0: 0,
      k: Math.max(VS_K_RULE, Math.floor((0.65 * H * (fin(inp.s, 0) > 0 ? inp.s : 1)) / VS_BH)),
    },
    f = { ...vsFrame(inp, B.k), bossBubW: f0.bossBubW, heroBubW: f0.heroBubW },
    { sc } = f,
    h = pcHero(inp),
    bossX = r(R - 12 - B.x1 * sc),
    bossTop = r(top + 12),
    bossY = r(bossTop - B.y0 * sc),
    bossLeft = bossX + B.x0 * sc,
    bossMid = bossX + ((B.x0 + B.x1) / 2) * sc,
    bossFace = face({ x: bossX, y: bossY }, sc),
    heroFace = figFace(h.x, h.y, h.sc, h.u),
    // plaka + alt yazının çizilen boyu
    PL = f.small ? 60 : f.plateH === VS_PLATE_PC ? 90 : 78,
    clear = VS_CORE + VS_GLOW + 4,
    bw2 = Math.min(f.bossBubW, fin(inp.card?.boss ?? NaN, f.bossBubW)),
    hw = Math.min(f.heroBubW, fin(inp.card?.hero ?? NaN, f.heroBubW)),
    bRight = r(bossLeft - 14),
    bubBX = r(Math.max(L + 10, bRight - bw2)),
    // plaka balonun solunda: yalnız ona yetecek yer varsa
    sideW = r(Math.min(300, bubBX - 14 - (L + 12))),
    side = !!inp.side && sideW >= 170,
    bubBY = r(top + (side ? 26 : 10 + PL + TAG + 2)),
    hx = h.right,
    // balon sağ alttaki geçme etiketinin sütununa giriyorsa onun üstünde biter
    hi = bot - (hx + hw > R - 100 ? 36 : 10) - hB,
    plateW = Math.min(f.heroBubW, f.small ? 220 : 300),
    // boss'un görünen boyu ekranın %60'ı: kesit figürün ortasında buradan geçer
    yb = bossTop + 0.6 * H,
    lines = (m: number) => {
      const base: Line = { c: { x: bossMid, y: yb }, m },
        b = vsBolt(base, L - 30, R + 30, VS_AMP + 2, 11),
        // zigzag kesit boss'un ortasında tam `yb`'den geçsin
        dy = yb - boltY(b.pts, bossMid),
        mv = (p: Pt) => ({ x: p.x, y: r1(p.y + dy) }),
        pts = b.pts.map(mv),
        lo = hB > 0 ? boltSpan(pts, hx, hx + plateW).hi + clear + PL + TAG : 0,
        over =
          (bB > 0 ? Math.max(0, bubBY + bB + clear - boltSpan(pts, bubBX, bRight).lo) : 0) +
          Math.max(0, lo - hi) +
          // boss yüzü kesitin üstünde, kahraman yüzü altında
          4 *
            Math.max(
              0,
              bossFace.y + bossFace.h + clear - boltSpan(pts, bossFace.x, bossFace.x + bossFace.w).lo,
            ) +
          4 * Math.max(0, boltSpan(pts, heroFace.x, heroFace.x + heroFace.w).hi + clear - heroFace.y);
      return {
        base: { c: { x: bossMid, y: yb + dy }, m },
        pts,
        branches: b.branches.map((q) => q.map(mv)),
        lo,
        over,
      };
    };
  let c = lines(0.34);
  for (let m = 0.32; c.over > 0 && m > 0.11; m -= 0.02) {
    const t = lines(m);
    if (t.over < c.over) c = t;
  }
  const { pts, branches } = c,
    mouth = heroFace.y + heroFace.h,
    bubHY = r(hB > 0 ? Math.max(Math.min(mouth - hB / 2, hi), Math.min(c.lo, hi)) : bot - 24),
    heroPlateY = r(bubHY - (hB > 0 ? TAG : 0) - PL),
    hintY = r(bot - 14),
    modX = r(hx + (hB > 0 ? hw + 12 : 0)),
    modW = r(Math.min(320, R - 16 - modX)),
    vsX = r((hx + bossLeft) / 2),
    tipW = r(Math.min(f.bossBubW, Math.max(220, f.bossBubW * 0.62), Math.max(170, bRight - hx - 4)));
  return {
    ...f,
    hero: { x: h.x, y: r(bot - f.bh) },
    heroFig: { x: h.x, y: h.y, sc: h.sc / h.den, box: figBox(h.u, h.x, h.y, h.sc, bot) },
    boss: { x: bossX, y: bossY },
    heroFace,
    bossFace,
    bolt: pts,
    branches,
    base: c.base,
    ...polys(pts, W, H),
    bossRay: { x: R, y: top },
    heroRay: { x: L, y: bot },
    bossFrom: { x: 0.85, y: -0.5 },
    heroFrom: { x: -0.85, y: 0.5 },
    bossBub: {
      x: bubBX,
      y: bubBY,
      w: bRight - bubBX,
      h: bB,
      tail: 'right',
      tip: { x: r(bossLeft), y: r(Math.max(bubBY + 14, Math.min(bubBY + bB - 14, bossY + VS_MOUTH * sc))) },
      rot: 0,
    },
    heroBub: {
      x: hx,
      y: bubHY,
      w: hw,
      h: hB,
      tail: 'left',
      tip: { x: r(hx - 14), y: r(Math.max(bubHY + 14, Math.min(bubHY + hB - 14, mouth))) },
      rot: 0,
    },
    bossCol: side
      ? { x: bubBX - 14 - sideW, y: r(top + 14), w: sideW, bottom: bot, align: 'right' }
      : { x: r(bRight - f.bossBubW), y: r(top + 10), w: f.bossBubW, bottom: bot, align: 'right' },
    heroCol: { x: hx, y: heroPlateY, w: r(Math.min(400, R - 16 - hx)), bottom: bubHY - 13, align: 'left' },
    vs: { x: vsX, y: r(boltY(pts, vsX)), rot: -0.14, size: f.small ? 76 : 104 },
    hint: { x: r(R - 110), y: hintY },
    hintTop: hintY - 10,
    plate: { x: modX, y: r(boltSpan(pts, modX, modX + modW).hi + clear + 2), w: modW },
    tipCol: { x: r(bRight - tipW), w: tipW },
  };
}

/** VS damgasının kutusu (eğik yazı + kalın kontur) */
export const stampBox = (v: { x: number; y: number; size: number }): Rect => ({
  x: v.x - v.size * 0.75,
  y: v.y - v.size * 0.55,
  w: v.size * 1.5,
  h: v.size * 1.1,
});
/** PC: damga kesitin üstünde, `avoid` kutularına değmeyen, ortaya en yakın yerde; sığmıyorsa küçülür, son çare en az örten */
export function pcStamp(L: VsLayout, inp: VsIn, avoid: readonly Rect[]): VsLayout['vs'] {
  const x0 = L.vs.x;
  let best = L.vs,
    low = Infinity;
  for (const k of [1, 0.85, 0.7, 0.58]) {
    const size = r(L.vs.size * k);
    for (let d = 0; d <= inp.W / 2; d += 6)
      for (const x of d ? [x0 - d, x0 + d] : [x0]) {
        const v = { ...L.vs, size, x: r(x), y: r(boltY(L.bolt, x)) },
          b = stampBox(v);
        if (b.x < 4 || b.x + b.w > inp.W - 4 || b.y < 4 || b.y + b.h > inp.H - 4) continue;
        const area = avoid.reduce(
          (n, a) =>
            n +
            Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
              Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)),
          0,
        );
        if (area <= 0) return v;
        if (area < low) [low, best] = [area, v];
      }
  }
  return best;
}

/** PC: elde tutulan şeyin (`vs.keep`) altındaki el ve kol da damgadan kaçınılacak yer: kutu ekranın altına dek uzar */
export const armBox = (keep: Rect, H: number): Rect => ({ ...keep, h: Math.max(keep.h, H - keep.y) });
/**
 * PC: boss balonunun solunda boş kalan köşe (`plate`: ad plakası + alt yazısı). Plaka balonun solundaysa onun altı,
 * balonun üstündeyse ikisinin solu; ipucu balona yakın dursun diye köşe sağa yaslanır. Dar kalırsa null.
 */
export function sideCorner(
  L: VsLayout,
  plate: Rect,
  safeLeft = 0,
): { x: number; y: number; w: number } | null {
  const edge = safeLeft + 14,
    bub = bubBox(L.bossBub).x,
    under = plate.x + plate.w <= bub,
    right = (under ? bub : Math.min(plate.x, bub)) - 12,
    w = r(Math.min(190, right - edge));
  return w >= 96 ? { x: r(right - w), y: under ? r(plate.y + plate.h + 8) : 14, w } : null;
}

/** Nokta çokgenin içinde mi (test ve yerleşim denetimi; çift-tek kuralı) */
export function inPoly(p: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** İki dikdörtgen kesişiyor mu (`pad` kadar yakınlık da sayılır) */
export function overlap(a: Rect, b: Rect, pad = 0) {
  return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
}

/** Balonun dikenler dahil dış kutusu (eğik duruşun payı dahil) */
export function bubBox(b: Bub): Rect {
  const tilt = Math.abs(Math.sin(b.rot)) * b.w * 0.5 + 2;
  return {
    x: b.x - VS_SPIKE,
    y: b.y - VS_SPIKE - tilt,
    w: b.w + VS_SPIKE * 2,
    h: b.h + VS_SPIKE * 2 + tilt * 2,
  };
}

/**
 * Manga balonu: dikdörtgenin çevresinde sivri/patlama kenarı (dikenler dışa en çok `spike`). Kuyruk ayrı çizilir.
 * Saf (test: noktalar `spike` payının içinde, metin dikdörtgeni çokgenin içinde).
 */
export function burstPoly(b: Rect, spike = VS_SPIKE, seed = 3): Pt[] {
  const rnd = lcg(seed),
    out: Pt[] = [],
    cx = b.x + b.w / 2,
    cy = b.y + b.h / 2,
    rx = b.w / 2,
    ry = b.h / 2,
    n = Math.max(14, Math.round((2 * (b.w + b.h)) / 26)),
    p = 8; // süper elips üssü: köşeleri hafif yuvarlak dikdörtgen
  for (let i = 0; i < n * 2; i++) {
    const t = (i / (n * 2)) * Math.PI * 2,
      c = Math.cos(t),
      s = Math.sin(t),
      ex = Math.sign(c) * Math.pow(Math.abs(c), 2 / p),
      ey = Math.sign(s) * Math.pow(Math.abs(s), 2 / p),
      k = i % 2 === 0 ? spike * (0.5 + rnd() * 0.5) : spike * 0.1;
    out.push({ x: r1(cx + ex * (rx + k)), y: r1(cy + ey * (ry + k)) });
  }
  return out;
}

/** imza efekti türü (ui/vs-fx.ts `burstFx`) */
export type FxKind =
  'drops' | 'zap' | 'paper' | 'ice' | 'code' | 'cards' | 'star' | 'chart' | 'scan' | 'glint' | 'clock';
/**
 * Hareket (büstün kısa koreografisi, ui/vs-intro.ts `pose`): `lunge` geri çekil → atıl → otur; `stab` kalemi yukarı
 * saplar; `tilt` makine gibi kesik kafa eğişi (tarama); `adjust` kravatı düzeltir gibi doğrulur, sonra parmakla atılır;
 * `tap` saate iki kez vurur gibi seker.
 */
export type PoseMove = 'lunge' | 'stab' | 'tilt' | 'adjust' | 'tap';
export interface Pose {
  fx: FxKind;
  /** efektin çıkış noktası (büst pikseli 64×72) */
  at: [number, number];
  /** sabit renk; boş → karakterin rengi (boss: `bossc.json`, kahraman: HERO_COL) */
  col: string;
  move: PoseMove;
}
/**
 * Karakterin "hareketi" (F5M; F5O: her boss kendine özgü, renk boss renginden). Hayro kepçeden çorba sıçratır;
 * İK kırmızı kalemi saplar, not grafiği saçılır; Bedo'nun göz yarığından tarama ışını; CEO
 * kravatını düzeltir, altın parıltı; Kilitçioğlu saatine vurur, kadran tik işaretleri. Kahramanlar: Pınar'ın
 * latte'sinden buz, Mahmut'tan gazete sayfası, İbrahim'den yeşil kod pikseli, Serkan'dan kartvizit. Listede olmayan:
 * renkli yıldız patlaması + atılma.
 */
export const VS_POSE: Readonly<Record<string, Pose>> = {
  kuyruk: { fx: 'drops', at: [58, 8], col: '#ff9a3c', move: 'lunge' }, // çorba turuncusu (F5M, değişmedi)
  can: { fx: 'chart', at: [10, 34], col: '', move: 'stab' },
  bedo: { fx: 'scan', at: [32, 23], col: '', move: 'tilt' },
  gm: { fx: 'glint', at: [32, 54], col: '', move: 'adjust' },
  gmk1: { fx: 'glint', at: [32, 54], col: '', move: 'adjust' },
  gmk2: { fx: 'glint', at: [32, 54], col: '', move: 'adjust' },
  gmk3: { fx: 'glint', at: [32, 54], col: '', move: 'adjust' },
  m55: { fx: 'clock', at: [13, 60], col: '', move: 'tap' },
  pinar: { fx: 'ice', at: [12, 54], col: '#bfe6ff', move: 'lunge' },
  mahmut: { fx: 'paper', at: [32, 60], col: '#efe6cf', move: 'lunge' },
  ibo: { fx: 'code', at: [32, 52], col: '#5be0a3', move: 'lunge' },
  serkan: { fx: 'cards', at: [48, 56], col: '#ffffff', move: 'lunge' },
  murat: { fx: 'drops', at: [32, 58], col: '#c0603a', move: 'lunge' },
};
export const POSE_DEFAULT: Pose = { fx: 'star', at: [32, 30], col: '', move: 'lunge' };
export const poseOf = (id: string): Pose => VS_POSE[id] ?? POSE_DEFAULT;

/**
 * Dengeli satır kırma (F5O, CEO notu: balonda tek kelime alt satıra düşmesin): `lines(w)` metnin `w` genişlikte kaç
 * satıra kırıldığını söyler. `maxW`'deki satır sayısını koruyan en dar genişlik (≥ `minW`) aranır: satırlar eşite
 * yakın olur ("Deneme / süresi." yerine iki dolu satır). Tek satırsa `maxW`. Bozuk girdi → `maxW`.
 */
export function balancedWidth(lines: (w: number) => number, maxW: number, minW = maxW * 0.5): number {
  if (!(maxW > 0) || !Number.isFinite(maxW)) return maxW;
  const n = lines(maxW);
  if (!(n > 1)) return maxW;
  let lo = Math.max(1, Math.floor(Math.min(minW, maxW))),
    hi = Math.floor(maxW);
  if (lines(lo) <= n) return lo;
  // lines(lo) > n, lines(hi) = n: en küçük hi
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (lines(mid) <= n) hi = mid;
    else lo = mid;
  }
  return hi;
}
