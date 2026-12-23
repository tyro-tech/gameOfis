/**
 * Arayüz v3 ortak parçaları, sahne tarafı: pano, düğme yüzü, sekme, evrak kartı, dolum çubuğu, etiket, kaşe, form satırı,
 * masa zemini. Çizim `ui/kit-ink.ts` (saf); dokular BootScene'de bir kez kurulur (`buildKit`), dokuz dilimle ölçeklenir.
 * Ekranlar parçayı çağırır, kendi kutusunu çizmez. Koordinat: `panel`/`bar` sol üst, `frame` (ui/frames.ts) merkez.
 */
import Phaser from 'phaser';
import { GLYPH, KIT, KIT_ART, KIT_TILE, num, type Art } from './kit-ink';

type Tex = { cut: Art['cut']; w: number; h: number };
const META = new Map<string, Tex>();

function put(scene: Phaser.Scene, key: string, a: { w: number; h: number; px: Uint8ClampedArray }) {
  if (scene.textures.exists(key)) return;
  const cv = document.createElement('canvas');
  cv.width = a.w;
  cv.height = a.h;
  const g = cv.getContext('2d')!,
    im = g.createImageData(a.w, a.h);
  im.data.set(a.px);
  g.putImageData(im, 0, 0);
  scene.textures.addCanvas(key, cv);
}
const key = (k: string) => `kit_${k}`;

/** Bütün parça dokuları (BootScene; ~0,3 MB). Terfi ekranı açılırken doku üretilmez. */
export function buildKit(scene: Phaser.Scene) {
  for (const [k, mk] of Object.entries(KIT_ART)) {
    if (META.has(k) && scene.textures.exists(key(k))) continue;
    const a = mk();
    META.set(k, { cut: a.cut, w: a.w, h: a.h });
    put(scene, key(k), a);
  }
  for (const [k, mk] of Object.entries(KIT_TILE))
    if (!scene.textures.exists(key(k))) put(scene, key(k), mk());
}

export type Face = Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle;
const FLAT: Record<string, string> = { btn: KIT.yellow, danger: KIT.red, dark: '#25223c', folder: KIT.kraft };

/** Dokuz dilimli parça, sol üst köşesi (x, y). WebGL yoksa düz kutu. */
export function panel(scene: Phaser.Scene, k: string, x: number, y: number, w: number, h: number): Face {
  const m = META.get(k);
  if (scene.game.renderer.type !== Phaser.WEBGL || !m || !scene.textures.exists(key(k)))
    return scene.add
      .rectangle(x, y, w, h, num(FLAT[k] ?? KIT.paper))
      .setOrigin(0)
      .setStrokeStyle(2, num(KIT.ink));
  // dilimler kutuya sığmıyorsa orantılı kısalır (köşe süsü kırpılır, taşmaz)
  const [l, r, t, b] = m.cut,
    kx = Math.min(1, (w - 1) / (l + r)),
    ky = Math.min(1, (h - 1) / (t + b));
  return scene.add
    .nineslice(
      x,
      y,
      key(k),
      undefined,
      w,
      h,
      Math.floor(l * kx),
      Math.floor(r * kx),
      Math.floor(t * ky),
      Math.floor(b * ky),
    )
    .setOrigin(0);
}

/** Masa zemini: mürekkep moru, yarım ton noktalı; tam ekran */
export function desk(scene: Phaser.Scene, W: number, H: number) {
  return scene.add.tileSprite(0, 0, W, H, key('desk')).setOrigin(0);
}
export const tile = (scene: Phaser.Scene, k: string, x: number, y: number, w: number, h: number) =>
  scene.add.tileSprite(x, y, w, h, key(k)).setOrigin(0);

/** 7×7 tür işareti, merkez (cx, cy) */
export function glyph(scene: Phaser.Scene, k: string, cx: number, cy: number, col: string = KIT.ink, s = 2) {
  const g = scene.add.graphics().fillStyle(num(col), 1);
  (GLYPH[k] ?? []).forEach((r, j) =>
    [...r].forEach((c, i) => {
      if (c === '#') g.fillRect(Math.round(cx - 3.5 * s) + i * s, Math.round(cy - 3.5 * s) + j * s, s, s);
    }),
  );
  return g;
}

/** Renkli küçük etiket (kontur mürekkep, gövde `col`), sol üst (x, y) */
export function tag(scene: Phaser.Scene, x: number, y: number, w: number, h: number, col: string) {
  const p = panel(scene, 'tag', x, y, w, h);
  if (p instanceof Phaser.GameObjects.NineSlice) p.setTint(num(col));
  else p.setFillStyle(num(col));
  return p;
}

/**
 * Dolum çubuğu süsü: kâğıt yuva (dolgunun altında), çapraz çizgi + ışık + uç çizgisi (dolgunun üstünde), kontur en üstte.
 * Dolgu dikdörtgeni çağıranın (oyun kodu genişliğini sürer); `sync` her kare dolgunun genişliğini okur.
 */
export function bar(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number,
  /** yuvanın tonu (sarı dolgu krem yuvada kaybolur: mürekkep moru) */
  well: string = KIT.paperHi,
): {
  fill: Phaser.GameObjects.Rectangle;
  parts: Phaser.GameObjects.GameObject[];
  sync: () => void;
} {
  const track = panel(scene, 'track', x - 1, y - 1, w + 2, h + 2),
    fill = scene.add.rectangle(x + 1, y + 1, 0, h - 2, color).setOrigin(0),
    st = tile(scene, 'stripe', x + 1, y + 1, 1, h - 2),
    hi = scene.add.rectangle(x + 4, y + 3, 0, 2, 0xffffff, 0.55).setOrigin(0),
    end = scene.add.rectangle(x, y + 1, 2, h - 2, num(KIT.ink)).setOrigin(0),
    tube = panel(scene, 'tube', x - 1, y - 1, w + 2, h + 2);
  if (track instanceof Phaser.GameObjects.NineSlice) track.setTint(num(well));
  let last = -1;
  const sync = () => {
    const fw = Math.round(fill.width);
    if (fw === last) return;
    last = fw;
    st.setVisible(fw > 0).setSize(Math.max(1, fw), h - 2);
    hi.setVisible(fw > 10).width = Math.max(0, fw - 8);
    end.setVisible(fw > 2 && fw < w - 4).x = x + 1 + fw;
  };
  sync();
  return { fill, parts: [track, fill, st, hi, end, tube], sync };
}

/**
 * Lastik kaşe dokusu: kelime, çift çerçeve, −8° eğim ve mürekkep boşluğu düşük çözünürlükte bir kez çizilir (yarı
 * saydam piksel yok), tam sayı ×2 büyür: dururken döndürme olmadığından piksel ızgarada kalır. İ'nin noktası ayrı
 * çizilir ve üstünde pay bırakılır (yoksa nokta çerçeveye yapışır, kelime noktasız okunur).
 */
export function stampKey(scene: Phaser.Scene, label: string, col: string = KIT.red, px = 20) {
  const k = `kit_stamp_${label}_${col}_${px}`;
  if (scene.textures.exists(k)) return k;
  const cv = document.createElement('canvas'),
    m = cv.getContext('2d')!,
    small = px < 16,
    dot = Math.max(2, Math.round(px * 0.15)),
    gap = small ? 1 : 2,
    tall = /[İÖÜĞ]/.test(label) ? Math.max(0, dot + gap + 1 - (small ? 3 : 2)) : 0,
    font = `800 ${px}px Rubik, system-ui, sans-serif`;
  m.font = font;
  const tw = Math.ceil(m.measureText(label).width) + label.length,
    bw = tw + (small ? 10 : 16),
    bh = px + (small ? 7 : 8) + tall,
    a = (-8 * Math.PI) / 180,
    W = Math.ceil(bw * Math.cos(a) + bh * Math.abs(Math.sin(a))) + 2,
    H = Math.ceil(bw * Math.abs(Math.sin(a)) + bh * Math.cos(a)) + 2;
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.translate(W / 2, H / 2);
  g.rotate(a);
  g.strokeStyle = g.fillStyle = '#000';
  g.lineWidth = small ? 2 : 3;
  g.strokeRect(-bw / 2 + 1.5, -bh / 2 + 1.5, bw - 3, bh - 3);
  g.lineWidth = 1;
  if (!small) g.strokeRect(-bw / 2 + 4.5, -bh / 2 + 4.5, bw - 9, bh - 9);
  g.font = font;
  g.textBaseline = 'middle';
  let x = -tw / 2 + 0.5;
  const by = 1.5 + tall / 2;
  for (const ch of label) {
    const M = g.measureText(ch === 'İ' ? 'I' : ch);
    g.fillText(ch === 'İ' ? 'I' : ch, x, by);
    if (ch === 'İ') {
      const w = M.actualBoundingBoxRight + M.actualBoundingBoxLeft;
      g.fillRect(x - M.actualBoundingBoxLeft, by - M.actualBoundingBoxAscent - gap - dot, w, dot);
    }
    x += M.width + 1;
  }
  const im = g.getImageData(0, 0, W, H),
    n = num(col);
  for (let y = 0; y < H; y++)
    for (let i = 0; i < W; i++) {
      const o = (y * W + i) * 4,
        // aşınmış mürekkep: sabit desen (her açılışta aynı)
        worn = (i * 7 + y * 13 + ((i * y) % 11)) % 29 === 0 || (i * 3 + y * 5) % 53 === 0;
      const on = im.data[o + 3] > 110 && !worn;
      im.data.set([(n >> 16) & 255, (n >> 8) & 255, n & 255, on ? 255 : 0], o);
    }
  g.putImageData(im, 0, 0);
  scene.textures.addCanvas(k, cv);
  return k;
}
export const stampImg = (scene: Phaser.Scene, label: string, col?: string) =>
  scene.add.image(0, 0, stampKey(scene, label, col)).setScale(2);

/** Ataş (dosyayı ve fotoğrafı tutar): 16×38, sol üst (x, y) */
export function clip(scene: Phaser.Scene, x: number, y: number) {
  const g = scene.add.graphics();
  const ring = (i: number, j: number, w: number, h: number, c: number, t: number) => {
    g.fillStyle(c, 1);
    g.fillRect(x + i + 2, y + j, w - 4, t).fillRect(x + i + 2, y + j + h - t, w - 4, t);
    g.fillRect(x + i, y + j + 2, t, h - 4).fillRect(x + i + w - t, y + j + 2, t, h - 4);
  };
  ring(0, 0, 16, 38, num(KIT.ink), 6);
  ring(2, 2, 12, 34, 0xe6e8f0, 2);
  ring(5, 9, 6, 20, num(KIT.ink), 2);
  g.fillStyle(0xffffff, 1).fillRect(x + 2, y + 6, 2, 9);
  return g;
}
