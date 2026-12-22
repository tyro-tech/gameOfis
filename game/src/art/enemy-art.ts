import { Cel, tones, type Node, type Pt, type Tones } from './cel';
import type { Look } from './zombies';

/**
 * Düşman v2 pilotu (Cenk 2026-12-22: "oyunda düşmanları da çizeriz tekrardan ve onların hareketlerini"): ÖNİZLEME,
 * oyuna bağlı değil. Üç tip: ofis zombisi (17 görünüm: klasik + `art/roster.ts` kadrosu), uçan mail, otomasyon botu.
 *
 * Ekranda 200+ düşman olduğu için kahraman/boss tekniğinin sadesi: malzeme başına 3 ton, parıltı yok, renkler `dull()`
 * ile mat ve koyu; parlaklık kahramana, bossa, mermiye ve XP'ye kalır. Kare boyu, çapa ve adlar atlasla aynı
 * (zombi 40×34, mail 18×13, bot 16×12); tip başına kare sayısı bugünkünden en çok 2 fazla.
 * Hareket: zombi ayağını sürür ve her adımda içi geçer, mail kapağını kanat gibi çırpar, bot iki karede takır takır yürür.
 */
export interface EnemyFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}

// ---------- renk ----------
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) =>
  `#${c
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
const lum = (c: number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
/** kadro rengi → düşman rengi: doygunluk düşer, açık renk tavana iner (kahramandan parlak düşman olmaz) */
export function dull(h: string, sat = 0.72, top = 158) {
  const c = rgb(h),
    l = lum(c),
    k = Math.min(1, top / Math.max(1, l)) * (l > 60 ? 0.92 : 1);
  return hex(c.map((v) => (l + (v - l) * sat) * k));
}
const mix = (a: string, b: string, t: number) => {
  const p = rgb(a),
    q = rgb(b);
  return hex(p.map((v, i) => v + (q[i] - v) * t));
};
/** kumaş, saç, eşya: kadro rengiyle matının ortası (Cenk: "canlı"); koyu kumaş zeminde erimesin diye bir ton açılır */
export const cloth = (h: string, sat = 0.72, top = 158) => {
  const c = mix(h, dull(h, sat, top), 0.5),
    l = lum(rgb(c));
  if (l >= 66) return c;
  const t = (66 - l) / 66;
  return hex(rgb(c).map((v, i) => v * (1 + 0.35 * t) + (i === 2 ? 24 : 17) * t));
};
/**
 * Giysi (üst, pantolon): `cloth` + alt parlaklık sınırı. Lacivert takım lacivert halıyla, gri kapüşon koridorla aynı
 * tondaydı; koyu kumaş zeminden bir ton açık kalır (saç koyu kalır, kır saçla karışmasın).
 */
export const fabric = (h: string, sat = 0.72, top = 158) => {
  const c = rgb(cloth(h, sat, top)),
    l = lum(c),
    want = 70 + 0.28 * l;
  if (l >= want) return hex(c);
  const k = Math.min(1.3, want / l),
    add = want - l * k;
  return hex(c.map((v, i) => v * k + add * (i === 2 ? 1.25 : 0.97)));
};
export const shift = (h: string, k: number, cool = 0) => {
  const c = rgb(h);
  return hex([c[0] * k - cool, c[1] * k - cool * 0.4, c[2] * k + cool]);
};
/** tek renkten 3 tonluk rampa: iç çizgi, gölge, ana, açık */
export const ramp = (h: string): Tones => {
  const s = shift(h, 0.7, 5);
  return tones(shift(h, 0.42, 4), s, s, h, h, shift(h, 1.14));
};

/**
 * Sol üst kenar ışığı: koyu saç ve omuz koyu zeminde erimesin. Dış çizginin hemen içindeki koyu piksel bir ton açılır;
 * kare sayısı ve ölçü değişmez, zemin ayrımı renk değil kenarla gelir.
 */
export function rimmed(c: Cel): EnemyFrame {
  const { w, h } = c,
    s = c.pixels(),
    d = s.slice(),
    ink = (i: number) => s[i * 4 + 3] && s[i * 4] === 0x15 && s[i * 4 + 1] === 0x17 && s[i * 4 + 2] === 0x1c,
    out = (x: number, y: number) => x < 0 || y < 0 || !s[(y * w + x) * 4 + 3];
  for (let y = 1; y < h - 6; y++)
    for (let x = 1; x < w; x++) {
      const i = y * w + x,
        k = i * 4;
      if (!s[k + 3] || ink(i)) continue;
      const top = ink(i - w) && out(x, y - 2),
        left = ink(i - 1) && out(x - 2, y),
        l = lum([s[k], s[k + 1], s[k + 2]]);
      if ((top || left) && l < 84) {
        const t = top ? 0.42 : 0.26;
        [0x9a, 0xa8, 0xcc].forEach((v, j) => (d[k + j] = Math.round(s[k + j] + (v - s[k + j]) * t)));
      }
    }
  return { w, h, pixels: () => d };
}

// ---------- ofis zombisi ----------
export const ZOMBIE_W = 40,
  ZOMBIE_H = 34,
  /** taban çizgisi (dış çizgi) satırı; çapa 31/34 */
  ZOMBIE_FOOT = 33;
const SKIN = { green: '#93aa7e', gray: '#9aa193', teal: '#82aca0' };

/** Baş haritası 16 sütun; kafatası sütun 3–13, satır 3–13, sağa bakan 3/4. L S d ten, H h n saç. */
const SKULL = [
  '',
  '',
  '',
  '.....SSSSSS',
  '....LLSSSSSS',
  '...LLLSSSSSSS',
  '...LLSSSSSSSS',
  '...LLSSSSSSSSS',
  '...LSSSSSSSSSS',
  '...LSSSSSSSSSS',
  '...dSSSSSSSSSS',
  '...ddSSSSSSSd',
  '....ddSSSSSd',
  '.....dddddd',
];
type Hair = Look['hair'] | 'hood';
const HAIRS: Record<Hair, string[]> = {
  short: [
    '......h..h',
    '....hhhhhhhh',
    '...hHHHhhhhhh',
    '..hHHhhhhhhhhh',
    '..hHhhhhhhhhhn',
    '..hhhhnhhnnhn',
    '..hhhn.n',
    '..hhn',
    '..hnn',
    '..nn',
  ],
  side: [
    '',
    '.....hhhhhhh',
    '...hhHHHHhhhh',
    '..hhHHhhhhhhhh',
    '..hhhhhhhhhhhn',
    '..hhhhhhnn',
    '..hhhnn',
    '..hhn',
    '..hhn',
    '..nn',
  ],
  bald: ['', '', '', '', '......LL', '', '..hh', '..hhh', '..hhn', '..hhn', '..nn'],
  long: [
    '',
    '.....hhhhhh',
    '...hhHHhhhhh',
    '..hhHhhhhhhhh',
    '..hHhhhhnhhhhn',
    '.hhHhhhn..nhhn',
    '.hhhhhn.....nn',
    '.hhhhn.......n',
    '.hhhhn',
    '.hhhhn',
    '.hhhhn',
    '.hhhhn',
    '.hhhnn',
    '.hhhn',
    '.hhhn',
    '..hhn',
    '..hn',
  ],
  bun: [
    '.hHhh',
    'hHhhnhhhhh',
    'hhhnhHHhhhhh',
    '.nnhHhhhhhhhh',
    '..hHhhhhhhhhhn',
    '..hhhhhnn..nn',
    '..hhhn',
    '..hhn',
    '..hnn',
    '..n',
  ],
  pony: [
    '',
    '.....hhhhhh',
    '...hhHHhhhhh',
    '..hhHhhhhhhhh',
    '.nhHhhhhhhhhhn',
    'hhnhhhhnhhnnn',
    'hhnhhhn.n',
    'hhn.hhn',
    'hhn.hn',
    'hhn.n',
    'hhn',
    'hhn',
    '.hn',
    '.n',
  ],
  bob: [
    '',
    '.....hhhhhh',
    '...hhHHhhhhh',
    '..hhHhhhhhhhh',
    '.hhHhhhhhhhhhn',
    '.hhhhnhhhhnnnn',
    '.hhhhn.......n',
    '.hhhhn',
    '.hhhhn',
    '.hhhhn',
    '.hhhhhn',
    '.hhhhnn',
    '..nnnn',
  ],
  curly: [
    '....hh.hhh.hh',
    '..hhHHhhHhhhhh',
    '.hhHHhhhHhhhhhn',
    '.hHhhnhhhhnhhhn',
    'hhhhhhhnhhhhnhn',
    'hhHhnhhhnhhn.n',
    '.hhhhn.nn',
    'hhhhn',
    '.hhnn',
    '..nn',
  ],
  hood: [
    '....hhhhh',
    '..hhHHHhhhh',
    '.hhHHhhhhhhhh',
    '.hHhhhhnnnnhhn',
    'hhHhhnn....nhn',
    'hhhhn.......nn',
    'hhhhn',
    'hhhn',
    'hhhn',
    'hhhn',
    'hhhhn',
    '.hhhhn......n',
    '.hhhhhnn..nnn',
    '..hhhhhhhhhn',
    '...nnnnnnn',
  ],
};
type Eyes = 'half' | 'shut' | 'wide';
/** göz haritası, köşe (7, 6): e ak, p bebek, l kapak, b göz çukuru. Öndeki göz iri: telefonda tanıtan açık leke bu. */
const EYES: Record<Eyes, string[]> = {
  half: ['....lll', 'llbeeee', 'eebepee', 'epbbbbb', 'bb'],
  shut: ['', '....bbb', 'bbb.bbb', 'lll.lll', '.b..bb'],
  wide: ['ee.eeee', 'ee.eppe', 'ep.eppe', 'bb.eeee', '...bbbb'],
};
const EYEW = '#f1f4e2',
  PUPIL = '#2b1f26',
  MOUTH = '#2c2130';

export interface ZombiePose {
  /** kök kayması (px) */
  x?: number;
  y?: number;
  /** omuzda öne eğilme (px) */
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  mouth?: 'slack' | 'open';
  /** eller, omuzdan (yakın, uzak) */
  near: Pt;
  far: Pt;
  /** eşya: eldeyse yok; havadaysa kare pikseli (eşyanın alt ortası) */
  item?: Pt;
  /** ayak ucunda dönme (rad, + = yüzüstü öne) */
  rot?: number;
  /** yerde toz: yarıçap */
  dust?: number;
}

const DARK = '#24212b',
  SHOE = tones('#121017', '#1a1821', '#1a1821', DARK, DARK, '#3a3643');

/** eşyalar: alt orta (0, 0); boy 6–7 px */
function item(c: Cel, hold: NonNullable<Look['hold']>, x: number, y: number) {
  const X = Math.round(x),
    Y = Math.round(y),
    put = (rows: string[], key: Record<string, string>) =>
      c.stamp(X - Math.floor(rows[0].length / 2), Y - rows.length, rows, key);
  if (hold === 'cup')
    put(['nnnn', 'wwws', 'aaab', 'aaab', 'wwws'], {
      n: '#54403a',
      w: '#dcd7ca',
      s: '#aaa49a',
      a: '#99683f',
      b: '#744c33',
    });
  else if (hold === 'phone')
    put(['nnnn', 'nccn', 'nccn', 'nCCn', 'nCCn', 'nnnn'], { n: '#23252e', c: '#74b4dc', C: '#4f86ac' });
  else if (hold === 'folder')
    put(['pppp..', 'yyyyyy', 'yyyyys', 'ybbbys', 'yyyyys', 'ybbyys', 'ssssss'], {
      p: '#dcd7ca',
      y: '#cbab6b',
      s: '#97794a',
      b: '#7c633b',
    });
  else
    put(['.nnnnn', '.nccCn', '.ncCcn', '.nCccn', 'gggggg', 'ssssss'], {
      n: '#2a303c',
      c: '#35424f',
      C: '#5cc096',
      g: '#7f8693',
      s: '#59606d',
    });
}

/** Kadro görünümü + insan tipleri (`art/enemy-crew-art.ts`): ten, bakış, kendi saç haritası ve eşyası. */
export interface Foe extends Look {
  /** insan teni; yoksa zombi */
  flesh?: string;
  /** yüz haritası: bakışı kendi çizer (yoksa zombi gözü) */
  face?: (
    put: (rows: string[], x: number, y: number, key: Record<string, string>) => void,
    o: FoePose,
  ) => void;
  hairMap?: string[];
  /** saçın üstüne: toka, kasket, gözlük (baş haritası koordinatı) */
  deco?: NonNullable<Foe['face']>;
  /** bacak yok (yılan gövde `under` ile çizilir) */
  legless?: boolean;
  /** uzak eldeki eşya; (x, y) el ya da havadaysa eşyanın alt ortası */
  prop?: (c: Cel, x: number, y: number, o: FoePose) => void;
}
export interface Joints {
  near: Pt;
  far: Pt;
  /** gövde yerel → kare */
  at: (x: number, y: number) => Pt;
  /** baş haritası (sütun, satır) → kare: anten, kulak, tepe eşyası */
  hat: (u: number, v: number) => Pt;
}
export interface FoePose extends ZombiePose {
  /** dirsek kayması (yakın, uzak) */
  elbow?: [Pt, Pt];
  /** diz kayması (oturuş) */
  knee?: Pt;
  /** eşya biçimi (kareye özel) */
  v?: number;
  under?: (c: Cel, at: Joints['at']) => void;
  after?: (c: Cel, j: Joints) => void;
}

export function foeFigure(L: Foe, o: FoePose): Cel {
  const c = new Cel(ZOMBIE_W, ZOMBIE_H),
    sin = Math.sin(o.rot ?? 0),
    cos = Math.cos(o.rot ?? 0),
    w = L.body === 'slim' ? 3.7 : L.body === 'wide' ? 5.1 : 4.3,
    ox = 18 + (o.x ?? 0),
    oy = ZOMBIE_FOOT + (o.y ?? 0) - (o.rot && w > 5 ? 1 : 0),
    ln = o.lean ?? 0,
    // yerel (ayak ortası, y yukarı eksi) → kare
    T = (x: number, y: number): Pt => [ox + x * cos - y * sin, oy + x * sin + y * cos],
    B = (x: number, y: number): Pt => T(x + (ln * (-8 - y)) / 9, y),
    // yerel ışık: dönse de ton gövdeyle kalır (kısa kareler, titremesin)
    back = (x: number, y: number): Pt => [(x - ox) * cos + (y - oy) * sin, -(x - ox) * sin + (y - oy) * cos],
    // kel + yeşil ten masal devini çağrıştırıyordu: kel görünüm gri tenli
    skin = L.flesh ?? SKIN[L.hair === 'bald' ? 'gray' : (L.skin ?? 'green')],
    SK = ramp(skin),
    top = fabric(L.col[0]),
    TOP = ramp(top),
    hood = L.top === 'hoodie',
    sleeve = L.top === 'vest' ? ramp(fabric(L.shirt ?? '#d7dac4', 0.6, 140)) : TOP,
    short = L.top === 'polo',
    legC = fabric(L.leg?.[0] ?? '#3a3f4a'),
    skirt = L.bottom === 'skirt';

  o.under?.(c, B);
  if (o.dust)
    for (const [dx, dy] of [
      [-1, 0],
      [-0.7, -2],
      [1, 0],
      [0.75, -2],
    ])
      c.box('#8f8a94', Math.round(19 + dx * o.dust), 31 + dy, 2, 1);

  // bacaklar: uzak (koyu) önce
  const leg = (far: boolean) => {
    const [fx, lift] = o.feet[far ? 1 : 0],
      // gövde inip kalkarken ayak tabanı yerde kalır (devrilirken bütün figür birlikte)
      up = lift + (o.rot ? 0 : (o.y ?? 0)),
      hx = far ? 1.8 : -1.5,
      an: Pt = [fx - 0.4, -2.4 - up],
      kn: Pt = [
        (hx + an[0]) / 2 + (up ? 1.4 : 0.5) + (o.knee?.[0] ?? 0),
        (-8 + an[1]) / 2 + (o.knee?.[1] ?? 0),
      ],
      r = skirt ? 1.15 : 1.75,
      p = (q: Pt, k: number): Node => [...T(q[0], q[1]), k];
    c.limb(ramp(far ? shift(skirt ? '#453c4c' : legC, 0.78) : skirt ? '#453c4c' : legC), [
      p([hx, -8], r),
      p(kn, r),
      p(an, r * 0.95),
    ]);
    // düz tabanlı ayakkabı; kalkan topukta burun yerde kalır
    const [mx, my] = T(fx, -up);
    c.fill(
      SHOE,
      [mx - 5, my - 5, mx + 5, my + 5],
      (x, y) => {
        const [u, v] = back(x, y),
          a = u - fx,
          b = v + up;
        return b < 0 && b > (a < 1 ? -2.4 : -1.7) && a > -2.3 && a < 2.9 ? (b < -1.4 ? 5 : 3) : 0;
      },
      { edge: 'none' },
    );
  };
  if (!L.legless) leg(true);
  // uzak kol: gövdenin önüne sarkık uzanır
  const sh = (far: boolean): Pt => B(far ? w - 1 : 1.2 - w, -15.2),
    arm = (far: boolean, ha: Pt) => {
      const s = sh(far),
        h = far ? B(w - 1 + ha[0], -15.2 + ha[1]) : B(1.2 - w + ha[0], -15.2 + ha[1]),
        bend = o.elbow?.[far ? 1 : 0] ?? [far ? 0.2 : -0.8, 0.8],
        el: Pt = [
          (s[0] + h[0]) / 2 + bend[0] * cos - bend[1] * sin,
          (s[1] + h[1]) / 2 + bend[0] * sin + bend[1] * cos,
        ],
        r = 1.6;
      c.ball(SK, h[0], h[1], 1.45, 1.45);
      if (short) c.limb(SK, [[...el, 1.2] as Node, [...h, 1.2] as Node], { edge: 'none' });
      const e: Pt = [h[0] - (h[0] - el[0]) * 0.3, h[1] - (h[1] - el[1]) * 0.3];
      c.limb(
        sleeve,
        short
          ? [[...s, r + 0.1] as Node, [...el, r] as Node]
          : [[...s, r] as Node, [...el, r] as Node, [...e, r] as Node],
        { edge: far ? 'none' : 'shade' },
      );
      return h;
    };
  const fh = arm(true, o.far);
  if (!L.legless) leg(false);
  if (skirt)
    c.poly(ramp(legC), [B(-w + 0.6, -9.6), B(w - 0.4, -9.6), B(w + 0.4, -5), B(-w - 0.2, -5)], (x, y) =>
      back(x, y)[0] > w * 0.35 ? 2 : 3,
    );
  // gövde: çökük omuz, kambur sırt
  const body = c.poly(
    TOP,
    [
      B(-1.4, -17.4),
      B(-w + 0.3, -16),
      B(-w - 0.5, -12.4),
      B(-w, -7.6),
      B(w - 0.2, -7.6),
      B(w + (L.body === 'wide' ? 0.9 : 0.2), -10.6),
      B(w - 0.2, -15.6),
      B(2.4, -17.4),
    ],
    (x, y) => {
      const [u, v] = back(x, y);
      return u - (ln * (-8 - v)) / 9 > w * 0.4 || v > -8.8 ? 2 : u < -w * 0.35 && v < -13 ? 5 : 3;
    },
  );
  const shirt = cloth(L.shirt ?? '#d7dac4', 0.6, 150),
    dot = (col: string, x: number, y: number) => {
      const [a, b] = B(x, y);
      c.px(col, Math.floor(a), Math.floor(b), body);
    },
    open = L.top === 'cardigan' ? 7 : L.top === 'suit' || L.top === 'vest' ? 4 : 0;
  for (let i = 0; i < open; i++)
    for (let k = 0; k < (L.top === 'cardigan' ? 2 : Math.max(1, 3 - (i >> 1))); k++)
      dot(k ? shirt : shift(shirt, 0.82), 1.2 + k, -15.5 + i);
  if (L.tie) {
    // gevşek, yana kaymış kravat
    const t = cloth(L.tie, 0.85, 140);
    for (const [x, y] of [
      [1.8, -14.5],
      [2.2, -13.5],
      [2.2, -12.5],
      [2.8, -11.5],
      [2.8, -10.5],
    ])
      dot(t, x, y);
  }
  if (hood) for (let i = -2; i < 3; i++) dot(shift(top, 0.62), i, -10.5);
  if (L.badge) {
    dot(cloth(L.badge), -0.5, -14.5);
    dot(cloth(L.badge), 0, -13.5);
    dot('#d2cfc8', 0, -12.5);
    dot('#d2cfc8', 1, -12.5);
    dot('#a5a2a6', 0, -11.5);
    dot('#a5a2a6', 1, -11.5);
  }

  // baş: harita, gövdeyle döner; köşe (0, 0) çene altı hizasından
  const [hx, hy] = B(2.4 + (o.head?.[0] ?? 0), -16 + (o.head?.[1] ?? 0)),
    straight = !o.rot,
    cx = straight ? Math.round(hx - 8.5) : hx,
    cy = straight ? Math.round(hy - 14) : hy,
    rows = L.hairMap ?? HAIRS[hood ? 'hood' : L.hair],
    at = (m: string[], x: number, y: number, up = 0) => {
      if (y >= ZOMBIE_FOOT) return '.'; // yatarken saç zeminin altına taşmaz
      const u = straight ? x - cx : (x - cx) * cos + (y - cy) * sin + 8.5,
        v = straight ? y - cy : -(x - cx) * sin + (y - cy) * cos + 14;
      return m[Math.floor(v) + up]?.[Math.floor(u)] ?? '.';
    },
    box: [number, number, number, number] = straight
      ? [cx, cy, cx + 16, cy + 18]
      : [cx - 18, cy - 18, cx + 18, cy + 18],
    map = (R: Tones, m: string[], key: Record<string, number>, edge: 'none' | 'shade' = 'none') =>
      c.fill(R, box, (x, y) => key[at(m, x, y)] ?? 0, { edge });
  map(SK, SKULL, { L: 5, S: 3, d: 2 }, 'shade');
  const face = (m: string[], u: number, v: number, key: Record<string, string>) => {
      const g = m.map((r) => '.'.repeat(u) + r);
      for (let i = 0; i < v; i++) g.unshift('');
      const up = Math.max(0, -v); // eksi satır: başın üstüne taşan eşya (taç)
      for (let y = Math.floor(box[1]) - up; y <= box[3]; y++)
        for (let x = Math.floor(box[0]); x <= box[2]; x++) {
          const k = key[at(g, x + 0.5, y + 0.5, up)];
          if (k) c.px(k, x, y);
        }
    },
    HC = cloth(L.hairC, 0.8, 140);
  if (L.face) L.face(face, o);
  else {
    face(EYES[o.eyes ?? 'half'], 7, 6, { e: EYEW, p: PUPIL, l: shift(skin, 0.5), b: shift(skin, 0.7) });
    face(o.mouth === 'open' ? ['.mmm', '.mmm'] : ['mm', '.m'], 9, 11, { m: MOUTH });
  }
  if (L.beard) face(['d.d.d.d', 'hdhdhd', '.hdhd'], 6, 11, { h: HC, d: shift(HC, 0.8) });
  if (L.must) face(['hhhhh'], 8, 10, { h: HC });
  if (L.glasses) face(['ggggggg', 'g.....g'], 7, 6, { g: DARK });
  map(hood ? TOP : ramp(HC), rows, { H: 5, h: 3, n: 2 });
  if (L.hair === 'bald') map(SK, ['', '', '', '', '......LL'], { L: 5 });
  if (hood) face(['.hhhh', 'h.h'], 7, 4, { h: HC });
  if (L.hairRoot) face(['rrrrrr'], 5, 1, { r: cloth(L.hairRoot) });
  if (L.shades) face(['ggggggg', '.gg.gg'], 6, 2, { g: DARK });
  if (L.headset)
    face(
      hood
        ? ['..kkkkk', '.k', 'k', 'k', 'k', '.k', 'kkk', 'kkk', 'kkk', '.k', '..kkk']
        : ['...kkkk', '..k', '.k', '.k', '.k', '.k', '.kk', '.kk', '.kk', '..k', '...kkk'],
      hood ? 2 : 3,
      1,
      { k: '#30323d' },
    );

  L.deco?.(face, o);
  const nh = arm(false, o.near);
  // eşya: elde ya da havada (devrilirken o ayakta kalır)
  const hold = L.hold ?? 'cup';
  if (L.prop) L.prop(c, ...(o.item ?? fh), o);
  else if (o.item) item(c, hold, o.item[0], o.item[1]);
  else {
    const lap = hold === 'laptop' ? 3 : hold === 'folder' ? 2.6 : 1.8;
    item(c, hold, fh[0] + lap, fh[1] + 2.6);
    c.px(shift(skin, 1.14), Math.round(fh[0]), Math.round(fh[1])); // saran parmak
  }
  o.after?.(c, {
    near: nh,
    far: fh,
    at: B,
    hat: (u, v) =>
      straight
        ? [cx + u, cy + v]
        : [cx + (u - 8.5) * cos - (v - 14) * sin, cy + (u - 8.5) * sin + (v - 14) * cos],
  });
  return c;
}

export const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];
/** Yürüyüş: yakın ayak adım atar, uzak ayak sürünür; gövde çöker, içi geçer (3. kare), irkilip doğrulur. */
const WALK: ZombiePose[] = Array.from({ length: 6 }, (_, i) => ({
  feet: [
    pick<Pt>(i, [4.2, 0], [2.6, 0], [0.8, 0], [-1.4, 0], [-3.4, 0.4], [0.8, 1.8]),
    pick<Pt>(i, [-3.8, 0.6], [-3.6, 0.4], [-2.4, 0], [0.2, 0], [1.6, 0], [0.4, 0]),
  ],
  y: pick(i, 0, 1, 1, 0, 0, -1),
  lean: pick(i, 2.6, 3.4, 3.8, 3, 2, 1.6),
  head: pick<Pt>(i, [0.4, 1], [0.6, 1], [1, 2], [0.8, 3], [0, 1], [-0.4, 1]),
  eyes: pick<Eyes>(i, 'half', 'half', 'shut', 'half', 'half', 'half'),
  near: pick<Pt>(i, [-2.6, 7.4], [-1.6, 7.8], [-0.4, 8], [0.8, 7.8], [0.4, 8], [-1.4, 7.8]),
  far: pick<Pt>(i, [5, 4.6], [4.8, 5.2], [4.6, 5.8], [4.8, 5.4], [5, 4.8], [5.2, 4.2]),
}));
/** Ayakta uyuklama: başı düşer, son karede toparlar. */
const IDLE: ZombiePose[] = Array.from({ length: 4 }, (_, i) => ({
  feet: [
    [-2, 0],
    [2.2, 0],
  ],
  y: pick(i, 0, 0, 1, 1),
  lean: pick(i, 1.6, 2, 2.6, 2.2),
  head: pick<Pt>(i, [0, 0], [0.4, 1], [0.8, 2], [0.4, 1]),
  eyes: pick<Eyes>(i, 'half', 'half', 'shut', 'half'),
  near: pick<Pt>(i, [-1, 7.8], [-1, 7.8], [-0.6, 7.6], [-0.8, 7.6]),
  far: pick<Pt>(i, [5, 4.4], [5, 4.6], [4.8, 5], [5, 4.6]),
}));
const HIT: ZombiePose = {
  feet: [
    [-2.6, 0],
    [3, 0.8],
  ],
  x: -2,
  lean: -4.4,
  head: [-1.8, 0.4],
  eyes: 'wide',
  mouth: 'open',
  near: [-5, 3],
  far: [5.8, -0.4],
};
/** kalas gibi: kollar gövdeye yapışık, bacaklar düz */
export const STIFF = {
  feet: [
    [-1.6, 0],
    [1.6, 0],
  ] as [Pt, Pt],
  near: [-0.6, 7.6] as Pt,
  far: [-0.8, 7.4] as Pt,
};
/** yüzüstü yatış (kök): baş hizası ve zemin payı */
export const FLAT = { ...STIFF, rot: Math.PI / 2, x: -13, y: -5.4, head: [-2.5, 0] as Pt };
/** Ölüm (vurulma karesinden sonra): kalas gibi yüzüstü devrilir; eşyası havada kalır, dik iner, sırtında durur. */
const DEATH: ZombiePose[] = [
  { ...STIFF, eyes: 'wide', mouth: 'open', rot: 0.42, x: -4, y: -1.8, item: [35, 10] },
  { ...STIFF, eyes: 'wide', mouth: 'open', rot: 1.05, x: -10, y: -4, item: [30, 8] },
  { ...FLAT, eyes: 'shut', y: -7, dust: 15, item: [20, 13] },
  { ...FLAT, eyes: 'shut', item: [16, 24] },
];

/** Atlastaki klasik gri zombi (sprite motoru): gri takım, kırmızı kravat, mavi yaka kartı, kahve. */
export const CLASSIC: Look = {
  id: 'zombie',
  top: 'suit',
  col: ['#5f6470', '#474b56'],
  leg: ['#5b606c', '#454954'],
  tie: '#a3302f',
  hair: 'short',
  hairC: '#2a2a2e',
  hold: 'cup',
  badge: '#4a78d0',
};

export const once = <T>(f: () => T) => {
  let v: T | undefined;
  return () => (v ??= f());
};
/** Kare tablosu: `<ön ek>_<i>` → çizim (bir kez çizilir, kenar ışığı eklenir). */
export const foeFrames = (L: Foe, sets: Record<string, FoePose[]>): Record<string, () => EnemyFrame> =>
  Object.fromEntries(
    Object.entries(sets).flatMap(([n, poses]) =>
      poses.map((o, i) => [`${n}_${i}`, once(() => rimmed(foeFigure(L, o)))] as const),
    ),
  );
/** Bir görünümün kareleri: walk 6, hit 1, death 4 (klasik zombide ayrıca idle 4: kovulma sahnesi). */
export const zombieFrames = (L: Look) =>
  foeFrames(L, {
    [`${L.id}_walk`]: WALK,
    ...(L.id === 'zombie' ? { zombie_idle: IDLE } : {}),
    [`${L.id}_hit`]: [HIT],
    [`${L.id}_death`]: DEATH,
  });

/** Harita katmanı: satırlar, köşe, `skew` (sağ uç bu kadar aşağı: süzülme ve sekme eğimi). */
export type Layer = [rows: string[], x: number, y: number, skew?: number];
export const layers = (w: number, h: number, key: Record<string, string>, ...L: Layer[]) =>
  once(() => {
    const c = new Cel(w, h);
    for (const [rows, x, y, skew = 0] of L)
      rows.forEach((r, b) => {
        for (let a = 0; a < r.length; a++)
          if (key[r[a]]) c.px(key[r[a]], x + a, y + b + Math.round((a / (r.length - 1) - 0.5) * 2 * skew));
      });
    return c;
  });

// ---------- uçan mail ----------
export const MAIL_W = 18,
  MAIL_H = 13;
/** kâğıt mat, soğuk gri: eski beyaz zarf ekrandaki en parlak şeydi */
const MAIL_KEY: Record<string, string> = {
  P: '#aeb0bf',
  L: '#c1c3ce',
  s: '#888aa0',
  n: '#666780',
  k: '#262433',
  i: '#9a94a8',
  r: '#a83641',
  R: '#c74b54',
  w: '#e4e2da',
};
const mail = (rows: string[], y = 1, skew = 0) => layers(MAIL_W, MAIL_H, MAIL_KEY, [rows, 1, y, skew]);
const MAIL: Record<string, () => EnemyFrame> = {
  // kapak yukarıda: içi karanlık, gövde aşağıda
  mail_0: mail([
    '.......LL.......',
    '.....LLiiLL.....',
    '...LLiiiiiiLL...',
    '..LiiiiiiiiiiL..',
    '..kkkkkkkkkkkk..',
    '..PnkkkkkkkknP..',
    '..PPnkkkkkknPs..',
    '..PkwnnkknwkPs..',
    '..PkkPPnnPkkss..',
    '..PPPPPPPPPPss..',
    '..ssssssssssss..',
  ]),
  // kapak iner, iki ucu kanat gibi kalkar; gövde yükselir
  mail_1: mail([
    'LL............LL',
    'iLLLLLLLLLLLLLLi',
    '.iLLLLLLLLLLLLi.',
    '..nnLLLLLLLLnn..',
    '..PPnnLLLLnnPs..',
    '..PkwPnRrnwkPs..',
    '..PkkPPrrPkkss..',
    '..PPPPPPPPPPss..',
    '...sssssssssss..',
  ]),
  // süzülür: uçlar yana iner, gövde yavaşça alçalır
  mail_2: mail(
    [
      '..LLLLLLLLLLLL..',
      'LLLLLLLLLLLLLLLL',
      'iinnLLLLLLLLnnii',
      '..PPnnLLLLnnPs..',
      '..PkwPnRrnwkPs..',
      '..PkkPPrrPkkss..',
      '..PPPPPPPPPPss..',
      '...sssssssssss..',
    ],
    3,
  ),
  // kapak açılır, mektup fırlar
  mail_hit_0: mail([
    '.....wwwwww.....',
    '.L...wsswww...L.',
    '.iL..wwwwww..Li.',
    '..iL.wssssw.Li..',
    '..kkkwwwwwwkkk..',
    '..wwwnkkkknwww..',
    '..wkwPnnnnPwkw..',
    '..wwwPPPPPPwww..',
    '..PPPPkkkkPPss..',
    '..PPPPPPPPPPss..',
    '...sssssssssss..',
  ]),
  // buruşturulup atılmış kâğıt topu
  mail_death_0: mail(
    [
      '......LLL.P.....',
      '....LLLnPPPs....',
      '...LLLnPPPnPs...',
      '...LPnPPPnRrs...',
      '...PnLLPPsrrs...',
      '....PPLPnsss....',
      '.....sssss......',
    ],
    5,
  ),
};

// ---------- otomasyon botu ----------
export const BOT_W = 16,
  BOT_H = 12;
const BOT_KEY: Record<string, string> = {
  T: '#6f7d93',
  L: '#93a1b6',
  s: '#4d5869',
  v: '#1b2029',
  c: '#6fdcf2',
  C: '#3a94ad',
  a: '#f0963c',
  l: '#5a6578',
  f: '#3c4555',
  g: '#c98a3c',
  G: '#94622a',
  x: '#d8616a',
  o: '#8a8592',
};
const bot = (...L: Layer[]) => layers(BOT_W, BOT_H, BOT_KEY, ...L);
const BOT_BODY = [
    '.LLLLLLLL.',
    'LTTTTTTTTs',
    'LvvvvvvvvT',
    'TvvvvvvvvT',
    'TvvvvvvvvT',
    'TTTTTTTTTs',
    '.ssssssss.',
  ],
  BOT_EYE = ['cc..cc', 'cc..cc', 'CC..CC'],
  /** kıskaç: tek parça C; açık ve kapalı */
  CLAW = ['gggg', 'gG..', 'gG..', 'gG..', 'gggg'],
  SHUT = ['gggg', 'gG..', 'gggg'];
const BOT: Record<string, () => EnemyFrame> = {
  // ön ayak havada, gövde geri yatar, kıskaç açık
  bot_0: bot(
    [['aaa'], 3, 1],
    [BOT_BODY, 1, 2, -0.6],
    [BOT_EYE, 3, 4],
    [CLAW, 11, 3],
    [['.ll', 'fff'], 2, 9],
    [['lff'], 8, 9],
  ),
  // ön ayak basar, gövde öne çöker, kıskaç kapanır
  bot_1: bot(
    [['aaa'], 6, 1],
    [BOT_BODY, 1, 2, 0.6],
    [BOT_EYE, 3, 4],
    [SHUT, 11, 5],
    [['ffl'], 1, 9],
    [['ll.', 'fff'], 8, 9],
  ),
  bot_hit_0: bot(
    [['aaa'], 1, 1],
    [BOT_BODY, 1, 2, -0.6],
    [['x.x..x.x', '.x....x.', 'x.x..x.x'], 2, 4],
    [['gg.g', 'gG.g', 'gGGg', '.gg.'], 11, 1],
    [['ll...ll.', 'ff....ff'], 2, 9],
  ),
  // sırtüstü, ayaklar havada, pil bitmiş
  bot_death_0: bot(
    [['ff...ff.', '.l...l..', '.l...l..'], 2, 1],
    [
      ['.ssssssss.', 'TvvvvvvvvL', 'TvvvvvvvvL', 'TvvvvvvvvL', 'sTTTTTTTTL', 'sTTTTTTTTL', '.LLLLLLLL.'],
      1,
      4,
    ],
    [['CC..CC'], 3, 6],
    [['gggg', 'gG..'], 11, 9],
    [['.o', 'o.', '.o'], 12, 2],
  ),
};
export const SMALL_FRAMES: Record<string, () => EnemyFrame> = { ...MAIL, ...BOT };
