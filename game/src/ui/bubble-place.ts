/**
 * Konuşma balonu yerleşimi (F5K, Cenk 2026-12-09: "karakterimi düşmanımı ve yazıları rahatça görebilmeliyim"). Saf:
 * Phaser yok, birimler cihaz pikseli. UIScene.drawOverlay ölçer, bu modül yer seçer.
 *
 * Kurallar:
 * - Balon en çok ekranın %60'ı genişliğinde (`BUBBLE_MAX_FRAC`); sığmayan satır iki dengeli satıra kırılır
 *   (`splitTwo`, metin aynen; yalnız bir boşluk satır sonu olur).
 * - Oyuncunun çevresi serbest alan (`KEEP_R` mantıksal px yarıçap, oyuncu merkezinden): hiçbir balon girmez.
 *   Girecekse konuşanın yanına, oyuncudan uzak tarafına ya da altına kayar (`placeBubble`).
 * - Balon güvenli alanda (üst bant/bildirim şeridi altı, kenar payı içi) kalır, engellere (boss plakası, sprite'lar,
 *   ulti düğmesi, önceki balonlar) binmez.
 * - H2 (titreme yok): aday yerler konuşanın çizildiği noktaya göre tam sayı; son seçilen aday (`prefer`) geçerliyse
 *   korunur, konuşan kıpırdadıkça balon adaylar arasında gidip gelmez.
 * - T16 (Cenk 2026-12-14: "kahraman ve boss balonları üst üste biniyor"): hiçbir aday boş değilse zorunlu balon
 *   (boss/kahraman/NPC) eskiden engelleri yok sayıp ilk adaya konuyordu; boss kahramanın altındayken iki balon aynı
 *   yere düşüyordu. Şimdi önce adaylar dikeyde en yakın boş yere kayar (`freeY`), o da yoksa yalnız öteki balonlardan
 *   ve serbest alandan, en son yalnız öteki balonlardan kaçınır. Ekranda iki balon üst üste binmez, güvenli alandan
 *   taşmaz. Yalnız görsel yerleşim: konuşma sırası ve süresi değişmez.
 */

/** balonun en geniş hâli: ekran genişliğinin oranı */
export const BUBBLE_MAX_FRAC = 0.6;
/** oyuncu çevresindeki serbest alan yarıçapı (mantıksal px; cihaz px = × uiK) */
export const KEEP_R = 70;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  /** engelin sahibi: kendi balonunu itmez */
  own?: object;
  /** başka bir konuşma balonu (T16: zorunlu balon son çarede bile buna binmez) */
  bubble?: boolean;
}
export interface Circle {
  x: number;
  y: number;
  r: number;
}

/** Dikdörtgen (pay `m` ile büyütülmüş) daireye değiyor mu (dairenin içine giriyor mu). */
export function rectHitsCircle(r: Rect, c: Circle, m = 0) {
  const nx = Math.max(r.x - m, Math.min(c.x, r.x + r.w + m)),
    ny = Math.max(r.y - m, Math.min(c.y, r.y + r.h + m));
  return (nx - c.x) ** 2 + (ny - c.y) ** 2 < c.r * c.r;
}

/**
 * Satırı en çok iki satıra böl: `measure(s)` genişliği `maxW`'yi aşıyorsa en dengeli boşluktan (iki satırın uzununu
 * en kısa yapan) kırar. Boşluk yoksa ya da sığıyorsa tek satır. Metin değişmez: `lines.join(' ') === text`.
 */
export function splitTwo(text: string, measure: (s: string) => number, maxW: number): string[] {
  if (!(measure(text) > maxW)) return [text];
  let best: string[] | null = null,
    bestW = Infinity;
  for (let i = text.indexOf(' '); i > 0; i = text.indexOf(' ', i + 1)) {
    const a = text.slice(0, i),
      b = text.slice(i + 1);
    if (!a || !b) continue;
    const w = Math.max(measure(a), measure(b));
    if (w < bestW) {
      bestW = w;
      best = [a, b];
    }
  }
  return best ?? [text];
}

export interface PlaceIn {
  /** konuşanın yatay merkezi ve başının üstü (balonun kuyruk ucu), ayak ucu (cihaz px) */
  X: number;
  yHead: number;
  yFoot: number;
  /** konuşanın yarı genişliği (yan adaylar için, cihaz px) */
  half: number;
  /** balon kutusu ve kuyruk boyu, sanat pikseli */
  w: number;
  h: number;
  th: number;
  u: number;
  /** güvenli alan */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** oyuncu serbest alanı (yoksa null) */
  keep: Circle | null;
  /** engeller; sahibi `own` olanlar atlanır */
  obstacles: Rect[];
  own?: object;
  /** konuşanın kendi plakası (boss): balon plakaya da binmez */
  plate?: Rect;
  /** son karede seçilen aday (titreme önleyici) */
  prefer?: number;
  /** düşman: yer bulunamazsa gösterilmez; diğerleri en az kötü yere konur */
  optional?: boolean;
}
export interface PlaceOut {
  x: number;
  y: number;
  /** kuyruk ucu (kutu içinde x) ya da null: balon konuşanın hemen üstünde değil */
  tail: number | null;
  slot: number;
}

/** Aday sırası: 0 baş üstü ortalı · 1 baş üstü oyuncudan uzak yana kaymış · 2 serbest alanın üstü (9/10 sola/sağa
 * yaslı) · 3 ayak altı · 8 serbest alanın altı · 4/5 konuşanın yanları (önce oyuncudan uzak yan) · 6/7 plakanın
 * yanları (boss) */
export function placeBubble(i: PlaceIn): PlaceOut | null {
  const { X, w, h, th, u, left, right, top, bottom, keep } = i,
    clampX = (x: number) => {
      const lo = Math.ceil(left / u) * u,
        hi = Math.floor((right - w) / u) * u,
        v = Number.isFinite(x) ? Math.round(x) : lo;
      return hi < lo ? lo : Math.min(hi, Math.max(lo, v));
    },
    above = Math.round(i.yHead - th - h),
    // oyuncudan uzak yan: konuşan oyuncunun solundaysa sola (-1), sağındaysa sağa (+1)
    away = keep ? (X < keep.x ? -1 : 1) : 1,
    side = (d: number) => (d < 0 ? Math.round(X - i.half - w - u) : Math.round(X + i.half + u)),
    midY = Math.round((i.yHead + i.yFoot) / 2 - h / 2),
    overKeep = keep ? Math.min(above, Math.round(keep.y - keep.r - h - u)) : above;
  const cand: [number, number, number][] = [
    [0, X - w / 2, above],
    [1, away < 0 ? X - w + 4 * u : X - 4 * u, above],
    [2, X - w / 2, overKeep],
    // serbest alanın üstü, sola/sağa yaslı (ortası doluysa: boss, başka balon)
    [9, X - w + 4 * u, overKeep],
    [10, X - 4 * u, overKeep],
    [3, X - w / 2, Math.round(i.yFoot + u)],
    // serbest alanın altı (oyuncunun dibindeki konuşan)
    [
      8,
      X - w / 2,
      keep ? Math.max(Math.round(i.yFoot + u), Math.round(keep.y + keep.r + u)) : Math.round(i.yFoot + u),
    ],
    [4, side(away), midY],
    [5, side(-away), midY],
  ];
  if (i.plate) {
    const P = i.plate,
      R = Math.round(P.x + P.w + 2 * u),
      L = Math.round(P.x - w - 2 * u),
      // önce ekranın ortasına doğru olan yan (kenardaki bildirim kartının altına girmesin)
      first = P.x + P.w / 2 > (left + right) / 2 ? [L, R] : [R, L];
    cand.push([6, first[0], Math.round(P.y)], [7, first[1], Math.round(P.y)]);
  }
  const hits = (x: number, y: number) =>
      i.obstacles.some(
        (q) =>
          (q.own === undefined || q.own !== i.own) &&
          x < q.x + q.w + 2 * u &&
          q.x < x + w + 2 * u &&
          y < q.y + q.h + u &&
          q.y < y + h + u,
      ) ||
      (!!i.plate &&
        x < i.plate.x + i.plate.w + u &&
        i.plate.x < x + w + u &&
        y < i.plate.y + i.plate.h + u &&
        i.plate.y < y + h),
    inKeep = (x: number, y: number, m = 0) => !!keep && rectHitsCircle({ x, y, w, h }, keep, m),
    // yan ve plaka adayları kenetlenince konuşanın üstüne biner: kenetleme yalnız baş üstü/altı adaylarında
    clamps = (s: number) => s <= 3 || s >= 8,
    fit = (s: number, x0: number, y: number, m = 0): PlaceOut | null => {
      const x = clamps(s) ? clampX(x0) : Math.round(x0);
      if (x < left || x + w > right || y < top || y + h > bottom) return null;
      if (inKeep(x, y, m) || hits(x, y)) return null;
      const tail = s <= 1 && y === above ? Math.max(3 * u, Math.min(w - 4 * u, X - x)) : null;
      return { x, y, tail, slot: s };
    };
  // düşman lafı konuşandan kopmaz: serbest alanın üstü/altı yalnız konuşana yakınsa (2 balon boyu içinde)
  if (i.optional && above - overKeep > 2 * h)
    for (const id of [2, 9, 10])
      cand.splice(
        cand.findIndex((c) => c[0] === id),
        1,
      );
  const under = cand.find((c) => c[0] === 8);
  if (i.optional && under && under[2] - i.yFoot > 2 * h) cand.splice(cand.indexOf(under), 1);
  const pref = cand.find((c) => c[0] === i.prefer);
  if (pref) {
    const r = fit(pref[0], pref[1], pref[2]);
    // baş üstü her zaman en iyisi: tercih edilen aday başka bir yerse ve baş üstü payla (4 u) boşsa oraya dön
    const r0 = pref[0] !== 0 ? fit(0, cand[0][1], cand[0][2], 4 * u) : null;
    if (r0) return r0;
    if (r) return r;
  }
  for (const [s, x, y] of cand) {
    const r = fit(s, x, y);
    if (r) return r;
  }
  if (i.optional) return null;
  // T16: zorunlu balon dikeyde kayar; sırayla tüm engeller + serbest alan, yalnız balonlar + serbest alan, yalnız
  // balonlar. Her aşamada adaylardan en az kayanı (eşitse aday sırası).
  const others = i.obstacles.filter((q) => q.own === undefined || q.own !== i.own),
    bubbles = others.filter((q) => q.bubble),
    stages: [Rect[], boolean, boolean][] = [
      [others, true, true],
      [bubbles, true, false],
      [bubbles, false, false],
    ];
  for (const [obs, useKeep, usePlate] of stages) {
    let best: PlaceOut | null = null,
      bestD = Infinity;
    for (const [s, x0, y0] of cand) {
      const x = clampX(x0),
        y = freeY(x, y0, w, h, u, top, bottom, obs, useKeep ? keep : null, usePlate ? i.plate : undefined);
      if (y === null || Math.abs(y - y0) >= bestD) continue;
      bestD = Math.abs(y - y0);
      best = {
        x,
        y,
        tail: s <= 1 && y === above ? Math.max(3 * u, Math.min(w - 4 * u, X - x)) : null,
        slot: s,
      };
    }
    if (best) return best;
  }
  // zorunlu balon (boss/kahraman/NPC): serbest alana girmeyen, ekrana kenetlenmiş en yakın yer; o da yoksa baş üstü
  for (const [s, x0, y0] of cand) {
    const x = clampX(x0),
      y = Math.max(top, Math.min(bottom - h, y0));
    if (!inKeep(x, y)) return { x, y, tail: null, slot: s };
  }
  // F5L (Cenk 2026-12-09: alttaki balon ekranın kenarına yapışıktı): son çare de güvenli alanın içinde
  return { x: clampX(cand[0][1]), y: Math.max(top, Math.min(bottom - h, above)), tail: null, slot: 0 };
}

/**
 * T16: `x` sütununda `y0`'a en yakın boş dikey yer (tam sayı) ya da null. Boş = güvenli alanın içinde, engellere
 * (`placeBubble` ile aynı paylar: yanda 2 u, üst/altta u) ve plakaya binmez, serbest alan dairesine girmez. Adaylar
 * `y0` ve her yasak aralığın uçları; en yakından denenir (aralık sayısı kadar, kare başına ucuz).
 */
export function freeY(
  x: number,
  y0: number,
  w: number,
  h: number,
  u: number,
  top: number,
  bottom: number,
  obstacles: Rect[],
  keep: Circle | null,
  plate?: Rect,
): number | null {
  const lo = Math.ceil(top),
    hi = Math.floor(bottom - h);
  if (hi < lo) return null;
  // yasak aralıklar (açık): y bunların içindeyse balon çakışır
  const bans: [number, number][] = [];
  for (const q of obstacles)
    if (x < q.x + q.w + 2 * u && q.x < x + w + 2 * u) bans.push([q.y - h - u, q.y + q.h + u]);
  if (plate && x < plate.x + plate.w + u && plate.x < x + w + u)
    bans.push([plate.y - h, plate.y + plate.h + u]);
  if (keep) {
    const dx = Math.max(x - keep.x, 0, keep.x - (x + w));
    if (dx < keep.r) {
      const half = Math.sqrt(keep.r * keep.r - dx * dx);
      bans.push([keep.y - half - h, keep.y + half]);
    }
  }
  const free = (y: number) => y >= lo && y <= hi && bans.every(([a, b]) => !(y > a && y < b));
  const ys = [Math.round(y0)];
  for (const [a, b] of bans) ys.push(Math.floor(a), Math.ceil(b));
  ys.push(lo, hi);
  ys.sort((p, q) => Math.abs(p - y0) - Math.abs(q - y0) || p - q);
  for (const y of ys) if (free(y)) return y;
  return null;
}
