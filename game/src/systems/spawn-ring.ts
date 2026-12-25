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

/**
 * Mekân akışı (`survivor.json venues.<id>.flow`): [0, 2π) açısını, çemberin `share` payı görüş kutusunun eksen
 * kenarlarına (y: üst ve alt) düşecek biçimde kaydırır. Sürekli, sıralı ve iki ucu eşit; karşı açılar karşı kalır.
 * RNG çekmez: aynı tek çekişin açısını çevirir. Doğal payı zaten büyükse (geniş görüşte üst/alt) dokunmaz.
 */
export function flowAngle(a: number, w: number, h: number, f: { axis: 'x' | 'y'; share: number }): number {
  const P = Math.PI,
    // eksen kenarının yarım açısı; açı eksen yönünden ölçülür (y: aşağı = π/2), yarım tur içinde simetrik
    half = f.axis === 'y' ? Math.atan2(w, h) : Math.atan2(h, w),
    c = f.axis === 'y' ? P / 2 : 0,
    s = Math.min(1, Math.max(f.share, (2 * half) / P)),
    turn = Math.round((a - c) / P),
    d = a - c - turn * P, // [-π/2, π/2]: en yakın eksen yönüne uzaklık
    m = (s * P) / 2; // bu uzaklığa kadar eksen kenarı
  if (!(half > 0 && half < P / 2) || !Number.isFinite(d)) return a;
  const u = Math.abs(d),
    v = u <= m ? (u / m) * half : half + ((u - m) / (P / 2 - m)) * (P / 2 - half);
  return c + turn * P + Math.sign(d) * v;
}
