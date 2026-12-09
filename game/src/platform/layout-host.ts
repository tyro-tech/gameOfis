import { computeLayout, layoutDiffers, needsRebuild, type InputMode, type Layout } from '../ui/layout';
import { hud2On } from '../ui/hud-v2';
import { Access } from '../ui/access';
import { DPR } from './dpr';
import { insets } from './safearea';
import type { Size } from './viewport';

/**
 * Düzen sisteminin platform kabuğu (docs/ux/layout-system.md §2, §9): ekran ölçüsü (platform/viewport.ts), güvenli
 * alan, girdi modu (son pointerdown türü; klavye → fare) ve tam ekran değişimini `computeLayout`'a bağlar.
 *
 * - İlk ölçüm hemen; sonraki değişiklikler `QUIET_MS` sessizlikten sonra yayınlanır (pencere sürüklenirken eski
 *   düzen kalır, titreme yok; uiScale iki ölçüm aynı çıkmadan değişmez).
 * - Aboneler (`subscribe`) yalnız düzen gerçekten değişince çağrılır (`layoutDiffers`).
 */
export const QUIET_MS = 150;
export { needsRebuild };

function firstInput(): InputMode {
  try {
    if (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) return 'touch';
  } catch {
    /* yok say */
  }
  return 'mouse';
}

let size: Size =
  typeof window !== 'undefined' ? { w: window.innerWidth || 1, h: window.innerHeight || 1 } : { w: 1, h: 1 };
let input: InputMode = typeof window !== 'undefined' ? firstInput() : 'mouse';
/** F5D HUD v2 bayrağı (`hud.json v2`, yerel `?hud2`): oturum boyunca sabit */
const HUD2 = hud2On(typeof location !== 'undefined' ? location.search : '');
const compute = (prev?: Layout) => {
  const sa = insets();
  return computeLayout({
    cssW: Math.max(1, size.w),
    cssH: Math.max(1, size.h),
    dpr: DPR,
    safe: { t: sa.top, b: sa.bottom, l: sa.left, r: sa.right },
    input,
    prev,
    hud2: HUD2,
    big: HUD2 && Access.big,
  });
};
let cur: Layout = compute();
let timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<(l: Layout, prev: Layout) => void>();

function commit() {
  timer = undefined;
  const prev = cur,
    next = compute(cur);
  const changed = layoutDiffers(prev, next) || next.world.zoom !== prev.world.zoom;
  cur = next;
  if (changed) for (const fn of [...subs]) fn(cur, prev);
  return changed;
}

export const layout = {
  get current(): Layout {
    return cur;
  },
  get input(): InputMode {
    return input;
  },
  /** ilk boyut (oyun bununla açılır): bekleme yok, yayın yok */
  init(s: Size) {
    size = s;
    cur = compute();
  },
  /** yeni ölçü (viewport.ts watchViewport) */
  setSize(s: Size) {
    size = s;
    this.update();
  },
  /** yeniden hesap isteği; sessizlik sonrası yayınlanır */
  update() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(commit, QUIET_MS);
  },
  /** hemen hesapla ve yayınla (test, tam ekran sonrası); değiştiyse true */
  flush() {
    if (timer) clearTimeout(timer);
    return commit();
  },
  /**
   * Güvenli alanı yeniden oku (sahne kurulurken; iOS'ta env(safe-area-inset-*) açılıştan sonra oturabiliyor). Farklıysa
   * düzen hemen yeniden hesaplanır (yayın yok: çağıran sahne zaten yeni düzenle kuruluyor).
   */
  syncSafe() {
    const sa = insets(),
      k = cur.s,
      c = cur.safe;
    // HUD v2 bölgeleri Büyük yazıyla büyür: ayar değiştiyse sonraki sahne kuruluşunda yeni düzen
    const bigOk = !cur.hud.v2 || cur.hud.v2.big === Access.big;
    if (bigOk && sa.top / k === c.t && sa.bottom / k === c.b && sa.left / k === c.l && sa.right / k === c.r)
      return;
    cur = compute(cur);
  },
  setInput(m: InputMode) {
    if (m === input) return;
    input = m;
    this.update();
  },
  subscribe(fn: (l: Layout, prev: Layout) => void): () => void {
    subs.add(fn);
    return () => subs.delete(fn);
  },
};

// girdi modu: son dokunuş/fare/klavye (yalnız masaüstü düzeninde etkisi var: ulti yeri, tuş ipuçları)
if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointerdown',
    (e) => layout.setInput(e.pointerType === 'touch' ? 'touch' : 'mouse'),
    { capture: true, passive: true },
  );
  window.addEventListener(
    'keydown',
    (e) => {
      // sistem tuşları (sekme değiştirme vb.) girdi modu sayılmaz
      if (!e.metaKey && !e.ctrlKey && !e.altKey) layout.setInput('mouse');
    },
    { capture: true, passive: true },
  );
  document.addEventListener('fullscreenchange', () => layout.update());
}
