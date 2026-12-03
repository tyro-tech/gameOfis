/**
 * iOS ses bağlamını uyandırma kararları (saf; systems/audio.ts kullanır, birim testli).
 *
 * iOS'ta (özellikle ana ekran PWA'sı) arka plandan dönünce, kilit/arama/Siri sonrası `AudioContext` 'suspended' ya
 * da 'interrupted' kalır; dokunuşsuz `resume()` reddedilir. Bazen durum 'running' görünür ama çıkış ölüdür: bu
 * yüzden görünür olunca ilk dokunuşta bağlam bir kez "tekmelenir" (suspend → resume + sessiz örnek).
 */
/**
 * Ses bağlamını uyandıran kullanıcı jestleri (belgeye bağlanır). Tuş da sayılır: PC'de ilk girdi Enter/Space
 * olabilir; ilk açılış dokunuşsuz geldiği için ses o ilk jestle başlar (Cenk 2026-12-03: "ses ilk dokunuşla başlasın").
 */
export const GESTURES = ['pointerdown', 'touchend', 'keydown'] as const;

export type CtxState = AudioContextState | 'interrupted';
export type WakeAction = 'none' | 'resume' | 'kick';

export interface WakeOpts {
  muted: boolean;
  hidden: boolean;
  /** arka plandan / bfcache'ten dönüldü, ilk dokunuş henüz olmadı */
  stale: boolean;
}

/** Kullanıcı dokunuşunda ne yapılsın. 'closed' bağlam geri gelmez (Phaser'ın yeniden kurması gerekir). */
export function wakeAction(state: CtxState, o: WakeOpts): WakeAction {
  if (o.muted || o.hidden || state === 'closed') return 'none';
  if (state !== 'running') return 'resume'; // suspended | interrupted
  return o.stale ? 'kick' : 'none';
}

/** iOS ses oturumu türü: ses açıkken 'playback' (Zil/Sessiz anahtarı Web Audio'yu susturmasın), kapalıyken
 *  'ambient' (oyun kullanıcının müziğini kesmesin). */
export const sessionType = (muted: boolean, silent: boolean): 'playback' | 'ambient' =>
  muted || silent ? 'ambient' : 'playback';

/** Uyku dönüşü bekleyen efektler: en çok bu kadar tutulur ve bu kadar eskiyse çalınmaz. */
export const PENDING_MAX = 4;
export const PENDING_AGE_MS = 300;

/** Kuyruğa ekle (aynı ad tekrar edilmez, sınır aşılırsa en eski düşer). Yeni dizi döner. */
export function enqueue<T>(q: { n: T; at: number }[], n: T, at: number): { n: T; at: number }[] {
  const out = q.filter((x) => x.n !== n);
  out.push({ n, at });
  return out.slice(-PENDING_MAX);
}
/** Hâlâ taze olanlar (çalınacaklar). */
export const fresh = <T>(q: { n: T; at: number }[], now: number) =>
  q.filter((x) => now - x.at <= PENDING_AGE_MS).map((x) => x.n);
