import { arc, bit, blot, dash, hsh, star, wave, wire, Pad, HOT, LIT, MAIN, DEEP, INK } from './brush-fx';
import type { Bit, Cell, Ramp } from './brush-fx';
import {
  bubble,
  clean,
  crack,
  cupRing,
  curl,
  cut,
  dots,
  fan,
  flatCard,
  mail,
  piece,
  splash,
  stroke,
} from './brush-forms';
import { ACC1, ACC2 } from './brush-forms';
import type { Stuff } from './brush-forms';
import { code, deskGround, fax, heart, rose, roseTail, shade, tea, trayArc, trayWake } from './brush-desk';
import type { DeskGround } from './brush-desk';

/**
 * Fırça efektlerinin kaydı: silah başına tek satır (`BRUSH`) ve o satırdan kare üreten şekiller. Yeni silah = tabloya
 * satır; yeni malzeme = `brush-forms.ts` `piece`'e biçim; yeni ana şerit = burada bir `*Jobs`.
 *
 * Kare adları: `blade` hilal + yıldız (yön, varyant, kare; yarıçapa bağlı) · `dash` avuç çıkışı (boy, yön, kavis,
 * kare) · `bits` parçacık (yön, tohum, kare) · `blot` zemin izi · `mini` çarpma yıldızı · `ring` halka (varyant, kare;
 * yarıçapa bağlı) · `mark` · `pop` sıçrama / balon (varyant, kare; yarıçapa bağlı) · `cut` kart kesiği · `fan` kart
 * yelpazesi · `tail` mermi izi · `mail` zarf · `curl` rüzgâr kıvrımı. Şimşek ve rüzgâr kurdelesi: `brush-line.ts`.
 */
export interface BrushSpec {
  ramp: Ramp;
  /**
   * ana şerit: `palm` hedefe avuç darbesi (hat + hilal), `hush` kahramandan açılan ses halkası, `latte` sıvı sıçraması,
   * `cards` kart kesiği, `talk` söz balonu patlaması, `bolt` zincir şimşek, `gale` rüzgâr kurdelesi, `fax` çevreye
   * sarılan faks kâğıdı, `code` geri sarılan kod blokları, `shade` kesik gölge, `rose` gül ve kurdele, `tea` buhar
   */
  shape:
    | 'palm'
    | 'hush'
    | 'latte'
    | 'cards'
    | 'talk'
    | 'bolt'
    | 'gale'
    | 'fax'
    | 'code'
    | 'shade'
    | 'rose'
    | 'tea';
  /** şerit sönerken dönüştüğü malzeme */
  particle: Stuff;
  /** zemin izi: `echo` şeklin son kareleri zemine iner, ötekiler ayrı çizim */
  ground: 'blot' | 'echo' | 'cup' | 'card' | 'dots' | 'crack' | DeskGround;
  /** art arda vuruşta sırayla dönen ayrı çizim sayısı */
  variants: number;
  /** malzemenin rampa dışı üç rengi (`ACC1`–`ACC3`: buz, kart yüzü, altın tik, yaprak) */
  accent?: readonly [string, string, string];
  /** evrim: daha zengin çizim, kendi dokusu */
  rich?: boolean;
}

/** sumi mürekkebi: krem çekirdek, bej kâğıt gövde, koyu mürekkep (Hayro'nun sarı kepçe uyarısından ayrı) */
const SUMI: Ramp = ['#fff9ee', '#f3dfb8', '#c79f6b', '#64492f', '#1d1a22'];
/** ses: beyaza yakın lila, mor-pembe gövde, gece moru */
const HUSH: Ramp = ['#fbf5ff', '#f2a7ff', '#b48cff', '#5c35aa', '#2a1a4e'];
/** soğuk latte: süt köpüğü, krem, karamel, kahve, espresso */
const LATTE: Ramp = ['#fffaf0', '#f6d6a4', '#c98748', '#7a4526', '#33190f'];
/** demleme: daha koyu kahve, kehribar dudak */
const BREW: Ramp = ['#fff6e2', '#f0b468', '#a85f2c', '#5c2f1c', '#26110c'];
const ICE = ['#f4fdff', '#bfe9fb', '#79b9e6'] as const;
/** grup mesajı: beyaz çekirdek, buz mavisi, mesaj mavisi, gece */
const CHAT: Ramp = ['#ffffff', '#b8ecff', '#3fa2ff', '#1f4fc4', '#101a48'];
/** lodos: köpük beyazı, turkuaz, deniz */
const WIND: Ramp = ['#ffffff', '#c4f8f0', '#5fd6d2', '#24808e', '#123845'];
const LEAVES = ['#ffd98a', '#d98f3a', '#8a4f22'] as const,
  PINE = ['#d6f59a', '#7dbb4c', '#2f6b38'] as const;
/** yaldız: kart kenarındaki varak; yüz kurumsal mavi */
const FOIL: Ramp = ['#fffdf2', '#ffe6a3', '#e0ac45', '#8a5c22', '#1b1a2c'];
/** altın kart: yüzü de altın */
const GOLD: Ramp = ['#fffbe0', '#ffdf70', '#f0ac2c', '#95581a', '#2b170c'];
const CARD = ['#dcebff', '#7fb0f5', '#3f6fd0'] as const;
/** söz: beyaz balon, nane, onay yeşili */
const TALK: Ramp = ['#ffffff', '#c8f7df', '#45c795', '#1c7a64', '#10302f'];
const TICK = ['#fff3b8', '#ffc93a', '#a86514'] as const;
/** faks kâğıdı: beyaz yüz, krem kıvrım, kahverengi baskı; tarama ışığı kehribar */
const FAX: Ramp = ['#ffffff', '#f3e6c6', '#cfb285', '#6f5a45', '#231f2b'];
const SCAN = ['#ffd873', '#f59a23', '#96571c'] as const;
/** kod: turkuaz gövde, gece mavisi; söz dizimi renkleri kehribar, mercan, mor */
const CODE: Ramp = ['#f6fffc', '#a5f3df', '#34b8a6', '#1c5f73', '#10223a'];
const SYNTAX = ['#ffd27a', '#ff9d5c', '#b58cff'] as const;
/** gölge: beyaz kenar, çelik grisi, gece */
const SHADE: Ramp = ['#ffffff', '#d3deee', '#8b9dbd', '#3d4a6b', '#12152a'];
/** gül: pembe-beyaz, gül pembesi, şarap (boss kırmızısından uzak); sap yeşili, altın kurdele */
const ROSE: Ramp = ['#fff5fb', '#ffc0de', '#ff6db2', '#b02d7e', '#451238'];
const SILK = ['#8fd67c', '#d79a35', '#ffe08f'] as const;
/** demli çay: tavşan kanı kehribar; buhar ve tepsi çeliği */
const TEA: Ramp = ['#fffaf0', '#ffd79c', '#ee8a3a', '#944a22', '#35170f'];
const STEAM = ['#ffffff', '#d6e8f2', '#8fa9bd'] as const;

export const BRUSH: Partial<Record<string, BrushSpec>> = {
  avuc: { ramp: SUMI, shape: 'palm', particle: 'ink', ground: 'blot', variants: 3 },
  tekders: { ramp: SUMI, shape: 'palm', particle: 'ink', ground: 'blot', variants: 3 },
  sessiz: { ramp: HUSH, shape: 'hush', particle: 'sound', ground: 'echo', variants: 3 },
  dnd: { ramp: HUSH, shape: 'hush', particle: 'sound', ground: 'echo', variants: 3 },
  latte: { ramp: LATTE, shape: 'latte', particle: 'latte', ground: 'cup', variants: 3, accent: ICE },
  venti: {
    ramp: BREW,
    shape: 'latte',
    particle: 'latte',
    ground: 'cup',
    variants: 3,
    accent: ICE,
    rich: true,
  },
  grup: { ramp: CHAT, shape: 'bolt', particle: 'mail', ground: 'crack', variants: 2 },
  herkese: { ramp: CHAT, shape: 'bolt', particle: 'mail', ground: 'crack', variants: 2, rich: true },
  lodos: { ramp: WIND, shape: 'gale', particle: 'leaf', ground: 'echo', variants: 3, accent: LEAVES },
  poyraz: {
    ramp: WIND,
    shape: 'gale',
    particle: 'leaf',
    ground: 'echo',
    variants: 3,
    accent: PINE,
    rich: true,
  },
  kartvizit: { ramp: FOIL, shape: 'cards', particle: 'card', ground: 'card', variants: 3, accent: CARD },
  altinkv: { ramp: GOLD, shape: 'cards', particle: 'card', ground: 'card', variants: 3, rich: true },
  hallederiz: { ramp: TALK, shape: 'talk', particle: 'talk', ground: 'dots', variants: 2 },
  hallettik: {
    ramp: TALK,
    shape: 'talk',
    particle: 'talk',
    ground: 'dots',
    variants: 2,
    accent: TICK,
    rich: true,
  },
  faks: { ramp: FAX, shape: 'fax', particle: 'paper', ground: 'scrap', variants: 3, accent: SCAN },
  telgraf: {
    ramp: FAX,
    shape: 'fax',
    particle: 'paper',
    ground: 'scrap',
    variants: 2,
    accent: SCAN,
    rich: true,
  },
  legacy: { ramp: CODE, shape: 'code', particle: 'code', ground: 'blocks', variants: 3, accent: SYNTAX },
  monolit: {
    ramp: CODE,
    shape: 'code',
    particle: 'code',
    ground: 'blocks',
    variants: 3,
    accent: SYNTAX,
    rich: true,
  },
  kopya: { ramp: SHADE, shape: 'shade', particle: 'shade', ground: 'slit', variants: 3 },
  ajans: { ramp: SHADE, shape: 'shade', particle: 'shade', ground: 'slit', variants: 3, rich: true },
  gul: { ramp: ROSE, shape: 'rose', particle: 'petal', ground: 'petals', variants: 3, accent: SILK },
  buket: {
    ramp: ROSE,
    shape: 'rose',
    particle: 'petal',
    ground: 'petals',
    variants: 3,
    accent: SILK,
    rich: true,
  },
  tepsitur: { ramp: TEA, shape: 'tea', particle: 'tea', ground: 'saucer', variants: 3, accent: STEAM },
  cayocagi: {
    ramp: TEA,
    shape: 'tea',
    particle: 'tea',
    ground: 'saucer',
    variants: 3,
    accent: STEAM,
    rich: true,
  },
};

// ---------- zaman: karelerin bittiği an (sn, simülasyon saati)
/** avuç: hazırlık → PATLAMA → renk → gövde incelir → çekirdek → teller */
export const PALM_T = [0.033, 0.083, 0.133, 0.183, 0.24, 0.3] as const;
/** halka: hazırlık → PATLAMA → renk → dikenler iner → sakin çizgi → zeminde iz (son üç kare) */
export const HUSH_T = [0.035, 0.085, 0.135, 0.19, 0.25, 0.32, 0.42, 0.54] as const;
/** halkanın zemine indiği kare */
export const HUSH_LOW = 5;
/** parçacık kareleri patlamayla başlar, `BITS_DT` arayla */
export const BITS_T0 = PALM_T[0],
  BITS_DT = 0.05,
  BITS_N = 9;
/** leke: iner, kurur */
export const BLOT_T = [0.2, 0.36, 0.5, 0.62] as const;
export const MARK_T = [0.09, 0.16, 0.23, 0.5] as const;
/** sıvı sıçraması ve söz balonu: hazırlık → PATLAMA → içi boşalır → kopar → damlalar */
export const POP_T = [0.033, 0.083, 0.14, 0.2, 0.27, 0.36] as const;
/** yere konan sözün onay mührü (Mülakat Günü): hazırlık → PATLAMA → zeminde yaylar kopar, mühür kurur */
export const SEAL_T = [0.033, 0.083, 0.14, 0.2, 0.27, 0.36] as const,
  /** yayların zemine indiği kare: kalabalık örtülmez */
  SEAL_LOW = 2;
/** kart kesiği, zarf, kıvrım */
export const CUT_T = [0.04, 0.085, 0.15, 0.22] as const;
/** kart yelpazesi (atışta, elde) */
export const FAN_T = [0.04, 0.09, 0.15, 0.21, 0.28] as const;

/** `t` anındaki kare; bittiyse −1. */
export const frameAt = (T: readonly number[], t: number): number => {
  for (let i = 0; i < T.length; i++) if (t < T[i]) return i;
  return -1;
};

/** Yön adımı: 15° (yalnız sağ yarı üretilir, sol yarı aynalanır; dönen doku yok, piksel ızgarası bozulmaz). */
export const DIRS = 13;
const STEP = Math.PI / 12;
/** Açı → sağ yarıdaki yön indisi (0 yukarı … 12 aşağı) ve aynalama. */
export function dirOf(a: number): { i: number; flip: boolean } {
  const flip = Math.cos(a) < 0,
    b = Math.atan2(Math.sin(a), Math.abs(Math.cos(a)));
  return { i: Math.max(0, Math.min(DIRS - 1, Math.round(b / STEP) + 6)), flip };
}
export const dirAng = (i: number) => (i - 6) * STEP;
/** Çıkış darbesinin boyları (px); hedef yakınsa hiç çizilmez. */
export const DASH_L = [34, 74] as const;
export const dashLen = (d: number): number => (d < 26 ? -1 : d < 66 ? 0 : 1);

export type Job = readonly [name: string, make: () => Cell];

/** Hilal + yıldız: hedefin çevresinde, dış kenarı `R` (sıçrama yarıçapı). */
export function bladeCell(R: number, dir: number, v: number, f: number): Cell {
  const p = new Pad(Math.ceil(R) + 2),
    a = dirAng(dir),
    seed = 11 + v * 31 + dir,
    w = Math.min(18, 3.5 + R * 0.46),
    b = { seed, tail: 0.55, dry: 0.6, core: 0.27 };
  if (f === 0) {
    star(p, R * 0.5, 7, a, seed, 0, 0.9);
    return p.cell();
  }
  const wear = [0, 0, 0.04, 0.3, 0.56, 0.8][f],
    heat = [0, 0.5, 0.06, -0.06, -0.12, -0.2][f],
    r = f === 1 ? R * 0.94 : R - 2;
  if (v === 2) {
    // yukarıdan: üst üste iki hilal, içteki önce söner
    arc(
      p,
      {
        ...b,
        tail: 0.25,
        R: r * 0.6,
        w: w * 0.62,
        from: a - 1.15,
        sweep: 2.3,
        wear: Math.min(1, wear * 1.5),
        heat: heat - 0.1,
      },
      true,
    );
    arc(
      p,
      { ...b, tail: 0.3, seed: seed + 5, R: r, w: w * 0.95, from: a - 1.45, sweep: 2.9, wear, heat },
      true,
    );
  } else {
    const s = v ? -1 : 1;
    arc(p, { ...b, R: r, w, from: a - s * 2.35, sweep: s * 3.75, wear, heat });
  }
  if (f >= 2) wire(p, R, a - 1.75, 3.5, f < 4 ? LIT : MAIN, [0, 0, 0.95, 0.72, 0.42, 0.18][f], seed + 2);
  if (f <= 3)
    star(
      p,
      R * (f === 1 ? 1 : f === 2 ? 0.92 : 0.8),
      11,
      a,
      seed,
      f === 1 ? 0 : f === 2 ? 0.5 : 0.8,
      f === 1 ? 0.75 : 0.4,
      0.66,
    );
  return p.cell();
}
/** Avuçtan hedefe fırça darbesi (baş çapada). */
export function dashCell(li: number, dir: number, bow: number, f: number): Cell {
  const L = DASH_L[li],
    p = new Pad(L + 8);
  dash(p, {
    L,
    w: li ? 18 : 13,
    dir: dirAng(dir),
    bow: (bow ? -1 : 1) * L * 0.07,
    seed: 101 + dir * 3 + bow * 17 + li,
    tail: 0.8,
    dry: 0.8,
    core: 0.4,
    a: [0, 0, 0.12, 0.34, 0.5][f],
    b: [0.62, 1, 1, 1, 1][f],
    wear: [0, 0, 0.08, 0.38, 0.7][f],
    heat: [0.2, 0.5, 0, -0.08, -0.15][f],
  });
  return p.cell();
}
export const DASH_N = 5;

/** Vuruş parçacıkları: yöne savrulan damla ve kopuk fırça telleri. */
export function bitsCell(m: Stuff, dir: number, seed: number, f: number): Cell {
  if (m !== 'ink' && m !== 'sound') return flyCell(m, dir, seed, f);
  const p = new Pad(66),
    a0 = dirAng(dir * 3),
    t = f * BITS_DT + 0.012;
  for (let i = 0; i < 11; i++) {
    const s = 400 + seed * 50 + dir,
      a = a0 + (hsh(s, i) - 0.5) * 1.9,
      v = 110 + 230 * hsh(s + 1, i),
      b: Bit = {
        x: Math.cos(a) * 5,
        y: Math.sin(a) * 5,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 25,
        life: 0.24 + 0.24 * hsh(s + 2, i),
        k: hsh(s + 3, i),
      };
    bit(p, m, b, t, 170);
  }
  return p.cell();
}
/** Malzemenin uçuşu: adet, hız, yayılma, yer çekimi. `aim` yöne uçar, yoksa çevreye saçılıp yukarı sıçrar. */
const FLY = {
  latte: { n: 8, v: [70, 190], up: 85, g: 330, aim: false },
  talk: { n: 7, v: [90, 190], up: 40, g: 120, aim: false },
  mail: { n: 6, v: [120, 300], up: 20, g: 60, aim: false },
  card: { n: 3, v: [150, 280], up: 50, g: 240, aim: true },
  leaf: { n: 7, v: [200, 420], up: 6, g: 26, aim: true },
  paper: { n: 7, v: [90, 210], up: 45, g: 90, aim: false },
  code: { n: 8, v: [110, 230], up: 0, g: 0, aim: false },
  shade: { n: 7, v: [120, 300], up: 10, g: 40, aim: false },
  petal: { n: 7, v: [60, 170], up: 50, g: 130, aim: false },
  tea: { n: 7, v: [70, 170], up: 80, g: 340, aim: false },
} as const;
function flyCell(m: Exclude<Stuff, 'ink' | 'sound'>, dir: number, seed: number, f: number): Cell {
  const F = FLY[m],
    p = new Pad(m === 'leaf' ? 120 : 70),
    t = f * BITS_DT + 0.012,
    s = 1400 + seed * 50 + dir;
  for (let i = 0; i < F.n; i++) {
    const a = F.aim
        ? dirAng(dir * 3) + (hsh(s, i) - 0.5) * (m === 'leaf' ? 0.34 : 1.5)
        : ((i + hsh(s, i) * 0.8) / F.n) * Math.PI * 2 + seed,
      v = F.v[0] + (F.v[1] - F.v[0]) * hsh(s + 1, i),
      r = m === 'leaf' ? 18 + 34 * hsh(s + 4, i) : m === 'paper' ? 24 + 8 * hsh(s + 4, i) : 5;
    const b: Bit = {
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v * (F.aim ? 1 : 0.7) - F.up * (0.6 + 0.8 * hsh(s + 5, i)),
      life: (m === 'leaf' ? 0.3 : 0.24) + 0.2 * hsh(s + 2, i),
      k: hsh(s + 3, i),
    };
    piece(p, m, b, t, F.g, i);
  }
  return p.cell();
}
/** Çarpma yıldızı (uçan düşman birine değince): küçük, üç kare. */
export const MINI_T = [0.05, 0.1, 0.16] as const;
export function miniCell(v: number, f: number): Cell {
  const p = new Pad(12);
  star(p, 11, 9, v * 0.9, 300 + v * 13, [0, 0.45, 0.75][f], [0.8, 0.4, 0.2][f]);
  return p.cell();
}
/** Zemin izi: malzemeye göre leke, bardak dibi, düşen kart, üç nokta, çatlak. */
export const blotCell = (seed: number, f: number, g: BrushSpec['ground'] = 'blot'): Cell => {
  const p = new Pad(26),
    eat = [0, 0.35, 0.62, 0.86][f];
  if (g === 'cup') cupRing(p, 13 + seed, 720 + seed * 9, eat);
  else if (g === 'card') flatCard(p, 740 + seed, eat);
  else if (g === 'dots') dots(p, f);
  else if (g === 'crack') crack(p, 760 + seed * 9, f);
  else if (g !== 'blot' && g !== 'echo') deskGround(p, g, seed, eat);
  else blot(p, 19 + seed * 2, 8, 700 + seed * 9, eat);
  return p.cell();
};
/** Sıçrama / balon: hedefte patlar, dış kenarı tam `R` (hasar yarıçapı). */
export function popCell(s: BrushSpec, R: number, v: number, f: number): Cell {
  const p = new Pad(Math.ceil(R) + 2),
    seed = 1100 + v * 37;
  if (s.shape === 'fax') fax(p, R, v, f, !!s.rich);
  else if (s.shape === 'code') code(p, R, v, f, !!s.rich);
  else if (s.shape === 'shade') shade(p, R, v, f, !!s.rich);
  else if (s.shape === 'talk') {
    bubble(
      p,
      R,
      seed,
      [0.55, 0.88, 0.9, 1, 1, 1][f],
      [0, 0, R * 0.26, R * 0.17, R * 0.13, 2.4][f],
      [1, 1, 1, 0.8, 0.5, 0.24][f],
      f < 2 ? 0.4 : 0,
    );
    // onay darbesi: tek hamlede çekilir, balondan uzun yaşar
    const k = R * (s.rich ? 0.62 : 0.56);
    if (f)
      stroke(
        p,
        [
          [-k * 0.72, -k * 0.02],
          [-k * 0.16, k * 0.5],
          [k * 0.86, -k * 0.66],
        ],
        Math.max(4, R * 0.2),
        0,
        [0, 0.55, 1, 1, 1, 1][f],
        s.rich ? [6, 7, INK] : [MAIN, DEEP, INK],
        seed,
        [0, 0, 0, 0, 0.35, 0.8][f],
      );
  } else {
    splash(p, R, seed, {
      size: [0.6, 1, 1, 1, 1, 1][f],
      hole: [0, 0, 0.26, 0.5, 0.7, 0.86][f],
      neck: [0, 0, 0, 0.35, 0.75, 1][f],
      tear: [0, 0, 0, 0.12, 0.34, 0.6][f],
      heat: [0.42, 0.3, 0.02, -0.04, -0.1, -0.18][f],
    });
    clean(p, 7);
    edge(p);
  }
  p.clip(R + 0.5);
  return p.cell();
}
/** zincir kuşağının boyu: patlama kuşak büyüdükçe küçülür (hasar yarıçapı aynı kalır) */
export const SEAL_GEN = [1, 0.66, 0.44] as const;
/** Sözün patlaması: dış kenarı tam `R` × kuşak payı; ilk iki kare yıldız, sonra dört fırça yayı (zeminde). */
export function sealCell(R: number, gen: number, f: number): Cell {
  const S = R * SEAL_GEN[gen],
    p = new Pad(Math.ceil(S) + 2),
    seed = 1700 + gen * 29;
  if (f === 0) star(p, S * 0.4, 7, -0.6, seed, 0, 0.8);
  else if (f === 1) star(p, S, 12, -0.6, seed, 0.46, 0.7);
  if (f) {
    // dört yay: arası açık, kalabalık görünür
    const n = 4,
      wear = [0, 0, 0.08, 0.3, 0.55, 0.8][f],
      r = f === 1 ? S * 0.92 : S;
    for (let i = 0; i < n; i++)
      arc(
        p,
        {
          seed: seed + i * 3,
          tail: 0.16,
          dry: 0.34,
          core: 0.3,
          R: r,
          w: Math.max(2.6, S * 0.1) * (f === 1 ? 1.4 : 1),
          from: ((i + 0.1 + hsh(seed, i) * 0.2) / n) * Math.PI * 2 + 0.3,
          sweep: ((Math.PI * 2) / n) * (0.7 - wear * 0.3),
          wear,
          heat: [0, 0.5, 0.08, -0.06, -0.14, -0.24][f],
        },
        true,
      );
  }
  clean(p, 3);
  p.clip(S + 0.5);
  return p.cell();
}
/** mührün yarı eni (px): temel silah, sonra evrimin kuşakları */
const STAMP_W = { base: [11], rich: [10, 7.5, 5.5] };
/**
 * Onay mührü: eğik basılmış lastik damga çerçevesi, içinden taşan fırça tik (dolu rozet değil: sosyal medya onay
 * rozetini çağrıştırmasın, içi açık kalsın). Son kuşakta yalnız tik. `f` 1 iri basılır, 2–3 oturur, ≥ 4 kurur.
 */
export function stampCell(rich: boolean, gen: number, f: number): Cell {
  const big = f === 1 ? 1.22 : 1,
    W = (rich ? STAMP_W.rich : STAMP_W.base)[gen] * big,
    H = W * 0.7,
    p = new Pad(20),
    dry = [0, 0, 0, 0.1, 0.42, 0.74][f],
    ux = Math.cos(-0.2),
    uy = Math.sin(-0.2);
  if (gen < 2) {
    const side = (x: number, y: number) =>
        Math.max(Math.abs(x * ux + y * uy) - W, Math.abs(-x * uy + y * ux) - H),
      T = gen ? 1.5 : 2;
    p.fill((x, y) => {
      const d = side(x, y);
      if (d > 1 || d < -T - 1) return 0;
      if (hsh(1801 + gen, (x + 24) >> 1, (y + 24) >> 1) < dry) return 0;
      if (d > 0 || d < -T) return dry > 0.4 ? 0 : INK;
      return f === 1 ? HOT : x + y < 0 ? LIT : MAIN;
    });
  }
  const k = W * 0.95;
  stroke(
    p,
    [
      [-k * 0.62, -k * 0.02],
      [-k * 0.14, k * 0.44],
      [k * 0.84, -k * 0.66],
    ],
    Math.max(2.6, W * 0.38),
    0,
    1,
    [rich ? ACC1 : HOT, rich ? ACC2 : LIT, INK],
    1811,
    dry * 0.9,
  );
  return p.cell();
}
/** Sağ alt kenara koyu kontur (şeklin içinden): açık zeminde de okunur, sınır büyümez. */
function edge(p: Pad) {
  const { n, d } = p,
    s = d.slice();
  for (let i = n; i < d.length - n; i++) if (s[i] && (!s[i + n] || !s[i + 1])) d[i] = INK;
}
export function cutCell(
  dir: number,
  v: number,
  f: number,
  rich: boolean,
  shape: BrushSpec['shape'] = 'cards',
): Cell {
  const p = new Pad(56);
  if (shape === 'rose') rose(p, dirAng(dir), v, f, rich);
  else if (shape === 'tea') tea(p, dirAng(dir), v, f, rich);
  else cut(p, dirAng(dir), 1200 + v * 19, f, rich);
  return p.cell();
}
/** Bardağın arkasındaki yay: 10° adım, bardak çapada. */
export const ARCS = 36;
export function arcCell(i: number, k: number, rich: boolean): Cell {
  const p = new Pad(48);
  trayArc(p, (i / ARCS) * Math.PI * 2, 34, k, rich);
  return p.cell();
}
export function wakeCell(dir: number, k: number, rich: boolean): Cell {
  const p = new Pad(62);
  trayWake(p, dirAng(dir), k, rich);
  return p.cell();
}
export function heartCell(f: number): Cell {
  const p = new Pad(7);
  heart(p, f);
  return p.cell();
}
export function fanCell(dir: number, f: number, rich: boolean): Cell {
  const p = new Pad(48);
  fan(p, dirAng(dir), [0.25, 1, 1.06, 1.1, 1.1][f], [0, 0, 0.12, 0.45, 0.85][f], f === 1, rich);
  return p.cell();
}
/** Mermi izi: kartın arkasında ince varak çizgisi (baş çapada). */
export function tailCell(dir: number, k: number, rich: boolean, silk = false): Cell {
  const L = rich ? 26 : 19,
    p = new Pad(L + 8);
  if (silk) {
    roseTail(p, dirAng(dir), k, rich);
    return p.cell();
  }
  dash(p, {
    L,
    w: rich ? 7 : 5,
    dir: dirAng(dir),
    bow: (k ? -1 : 1) * 1.5,
    seed: 1300 + dir + k * 7,
    tail: 0.8,
    dry: 0.7,
    core: 0.4,
    a: 0.05,
    b: 1,
    wear: 0.12 + k * 0.16,
    heat: 0,
  });
  return p.cell();
}
/** Süt izi: havada asılı kalan damlalar, geriye doğru küçülür. */
export function dropCell(k: number): Cell {
  const p = new Pad(5),
    r = [2.4, 1.7, 1.2, 0.8][k];
  p.fill((x, y) => {
    const q = Math.hypot(x, y);
    return q > r + 0.9 ? 0 : q > r ? (x + y > 0 ? DEEP : LIT) : x + y < 0 ? HOT : LIT;
  });
  return p.cell();
}
export function mailCell(v: number, f: number, last: boolean, rich: boolean): Cell {
  const p = new Pad(26);
  mail(p, v, f, last, rich);
  return p.cell();
}
export function curlCell(v: number, f: number): Cell {
  const p = new Pad(14);
  if (f === 0) star(p, 10, 8, v ? 0.4 : -0.4, 1500 + v, 0.2, 0.6);
  else curl(p, v, f - 1);
  return p.cell();
}

/**
 * Halka: dış kenarı tam `R`, iç halka önce söner. Malzeme `sound`: kenarda dikenli ses dalgası sakin çizgiye iner,
 * kırılan çubuklar düşer; `ink`: tek fırçada çekilmiş mürekkep halkası, kenarda düz tel.
 */
export function ringCell(R: number, v: number, f: number, m: Stuff = 'sound'): Cell {
  const p = new Pad(Math.ceil(R) + 1),
    s = v % 2 ? -1 : 1,
    seed = 900 + v * 41,
    a0 = 0.6 + v * 2.1,
    W = Math.min(24, 7 + R * 0.15),
    wear = [0, 0, 0.1, 0.32, 0.56, 0.8, 1, 1][f],
    heat = [0.1, 0.5, 0, -0.05, -0.1, -0.2, 0, 0][f],
    b = { seed, tail: 0.55, dry: 0.75, core: 0.24 },
    k1 = [0.58, 0.88, 0.89, 0.91, 0.93, 0.95, 1, 1][f],
    k2 = [0, 0.58, 0.64, 0.69, 0.73, 0, 0, 0][f];
  // iç halka: dıştakinin tersine döner, önce o susar
  if (k2)
    arc(p, {
      ...b,
      seed: seed + 3,
      R: R * k2,
      w: W * 0.62,
      from: a0 + 2.6,
      sweep: -s * 4.3,
      wear: Math.min(1, wear * 1.6),
      heat: heat - 0.08,
    });
  if (wear < 1) arc(p, { ...b, R: R * k1, w: W, from: a0, sweep: s * 5.5, wear, heat });
  const amp = [0, 0.3, 0.26, 0.14, 0.055, 0, 0, 0][f] * R;
  if (m === 'ink') {
    if (f >= 2)
      wire(
        p,
        R - 0.5,
        0,
        Math.PI * 2,
        f < 4 ? LIT : f < 6 ? MAIN : DEEP,
        [1, 1, 0.95, 0.75, 0.5, 0.35, 0.2, 0.1][f],
        seed + f,
      );
  } else if (f === 0) wave(p, R * 0.66, R * 0.16, LIT, HOT, seed);
  else if (f <= 4) wave(p, R, Math.min(24, amp), f < 3 ? HOT : LIT, f < 3 ? LIT : MAIN, seed);
  else
    wire(p, R - 0.5, 0, Math.PI * 2, f === 5 ? LIT : f === 6 ? MAIN : DEEP, [1, 0.62, 0.3][f - 5], seed + f);
  // kırılıp düşen ses çubukları
  if (f >= 3 && m === 'sound') {
    const n = Math.round(R * 0.3),
      t = HUSH_T[f - 1] - HUSH_T[1] + 0.02;
    for (let i = 0; i < n; i++) {
      const a = ((i + hsh(seed + 50, i)) / n) * Math.PI * 2,
        r = R * (0.74 + 0.16 * hsh(seed + 51, i)),
        x = Math.cos(a) * r,
        y = Math.sin(a) * r,
        q: Bit = {
          x,
          y,
          vx: Math.cos(a) * 26,
          vy: Math.sin(a) * 18 - 34,
          life: 0.32 + 0.26 * hsh(seed + 52, i),
          k: hsh(seed + 53, i),
        };
      if (Math.hypot(x, y) < R - 6) bit(p, 'sound', q, t, 210);
    }
  }
  // sınır tam R: düşen çubuk ya da yuvarlama dışarı taşmasın
  p.clip(R + 0.5);
  return p.cell();
}
/** Yakalanan düşmanın üstünde: üç ses çubuğu düz çizgiye iner (yazı yok). */
export function markCell(f: number): Cell {
  const p = new Pad(9),
    H = [
      [2, 4, 3],
      [1, 2, 1],
    ][f];
  const put = (c: (x: number, y: number) => void) => {
    if (H) H.forEach((h, i) => [0, 1].forEach((k) => range(h * 2).forEach((y) => c(i * 3 - 4 + k, y - h))));
    else range(9 - (f - 2) * 4).forEach((x) => c(x - 4 + (f - 2) * 2, -1));
  };
  put((x, y) => [-1, 0, 1].forEach((a) => [-1, 0, 1].forEach((b) => p.set(x + a, y + b, INK))));
  put((x, y) => p.set(x, y, f === 0 ? HOT : f < 3 ? LIT : MAIN));
  return p.cell();
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Yarıçapa bağlı kare takımı: `blade` hilal, `ring` halka, `pop` sıçrama / balon, `seal` söz mührü. */
export type Radial = 'blade' | 'ring' | 'pop' | 'seal';
const RADIAL: Partial<Record<BrushSpec['shape'], Radial>> = {
  palm: 'blade',
  hush: 'ring',
  latte: 'pop',
  talk: 'pop',
  fax: 'pop',
  code: 'pop',
  shade: 'pop',
};
export const radialOf = (s: BrushSpec): Radial | undefined => RADIAL[s.shape];
export function radialJobs(s: BrushSpec, kind: Radial, R: number): Job[] {
  if (kind === 'ring')
    return range(ringVariants(R)).flatMap((v) =>
      HUSH_T.map((_, f): Job => [`ring_${v}_${f}`, () => ringCell(R, v, f, s.particle)]),
    );
  if (kind === 'seal')
    return range(sealGens(s)).flatMap((g) =>
      SEAL_T.map((_, f): Job => [`seal_${g}_${f}`, () => sealCell(R, g, f)]),
    );
  if (kind === 'pop')
    return range(popVariants(s, R)).flatMap((v) =>
      POP_T.map((_, f): Job => [`pop_${v}_${f}`, () => popCell(s, R, v, f)]),
    );
  return range(DIRS).flatMap((d) =>
    range(s.variants).flatMap((v) =>
      PALM_T.map((_, f): Job => [`blade_${d}_${v}_${f}`, () => bladeCell(R, d, v, f)]),
    ),
  );
}
/** Mührün kuşak sayısı: zincir yalnız evrimde. */
export const sealGens = (s: BrushSpec) => (s.rich ? SEAL_GEN.length : 1);
/** Büyük alanda (evrim, alan kartları) tek çizim: doku büyümesin. */
export const popVariants = (s: BrushSpec, R: number) => (R > 84 ? 1 : s.variants);
/** Büyük halkada (evrim, alan kartları) çizim sayısı azalır: doku büyümesin; aynalama yine iki katına çıkarır. */
export const ringVariants = (R: number) => (R > 84 ? 1 : 2);

/** Parçacığın yön sayısı: yöne uçan malzeme 5 (30°), çevreye saçılan 1. */
export const bitDirs = (m: Stuff) => (m === 'ink' || m === 'card' || m === 'leaf' ? 5 : 1);
const bits = (s: BrushSpec, seeds: number): Job[] =>
  range(bitDirs(s.particle)).flatMap((d) =>
    range(seeds).flatMap((k) =>
      range(BITS_N).map((f): Job => [`bits_${d}_${k}_${f}`, () => bitsCell(s.particle, d, k, f)]),
    ),
  );
const ground = (s: BrushSpec, n: number): Job[] =>
  range(n).flatMap((k) => BLOT_T.map((_, f): Job => [`blot_${k}_${f}`, () => blotCell(k, f, s.ground)]));

/** Yarıçaptan bağımsız kareler (run başında bir kez). */
export function fixedJobs(s: BrushSpec): Job[] {
  const rich = !!s.rich;
  switch (s.shape) {
    case 'hush':
      return MARK_T.map((_, f): Job => [`mark_${f}`, () => markCell(f)]);
    case 'latte':
      return [...bits(s, 2), ...ground(s, 3), ...range(4).map((k): Job => [`drop_${k}`, () => dropCell(k)])];
    case 'talk':
      return [
        ...bits(s, 2),
        ...ground(s, 1),
        ...range(sealGens(s)).flatMap((g) =>
          SEAL_T.slice(1).map((_, i): Job => [`stamp_${g}_${i + 1}`, () => stampCell(rich, g, i + 1)]),
        ),
      ];
    case 'fax':
    case 'code':
    case 'shade':
      return [...bits(s, 2), ...ground(s, 3)];
    case 'rose':
      return [
        ...range(DIRS).flatMap((d) => [
          ...range(s.variants).flatMap((v) =>
            CUT_T.map((_, f): Job => [`cut_${d}_${v}_${f}`, () => cutCell(d, v, f, rich, s.shape)]),
          ),
          ...range(2).map((k): Job => [`tail_${d}_${k}`, () => tailCell(d, k, rich, true)]),
        ]),
        ...MARK_T.map((_, f): Job => [`mark_${f}`, () => heartCell(f)]),
        ...bits(s, 2),
        ...ground(s, 3),
      ];
    case 'tea':
      return [
        ...range(DIRS)
          .filter((d) => d % 3 === 0)
          .flatMap((d) =>
            range(s.variants).flatMap((v) =>
              CUT_T.map((_, f): Job => [`cut_${d}_${v}_${f}`, () => cutCell(d, v, f, rich, s.shape)]),
            ),
          ),
        ...range(ARCS).flatMap((i) => range(2).map((k): Job => [`arc_${i}_${k}`, () => arcCell(i, k, rich)])),
        ...range(DIRS).flatMap((d) =>
          range(3).map((k): Job => [`wake_${d}_${k}`, () => wakeCell(d, k, rich)]),
        ),
        ...bits(s, 2),
        ...ground(s, 3),
      ];
    case 'cards':
      return [
        ...range(DIRS).flatMap((d) => [
          ...range(s.variants).flatMap((v) =>
            CUT_T.map((_, f): Job => [`cut_${d}_${v}_${f}`, () => cutCell(d, v, f, rich)]),
          ),
          ...FAN_T.map((_, f): Job => [`fan_${d}_${f}`, () => fanCell(d, f, rich)]),
          ...range(2).map((k): Job => [`tail_${d}_${k}`, () => tailCell(d, k, rich)]),
        ]),
        ...bits(s, 2),
        ...ground(s, 3),
      ];
    case 'bolt':
      return [
        ...range(2).flatMap((v) =>
          range(2).flatMap((l) =>
            CUT_T.map((_, f): Job => [`mail_${v}_${l}_${f}`, () => mailCell(v, f, !!l, rich)]),
          ),
        ),
        ...bits(s, 2),
        ...ground(s, 3),
      ];
    case 'gale':
      return [
        ...range(2).flatMap((v) => CUT_T.map((_, f): Job => [`curl_${v}_${f}`, () => curlCell(v, f)])),
        ...bits(s, 3),
      ];
  }
  return [
    ...range(DASH_L.length).flatMap((l) =>
      range(DIRS).flatMap((d) =>
        range(2).flatMap((b) =>
          range(DASH_N).map((f): Job => [`dash_${l}_${d}_${b}_${f}`, () => dashCell(l, d, b, f)]),
        ),
      ),
    ),
    ...bits(s, 2),
    ...range(2).flatMap((v) => MINI_T.map((_, f): Job => [`mini_${v}_${f}`, () => miniCell(v, f)])),
    ...ground(s, 3),
  ];
}
