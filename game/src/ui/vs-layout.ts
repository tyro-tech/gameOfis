/**
 * Boss VS girişi yerleşimi (vizyon §7 [ONAYLI], ADR 0018 §6, kart F2A; maket `docs/art/2026-12-09-bust-pilot.md`).
 * Saf: Phaser yok (Vitest `vs-layout.test.ts`). Tüm konumlar arayüz (mantıksal) pikseli; büst ölçeği cihaz pikselinde
 * TAM SAYI.
 *
 * - **Telefon (dikey):** çapraz bölme sağa doğru iner; BOSS SAĞ ÜSTTE (üst yarı sağda geniş), KAHRAMAN SOL ALTTA (alt
 *   yarı solda geniş). Üstte boşluk yok: `⚠ BOSS · HH:MM` etiketi ve boss sözü balonu üst kenarda, hemen altında boss
 *   büstü (kuyruk ağza); boss adı + ipucu boss yarısının sol sütununda; kahraman adı alt yarının sağ sütununda,
 *   kahramanın cevabı büstünün altında (kuyruk ağza). Maket A'nın (Pınar üstte) dikey aynası; büstler aynalanmaz.
 * - **PC (yatay):** sol yarı kahraman, sağ yarı boss; ad büstün üstünde, balon altında (maket `vs-pc.png`).
 *
 * Büst ölçeği (belge kuralı, CSS px): telefon `floor(min(W·0,66/64, H·0,36/72))`, PC `floor(min(W·0,30/64,
 * H·0,45/72))`, en az ×3. Cihaz ölçeği = CSS ölçeği × DPR (DPR tam sayı değilse cihaz pikselinde taban).
 */
export const VS_BW = 64,
  VS_BH = 72;
/** telefonda bölme eğimi (sağa doğru px/px iniş; maket 88/402) */
export const VS_TILT = 0.22;
/** PC'de bölme eğimi (aşağı doğru px/px sola kayma; maket 160/1080) */
export const VS_TILT_PC = 0.15;
/** bandın yarı kalınlığı (mantıksal px) */
export const VS_BAND = 6;

export interface VsIn {
  /** mantıksal ekran */
  W: number;
  H: number;
  /** arayüz ölçeği (CSS px / mantıksal px; telefonda 1) */
  s: number;
  /** cihaz piksel oranı */
  dpr: number;
  safe: { top: number; bottom: number; left: number; right: number };
}
export interface VsFrame {
  mode: 'phone' | 'pc';
  /** büst pikseli başına CSS px (tam sayı, ≥ 3) ve cihaz px (tam sayı) */
  kCss: number;
  kDev: number;
  /** görüntünün mantıksal ölçeği (`kDev / (dpr · s)`) */
  sc: number;
  /** büst boyu (mantıksal) */
  bw: number;
  bh: number;
  /** balon genişlikleri (metin ölçümü için) */
  bossBubW: number;
  heroBubW: number;
}
export interface Pt {
  x: number;
  y: number;
}
export interface Bub {
  x: number;
  y: number;
  w: number;
  /** kuyruk ucunun x'i ve yönü (balondan büste) */
  tailX: number;
  tail: 'up' | 'down';
}
export interface Col {
  x: number;
  y: number;
  w: number;
  /** sütunun alt sınırı (ad + ipucu buraya kadar) */
  bottom: number;
  align: 'left' | 'right' | 'center';
  /** PC: ad büstün üstünde, alt kenarı `y`'de (yukarı doğru dizilir) */
  up?: boolean;
}
export interface VsLayout extends VsFrame {
  /** büstlerin sol üst köşesi */
  hero: Pt;
  boss: Pt;
  /** yarıların ve bandın çokgenleri (ekran) */
  heroPoly: Pt[];
  bossPoly: Pt[];
  bandPoly: Pt[];
  /** yarıların ve büstlerin giriş yönü (yatay kayma): +1 sağdan, −1 soldan */
  heroFrom: -1 | 1;
  bossFrom: -1 | 1;
  bossBub: Bub;
  heroBub: Bub;
  /** boss adı + ipucu sütunu; kahraman adı sütunu */
  bossCol: Col;
  heroCol: Col;
  tag: Pt & { align: 'left' | 'center' };
  vs: Pt & { rot: number; size: number };
  /** "Dokun · mesaiye dön" satırının merkezi; balonlar/plaka bunun üstüne taşarsa gizlenir (`hintTop`) */
  hint: Pt;
  hintTop: number;
  /** gündem maddesi plakası sol üst köşesi ve genişliği (yüksekliği çağıran bilir) */
  plate: { x: number; y: number; w: number };
}

const fin = (v: number, d: number) => (Number.isFinite(v) ? v : d);

/** Ekran yönü ve tam sayı büst ölçeği. */
export function vsFrame(inp: VsIn): VsFrame {
  const W = Math.max(1, fin(inp.W, 1)),
    H = Math.max(1, fin(inp.H, 1)),
    s = fin(inp.s, 0) > 0 ? inp.s : 1,
    dpr = fin(inp.dpr, 0) > 0 ? inp.dpr : 1,
    mode = W > H ? 'pc' : 'phone',
    Wc = W * s,
    Hc = H * s,
    rule =
      mode === 'phone'
        ? Math.min((Wc * 0.66) / VS_BW, (Hc * 0.36) / VS_BH)
        : Math.min((Wc * 0.3) / VS_BW, (Hc * 0.45) / VS_BH),
    kCss = Math.max(3, Math.floor(rule)),
    kDev = Number.isInteger(dpr) ? kCss * dpr : Math.max(3, Math.floor(Math.max(3, rule) * dpr)),
    sc = kDev / (dpr * s),
    bw = VS_BW * sc,
    bh = VS_BH * sc,
    L = fin(inp.safe.left, 0),
    R = W - fin(inp.safe.right, 0),
    half = (R - L) / 2;
  const bub = mode === 'phone' ? R - L - 24 : Math.min(bw + 80, half - 32);
  return { mode, kCss, kDev, sc, bw, bh, bossBubW: bub, heroBubW: bub };
}

/**
 * Tam yerleşim. `bossBubH` / `heroBubH`: ölçülen balon boyları (cevap yoksa 0). Telefonda boss balonu ve büstler
 * üstten dizilir; kahramanın balonu alt sınıra taşarsa dizi yukarı kayar (boss balonu büstün başına biner, balon üstte
 * çizilir), yine de taşarsa ipucu satırı gizlenir (`hintTop` karşılaştırması çağıranda).
 */
export function vsLayout(inp: VsIn, bossBubH: number, heroBubH: number): VsLayout {
  const f = vsFrame(inp),
    W = Math.max(1, fin(inp.W, 1)),
    H = Math.max(1, fin(inp.H, 1)),
    L = fin(inp.safe.left, 0),
    R = W - fin(inp.safe.right, 0),
    top = fin(inp.safe.top, 0),
    bot = H - fin(inp.safe.bottom, 0),
    bB = Math.max(0, fin(bossBubH, 0)),
    hB = Math.max(0, fin(heroBubH, 0)),
    { bw, bh } = f,
    e = 6,
    hintY = Math.round(bot - 14),
    hintTop = hintY - 10;
  const r = (v: number) => Math.round(v);
  if (f.mode === 'phone') {
    const mid = (L + R) / 2,
      bossX = r(R - e - bw),
      heroX = r(L + e),
      bubX = r(L + 12),
      bubY0 = r(top + 28);
    // boss büstü balonun altında; alt kenarı bölmenin büstün altındaki en alçak noktasında (sağ uç)
    let bossTop = bubY0 + (bB > 0 ? bB + 16 : 0);
    const yc0 = (bt: number) => bt + bh - 2 - VS_TILT * (bossX + bw - mid),
      heroTopOf = (yc: number) => yc + VS_TILT * (heroX + bw / 2 - mid) - 8,
      heroBubBottom = (bt: number) => heroTopOf(yc0(bt)) + bh + (hB > 0 ? 16 + hB : 0);
    const over = heroBubBottom(bossTop) - (hintTop - 4);
    if (over > 0) bossTop -= Math.min(over, Math.max(0, bossTop - bubY0 - 24));
    bossTop = r(bossTop);
    const yc = yc0(bossTop),
      diag = (x: number) => yc + VS_TILT * (x - mid),
      heroTop = r(heroTopOf(yc)),
      heroBubY = r(heroTop + bh + 16),
      b = VS_BAND,
      colX = r(L + e + 4),
      hcolX = r(heroX + bw + 8);
    return {
      ...f,
      hero: { x: heroX, y: heroTop },
      boss: { x: bossX, y: bossTop },
      bossPoly: [
        { x: 0, y: 0 },
        { x: W, y: 0 },
        { x: W, y: diag(W) - b },
        { x: 0, y: diag(0) - b },
      ],
      heroPoly: [
        { x: 0, y: diag(0) + b },
        { x: W, y: diag(W) + b },
        { x: W, y: H },
        { x: 0, y: H },
      ],
      bandPoly: [
        { x: 0, y: diag(0) - b },
        { x: W, y: diag(W) - b },
        { x: W, y: diag(W) + b },
        { x: 0, y: diag(0) + b },
      ],
      bossFrom: 1,
      heroFrom: -1,
      bossBub: { x: bubX, y: bubY0, w: f.bossBubW, tailX: r(bossX + bw * 0.5), tail: 'down' },
      heroBub: { x: bubX, y: heroBubY, w: f.heroBubW, tailX: r(heroX + bw * 0.5), tail: 'up' },
      bossCol: {
        x: colX,
        y: r(bossTop + 8),
        w: Math.max(40, bossX - colX - 8),
        bottom: r(diag(colX) - b - 6),
        align: 'left',
      },
      heroCol: {
        x: hcolX,
        y: r(diag(R) + b + 10),
        w: Math.max(40, r(R - e - 4) - hcolX),
        bottom: r(heroTop + bh),
        align: 'right',
      },
      tag: { x: r(mid), y: r(top + 6), align: 'center' },
      vs: { x: r(mid), y: r(diag(mid)), rot: Math.atan(VS_TILT), size: 64 },
      hint: { x: r(mid), y: hintY },
      hintTop,
      plate: { x: bubX, y: r(heroBubY + (hB > 0 ? hB + 10 : 0)), w: f.heroBubW },
    };
  }
  // PC: sol kahraman, sağ boss; bölme hafif eğik (üstte sağa yatık)
  const midY = (top + bot) / 2,
    xc = (L + R) / 2,
    dx = (y: number) => xc - VS_TILT_PC * (y - midY),
    heroCx = L + (R - L) * 0.245,
    bossCx = L + (R - L) * 0.755,
    nameRoom = 22 + 44 + 12,
    colH = nameRoom + bh + 16 + Math.max(bB, hB, 40),
    bustY = r(top + Math.max(8, (bot - 28 - top - colH) / 2) + nameRoom),
    b = VS_BAND,
    bubY = r(bustY + bh + 16);
  return {
    ...f,
    hero: { x: r(heroCx - bw / 2), y: bustY },
    boss: { x: r(bossCx - bw / 2), y: bustY },
    heroPoly: [
      { x: 0, y: 0 },
      { x: dx(0) - b, y: 0 },
      { x: dx(H) - b, y: H },
      { x: 0, y: H },
    ],
    bossPoly: [
      { x: dx(0) + b, y: 0 },
      { x: W, y: 0 },
      { x: W, y: H },
      { x: dx(H) + b, y: H },
    ],
    bandPoly: [
      { x: dx(0) - b, y: 0 },
      { x: dx(0) + b, y: 0 },
      { x: dx(H) + b, y: H },
      { x: dx(H) - b, y: H },
    ],
    heroFrom: -1,
    bossFrom: 1,
    bossBub: { x: r(bossCx - f.bossBubW / 2), y: bubY, w: f.bossBubW, tailX: r(bossCx), tail: 'up' },
    heroBub: { x: r(heroCx - f.heroBubW / 2), y: bubY, w: f.heroBubW, tailX: r(heroCx), tail: 'up' },
    bossCol: {
      x: r(bossCx - f.bossBubW / 2),
      y: r(bustY - 12),
      w: f.bossBubW,
      bottom: r(bustY - 12),
      align: 'center',
      up: true,
    },
    heroCol: {
      x: r(heroCx - f.heroBubW / 2),
      y: r(bustY - 12),
      w: f.heroBubW,
      bottom: r(bustY - 12),
      align: 'center',
      up: true,
    },
    tag: { x: r(bossCx), y: r(top + 10), align: 'center' },
    vs: { x: r(dx(midY)), y: r(midY), rot: Math.atan(VS_TILT_PC), size: 64 },
    hint: { x: r(bossCx), y: hintY },
    hintTop,
    plate: { x: r(bossCx - f.bossBubW / 2), y: r(bubY + (bB > 0 ? bB + 10 : 0)), w: f.bossBubW },
  };
}

/** Nokta çokgenin içinde mi (test ve yerleşim denetimi; çift-tek kuralı) */
export function inPoly(p: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
