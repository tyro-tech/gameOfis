/**
 * Kahramanların kodla çizilmiş v2 görünümleri: tek kayıt (Cenk 2026-12-22). Kayıtlar `art/hero-looks.ts`'te; yeni
 * persona = oraya bir kayıt, sahneler değişmez. Kaydı olmayan persona atlas sprite'ı (40×34) ve 64×72 büstüyle çalışır.
 *
 * - **Saha:** `heroTex` (ilk soruşta üretir) → doku `hero_<spr>`, kare adları atlasla aynı (`<spr>_walk_0`…), çapa karelere
 *   yazılır; aynı adlı atlas animasyonlarının yerine geçer. Animasyonu
 *   oynatmadan önce dokuyu `heroTex` ile sor. Atlas DEĞİŞMEZ: kapak
 *   (`ui/keyart-view.ts`) ve uygulama ikonu eski kareleri kullanır, eski animasyon `atlas:<ad>` olarak durur.
 * - **Büyük figür:** giriş sahneleri, karakter seçimi ve yüz ikonları (`ui/hero-figure.ts`).
 * - **Mürekkep seti** (Cenk 2026-12-22): kareler açılışta çizilmez, `public/assets/heroes*` atlasından gelir
 *   (`npm run game:heroes`, doku `HERO_TEX`). Kayıtta kare yerine atlas adı durur (`ink(...)`), avatarı ayrı karedir.
 *
 * Yalnız çizim: çarpışma, hız, atış ve RNG'ye dokunmaz.
 */
import type Phaser from 'phaser';
import { PERSONA, type PersonaId } from '../data';
import type { Pt } from './cel';
import type { Drawable } from './cutscenes';
import { HERO_LOOKS } from './hero-looks';

/** Çizilmiş kare (saf; RGBA pikselleri istenince üretilir). */
export interface ArtFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Mürekkep setinin atlas dokusu (`public/assets/heroes*`, BootScene yükler). */
export const HERO_TEX = 'hero_ink';
/** Figür karesi: kodla çizim ya da `HERO_TEX` atlasındaki kare adı. */
export type FigureFrame = string | (() => ArtFrame);
/** Büyük figür: kareler çizerin sırasında, roller indisle (uzunlukları personaya göre değişir). */
export interface HeroFigure {
  w: number;
  h: number;
  frames: readonly FigureFrame[];
  /** bekleyiş karesi */
  idle: number;
  /** boss konuşurken sırayla: dinleme; bitince son `loop` kare dönüşümlü sürer (yoksa son kare durur) */
  listen: readonly number[];
  loop?: number;
  /** imza hareketi: [kare, süre ms]; `hit` = vuruş karesinin bu dizideki yeri */
  move: readonly (readonly [number, number])[];
  hit: number;
  /** kendi lafında ağız kareleri (sonuncusu susunca kalır) */
  talk: readonly number[];
  /** bekleyişte yüz merkezi (kare pikseli); eğilen karede yerinden OYNATILMAZ, figür bu noktaya göre durur */
  face: Pt;
  /** sütunlar [sol, sağ]: `body` bekleyiş (seçim ve giriş ekranında ortalanır), `wide` boss sahnesinde bütün kareler */
  body: Pt;
  wide: Pt;
  /** bekleyişte ilk dolu satır */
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
    /** kodla çizilen kareler; null = `HERO_TEX` atlasında aynı adla hazır */
    frames: Readonly<Record<string, () => ArtFrame>> | null;
    /** `<spr>_attack` içinde elden çıkış karesi: atış anında animasyon buradan başlar */
    hit: number;
  };
  figure: HeroFigure;
  /** 64×72 avatar karesi (`HERO_TEX`); yoksa yüz ikonu figürden kesilir */
  avatar?: string;
}

const LOOK = HERO_LOOKS;
/** atlas adı (`spr`) → kayıt */
const BY_SPR = new Map(
  (Object.entries(LOOK) as [PersonaId, HeroLook][]).map(([id, look]) => [PERSONA[id].spr, look]),
);

export const heroLook = (id: PersonaId): HeroLook | null => LOOK[id] ?? null;
export const heroFigure = (id: PersonaId): HeroFigure | null => LOOK[id]?.figure ?? null;
/** Kareleri atlastan gelen iki kat ayrıntılı figür (240×184). */
export const isInk = (g: HeroFigure): boolean => typeof g.frames[g.idle] === 'string';
/** Ölçek hesabında başın üstündeki boş satır: mürekkep kadrosunda kişinin saçı değil ortak pay (en uzun saç, 3 satır); herkes aynı ölçekte çıkar. */
export const scaleTop = (fig: HeroFigure) => (isInk(fig) ? 3 : fig.top);
export const heroAvatar = (id: PersonaId): string | null => LOOK[id]?.avatar ?? null;

/** Atlas karesinde çapa (piksel): sahnelerin 40×34 varsayan yerleri bu noktaya göre hizalanır. */
export const ATLAS_ANCHOR: Readonly<Pt> = [20, 31];
/** Kahramanın dünyadaki kutusu, çapaya göre (balon, ok ve ulti göstergesi engeli): kare boş payını saymaz. */
const BODY = { x: -20, y: -34, w: 40, h: 37 };

const texKey = (spr: string) => `hero_${spr}`;
/**
 * Personanın saha karelerinin dokusu: mürekkep setinde `HERO_TEX`, kodla çizilende `hero_<spr>`, değilse atlas. Doku ve animasyonlar ilk soruşta bir kez
 * üretilir (persona başına ~0,5 MB): açılış on bir personayı birden çizmez.
 */
export const heroTex = (scene: Phaser.Scene, spr: string) => {
  buildHero(scene, spr);
  const key = BY_SPR.get(spr)?.field.frames === null ? HERO_TEX : texKey(spr);
  return scene.textures.exists(key) ? key : 'sp';
};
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

/** Yerine yenisi geçecek atlas animasyonunun eski hâli `atlas:<ad>` olarak kalır (kapak onu oynatır). */
export function keepAtlasAnim(scene: Phaser.Scene, key: string) {
  const old = scene.anims.exists(key) ? scene.anims.get(key) : null;
  if (!old || scene.anims.exists(`atlas:${key}`)) return;
  scene.anims.create({
    key: `atlas:${key}`,
    frames: old.frames.map((f) => ({ key: f.textureKey, frame: f.textureFrame })),
    frameRate: old.frameRate,
    repeat: old.repeat,
  });
}
/** Boot, atlas animasyonlarından sonra: v2 çizimi yerine geçecek kahraman animasyonları. */
export function keepAtlasAnims(scene: Phaser.Scene) {
  for (const look of BY_SPR.values()) for (const a of Object.keys(look.field.anims)) keepAtlasAnim(scene, a);
}
/** Personanın saha dokusu ve animasyonları (bir kez). Aynı adlı atlas animasyonunun yerine geçer. */
function buildHero(scene: Phaser.Scene, spr: string) {
  const look = BY_SPR.get(spr),
    T = scene.textures;
  if (!look) return;
  const { anims, frames } = look.field,
    key = frames ? texKey(spr) : HERO_TEX;
  if (frames ? T.exists(key) || !drawField(T, key, look.field, frames) : !T.exists(key)) return;
  for (const [a, d] of Object.entries(anims)) {
    // atlas dokusu ortaktır: kurulduğu dokudan değil animasyonun kendisinden anlaşılır
    if (scene.anims.get(a)?.frames[0]?.textureKey === key) continue;
    if (scene.anims.exists(a)) scene.anims.remove(a); // eskisi `atlas:<ad>` olarak durur (`keepAtlasAnims`)
    scene.anims.create({
      key: a,
      frames: Array.from({ length: d.n }, (_, i) => ({ key, frame: `${a}_${i}` })),
      frameRate: d.fps,
      repeat: d.repeat,
    });
  }
}
/** Kodla çizilen saha kareleri tek dokuya; tuval yoksa false (atlas çizimi kalır). */
function drawField(
  T: Phaser.Textures.TextureManager,
  key: string,
  { w, h, anchor }: HeroLook['field'],
  frames: Readonly<Record<string, () => ArtFrame>>,
): boolean {
  const COLS = 7,
    names = Object.keys(frames),
    cv = document.createElement('canvas');
  cv.width = w * COLS;
  cv.height = h * Math.ceil(names.length / COLS);
  const g = cv.getContext('2d');
  if (!g) return false;
  names.forEach((n, i) => {
    const im = g.createImageData(w, h);
    im.data.set(frames[n]().pixels());
    g.putImageData(im, (i % COLS) * w, Math.floor(i / COLS) * h);
  });
  const tex = T.addCanvas(key, cv);
  if (!tex) return false;
  names.forEach((n, i) => {
    const f = tex.add(n, 0, (i % COLS) * w, Math.floor(i / COLS) * h, w, h);
    if (!f) return;
    f.customPivot = true;
    f.pivotX = anchor.x;
    f.pivotY = anchor.y;
  });
  return true;
}
/** Mürekkep atlasındaki kare kendi tuvalinde (siluet, rim ve portre tuval okur); kare yoksa boş tuval. */
export function atlasCanvas(scene: Phaser.Scene, name: string, w: number, h: number): HTMLCanvasElement {
  const cv = document.createElement('canvas'),
    T = scene.textures;
  cv.width = w;
  cv.height = h;
  if (T.exists(HERO_TEX) && T.get(HERO_TEX).has(name)) {
    const f = T.get(HERO_TEX).get(name);
    cv.getContext('2d')?.drawImage(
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
  }
  return cv;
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
