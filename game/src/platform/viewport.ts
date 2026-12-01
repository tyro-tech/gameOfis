/**
 * Görünür alan boyutu (CSS px) ve değişince haber verme.
 *
 * Kök neden (2026-12-01, Cenk: "PWA'da altta adres çubuğu kadar boşluk"): iOS ana ekran uygulamasında (standalone,
 * `black-translucent` + `viewport-fit=cover`) WebKit yerleşim alanını (initial containing block) ekrandan durum çubuğu
 * kadar KISA kuruyor: iPhone 17'de ekran 874, `innerHeight`, `100%`, `position: fixed; inset: 0` hepsi ~812. Yani
 * `#game` kutusu da kısa; ondan ölçmek (ilk düzeltme) boşluğu kapatmadı. Uygulama penceresi iPhone'da her zaman tüm
 * ekrandır: iOS standalone'da genişlik ekranınkiyle aynı ve yükseklik biraz kısaysa yükseklik `screen`den alınır,
 * `--app-h` CSS değişkeniyle `html/body/#game/#boot` o yüksekliğe uzatılır (index.html). iPad bölünmüş ekran/Stage
 * Manager'da genişlik ekrandan farklı olduğu için dokunulmaz; Android ve masaüstünde hiç devreye girmez.
 *
 * Tek bir olaya güvenilmez: ResizeObserver + resize + visualViewport + pageshow + orientationchange + görünür olma +
 * açılıştan sonra birkaç gecikmeli ölçüm. Boyut değişmediyse geri çağırma yapılmaz.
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

/**
 * iOS standalone'da kısa kalan yükseklik en çok bu kadar uzatılır (CSS px): durum çubuğu / Dynamic Island payı
 * (~47–62) + pay. Daha büyük fark gerçek bir pencere farkıdır (klavye, bölünmüş ekran): dokunulmaz.
 */
export const MAX_GAP = 140;

/**
 * Uygulamanın kaplaması gereken boyut. `box` yerleşim alanı, `screen` ekran (iOS'ta `screen.width/height` yönle
 * değişmez), `iosApp` iOS ana ekran uygulaması mı. Yalnız iOS uygulamasında, genişlik ekranın o yöndeki kenarıyla
 * aynıyken ve yükseklik en çok `MAX_GAP` kısayken yükseklik ekrana tamamlanır; diğer her durumda `box` aynen döner.
 */
export function fillScreen(box: Size, screen: Size, iosApp: boolean): Size {
  if (!iosApp || box.w <= 0 || box.h <= 0) return box;
  const long = Math.round(Math.max(screen.w, screen.h)),
    short = Math.round(Math.min(screen.w, screen.h));
  if (!(long > 0 && short > 0)) return box;
  const full = box.h >= box.w ? { w: short, h: long } : { w: long, h: short };
  const gap = full.h - box.h;
  return Math.abs(box.w - full.w) <= 1 && gap > 0 && gap <= MAX_GAP ? { w: box.w, h: full.h } : box;
}

/** iOS ana ekran uygulaması mı (Safari sekmesi ya da Capacitor değil). */
export function isIosApp(): boolean {
  const n = navigator as Navigator & { standalone?: boolean };
  if (n.standalone === true) return true;
  const ios = /iPhone|iPad|iPod/.test(n.userAgent) || (/Macintosh/.test(n.userAgent) && n.maxTouchPoints > 1);
  try {
    return (
      ios &&
      (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)
    );
  } catch {
    return false;
  }
}

/** Açılıştan sonra yeniden ölçme anları (ms): iOS standalone'da doğru boyut bir süre sonra oturuyor. */
export const SETTLE_MS = [100, 500, 1500] as const;
/** Dönme sonrası ölçüm gecikmesi (ms): iOS `orientationchange` anında eski boyutu bildirir. */
const ORIENT_MS = 350;

/** Yerleşim alanı (CSS px): `html` istemci boyutu (`--app-h`'den etkilenmez), yoksa pencere. */
function layoutBox(): Size {
  const de = document.documentElement;
  return pickSize(de ? { w: de.clientWidth, h: de.clientHeight } : null, {
    w: window.innerWidth,
    h: window.innerHeight,
  });
}

/**
 * Uygulamanın gerçek boyutu (CSS px). Yan etki: iOS standalone'da yerleşim alanı kısaysa `--app-h` yazılır
 * (index.html `html/body/#game/#boot` yüksekliği), değilse silinir. `el` geriye uyum için; ölçü `html`den alınır.
 */
export function measure(_el?: HTMLElement | null): Size {
  const box = layoutBox();
  const s = fillScreen(box, { w: screen.width, h: screen.height }, isIosApp());
  const st = document.documentElement?.style;
  if (st) {
    if (s.h > box.h) {
      st.setProperty('--app-h', `${s.h}px`);
      if (window.scrollY) window.scrollTo(0, 0); // belge yerleşim alanından uzun: kaymış kalmasın
    } else st.removeProperty('--app-h');
  }
  return s;
}

/**
 * Boyutu izle; değişince `onChange` çağrılır (aynı boyut iki kez bildirilmez). `el` ResizeObserver ile izlenir
 * (`html` de). `start` ilk bilinen boyuttur (oyun onunla açıldı). Dönen fonksiyon dinleyicileri kaldırır.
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
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null;
  if (ro) {
    if (el) ro.observe(el);
    ro.observe(document.documentElement);
  }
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
