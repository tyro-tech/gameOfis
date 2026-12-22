/**
 * Ayarlar satırı yazı yerleşimi (kart T16, saf: Phaser yok; `ui/settings-panel.ts` kullanır). Satırın solunda etiket
 * ve küçük açıklama (hint), sağında kontrol (anahtar, ◀ değer ▶, − ▮▮▮ +, değer yazısı). Dar ekranda (iPhone SE
 * 320 mantıksal px) açıklama seçicinin altına giriyordu ("Joystick · ulti karşı köşeye geçer"). Kural: yazı kontrolün
 * sol kenarına `TEXT_GAP` kadar yaklaşabilir, geçemez. Sırayla: yazı küçülür (etiket 15 → 13, açıklama 14 → 12),
 * sığmazsa açıklama iki dengeli satıra kırılır (metin aynen), o da sığmazsa sözcük sözcük sarılır. Uzun değer yazısı
 * ("Emin misin? Bir daha bas") yazıyı sıkıştırıyorsa önce değer iki satıra kırılır (`ok` false iken panel dener).
 * Birimler mantıksal px; `measure(metin, px, kalın)` yazı genişliği.
 */
import { splitTwo } from './bubble-place';

/** adımlı seçicinin ok kutusu (görünür; dokunma alanı 44×44) */
export const STEP_BTN = 32;
/** en küçük dokunma hedefi (px; Apple HIG 44 pt, GAG "büyük ve aralıklı hedefler"; `ui/layout.ts TOUCH_MIN` ile aynı) */
export const HIT_MIN = 44;
/**
 * Görünür kutuyu (`w`×`h`) en az `HIT_MIN` dokunma alanına tamamlayan dikdörtgen (kutunun merkezine göre; Phaser
 * `hitArea` yerel köşe koordinatı: sol üst 0,0). Zaten yeterliyse kutunun kendisi.
 */
export function touchRect(w: number, h: number, min = HIT_MIN) {
  const W = Math.max(w, min),
    H = Math.max(h, min);
  return { x: (w - W) / 2, y: (h - H) / 2, w: W, h: H };
}

/** seçicinin değer alanı: en geniş değer + pay, bu aralıkta (değerler bilinmiyorsa en geniş) */
export const STEP_VW_MIN = 44;
export const STEP_VW_MAX = 104;
/** yazı ile kontrol arası en az boşluk */
export const TEXT_GAP = 8;
export const LABEL_PX = [15, 14, 13] as const;
export const HINT_PX = [14, 13, 12] as const;

export type Measure = (text: string, px: number, bold: boolean) => number;

/** Seçicinin değer alanı genişliği: bilinen değerlerin en genişi + 16 (değer değişince zıplamaz). */
export function stepValueW(values: readonly string[] | undefined, measure: Measure, px = 13) {
  if (!values?.length) return STEP_VW_MAX;
  const w = Math.ceil(Math.max(...values.map((v) => measure(v, px, true)))) + 16;
  return Math.max(STEP_VW_MIN, Math.min(STEP_VW_MAX, w));
}

/** ◀ değer ▶ seçicisinin sol kenarı (sağa yaslı, `right` sağ kenar). */
export const stepLeft = (right: number, vw: number) => right - 2 * STEP_BTN - vw;

export interface RowText {
  labelPx: number;
  hintPx: number;
  /** açıklama satırları (boş: açıklama yok) */
  hint: string[];
  /** satır merkezine göre dikey konum (yazının ortası) */
  labelDy: number;
  /** açıklamanın ilk satırının ortası; sonraki satırlar `hintPitch` aşağıda */
  hintDy: number;
  hintPitch: number;
  /** etiket ve açıklama tek satırda, en büyük olmasa da izinli puntoda sığdı */
  ok: boolean;
  /** T34A: açıklamasız etiket en küçük puntoda da sığmadı → iki dengeli satır (metin aynen); yoksa tek satır */
  label?: string[];
}

/**
 * Etiket ve açıklamayı `room` genişliğine sığdır (yazının solundan kontrolün sol kenarı − `TEXT_GAP`'e kadar).
 * Satır yüksekliği 54 (dokunma kutusu 46): iki satırlı açıklamada etiket yukarı kayar, üç parça kutuya sığar.
 */
export function fitRowText(label: string, hint: string | undefined, room: number, measure: Measure): RowText {
  const pick = (t: string, sizes: readonly number[], bold: boolean) =>
    sizes.find((px) => measure(t, px, bold) <= room) ?? sizes[sizes.length - 1];
  const labelPx = pick(label, LABEL_PX, true),
    labelOk = measure(label, labelPx, true) <= room;
  if (!hint) {
    const base = { labelPx, hintPx: HINT_PX[0], hint: [], labelDy: 0, hintDy: 0, hintPitch: 0, ok: labelOk };
    if (labelOk) return base;
    // T34A (320 px, "Balon süresi" / "Ekran sarsıntısı"): etiket seçicinin altına girmesin, iki satıra kırılır
    const lines = splitTwo(label, (t) => measure(t, labelPx, true), room);
    return { ...base, label: lines, ok: lines.every((l) => measure(l, labelPx, true) <= room) };
  }
  const one = HINT_PX.find((px) => measure(hint, px, false) <= room);
  if (one !== undefined)
    return { labelPx, hintPx: one, hint: [hint], labelDy: -9, hintDy: 10, hintPitch: 0, ok: labelOk };
  const px = HINT_PX[HINT_PX.length - 1];
  let lines = splitTwo(hint, (s) => measure(s, px, false), room);
  // iki satır da sığmıyorsa (çok dar): sözcük sözcük sar
  if (lines.some((l) => measure(l, px, false) > room))
    lines = wrapWords(hint, (s) => measure(s, px, false), room);
  return { labelPx, hintPx: px, hint: lines, labelDy: -13, hintDy: 3, hintPitch: 13, ok: false };
}

/** Sözcük sarma (açgözlü); tek sözcük sığmasa da kendi satırında kalır. Metin aynen: `lines.join(' ') === text`. */
export function wrapWords(text: string, measure: (s: string) => number, maxW: number): string[] {
  const out: string[] = [];
  for (const w of text.split(' ')) {
    const last = out[out.length - 1];
    if (last !== undefined && measure(`${last} ${w}`) <= maxW) out[out.length - 1] = `${last} ${w}`;
    else out.push(w);
  }
  return out;
}
