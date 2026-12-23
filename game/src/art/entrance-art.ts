import type { Note } from '../systems/cue';
import type { Cel, Pt } from './cel';

/**
 * Boss giriş sahnesinin veri sözleşmesi (Cenk 2026-12-22): her boss kendi karelerini ve imza hareketinin zamanlarını
 * verir, sahneyi motor kurar (ui/boss-entrance.ts). Yeni boss: `art/<boss>-entrance.ts` içinde bir `EntranceArt` +
 * `art/boss-entrances.ts`'te bir satır. Burada yalnız tip ve saf kare seçimi (Vitest: entrance-art.test.ts).
 */
export interface EntranceSpec {
  /** birim başına kare pikseli (ince piksel çizim 2); ölçülerin hepsi birimde kalır. Yoksa 1 */
  px?: number;
  /** kare boyu ve ayak tabanı (kare pikseli); figür kare ortasına göre durur */
  w: number;
  h: number;
  foot: number;
  /** telefonda ekrana sığması gereken orta sütun sayısı (kollar, savuruş izi bunun dışına taşabilir) */
  core: number;
  /** imza hareketi: kare ve sahne başından anı (ms, artan). Hazırlık → çekiş → `hitAt`'te donan poz */
  move: readonly { ms: number; f: string }[];
  hitAt: number;
  /** donan pozun döngüsü (kumaş, ışık) ve kare süresi */
  hold: readonly string[];
  holdMs: number;
  /** hazırlıkta parıltı: anı, noktası; bakış kesitinin karesi ve kutusu (x, y, w, h). Hepsi kare pikseli */
  glint: { ms: number; at: Pt; f: string; eye: readonly [number, number, number, number] };
  /** patlama ışığının çıktığı nokta */
  burst: Pt;
  /**
   * donan pozun okunması gereken kutusu: yüz + ana aksesuar (x, y, w, h; kare pikseli). Vuruş yakınlaşması onu ekrandan
   * taşırmaz, öndeki saçılan nesne örtmez (ui/entrance-layout.ts `punchFit`, `hidesMain`)
   */
  main: readonly [number, number, number, number];
  /** telefonda ekrandan geniş donan poz: korunan kenar (yoksa taşma iki kenara paylaşılır; ui/entrance-layout.ts) */
  lean?: 'left';
  /** VS duruşu: 64×72 büst kutusunun kare içindeki sol üst köşesi; konuşma, dinleme, göz kırpma kareleri */
  vs: {
    at: Pt;
    talk: readonly string[];
    rest: string;
    blink: string;
    /** VS damgasının örtmemesi gereken aksesuar (x, y, w, h; kare pikseli, rim dahil); yoksa damga yerinde kalır */
    keep?: readonly [number, number, number, number];
  };
  /** kısa sürüm (aynı boss'la 3. karşılaşmadan sonra): VS yerine otururken görünen kare */
  quick: string;
  /**
   * İmza hareketinin sentez sesi (isteğe bağlı; systems/cue.ts): `glint` parıltıda, `draw` savuruş başında (kısa sürümde
   * girişte), `hit` donan pozda. Hareketi azaltta yalnız `hit`, kısık.
   */
  sound?: { glint?: readonly Note[]; draw?: readonly Note[]; hit?: readonly Note[] };
  /** patlamada saçılan nesne: sayısı ve kendi birim başına pikseli (yoksa 1) */
  prop?: { n: number; px?: number };
}
/** Kodla çizilen kareleriyle (prolog, ince piksel çizimin kaynağı). Oyunun sahnesi kareleri atlastan okur. */
export interface EntranceArt extends EntranceSpec {
  frames: Record<string, () => Cel>;
  /** saçılan nesnenin dönen kareleri */
  prop?: { frames: readonly (() => Cel)[]; n: number; px?: number };
}

/** Sahne saatinde (ms) figürün karesi. `calm` (hareketi azalt): yalnız hazırlık pozu ve donan poz, ara kare yok. */
export function moveFrame(a: EntranceSpec, el: number, calm = false): string {
  if (el >= a.hitAt) {
    if (calm) return a.hold[0];
    return a.hold[Math.floor((el - a.hitAt) / a.holdMs) % a.hold.length];
  }
  if (calm) return a.move[0].f;
  let f = a.move[0].f;
  for (const m of a.move) if (el >= m.ms) f = m.f;
  return f;
}

/** VS yarısında kare: `from`–`to` arası konuşur, sonra dinler; ara sıra göz kırpar. */
export function vsFrameOf(a: EntranceSpec, el: number, from: number, to: number): string {
  if (el >= from && el < to) return a.vs.talk[Math.floor((el - from) / 105) % a.vs.talk.length];
  const t = el > to ? (el - to) % 1700 : 0;
  return t > 700 && t < 830 ? a.vs.blink : a.vs.rest;
}
