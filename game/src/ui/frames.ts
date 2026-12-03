import Phaser from 'phaser';

/**
 * Pixel çerçeveler (docs/art/graphics-roadmap.md G3): düğme ve panel zeminleri NineSlice ile ölçeklenir, köşeler
 * bozulmaz. Doku kodla çizilir (sanat pikseli = 2 CSS px): 1 px dış çizgi, yuvarlatılmış piksel köşe, üstte ışık
 * satırı, altta 2 satır gölge (basılabilir his). NineSlice yalnız WebGL'de; Canvas'ta düz dikdörtgene düşer.
 */
export type FrameKind = 'btn' | 'btn2' | 'paper' | 'dark' | 'danger';
interface Spec {
  out: string;
  body: string;
  hi: string;
  sh: string;
  /** sağ üst köşede kıvrık kâğıt */
  fold?: string;
}
const SPECS: Record<FrameKind, Spec> = {
  btn: { out: '#15171c', body: '#ffd84d', hi: '#fff3b0', sh: '#c9a227' },
  btn2: { out: '#4a4262', body: '#241f33', hi: '#3a3352', sh: '#141019' },
  paper: { out: '#15171c', body: '#f4f0e6', hi: '#ffffff', sh: '#d8cdb2', fold: '#d8cdb2' },
  dark: { out: '#3a3450', body: '#1e1a2b', hi: '#2c2640', sh: '#14111d' },
  // Fazla Mesai başlat düğmesi (docs/ux/playtests/2026-12-02-mode-picker, kare C: koyu kırmızı)
  danger: { out: '#d4344c', body: '#6e1a28', hi: '#8a2636', sh: '#3b0c15' },
};
const N = 12, // doku kenarı (sanat pikseli)
  S = 5, // dilim (sanat pikseli)
  K = 2; // sanat pikseli → CSS px

function art(sp: Spec) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = N * K;
  const g = cv.getContext('2d')!;
  const px = (x: number, y: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x * K, y * K, K, K);
  };
  // kıvrık köşe (kâğıt): sağ üstte F sanat piksellik köşe kesilir (köşegenin dışı boş), köşegen dış çizgi, içinde
  // katlanan üçgen. Eskiden üçgen çerçevenin İÇİNE çizilip köşe dolu kalıyordu; köşegen tek başına 1 px "kaçak"
  // nokta gibi okunuyordu (UX denetimi 2026-12-01 #9).
  const F = 3,
    d0 = N - 1 - F; // köşegen: x − y = d0 (üst kenarda x = d0, sağ kenarda y = F)
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const edgeX = x === 0 || x === N - 1,
        edgeY = y === 0 || y === N - 1;
      if (edgeX && edgeY) continue; // yuvarlak köşe: köşe pikseli boş
      if (sp.fold && x >= d0 && y <= F) {
        const k = x - y - d0;
        if (k > 0) continue; // kesilen köşe
        if (k === 0) px(x, y, sp.out);
        else px(x, y, sp.fold); // katlanan üçgen
        continue;
      }
      if (edgeX || edgeY) px(x, y, sp.out);
      else if (y === 1) px(x, y, sp.hi);
      else if (y >= N - 3) px(x, y, sp.sh);
      else px(x, y, x === 1 ? sp.hi : sp.body);
    }
  return cv;
}

/** Çerçeve dokularını kur (BootScene). */
export function buildFrames(scene: Phaser.Scene) {
  for (const [k, sp] of Object.entries(SPECS))
    if (!scene.textures.exists(`fr_${k}`)) scene.textures.addCanvas(`fr_${k}`, art(sp));
}

/**
 * Ölçeklenen çerçeve (merkez orijin). WebGL'de NineSlice; değilse düz dikdörtgen (aynı ana renk).
 * Dönen nesne interaktif yapılabilir (setInteractive).
 */
export function frame(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: FrameKind,
): Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle {
  const cut = S * K;
  if (scene.game.renderer.type === Phaser.WEBGL && scene.textures.exists(`fr_${kind}`))
    return scene.add.nineslice(
      x,
      y,
      `fr_${kind}`,
      undefined,
      Math.max(w, cut * 2 + 2),
      Math.max(h, cut * 2 + 2),
      cut,
      cut,
      cut,
      cut,
    );
  const sp = SPECS[kind];
  return scene.add
    .rectangle(x, y, w, h, parseInt(sp.body.slice(1), 16))
    .setStrokeStyle(2, parseInt(sp.out.slice(1), 16));
}

/** Basma hissi: dokununca hafif küçülür, bırakınca geri (yalnız ölçek; konuma dokunmaz, tween'lerle çakışmaz). */
export function pressable(target: Phaser.GameObjects.Container, hit: Phaser.GameObjects.GameObject) {
  hit.on('pointerdown', () => target.setScale(0.96));
  const up = () => target.setScale(1);
  hit.on('pointerup', up);
  hit.on('pointerout', up);
}

/** Kenar kararması: ortası saydam, kenarlara doğru koyu (256×256, ekrana gerilir; yumuşak geçiş istenen tek doku). */
export function vignetteTexture(scene: Phaser.Scene) {
  const key = 'fx_vignette';
  if (!scene.textures.exists(key)) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const g = cv.getContext('2d')!,
      gr = g.createRadialGradient(128, 128, 70, 128, 128, 182);
    gr.addColorStop(0, 'rgba(14,12,22,0)');
    gr.addColorStop(1, 'rgba(14,12,22,0.55)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    scene.textures.addCanvas(key, cv);
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  return key;
}

/**
 * Yumuşak ışık lekesi (radyal, beyaz → saydam, 32×32); renk tint ile verilir. Monitör ışığı (systems/office.ts) ve
 * silah/efekt ışığı (systems/glow.ts) aynı dokuyu paylaşır: additive, shader/preFX yok.
 */
export function glowTexture(scene: Phaser.Scene) {
  const key = 'fx_glow';
  if (!scene.textures.exists(key)) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 32;
    const g = cv.getContext('2d')!,
      gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    scene.textures.addCanvas(key, cv);
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  return key;
}
