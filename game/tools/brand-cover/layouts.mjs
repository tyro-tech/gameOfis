// Kadrajlar: her boy ayrı yerleştirilir. Ölçüler tuval pikseli.
// girl: S ölçek, cx yüz ekseni, y figür uzayının sıfırı (topuz tepesi y + 155·S, çene y + 700·S, bardak altı y + 1012·S)
// crew: kapı kenarındaki iki zombinin ölçeği ve yüz hizası; L/R: kapı kenarları; corner: ön duvarın köşeleri
export const LAYOUTS = {
  // telefon mağaza görseli
  'cover-phone-1320x2868': {
    W: 1320,
    H: 2868,
    corner: { l: 110, r: 1150, top: 786, wl: -20, wr: 1340 },
    open: { x0: 110, x1: 1150, y: 966 },
    L: 306,
    R: 956,
    gap: { cx: 630, cy: 1180, r: 1100, k: 1 },
    girl: { S: 1.18, cx: 630, y: 1232 },
    crew: { k: 1, y: 1300 },
    extras: [{ x: 640, y: 1152, r: 5, s: 0.84 }],
    crowd: [
      [486, 1072, 0.66, -8],
      [806, 1066, 0.66, 9],
    ],
    disp: { x: 632, y: 878, k: 0.94 },
    speed: [
      [150, 1410, 130, 1],
      [140, 1438, 90, 1],
      [160, 2010, 120, 1],
      [146, 2040, 80, 1],
      [1112, 1900, 120, -1],
    ],
    logo: { x: 103, y: 46, s: 1.05 },
  },
  // iPad mağaza görseli
  'cover-ipad-2064x2752': {
    W: 2064,
    H: 2752,
    corner: { l: 296, r: 1716, top: 850, wl: -20, wr: 2040 },
    open: { x0: 296, x1: 1716, y: 1030 },
    L: 566,
    R: 1496,
    gap: { cx: 1032, cy: 1300, r: 1300, k: 1.25 },
    girl: { S: 1.46, cx: 1030, y: 1120 },
    crew: { k: 1.28, y: 1420 },
    extras: [
      {
        x: 872,
        y: 1210,
        r: -6,
        s: 0.98,
        hair: 'part',
        mouth: 'oh',
        hairC: ['#6a4a8a', '#8a68ac'],
        suit: '#7d5a78',
        suitD: '#5b3e5a',
      },
      { x: 1192, y: 1230, r: 6, s: 1.04 },
    ],
    crowd: [
      [722, 1150, 0.8, -8],
      [1032, 1130, 0.8, 3],
      [1372, 1150, 0.8, 9],
    ],
    disp: { x: 1006, y: 940, k: 1 },
    speed: [
      [350, 1560, 170, 1],
      [336, 1600, 120, 1],
      [360, 2060, 150, 1],
      [1674, 1960, 150, -1],
    ],
    logo: { x: 412, y: 50, s: 1.17 },
  },
  // link paylaşımı (WhatsApp, X, LinkedIn): ad solda duvarda, sahne sağda
  'cover-share-1200x630': {
    W: 1200,
    H: 630,
    corner: { l: 528, r: 1096, top: 8, wl: 500, wr: 1120 },
    open: { x0: 528, x1: 1096, y: 84 },
    L: 622,
    R: 1016,
    gap: { cx: 818, cy: 220, r: 560, k: 0.54 },
    girl: { S: 0.63, cx: 818, y: 20 },
    crew: { k: 0.5, y: 196 },
    extras: [],
    crowd: [
      [738, 138, 0.36, -8],
      [902, 138, 0.36, 9],
    ],
    disp: { x: 818, y: 46, k: 0.42 },
    speed: [
      [540, 420, 64, 1],
      [534, 434, 44, 1],
    ],
    rail: [512, 540],
    logo: { x: 10, y: 122, s: 0.435 },
  },
  // sosyal medya karesi: ad koridorun önünde durduğu için koyu şeritli logo
  'cover-square-1080x1080': {
    W: 1080,
    H: 1080,
    corner: { l: 104, r: 880, top: 150, wl: 48, wr: 938 },
    open: { x0: 104, x1: 880, y: 250 },
    L: 234,
    R: 798,
    gap: { cx: 516, cy: 480, r: 760, k: 0.8 },
    girl: { S: 0.8, cx: 514, y: 290 },
    crew: { k: 0.8, y: 480 },
    extras: [],
    crowd: [
      [408, 384, 0.6, -8],
      [628, 380, 0.6, 9],
    ],
    speed: [
      [120, 760, 90, 1],
      [114, 782, 60, 1],
      [858, 640, 80, -1],
    ],
    logo: { file: 'logo-survivors', x: 266, y: 14, s: 0.49 },
  },
};
