import { Pix, type Ramp } from './pixelkit';

/**
 * Çay ocağı sanatı (F3B, ADR 0019; F3A yer tutucusunun yerine, aynı doku anahtarları). `pixelkit` ile kodla: ışık
 * sol üst, nesne siluetleri 1 px `#15171c`, tam sayı ölçek (sahne). Tuval 120×184 dikey (`hub.json room.art`):
 * telefonda ×3 genişliği ve dikey alanı doldurur. Nesne konumları `room.objects[].rect`/`at` ile aynı koordinatta.
 * - `hub_bg`: sıcak boyalı duvar + fayans, akşam penceresi (Ataşehir siluet ışıkları), raf (bardak, kavanoz,
 *   teneke), saat (18:00), tavan ışığı, karo zemin. Dış çizgisiz (tuvali doldurur). Metin yok.
 * - `hub_board` (Özlük: mantar pano), `hub_cabinet` (Sicil: dosya dolabı), `hub_door` (Devam: kapı + çıkış lambası),
 *   `hub_counter` (tezgâh: semaver + demlik, ince belli bardaklar tepside, kapalı çay defteri). Murat tezgâhın arkasında
 *   (`HUB_MURAT`), kahraman ön zeminde (`HUB_HERO`), semaver buharı sahnede (`HUB_STEAM`).
 */
export const HUB_ART_W = 120,
  HUB_ART_H = 184;
/** duvar dibi (zemin başlangıcı) ve fayans bandı */
const FLOOR_Y = 124,
  TILE_Y = 72;
/** Murat sprite sol üstü (tezgâh üstü y 98; görünen gövde ~28 px), kahraman ayak tabanı merkezi, buhar çıkışı. */
export const HUB_MURAT: [number, number] = [40, 70];
export const HUB_HERO: [number, number] = [50, 180];
export const HUB_STEAM: [number, number] = [38, 75];
/** etkileşimli nesnelerin parıltı noktası (sahne yanıp söndürür) */
export const HUB_SPARK = 'hub_spark';

const WALL: Ramp = ['#7a5a44', '#9a7656', '#ba9670', '#d6b48a'];
const TILE: Ramp = ['#a08e70', '#c4b292', '#ded0ae', '#f4e8c8'];
const FLOOR: Ramp = ['#2c2430', '#3e3440', '#544650', '#6c5a5e'];
const FRAME: Ramp = ['#3a2a1e', '#5e4430', '#7e5c40', '#a07a58'];
const WOOD: Ramp = ['#4a3020', '#70482e', '#94643e', '#b88456'];
const CORK: Ramp = ['#7a5430', '#a4743e', '#c4925a', '#dcb07a'];
const METAL: Ramp = ['#3e4652', '#5c6676', '#7c8898', '#a4b0c0'];
const LAMI: Ramp = ['#8c8478', '#b4ac9e', '#d4ccbe', '#eee8dc'];
const STEEL: Ramp = ['#5a5e66', '#8a909a', '#c0c6ce', '#eef2f6'];
const TEA: Ramp = ['#6a2416', '#a23a1e', '#c8582c', '#e88a50'];
const NOTE: Ramp = ['#2a3a5a', '#3e5682', '#5674a8', '#7c98c8'];
const PAPER: Ramp = ['#a8a294', '#d0cabc', '#ece6d8', '#fffaf0'];
const EXIT: Ramp = ['#0e4a2a', '#1a7a44', '#2eb062', '#7ae6a0'];
const PORC: Ramp = ['#9a948c', '#cfc8bc', '#ece6dc', '#fffdf6'];
const TIN: Ramp = ['#5a1a1e', '#8a2a2c', '#b83c3a', '#e06a5a'];
const GOLD: Ramp = ['#7a5a1a', '#b08a2a', '#d8b040', '#f6dc7a'];
const JAR: Ramp = ['#7a8a8e', '#a6b6ba', '#cfdcde', '#f0f8f8'];
const CORRIDOR: Ramp = ['#2a3a52', '#3e5674', '#5a7a9a', '#8cacc8'];
const OUT = '#15171c';

const tex = (scene: Phaser.Scene, key: string, make: () => HTMLCanvasElement) => {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make());
  return key;
};
/** sabit sözde rastgele (pencere ışıkları her açılışta aynı) */
const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/** pixelkit ile aynı ışık formülü (sol üst), elle tonlanan alanlar için */
const tone = (nx: number, ny: number) => {
  const lit = -0.55 * nx - 0.75 * ny;
  return lit > 0.5 ? 3 : lit > -0.25 ? 2 : lit > -0.85 ? 1 : 0;
};

/** Pencere: akşam göğü (mor → turuncu), karşı plazalar, yanan ofis pencereleri, kayıt ve cam yansıması. */
function windowView(p: Pix, x0: number, y0: number, w: number, h: number) {
  const fr = p.region(FRAME),
    glass = p.region(['#3a2c5c', '#3a2c5c', '#3a2c5c', '#3a2c5c'], { flat: true }),
    sill = p.region(LAMI);
  p.rect(fr, x0, y0, w, h);
  p.rect(glass, x0 + 2, y0 + 2, w - 4, h - 4);
  p.rect(sill, x0 - 2, y0 + h, w + 4, 3);
  const gx0 = x0 + 2,
    gy0 = y0 + 2,
    gw = w - 4,
    gh = h - 4,
    sky = ['#2e2450', '#3e2c5e', '#5a346c', '#7e3e72', '#a84c6e', '#cc6460', '#e8865a', '#f4a862'];
  for (let y = 0; y < gh; y++) {
    // bant geçişi: iki bant arasında dama (dither), yumuşatma yok
    const f = (y / gh) * (sky.length - 1),
      i = Math.floor(f),
      fr2 = f - i;
    for (let x = 0; x < gw; x++) {
      const c =
        fr2 > 0.66 || (fr2 > 0.33 && (x + y) % 2 === 0) ? sky[Math.min(i + 1, sky.length - 1)] : sky[i];
      p.dot(gx0 + x, gy0 + y, c);
    }
  }
  // uzak plazalar (açık mor, seyrek ışık), yakın plazalar (koyu, sık ışık)
  const base = gy0 + gh;
  const far: [number, number, number][] = [
    [0, 5, 12],
    [4, 6, 17],
    [11, 4, 10],
    [16, 7, 21],
    [24, 5, 14],
    [30, 6, 19],
    [37, 4, 11],
    [41, 6, 16],
  ];
  const near: [number, number, number][] = [
    [-1, 7, 9],
    [7, 6, 13],
    [14, 9, 30],
    [22, 5, 8],
    [27, 8, 22],
    [36, 6, 12],
    [42, 7, 18],
  ];
  const tower = (
    list: [number, number, number][],
    body: string,
    lit: string[],
    rate: number,
    edge: string,
  ) => {
    for (const [bx, bw, bh] of list)
      for (let y = base - bh; y < base; y++)
        for (let x = bx; x < bx + bw; x++) {
          if (x < 0 || x >= gw) continue;
          const ax = gx0 + x;
          let c = x === bx ? edge : body;
          const wx = x - bx,
            wy = y - (base - bh);
          if (wx > 0 && wx < bw - 1 && wx % 2 === 1 && wy > 1 && wy % 3 === 1 && hash(ax, y) < rate)
            c = lit[Math.floor(hash(y, ax) * lit.length)];
          p.dot(ax, y, c);
        }
  };
  tower(far, '#4a3664', ['#a87a8a', '#c89a7a'], 0.35, '#5a4274');
  tower(near, '#211a34', ['#ffd27a', '#ffe9a8', '#ffd27a', '#7ad6e6'], 0.55, '#2e2446');
  // en uzun kulede anten + kırmızı uyarı ışığı
  const tx = gx0 + 18;
  for (let y = base - 34; y < base - 30; y++) p.dot(tx, y, '#211a34');
  p.dot(tx, base - 35, '#ff4a4a');
  // kayıtlar ve cam yansıması (sol üst ışık)
  for (let y = gy0; y < gy0 + gh; y++) p.dot(x0 + Math.floor(w / 2), y, FRAME[1]);
  for (let x = gx0; x < gx0 + gw; x++) p.dot(x, gy0 + 15, FRAME[1]);
  for (let i = 0; i < 3; i++) p.dot(gx0 + 2 + i, gy0 + 5 - i, '#c89ab0');
}

/** Raf: tahta + konsol, ters çevrili ince belli bardaklar, şeker kavanozu, çay tenekeleri (metinsiz). */
function shelf(p: Pix) {
  const plank = p.region(WOOD);
  p.rect(plank, 34, 64, 52, 3);
  for (const x of [38, 81])
    p.dots(FRAME[0], [
      [x, 67],
      [x, 68],
      [x + 1, 68],
    ]);
  // teneke ×2 (kırmızı, altın kapak)
  for (const x of [36, 43]) {
    const t = p.region(TIN),
      lid = p.region(GOLD);
    p.rect(t, x, 57, 6, 7);
    p.rect(lid, x, 56, 6, 2);
    p.line(GOLD[1], x + 1, 60, x + 4, 60);
  }
  // şeker kavanozu (cam, içinde kesme şeker)
  const jar = p.region(JAR),
    cap = p.region(STEEL);
  p.rect(jar, 52, 57, 8, 7);
  p.rect(cap, 53, 55, 6, 2);
  p.dots('#fffaf0', [
    [54, 60],
    [56, 61],
    [58, 60],
    [55, 62],
    [57, 62],
  ]);
  // ters çevrili ince belli bardaklar (kurumaya)
  for (const x of [64, 69, 74, 79]) {
    const g = p.region(JAR);
    p.poly(g, [
      [x, 57],
      [x + 4, 57],
      [x + 3, 60],
      [x + 4, 64],
      [x, 64],
      [x + 1, 60],
    ]);
    p.dot(x + 1, 62, '#ffffff');
  }
}

/** Duvar, fayans, pencere, raf, saat, tavan ışığı, zemin. */
export function hubBg(): HTMLCanvasElement {
  const W = HUB_ART_W,
    H = HUB_ART_H,
    p = new Pix(W, H);
  const wall = p.region(WALL, { soft: true }),
    tile = p.region(TILE, { soft: true }),
    floor = p.region(FLOOR, { soft: true });
  p.rect(wall, 0, 0, W, TILE_Y);
  p.rect(tile, 0, TILE_Y, W, FLOOR_Y - TILE_Y);
  p.rect(floor, 0, FLOOR_Y, W, H - FLOOR_Y);
  // tavan kenarı ve sıcak tavan ışığı (lamba sol üstte; ışık sol üstten düşer)
  for (let x = 0; x < W; x++) {
    p.dot(x, 0, WALL[0]);
    p.dot(x, 1, WALL[1]);
  }
  for (let x = 6; x < 30; x++) {
    p.dot(x, 0, '#fff4d0');
    p.dot(x, 1, '#ffe6a0');
    if (x % 2 === 0) p.dot(x, 2, '#e8c890');
  }
  // fayans: 6 px ızgara, ışıklı kenar
  for (let y = TILE_Y; y < FLOOR_Y; y++)
    for (let x = 0; x < W; x++) {
      const gx = x % 6,
        gy = (y - TILE_Y) % 6;
      if (gx === 5 || gy === 5) p.dot(x, y, TILE[1]);
      else if ((gx === 0 || gy === 0) && x < 60) p.dot(x, y, TILE[3]);
    }
  // bel kuşağı (tahta) ve süpürgelik
  for (let x = 0; x < W; x++) {
    p.dot(x, TILE_Y - 2, WOOD[3]);
    p.dot(x, TILE_Y - 1, WOOD[1]);
    p.dot(x, FLOOR_Y - 2, WOOD[1]);
    p.dot(x, FLOOR_Y - 1, WOOD[0]);
    p.dot(x, FLOOR_Y, OUT);
  }
  // zemin: dama karo, ışık sol üstten (pixelkit formülü)
  for (let y = FLOOR_Y + 1; y < H; y++)
    for (let x = 0; x < W; x++) {
      const nx = (x / (W - 1)) * 2 - 1,
        ny = ((y - FLOOR_Y) / (H - FLOOR_Y)) * 2 - 1;
      let t = tone(nx, ny * 0.6);
      const odd = (Math.floor(x / 10) + Math.floor((y - FLOOR_Y - 1) / 7)) % 2 === 1;
      if (odd) t = Math.max(0, t - 1);
      if ((x % 10 === 0 || (y - FLOOR_Y - 1) % 7 === 0) && t > 0) t -= 1;
      p.dot(x, y, FLOOR[t]);
    }
  // tezgâh ve dolap dibinde gölge
  for (let x = 28; x < 92; x++) for (let y = FLOOR_Y + 1; y < FLOOR_Y + 4; y++) p.dot(x, y, FLOOR[0]);
  for (let x = 4; x < 26; x++) for (let y = FLOOR_Y + 1; y < FLOOR_Y + 3; y++) p.dot(x, y, FLOOR[0]);

  windowView(p, 33, 7, 54, 46);
  shelf(p);
  // saat 18:00 (akrep 6, yelkovan 12)
  const ring = p.region(STEEL),
    face = p.region(PAPER, { flat: true });
  p.ellipse(ring, 14.5, 64.5, 6, 6);
  p.ellipse(face, 14.5, 64.5, 4.6, 4.6);
  p.line(OUT, 14, 60, 14, 67);
  p.dot(14, 64, '#d63a52');
  return p.render();
}

/** Özlük: mantar pano (iğneli formlar, iki post-it). 28×24 */
export function hubBoard(): HTMLCanvasElement {
  const p = new Pix(28, 24),
    fr = p.region(FRAME),
    cork = p.region(CORK, { soft: true }),
    a = p.region(PAPER),
    b = p.region(PAPER),
    c = p.region(NOTE);
  p.rect(fr, 0, 0, 28, 24);
  p.rect(cork, 2, 2, 24, 20);
  p.rect(a, 4, 4, 8, 11);
  p.rect(b, 14, 5, 7, 9);
  p.rect(c, 22, 9, 3, 5);
  for (const y of [7, 9, 11, 13]) p.line('#8a8478', 5, y, 10, y);
  for (const y of [8, 10, 12]) p.line('#8a8478', 15, y, 19, y);
  p.dots('#d63a52', [
    [8, 4],
    [17, 5],
  ]);
  p.dot(23, 9, '#ffd84d');
  const post = p.region(['#b89a1e', '#e0bc2a', '#ffd84d', '#fff0a0'], { flat: true }),
    pink = p.region(['#a04a6a', '#d06a8a', '#f08aaa', '#ffc0d4'], { flat: true });
  p.rect(post, 5, 16, 5, 4);
  p.rect(pink, 15, 16, 5, 4);
  return p.render();
}

/** Sicil: dört çekmeceli dosya dolabı, üstünde klasör yığını. 20×44 */
export function hubCabinet(): HTMLCanvasElement {
  const p = new Pix(20, 44),
    body = p.region(METAL);
  p.rect(body, 0, 3, 20, 41);
  for (let i = 0; i < 4; i++) {
    const y = 5 + i * 10,
      d = p.region(METAL);
    p.rect(d, 2, y, 16, 9);
    const card = p.region(PAPER, { flat: true });
    p.rect(card, 7, y + 2, 6, 2);
    p.line(OUT, 8, y + 6, 11, y + 6);
  }
  const f1 = p.region(['#8a6a2a', '#b8923e', '#d8b25a', '#f0d080']),
    f2 = p.region(NOTE);
  p.rect(f1, 2, 1, 13, 2);
  p.rect(f2, 4, 0, 10, 1);
  return p.render();
}

/** Devam: kapı (koridora bakan cam şerit, kol, tekme sacı) + üstte yeşil çıkış lambası (ok). 22×84 */
export function hubDoor(): HTMLCanvasElement {
  const p = new Pix(22, 84),
    lamp = p.region(EXIT, { flat: true }),
    fr = p.region(FRAME),
    door = p.region(WOOD),
    glass = p.region(CORRIDOR, { soft: true }),
    kick = p.region(STEEL),
    lever = p.region(GOLD);
  p.rect(lamp, 4, 0, 14, 5);
  p.line('#eafff0', 7, 2, 13, 2);
  p.dots('#eafff0', [
    [12, 1],
    [12, 3],
  ]);
  p.rect(fr, 0, 8, 22, 76);
  p.rect(door, 2, 10, 18, 74);
  p.rect(glass, 7, 16, 8, 22);
  p.dots('#c4e0f4', [
    [8, 18],
    [9, 17],
    [8, 22],
  ]);
  p.rect(kick, 3, 76, 16, 6);
  p.rect(lever, 14, 46, 4, 2);
  p.dot(14, 48, GOLD[1]);
  p.dots(STEEL[1], [
    [2, 20],
    [2, 60],
  ]);
  return p.render();
}

/** Tezgâh: laminat üst + ahşap dolap, semaver + demlik, tepside ince belli bardaklar, çay defteri. 62×50 (üst eşya 22 px) */
export function hubCounter(): HTMLCanvasElement {
  const p = new Pix(62, 50),
    front = p.region(WOOD),
    top = p.region(LAMI);
  p.rect(front, 1, 27, 60, 23);
  p.rect(top, 0, 22, 62, 5);
  for (const x of [20, 41]) p.line(WOOD[0], x, 29, x, 47);
  for (const x of [17, 23, 38, 44]) p.line(GOLD[2], x, 35, x, 37);
  for (let x = 2; x < 60; x++) p.dot(x, 48, WOOD[0]);
  // semaver: ayak, gövde, musluk, kapak; üstünde porselen demlik
  const foot = p.region(STEEL),
    body = p.region(STEEL),
    lid = p.region(STEEL),
    pot = p.region(PORC),
    potLid = p.region(PORC);
  p.rect(foot, 4, 19, 12, 3);
  p.rect(body, 5, 8, 10, 11);
  p.ellipse(body, 10, 8.5, 5, 2.5);
  p.rect(lid, 7, 5, 6, 2);
  p.ellipse(pot, 10, 2.8, 3.6, 2.4);
  p.rect(potLid, 9, 0, 2, 1);
  p.dots(OUT, [
    [15, 13],
    [16, 13],
    [17, 14],
  ]);
  p.dots(TIN[2], [
    [8, 3],
    [10, 3],
    [12, 3],
  ]);
  p.dots('#ffffff', [
    [6, 10],
    [6, 11],
    [7, 9],
  ]);
  p.line(OUT, 14, 2, 15, 3); // demlik ağzı
  // tepsi + dört ince belli bardak (çay rengi, tabaklı)
  const tray = p.region(STEEL);
  p.rect(tray, 38, 20, 22, 2);
  for (const x of [40, 45, 50, 55]) {
    const g = p.region(TEA);
    p.poly(g, [
      [x, 13],
      [x + 4, 13],
      [x + 3, 16],
      [x + 4, 20],
      [x, 20],
      [x + 1, 16],
    ]);
    p.dot(x + 1, 14, '#f6c49a');
    p.line(PORC[2], x - 1, 19, x + 4, 19);
  }
  // kapalı çay defteri (metinsiz)
  const book = p.region(NOTE);
  p.rect(book, 25, 20, 9, 2);
  p.line(PAPER[3], 26, 21, 33, 21);
  return p.render();
}

/** Parıltı (artı biçimli 5×5, dış çizgisiz ışık). */
function spark(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = 5;
  cv.height = 5;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fff0a0';
  c.fillRect(2, 0, 1, 5);
  c.fillRect(0, 2, 5, 1);
  c.fillStyle = '#ffffff';
  c.fillRect(2, 2, 1, 1);
  return cv;
}

/** Dokuları bir kez üret (anahtar → doku). */
export function hubTextures(scene: Phaser.Scene) {
  return {
    bg: tex(scene, 'hub_bg', hubBg),
    board: tex(scene, 'hub_board', hubBoard),
    cabinet: tex(scene, 'hub_cabinet', hubCabinet),
    door: tex(scene, 'hub_door', hubDoor),
    counter: tex(scene, 'hub_counter', hubCounter),
    spark: tex(scene, HUB_SPARK, spark),
  };
}

// ---------------------------------------------------------------- T32b: B düzeni, panorama camı (art/hub-room-art.ts)
export {
  HUB_LAYOUT,
  HUB_STATIONS,
  HUB_HOVER,
  hubFloorDepth,
  type HubAnim,
  type HubForm,
  type HubLayer,
  type HubLayout,
  type HubStation,
  type HubStationId,
} from '../art/hub-room-art';
import { HUB_ROOM_FRAMES, hubRoomPixels } from '../art/hub-room-art';

/** Doku anahtarı: bütün T32b kareleri tek tuvalde (kare adları `HUB_ROOM_FRAMES`). */
export const HUB_ROOM_TEX = 'hub_room';

/** Atlas yerleşimi + RGBA pikselleri (saf; birim testte ve süre ölçümünde Phaser'sız çalışır). */
export interface HubRoomAtlas {
  w: number;
  h: number;
  frames: { n: string; x: number; y: number; w: number; h: number }[];
  rgba: Uint8ClampedArray;
}

/**
 * Bütün T32b karelerini tek RGBA tamponuna dizer (satır satır, en çok 512 px genişlik, kareler arası 1 px boşluk).
 * Renkler `#rrggbb`; boş piksel saydam. Piksel başına `fillRect` yerine tek tampon (T32c: telefonda kurulum takılmasın).
 */
export function hubRoomAtlas(): HubRoomAtlas {
  const maxW = 512,
    frames: HubRoomAtlas['frames'] = [];
  let x = 0,
    y = 0,
    rowH = 0,
    W = 0;
  for (const n of HUB_ROOM_FRAMES) {
    const g = hubRoomPixels(n)!;
    if (x > 0 && x + g.w > maxW) {
      x = 0;
      y += rowH + 1;
      rowH = 0;
    }
    frames.push({ n, x, y, w: g.w, h: g.h });
    W = Math.max(W, x + g.w);
    x += g.w + 1;
    rowH = Math.max(rowH, g.h);
  }
  const H = y + rowH,
    rgba = new Uint8ClampedArray(W * H * 4),
    cache = new Map<string, number>();
  for (const f of frames) {
    const g = hubRoomPixels(f.n)!;
    for (let j = 0; j < g.h; j++) {
      let o = ((f.y + j) * W + f.x) * 4;
      for (let i = 0; i < g.w; i++, o += 4) {
        const col = g.px[j * g.w + i];
        if (!col) continue;
        let v = cache.get(col);
        if (v === undefined) cache.set(col, (v = parseInt(col.slice(1, 7), 16)));
        rgba[o] = v >> 16;
        rgba[o + 1] = (v >> 8) & 255;
        rgba[o + 2] = v & 255;
        rgba[o + 3] = 255;
      }
    }
  }
  return { w: W, h: H, frames, rgba };
}

/** Son doku kurulumunun süresi (ms; ölçüm ve test sondası). */
export let hubRoomTexMs = 0;

/**
 * T32b sanatını Phaser'a tek doku olarak kurar (zaten varsa dokunmaz). Kare adı = `HubAnim.frames` öğesi;
 * `scene.add.image(x, y, HUB_ROOM_TEX, ad).setOrigin(0).setScale(k)` (k tam sayı, `at` sol üst). Tuval tek
 * `putImageData` ile dolar (`hubRoomAtlas`).
 */
export function addHubRoomTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(HUB_ROOM_TEX)) return HUB_ROOM_TEX;
  const t0 = performance.now(),
    a = hubRoomAtlas(),
    cv = document.createElement('canvas');
  cv.width = a.w;
  cv.height = a.h;
  const c = cv.getContext('2d')!;
  const img = c.createImageData(a.w, a.h);
  img.data.set(a.rgba);
  c.putImageData(img, 0, 0);
  const t = scene.textures.addCanvas(HUB_ROOM_TEX, cv);
  if (t) for (const p of a.frames) t.add(p.n, 0, p.x, p.y, p.w, p.h);
  hubRoomTexMs = performance.now() - t0;
  return HUB_ROOM_TEX;
}
