/**
 * Açılış sahnesinin tuval tarafı (veri: art/opening.ts). Katman boyama (palet t ile), bankta oturan Pınar (vitrin →
 * gri solgunlaşır ama okunur), OF!İŞ pixel logosu, vitrinde latte buharı, yağmur dokuları, şimşek kareleri ve #boot
 * kahraman şeridi (tools/make-icons.mjs → public/icons/boot-hero.png). Hepsi 1× sanat pikseli, yumuşatma kapalı.
 */
import {
  BOLT_COL,
  BOLT_H,
  BOLT_W,
  OP_FIG_H,
  OP_FIG_W,
  OP_PHONE,
  OP_SCR,
  OP_LAYERS,
  RAIN_COL,
  RAIN_SIZE,
  bayer,
  boltMap,
  drawOpening,
  openingPalette,
  rainMap,
  type OpLayer,
  type OpeningLayout,
  type OpeningMaps,
  type Rgba,
} from '../art/opening';
import { ptext } from '../art/cutscenes.js';
import { BLAZER, HAIR, PINK, PLASTIC, SKIN_W, TOP, heroBust, HERO_H, HERO_W, type PinarOpt } from './heroArt';
import { Pix, type Ramp } from './pixelkit';

const OUT = '#15171c';

function canvas(w: number, h: number, into?: HTMLCanvasElement) {
  const c = into ?? document.createElement('canvas');
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return { c, g };
}

/** İndeks haritasını paletle boya (`into` verilirse aynı tuvale; CanvasTexture yeniden kullanımı için). */
export function paintMap(map: Uint8Array, w: number, h: number, pal: Rgba[], into?: HTMLCanvasElement) {
  const { c, g } = canvas(w, h, into),
    img = g.createImageData(w, h),
    d = img.data;
  for (let i = 0; i < map.length; i++) {
    const p = pal[map[i]];
    d[i * 4] = p[0];
    d[i * 4 + 1] = p[1];
    d[i * 4 + 2] = p[2];
    d[i * 4 + 3] = p[3];
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Bütün katmanlar t paletinde (0 vitrin → 1 gri). Haritalar bir kez üretilip geçişte yeniden boyanabilir. */
export function paintOpening(L: OpeningLayout, t: number, maps: OpeningMaps = drawOpening(L)) {
  const pal = openingPalette(t);
  return Object.fromEntries(OP_LAYERS.map((k) => [k, paintMap(maps[k], L.w, L.h, pal)])) as Record<
    OpLayer,
    HTMLCanvasElement
  >;
}

/**
 * Gri hâlde büst: renk %50'ye kadar soğuk griye çekilir, açıklık korunur (yüz ve latte okunur), dış çizgi aynen.
 * t 0 → değişmez.
 */
export function muteCanvas(src: HTMLCanvasElement, t: number) {
  const { c, g } = canvas(src.width, src.height);
  g.drawImage(src, 0, 0);
  if (t <= 0) return c;
  const img = g.getImageData(0, 0, c.width, c.height),
    d = img.data,
    k = 0.5 * Math.min(1, t),
    dark = 1 - 0.08 * Math.min(1, t);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i],
      gg = d[i + 1],
      b = d[i + 2];
    if (r === 0x15 && gg === 0x17 && b === 0x1c) continue;
    const y = 0.299 * r + 0.587 * gg + 0.114 * b;
    d[i] = Math.round((r + (y - 6 - r) * k) * dark);
    d[i + 1] = Math.round((gg + (y - gg) * k) * dark);
    d[i + 2] = Math.round(Math.min(255, (b + (y + 10 - b) * k) * dark));
  }
  g.putImageData(img, 0, 0);
  return c;
}

const JEANS: Ramp = ['#1f2840', '#2f3c5c', '#435684', '#5f74a6'],
  /** kucak (uyluk üstü ışığa bakar): bir ton açık */
  LAP: Ramp = ['#2f3c5c', '#56699a', '#7a90c4', '#a8bce6'],
  BOOT: Ramp = ['#3e2414', '#5c3520', '#7a4a2a', '#9a6a44'],
  FUR: Ramp = ['#a8946e', '#cdb892', '#ecdcbc', '#fff4dc'],
  BAG: Ramp = ['#4a3420', '#6a4a2c', '#8a6a44', '#a88a60'],
  LID: Ramp = ['#9aa7b4', '#d6dde5', '#f4f8ff', '#ffffff'],
  STRAP = '#5a3e24',
  STRAW: Ramp = ['#2e8a55', '#3fbf74', '#5be08f', '#9af0bd'];

/** Figür ekseni (sürekli koordinat): piksel 27 ↔ 28 aynalanır. */
const AX = 28;
/** sol yarı çokgeni aynala (sürekli koordinat) */
const mir = (pts: [number, number][]) => pts.map(([x, y]) => [2 * AX - x, y] as [number, number]);
/** piksel aynası */
const mx = (x: number) => 2 * AX - 1 - x;

/**
 * Bankta oturan Pınar, önden, kamera hafif yukarıda (OP_FIG_W×OP_FIG_H, eksen x 28). Baş 19 px (tepe y 4, çene 23;
 * topuz üstte). Oturuş: tepe → oturak (y 70, `OP_SEAT`) ~3,5 baş; omuzlar arkalığın üst çıtasının üstünde kalır
 * (çıta kürek kemiği hizasında). Kucak: uyluklar öne kısalır; üst yüzleri yatay ve ışıkta (düz açık ton), yakın
 * kenar (diz) uzak kenardan geniş. Dizler oturağın ön kenarında (y 77–81), baldırlar dizden yere dik iner (~2 baş),
 * kürklü botlar oturağın önünde yerde (taban y 117). Sol el ice latte'yi kucağın hemen üstünde tutar (pipetli,
 * şeffaf bardak, katmanlı kahve); sağ el sağ dizde, pembe telefonla. Kafaüstü pembe kulaklık, siyah topuz, bej ceket
 * açık, beyaz üst, çapraz çanta, kot. 1 px dış çizgi, ışık sol üst; yüz ve beden eksene simetrik (parıltılar hariç).
 */
function seatedPinar() {
  const p = new Pix(OP_FIG_W, OP_FIG_H);
  const both = (pts: [number, number][]) => [...pts, ...pts.map(([x, y]) => [mx(x), y] as [number, number])];
  // --- çanta: sol kalçanın yanında, oturağın üstünde (gövde ve kol onu kısmen örter)
  const bag = p.region(BAG);
  p.poly(bag, [
    [8.6, 61],
    [15.6, 61],
    [16.2, 70],
    [8, 70],
  ]);
  p.dots(BAG[0], [
    [9, 64],
    [10, 64],
    [11, 64],
    [12, 64],
    [13, 64],
    [14, 64],
  ]); // kapak
  p.dot(11, 65, '#d8b45a');
  // --- kollar (üst kol) gövdenin yanında, dirsek bel hizasında
  for (const side of [0, 1]) {
    const arm = p.region(BLAZER);
    const pts: [number, number][] = [
      [19, 27.5],
      [15, 29.5],
      [13.6, 35],
      [13.2, 50],
      [14, 54],
      [18.8, 54],
      [19.2, 37],
    ];
    p.poly(arm, side ? mir(pts) : pts);
  }
  // --- gövde (ceket): dar omuz, belli bel, kalça; etek ucu oturağa yayılır
  const half: [number, number][] = [
    [AX, 26.5],
    [21, 26.5],
    [17.5, 29],
    [18.6, 40],
    [20, 50],
    [18.6, 58],
    [16.4, 66],
    [15.6, 70.5],
    [AX, 70.5],
  ];
  const body = p.region(BLAZER);
  p.poly(body, [...half, ...mir(half).reverse()]);
  // açık ceketin arasında beyaz üst (bele doğru daralır)
  const top = p.region(TOP);
  p.poly(top, [
    [23, 27],
    [33, 27],
    [33.6, 38],
    [32.2, 56],
    [23.8, 56],
    [22.4, 38],
  ]);
  // kot bel ve kasık (ceket önleri arasında), kemer
  const hips = p.region(JEANS);
  p.poly(hips, [
    [23.6, 56],
    [32.4, 56],
    [34.4, 64],
    [21.6, 64],
  ]);
  p.rect(p.region(['#2a1e16', '#3e2c1e', '#5a4028', '#7a5a38'], { flat: true }), 24, 56, 8, 1); // kemer
  p.dot(27, 56, '#d8b45a');
  // --- boyun + baş
  const neck = p.region(SKIN_W);
  p.rect(neck, 25, 21, 6, 8);
  p.poly(neck, [
    [25.5, 27],
    [30.5, 27],
    [28, 31],
  ]); // V yaka teni
  const bun = p.region(HAIR);
  p.ellipse(bun, AX, 3.4, 4.3, 3.3);
  const face = p.region(SKIN_W);
  p.shape(face, (x, y) => {
    if (y < 6 || y > 23.6) return false;
    const h =
      y < 14
        ? 7 * Math.sqrt(Math.max(0, 1 - ((14 - y) / 8.2) ** 2))
        : y < 18
          ? 7 - (y - 14) * 0.25
          : 6 - (y - 18) * 0.64;
    return Math.abs(x - AX) <= h;
  });
  const hair = p.region(HAIR);
  p.shape(hair, (x, y) => {
    const d = ((x - AX) / 8.3) ** 2 + ((y - 13.6) / 9.6) ** 2;
    if (d > 1) return false;
    const dx = Math.abs(x - AX);
    return y < 7.6 + dx * 0.3 || (dx > 6.3 && y < 21);
  });
  // kafaüstü pembe kulaklık: bant + iki kap
  const band = p.region(PINK);
  p.shape(band, (x, y) => {
    const o = ((x - AX) / 9.7) ** 2 + ((y - 13.6) / 10.7) ** 2,
      i = ((x - AX) / 8.1) ** 2 + ((y - 13.6) / 9.1) ** 2;
    return o <= 1 && i > 1 && y < 13;
  });
  for (const cx of [19.3, 2 * AX - 19.3]) {
    const cup = p.region(PINK);
    p.ellipse(cup, cx, 15.5, 2.5, 3.6);
  }
  // yüz: kavisli kaşlar, kirpikli gözler (beyaz + iris), burun gölgesi, dudak, allık
  p.dots(
    '#2e2a36',
    both([
      [22, 11],
      [23, 10],
      [24, 10],
      [25, 11],
    ]),
  );
  p.dots(
    '#1d1a22',
    both([
      [21, 13],
      [22, 13],
      [23, 13],
      [24, 13],
      [25, 13],
    ]),
  ); // üst kirpik çizgisi (dış uçta kalkık)
  p.dots('#1d1a22', both([[21, 12]]));
  p.dots(
    '#ffffff',
    both([
      [22, 14],
      [25, 14],
      [22, 15],
      [25, 15],
    ]),
  );
  p.dots(
    '#3a2418',
    both([
      [23, 14],
      [24, 14],
      [23, 15],
      [24, 15],
      [23, 16],
      [24, 16],
    ]),
  ); // iris
  p.dots('#ffffff', [
    [23, 14],
    [31, 14],
  ]); // göz parıltısı (ışık sol üst: iki gözde aynı yanda)
  p.dots('#d4906c', [
    [28, 18],
    [28, 19],
  ]);
  p.dots('#c0645a', [
    [27, 21],
    [28, 21],
  ]);
  p.dots('#d98a78', both([[26, 21]]));
  p.dots(
    '#f4a39a',
    both([
      [22, 18],
      [23, 18],
    ]),
  );
  // çapraz çanta askısı: sağ omuzdan sol kalçadaki çantaya
  p.line(STRAP, 37, 28, 14, 61);
  // --- kucak: uyluklar öne kısalır. Üst yüz düz açık ton (yatay, ışıkta). Dizler birlikte hafifçe sağa döner (SH):
  // uyluklar çapraz iner, bu da "oturuyor" der; baldırlar dizden yere dik.
  const SH = 5,
    y0 = 64,
    y1 = 77,
    seam = (y: number) => Math.round(AX - 0.5 + (SH * (y - y0)) / (y1 - y0));
  for (const [a, b, a2, b2] of [
    [17, AX, 15.9 + SH, AX + SH],
    [AX, 2 * AX - 17, AX + SH, 2 * AX - 15.9 + SH],
  ]) {
    const thigh = p.region(LAP, { flat: true });
    p.poly(thigh, [
      [a, y0],
      [b, y0],
      [b2, y1],
      [a2, y1],
    ]);
  }
  for (let x = 18; x < 38; x++) p.dot(x, y0, LAP[1]); // kalça kıvrımı: ceketin gölgesinde
  for (let y = y0 + 1; y < y1; y++) p.dot(seam(y), y, LAP[1]); // iki uyluk arası
  for (const cx of [21.4 + SH, 2 * AX - 21.4 + SH]) {
    // diz kapağı: kucağın ucunda yuvarlak çıkıntı (üstü ışıkta, altı koyu); iki diz arasında çentik
    const knee = p.region(LAP);
    p.ellipse(knee, cx, 77.6, 5.7, 3.5);
    p.dots(LAP[3], [
      [Math.round(cx) - 2, 75],
      [Math.round(cx) - 1, 75],
      [Math.round(cx), 75],
    ]);
  }
  // baldırlar dik iner (baldır kası hafif şişkin); üstte diz gölgesi, sol kenarda ışık; aralarından bankın altı
  for (const cx of [22 + SH, 2 * AX - 22 + SH]) {
    const shin = p.region(JEANS, { flat: true });
    const hw = (y: number) => {
      const t = (y - 81) / 20;
      return 3.8 + 0.5 * Math.sin(Math.min(1, t * 2.4) * Math.PI) - 0.7 * t;
    };
    p.shape(shin, (x, y) => y >= 81 && y <= 101 && Math.abs(x - cx) <= hw(y));
    for (let y = 81; y < 101; y++) {
      const l = Math.round(cx - hw(y + 0.5) + 0.5),
        r = Math.round(cx + hw(y + 0.5) - 0.5);
      if (y < 84) for (let x = l; x <= r; x++) p.dot(x, y, y < 83 ? JEANS[0] : JEANS[1]);
      else {
        p.dot(l, y, JEANS[3]);
        p.dot(r, y, JEANS[1]);
      }
    }
    const fur = p.region(FUR, { soft: true });
    p.shape(fur, (x, y) => Math.abs(x - cx) <= 4.8 && y >= 99 && y < 103);
    const boot = p.region(BOOT);
    p.shape(boot, (x, y) => {
      if (y < 103 || y > 117) return false;
      const h = y < 111 ? 4.3 : 4.3 + Math.min(1.4, (y - 111) * 0.5);
      return Math.abs(x - cx) <= h && !(y > 116 && Math.abs(x - cx) > h - 1);
    });
    p.line('#2a1810', Math.round(cx - 5), 117, Math.round(cx + 4), 117); // taban
  }
  // --- sağ kol: ön kol izleyiciye uzanır (kısalır), el telefonu tutar. Telefonun kendisi ayrı katman
  // (`openingPhone`, `OP_PHONE`; el de orada): titreyebilsin, ekranı durum gösterir.
  const { x: fx, y: fy, w: fw, h: fh } = OP_PHONE;
  const foreR = p.region(BLAZER);
  p.poly(foreR, [
    [37.6, 48],
    [42.8, 48],
    [fx + fw - 2, fy + fh + 3],
    [fx + 3, fy + fh + 3],
  ]);
  // --- ice latte: sol el kucağın hemen üstünde tutar (pipet, kapak, buz, katmanlı kahve)
  const foreL = p.region(BLAZER);
  p.poly(foreL, [
    [13.4, 50],
    [18.6, 50],
    [21, 58],
    [16.4, 61],
  ]);
  const straw = p.region(STRAW, { flat: true });
  p.rect(straw, 24, 37, 1, 9);
  p.rect(straw, 25, 36, 2, 1);
  const cup = p.region(PLASTIC);
  p.poly(cup, [
    [17, 46],
    [28, 46],
    [27, 61],
    [18, 61],
  ]);
  const lid = p.region(LID);
  p.rect(lid, 16, 45, 13, 1);
  p.rect(lid, 17, 44, 11, 1);
  p.rect(lid, 19, 43, 7, 1);
  for (let y = 47; y < 60; y++)
    for (let x = 19; x < 26 + (y < 54 ? 1 : 0); x++)
      p.dot(x, y, y < 49 ? '#6e3e22' : y < 52 ? '#8a5432' : y < 55 ? '#c08a5e' : '#f1e6d0');
  p.dots('#e6f6ff', [
    [21, 50],
    [22, 50],
    [24, 53],
    [20, 56],
  ]); // buz
  p.dots('#ffffff', [
    [18, 47],
    [18, 48],
    [18, 49],
    [18, 50],
  ]); // camda ışık
  const handL = p.region(SKIN_W);
  p.ellipse(handL, 18.2, 57.6, 2.6, 2.6);
  p.dots(SKIN_W[2], [
    [20, 56],
    [21, 56],
    [20, 58],
    [21, 58],
  ]); // parmaklar bardağın önünde
  return p.render();
}

/** Açılış: bankta oturan Pınar (OP_FIG_W×OP_FIG_H), t ile solgunlaşır (0 vitrin → 1 gri). */
export function openingPinar(t: number) {
  return muteCanvas(seatedPinar(), t);
}

/** telefon katmanında kasanın sol üstü (katman figürde `OP_PHONE.x - PHONE_OFF.x, OP_PHONE.y - PHONE_OFF.y`'e) */
export const PHONE_OFF = { x: 2, y: 1 } as const;
/**
 * Pembe telefon ve onu tutan el ((OP_PHONE.w+4)×(OP_PHONE.h+5)): köşeleri kırık kasa, ekran boşluğu koyu (ekran ayrı
 * katman: `phoneScreen`), üstte kamera; avuç kasanın altını kavrar, parmak uçları sağ kenarda, başparmak solda. Telefon
 * titreyince el de titrer. t ile solgunlaşır.
 */
export function openingPhone(t: number) {
  const { w, h } = OP_PHONE,
    { x: ox, y: oy } = PHONE_OFF,
    p = new Pix(w + 4, h + 5);
  const shell = p.region(PINK);
  p.rect(shell, ox, oy, w, h);
  for (let y = oy + 2; y < oy + 2 + OP_SCR.h; y++)
    for (let x = ox + 1; x < ox + 1 + OP_SCR.w; x++) p.dot(x, y, '#14161d');
  p.dot(ox + (w >> 1), oy, '#5a2a40'); // kamera
  const hand = p.region(SKIN_W);
  p.ellipse(hand, ox + w / 2, oy + h + 0.6, 4.8, 2.4);
  for (const y of [oy + 9, oy + 12, oy + 15]) p.rect(hand, ox + w, y, 1, 2); // parmak uçları
  p.rect(hand, ox - 1, oy + h - 8, 1, 5); // başparmak
  const cv = p.render();
  // kırık köşeler (dış çizgi rengi)
  const g = cv.getContext('2d')!;
  g.fillStyle = OUT;
  for (const [x, y] of [
    [ox, oy],
    [ox + w - 1, oy],
  ])
    g.fillRect(x, y, 1, 1);
  return muteCanvas(cv, t);
}

export type PhoneState = 'red' | 'amber' | 'green';
/**
 * Ekran ızgarası: ekran sanat pikselinden ince (yaklaşık 18×27 ekran pikseli), her ekran pikseli tam sayı cihaz
 * pikseli (`sp`). `ox/oy`: artan cihaz pikseli (ekran ortalanır). k: sanat pikseli başına cihaz pikseli.
 */
export function phoneGrid(k: number) {
  const sp = Math.max(1, Math.round((2 * k) / 3)),
    gw = Math.floor((OP_SCR.w * k) / sp),
    gh = Math.floor((OP_SCR.h * k) / sp);
  return { sp, gw, gh, ox: (OP_SCR.w * k - gw * sp) >> 1, oy: (OP_SCR.h * k - gh * sp) >> 1 };
}
const GLYPH: Record<string, string[]> = {
  P: ['111', '101', '111', '100', '100'],
  D: ['110', '101', '101', '101', '110'],
  K: ['101', '101', '110', '101', '101'],
  S: ['111', '100', '111', '001', '111'],
};
const PIN = ['.###.', '#####', '##.##', '#####', '.###.', '..#..'];
/**
 * PDKS uygulaması ekranı (gw×gh, nötr UI; marka yok): üst bant "PDKS", konum pini + iki gri satır (metin yok), altta
 * büyük NFC dalgası. LED rolünü ekran oynar: `red` bekler, `amber` kart yaklaştı, `green` okundu (tik).
 */
export function phoneScreen(state: PhoneState, gw: number, gh: number) {
  const { c, g } = canvas(gw, gh);
  const px = (col: string, x: number, y: number, w = 1, h = 1) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const acc = { red: '#ff5d73', amber: '#ffb347', green: '#5be0a3' }[state];
  px(state === 'green' ? '#1f6e4c' : state === 'amber' ? '#2e2616' : '#1d2030', 0, 0, gw, gh);
  // üst bant + PDKS
  px('#0d0f15', 0, 0, gw, 7);
  if (gw >= 16) {
    const x0 = (gw - 15) >> 1;
    [...'PDKS'].forEach((ch, i) =>
      GLYPH[ch].forEach((row, j) => {
        for (let k = 0; k < 3; k++) if (row[k] === '1') px('#ffffff', x0 + i * 4 + k, 1 + j);
      }),
    );
  }
  // konum: pin + iki satır yer tutucu çizgi
  PIN.forEach((row, j) => {
    for (let i = 0; i < 5; i++) if (row[i] === '#') px(state === 'green' ? '#ffffff' : acc, 2 + i, 9 + j);
  });
  px('#4a5068', 8, 10, gw - 10, 1);
  px('#363b4f', 8, 12, gw - 13, 1);
  // alt: NFC dalgası (bekler/yaklaştı) ya da tik (okundu)
  const cx = gw >> 1,
    cy = 18 + ((gh - 19) >> 1);
  if (state === 'green') {
    const tick: [number, number][] = [
      [-5, 0],
      [-4, 1],
      [-3, 2],
      [-2, 3],
      [-1, 2],
      [0, 1],
      [1, 0],
      [2, -1],
      [3, -2],
      [4, -3],
      [5, -4],
    ];
    for (const [dx, dy] of tick) px('#ffffff', cx + dx, cy + dy, 2, 2);
  } else {
    const ox = cx - 5;
    px(acc, ox, cy - 1, 2, 2);
    for (const r of [3.5, 6, 8.5])
      for (let y = -9; y <= 9; y++)
        for (let x = 0; x <= 9; x++) {
          const d = Math.sqrt(x * x + y * y);
          if (Math.abs(d - r) < 0.7 && Math.abs(y) <= x * 1.1) px(acc, ox + 1 + x, cy + y);
        }
  }
  // ekranın alt kenarı: durum şeridi
  px(acc, 0, gh - 2, gw, 2);
  return c;
}

/** OF!İŞ pixel logosu (72×38): 4× harf, 1 px dış çizgi, 3 px koyu gölge, her harf pikselinin üst satırı ışık. */
export const LOGO_W = 72,
  LOGO_H = 38;
export function openingLogo(t = 0, text = 'OF!İŞ') {
  const { c, g } = canvas(LOGO_W, LOGO_H),
    s = 4,
    x = 3,
    y = 9;
  const fill = t > 0.5 ? '#ecc84e' : '#ffd84d',
    hi = t > 0.5 ? '#f6e6a0' : '#fff1a8';
  // gölge + dış çizgi: metni çizgi renginde kaydırarak bas
  for (let dy = -1; dy <= 4; dy++) for (let dx = -1; dx <= 1; dx++) ptext(g, text, x + dx, y + dy, OUT, s);
  ptext(g, text, x, y, fill, s);
  // ışık: her dolu bloğun en üst satırı (sol üstten)
  const img = g.getImageData(0, 0, LOGO_W, LOGO_H),
    d = img.data,
    at = (xx: number, yy: number) => (yy * LOGO_W + xx) * 4;
  const isFill = (xx: number, yy: number) =>
    yy >= 0 && d[at(xx, yy)] === parseInt(fill.slice(1, 3), 16) && d[at(xx, yy) + 3] > 0;
  const hiRgb = [1, 3, 5].map((o) => parseInt(hi.slice(o, o + 2), 16));
  const mark: number[] = [];
  for (let yy = 0; yy < LOGO_H; yy++)
    for (let xx = 0; xx < LOGO_W; xx++) if (isFill(xx, yy) && !isFill(xx, yy - 1)) mark.push(at(xx, yy));
  for (const k of mark) [d[k], d[k + 1], d[k + 2]] = hiRgb;
  g.putImageData(img, 0, 0);
  return c;
}

/** Vitrinde ice latte buharı (broşür yalanı: buzlu kahve tütmez). 3 kare, 7×10; büstte `L.steam` noktasına. */
export function steamFrames() {
  const PTS: [number, number][][] = [
    [
      [3, 9],
      [2, 8],
      [2, 7],
      [3, 6],
      [4, 5],
      [4, 4],
      [3, 3],
      [2, 1],
    ],
    [
      [3, 9],
      [4, 8],
      [4, 7],
      [3, 6],
      [2, 5],
      [2, 4],
      [3, 3],
      [4, 2],
      [4, 0],
    ],
    [
      [2, 9],
      [2, 8],
      [3, 7],
      [4, 6],
      [4, 5],
      [3, 4],
      [2, 3],
      [2, 2],
    ],
  ];
  return PTS.map((pts) => {
    const { c, g } = canvas(7, 10);
    pts.forEach(([x, y], i) => {
      g.fillStyle = i < 3 ? '#ffffff' : '#e4f6ff';
      g.fillRect(x, y, 1, 1);
    });
    return c;
  });
}

const hex = (h: string): Rgba => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
  255,
];
/** Döşenebilir 64×64 yağmur (TileSprite): `near` ön, `far` arka; ikisi farklı hızda kayar. */
export function rainTexture(kind: 'near' | 'far') {
  const [head, body] = RAIN_COL[kind];
  return paintMap(rainMap(kind), RAIN_SIZE, RAIN_SIZE, [[0, 0, 0, 0], hex(head), hex(body)]);
}
/** Şimşek karesi (0 öncü, 1 tam, 2 iz), 28×96. Sonra tek kare tam ekran OP_FLASH. */
export function boltTexture(frame: 0 | 1 | 2) {
  return paintMap(boltMap(frame), BOLT_W, BOLT_H, [[0, 0, 0, 0], ...BOLT_COL.map(hex)]);
}

// --- #boot kahraman şeridi: çerçevesiz, sarı fonla kaynaşır; metinsiz yükleme çubuğu sahnenin tezgâhında ---
/**
 * 112×132 kare: telefonda 3 CSS px ölçekte genişliğin ~%84'ü (402 → 336). Logo ayrı şerit (`bootLogoSheet`,
 * "OF!" → "OF!İŞ"), aynı ölçekte kahramanın hemen üstüne.
 */
export const BOOT_W = 112,
  BOOT_H = 132,
  BOOT_FRAMES = 6;
/** tezgâhtaki boş yuva: CSS dolgu çubuğu buraya (sanat pikseli, kare içi) */
export const BOOT_BAR = { x: 6, y: 119, w: 100, h: 4 };
const BOOT_SIP: PinarOpt[] = [
  {},
  { sip: true, level: 0.9 },
  { sip: true, level: 0.65 },
  { sip: true, level: 0.4 },
  { sip: true, level: 0.15 },
  { level: 0.15 },
];

/** Tek kare (i: 0..5), saydam zemin. Broşür baskısı gibi tek renk ailesi: sarı-turuncu siluet, fazla parlak güneş. */
export function bootHeroFrame(i: number) {
  const { c, g } = canvas(BOOT_W, BOOT_H);
  const px = (col: string, x: number, y: number, w = 1, h = 1) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const base = 116; // kule ve siluet tabanı (tezgâhın üst kenarı)
  // fazla parlak güneş: disk + iç halka dolu, dış halka damalı
  const sx = 19,
    sy = 19;
  for (let y = -17; y <= 17; y++)
    for (let x = -17; x <= 17; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= 9) px('#fffbe6', sx + x, sy + y);
      else if (d <= 12) px('#fff3a0', sx + x, sy + y);
      else if (d <= 17 && bayer(x, y) < (17 - d) / 6) px('#fff3a0', sx + x, sy + y);
    }
  // uzak siluet: kenarlara doğru damalı söner (sarı fona karışır)
  const fade = (x: number, y: number) => {
    const e = Math.min(x, BOOT_W - 1 - x) / 14;
    return e >= 1 || (e > 0 && bayer(x, y) < e);
  };
  let s = 977;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let x = 0; x < BOOT_W;) {
    const bw = 6 + Math.floor(r() * 8),
      top = 78 + Math.floor(r() * 22);
    for (let xx = x; xx < Math.min(x + bw, BOOT_W); xx++)
      for (let y = top; y < base; y++)
        if (fade(xx, y)) px(xx === x || y === top ? '#f7c94a' : '#f2b93a', xx, y);
    x += bw + 1 + Math.floor(r() * 3);
  }
  // kardeş kule (sol) ve Kartal Yuvası (sağ): ön yüz turuncu, sol kenar ışık, yan yüz gölge, dış çizgi
  const tower = (x0: number, fx: number, x1: number, top: number, eagle: boolean) => {
    px(OUT, x0 - 1, top - 1, x1 - x0 + 3, base + 1 - top);
    px('#e6a23c', x0, top, fx - x0 + 1, base - top);
    px('#c97f24', fx + 1, top, x1 - fx, base - top);
    px('#ffd06a', x0, top, 1, base - top);
    px('#ffd06a', x0, top, fx - x0 + 1, 1);
    for (let y = top + 5; y < base - 4; y += 4) {
      px('#c97f24', x0 + 1, y, fx - x0, 1);
      for (let x = x0 + 2; x + 2 <= fx; x += 4) px('#ffe98a', x, y + 1, 3, 2);
    }
    // broşür parıltısı: çapraz şerit
    for (let x = x0 + 1; x <= fx; x++)
      for (let y = top + 1; y < base; y++) {
        const d = x - x0 + (y - top) * 0.5;
        if (d > 10 && d < 13) px('#fff6d0', x, y);
      }
    if (eagle) {
      ['100010001', '110111011', '011111110', '001111100', '000101000'].forEach((row, j) => {
        for (let k = 0; k < 9; k++)
          if (row[k] === '1') px(j ? '#fff1a8' : '#ffffff', x0 + 6 + k, top + 4 + j);
      });
      px(OUT, x0 + 3, top - 9, 3, 9);
      px('#ffd06a', x0 + 4, top - 8, 1, 8);
      px('#ff5d73', x0 + 4, top - 9, 1, 1);
    }
  };
  tower(8, 24, 28, 58, false);
  tower(80, 100, 105, 16, true);
  // Pınar (latte içer), alt kesimi tezgâhın arkasında
  const bust = heroBust('pinar', { look: 'headphones', ...BOOT_SIP[i % BOOT_FRAMES] }).canvas;
  g.drawImage(bust, Math.round((BOOT_W - HERO_W) / 2), base + 3 - HERO_H);
  // tezgâh = yükleme çubuğu yuvası: koyu levha, üstte 1 px ışık, içte boş kanal
  px(OUT, 2, base, BOOT_W - 4, 12);
  px('#3c3020', 3, base + 1, BOOT_W - 6, 1);
  px('#2a2216', BOOT_BAR.x, BOOT_BAR.y, BOOT_BAR.w, BOOT_BAR.h);
  px('#5a4a20', 2, base + 12, BOOT_W - 4, 1);
  return c;
}
/** 6 kare yan yana (672×132). */
export function bootHeroSheet() {
  const { c, g } = canvas(BOOT_W * BOOT_FRAMES, BOOT_H);
  for (let i = 0; i < BOOT_FRAMES; i++) g.drawImage(bootHeroFrame(i), i * BOOT_W, 0);
  return c;
}
/** Logo şeridi: kare 0 "OF!", kare 1 "OF!İŞ" (LOGO_W×LOGO_H, aynı başlangıç: İŞ sağa çakılır). */
export function bootLogoSheet() {
  const { c, g } = canvas(LOGO_W * 2, LOGO_H);
  g.drawImage(openingLogo(0, 'OF!'), 0, 0);
  g.drawImage(openingLogo(0), LOGO_W, 0);
  return c;
}
