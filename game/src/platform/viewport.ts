/**
 * Görünür alan boyutu (CSS px) ve değişince haber verme.
 *
 * Neden: iOS ana ekran PWA'sında (standalone) açılışta `window.innerHeight` kısa gelebiliyor ve ardından `resize`
 * olayı hiç gelmiyor; tuval bir kez kısa boyutlanıp altta boş şerit kalıyordu (2026-12-01, Cenk). Gerçek alan
 * `#game` kutusudur (index.html: `position: fixed; inset: 0`): boyut ondan okunur, `innerWidth/innerHeight` yalnız
 * yedektir. Tek bir olaya güvenilmez: ResizeObserver + resize + visualViewport + pageshow + orientationchange +
 * görünür olma + açılıştan sonra birkaç gecikmeli ölçüm. Boyut değişmediyse geri çağırma yapılmaz.
 */
export interface Size {
  w: number;
  h: number;
}

/** Kutu ölçüsü geçerliyse (iki kenar > 0, sonlu) onu, değilse pencere ölçüsünü al; tam sayı CSS px. */
export function pickSize(rect: Size | null, inner: Size): Size {
  const okRect = !!rect && rect.w > 0 && rect.h > 0 && Number.isFinite(rect.w) && Number.isFinite(rect.h);
  const s = okRect ? rect! : inner;
  return { w: Math.max(0, Math.round(s.w)), h: Math.max(0, Math.round(s.h)) };
}

/** Eski ve yeni boyut farklı mı (ilk ölçüm her zaman "farklı"). */
export const sizeChanged = (a: Size | null, b: Size) => !a || a.w !== b.w || a.h !== b.h;

/** Açılıştan sonra yeniden ölçme anları (ms): iOS standalone'da doğru boyut bir süre sonra oturuyor. */
export const SETTLE_MS = [100, 500, 1500] as const;
/** Dönme sonrası ölçüm gecikmesi (ms): iOS `orientationchange` anında eski boyutu bildirir. */
const ORIENT_MS = 350;

/** `el` kutusunun boyutu (CSS px); kutu yoksa/boşsa pencere. */
export function measure(el: HTMLElement | null): Size {
  const r = el?.getBoundingClientRect();
  return pickSize(r ? { w: r.width, h: r.height } : null, { w: window.innerWidth, h: window.innerHeight });
}

/**
 * `el` kutusunu izle; boyutu değişince `onChange` çağrılır (aynı boyut iki kez bildirilmez). `start` ilk bilinen
 * boyuttur (oyun onunla açıldı). Dönen fonksiyon dinleyicileri kaldırır.
 */
export function watchViewport(el: HTMLElement | null, start: Size, onChange: (s: Size) => void): () => void {
  let last: Size | null = start;
  const check = () => {
    const s = measure(el);
    if (s.w <= 0 || s.h <= 0 || !sizeChanged(last, s)) return; // 0 boyut (arka plan): WebGL çöker, atla
    last = s;
    onChange(s);
  };
  const timers: ReturnType<typeof setTimeout>[] = SETTLE_MS.map((ms) => setTimeout(check, ms));
  const later = () => timers.push(setTimeout(check, ORIENT_MS));
  const onVis = () => {
    if (!document.hidden) check();
  };
  const onOrient = () => {
    check();
    later();
  };
  const ro = typeof ResizeObserver !== 'undefined' && el ? new ResizeObserver(check) : null;
  if (ro && el) ro.observe(el);
  const vv = window.visualViewport;
  window.addEventListener('resize', check);
  window.addEventListener('pageshow', check);
  window.addEventListener('orientationchange', onOrient);
  document.addEventListener('visibilitychange', onVis);
  vv?.addEventListener('resize', check);
  return () => {
    timers.forEach(clearTimeout);
    ro?.disconnect();
    window.removeEventListener('resize', check);
    window.removeEventListener('pageshow', check);
    window.removeEventListener('orientationchange', onOrient);
    document.removeEventListener('visibilitychange', onVis);
    vv?.removeEventListener('resize', check);
  };
}
