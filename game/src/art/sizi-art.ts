import type Phaser from 'phaser';
import { Cel, toneOf, tones, type Pt } from './cel';
import { SIZI_TONES as T } from './sizi-entrance';

/**
 * Sizi Ararız sahada, v2 (Cenk 2026-12-22 "diğer bosslarıda çiz"): Survivor'ın 18:00 finali (ADR 0022). Koşmaz,
 * telaşlanmaz: dimdik, ölçülü adımlarla gelir, kesik kablolu ahize kulağında, dosyanız elinde; yüzü hiç bozulmaz.
 * Yaklaşınca yalnız iki şey değişir: gözleri açılır ve dosyayı size uzatır.
 *
 * Kareler 72×72, ayak tabanı y=58, çapa (36, 61) kare verisinde (`customPivot`): eski 56×56 atlas karesindeki (28, 53)
 * ile aynı, dünyadaki ayak yeri kaymaz. Sağa bakan 3/4 ön; gölge elipsi sprite'ın içinde. Çizim `art/cel.ts`, renkler
 * giriş sahnesiyle ortak (`SIZI_TONES`):
 * - `sizi_0..7` yürüyüş: temas, iniş, geçiş, çıkış; baş ve omuz neredeyse sabit, kablo ve yaka kartı geriden gelir;
 * - `siziA_0..7` aynı adım, yakında: gözler açık, dosya uzatılmış (yürüyüşle aynı kareden geçer, ayak sıçramaz);
 * - `siziS_0..3` geri itilme (Kıdem Tazminatı): topuk üstünde kayar, sayfalar kalkar, gülümseme kalır.
 */
const SHADOW = tones('#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420');
/** sahada saç bir ton koyu: küçük boyda bere gibi okunuyordu */
const HAIR = tones('#0b0c13', '#10111a', '#181a27', '#23263a', '#343952', '#59628c');
const INK = '#15171c',
  SOLE = '#07070a',
  EYE = '#7a8cff',
  COPPER = '#ffb45e',
  TABS = ['#ffd84d', '#5be0a3', '#ff7d8e'];

export const SIZI_SIZE = 72,
  SIZI_FOOT = 58,
  /** çapa satırı: tabanın 3 px altı (eski atlas karesinde 53, taban 50) */
  SIZI_PIVOT = 61;

interface Pose {
  /** gövdenin kayması, omuzların öne eğimi */
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  /** gözler açık (yakında) */
  open?: boolean;
  /** dosyanın sol üst köşesi ve eğimi (px, üst kenarın alt kenara göre kayması) */
  file: Pt;
  tilt?: number;
  /** dosyadan taşan sayfaların yüksekliği */
  pages?: number;
  /** kablonun omuzun arkasındaki kıvrımı ve ucu (omuza göre) */
  bend: Pt;
  tail: Pt;
  /** yaka kartının savrulması */
  tag?: number;
  /** ceket eteğinin savrulması (geriye) */
  hem?: number;
}

const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function leg(c: Cel, ramp: typeof T.PANTS, hip: Pt, foot: Pt) {
  const [fx, lift] = foot,
    y = SIZI_FOOT - lift,
    // kalkan ayakta diz öne gelir
    kx = (hip[0] + fx) / 2 + 0.6 + lift * 0.7;
  c.poly(
    T.SHOE,
    [
      [fx - 3.4, y - 4],
      [fx + 2.4, y - 4],
      [fx + 7, y - 1.6],
      [fx + 7.4, y + 1],
      [fx - 4, y + 1],
      [fx - 4, y - 2],
    ],
    (_, b) => (b > y ? 1 : b > y - 2 ? 2 : 3),
  );
  c.line(SOLE, [
    [fx - 4, y],
    [fx + 6, y],
  ]).px('#a9a8bb', fx + 3, y - 3);
  const id = c.limb(ramp, [
    [hip[0], hip[1], 4.7],
    [kx, (hip[1] + y - 3) / 2, 3.8],
    [fx - 0.4, y - 4.4, 3.3],
  ]);
  // ütü çizgisi
  c.crease(id, 1, [
    [hip[0] + 1, hip[1] + 4],
    [kx + 1, (hip[1] + y - 3) / 2],
    [fx + 0.6, y - 5],
  ]);
}

/** Kablo: ahizeden omzun arkasına, oradan sarkar; ucu kesik (bakır teller). */
function cord(c: Cel, a: Pt, m: Pt, b: Pt) {
  const n = 20,
    P = Array.from({ length: n + 1 }, (_, i): Pt => mix(mix(a, m, i / n), mix(m, b, i / n), i / n));
  c.limb(
    T.CORD,
    P.map((p) => [p[0], p[1], 1.4]),
    { edge: 'none' },
  );
  // yay halkaları: 2 px'te bir açık, arası koyu
  let run = 0,
    k = 0;
  for (let i = 1; i <= n; i++) {
    run += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (run < 1.5) continue;
    run = 0;
    const col = k++ % 2 ? '#a9b4e0' : '#2c3566';
    c.px(col, P[i][0] - 1, P[i][1] - 0.5).px(col, P[i][0], P[i][1] - 0.5);
  }
  c.px(COPPER, b[0] - 1.6, b[1] + 0.6)
    .px('#fff0c8', b[0] - 0.6, b[1] + 1.4)
    .px(COPPER, b[0] + 0.6, b[1] + 0.8);
}

/** Aday dosyası: mavi kapak, boş etiket, renkli sekmeler, üstten taşan sayfa. (x, y) sol üst. */
function folder(c: Cel, x: number, y: number, tilt: number, pages: number) {
  x = Math.round(x);
  y = Math.round(y);
  const W = 14,
    H = 18,
    q = (u: number, v: number): Pt => [x + u + tilt * (1 - v / H), y + v];
  // sekmeler arka kenarda
  TABS.forEach((t, i) => {
    const [a, b] = q(W, 2 + i * 5).map(Math.round);
    c.box(t, a, b, 2, 3);
  });
  c.poly(T.PAGE, [q(2, -pages), q(W - 1, -pages - 1), q(W, 4), q(1, 4)], (_, b) =>
    b < y - pages + 1 ? 5 : 4,
  );
  const id = c.poly(T.BLUE, [q(0, 0), q(W, 0), q(W, H), q(0, H)], (a, b) => {
    const u = a - x - tilt * (1 - (b - y) / H),
      v = b - y;
    return u < 1 || v < 1 ? 5 : u + v < 11 ? 4 : v > H - 2 || u > W - 2 ? 2 : 3;
  });
  // boş etiket: yazı yok
  const [lx, ly] = q(4, 5).map(Math.round);
  c.box('#d2d8ff', lx, ly, 7, 4).box('#8f9cff', lx + 1, ly + 1, 5, 1);
  c.crease(id, -1, [q(3, 13), q(W - 2, 13)]);
}

function head(c: Cel, hx: number, hy: number, open: boolean) {
  const X = Math.round(hx),
    Y = Math.round(hy),
    // kafatası: üstte dolgun, çenede dar
    skull = (x: number, y: number) => {
      const v = y - hy,
        rx = v < 0 ? 8.8 : 8.8 - v * v * 0.045,
        nx = (x - hx - (v > 0 ? v * 0.08 : 0)) / rx,
        ny = v / (v < 0 ? 9.6 : 10.4);
      return nx * nx + ny * ny <= 1 ? toneOf(nx * 0.96, ny * 0.62) : 0;
    };
  const box: [number, number, number, number] = [hx - 11, hy - 12, hx + 12, hy + 12];
  const id = c.fill(T.SKIN, box, skull, { cast: [0, 2] });
  // saç: yan ayrım, geriye taranmış; tepesi düz, şakakta kısa (bere gibi durmasın diye alnı açık)
  c.fill(
    HAIR,
    [hx - 11, hy - 13, hx + 11, hy + 5],
    (x, y) => {
      const u = x - hx,
        v = y - hy,
        nx = (u + 0.4) / 9.6,
        ny = (v + 1) / 10,
        lid = v > -10.6 + Math.max(0, -u - 3) * 0.55 + Math.max(0, u - 6) * 0.9;
      if (!lid || Math.abs(nx) > 1) return 0;
      const front = v < -5.4 - Math.max(0, u - 1) * 0.24 + Math.max(0, u - 6.6) * 1.6,
        side = u < -5.6 - Math.max(0, v) * 0.45 && v < 3;
      return front || side ? toneOf(nx * 0.8, Math.max(-0.9, Math.min(0.9, ny * 0.8 + 0.1))) : 0;
    },
    { edge: 'none' },
  );
  // alın çizgisi, ayrım, tarama parıltısı
  c.line('#0d0e16', [
    [X - 1, Y - 6],
    [X + 2, Y - 6],
    [X + 7, Y - 7],
  ]);
  c.line('#efbd97', [
    [X - 2, Y - 8],
    [X - 2, Y - 6],
  ]);
  c.line('#59628c', [
    [X, Y - 9],
    [X + 4, Y - 9],
  ]).line('#3a4060', [
    [X + 1, Y - 7],
    [X + 6, Y - 7],
  ]);
  // kaşlar: kalkık, kibar
  c.line('#1b1c29', [
    [X, Y - 3],
    [X + 1, Y - 4],
    [X + 3, Y - 4],
  ]).line('#1b1c29', [
    [X + 6, Y - 4],
    [X + 7, Y - 4],
  ]);
  if (open) {
    c.box('#ffffff', X, Y - 1, 4, 2).box('#ffffff', X + 6, Y - 1, 2, 2);
    c.box(EYE, X + 2, Y - 1, 2, 2).box(EYE, X + 7, Y - 1, 1, 2);
    c.px('#232a66', X + 3, Y).px('#232a66', X + 7, Y);
    c.line(INK, [
      [X - 1, Y - 2],
      [X + 3, Y - 2],
    ]).line(INK, [
      [X + 6, Y - 2],
      [X + 7, Y - 2],
    ]);
  } else {
    // gülen yay göz + kısık mavi
    c.line(INK, [
      [X, Y],
      [X + 1, Y - 1],
      [X + 2, Y - 1],
      [X + 3, Y],
    ]).line(INK, [
      [X + 6, Y - 1],
      [X + 7, Y - 1],
      [X + 8, Y],
    ]);
    c.box(EYE, X + 1, Y, 2, 1).px(EYE, X + 7, Y);
  }
  // burun
  c.limb(
    T.SKIN,
    [
      [X + 6.2, Y + 0.6, 0.9],
      [X + 7.6, Y + 2.6, 1.5],
    ],
    { edge: 'shade' },
  );
  c.px('#a5684e', X + 7, Y + 4);
  // sabit dişli gülümseme: köşeler yukarıda, hiç oynamaz
  c.stamp(X - 1, Y + 3, ['d.......d', 'dd.....dd', '.dwwwwwd.', '.dwwwwwd.', '..ddddd..', '...ss....'], {
    d: '#5e2a24',
    w: '#ffffff',
    s: '#cb9072',
  });
  c.crease(id, -1, [
    [X - 2, Y + 4],
    [X - 3, Y + 6],
  ]);
}

function draw(o: Pose): Cel {
  const c = new Cel(SIZI_SIZE, SIZI_SIZE),
    X = o.x ?? 0,
    Y = o.y ?? 0,
    ln = o.lean ?? 0,
    hem = o.hem ?? 0,
    // omuza doğru öne eğilen gövde
    B = (x: number, y: number): Pt => [x + X + ln * Math.max(0, (46 - y) / 18), y + Y];
  const [nf, ff] = o.feet;
  c.ball(SHADOW, (nf[0] + ff[0]) / 2 + 1, 60.4, Math.max(14, Math.abs(ff[0] - nf[0]) / 2 + 9), 2.5);

  const H: Pt = [Math.round(37 + X + ln * 1.2), 16 + Math.round(Y * 0.5)],
    sn = B(26.5, 31.5),
    sf = B(43, 31.5),
    f: Pt = [Math.round(o.file[0]), Math.round(o.file[1])];

  // uzak kol: dosyaya uzanır (gövdenin arkasından)
  const grip: Pt = [f[0] + 2, f[1] + 12];
  c.limb(T.SUIT, [
    [sf[0], sf[1], 4.2],
    ...((): [number, number, number][] => {
      const e = mix(sf, grip, 0.55);
      return [
        [e[0] - 0.6, e[1] + 3.2, 3.7],
        [grip[0] - 2.4, grip[1] + 0.4, 3],
      ];
    })(),
  ]);
  c.limb(T.SHIRT, [
    [grip[0] - 2.4, grip[1] + 0.3, 2.6],
    [grip[0] - 1.4, grip[1], 2.6],
  ]);
  leg(c, T.PANTS_FAR, [38.6 + X, 43 + Y], ff);
  leg(c, T.PANTS, [32.2 + X, 43 + Y], nf);

  // ceket: omuzlar düz, bel hafif oturur, etek kalçayı örter
  const ch = B(32, 35);
  const id = c.poly(
    T.SUIT,
    [
      B(27, 27.6),
      B(22.6, 30.4),
      B(22.4, 36),
      B(24.4, 39.6),
      [23 + X - hem, 45 + Y],
      [33 + X - hem * 0.4, 46.4 + Y],
      [45 + X, 45.4 + Y],
      B(43.8, 39.6),
      B(46.4, 35.4),
      B(45.4, 30),
      B(41, 27.4),
    ],
    (x, y) => {
      const nx = (x - ch[0] - 1.5) / 13.4,
        ny = (y - ch[1]) / 17;
      return toneOf(
        Math.max(-0.97, Math.min(0.97, nx)),
        Math.max(-0.55, Math.min(0.5, ny)) * (1 - nx * nx * 0.4),
      );
    },
    undefined,
    true,
  );
  c.crease(id, -1, [B(41, 38), [40.6 + X, 46 + Y]]);
  c.crease(id, -1, [B(25, 40), B(29, 41.5)]);
  c.crease(id, 1, [B(25, 39), B(28, 40)]);
  // boyun, gömlek V'si, kravat, yakalar
  c.limb(
    T.SKIN,
    [
      [H[0] - 0.4, H[1] + 8, 4],
      [...B(38.4, 28.6), 4],
    ],
    { edge: 'none' },
  );
  c.poly(T.SHIRT, [B(33.4, 27), B(44, 27), B(41.4, 38.6)], (x) => (x < B(39, 0)[0] ? 5 : 4), {
    edge: 'shade',
  });
  c.poly(
    T.TIE,
    [B(38.4, 28.2), B(41.8, 28.2), B(41, 30.6), B(42.4, 36), B(41.2, 38.8), B(39.4, 36), B(39.6, 30.6)],
    (x, y) => (x < B(40.6, y)[0] ? 5 : 4),
    { edge: 'shade' },
  );
  c.poly(T.LAPEL, [B(33.6, 26.8), B(31, 29.4), B(33.6, 32.4), B(40.8, 39.4), B(37, 32)], (x) =>
    x < B(34.6, 0)[0] ? 5 : 4,
  );
  c.poly(T.LAPEL, [B(43.4, 26.8), B(45.4, 29.6), B(44.6, 32.6), B(41.6, 39.2), B(42.8, 32)], () => 3);
  c.px('#23283f', ...B(41, 42)).px('#c9d0e6', ...B(40, 41));
  // askı + yazısız yaka kartı
  const tg = o.tag ?? 0,
    k = B(30.4 + tg, 36.4).map(Math.round) as Pt;
  c.line('#6a7af2', [B(33.4, 28.4), [k[0] + 3, k[1] - 1]]);
  c.rect(T.PAGE, k[0], k[1], 8, 7, (_, b) => (b > k[1] + 6 ? 2 : 4), { edge: 'none', cast: [1, 1] });
  c.box('#6a7af2', k[0], k[1], 8, 1).box('#7a82a8', k[0] + 1, k[1] + 2, 3, 3);
  c.box('#b0a893', k[0] + 5, k[1] + 2, 2, 1).box('#b0a893', k[0] + 5, k[1] + 4, 2, 1);

  // dosya uzak elde: önde, parmaklar kapağın üstünde
  folder(c, f[0], f[1], o.tilt ?? 0, o.pages ?? 1);
  c.stamp(grip[0] - 3, grip[1] - 3, ['kkkk.', 'khhak', 'kaaak', 'kddsk', 'kaaak', 'kssk.', '.kk..'], {
    k: '#6b3c2c',
    h: '#fbd9b6',
    a: '#efbd97',
    s: '#cb9072',
    d: '#cb9072',
  });

  head(c, H[0], H[1], !!o.open);

  // ahize kulakta; kablo omzun arkasından savrulur, yakın kol ikisinin önünde
  const ear: Pt = [H[0] - 6.4, H[1] - 0.6],
    mic: Pt = [H[0] - 3.6, H[1] + 9.4];
  cord(
    c,
    [mic[0] - 0.6, mic[1] + 1.2],
    [sn[0] + o.bend[0], sn[1] + o.bend[1]],
    [sn[0] + o.tail[0], sn[1] + o.tail[1]],
  );
  c.limb(T.PHONE, [
    [ear[0] - 0.8, ear[1], 1.8],
    [mic[0] - 2, mic[1] - 1, 1.8],
  ]);
  c.ball(T.PHONE, ear[0] + 0.6, ear[1], 2.9, 3.5);
  c.ball(T.PHONE, mic[0], mic[1], 2.8, 2.6);
  c.px('#c3cdec', ear[0] - 1, ear[1] - 2);
  const el: Pt = [sn[0] - 5.6, sn[1] + 5.4],
    ha: Pt = [H[0] - 7.4, H[1] + 5];
  c.limb(
    T.SUIT,
    [
      [sn[0], sn[1], 4.7],
      [el[0], el[1], 3.9],
      [...mix(el, ha, 0.62), 3.1],
    ],
    { cast: [1, 1] },
  );
  c.limb(T.SHIRT, [
    [...mix(el, ha, 0.68), 2.8],
    [...mix(el, ha, 0.76), 2.8],
  ]);
  c.ball(T.SKIN, ha[0] + 0.4, ha[1] - 0.4, 3, 3.4);
  c.line('#a5684e', [
    [ha[0], ha[1] - 2],
    [ha[0] + 2, ha[1] - 2],
  ]).line('#a5684e', [
    [ha[0], ha[1]],
    [ha[0] + 2, ha[1]],
  ]);
  return c;
}

const TAU = Math.PI * 2;

/** Yürüyüş: ölçülü, uzun adım; gövde en çok 1 px oynar, ağırlık kabloda ve kartta görünür. */
function stride(f: number): Pose {
  const ph = (f / 8) * TAU,
    co = Math.cos(ph),
    sw = Math.sin(ph),
    bob = [0, 1, 0, -1][f % 4],
    lag = [0, 1, 0, -1][(f + 3) % 4];
  return {
    x: 0,
    y: bob,
    lean: 0.6,
    feet: [
      [34 + 8.6 * co, co < 0.95 && sw < -0.1 ? Math.round(-3.4 * sw) : 0],
      [37.4 - 8.6 * co, sw > 0.1 ? Math.round(3.4 * sw) : 0],
    ],
    file: [47, 27 + lag],
    tilt: 1,
    bend: [-17 + lag, -7 + bob],
    tail: [-14 - Math.sin(ph * 2 + 0.6) * 2.6, 13 + lag * 1.4],
    tag: -lag * 0.6,
    hem: 0.8 + Math.abs(co) * 1.4,
  };
}
const walkF = (f: number) => draw(stride(f));

/** Yakında: gözler açık, dosya uzatılmış; adım aynı. */
const near = (f: number) => {
  const s = stride(f);
  return draw({ ...s, open: true, lean: 2.6, file: [52, s.file[1] - 6], tilt: 2, pages: 2 });
};

/** Geri itilme: topuk üstünde kayar, sayfalar kalkar; gülümseme bozulmaz. */
const shoved = (f: number) =>
  draw({
    x: [-3, -2, -1, 0][f],
    y: [0, 1, 1, 0][f],
    lean: [-4, -2.6, -1.2, 0.4][f],
    feet: [
      [[30, 29, 29, 30][f], 0],
      [[43, 42, 41, 40][f], [3, 0, 0, 0][f]],
    ],
    file: [[50, 49, 48, 47][f], [20, 22, 25, 27][f]],
    tilt: [-3, -2, -1, 0][f],
    pages: [6, 5, 3, 1][f],
    bend: [[-6, -12, -17, -17][f], [-14, -14, -9, -7][f]],
    tail: [[-14, -19, -18, -14][f], [-16, -6, 7, 13][f]],
    tag: [2, 1, 0, 0][f],
    hem: [-2, -1, 0, 1][f],
  });

export const SIZI_ANIMS: Record<string, { n: number; fps: number; repeat: number; f: (i: number) => Cel }> = {
  sizi: { n: 8, fps: 9, repeat: -1, f: walkF },
  siziA: { n: 8, fps: 10, repeat: -1, f: near },
  siziS: { n: 4, fps: 8, repeat: 0, f: shoved },
};

/** Kare adı → çizim (saf; testte `pixels()` okunur). */
export const SIZI_FRAMES: Record<string, () => Cel> = Object.fromEntries(
  Object.entries(SIZI_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

/** Boot: kareleri `boss_sizi` dokusuna diz, animasyonları kur (atlasın eski `sizi` animasyonunun yerine). */
export function buildSizi(scene: Phaser.Scene) {
  const key = 'boss_sizi',
    names = Object.keys(SIZI_FRAMES),
    S = SIZI_SIZE,
    cols = 8;
  if (scene.textures.exists(key)) return;
  const cv = document.createElement('canvas');
  cv.width = S * cols;
  cv.height = S * Math.ceil(names.length / cols);
  const cx = cv.getContext('2d')!,
    at = (i: number): Pt => [(i % cols) * S, Math.floor(i / cols) * S];
  names.forEach((n, i) => {
    const img = cx.createImageData(S, S);
    img.data.set(SIZI_FRAMES[n]().pixels());
    cx.putImageData(img, ...at(i));
  });
  const t = scene.textures.addCanvas(key, cv)!;
  names.forEach((n, i) => {
    const q = t.add(n, 0, ...at(i), S, S)!;
    q.customPivot = true;
    q.pivotX = 0.5;
    q.pivotY = SIZI_PIVOT / S;
  });
  for (const [k, d] of Object.entries(SIZI_ANIMS)) {
    scene.anims.remove(k);
    scene.anims.create({
      key: k,
      frames: Array.from({ length: d.n }, (_, i) => ({ key, frame: `${k}_${i}` })),
      frameRate: d.fps,
      repeat: d.repeat,
    });
  }
}

/** Dosyayı uzatma mesafesi (dünya px); çıkış biraz uzakta ki sınırda gidip gelmesin. */
export const SIZI_NEAR = { on: 84, off: 104 };

/** Hangi animasyon (saf): itilmişse kayış, yakınsa uzanış, değilse yürüyüş. */
export function siziAnim(cur: string, dist: number, stunned: boolean): string {
  if (stunned) return 'siziS';
  return dist < (cur === 'siziA' ? SIZI_NEAR.off : SIZI_NEAR.on) ? 'siziA' : 'sizi';
}

/** Sahadaki kare: yalnız çizim; simülasyona, hıza ve RNG'ye dokunmaz. */
export function poseSizi(spr: Phaser.GameObjects.Sprite, dist: number, stunned: boolean) {
  const a = spr.anims,
    cur = a.currentAnim?.key ?? 'sizi',
    want = siziAnim(cur, dist, stunned);
  if (cur === want && (a.isPlaying || want === 'siziS')) return;
  // iki yürüyüş aynı adımdan geçer: geçişte ayak sıçramaz
  const i = cur !== 'siziS' && want !== 'siziS' && a.isPlaying ? (a.currentFrame?.index ?? 1) - 1 : 0;
  spr.play({ key: want, startFrame: i });
}
