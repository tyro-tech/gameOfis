import type Phaser from 'phaser';
import type { PersonaId } from '../data';
import { heroFigure } from '../art/hero-look';
import { HERO_H, HERO_W, heroBust, type BustId } from './heroArt';
import { faceCanvas } from './hero-figure';

/**
 * Portre yuvaları büstten (Cenk 2026-12-02: "Pınar'ın yeni resmi … her yerde"): HUD sol üst, özel terfi kartının
 * ikonu, Sicil listesi, başlıktaki kadro şeridi. Kaynak `ui/heroArt.ts heroBust` (64×72); saha sprite'ı değişmez.
 */
/**
 * Portre çerçeve kuralı (FB4, Cenk 2026-12-03: "yüzlere bu kadar zoom yapma"): yuvada kafanın tamamı + omuz üstü
 * görünür. Yüze kırpma yok; büst, yuvaya en az `PORTRAIT_NEED` büst pikseli sığacak en büyük TAM SAYI fiziksel ölçekle
 * küçülür. Pencere kafanın tepesinin `HEAD_PAD` px üstünden başlar (tepe tuvale değiyorsa üstte boşluk kalır), yatayda
 * ortalı; yuva büstten genişse kenarlar zemin rengiyle boş kalır. Başlık şeridi, HUD (telefon ve PC), terfi özel kartı
 * ve Sicil aynı kuralı kullanır.
 */
export const PORTRAIT_NEED = 48,
  HEAD_PAD = 3;

export interface PortraitFrame {
  /** büst kırpma penceresi (büst pikseli, tuval içinde) */
  cx: number;
  cy: number;
  cw: number;
  ch: number;
  /** fiziksel ölçek (cihaz pikseli / büst pikseli, tam sayı ≥ 1) */
  k: number;
  /** görüntünün sol üst köşesi (mantıksal px, yuvaya göre; büstün 0,0 noktası) ve mantıksal ölçek k / uiK */
  ox: number;
  oy: number;
  scale: number;
}

/**
 * `w`×`h` mantıksal px yuva, `k0` = uiK (cihaz pikseli / mantıksal px, tam sayı), `headTop` = büstte ilk dolu satır.
 * Tüm konumlar cihaz pikseline oturur (bulanık yarım piksel yok). `srcW`×`srcH`: kaynak boyu (v2 figürde daha geniş).
 */
export function portraitFrame(
  w: number,
  h: number,
  k0: number,
  headTop: number,
  full = false,
  srcW = HERO_W,
  srcH = HERO_H,
): PortraitFrame {
  const K0 = Number.isFinite(k0) && k0 > 0 ? k0 : 1,
    pw = Math.max(1, Math.floor((Number.isFinite(w) ? w : 1) * K0)),
    ph = Math.max(1, Math.floor((Number.isFinite(h) ? h : 1) * K0)),
    ht = Math.max(0, Math.min(srcH - 1, Math.round(Number.isFinite(headTop) ? headTop : 0))),
    y0 = ht - HEAD_PAD, // negatif olabilir: tepe tuvalin üstüne değiyor, boşluk yuvada kalır
    // F5P tam büst kipi (PC kimlik kartı, Cenk 2026-12-09 "avatar tam çıkmalı"): tüm büst (genişlik × tepe payından
    // alta) sığacak en büyük tam sayı ölçek; hiç sığmıyorsa (yuva büstten küçük) yüz kuralına düşer
    kFull = full ? Math.floor(Math.min(pw / srcW, ph / (srcH - y0))) : 0,
    k = kFull >= 1 ? kFull : Math.max(1, Math.floor(Math.min(pw, ph) / PORTRAIT_NEED)),
    winW = Math.min(srcW, Math.floor(pw / k)),
    winH = Math.floor(ph / k),
    cx = Math.floor((srcW - winW) / 2),
    cy = Math.max(0, y0),
    ch = Math.max(1, Math.min(srcH - cy, winH - (cy - y0)));
  // fiziksel px: büstün sol üstü = yuva + yatay ortalama − pencere başlangıcı
  const px = Math.floor((pw - winW * k) / 2) - cx * k,
    // tam büstte artan yükseklik üstte ve altta eşit (büst yuvada dikey ortalı)
    py = -y0 * k + (kFull >= 1 ? Math.floor((ph - (srcH - y0) * k) / 2) : 0);
  return { cx, cy, cw: winW, ch, k, ox: px / K0, oy: py / K0, scale: k / K0 };
}

/** Büstte ilk dolu satır (alfa > 0); boşsa 0. `a` RGBA dizisi. */
export function headTopOf(a: ArrayLike<number>, w: number, h: number): number {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 0) return y;
  return 0;
}

/** yüz ikonu figürden kesilen dokuların pencere başlangıcı: yüz merkezinin bu kadar üstü (kaş, saç çizgisi, taç) */
const FOCUS = new Map<string, number>(),
  FOCUS_UP = 24,
  /** yüz merkezinin altında görünmesi gereken pay: çene ve boyun */
  FOCUS_DOWN = 20;

/**
 * Figür ikonunda pencerenin ilk satırı. Baş (topuz, saç) ve çene pencereye birlikte sığıyorsa baştan başlar; dar
 * pencerede yalnız çeneyi gösterecek kadar aşağı iner, en çok `focus` (yüz merkezinin `FOCUS_UP` üstü).
 */
export function focusTop(focus: number, w: number, h: number, k0: number): number {
  const pw = Math.floor(w * k0),
    ph = Math.floor(h * k0),
    k = Math.max(1, Math.floor(Math.min(pw, ph) / PORTRAIT_NEED)),
    rows = Math.floor(ph / k) - HEAD_PAD;
  return Math.max(0, Math.min(focus, focus + FOCUS_UP + FOCUS_DOWN - rows));
}
const TOPS = new Map<string, number>();
/** dokunun kafa tepesi (önbellekli; doku yoksa 0) */
export function headTop(scene: Phaser.Scene, key: string): number {
  const hit = TOPS.get(key);
  if (hit !== undefined) return hit;
  let t = 0;
  try {
    const src = scene.textures.get(key).getSourceImage() as HTMLCanvasElement,
      cx = src.getContext?.('2d');
    if (cx) t = headTopOf(cx.getImageData(0, 0, src.width, src.height).data, src.width, src.height);
  } catch {
    t = 0;
  }
  TOPS.set(key, t);
  return t;
}

/** Görüntüyü yuvaya portre kuralıyla oturt (doku değişince yeniden çağrılır). (x, y) yuvanın sol üstü. */
export function framePortrait(
  img: Phaser.GameObjects.Image,
  x: number,
  y: number,
  w: number,
  h: number,
  topKey?: string,
  full = false,
) {
  // arayüz sahnelerinde kamera zoom'u = uiK (platform/screen.ts uiCamera): cihaz pikseli / mantıksal px
  const z = img.scene.cameras?.main?.zoom ?? 1,
    k0 = Math.abs(z - Math.round(z)) < 1e-6 ? Math.round(z) : z,
    focus = full ? undefined : FOCUS.get(topKey ?? img.texture.key),
    f = portraitFrame(
      w,
      h,
      k0,
      // figür ikonunda dar pencere yüze bakar; tam kipte baştan alta
      focus !== undefined ? focusTop(focus, w, h, k0) : headTop(img.scene, topKey ?? img.texture.key),
      full,
      img.width,
      img.height,
    ),
    X = Math.round(x * k0) / k0,
    Y = Math.round(y * k0) / k0;
  return img
    .setOrigin(0)
    .setScale(f.scale)
    .setCrop(f.cx, f.cy, f.cw, f.ch)
    .setPosition(X + f.ox, Y + f.oy)
    .setData('pf', f);
}

/** yüz ikonunun dokusu (`herobust_<id>`): v2 figürün yüzü (art/hero-look.ts), kaydı yoksa 64×72 büst */
export function bustKey(scene: Phaser.Scene, id: PersonaId) {
  const key = `herobust_${id}`;
  if (!scene.textures.exists(key)) {
    const fig = heroFigure(id);
    if (fig)
      FOCUS.set(key, Math.max(0, fig.face[1] - fig.top - FOCUS_UP)).set(`herosil_${id}`, FOCUS.get(key)!);
    scene.textures.addCanvas(key, fig ? faceCanvas(fig) : heroBust(id as BustId).canvas);
  }
  return key;
}

/** büst portresi: sol üst köşesi (x, y), `w`×`h` yuva; portre kuralı (portraitFrame: kafa + omuz, tam sayı ölçek) */
export function bustImage(
  scene: Phaser.Scene,
  id: PersonaId,
  x: number,
  y: number,
  w: number,
  h: number,
  full = false,
) {
  return framePortrait(scene.add.image(0, 0, bustKey(scene, id)), x, y, w, h, undefined, full);
}
