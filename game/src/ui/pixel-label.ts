/**
 * Dünya zeminine yazılan pixel etiket (FB6, Kartal Yuvası tabelası): Pixelify 8 px = 1 dünya pikseli, kendi
 * tuvalimizde çizilir ve ikili piksele indirilir (kenar yumuşatması yok), 1 px düşen gölge eklenir. Phaser Text
 * (çözünürlük 1) yazıyı bulanık ölçekliyor, "İ" noktasını üstten kırpıyordu; burada üst pay elle verilir.
 *
 * Font Tiny5 (OFL, @fontsource; HUD `of-num` atlasının kaynağı): 8 px'te tam 1 piksel ızgara, büyük harf 5 px, Türkçe
 * harfler latin-ext dosyasında. Pixelify 8 px'te 1 piksele inince E/K/Ş bozuluyordu (ızgarası daha ince).
 */
import tinyLatin from '@fontsource/tiny5/files/tiny5-latin-400-normal.woff2?url';
import tinyExt from '@fontsource/tiny5/files/tiny5-latin-ext-400-normal.woff2?url';

/** Tabela fontu ailesi (yalnız bu modül kaydeder) */
export const LABEL_FONT = '"OF Tabela"';
let ready: Promise<void> | null = null;
/** Tiny5'i (latin + latin-ext) bir kez yükler; font yoksa (eski tarayıcı) sessizce geçer. */
export function labelFontReady(): Promise<void> {
  ready ??= Promise.all(
    [
      new FontFace('OF Tabela', `url(${tinyLatin})`, { unicodeRange: 'U+0000-00FF' }),
      new FontFace('OF Tabela', `url(${tinyExt})`, { unicodeRange: 'U+0100-024F' }),
    ].map((f) => f.load().then((x) => void document.fonts.add(x))),
  )
    .then(() => undefined)
    .catch(() => undefined);
  return ready;
}

/** Tiny5 8 px satır ölçüsü: taban çizgisinin üstü (İ noktası dahil 7) + 1 pay; satır 9 (Ş çengeli 1) */
export const LABEL_ASC = 8;
export const LABEL_LINE = 9;

/**
 * RGBA tamponunu ikili piksele indirir: alfa ≥ 128 dolgu rengi, değilse saydam; dolgunun sağ-altına (1,1) komşu
 * boş piksele gölge rengi. Saf; yerinde değiştirir.
 */
export function binarize(
  px: Uint8ClampedArray,
  w: number,
  h: number,
  fill: [number, number, number],
  shadow: [number, number, number],
) {
  const on = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) on[i] = px[i * 4 + 3] >= 128 ? 1 : 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        o = i * 4,
        sh = !on[i] && x > 0 && y > 0 && on[i - w - 1];
      const c = on[i] ? fill : sh ? shadow : null;
      if (c) {
        px[o] = c[0];
        px[o + 1] = c[1];
        px[o + 2] = c[2];
        px[o + 3] = 255;
      } else px[o + 3] = 0;
    }
  return px;
}

const rgb = (hex: number): [number, number, number] => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];

/** Çizim büyütmesi: yazı 4 kat büyük çizilir, her pikselin ortasından örneklenir (yarım piksel kayması eşikte harfi bozmaz) */
const UP = 4;

/** Satırları ortalanmış pixel etiket tuvali (her satır LABEL_LINE yüksek, gölge için +1 px). `px`: yazı boyu (8). */
export function pixelLabelCanvas(lines: string[], family: string, px: number, fill: number, shadow: number) {
  const big = document.createElement('canvas'),
    g = big.getContext('2d')!,
    font = `${px * UP}px ${family}`;
  g.font = font;
  // harf harf tam piksel adımla (kesirli adım harfleri yarım piksele düşürüyordu)
  const adv = (ch: string) => Math.round(g.measureText(ch).width / UP),
    lineW = (l: string) => [...l].reduce((n, ch) => n + adv(ch), 0),
    w = Math.max(...lines.map(lineW)) + 2,
    h = lines.length * LABEL_LINE + 1;
  big.width = w * UP;
  big.height = h * UP;
  g.font = font;
  g.fillStyle = '#fff';
  g.textBaseline = 'alphabetic';
  lines.forEach((l, i) => {
    let x = Math.floor((w - 1 - lineW(l)) / 2);
    for (const ch of l) {
      g.fillText(ch, x * UP, (i * LABEL_LINE + LABEL_ASC) * UP);
      x += adv(ch);
    }
  });
  const src = g.getImageData(0, 0, big.width, big.height).data,
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const cg = c.getContext('2d')!,
    img = cg.createImageData(w, h);
  // fontun piksel ızgarası tuvale göre kayık olabilir: örnek noktasının evresini, örneklerin en "ikili" (0 ya da 255'e
  // en yakın) olduğu yerden seç
  const at = (x: number, y: number, px: number, py: number) =>
    src[((y * UP + py) * big.width + x * UP + px) * 4 + 3];
  let best = [UP / 2, UP / 2],
    cost = Infinity;
  for (let py = 0; py < UP; py++)
    for (let px = 0; px < UP; px++) {
      let n = 0;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) n += Math.min(at(x, y, px, py), 255 - at(x, y, px, py));
      if (n < cost) [cost, best] = [n, [px, py]];
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) img.data[(y * w + x) * 4 + 3] = at(x, y, best[0], best[1]);
  binarize(img.data, w, h, rgb(fill), rgb(shadow));
  cg.putImageData(img, 0, 0);
  return c;
}
