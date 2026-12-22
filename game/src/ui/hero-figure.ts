/**
 * Kahramanın büyük figürü sahnelerde (art/hero-look.ts `HeroFigure`): boss karşılaşması (ui/vs-intro.ts), kahraman
 * girişi, karakter seçimi ve yüz ikonları. Doku kare başına bir kez üretilir; kaydı olmayan persona 64×72 büstüyle
 * (`ui/heroArt.ts heroBust`) çalışır. Kare seçimi saf (Vitest: art/hero-look.test.ts).
 */
import type Phaser from 'phaser';
import { atlasCanvas, heroFigure, type ArtFrame, type HeroFigure } from '../art/hero-look';
import type { PersonaId } from '../data';
import { HERO_COL } from './heroArt';
import { rimTexture } from './vs-fx';

/** Figür karesinin dokusu (`herofig_<id>_<i>`); çağıran kaydın varlığını bilir (`heroFigure`). */
export function figureTexture(scene: Phaser.Scene, id: PersonaId, i: number): string {
  const key = `herofig_${id}_${i}`;
  if (scene.textures.exists(key)) return key;
  const g = heroFigure(id)!,
    src = g.frames[i];
  scene.textures.addCanvas(
    key,
    typeof src === 'string' ? atlasCanvas(scene, src, g.w, g.h) : paint(src(), g.w, g.h),
  );
  return key;
}
/** Kodla çizilen kare `w`×`h` tuvale, (ox, oy) kaydırmasıyla. */
function paint(f: ArtFrame, w: number, h: number, ox = 0, oy = 0): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d')!,
    im = g.createImageData(f.w, f.h);
  im.data.set(f.pixels());
  g.putImageData(im, ox, oy);
  return cv;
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

/** Avatarı olmayan personada yüz ikonunun kaynağı: figürün bekleyiş karesi, yüz ortada (HUD, kadro şeridi, Sicil, terfi kartı). */
export function faceCanvas(fig: HeroFigure): HTMLCanvasElement | null {
  const src = fig.frames[fig.idle];
  if (typeof src === 'string') return null;
  const half = Math.min(fig.face[0], fig.w - fig.face[0]);
  return paint(src(), half * 2, fig.h - fig.top, half - fig.face[0], -fig.top);
}

/** Karşılaşmada figürün saati (kartın kendi saati, ms). */
export interface FigClock {
  /** sahneye girdiği an: dinleme kareleri buradan `at`'e dek sırayla oynar */
  from: number;
  /** imza hareketinin başı */
  at: number;
  /** karşı lafın tam yazıldığı an (ağız kareleri) ve bittiği an (okuma dahil) */
  typed: number;
  end: number;
  /** söz kareleri oynasın mı (karşılaşma; kahraman girişinde söz yok) */
  talk: boolean;
  /** hareketi azalt: tek durağan poz */
  calm: boolean;
}
/** imza hareketi başlamadan önceki en uzun dinleme adımı, ağız adımı, söz bitince ağzın kapanma payı (ms) */
export const FIG_LISTEN = 420,
  FIG_MOUTH = 130,
  FIG_MOUTH_TAIL = 500;
/** dinleme: bekleyişte arada bir (döngü, pay; ms) */
const SIP = 2600,
  SIP_MS = 900;
type Roles = Pick<HeroFigure, 'idle' | 'listen' | 'loop' | 'move' | 'hit' | 'talk'>;
/** imza hareketinin vuruş karesine kadar geçen süre ve toplamı (ms) */
export const moveHit = (g: Roles) => g.move.slice(0, g.hit).reduce((a, m) => a + m[1], 0);
export const moveMs = (g: Roles) => g.move.reduce((a, m) => a + m[1], 0);
/** Bekleyiş karesi: arada bir dinleme karesi (yudum, not, bakış). */
export const restFrame = (g: Roles, ms: number): number =>
  ((ms % SIP) + SIP) % SIP >= SIP - SIP_MS ? g.listen[0] : g.idle;
/** Dinleme: kareler sırayla, `room` ms'ye sığacak adımla; bitince son `loop` kare dönüşümlü (yoksa son kare durur). */
export function listenFrame(g: Roles, ms: number, room = Infinity): number {
  const n = g.listen.length,
    i = Math.max(0, Math.floor(ms / Math.min(FIG_LISTEN, room / n)) || 0);
  if (i < n) return g.listen[i];
  const k = g.loop ?? 1;
  return g.listen[n - k + ((i - n) % k)];
}
/** Dinleyerek girer; sırası gelince imza hareketi → kendi lafı (ağız kareleri) → lafı bitince yine dinler. */
export function figureFrame(g: Roles, c: FigClock, el: number): number {
  if (c.calm) return g.idle;
  let t = el - c.at;
  if (t < 0) return listenFrame(g, el - c.from, c.at - c.from);
  for (const [f, ms] of g.move) {
    if (t < ms) return f;
    t -= ms;
  }
  if (el >= c.end) return restFrame(g, el - Math.max(c.end, c.at + moveMs(g)));
  if (!c.talk) return g.idle;
  const m = g.talk.length;
  // laf hareket sırasında yazılmış olsa da ağız kareleri bir süre görünür
  return g.talk[
    el < c.typed + FIG_MOUTH_TAIL || t < 2 * FIG_MOUTH_TAIL ? Math.floor(t / FIG_MOUTH) % m : m - 1
  ];
}
