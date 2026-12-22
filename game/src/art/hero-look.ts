/**
 * Kahramanların kodla çizilmiş v2 görünümleri: tek kayıt (Cenk 2026-12-22, önce Pınar; kalan personalar aynı biçimde
 * gelir). Yeni persona = çizim dosyasında bir `HeroLook` + aşağıdaki `LOOK`'a BİR satır; sahneler değişmez. Kaydı
 * olmayan persona atlas sprite'ı (40×34) ve 64×72 büstüyle aynen çalışır.
 *
 * - **Saha:** BootScene `buildHeroes` → doku `hero_<spr>`, kare adları atlasla aynı (`<spr>_walk_0`…), çapa karelere
 *   yazılır; aynı adlı atlas animasyonlarının yerine geçer. Sahne dokuyu `heroTex` ile sorar. Atlas DEĞİŞMEZ: kapak
 *   (`ui/keyart-view.ts`) ve uygulama ikonu eski kareleri kullanır, eski animasyon `atlas:<ad>` olarak durur.
 * - **Büyük figür:** giriş sahneleri, karakter seçimi ve yüz ikonları (`ui/hero-figure.ts`).
 *
 * Yalnız çizim: çarpışma, hız, atış ve RNG'ye dokunmaz.
 */
import type Phaser from 'phaser';
import { PERSONA, type PersonaId } from '../data';
import type { Pt } from './cel';
import type { Drawable } from './cutscenes';
import { PINAR_LOOK } from './pinar-art';

/** Çizilmiş kare (saf; RGBA pikselleri istenince üretilir). */
export interface ArtFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Büyük figürün kare sırası (`HeroFigure.frames`); her persona aynı sırayı çizer. */
export const FIG = { idle: 0, listen: 1, wind: 2, act: 3, after: 4 } as const;
export interface HeroFigure {
  w: number;
  h: number;
  /** `FIG` sırasıyla: bekleyiş, dinleme (yudum), gerilme, imza hareketi (fırlatma), sonrası (story) */
  frames: readonly (() => ArtFrame)[];
  /** bekleyişte yüz merkezi (kare pikseli) */
  face: Pt;
  /** ekranda kalması gereken sütunlar [sol, sağ]: `body` bekleyiş + gerilme (yüz, bardak), `wide` + sonrası karesi */
  body: Pt;
  wide: Pt;
  /** ilk dolu satır */
  top: number;
  /** imza hareketinde parçacıkların çıktığı nokta */
  burst: Pt;
}
export interface HeroLook {
  field: {
    w: number;
    h: number;
    /** çapa (oran); ayak hizası eski kareyle aynı dünya noktası */
    anchor: { x: number; y: number };
    anims: Readonly<Record<string, { n: number; fps: number; repeat: number }>>;
    frames: Readonly<Record<string, () => ArtFrame>>;
    /** `<spr>_attack` içinde elden çıkış karesi: atış anında animasyon buradan başlar */
    hit: number;
  };
  figure: HeroFigure;
}

const LOOK: Partial<Record<PersonaId, HeroLook>> = {
  pinar: PINAR_LOOK,
};

export const heroLook = (id: PersonaId): HeroLook | null => LOOK[id] ?? null;
export const heroFigure = (id: PersonaId): HeroFigure | null => LOOK[id]?.figure ?? null;

/** Atlas karesinde çapa (piksel): sahnelerin 40×34 varsayan yerleri bu noktaya göre hizalanır. */
export const ATLAS_ANCHOR: Readonly<Pt> = [20, 31];
/** Kahramanın dünyadaki kutusu, çapaya göre (balon, ok ve ulti göstergesi engeli): kare boş payını saymaz. */
const BODY = { x: -20, y: -34, w: 40, h: 37 };

const texKey = (spr: string) => `hero_${spr}`;
/** Personanın saha karelerinin dokusu: kayıtlıysa `hero_<spr>`, değilse atlas. */
export const heroTex = (scene: Phaser.Scene, spr: string) =>
  scene.textures.exists(texKey(spr)) ? texKey(spr) : 'sp';
/** Eski atlas animasyonu (kapak): yerine geçilmişse `atlas:<ad>`. */
export const atlasAnim = (scene: Phaser.Scene, key: string) =>
  scene.anims.exists(`atlas:${key}`) ? `atlas:${key}` : key;

/** Saha sprite'ının gövde kutusu (dünya). */
export const heroBody = (s: { x: number; y: number }) => ({
  x: s.x + BODY.x,
  y: s.y + BODY.y,
  width: BODY.w,
  height: BODY.h,
});

/** Atış anı: animasyon elden çıkış karesinden başlar; o kare hâlâ ekrandaysa (art arda silahlar) yeniden kurulmaz. */
export function playThrow(ps: Phaser.GameObjects.Sprite, id: PersonaId) {
  const key = `${PERSONA[id].spr}_attack`,
    hit = LOOK[id]?.field.hit;
  if (hit === undefined) return void ps.play(key, true);
  const a = ps.anims;
  // currentFrame.index 1'den başlar
  if (a.isPlaying && a.currentAnim?.key === key && (a.currentFrame?.index ?? 0) <= hit + 2) return;
  ps.play({ key, startFrame: hit });
}

/** Boot: kayıtlı personaların saha dokusu ve animasyonları. Atlas animasyonlarından SONRA çağrılır. */
export function buildHeroes(scene: Phaser.Scene) {
  const T = scene.textures,
    COLS = 7;
  for (const [id, look] of Object.entries(LOOK) as [PersonaId, HeroLook][]) {
    const key = texKey(PERSONA[id].spr),
      { w, h, anchor, anims, frames } = look.field,
      names = Object.keys(frames);
    if (T.exists(key)) continue;
    const cv = document.createElement('canvas');
    cv.width = w * COLS;
    cv.height = h * Math.ceil(names.length / COLS);
    const g = cv.getContext('2d');
    if (!g) continue; // tuval yoksa atlas çizimi kalır
    names.forEach((n, i) => {
      const im = g.createImageData(w, h);
      im.data.set(frames[n]().pixels());
      g.putImageData(im, (i % COLS) * w, Math.floor(i / COLS) * h);
    });
    const tex = T.addCanvas(key, cv);
    if (!tex) continue;
    names.forEach((n, i) => {
      const f = tex.add(n, 0, (i % COLS) * w, Math.floor(i / COLS) * h, w, h);
      if (!f) return;
      f.customPivot = true;
      f.pivotX = anchor.x;
      f.pivotY = anchor.y;
    });
    for (const [a, d] of Object.entries(anims)) {
      const old = scene.anims.exists(a) ? scene.anims.get(a) : null;
      if (old) {
        scene.anims.create({
          key: `atlas:${a}`,
          frames: old.frames.map((f) => ({ key: f.textureKey, frame: f.textureFrame })),
          frameRate: old.frameRate,
          repeat: old.repeat,
        });
        scene.anims.remove(a);
      }
      scene.anims.create({
        key: a,
        frames: Array.from({ length: d.n }, (_, i) => ({ key, frame: `${a}_${i}` })),
        frameRate: d.fps,
        repeat: d.repeat,
      });
    }
  }
}

/** 160×90 ara sahne tuvaline çizilen kahraman karesi: `ox`, `oy` atlas karesine göre taşma payı (eski karede yok). */
export type HeroDrawable = Drawable & { ox?: number; oy?: number };
const SLOTS = new Map<string, HeroDrawable[]>();
/** Personanın saha kareleri tuval olarak (ara sahne, kovulma sahnesi); kaydı yoksa null. */
export function heroCanvases(scene: Phaser.Scene, spr: string, anim: string): HeroDrawable[] | null {
  const key = heroTex(scene, spr);
  if (key === 'sp') return null;
  const id = `${spr}_${anim}`,
    hit = SLOTS.get(id);
  if (hit) return hit;
  const tex = scene.textures.get(key),
    out: HeroDrawable[] = [];
  for (let i = 0; tex.has(`${id}_${i}`); i++) {
    const f = tex.get(`${id}_${i}`),
      cv = document.createElement('canvas') as HTMLCanvasElement & { ox?: number; oy?: number };
    cv.width = f.cutWidth;
    cv.height = f.cutHeight;
    cv.getContext('2d')!.drawImage(
      f.source.image as CanvasImageSource,
      f.cutX,
      f.cutY,
      f.cutWidth,
      f.cutHeight,
      0,
      0,
      f.cutWidth,
      f.cutHeight,
    );
    cv.ox = Math.round(f.pivotX * f.cutWidth) - ATLAS_ANCHOR[0];
    cv.oy = Math.round(f.pivotY * f.cutHeight) - ATLAS_ANCHOR[1];
    out.push(cv);
  }
  if (!out.length) return null;
  SLOTS.set(id, out);
  return out;
}
