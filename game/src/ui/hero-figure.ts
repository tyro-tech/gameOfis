/**
 * Kahramanın büyük figürü sahnelerde (art/hero-look.ts `HeroFigure`): boss karşılaşması (ui/vs-intro.ts), kahraman
 * girişi, karakter seçimi ve yüz ikonları. Doku kare başına bir kez üretilir; kaydı olmayan persona 64×72 büstüyle
 * (`ui/heroArt.ts heroBust`) çalışır. Kare seçimi saf (Vitest: art/hero-look.test.ts).
 */
import type Phaser from 'phaser';
import { FIG, heroFigure, type HeroFigure } from '../art/hero-look';
import type { PersonaId } from '../data';
import { HERO_COL } from './heroArt';
import { rimTexture } from './vs-fx';

/** Figür karesinin dokusu (`herofig_<id>_<i>`); çağıran kaydın varlığını bilir (`heroFigure`). */
export function figureTexture(scene: Phaser.Scene, id: PersonaId, i: number): string {
  const key = `herofig_${id}_${i}`;
  if (scene.textures.exists(key)) return key;
  const f = heroFigure(id)!.frames[i](),
    cv = document.createElement('canvas');
  cv.width = f.w;
  cv.height = f.h;
  const g = cv.getContext('2d')!,
    im = g.createImageData(f.w, f.h);
  im.data.set(f.pixels());
  g.putImageData(im, 0, 0);
  scene.textures.addCanvas(key, cv);
  return key;
}
const rimCol = (id: PersonaId) => parseInt((HERO_COL[id] ?? '#ff8fb1').slice(1), 16);
/** Boss karşılaşmasındaki hali: persona renginde rim (kare her yanda 2 px büyür). */
export const figureRim = (scene: Phaser.Scene, id: PersonaId, i: number) =>
  rimTexture(scene, figureTexture(scene, id, i), rimCol(id));

/** Karşılaşma karelerini önceden, birer birer üret (boss gelince takılma olmasın). */
export function warmFigure(scene: Phaser.Scene, id: PersonaId, everyMs = 180) {
  const n = heroFigure(id)?.frames.length ?? 0;
  if (!n) return;
  let i = 0;
  scene.time.addEvent({ delay: everyMs, repeat: n - 1, callback: () => void figureRim(scene, id, i++) });
}

/** Yüz ikonunun kaynağı: figürün bekleyiş karesi, yüz ortada (HUD, kadro şeridi, Sicil, terfi kartı). */
export function faceCanvas(fig: HeroFigure): HTMLCanvasElement {
  const f = fig.frames[FIG.idle](),
    half = Math.min(fig.face[0], fig.w - fig.face[0]),
    cv = document.createElement('canvas');
  cv.width = half * 2;
  cv.height = fig.h - fig.top;
  const g = cv.getContext('2d')!,
    im = g.createImageData(f.w, f.h);
  im.data.set(f.pixels());
  g.putImageData(im, half - fig.face[0], -fig.top);
  return cv;
}

/** Karşılaşmada figürün saati (kartın kendi saati, ms). */
export interface FigClock {
  /** imza hareketinin başı: yerine oturduğu an */
  at: number;
  /** karşı lafın bittiği an (okuma dahil) */
  end: number;
  /** gerilme ve fırlatma karelerinin süresi */
  wind: number;
  act: number;
  /** imza sonrası kare (story) ekrana sığıyor mu */
  after: boolean;
  /** hareketi azalt: tek durağan poz */
  calm: boolean;
}
export const FIG_WIND = 190,
  FIG_ACT = 480;
/** dinleme: bekleyişte arada bir yudum (döngü, yudum payı; ms) */
const SIP = 2600,
  SIP_MS = 900;
/** Bekleyiş karesi: arada bir yudumlar. */
export const restFrame = (ms: number): number =>
  ((ms % SIP) + SIP) % SIP >= SIP - SIP_MS ? FIG.listen : FIG.idle;
/** Yudumlayarak girer, kendi lafında gerilir → fırlatır (→ sığıyorsa story), lafı bitince yine dinler. */
export function figureFrame(c: FigClock, el: number): number {
  if (c.calm) return FIG.idle;
  const t = el - c.at;
  if (t < 0) return FIG.listen;
  if (t < c.wind) return FIG.wind;
  if (t < c.wind + c.act) return FIG.act;
  if (el < c.end) return c.after ? FIG.after : FIG.idle;
  return restFrame(el - Math.max(c.end, c.at + c.wind + c.act));
}
