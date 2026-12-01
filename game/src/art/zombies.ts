/**
 * Zombileşmiş beyaz yakalılar: sprite motorundaki zombie() çiziminin (legacy/sprite-engine/index.html) parametrik
 * TypeScript sürümü. Aynı 40×34 kare, aynı oranlar, aynı yürüme tablosu ve ölüm türetmesi; ama beden, kıyafet,
 * saç, yüz ve eldeki eşya kişiden kişiye değişir (Cenk: "zombiler aynı tip olmasın").
 */
const BW = 40,
  BH = 34;
export const OL = '#1a1420';

class Buf {
  p: (string | null)[];
  ox = 4;
  oy = 1;
  constructor(
    public w = BW,
    public h = BH,
  ) {
    this.p = new Array(w * h).fill(null);
  }
  s(x: number, y: number, c: string) {
    x = Math.round(x + this.ox);
    y = Math.round(y + this.oy);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.p[y * this.w + x] = c;
  }
  r(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.s(x + i, y + j, c);
  }
  outline(c: string) {
    const q = this.p.slice(),
      { w, h } = this;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (q[y * w + x]) continue;
        if (
          (x > 0 && q[y * w + x - 1]) ||
          (x < w - 1 && q[y * w + x + 1]) ||
          (y > 0 && q[(y - 1) * w + x]) ||
          (y < h - 1 && q[(y + 1) * w + x])
        )
          this.p[y * w + x] = c;
      }
    return this;
  }
}
const line = (b: Buf, x0: number, y0: number, x1: number, y1: number, c: string, t = 1) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  for (let i = 0; i <= n; i++)
    b.r(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), t, t, c);
};
const blob = (b: Buf, x: number, y: number, w: number, h: number, c: string) => {
  b.r(x + 1, y, w - 2, h, c);
  b.r(x, y + 1, w, h - 2, c);
};
const leg = (
  b: Buf,
  x: number,
  y: number,
  lift: number,
  col: string,
  shoe: string,
  sole: string,
  len = 6,
) => {
  const h = len - lift;
  b.r(x, y, 3, h, col);
  b.r(x, y + h, 4, 1, shoe);
  b.r(x, y + h + 1, 4, 1, sole);
};

/** zombi ten tonları */
const SKINS = {
  green: { z: '#9fbc87', s: '#7b986a', bag: '#6c8a5d' },
  gray: { z: '#a9b3a0', s: '#86907e', bag: '#6f7868' },
  teal: { z: '#8fbfae', s: '#6c9b8a', bag: '#5a8576' },
};
export interface Look {
  id: string;
  skin?: keyof typeof SKINS;
  body?: 'slim' | 'normal' | 'wide';
  top: 'suit' | 'blouse' | 'hoodie' | 'cardigan' | 'polo' | 'vest';
  /** üst [ana, gölge] */
  col: [string, string];
  /** gömlek / iç (takım, hırka, yelek altında) */
  shirt?: string;
  tie?: string;
  bottom?: 'pants' | 'skirt';
  /** alt [ana, gölge] */
  leg?: [string, string];
  hair: 'short' | 'side' | 'bald' | 'long' | 'bun' | 'pony' | 'bob' | 'curly';
  hairC: string;
  /** boyalı saçın koyu dipleri (üst sıra) */
  hairRoot?: string;
  /** başa takılmış güneş gözlüğü */
  shades?: boolean;
  hold?: 'cup' | 'phone' | 'folder' | 'laptop';
  glasses?: boolean;
  headset?: boolean;
  must?: boolean;
  beard?: boolean;
  /** yaka kartı rengi */
  badge?: string;
}
interface Pose {
  la: number[];
  lb: number[];
  bob?: number;
  drip?: number;
}

const DARK = '#26232c',
  SHOE_H = '#4a4752',
  EYEW = '#f2f5e8',
  PUPIL = '#3b1f1f',
  MOUTH = '#3a1a1a';

function draw(b: Buf, p: Pose, L: Look) {
  const y = p.bob ?? 0,
    S = SKINS[L.skin ?? 'green'],
    [c1, c2] = L.col,
    [l1, l2] = L.leg ?? ['#3a3f4a', '#2c3039'],
    tw = L.body === 'slim' ? 8 : L.body === 'wide' ? 10 : 9,
    hx = 13,
    hy = 6 + y;
  // arka saç (uzun / at kuyruğu): gövdenin arkasında
  if (L.hair === 'long') b.r(hx - 1, hy + 2, 4, 12, L.hairC);
  if (L.hair === 'pony') line(b, hx, hy + 3, hx - 3, hy + 10, L.hairC, 2);
  // arka kol (sarkık)
  line(b, 12, 17 + y, 11, 23 + y, c2, 2);
  b.r(10, 24 + y, 2, 2, S.s);
  // bacaklar (etekte ince, koyu çorap)
  if (L.bottom === 'skirt') {
    leg(b, 13 + p.lb[0], 26, p.lb[1], '#3a3240', DARK, DARK, 4);
    leg(b, 17 + p.la[0], 26, p.la[1], '#4a4052', DARK, DARK, 4);
    b.s(14 + p.lb[0], 30 - p.lb[1], SHOE_H); // ayakkabı parlaması
    b.s(18 + p.la[0], 30 - p.la[1], SHOE_H);
    b.r(11, 24 + y, tw + 1, 3, l1);
    b.r(11, 24 + y, 1, 3, l2);
  } else {
    leg(b, 13 + p.lb[0], 25, p.lb[1], l2, DARK, DARK, 5);
    leg(b, 17 + p.la[0], 25, p.la[1], l1, DARK, DARK, 5);
    b.s(14 + p.lb[0], 30 - p.lb[1], SHOE_H);
    b.s(18 + p.la[0], 30 - p.la[1], SHOE_H);
  }
  // kapüşon (başın arkasında)
  if (L.top === 'hoodie') blob(b, hx - 2, hy + 1, 8, 10, c2);
  // gövde (kambur)
  b.r(11, 16 + y, tw, 9, c1);
  b.r(11, 16 + y, 1, 9, c2);
  if (L.body === 'wide') b.r(11 + tw, 19 + y, 1, 4, c1); // göbek
  const sh = L.shirt ?? '#d7dac4';
  switch (L.top) {
    case 'suit':
    case 'vest':
      b.r(15, 16 + y, 2, 3, sh);
      if (L.top === 'vest') b.r(14, 16 + y, 1, 8, sh); // gömlek kolu yelek dışında
      if (L.tie) {
        b.s(16, 17 + y, L.tie);
        b.s(17, 18 + y, L.tie);
        b.s(17, 19 + y, L.tie);
        b.s(18, 20 + y, L.tie);
      }
      break;
    case 'cardigan':
      b.r(15, 16 + y, 3, 8, sh); // açık hırka: içteki bluz
      b.s(18, 18 + y, c2);
      b.s(18, 21 + y, c2);
      break;
    case 'polo':
      b.r(15, 16 + y, 3, 1, c2); // yaka
      b.s(16, 17 + y, c2);
      break;
    case 'hoodie':
      b.s(15, 17 + y, '#e9e4d6'); // ip
      b.s(15, 18 + y, '#e9e4d6');
      b.s(17, 17 + y, '#e9e4d6');
      b.s(17, 18 + y, '#e9e4d6');
      b.r(13, 21 + y, 5, 2, c2); // kanguru cep
      break;
    case 'blouse':
      b.r(15, 16 + y, 2, 1, S.z); // yaka açıklığı
      b.s(15, 17 + y, '#f2e6a0'); // kolye
      break;
  }
  if (L.badge) {
    line(b, 14, 16 + y, 15, 20 + y, L.badge);
    b.r(15, 20 + y, 2, 2, '#ffffff');
    b.s(15, 21 + y, L.badge);
  }
  // ön kol uzanıyor + eldeki eşya
  line(b, 19, 17 + y, 24, 18 + y, c1, 2);
  b.r(25, 17 + y, 2, 3, S.z);
  // eldeki eşya: büyük ve okunur, elin önünde; kolla aynı tonda değil (docs/art/polish-pass.md)
  switch (L.hold ?? 'cup') {
    case 'cup': // karton kahve: kapak, sıcaklık bandı, damla
      b.r(27, 13 + y, 4, 1, '#e8e2d6');
      b.r(27, 14 + y, 4, 5, '#ffffff');
      b.r(27, 16 + y, 4, 2, '#a8744e');
      b.s(27, 14 + y, '#f4f1ea');
      b.s(28, 12 + y, '#9aa0aa'); // kapak deliği
      if (p.drip) b.s(30, 19 + y + (p.drip % 3), '#9c6038');
      break;
    case 'phone': // telefon: ekran ışığı, sol üstte yansıma
      b.r(27, 12 + y, 3, 6, '#23262e');
      b.r(27, 13 + y, 2, 4, '#6fc2ff');
      b.s(27, 13 + y, '#d8f0ff');
      break;
    case 'folder': // dosya: sekme, içinden taşan kâğıt
      b.r(27, 13 + y, 6, 7, '#e6c27a');
      b.r(27, 13 + y, 2, 1, '#c9a15a');
      b.r(28, 12 + y, 4, 1, '#ffffff');
      b.r(28, 15 + y, 4, 1, '#c9a15a');
      b.r(28, 17 + y, 3, 1, '#c9a15a');
      break;
    case 'laptop': // açık laptop: klavye tabanı, ekran ışığı
      b.r(25, 20 + y, 8, 1, '#aeb6c2');
      b.r(32, 13 + y, 1, 7, '#7d8594');
      b.r(29, 14 + y, 3, 5, '#2a3446');
      b.s(30, 15 + y, '#5be0a3');
      b.s(30, 17 + y, '#5be0a3');
      break;
  }
  // baş (öne ve aşağı eğik)
  blob(b, hx, hy, 11, 11, S.z);
  b.r(hx + 2, hy + 10, 7, 1, S.s);
  // saç
  const H = L.hairC;
  switch (L.hair) {
    case 'bald':
      b.r(hx, hy + 2, 2, 5, H); // yan saç
      b.s(hx + 4, hy, '#c8dcb5'); // parlama
      break;
    case 'curly':
      blob(b, hx - 1, hy - 2, 13, 5, H);
      b.r(hx - 1, hy, 3, 6, H);
      for (const k of [1, 4, 7, 10]) b.s(hx + k, hy - 3, H);
      break;
    case 'bun':
      blob(b, hx, hy - 1, 11, 4, H);
      b.r(hx, hy, 3, 6, H);
      blob(b, hx - 2, hy - 4, 5, 5, H);
      break;
    case 'bob':
      blob(b, hx, hy - 1, 11, 4, H);
      b.r(hx - 1, hy, 4, 9, H);
      b.r(hx + 9, hy + 1, 2, 4, H);
      break;
    case 'side':
      blob(b, hx, hy - 1, 11, 4, H);
      b.r(hx, hy, 3, 6, H);
      b.r(hx + 3, hy - 1, 6, 1, '#5a5560');
      break;
    default: // short, long, pony
      blob(b, hx, hy - 1, 11, 4, H);
      b.r(hx, hy, 3, 6, H);
      b.s(hx + 5, hy - 2, H);
      b.s(hx + 8, hy - 2, H);
  }
  if (L.hairRoot) {
    b.r(hx + 1, hy - 1, 9, 1, L.hairRoot);
    b.r(hx, hy, 1, 2, L.hairRoot);
  }
  if (L.shades) {
    b.r(hx + 2, hy, 8, 1, DARK);
    b.r(hx + 3, hy - 1, 2, 1, '#3a2a55');
    b.r(hx + 7, hy - 1, 2, 1, '#3a2a55');
  }
  if (L.top === 'hoodie') {
    // kapüşon kenarı başın üstünde
    line(b, hx - 1, hy + 1, hx + 4, hy - 2, c2);
  }
  // yüz: çökük göz, sarkık ağız
  b.r(hx + 3, hy + 5, 2, 2, S.s);
  b.r(hx + 7, hy + 4, 3, 3, EYEW);
  b.s(hx + 8, hy + 5, PUPIL);
  b.r(hx + 7, hy + 7, 3, 1, S.bag);
  b.r(hx + 5, hy + 4, 2, 2, EYEW);
  b.s(hx + 5, hy + 5, PUPIL);
  b.r(hx + 7, hy + 8, 3, 1, MOUTH);
  b.s(hx + 8, hy + 8, '#ffffff');
  if (L.glasses) {
    b.r(hx + 4, hy + 3, 7, 1, DARK);
    b.s(hx + 6, hy + 4, DARK);
  }
  if (L.must) b.r(hx + 6, hy + 7, 4, 1, H);
  if (L.beard) {
    // seyrek sakal (blok değil): çene hattı boyunca dama
    for (let i = 0; i < 8; i++) b.s(hx + 3 + i, hy + 9 + (i % 2), H);
    b.s(hx + 3, hy + 8, H);
    b.s(hx + 4, hy + 10, H);
  }
  if (L.headset) {
    line(b, hx + 1, hy - 1, hx + 4, hy - 2, DARK);
    b.r(hx, hy + 3, 2, 3, DARK);
    line(b, hx + 2, hy + 6, hx + 6, hy + 8, DARK);
  }
}

/** sprite motorundaki zombi yürüyüşü (6 kare) */
const WALK: Pose[] = [
  { la: [2, 0], lb: [-2, 0], bob: 0, drip: 1 },
  { la: [1, 1], lb: [-2, 0], bob: -1, drip: 2 },
  { la: [0, 0], lb: [-2, 0], bob: 0, drip: 3 },
  { la: [-1, 0], lb: [-1, 0], bob: 1, drip: 1 },
  { la: [-1, 0], lb: [0, 0], bob: 1, drip: 2 },
  { la: [0, 0], lb: [-1, 0], bob: 0, drip: 3 },
];
/** ölüm: eğ + yere ez (sprite motorundaki türetme) */
const DEATH: [number, number][] = [
  [1, 0],
  [0.92, -1],
  [0.78, -3],
  [0.6, -5],
  [0.42, -7],
  [0.3, -8],
  [0.26, -8],
];

/** Bir görünümün kareleri: walk (6) + death (7), her biri 40×34 Buf. */
export function lookFrames(L: Look): { walk: Buf[]; death: Buf[] } {
  const walk = WALK.map((p) => {
    const b = new Buf();
    draw(b, p, L);
    return b.outline(OL);
  });
  const src = walk[0],
    floor = BH - 2;
  const death = DEATH.map(([s, sh]) => {
    const b = new Buf();
    for (let yy = 0; yy < BH; yy++)
      for (let xx = 0; xx < BW; xx++) {
        const c = src.p[yy * BW + xx];
        if (!c) continue;
        const ny = Math.round(floor - (floor - yy) * s),
          nx = Math.round(xx + ((sh * (floor - yy)) / BH) * 2);
        b.p[Math.max(0, Math.min(BH - 1, ny)) * BW + Math.max(0, Math.min(BW - 1, nx))] = c;
      }
    return b;
  });
  return { walk, death };
}

/** Buf'ları yan yana tek tuvale çiz. */
export function toCanvas(frames: Buf[]) {
  const cv = document.createElement('canvas');
  cv.width = BW * frames.length;
  cv.height = BH;
  const cx = cv.getContext('2d')!,
    img = cx.createImageData(cv.width, BH);
  frames.forEach((b, f) => {
    for (let i = 0; i < b.p.length; i++) {
      const c = b.p[i];
      if (!c) continue;
      const n = parseInt(c.slice(1), 16),
        x = (i % BW) + f * BW,
        y = Math.floor(i / BW),
        k = (y * cv.width + x) * 4;
      img.data[k] = (n >> 16) & 255;
      img.data[k + 1] = (n >> 8) & 255;
      img.data[k + 2] = n & 255;
      img.data[k + 3] = 255;
    }
  });
  cx.putImageData(img, 0, 0);
  return cv;
}
export const FRAME_W = BW,
  FRAME_H = BH;
