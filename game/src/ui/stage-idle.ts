/** bekleyiş çizelgesi: [kare, ms]; 5. kare göz kırpma (yoksa o adım 0. kare) */
const IDLE: [number, number][] = [
  [0, 620],
  [1, 420],
  [2, 620],
  [3, 420],
  [0, 620],
  [1, 420],
  [2, 620],
  [3, 420],
  [0, 300],
  [4, 130],
  [0, 240],
];
const IDLE_MS = IDLE.reduce((q, s) => q + s[1], 0);
/** `t` ms'de gösterilecek kare; iki kareli kayıt 0/1 arasında gider */
export function idleFrame(t: number, n: number): number {
  if (n < 2 || !Number.isFinite(t)) return 0;
  if (n < 5) return Math.floor(Math.max(0, t) / 900) % n;
  let u = Math.max(0, t) % IDLE_MS;
  for (const [f, ms] of IDLE) if ((u -= ms) < 0) return f;
  return 0;
}
