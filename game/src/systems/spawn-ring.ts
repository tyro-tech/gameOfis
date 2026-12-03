/**
 * Doğuş uzaklığı (FB4, 2026-12-03). Dikey görüşte (telefon, tablet) eski kural aynen: görüş köşegeninin yarısı + 24
 * (her yönde aynı halka; telefonda dikeyde ~57, yatayda ~234 birim ekran dışı). Yatay görüşte (PC) halka köşegene
 * bağlıysa geniş görüş düşmanı çok uzakta doğurur (1080p 960×540: 575, telefon 384): bunun yerine o açıda her yandan
 * EDGE_PAD büyütülmüş görüş kutusunun kenarı. Ortalama uzaklık telefona yakın kalır, düşman yine ekran dışında belirir.
 */
export const RING_PAD = 24,
  EDGE_PAD = 56;

/** `a` açısında (radyan) oyuncudan doğuş uzaklığı; `w × h` oyuncu merkezli görüş kutusu (dünya birimi). */
export function spawnDist(w: number, h: number, a: number): number {
  if (!(w > h)) return Math.hypot(w, h) / 2 + RING_PAD;
  const c = Math.abs(Math.cos(a)),
    s = Math.abs(Math.sin(a));
  // görüş kutusunu her yandan EDGE_PAD büyüt, ışının o kutuyu kestiği yer (köşede de pay tam EDGE_PAD)
  return Math.min(c > 1e-9 ? (w / 2 + EDGE_PAD) / c : Infinity, s > 1e-9 ? (h / 2 + EDGE_PAD) / s : Infinity);
}
