/**
 * E2 grup uyarı rozetinin yerleşimi (saf; Phaser yok, Vitest `wave-warn-place.test.ts`). Birim: arayüz mantıksal
 * pikseli (UIScene). Kaynak çerçevenin içindeyse rozet kaynağın üstünde (kapı noktası), değilse çerçeve kenarında
 * kaynak yönünde, kaynağa bakan küçük okla (boss ekran dışı okuyla aynı çerçeve; boss oku büyük kırmızı daire, bu
 * küçük sarı dikdörtgen). Rozet oyuncuyu, boss çubuğunu, bildirimi ve birbirini örtmez: çakışırsa kenar boyunca
 * kaydırılır, yer yoksa o kare çizilmez (örtmektense yok).
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Rozetlerin durabileceği iç alan (HUD bantları, başparmak bölgesi ve yan paylar dışı). */
export interface WarnFrame {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface WarnIn {
  /** kaynağın ekran noktası (çerçeve dışında olabilir) */
  sx: number;
  sy: number;
  /** rozet ölçüsü */
  w: number;
  h: number;
}

export interface WarnOut extends Rect {
  /** 'on': kaynak ekranda (rozet kapıda), 'edge': ekran dışı (kenarda ok) */
  kind: 'on' | 'edge';
  /** kaynağa yön (radyan) */
  ang: number;
  /** ok ucu (edge; 'on'da rozetin merkezi) */
  ax: number;
  ay: number;
}

/** uyarı sarısı */
export const WARN_FILL = 0xffcf3a;
/** ok yanıp sönme sıklığı (tam açık-kapalı döngü / sn); en çok 3 */
export const BLINK_HZ = 2;

/** Çizilecek uyarı (arayüz mantıksal px; kaynak ekran noktası çerçeve dışında olabilir). */
export interface WarnDraw {
  sx: number;
  sy: number;
  n: number;
  icon: string;
  /** temalı grup etiketi (Narrative; şimdilik null): varsa sayının önünde aynı satırda */
  label: string | null;
  /** uyarının yaşı (gerçek sn) */
  age: number;
}

/** Rozet metni: etiket varsa "Etiket ×8", yoksa "×8". */
export const warnText = (n: number, label: string | null) =>
  `${label ? `${label} ` : ''}×${Math.max(1, n | 0)}`;

/** Ok o an görünür mü (yarım periyot açık, yarım kapalı; `still` = azaltılmış hareket: hep açık). */
export const blinkOn = (ageS: number, still: boolean) => still || Math.floor(ageS * BLINK_HZ * 2) % 2 === 0;

const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Kenar okunun boyu (rozet yüksekliğinin kesri). */
export const ARROW_K = 0.5;
/** Çakışmada kenar boyunca en çok kaç adım kaydırılır (her yönde) ve kaç adım içeri alınır. */
const SLIDE_N = 10,
  IN_N = 8;

/**
 * Rozetleri yerleştir. `o`: ışının çıktığı nokta (oyuncunun ekran konumu; çerçeve dışındaysa içine çekilir).
 * `avoid`: örtülmeyecek kutular (oyuncu, boss çubuğu, bildirim). Dönüş girişle aynı sırada; yer yoksa null.
 * En çok `max` rozet (fazlası null).
 */
export function placeWarns(
  items: WarnIn[],
  fr: WarnFrame,
  o: { x: number; y: number },
  avoid: Rect[],
  max = 3,
): (WarnOut | null)[] {
  const placed: Rect[] = [];
  const ox = Math.min(fr.right, Math.max(fr.left, o.x)),
    oy = Math.min(fr.bottom, Math.max(fr.top, o.y));
  return items.map((it) => {
    if (placed.length >= max) return null;
    if (![it.sx, it.sy, it.w, it.h].every(Number.isFinite) || it.w <= 0 || it.h <= 0) return null;
    const L = Math.round(it.h * ARROW_K),
      hw = it.w / 2,
      hh = it.h / 2;
    // rozet merkezinin serbest alanı (edge: ok payı dahil)
    const inside =
      it.sx - hw >= fr.left && it.sx + hw <= fr.right && it.sy - hh >= fr.top && it.sy + hh <= fr.bottom;
    let cx: number, cy: number, ang: number;
    const kind: 'on' | 'edge' = inside ? 'on' : 'edge';
    if (inside) {
      cx = it.sx;
      cy = it.sy;
      ang = Math.atan2(it.sy - oy, it.sx - ox);
    } else {
      ang = Math.atan2(it.sy - oy, it.sx - ox);
      const c = Math.cos(ang),
        s = Math.sin(ang),
        l = fr.left + hw + L,
        r = fr.right - hw - L,
        t = fr.top + hh + L,
        b = fr.bottom - hh - L;
      if (l > r || t > b) return null; // çerçeve rozete dar
      const qx = Math.min(r, Math.max(l, ox)),
        qy = Math.min(b, Math.max(t, oy));
      const tx = c > 1e-6 ? (r - qx) / c : c < -1e-6 ? (l - qx) / c : Infinity,
        ty = s > 1e-6 ? (b - qy) / s : s < -1e-6 ? (t - qy) / s : Infinity,
        d = Math.max(0, Math.min(tx, ty));
      cx = qx + c * d;
      cy = qy + s * d;
    }
    // çakışma: önce kenar boyunca (yöne dik) iki yana, sonra adım adım içeri (oyuncuya doğru); çerçeve içinde kalmalı
    const c = Math.cos(ang),
      s = Math.sin(ang),
      tx = -s,
      ty = c,
      step = it.h + 2,
      pad = kind === 'edge' ? L : 0,
      // ok ucu: rozet kenarından yön boyunca L
      e = Math.min(
        Math.abs(c) > 1e-6 ? hw / Math.abs(c) : Infinity,
        Math.abs(s) > 1e-6 ? hh / Math.abs(s) : Infinity,
      );
    for (let j = 0; j <= IN_N; j++)
      for (let k = 0; k <= SLIDE_N * 2; k++) {
        const m = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step,
          x = Math.round(cx + tx * m - c * j * step - hw),
          y = Math.round(cy + ty * m - s * j * step - hh),
          R = { x, y, w: it.w, h: it.h },
          // edge: ok payı her yanda (ok çerçeveden taşmaz, engele de girmez)
          P = { x: x - pad, y: y - pad, w: it.w + 2 * pad, h: it.h + 2 * pad };
        if (
          P.x < fr.left - 0.5 ||
          P.y < fr.top - 0.5 ||
          P.x + P.w > fr.right + 0.5 ||
          P.y + P.h > fr.bottom + 0.5
        )
          continue;
        if (avoid.some((a) => hit(P, a)) || placed.some((q) => hit(P, q))) continue;
        placed.push(P);
        const bx = x + hw,
          by = y + hh;
        return kind === 'edge'
          ? { ...R, kind, ang, ax: bx + c * (e + L), ay: by + s * (e + L) }
          : { ...R, kind, ang, ax: bx, ay: by };
      }
    return null;
  });
}
