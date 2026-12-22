// art/cutscenes.js için tipler.
export type Drawable = CanvasImageSource & { width: number; height: number };
export interface Frame {
  /** normal kare */
  n: Drawable;
  /** simsiyah siluet (GM asansör girişi gibi açılışlar için) */
  k: Drawable;
}
export interface SceneEnv {
  SP: Record<string, Frame[]>;
  FR: Record<string, Record<string, Frame[]>>;
  /** v2 karesinde `ox`, `oy`: 40×34 atlas karesine göre taşma payı (art/hero-look.ts `HeroDrawable`) */
  personaFr(anim: string, t: number, dt?: number): Drawable & { ox?: number; oy?: number };
  /** adı verilen kahramanın karesi (çay ocağındaki Murat Bey); `personaFr` ile aynı kaynak */
  npcFr(who: string, anim: string, t: number, dt?: number): Drawable & { ox?: number; oy?: number };
  /** oynanan persona (ör. 'pinar'); kişiye özel ayrıntılar için (Pınar'ın kedisi, T26) */
  persona?: string;
  /** kedi tüyü (yalnız önizleme/katalog; yoksa CAT_DEFAULT) */
  catCoat?: 'tekir' | 'gri' | 'siyah';
}
export interface SceneOpts {
  ev?: boolean;
  alarm?: number | boolean;
  clk?: string;
  walk?: number | boolean;
  /** hava bindirmesi (game/src/art/commute-scenes.ts weather) */
  wx?: string;
  /** hareketi azalt (Ayarlar): titreme, yanıp sönme, savrulma yok (yeni prolog sahneleri) */
  calm?: boolean;
  /** twist kimliği (`murat`: çay ocağında otomat) */
  id?: string;
}
export type SceneFn = (g: CanvasRenderingContext2D, t: number, o: SceneOpts) => void;
export function makeScenes(env: SceneEnv): Record<string, SceneFn>;
export function seeded(s: number): () => number;
export const DIG: Record<string, string>;
export function digits(
  g: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  c: string,
  s?: number,
): void;
/** çizer; dönen değer son harften sonraki x */
export function ptext(
  g: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  c: string,
  s?: number,
): number;
/** 3×5 piksel font: harf → 15 bitlik satır dizisi */
export const PFONT: Record<string, string>;
