/**
 * VS kartı konuşma balonu, "kurumsal sohbet" (kart F6P, Cenk 2026-12-10 varyant B): mesaj kartı, konuşanın renginde
 * sol şerit + ad etiketi, köşeli küçük kuyruk. Piksel ızgarada çizilir: 1 mantıksal piksel = `P` birim (tam sayı),
 * kontur 1 px `#15171c`, köşeler tek piksel kırık, sert gölge 1 px; kenar yumuşatma ve `backdrop-filter` yok.
 *
 * Saf modül (Phaser yok; Vitest `chat-bubble.test.ts`): şekil maskesi → satır satır renk dizileri (`runs`). Çizim
 * `ui/vs-intro.ts`'te `Graphics.fillRect` ile (her dizi bir dikdörtgen).
 */

export type ChatTail = 'up' | 'down' | 'left' | 'right';
export type ChatPaint = 'shadow' | 'ink' | 'fill' | 'strip';
export interface ChatRun {
  /** mantıksal piksel; kartın sol üstü (0,0), kuyruk ve gölge dışarı taşabilir */
  x: number;
  y: number;
  w: number;
  paint: ChatPaint;
}
export interface ChatCard {
  /** kart gövdesi (mantıksal piksel) */
  w: number;
  h: number;
  /** kuyruğun çıktığı kenar ve kenar boyunca konumu (mantıksal piksel, kenarın başından); null = kuyruksuz */
  tail: ChatTail | null;
  at: number;
  /** sol şerit (konuşanın rengi); ad etiketinde yok */
  strip?: boolean;
}

/** kuyruk boyu (mantıksal piksel): küçük, basamaklı */
export const CHAT_TAIL = 3;
/** sol şerit genişliği (mantıksal piksel, kontur içinde) */
export const CHAT_STRIP = 2;

/** Kuyruğun kenar üstündeki konumu: ucu (`tip`, kart yerel mantıksal) hizasında, köşelerden uzak. */
export function chatTailAt(
  c: { w: number; h: number; tail: ChatTail | null },
  tip: { x: number; y: number },
) {
  const along = c.tail === 'up' || c.tail === 'down' ? c.w : c.h,
    v = c.tail === 'up' || c.tail === 'down' ? tip.x : tip.y,
    lo = 3,
    hi = Math.max(lo, along - CHAT_TAIL - 3);
  return Math.round(Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo)));
}

/** Kart + kuyruk maskesi: (x, y) mantıksal pikseli şeklin içinde mi. */
export function chatMask(c: ChatCard) {
  const { w, h } = c;
  return (x: number, y: number) => {
    if (x >= 0 && y >= 0 && x < w && y < h) return !((x === 0 || x === w - 1) && (y === 0 || y === h - 1));
    if (!c.tail) return false;
    // kuyruk: kenardan dışarı CHAT_TAIL satır, her satırda bir piksel daralan dik üçgen (dik kenar `at`'ta)
    const vert = c.tail === 'up' || c.tail === 'down',
      u = c.tail === 'down' ? y - h + 1 : c.tail === 'up' ? -y : c.tail === 'right' ? x - w + 1 : -x,
      v = (vert ? x : y) - c.at;
    return u >= 1 && u <= CHAT_TAIL && v >= 0 && v <= CHAT_TAIL - u;
  };
}

/**
 * Satır satır boya dizileri: önce gölge (şeklin 1 px sağ-altı), sonra şekil (kenar pikseli `ink`, şerit `strip`,
 * içi `fill`). Kenar = 4 komşusundan biri şeklin dışında.
 */
export function chatRuns(c: ChatCard): ChatRun[] {
  const m = chatMask(c),
    T = CHAT_TAIL,
    x0 = -T - 1,
    x1 = c.w + T + 1,
    y0 = -T - 1,
    y1 = c.h + T + 1,
    out: ChatRun[] = [];
  const paintAt = (x: number, y: number): ChatPaint | null => {
    if (m(x, y)) {
      if (!m(x - 1, y) || !m(x + 1, y) || !m(x, y - 1) || !m(x, y + 1)) return 'ink';
      if (c.strip !== false && x >= 1 && x < 1 + CHAT_STRIP && y >= 1 && y < c.h - 1) return 'strip';
      return 'fill';
    }
    return m(x - 1, y - 1) ? 'shadow' : null;
  };
  for (let y = y0; y <= y1; y++) {
    let run: ChatRun | null = null;
    for (let x = x0; x <= x1 + 1; x++) {
      const p = x <= x1 ? paintAt(x, y) : null;
      if (run && p === run.paint) run.w++;
      else {
        if (run) out.push(run);
        run = p ? { x, y, w: 1, paint: p } : null;
      }
    }
  }
  // gölge önce çizilir (şeklin altında kalsın)
  return [...out.filter((r) => r.paint === 'shadow'), ...out.filter((r) => r.paint !== 'shadow')];
}

/** Ad etiketinde koyu mu açık mı yazı (konuşanın renginin parlaklığı). */
export function chatTagInk(col: number) {
  const r = (col >> 16) & 255,
    g = (col >> 8) & 255,
    b = col & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 110;
}
