import { Pix, type Ramp } from './pixelkit';

/**
 * Çay ocağı yer tutucu sanatı (F3A, ADR 0019 "Risk: sanat yükü": `pixelkit` ile kodla; Artist sanatı gelince aynı
 * anahtarlarla değişir). Işık sol üst, nesne siluetleri 1 px `#15171c` (pixelkit), tam sayı ölçek (sahne).
 * Tuval 128×120 (`hub.json room.art`); nesne konumları `room.objects[].rect` ile aynı koordinatta.
 * - `hub_bg`: duvar (boya + fayans), akşam penceresi, saat (18:00), zemin. Arka plan dış çizgisiz (tuvali doldurur).
 * - `hub_board` (Özlük: İK panosu), `hub_cabinet` (Sicil: dosya dolabı), `hub_door` (Devam: kapı + çıkış lambası),
 *   `hub_counter` (tezgâh: çaydanlık, ince belli bardaklar, kapalı defter; story-bible "metinsiz nesne").
 */
export const HUB_ART_W = 128,
  HUB_ART_H = 120;

const WALL: Ramp = ['#4d5c52', '#6b7d6f', '#8a9c8b', '#aebfac'];
const TILE: Ramp = ['#8f8670', '#b8ae94', '#d6ccb2', '#ece4cc'];
const FLOOR: Ramp = ['#231e27', '#332b37', '#453b4a', '#5a4e60'];
const SKY: Ramp = ['#5a3b6e', '#a0507a', '#e0805e', '#f6b56a'];
const FRAME: Ramp = ['#3a2a1e', '#5e4430', '#7e5c40', '#a07a58'];
const WOOD: Ramp = ['#4a3020', '#70482e', '#94643e', '#b88456'];
const CORK: Ramp = ['#7a5430', '#a4743e', '#c4925a', '#dcb07a'];
const METAL: Ramp = ['#3e4652', '#5c6676', '#7c8898', '#a4b0c0'];
const LAMI: Ramp = ['#8c8478', '#b4ac9e', '#d4ccbe', '#eee8dc'];
const STEEL: Ramp = ['#5a5e66', '#8a909a', '#b8bec8', '#e2e6ec'];
const GLASS: Ramp = ['#6a2416', '#a23a1e', '#c8582c', '#e88a50'];
const NOTE: Ramp = ['#2a3a5a', '#3e5682', '#5674a8', '#7c98c8'];
const PAPER: Ramp = ['#a8a294', '#d0cabc', '#ece6d8', '#fffaf0'];
const EXIT: Ramp = ['#0e4a2a', '#1a7a44', '#2eb062', '#7ae6a0'];

const tex = (scene: Phaser.Scene, key: string, make: () => HTMLCanvasElement) => {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make());
  return key;
};

/** Duvar, fayans, pencere, saat, zemin. */
export function hubBg(): HTMLCanvasElement {
  const p = new Pix(HUB_ART_W, HUB_ART_H);
  const wall = p.region(WALL, { soft: true }),
    tile = p.region(TILE, { soft: true }),
    floor = p.region(FLOOR, { soft: true });
  p.rect(wall, 0, 0, HUB_ART_W, 44);
  p.rect(tile, 0, 44, HUB_ART_W, 34);
  p.rect(floor, 0, 78, HUB_ART_W, HUB_ART_H - 78);
  // fayans derzi (8 px ızgara) ve süpürgelik
  for (let y = 46; y < 78; y += 8) for (let x = 0; x < HUB_ART_W; x++) p.dot(x, y, TILE[1]);
  for (let x = 4; x < HUB_ART_W; x += 8) for (let y = 44; y < 78; y++) if (y % 8 !== 6) p.dot(x, y, TILE[1]);
  for (let x = 0; x < HUB_ART_W; x++) {
    p.dot(x, 44, TILE[3]);
    p.dot(x, 77, FLOOR[0]);
    p.dot(x, 78, FLOOR[0]);
  }
  // zemin: seyrek muşamba deseni
  for (let y = 82; y < HUB_ART_H; y += 6)
    for (let x = (y / 6) % 2 ? 3 : 0; x < HUB_ART_W; x += 6) p.dot(x, y, FLOOR[3]);
  // akşam penceresi (mesai sonu): çerçeve + gökyüzü + kayıt çubuğu
  const fr = p.region(FRAME),
    sky = p.region(SKY, { soft: true });
  p.rect(fr, 50, 6, 30, 24);
  p.rect(sky, 52, 8, 26, 20);
  for (let y = 8; y < 28; y++) p.dot(65, y, FRAME[1]);
  for (let x = 52; x < 78; x++) p.dot(x, 17, FRAME[1]);
  // karşı plaza siluetleri (pencerede)
  for (const [x, h] of [
    [53, 6],
    [56, 9],
    [60, 5],
    [67, 8],
    [71, 11],
    [75, 6],
  ] as const)
    for (let y = 28 - h; y < 28; y++) for (let i = 0; i < 3; i++) if (x + i < 78) p.dot(x + i, y, SKY[0]);
  // saat 18:00 (akrep 6, yelkovan 12)
  const face = p.region(PAPER, { flat: true });
  p.ellipse(face, 91, 14, 5, 5);
  p.line('#15171c', 91, 10, 91, 18);
  p.dot(91, 14, '#d63a52');
  return p.render();
}

/** Özlük: İK panosu (mantar pano, iğneli kâğıtlar). 32×24 */
export function hubBoard(): HTMLCanvasElement {
  const p = new Pix(32, 24),
    fr = p.region(FRAME),
    cork = p.region(CORK, { soft: true }),
    a = p.region(PAPER),
    b = p.region(PAPER),
    c = p.region(NOTE);
  p.rect(fr, 0, 0, 32, 24);
  p.rect(cork, 2, 2, 28, 20);
  p.rect(a, 4, 4, 9, 11);
  p.rect(b, 15, 5, 8, 10);
  p.rect(c, 24, 8, 5, 6);
  // satır çizgileri (okunmayan form), iğneler
  for (const y of [7, 9, 11]) p.line('#8a8478', 5, y, 11, y);
  for (const y of [8, 10, 12]) p.line('#8a8478', 16, y, 21, y);
  p.dots('#d63a52', [
    [8, 4],
    [19, 5],
  ]);
  p.dot(26, 8, '#ffd84d');
  // alt köşede post-it
  const post = p.region(['#b89a1e', '#e0bc2a', '#ffd84d', '#fff0a0'], { flat: true });
  p.rect(post, 6, 16, 6, 5);
  return p.render();
}

/** Sicil: dört çekmeceli dosya dolabı. 20×40 */
export function hubCabinet(): HTMLCanvasElement {
  const p = new Pix(20, 40),
    body = p.region(METAL);
  p.rect(body, 0, 0, 20, 40);
  for (let i = 0; i < 4; i++) {
    const y = 2 + i * 9,
      d = p.region(METAL);
    p.rect(d, 2, y, 16, 8);
    const card = p.region(PAPER, { flat: true });
    p.rect(card, 7, y + 2, 6, 2);
    p.line('#15171c', 8, y + 5, 11, y + 5);
  }
  // üstte sicil klasörü yığını
  const f = p.region(['#8a6a2a', '#b8923e', '#d8b25a', '#f0d080']);
  p.rect(f, 3, 0, 12, 2);
  return p.render();
}

/** Devam: kapı (kapı kolu, cam şerit) + üstte yeşil çıkış lambası. 24×70 (lamba üstte 6 px) */
export function hubDoor(): HTMLCanvasElement {
  const p = new Pix(24, 70),
    lamp = p.region(EXIT, { flat: true }),
    fr = p.region(FRAME),
    door = p.region(WOOD),
    glass = p.region(['#3a5a7a', '#5a86ac', '#86b2d6', '#c4e0f4'], { soft: true });
  p.rect(lamp, 6, 0, 12, 4);
  p.dots('#eafff0', [
    [9, 2],
    [11, 2],
    [13, 2],
  ]);
  p.rect(fr, 0, 6, 24, 64);
  p.rect(door, 2, 8, 20, 62);
  p.rect(glass, 8, 14, 8, 20);
  p.dots('#ffd84d', [
    [18, 40],
    [19, 40],
    [18, 41],
  ]);
  return p.render();
}

/** Tezgâh: laminat üst + ahşap ön, çaydanlık, üç ince belli bardak, kapalı defter. 64×34 (üst eşyalar 8 px) */
export function hubCounter(): HTMLCanvasElement {
  const p = new Pix(64, 34),
    front = p.region(WOOD),
    top = p.region(LAMI),
    pot = p.region(STEEL),
    potTop = p.region(STEEL),
    book = p.region(NOTE);
  p.rect(front, 1, 12, 62, 22);
  p.rect(top, 0, 8, 64, 5);
  // ön kapak çizgileri
  for (const x of [21, 42]) p.line(WOOD[0], x, 14, x, 32);
  p.dots('#ffd84d', [
    [18, 22],
    [24, 22],
    [39, 22],
    [45, 22],
  ]);
  // çaydanlık (iki katlı)
  p.ellipse(pot, 8, 5, 5, 4);
  p.ellipse(potTop, 8, 0.5, 3, 2.5);
  p.line('#15171c', 13, 4, 15, 2);
  // ince belli bardaklar (çay rengi) + tabak
  for (const x of [24, 30, 36]) {
    const g = p.region(GLASS);
    p.poly(g, [
      [x, 2],
      [x + 4, 2],
      [x + 3, 5],
      [x + 4, 8],
      [x, 8],
      [x + 1, 5],
    ]);
    p.line(PAPER[2], x - 1, 8, x + 4, 8);
  }
  // kapalı defter (çay defteri)
  p.rect(book, 46, 5, 12, 3);
  p.line(PAPER[3], 47, 7, 57, 7);
  return p.render();
}

/** Dokuları bir kez üret (anahtar → doku). */
export function hubTextures(scene: Phaser.Scene) {
  return {
    bg: tex(scene, 'hub_bg', hubBg),
    board: tex(scene, 'hub_board', hubBoard),
    cabinet: tex(scene, 'hub_cabinet', hubCabinet),
    door: tex(scene, 'hub_door', hubDoor),
    counter: tex(scene, 'hub_counter', hubCounter),
  };
}
