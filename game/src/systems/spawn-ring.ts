/**
 * Doğuş uzaklığı (FB4, 2026-12-03). Dikey görüşte (telefon, tablet) eski kural aynen: görüş köşegeninin yarısı + 24
 * (her yönde aynı halka; telefonda dikeyde ~57, yatayda ~234 birim ekran dışı). Yatay görüşte (PC) halka köşegene
 * bağlıysa geniş görüş düşmanı çok uzakta doğurur (1080p 960×540: 575, telefon 384): bunun yerine o açıda her yandan
 * EDGE_PAD büyütülmüş görüş kutusunun kenarı. Ortalama uzaklık telefona yakın kalır, düşman yine ekran dışında belirir.
 */
export const RING_PAD = 24,
  EDGE_PAD = 56;

/**
 * `a` açısında (radyan) oyuncudan doğuş uzaklığı; `w × h` oyuncu merkezli görüş kutusu (dünya birimi). `edge` (1b,
 * mod kamerası `ring: "edge"`, `ui/camera-mode.ts`): dikeyde de görüş kutusu + EDGE_PAD (yandan gelen düşman ekran
 * dışında köşegen halkasındaki gibi uzun yürümez). Varsayılan false: bugünkü kural birebir.
 */
export function spawnDist(w: number, h: number, a: number, edge = false): number {
  if (!(w > h) && !edge) return Math.hypot(w, h) / 2 + RING_PAD;
  const c = Math.abs(Math.cos(a)),
    s = Math.abs(Math.sin(a));
  // görüş kutusunu her yandan EDGE_PAD büyüt, ışının o kutuyu kestiği yer (köşede de pay tam EDGE_PAD)
  return Math.min(c > 1e-9 ? (w / 2 + EDGE_PAD) / c : Infinity, s > 1e-9 ? (h / 2 + EDGE_PAD) / s : Infinity);
}

/**
 * Açılış seyreği (H3, 2026-12-08): `a` açısında, görüş kutusunun İÇİNDE kenara yakın uzaklık. Yanda kenardan `inset`
 * birim içeride, dikeyde yarı yüksekliğin `vy` katı (üst HUD şeridinin altında, görünür alanda kalsın). Kamera
 * ofsetinden bağımsız (simülasyon, `spawnDist` gibi). Kutu çok darsa 0'ın altına inmez.
 */
export function openDist(w: number, h: number, a: number, inset: number, vy: number): number {
  const c = Math.abs(Math.cos(a)),
    s = Math.abs(Math.sin(a));
  const d = Math.min(c > 1e-9 ? (w / 2 - inset) / c : Infinity, s > 1e-9 ? ((h / 2) * vy) / s : Infinity);
  return Number.isFinite(d) ? Math.max(0, d) : 0;
}

/**
 * T7 görüş kenarı doğuşu: `a` açısında, oyuncu merkezli `w × h` görüş kutusunun her yandan `pad` büyütülmüş kenarına
 * uzaklık (dikeyde de; `spawnDist`'in telefondaki yan ~234 birimi yerine). Boss sırasındaki ikame ve boss sonrası geri
 * dönüş dalgası ekran dışında belirir ama birkaç adımda görüşe girer. Bozuk girdide 0.
 */
export function edgeDist(w: number, h: number, a: number, pad: number): number {
  const c = Math.abs(Math.cos(a)),
    s = Math.abs(Math.sin(a)),
    d = Math.min(c > 1e-9 ? (w / 2 + pad) / c : Infinity, s > 1e-9 ? (h / 2 + pad) / s : Infinity);
  return Number.isFinite(d) ? Math.max(0, d) : 0;
}
