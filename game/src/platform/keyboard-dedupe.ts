/**
 * Phaser 4.2.1 klavye yeniden oynatma hatasına karşı yama (T18).
 *
 * `KeyboardManager` her tuş olayını ortak `queue`'ya iter ve HEMEN `MANAGER_PROCESS` yayar; `KeyboardPlugin.update`
 * kuyruğun TAMAMINI baştan işler. Kuyruk yalnız oyun adımının sonunda (`POST_STEP`) boşalır. Aynı karede ikiden çok tuş
 * olayı gelirse (yavaş kare, hızlı ←→ ya da →+Enter) önceki olaylar yeniden yayımlanır: "çift kopya savunması" yalnız
 * ARDIŞIK aynı olayı atlar. Sonuç: tek basışa iki `keydown` (← → ile iki sıra atlar, Enter'dan önceki → tekrar işler).
 * Kanıt: `game/src/platform/keyboard-dedupe.test.ts` ve `game/tests/modes.mjs` ("tek karede").
 *
 * Yama: her eklenti örneği, bu kuyruk dizisinden kaçını zaten işlediğini tutar; `update` yalnız yeni olayları işler
 * (kuyruğun dizisi her adımın sonunda yenilendiği için sayaç kendiliğinden sıfırlanır). Sahne başına tutulur: karede
 * sonradan açılan sahne de kuyruğu baştan görür, eskisi gibi.
 */
interface KeyboardPluginLike {
  manager: { queue: unknown[] };
  update: () => void;
}
const PATCHED = Symbol.for('ofis.dedupeKeyboard');

export function dedupeKeyboard(proto: { update: () => void }): void {
  const p = proto as { update: () => void; [PATCHED]?: boolean };
  if (p[PATCHED]) return;
  p[PATCHED] = true;
  const original = p.update;
  const seen = new WeakMap<object, { queue: unknown[]; done: number }>();
  p.update = function (this: KeyboardPluginLike) {
    const full = this.manager.queue;
    let st = seen.get(this);
    if (!st || st.queue !== full) seen.set(this, (st = { queue: full, done: 0 }));
    if (st.done >= full.length) return;
    // asıl `update` yalnız henüz işlenmemiş olayları görür
    this.manager.queue = full.slice(st.done);
    try {
      original.call(this);
    } finally {
      this.manager.queue = full;
    }
    st.done = full.length;
  };
}
