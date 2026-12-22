/**
 * Açılış v3 (kart FO1, Cenk 2026-12-03): güneşli plaza parkı. Arkada iki gökdelen, aralarında kahveci + hamburgerci,
 * önde park; Pınar bankta tek başına oturur; sağ önde plaza turnikesi (kart okuyucu). Kart FO5 + FO6: sahne güneşli
 * broşür parkıyla açılır (`storm` 0), bulutlar gelir, yağmur başlar (`storm` → 1); yıldırım turnikeye düşer, makine
 * çalışır (LED şerit + ekran yeşil, kıvılcım), gökte "09:00" elektrikle belirir, Pınar kalkıp kameraya koşar.
 *
 * Çizim baştan yenilendi (Cenk 2026-12-22): bu dosya yerleşim, oyunculuk, sıra ve zaman; dekor `park-scenery.ts`,
 * Pınar `pinar-park.ts` + `park-ink.ts` (kapağın mürekkep dili), piksel tamponu `park-buf.ts`. Yıldırım karesi iki ton siluet; koşu ayrı
 * çizilmiş planlar (piksel büyütme yok). Güneşli hâl kurulumda, fırtına katmanları ve koşu kareleri güneşli bölümde
 * parça parça hazırlanır (`warm`).
 *
 * Saf veri (DOM yok, Node'da da çalışır): `new OpeningV3(W, H).render(state)` → RGBA (W×H×4). Koordinatlar 1× sanat
 * pikseli; ölçek çağıranın işi (tam sayı, yumuşatma kapalı). Kompozisyon ortadan kurulur: genişlik/yükseklik değişir
 * (telefon dikey ≈ 195×422, PC yatay ≈ 480×300), Pınar + bank + okuyucu ortadaki güvenli sütunda kalır.
 * Işık sol üstten (sabah güneşi), gölgeler sağ aşağı; ön plan kalın #15171c mürekkep (`Buf.inked`), arka plan kendi tonuyla ince.
 * Zaman çizelgesi: `openingTimeline(ms)`. Önizleme: game/tools/playtests/2026-12-22-park-v3-render.mjs.
 */
import { Buf, INKED, PINKC, STEEL, V3_OUTLINE, bayer, clamp, ease, hash, mixc, pack } from './park-buf';
import {
  V3_BENCH,
  awning,
  benchSprite,
  cloudSprite,
  drawCity,
  drawGround,
  drawSky,
  foreground,
  lampSprite,
  pathHalf,
  stormStrip,
  treeSprites,
  type Frond,
  type Tree,
} from './park-scenery';
import { PARK_PLANS, RUN_TOP, SEAT_H, SEAT_W, parkFrame, parkSeat, type ParkPlan } from './pinar-park';

export { V3_BENCH, V3_OUTLINE };

export const V3_MIN_W = 180,
  V3_MIN_H = 200;

export interface V3Layout {
  W: number;
  H: number;
  cx: number;
  /** bina tabanı / kaldırım çizgisi */
  gy: number;
  /** Pınar'ın ayak tabanı */
  feetY: number;
  /** okuyucu (turnike) kutusu */
  reader: { x: number; y: number; w: number; h: number };
  /** logo için boş gök penceresi (kuleler arası) */
  title: { x: number; y: number; w: number; h: number };
}

export interface V3State {
  /** sahne saati (ms): rüzgâr, bulut, yaprak */
  t: number;
  /** 0 güneşli → 1 fırtına */
  storm?: number;
  /** şimşek parlaması 0..1 */
  flash?: number;
  /** şimşek: tohum + merkezden yatay kayma (px; kuleler arası boşluk ≈ ±40) + yaş (0..1, 1'de söner) */
  bolt?: { seed: number; dx: number; age: number; hit?: boolean } | null;
  /** yağmur yoğunluğu 0..1 */
  rain?: number;
  /** makine (turnike) çalışıyor mu: yıldırım düşene kadar ölü (kart FO5) */
  on?: boolean;
  /** turnike kolu 0 kapalı → 1 açık */
  gate?: number;
  /** yıldırım makineye düştü: kıvılcım yaşı 0..1 (tanımsız = yok) */
  spark?: number;
  /** gökte mesai saati: belirdiğinden beri ms (tanımsız = yok) */
  clock?: number;
  /** sahne başından ms (Pınar'ın oyunculuğu, `pinarAct`); tanımsız = önizlemede dinlenme pozu (göz kırpma + nefes) */
  act?: number;
}

export function v3Layout(W: number, H: number): V3Layout {
  W = Math.max(V3_MIN_W, Math.round(W));
  H = Math.max(V3_MIN_H, Math.round(H));
  const cx = W >> 1,
    tall = H > W * 1.25,
    gy = Math.round(tall ? H * 0.46 : H * 0.47),
    feetY = Math.min(H - (tall ? 70 : 26), gy + (tall ? 128 : 100)),
    rx = cx + 50,
    ry = feetY + 16 - 76;
  return {
    W,
    H,
    cx,
    gy,
    feetY,
    reader: { x: rx, y: ry, w: 34, h: 76 },
    title: { x: cx - 44, y: Math.max(8, gy - 150), w: 88, h: 50 },
  };
}

// ---------------------------------------------------------------- bank + Pınar

/** bankta oturan kare; `ox`: bankın ortasına gelen sütun */
export const V3_FIG = { w: SEAT_W, h: SEAT_H, ox: 43, feet: 126 };
/** önbellekteki en çok oturan Pınar karesi (≈ 45 KB/kare); koşu kareleri ayrı (`runs`, 18 kare) */
const FIG_CAP = 40;
/** CoverScene'in koşu dokusu bu boyda açılır; v3 çiziminde koşu park tamponuna çizilir (`lifted` null). */
export const V3_STAND = { w: 72, h: 158, ox: 32, feet: 154, top: 12 };

/**
 * Pınar'ın oyunculuğu (kart FO3, Cenk 2026-12-03: "yağmur ve şimşek çaktığında ona göre tepki versin yüz, el ve
 * vücut hareketleri ile cansız manken gibi durmasın"). Poz ayrık kare: yüz (göz, bakış, kaş, ağız), latte eli, serbest
 * el, baş kayması (nefes / büzülme), şimşek kenar ışığı. Yumuşatma yok; her değişiklik tam piksel.
 */
export interface PinarPose {
  /** bacak: bacak bacak üstüne | iki ayak yerde (kalkarken) */
  legs: 'cross' | 'open';
  eyes: 'open' | 'up' | 'wide' | 'half' | 'squint' | 'closed';
  /** iris yatay kayması (-1 sol, 1 sağ: okuyucuya bakar) */
  look: -1 | 0 | 1;
  /** kaş: -1 çatık, 0 düz, 1 kalkık, 2 çok kalkık (irkilme), 3 tek kaş (sağ) kalkık: "ciddi misin?" */
  brows: -1 | 0 | 1 | 2 | 3;
  mouth: 'flat' | 'o' | 'tight' | 'sigh';
  /** latte: dizde | yarı yolda | ağızda (pipet) | göğse çekili */
  latte: 'rest' | 'mid' | 'sip' | 'chest';
  /** serbest el: dizde | alında siper | başın üstünde (irkilme, koşu) */
  hand: 'knee' | 'visor' | 'head';
  /** baş aşağı kayma (px): nefes verme 1, büzülme 1–2 */
  head: number;
  /** şimşek kenar ışığı: -1 soldan, 1 sağdan, 0 yok */
  rim: -1 | 0 | 1;
}
export const PINAR_REST: PinarPose = {
  legs: 'cross',
  eyes: 'open',
  look: 0,
  brows: 0,
  mouth: 'flat',
  latte: 'rest',
  hand: 'knee',
  head: 0,
  rim: 0,
};
const poseKey = (p: PinarPose) =>
  `${p.legs[0]}${p.eyes}${p.look}${p.brows}${p.mouth}${p.latte}${p.hand}${p.head}${p.rim}`;

/** şimşek kenar ışığı: çakan taraftaki dış çizginin hemen içindeki piksel soğuk beyaz (yalnız baş ve gövde) */
function rimLight(s: Buf, side: number, y1: number) {
  if (!side) return;
  const o = s.col(V3_OUTLINE);
  s.raw = true;
  const k1 = s.col(0xe4eeff),
    k2 = s.col(0xa9bde6);
  s.raw = false;
  for (let y = 0; y < Math.min(s.h, y1); y++) {
    let x = side < 0 ? 0 : s.w - 1;
    const step = side < 0 ? 1 : -1;
    while (x >= 0 && x < s.w && !s.d[y * s.w + x]) x += step;
    if (x < 0 || x >= s.w || s.d[y * s.w + x] !== o) continue;
    const a = x + step,
      b2 = x + 2 * step;
    if (a >= 0 && a < s.w && s.d[y * s.w + a] && s.d[y * s.w + a] !== o) s.d[y * s.w + a] = k1;
    if (b2 >= 0 && b2 < s.w && s.d[y * s.w + b2] && s.d[y * s.w + b2] !== o) s.d[y * s.w + b2] = k2;
  }
}

/** Kodla çizilmiş kareyi (`pinar-park.ts`, dış çizgisiyle) tampona alır; fırtınada renkler `grade`'den geçer. */
function celInto(s: Buf, c: { w: number; h: number; pixels(): Uint8ClampedArray }, dy = 0) {
  const d = c.pixels();
  for (let i = 0; i < c.w * c.h; i++)
    if (d[i * 4 + 3])
      s.p(i % c.w, Math.floor(i / c.w) + dy, (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]);
}
/**
 * Bankta oturan Pınar, önden (72×128; ayak tabanı y = 126): v2 tasarımı (`art/pinar-park.ts`). `wind` (-1..2): saç
 * uçları ve gömlek eteği kayar. `p`: oyunculuk pozu.
 */
function pinarSprite(storm: boolean, wind: number, p: PinarPose = PINAR_REST) {
  const s = new Buf(V3_FIG.w, V3_FIG.h);
  s.mode = storm ? 2 : 0;
  celInto(s, parkSeat(p, wind));
  rimLight(s, p.rim, 80);
  return s;
}

/** ayakta / koşu kareleri */
export type PinarStandFrame = 'bend' | 'up' | 'run0' | 'run1' | 'run2' | 'run3';
/** çizilmiş koşu karesi: boş kenarı kırpılmış tampon + ayak (yakın planda yüz) noktası */
interface RunFig {
  s: Buf;
  ox: number;
  oy: number;
}
function runSprite(plan: ParkPlan, i: number, q: number): RunFig {
  const { c, ox, oy } = parkFrame(plan, i, 1, q),
    d = new Uint32Array(c.pixels().buffer);
  let x0 = c.w,
    x1 = 0,
    y0 = c.h,
    y1 = 0;
  for (let k = 0; k < d.length; k++)
    if (d[k]) {
      const x = k % c.w,
        y = (k / c.w) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  const s = new Buf(x1 - x0 + 1, y1 - y0 + 1);
  s.mode = 2;
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const v = d[(y + y0) * c.w + x + x0];
      if (v) s.d[y * s.w + x] = s.col(((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255));
    }
  return { s, ox: ox - x0, oy: oy - y0 };
}

/** figür dört rüzgâr durumundan biri (önbellekli) */
function windStep(mode: 0 | 1, t: number) {
  const w = mode
    ? 0.9 + Math.sin(t * 0.006) * 0.6
    : Math.sin(t * 0.0025) * 0.5 + Math.sin(t * 0.0071) * 0.35 + 0.2;
  return w > 0.9 ? 1 : w > 0.6 ? 0.7 : w > 0.35 ? 0.4 : 0;
}

/** Pınar'ın o anki karesi: oturuyor (poz) ya da ayakta/koşuyor (kare + yer + ölçek) */
export interface PinarAct {
  seat?: PinarPose;
  stand?: PinarStandFrame;
  /** ayakta: çizim planı (uzak → yakın → orta → yakın plan) ve planın kaçıncı karesi */
  plan?: ParkPlan;
  frame: number;
  /** ayak tabanının bank hizasına göre aşağı kayması ve yatay sallanma (sanat pikseli) */
  dy: number;
  dx: number;
  /** planın çizim ölçeği: figür bu boyda ayrıca çizilir, piksel büyütülmez */
  z: number;
  /** okuyucunun önünde (kameraya doğru koşuyor) */
  front: boolean;
  /** hız çizgisi 0..1 */
  speed: number;
  /** basan ayağın sıçrattığı su: hangi ayak (-1 sol, 1 sağ) ve yaş 0..1 */
  splash?: { foot: -1 | 1; age: number };
  /** kart titremesi: irkilmede tüm figür 1 px yukarı */
  jolt: number;
}

/**
 * Koşu planları (Cenk 2026-12-22, "anime gibi"): süreye göre ayrı çizilmiş boylar, büyütme yok. `ms`: planın koşu
 * başından bitişi; `dy`: ayağın plan içindeki yolu (ufuk = 1 birim); kısa
 * tutulur, yol plan geçişinde alınır: baş hep aynı hizada kalır, inip çıkmaz. İlk `behindMs` turnikenin arkasında.
 */
export const V3_RUN = {
  behindMs: 300,
  plans: [
    { plan: 'far', ms: 500, dy: [0.06, 0.16] },
    { plan: 'near', ms: 800, dy: [0.4, 0.48] },
    { plan: 'mid', ms: 1100, dy: [0.8, 0.88] },
    { plan: 'close', ms: 1800, dy: [0, 0] },
  ],
} as const;

/**
 * Oyunculuk çizelgesi (kart FO3, FO5). `ms`: sahne başından ms (tanımsız: önizlemede dinlenme pozu); `t`: sahne
 * saati (göz kırpma, nefes). Vuruşlar (rev 2): fırtınalı göğe bakar, latte yarı yolda → yağmurda büzülür, latte
 * göğse, el alna siper, gözler kısık → yıldırım makineye düşer: makineye dönüp irkilir (gözler açılır, ağız "o", el
 * başa, figür 1 px sıçrar, yüzü makineden aydınlanır) → makine çalışınca bacakları çözer, kalkar → kameraya koşar
 * (`V3_RUN`: uzak, yakın, orta, yakın plan).
 */
export function pinarAct(ms: number | undefined, t: number, L?: V3Layout): PinarAct {
  const T = V3_T,
    tt = Math.max(0, t),
    blink = tt % 3700 < 110,
    exhale = tt % 3200 >= 1800 ? 1 : 0;
  const seat = (p: Partial<PinarPose>, live = true): PinarAct => {
    const q: PinarPose = { ...PINAR_REST, ...p };
    if (live) {
      if (blink && (q.eyes === 'open' || q.eyes === 'up' || q.eyes === 'half')) q.eyes = 'closed';
      q.head += exhale;
    }
    return { seat: q, frame: 0, dx: 0, dy: 0, z: 1, front: false, speed: 0, jolt: 0 };
  };
  const flinch = (r: number, rim: -1 | 1, look: -1 | 0 | 1) => {
    const a = seat(
      {
        latte: 'chest',
        hand: 'head',
        eyes: 'wide',
        look,
        brows: r < 260 ? 2 : 1,
        mouth: r < 260 ? 'o' : 'flat',
        head: r < 140 ? 0 : 1,
        rim: r < 210 ? rim : 0,
      },
      false,
    );
    a.jolt = r < 140 ? 1 : 0;
    return a;
  };
  if (ms === undefined || ms < 0) return seat({});
  // güneşli broşür: bankta sakin, ice latte'den bir yudum
  if (ms < T.cloud) {
    if (ms < 700 || ms >= 2200) return seat({});
    if (ms < 1000 || ms >= 1900) return seat({ latte: 'mid' });
    return seat({ latte: 'sip', eyes: 'half' });
  }
  // bulutlar gelir: göğe bakar, kaşlar kalkık, latte yarı yolda donar
  if (ms < T.cloud + 400) return seat({ latte: 'mid', eyes: 'up', brows: 1 });
  if (ms < T.strike) {
    // yağmur: büzülür, latte göğse, el alna siper, gözler kısık
    const r = ms - T.cloud - 400;
    return seat(
      { latte: 'chest', hand: r < 80 ? 'knee' : 'visor', eyes: 'squint', brows: -1, head: 1 },
      false,
    );
  }
  // yıldırım makineye düşer: makineye dönüp irkilir, yüzü sağdan (makineden) aydınlanır
  if (ms < T.power) return flinch(ms - T.strike, 1, 1);
  if (ms < T.run) {
    // makine çalıştı: bacak çözülür → dizler kırık → ayakta
    const r = ms - T.power,
      third = (T.run - T.power) / 3;
    if (r < third)
      return seat({ legs: 'open', latte: 'chest', eyes: 'half', brows: -1, mouth: 'tight' }, false);
    const up = r >= third * 2;
    return {
      stand: up ? 'up' : 'bend',
      plan: 'rise',
      frame: up ? 1 : 0,
      dx: 0,
      dy: 4,
      z: 1,
      front: false,
      speed: 0,
      jolt: 0,
    };
  }
  // koşu: 4 kare × 100 ms. Plan süreye göre değişir; ayak plan içinde sürekli iner
  const r = ms - T.run,
    i = Math.floor(r / 100) % 4,
    n = V3_RUN.plans.findIndex((p) => r < p.ms),
    at = n < 0 ? V3_RUN.plans.length - 1 : n,
    P = V3_RUN.plans[at],
    r0 = at ? V3_RUN.plans[at - 1].ms : 0,
    u = clamp((r - r0) / (P.ms - r0)),
    close = P.plan === 'close',
    horizon = L ? L.feetY - L.gy : 128,
    a: PinarAct = {
      stand: (['run0', 'run1', 'run2', 'run3'] as const)[i],
      plan: P.plan,
      // yakın plan: iki kare yaklaşır, sonra son iki kare saç dalgasıyla döner
      frame: close ? (r - r0 < 90 ? 0 : r - r0 < 180 ? 1 : 2 + (Math.floor((r - r0 - 180) / 110) % 2)) : i,
      dx: close ? 0 : i === 0 ? -1 : i === 2 ? 1 : 0,
      dy: Math.round((P.dy[0] + (P.dy[1] - P.dy[0]) * u) * horizon),
      z: PARK_PLANS[P.plan].k,
      front: r >= V3_RUN.behindMs,
      speed: close ? 1 : P.plan === 'mid' ? 0.45 : 0,
      jolt: close && r - r0 >= 180 ? Math.floor(r / 55) % 2 : 0,
    };
  if (!close && (i === 0 || i === 2)) a.splash = { foot: i === 0 ? -1 : 1, age: (r % 100) / 100 };
  return a;
}

function bagSprite(storm: boolean) {
  const s = new Buf(14, 13);
  s.mode = storm ? 1 : 0;
  s.rect(1, 3, 12, 9, 0x925730);
  s.rect(1, 3, 12, 4, 0xba7a46);
  s.rect(1, 3, 12, 1, 0xe2a86c);
  s.rect(1, 7, 12, 1, 0x472514);
  s.rect(10, 4, 3, 8, 0x6b3b20);
  s.rect(6, 6, 2, 3, 0xf2c14e);
  s.p(6, 6, 0xfff0b0);
  s.rect(4, 1, 6, 1, 0x925730);
  s.p(3, 2, 0x925730);
  s.p(10, 2, 0x925730);
  s.outline(V3_OUTLINE);
  return s;
}

// ---------------------------------------------------------------- lamba, okuyucu, kart

/** makine ışıkları: koyu, ana, parlak (yeşil: çalışıyor) */
const LED = [0x136a3a, 0x35e07c, 0xd4ffe2];
/** yaprak ve tüy uçuşu */
const LEAF = [0x1d4a2c, 0x2f6e36, 0x4b9a3f, 0x77c04c, 0xa6dc62];
/**
 * Plaza turnikesi (34×76; zemin y = 74): paslanmaz gövde 3/4, üstte eğik koyu cam okuyucu (temassız işareti +
 * küçük ekran), camın altında yatay LED şerit, ön yüzde dikey durum çubuğu (6 dilim), solda üç kollu turnike.
 * Kart FO5: açılışta makine ölü (`off`: ekran kara, şerit ve çubuk sönük); yıldırım düşünce çalışır (`on`: şerit ve
 * çubuk yeşil yanar, ekranda onay işareti, çevresindeki çeliğe 1 px renk vurur; yuvarlak hale yok), kol açılır.
 */
function readerSprite(storm: boolean, on: boolean, gate: number) {
  const s = new Buf(48, 78),
    ox = 14; // kol için solda pay
  s.mode = storm ? 1 : 0;
  // turnike kolları (gövdenin solunda, göbekten çıkar)
  const hubX = ox + 1,
    hubY = 44,
    drop = Math.round(gate * 9);
  if (gate < 0.95) {
    s.rect(hubX - 13, hubY - 1 + drop, 14, 3, STEEL[2]);
    s.rect(hubX - 13, hubY - 1 + drop, 14, 1, STEEL[3]);
    s.rect(hubX - 13, hubY + 1 + drop, 14, 1, STEEL[0]);
    s.rect(hubX - 14, hubY - 1 + drop, 1, 3, STEEL[1]);
  }
  for (let k = 0; k < 9; k++) {
    s.p(hubX - 2 - k * (1 - gate * 0.6), hubY + 3 + k + drop * 0.5, STEEL[1]);
    s.p(hubX - 1 - k * (1 - gate * 0.6), hubY + 3 + k + drop * 0.5, STEEL[2]);
  }
  // gövde: ön yüz + sağ yan
  s.rect(ox, 16, 20, 56, STEEL[2]);
  s.rect(ox, 16, 3, 56, STEEL[3]);
  s.rect(ox + 16, 16, 4, 56, STEEL[1]);
  s.rect(ox + 20, 18, 6, 54, STEEL[0]);
  s.rect(ox + 20, 18, 1, 54, 0x3a4256);
  for (let y = 20; y < 50; y++) s.p(ox + 4, y, STEEL[3]); // tek parlama
  s.rect(ox + 2, 52, 16, 1, STEEL[1]); // servis kapağı
  s.rect(ox + 2, 53, 16, 1, STEEL[3]);
  s.p(ox + 16, 60, STEEL[0]); // kilit
  s.p(ox + 16, 61, STEEL[3]);
  // taban
  s.rect(ox - 2, 72, 30, 2, STEEL[1]);
  s.rect(ox - 2, 72, 30, 1, STEEL[2]);
  // göbek
  s.rect(ox - 2, 41, 4, 7, STEEL[1]);
  s.rect(ox - 2, 41, 4, 1, STEEL[3]);
  s.p(ox - 1, 44, STEEL[0]);
  // okuyucu başı: eğik koyu cam
  s.poly(
    [
      [ox - 1, 15],
      [ox + 1, 3],
      [ox + 21, 3],
      [ox + 21, 15],
    ],
    0x141a26,
  );
  s.rect(ox + 21, 5, 5, 11, 0x0c1018);
  s.rect(ox + 1, 2, 21, 1, STEEL[3]);
  s.rect(ox + 22, 4, 4, 1, STEEL[1]);
  s.line(ox + 2, 5, ox + 1, 12, 0x2e3a52); // cam yansıması
  s.line(ox + 4, 4, ox + 3, 8, 0x2e3a52);
  s.raw = true;
  // temassız işareti (üç yay) + ekran
  const C = LED,
    ic = on ? C[1] : 0x3a4458;
  for (const [x, y] of [
    [4, 9],
    [6, 7],
    [6, 8],
    [6, 10],
    [6, 11],
    [5, 6],
    [5, 12],
    [8, 6],
    [8, 7],
    [8, 11],
    [8, 12],
    [9, 8],
    [9, 9],
    [9, 10],
    [7, 5],
    [7, 13],
  ])
    s.p(ox + x, y, ic);
  s.rect(ox + 12, 5, 8, 8, on ? 0x0f3a24 : 0x0c1018);
  if (on) {
    // onay işareti
    for (const [x, y] of [
      [13, 9],
      [14, 10],
      [15, 11],
      [16, 10],
      [17, 9],
      [18, 8],
    ])
      s.p(ox + x, y, C[2]);
    s.p(ox + 18, 7, C[1]);
    s.p(ox + 14, 11, C[1]);
    s.p(ox + 13, 10, C[1]);
  }
  // yatay LED şerit (cam altı)
  for (let i = 0; i < 18; i++) {
    const c = on ? (i > 3 && i < 14 ? C[2] : C[1]) : 0x232a3c;
    s.p(ox + 1 + i, 16, c);
    s.p(ox + 1 + i, 17, on ? C[1] : 0x1a2030);
  }
  // dikey durum çubuğu: 6 dilim
  s.raw = false;
  s.rect(ox + 7, 22, 6, 26, 0x1a2030);
  s.raw = true;
  for (let k = 0; k < 6; k++) {
    s.rect(ox + 8, 23 + k * 4, 4, 3, on ? C[1] : 0x232a3c);
    if (on) s.rect(ox + 9, 23 + k * 4, 2, 1, C[2]);
  }
  // çeliğe vuran renk (yalnız yandığında): çubuğun ve şeridin kenarında 1 px
  if (on) {
    for (let y = 22; y < 48; y++) {
      s.p(ox + 6, y, mixc(STEEL[2], C[1], 0.55));
      s.p(ox + 13, y, mixc(STEEL[2], C[1], 0.55));
      if (y % 2 === 0) {
        s.p(ox + 5, y, mixc(STEEL[2], C[1], 0.3));
        s.p(ox + 14, y, mixc(STEEL[2], C[1], 0.3));
      }
    }
    for (let i = 0; i < 18; i++) s.p(ox + 1 + i, 18, mixc(STEEL[2], C[1], 0.45));
    for (let i = 2; i < 18; i += 2) s.p(ox + i, 19, mixc(STEEL[2], C[1], 0.25));
  }
  s.raw = false;
  s.outline(V3_OUTLINE);
  return s;
}

// ---------------------------------------------------------------- şimşek, yağmur, yaprak
function drawBolt(b: Buf, L: V3Layout, bolt: { seed: number; dx: number; age: number }) {
  if (bolt.age >= 1) return;
  b.raw = true;
  const fresh = bolt.age < 0.55,
    core = fresh ? 0xffffff : 0xb9c8ea,
    glow = fresh ? 0x9db6f0 : 0x5f76a8,
    pts: number[][] = [];
  // kırık çizgi: uzun keskin parçalar, sağa sola sert dönüşler; dallar dışa ve aşağı
  const seg = (x: number, y: number, yEnd: number, drift: number, s: number, depth: number) => {
    let px = x,
      py = y,
      i = 0,
      side = hash(s, 1, bolt.seed) > 0.5 ? 1 : -1;
    while (py < yEnd && i < 40) {
      const len = 7 + hash(i, s, bolt.seed) * (depth ? 6 : 11),
        nx = px + side * (3 + hash(i, s + 1, bolt.seed) * (depth ? 5 : 8)) + drift * len * 0.3,
        ny = Math.min(yEnd, py + len);
      pts.push([px, py, nx, ny, depth]);
      if (depth < 1 && i > 0 && hash(i, s + 2, bolt.seed) > 0.62 && fresh)
        seg(nx, ny, Math.min(yEnd, ny + 22 + hash(i, s + 4, bolt.seed) * 30), side * 1.4, s + 11 + i, 1);
      px = nx;
      py = ny;
      side = hash(i, s + 3, bolt.seed) > 0.22 ? -side : side;
      i++;
    }
  };
  seg(L.cx + bolt.dx, -2, L.gy - 60 - hash(bolt.seed, 7) * 18, (hash(bolt.seed, 9) - 0.5) * 0.3, 1, 0);
  const each = (f: (x: number, y: number, depth: number) => void) => {
    for (const [x0, y0, x1, y1, depth] of pts) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let k = 0; k <= n; k++)
        f(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), depth);
    }
  };
  each((x, y, depth) => {
    if (depth && !fresh) return;
    for (const [ox, oy] of depth
      ? [
          [-1, 0],
          [1, 0],
        ]
      : [
          [-2, 0],
          [2, 0],
          [-1, 0],
          [0, -1],
          [0, 1],
        ])
      b.p(x + ox, y + oy, glow);
  });
  each((x, y, depth) => {
    b.p(x, y, core);
    if (!depth) b.p(x + 1, y, core);
  });
  b.raw = false;
}
/**
 * Makineye düşen yıldırım: gökten okuyucunun camına kırık çizgi (sapma inerken daralır, uç tam okuyucuda), iki kısa
 * dal; şehrin ve parkın önünde çizilir (arka şimşekler kulelerin arkasında kalır).
 */
function drawStrike(b: Buf, L: V3Layout, bolt: { seed: number; age: number }, ink?: number) {
  if (bolt.age >= 1) return;
  const R = L.reader,
    tx = R.x + 10,
    ty = R.y + 4,
    sx = tx - 18 + Math.round(hash(bolt.seed, 3) * 12),
    fresh = bolt.age < 0.55,
    core = fresh ? 0xffffff : 0xb9c8ea,
    glow = fresh ? 0x9db6f0 : 0x5f76a8,
    pts: [number, number][] = [[sx, -2]],
    n = Math.max(6, Math.round(ty / 14));
  for (let i = 1; i <= n; i++) {
    const u = i / n,
      jit = i === n ? 0 : (hash(i, 7, bolt.seed) - 0.5) * 16 * (1 - u * 0.8);
    pts.push([Math.round(sx + (tx - sx) * u + jit), Math.round(-2 + (ty + 2) * u)]);
  }
  const line = (x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => void) => {
    const m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= m; k++)
      f(Math.round(x0 + ((x1 - x0) * k) / m), Math.round(y0 + ((y1 - y0) * k) / m));
  };
  const branches: [number, number, number, number][] = [];
  if (fresh)
    for (const i of [Math.floor(n * 0.35), Math.floor(n * 0.6)]) {
      const [x, y] = pts[i],
        side = hash(i, 9, bolt.seed) > 0.5 ? 1 : -1;
      branches.push([x, y, x + side * (8 + Math.round(hash(i, 10, bolt.seed) * 8)), y + 14]);
    }
  b.raw = true;
  if (ink !== undefined) {
    // iki tonlu karede beyaz çizgi mürekkep konturla okunur
    for (let i = 1; i < pts.length; i++)
      line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], (x, y) => b.rect(x - 2, y - 1, 7, 3, ink));
    for (const [x0, y0, x1, y1] of branches) line(x0, y0, x1, y1, (x, y) => b.rect(x - 1, y - 1, 3, 3, ink));
    for (let i = 1; i < pts.length; i++)
      line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], (x, y) => b.rect(x, y, 3, 1, 0xffffff));
    for (const [x0, y0, x1, y1] of branches) line(x0, y0, x1, y1, (x, y) => b.p(x, y, 0xffffff));
    b.raw = false;
    return;
  }
  for (let i = 1; i < pts.length; i++)
    line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], (x, y) => {
      b.p(x - 1, y, glow);
      b.p(x + 2, y, glow);
    });
  for (const [x0, y0, x1, y1] of branches) line(x0, y0, x1, y1, (x, y) => b.p(x, y, glow));
  for (let i = 1; i < pts.length; i++)
    line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], (x, y) => {
      b.p(x, y, core);
      b.p(x + 1, y, core);
    });
  b.raw = false;
}
/** Makinede kıvılcım (`age` 0..1): okuyucu başından dışa sıçrayan, yere düşen damlalar + gövdede kısa ark. */
function drawSparks(b: Buf, L: V3Layout, age: number) {
  if (!(age >= 0 && age < 1)) return;
  const R = L.reader,
    cx = R.x + 10,
    cy = R.y + 6;
  b.raw = true;
  for (let i = 0; i < 12; i++) {
    const ang = -Math.PI * (0.1 + 0.8 * hash(i, 41)),
      v = 18 + hash(i, 42) * 26,
      x = cx + Math.cos(ang) * v * age * 1.4,
      y = cy + Math.sin(ang) * v * age + 60 * age * age;
    if (age > 0.4 + hash(i, 43) * 0.6) continue;
    b.p(x, y, i % 3 ? 0xfff2a8 : 0xffffff);
    if (age < 0.5) b.p(x - Math.cos(ang), y - Math.sin(ang), 0xffb43a);
  }
  if (age < 0.6) {
    // gövdede zikzak ark (her karede başka yer)
    const ph = Math.floor(age * 14);
    for (let a = 0; a < 2; a++) {
      let x = R.x + 2 + Math.floor(hash(ph, a, 44) * 16),
        y = R.y + 18 + Math.floor(hash(ph, a, 45) * 30);
      for (let k = 0; k < 6; k++) {
        b.p(x, y, k % 2 ? 0x9fe8ff : 0xffffff);
        x += hash(ph, a * 7 + k, 46) > 0.5 ? 1 : -1;
        y += 1;
      }
    }
  }
  b.raw = false;
}

/** "OF Rakam" (ui/digit-font.ts DIGIT_GLYPHS) saatin glifleri: oyun saatinin fontu, 4×5 piksel (test: aynı) */
export const V3_CLOCK_GLYPHS: Record<string, readonly string[]> = {
  '0': ['.##.', '#..#', '#..#', '#..#', '.##.'],
  '9': ['.##.', '#..#', '.###', '...#', '.##.'],
  ':': ['.', '#', '.', '#', '.'],
};
/** gökteki mesai saati: metin, yerine oturmuş hâlde glif pikseli başına sanat pikseli */
export const V3_CLOCK = { text: '09:00', px: 3 } as const;
/** saatin glif pikselleri (glif ızgarası, 21×5) */
const CLOCK_ON: [number, number][] = (() => {
  const on: [number, number][] = [];
  let gx = 0;
  for (const ch of V3_CLOCK.text) {
    const g = V3_CLOCK_GLYPHS[ch];
    if (!g) continue;
    g.forEach((row, r) => [...row].forEach((c, i) => c === '#' && on.push([gx + i, r])));
    gx += g[0].length + 1;
  }
  return on;
})();
const CLOCK_GW = [...V3_CLOCK.text].reduce((a, c) => a + (V3_CLOCK_GLYPHS[c]?.[0].length ?? 0) + 1, -1);
/** saatin yerine oturmuş kutusu (sanat pikseli; ortalı, logo penceresiyle ufuk arası); `P` yalnız genişlik/yükseklik */
export function v3ClockBox(L: V3Layout, P: number = V3_CLOCK.px) {
  const w = CLOCK_GW * P,
    h = 5 * P,
    top = L.title.y + L.title.h,
    y = Math.round(top + (L.gy - top - 5 * V3_CLOCK.px) * 0.18);
  return { x: L.cx - (w >> 1), y, w, h };
}
/**
 * Girişteki en büyük glif pikseli: genişliğin ≈ %90'ı (telefonda ekran genişliğine yakın), yükseklikte logo
 * penceresinin altıyla ufuk arası (PC'de gökten taşmaz, ağaçların üstüne inmez).
 */
export function v3ClockBig(L: V3Layout) {
  const top = L.title.y + L.title.h + 2;
  return Math.max(
    V3_CLOCK.px,
    Math.min(Math.floor((L.W * 0.9) / CLOCK_GW), Math.floor((L.gy - top - 4) / 5)),
  );
}
/**
 * Saatin o anki glif pikseli ve kutusu (`age`: belirdiğinden beri ms). Giriş (`V3_FX.clockInMs`): ekran genişliğine
 * yakın büyük boydan tam sayı basamaklarla küçülür (hızlanarak: "çarpar"), merkez yerine kayar; sonra yerinde.
 */
export function v3ClockAt(L: V3Layout, age: number) {
  const fin = v3ClockBox(L),
    IN = V3_FX.clockInMs;
  if (!(age < IN)) return { P: V3_CLOCK.px, ...fin };
  const big = v3ClockBig(L),
    e = Math.max(0, age / IN) ** 2,
    P = Math.max(V3_CLOCK.px, Math.round(big - (big - V3_CLOCK.px) * e)),
    top = L.title.y + L.title.h + 2,
    cy0 = top + (big * 5) / 2,
    cy1 = fin.y + fin.h / 2,
    cy = cy0 + (cy1 - cy0) * e,
    w = CLOCK_GW * P,
    h = 5 * P;
  return { P, x: L.cx - (w >> 1), y: Math.round(cy - h / 2), w, h };
}
/** Koşan Pınar'ın topuzu saate değecekse (PC orta plan) saat o plan boyunca başının üstüne çıkar. */
export function clockLift(L: V3Layout, act: PinarAct) {
  if (!act.plan || act.plan === 'rise' || act.plan === 'close') return 0;
  // plan boyunca sabit: başın en yüksek olduğu ilk kareye göre
  const box = v3ClockBox(L),
    [dy] = V3_RUN.plans.find((p) => p.plan === act.plan)!.dy,
    top = L.feetY + Math.round(dy * (L.feetY - L.gy)) - 4 * act.z - RUN_TOP * act.z;
  return Math.round(clamp(box.y + box.h + 3 - top, 0, box.y - 8));
}
/**
 * Gökte elektrikli "09:00" (`age`: belirdiğinden beri ms; kart FO5 rev 2, Cenk: "9 yazısı daha gerilimli büyük gelsin
 * süre başladı gibi"). Giriş: ekran genişliğine yakın büyük, tam sayı basamaklarla küçülerek yerine çarpar. Oturunca
 * (`clockInMs`) `clockHitMs` boyunca: kesik yanıp sönme, dışa saçılan kıvılcım, yoğun ark (sarsıntı + beyaz flaş
 * CoverScene ve `openingTimeline`). Sonra okunur boyda yanar: buz mavisi çekirdek, camgöbeği kenar, titrek hale,
 * ara sıra çatırdayan ark.
 */
function drawSkyClock(b: Buf, L: V3Layout, age: number, t: number, lift = 0) {
  if (!(age >= 0)) return;
  const IN = V3_FX.clockInMs,
    HIT = V3_FX.clockHitMs,
    hit = age >= IN && age < IN + HIT,
    hitA = hit ? (age - IN) / HIT : 1;
  // oturunca kesik kesik (gerilim), sonra arada tek kare sönme
  if (hit && [1, 1, 0, 1, 0, 1, 1, 0, 1, 1][Math.floor(hitA * 10)] === 0) return;
  if (age >= IN + HIT && Math.floor(t / 60) % 23 === 0) return;
  const { P, x: bx, y: by0, w: bw, h: bh } = v3ClockAt(L, age),
    by = by0 - Math.round(lift),
    on = CLOCK_ON,
    hot = age < IN + HIT,
    g = P > 4 ? 2 : 1; // hale kalınlığı büyük boyda iki kat
  b.raw = true;
  // hale: her glif pikselinin çevresi titrek koyu mavi (bayer + zaman), kenar camgöbeği
  for (const [x, y] of on)
    for (let yy = -2 * g; yy < P + 2 * g; yy++)
      for (let xx = -2 * g; xx < P + 2 * g; xx++) {
        if (xx >= 0 && yy >= 0 && xx < P && yy < P) continue;
        const X = bx + x * P + xx,
          Y = by + y * P + yy,
          edge = xx >= -g && yy >= -g && xx < P + g && yy < P + g;
        if (edge) b.p(X, Y, 0x2fa8e8);
        else if (bayer(X + (Math.floor(t / 90) & 3), Y) < (hot ? 0.6 : 0.35)) b.p(X, Y, 0x1d3f8a);
      }
  for (const [x, y] of on) {
    const X = bx + x * P,
      Y = by + y * P;
    for (let yy = 0; yy < P; yy++)
      for (let xx = 0; xx < P; xx++)
        b.p(X + xx, Y + yy, (xx === 0 && yy === 0) || (hit && hitA < 0.25) ? 0xffffff : 0xd8f4ff);
  }
  // çatırdayan arklar: rakamların üst/alt kenarından zikzak (her 80 ms başka yer); girişte ve oturunca çok, uzun
  const ph = Math.floor(t / 80),
    arcs = hot ? 7 : 2,
    len = hot ? 4 + P : 5;
  for (let a = 0; a < arcs; a++) {
    const [px, py] = on[Math.floor(hash(ph, a, 61) * on.length)],
      up = hash(ph, a, 62) > 0.5 ? -1 : 1;
    let x = bx + px * P + (P >> 1),
      y = by + py * P + (up < 0 ? -1 - g : P + g);
    for (let k = 0; k < len; k++) {
      b.p(x, y, k === 0 ? 0xffffff : 0x9fe8ff);
      x += hash(ph, a * 5 + k, 63) > 0.5 ? 1 : -1;
      y += up;
    }
  }
  // oturuş: kutunun çevresinden dışa saçılan kıvılcımlar (yaşla uzaklaşır, yere doğru düşer)
  if (hit) {
    const cx = bx + bw / 2,
      cy = by + bh / 2;
    for (let i = 0; i < 18; i++) {
      if (hitA > 0.35 + hash(i, 71) * 0.65) continue;
      const ang = hash(i, 72) * Math.PI * 2,
        r = bw * 0.35 + (10 + hash(i, 73) * 30) * hitA * 1.6,
        x = cx + Math.cos(ang) * r * 1.2,
        y = cy + Math.sin(ang) * r * 0.6 + 30 * hitA * hitA;
      b.p(x, y, i % 3 ? 0xfff2a8 : 0xffffff);
      if (hitA < 0.5) b.p(x - Math.cos(ang), y - Math.sin(ang) * 0.5, 0x9fe8ff);
    }
  }
  b.raw = false;
}
function drawRain(b: Buf, L: V3Layout, t: number, amt: number, ground = true) {
  b.raw = true;
  const n = Math.floor(((L.W * L.H) / 150) * amt);
  for (let i = 0; i < n; i++) {
    const far = i % 3 === 0,
      sp = far ? 0.32 : 0.52,
      len = far ? 4 : 7,
      x0 = hash(i, 131) * (L.W + 60),
      y0 = hash(i, 132) * (L.H + 20),
      y = ((y0 + t * sp) % (L.H + 20)) - 10,
      x = ((x0 + t * sp * 0.34) % (L.W + 60)) - 30,
      c = far ? 0x5d7090 : 0x9db4d6;
    for (let k = 0; k < len; k++) b.p(x + k * 0.36, y + k, k === len - 1 && !far ? 0xdfe9f8 : c);
  }
  if (!ground) {
    b.raw = false;
    return;
  }
  // zeminde sıçrama
  const m = Math.floor((L.W / 9) * amt),
    ph = Math.floor(t / 90);
  for (let i = 0; i < m; i++) {
    const k = ph + i * 7,
      x = Math.floor(hash(k, 133) * L.W),
      y = L.gy + 10 + Math.floor(hash(k, 134) * (L.H - L.gy - 12)),
      f = (t / 90) % 1;
    b.p(x - 1 - (f > 0.5 ? 1 : 0), y - (f > 0.5 ? 1 : 0), 0xa9bcdc);
    b.p(x + 1 + (f > 0.5 ? 1 : 0), y - (f > 0.5 ? 1 : 0), 0xa9bcdc);
    if (f < 0.5) b.p(x, y - 1, 0xdfe9f8);
  }
  // su birikintisinde halkalar: büyüyüp söner
  for (let i = 0; i < 7 * amt; i++) {
    const ag = (t / 520 + hash(i, 135)) % 1,
      k = Math.floor(t / 520 + hash(i, 135)),
      y = L.feetY + 8 + hash(k, i, 136) * (L.H - L.feetY - 12),
      x = L.cx + (hash(k, i, 137) - 0.5) * 1.3 * pathHalf(L, y),
      r = 2 + ag * 7;
    for (let q = 0; q < 14; q++) {
      const a = (q / 14) * Math.PI * 2;
      if (ag < 0.55 || q % 2)
        b.p(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.38, ag < 0.5 ? 0x9db4d6 : 0x5d7090);
    }
  }
  b.raw = false;
}
/** kahvecinin üstünde ince buhar: güneşte yükselir, fırtınada yana savrulur */
function drawSteam(b: Buf, L: V3Layout, t: number, gust: number) {
  const x0 = L.cx - 34,
    y0 = L.gy - 57;
  for (let i = 0; i < 5; i++) {
    const a = (t / 2600 + i / 5) % 1,
      x = Math.round(x0 + Math.sin(a * 5 + i) * 2.4 + a * (3 + gust * 22)),
      y = Math.round(y0 - a * (22 - gust * 12)),
      w = a < 0.3 ? 2 : a < 0.7 ? 4 : 3;
    for (let q = 0; q < w; q++)
      for (let r = 0; r < (w > 2 ? 3 : 2); r++)
        b.tint(x + q, y + r, gust ? 0x8fa0b4 : 0xffffff, 0.6 * (1 - a));
  }
}
/** güvercin (sağa bakar): dikilir, yemlenir; kaçarken sola uçar, iki kanat karesi */
const BIRD = {
  up: [
    '.......ddd..',
    '.......dyde.',
    '..mmmm.gg...',
    '.mmllmmgp...',
    'mmlllmmmm...',
    '.mwwwwmm....',
    '..wwwww.....',
    '...r..r.....',
  ],
  peck: [
    '............',
    '............',
    '..mmmmm.....',
    '.mmllmmm....',
    'mmlllmmmgg..',
    '.mwwwwmmpdd.',
    '..wwwww.dyde',
    '...r..r.....',
  ],
  flap0: ['....lw......', '....llw.....', '....mllw....', 'e.dmmmmmmm..', '.ddmwwwwmmm.', '.....www..mm'],
  flap1: ['............', 'e.dmmmmmmm..', '.ddmwwwwmmm.', '....mllw..mm', '....llw.....', '....lw......'],
};
const BIRD_KEY: Record<string, number> = {
  d: 0x4a5470,
  y: 0xf2a53a,
  e: 0xe9c07a,
  g: 0x4f8f86,
  p: 0x8a6fa0,
  m: 0x76819d,
  l: 0xa9b3c9,
  w: 0xe6ebf2,
  r: 0xe0705a,
};
const birds = new Map<string, Buf>();
function birdSprite(k: keyof typeof BIRD, mode: number) {
  let s = birds.get(k + mode);
  if (s) return s;
  s = new Buf(14, 10);
  s.mode = mode;
  BIRD[k].forEach((r, y) => [...r].forEach((q, x) => q !== '.' && s!.p(x + 1, y + 1, BIRD_KEY[q])));
  s.outline(V3_OUTLINE);
  birds.set(k + mode, s);
  return s;
}
/** iki güvercin yolun güneşli taşında yem arar; bulut gelince havalanıp sola kaçar */
function drawBirds(b: Buf, L: V3Layout, t: number, act: number | undefined) {
  const fly = ((act ?? 0) - V3_T.cloud + 60) / 850,
    ks = (L.H - L.feetY) / 100;
  if (fly >= 1) return;
  [
    [-36, 47],
    [-14, 55],
  ].forEach(([dx, dy], i) => {
    const y0 = L.feetY + Math.round(dy * ks);
    if (fly > 0) {
      const u = Math.max(0, fly - i * 0.08);
      b.blit(
        birdSprite(Math.floor(t / 70 + i) & 1 ? 'flap0' : 'flap1', b.mode),
        L.cx + dx - u * (80 + i * 14),
        y0 - 10 - u * u * 140 - u * 40,
      );
      return;
    }
    const x = L.cx + dx + (Math.floor(t / 900 + i) % 3) * 2;
    for (let q = 0; q < 11; q++) b.tint(x + 3 + q, y0 - 1 + (q > 6 ? 1 : 0), 0x3a3448, 0.45);
    b.blit(birdSprite(Math.floor(t / 180 + i * 5) % 7 < 2 ? 'peck' : 'up', b.mode), x, y0 - 9);
  });
}
function drawLeaves(b: Buf, L: V3Layout, t: number, gust: number) {
  const n = 5 + Math.round(gust * 12),
    sp = 0.022 + gust * 0.06;
  for (let i = 0; i < n; i++) {
    const per = L.W + 60,
      x = ((hash(i, 141) * per + t * sp * (0.7 + hash(i, 142) * 0.7)) % per) - 30,
      yb = L.gy - 40 + hash(i, 143) * (L.H - L.gy + 10),
      y = yb + Math.sin(t * 0.003 + i * 1.7) * 7 + Math.sin(t * 0.0011 + i) * 10,
      f = Math.floor(t / 130 + i) % 4,
      c = [LEAF[4], 0xe8c45a, LEAF[3], 0xd98a2e][i % 4],
      d = [LEAF[2], 0xb8862a, LEAF[1], 0x9a5a1c][i % 4];
    if (f === 0) {
      b.p(x, y, c);
      b.p(x + 1, y, c);
      b.p(x + 2, y + 1, d);
    } else if (f === 1) {
      b.p(x + 1, y - 1, c);
      b.p(x + 1, y, c);
      b.p(x, y + 1, d);
    } else if (f === 2) {
      b.p(x, y + 1, d);
      b.p(x + 1, y, c);
      b.p(x + 2, y, c);
    } else {
      b.p(x, y, c);
      b.p(x + 1, y + 1, d);
    }
  }
  if (gust > 0.3) {
    // uçuşan kâğıt (çıktı kâğıdı): fırtınada sürüklenir
    const per = L.W + 80,
      x = ((t * 0.075) % per) - 40,
      y = L.feetY - 30 + Math.sin(t * 0.004) * 16 + Math.sin(t * 0.0017) * 12,
      f = Math.floor(t / 110) % 3;
    b.raw = true;
    if (f === 0) {
      b.rect(x, y, 5, 4, 0xe9edf2);
      b.rect(x, y + 3, 5, 1, 0xaab4c6);
      b.p(x + 1, y + 1, 0x8a94aa);
      b.p(x + 2, y + 1, 0x8a94aa);
    } else if (f === 1) {
      b.rect(x, y + 1, 6, 2, 0xe9edf2);
      b.rect(x + 1, y + 3, 5, 1, 0xaab4c6);
    } else {
      b.rect(x + 1, y, 3, 5, 0xe9edf2);
      b.rect(x + 3, y, 1, 5, 0xaab4c6);
    }
    b.raw = false;
  }
}

// ---------------------------------------------------------------- sahne
/**
 * Yakın planda anime hız çizgileri: sahne kararır, yüzün çevresinden dışa sivri kamalar açılır. Kamalar 60 ms'de bir
 * yer değiştirir; uçları yüze değmez.
 */
function drawSpeed(b: Buf, L: V3Layout, t: number, fy: number) {
  const d = b.d;
  for (let i = 0; i < d.length; i++) d[i] = (((d[i] >>> 1) & 0x7f7f7f) + 0x140804) | 0xff000000;
  const ph = Math.floor(t / 60),
    R = Math.hypot(L.W, L.H) * 0.75,
    n = 58,
    cx = L.cx;
  b.raw = true;
  for (let i = 0; i < n; i++) {
    const a = ((i + hash(i, ph, 301) * 0.8) / n) * Math.PI * 2,
      w = (0.012 + hash(i, ph, 302) ** 2 * 0.05) * (L.W > 260 ? 0.8 : 1),
      r0 = (L.W > 260 ? 96 : 74) + hash(i, ph, 303) * 60,
      c = hash(i, ph, 304);
    b.poly(
      [
        [cx + Math.cos(a) * r0, fy + Math.sin(a) * r0 * 1.12],
        [cx + Math.cos(a - w) * R, fy + Math.sin(a - w) * R],
        [cx + Math.cos(a + w) * R, fy + Math.sin(a + w) * R],
      ],
      c > 0.62 ? 0xf4f8ff : c > 0.3 ? 0x8ea6cf : 0x0a0d18,
    );
  }
  b.raw = false;
}
/** orta planda kenarlardan akan ince çizgiler */
function drawStreaks(b: Buf, L: V3Layout, t: number) {
  const ph = Math.floor(t / 60);
  b.raw = true;
  for (let i = 0; i < 22; i++) {
    const a = ((i + hash(i, ph, 311)) / 22) * Math.PI * 2,
      r = 0.46 + hash(i, ph, 312) * 0.12,
      x = L.cx + Math.cos(a) * L.W * r,
      y = L.H * 0.56 + Math.sin(a) * L.H * r;
    b.line(x, y, x + Math.cos(a) * L.W * 0.2, y + Math.sin(a) * L.H * 0.16, i % 3 ? 0x8ea6cf : 0xf4f8ff);
  }
  b.raw = false;
}

interface Layers {
  sky: Buf;
  city: Buf;
  ground: Buf;
  clouds: Cloud[];
  strips: Buf[];
  bench: Buf;
  bag: Buf;
  lamp: Buf;
  trees: { crown: Buf; trunk: Buf; R: number }[];
  fronds: Frond[];
}
interface Cloud {
  s: Buf;
  x: number;
  y: number;
  v: number;
}
/** yıldırım anının iki tonu: soğuk beyaz ve mürekkep */
const HOT = 0xeef4ff,
  COLD = 0x0a0d18;

export class OpeningV3 {
  L: V3Layout;
  private st: Layers[] = [];
  private trees: Tree[] = [];
  private a: Buf;
  private figs = new Map<string, Buf>();
  private b2: Buf;
  private out: Uint8ClampedArray;
  /** koşu kareleri (plan + kare); güneşli bölümde kare kare hazırlanır (`warm`) */
  private runs = new Map<string, RunFig>();
  /** yakın planın ekrana göre ölçeği: topuz saatin altında kalır */
  private closeQ: number;
  /** son çizilen koşu planı (test, tanı) */
  plan: ParkPlan | null = null;
  constructor(W: number, H: number) {
    const L = (this.L = v3Layout(W, H));
    this.a = new Buf(L.W, L.H);
    this.b2 = new Buf(L.W, L.H);
    this.out = new Uint8ClampedArray(L.W * L.H * 4);
    this.closeQ = Math.min(1, (L.H - L.gy + 62) / 65 / PARK_PLANS.close.k);
    const trees = this.trees;
    trees.push(
      { x: L.cx - 82, base: L.gy + 36, h: 44, r: 36, seed: 1 },
      { x: L.cx + 86, base: L.gy + 29, h: 36, r: 32, seed: 2 },
    );
    for (let k = 1; L.cx - 76 - k * 78 > -30; k++)
      trees.unshift(
        {
          x: L.cx - 78 - k * 80 + (k % 2) * 9,
          base: L.gy + 24 + (k % 2) * 6,
          h: 34,
          r: 27 + (k % 2) * 5,
          seed: 2 + k * 2,
        },
        {
          x: L.cx + 86 + k * 76 - (k % 2) * 7,
          base: L.gy + 33 - (k % 2) * 7,
          h: 36,
          r: 28 + ((k + 1) % 2) * 6,
          seed: 3 + k * 2,
        },
      );
    // güneşli hâl hemen kurulur; fırtına katmanları güneşli bölümde parça parça (`warm`), gerekirse `layers` bitirir
    this.st[0] = {} as Layers;
    for (const _ of this.build(0)) void _;
  }
  private storming: Generator<undefined> | null = null;
  /** katmanları parça parça kurar: her adım bir karede sığacak kadar kısa */
  private *build(mode: 0 | 1): Generator<undefined> {
    const L = this.L,
      storm = !!mode,
      S = (this.st[mode] ??= {} as Layers),
      tmp = new Buf(L.W, L.H),
      // tam boy tampondan yalnız gereken satırlar saklanır (bellek)
      cut = (y0: number, y1: number) => {
        const c = new Buf(L.W, y1 - y0);
        c.d.set(tmp.d.subarray(y0 * L.W, y1 * L.W));
        return c;
      };
    drawSky(tmp, L, storm);
    S.sky = cut(0, L.gy);
    S.clouds = storm
      ? []
      : [
          [54, 20, 0.02, 0.36, 2.2],
          [34, 13, 0.62, 0.05, 3.2],
          [66, 24, 0.86, 0.46, 1.6],
          [28, 11, 0.36, 0.7, 2.6],
        ].map(([w, h, x, y, v], i) => ({
          s: cloudSprite(w, h, i + 1),
          x: x * (L.W + 80),
          y: Math.round(y * L.gy * 0.62) + 4,
          v,
        }));
    yield;
    tmp.d.fill(0);
    yield* drawCity(tmp, L, storm);
    S.city = cut(0, L.gy);
    yield;
    tmp.mode = 0;
    yield* drawGround(tmp, L, storm, this.trees, S.city);
    S.ground = cut(L.gy, L.H);
    yield;
    S.strips = [];
    if (storm)
      for (const r of [0, 1, 2] as const) {
        S.strips.push(stormStrip(L, r));
        yield;
      }
    S.trees = [];
    for (const T of this.trees) {
      S.trees.push(treeSprites(T, storm));
      if (storm) yield;
    }
    S.fronds = foreground(L, storm);
    yield;
    S.bench = benchSprite(storm).inked(V3_OUTLINE);
    S.bag = bagSprite(storm).inked(V3_OUTLINE);
    S.lamp = lampSprite(storm).inked(V3_OUTLINE);
  }
  private layers(mode: 0 | 1): Layers {
    if (mode && !this.stormReady) {
      this.storming ??= this.build(1);
      for (const _ of this.storming) void _;
      this.stormReady = true;
    }
    return this.st[mode];
  }
  private stormReady = false;

  /** ağaç: gövde diplerinden, taç satır satır eğilir; fırtınada rüzgâr yönüne (sağa) yatar */
  private tree(i: number, t: number, gust: number) {
    const T = this.trees[i],
      { R } = this.st[0].trees[i],
      lean = gust * (15 + Math.sin(t * 0.0045 + i) * 4) + Math.sin(t * 0.0013 + i * 1.7) * (1 - gust) * 0.8,
      h = T.h + 12;
    return {
      cx: T.x - R,
      cy: T.base - T.h - Math.round(T.r * 0.62) - R,
      tx: T.x - 12,
      ty: T.base - T.h - 10,
      trunk: (y: number) => lean * 0.5 * (1 - y / h) ** 1.6,
      crown: (y: number) =>
        lean * (0.45 + 0.9 * (1 - y / (2 * R))) +
        Math.sin(t * (0.0022 + gust * 0.007) - y * 0.11 + i) * (0.7 + gust * 1.2),
    };
  }

  private frame(b: Buf, mode: 0 | 1, s: V3State) {
    const L = this.L,
      S = this.layers(mode),
      t = s.t,
      gust = mode ? 1 : 0;
    b.mode = mode;
    b.raw = false;
    b.d.set(S.sky.d);
    for (const c of S.clouds) {
      const per = L.W + c.s.w + 40;
      b.blit(c.s, ((c.x + (t / 1000) * c.v) % per) - c.s.w - 10, c.y);
    }
    // fırtına: üç sıra alçak bulut, yakındaki hızlı akar
    S.strips.forEach((q, r) => {
      const x = Math.round((t / 1000) * (5 + r * 7) + r * 37) % q.w;
      b.blit(q, x - q.w, 0);
      b.blit(q, x, 0);
    });
    if (mode && s.bolt && (s.flash ?? 0) > 0) {
      // şimşeğin çevresinde gök aydınlanır (titrek doku, yuvarlak hale değil: yukarıdan aşağı sütun)
      const bx0 = L.cx + s.bolt.dx + (s.bolt.hit ? 44 : 0),
        fl = s.flash ?? 0;
      for (let y = 0; y < L.gy; y++)
        for (let x = Math.max(0, bx0 - 80); x < Math.min(L.W, bx0 + 80); x++) {
          const k = fl * (1 - Math.abs(x - bx0) / 80) * (1 - (y / L.gy) * 0.4);
          if (k > bayer(x, y) * 0.7 + 0.1) b.tint(x, y, 0xa9bcf2, k * 0.6);
        }
    }
    if (mode && s.bolt && !s.bolt.hit) drawBolt(b, L, s.bolt);
    b.blit(S.city, 0, 0);
    // gökteki saat: yerine oturunca şehrin önünde, ağaçların arkasında (gök); büyük giriş ve çarpış her şeyin önünde
    const clockHot = s.clock !== undefined && s.clock < V3_FX.clockInMs + V3_FX.clockHitMs;
    // büyük giriş küçülürken kayma da yavaşça açılır, oturunca sıçramaz
    const lift = clockLift(L, pinarAct(s.act, t, L)) * Math.min(1, (s.clock ?? 0) / V3_FX.clockInMs) ** 2;
    if (s.clock !== undefined && !clockHot) drawSkyClock(b, L, s.clock, t, lift);
    awning(b, L.cx - 43, L.gy, 0, t, gust);
    awning(b, L.cx + 3, L.gy, 1, t, gust);
    drawSteam(b, L, t, gust);
    b.d.set(S.ground.d, L.gy * L.W);
    // arka sıra ağaçlar (kaldırımın önünde, çimde)
    this.trees.forEach((_, i) => {
      const q = this.tree(i, t, gust);
      b.blitBent(S.trees[i].trunk, q.tx, q.ty, q.trunk);
      b.blitBent(S.trees[i].crown, q.cx, q.cy, q.crown);
    });
    // lamba (bankın solunda)
    const lx = L.cx - 68,
      ly = L.feetY - 4;
    if (mode)
      // lamba ışığı ıslak çimde: basık sıcak havuz + aşağı akan yansıma
      for (let y = -3; y <= 22; y++)
        for (let x = -22; x <= 22; x++) {
          const pool = 1 - (x / 22) ** 2 - (y / 4) ** 2,
            col =
              y > 0 ? 1 - Math.abs(x + Math.sin(y * 1.1 + t * 0.004) * 1.4) / (4.5 - y * 0.12) - y / 26 : 0,
            a = Math.max(pool * 0.6, (y & 1) === 0 ? col * 0.7 : col * 0.35);
          if (a > 0.08) b.tint(lx + x, ly + 1 + y, 0xffd98a, Math.min(0.62, a));
        }
    b.blit(S.lamp, lx - 7 - INKED, ly - 82 - INKED);
    if (clockHot) drawSkyClock(b, L, s.clock!, t, lift); // büyük 09:00 ağaçların, lambanın önünde; Pınar'ın arkasında
    // bank + çanta + Pınar
    const bx = L.cx - (V3_BENCH.w >> 1),
      by = L.feetY - 76;
    for (let y = 0; y < 5; y++)
      for (let x = [0, -2, -1, 1, 6][y]; x < V3_BENCH.w + [0, 3, 4, 2, -4][y]; x++)
        b.tint(bx + x, L.feetY - 4 + y, mode ? 0x070b14 : 0x3b4a3e, 0.5);
    b.blit(S.bench, bx - INKED, by - INKED);
    const act = pinarAct(s.act, t, L);
    if (act.seat) this.belongings(b, S, by);
    const wk = windStep(mode, t);
    if (act.seat) b.blit(this.fig(mode, wk, act), L.cx - V3_FIG.ox, L.feetY - V3_FIG.feet - act.jolt);
    // ayakta: okuyucunun arkasında başlar; kameraya gelince her şeyin önüne geçer (aşağıda)
    const front = !!act.stand && act.front;
    if (act.stand && !front) this.drawStand(b, act);
    drawBirds(b, L, t, s.act);
    // okuyucu + yerdeki ışık
    const R = L.reader;
    for (let y = 0; y < 4; y++)
      for (let x = -2 + (y >> 1); x < 29 - y; x++)
        b.tint(R.x + x, R.y + 73 + y, mode ? 0x070b14 : 0x3b4a3e, 0.5);
    if (s.on)
      // çalışan makinenin yeşili ıslak zeminde: ışık havuzu + aşağı akan kırık yansıma
      for (let y = 0; y < 40; y++)
        for (let x = -26; x < 44; x++) {
          const u = x - 9,
            pool = 1 - (u / 32) ** 2 - ((y - 3) / 8) ** 2,
            col = 1 - Math.abs(u + Math.sin(y * 0.8 + t * 0.006) * 1.8) / 9 - y / 44,
            a = Math.max(pool * 0.55, col * ((y & 3) < 2 ? 0.9 : 0.45));
          if (a > 0.08)
            b.tint(R.x + x, R.y + 75 + y, u * u < 9 && y < 20 ? LED[2] : LED[1], Math.min(0.72, a));
        }
    b.mode = mode;
    b.blit(this.reader(mode, s), R.x - 14 - INKED, R.y - INKED);
    if (mode && s.bolt?.hit) drawStrike(b, L, s.bolt);
    if (s.spark !== undefined) drawSparks(b, L, s.spark);
    this.fronds(b, S, t, gust);
    if (front) {
      if (act.speed > 0.9) {
        drawSpeed(b, L, t, this.closeY());
        // hız çizgileri sahneyi karartır; 09:00 parlak kalır, koşan Pınar'ın yüzünü hiçbir boyda örtmez
        if (s.clock !== undefined) drawSkyClock(b, L, s.clock, t);
      }
      this.drawStand(b, act);
      if (act.splash && mode) this.drawSplash(b, act);
      if (act.speed > 0 && act.speed < 0.9) drawStreaks(b, L, t);
    }
    // yakın planda yüzün önü açık: yaprak ve kâğıt yok, yağmur seyrek
    const near = front && act.speed > 0.9;
    if (!near) drawLeaves(b, L, t, gust);
    if (mode && (s.rain ?? 0) > 0) drawRain(b, L, t, (s.rain ?? 0) * (near ? 0.4 : 1), !near);
  }
  /** bankta duran çanta ve pembe telefon (kalkınca yanında götürür) */
  private belongings(b: Buf, S: Layers, by: number) {
    const L = this.L;
    b.blit(S.bag, L.cx - 38 - INKED, by + 23 - INKED);
    b.rect(L.cx + 34, by + 33, 9, 1, V3_OUTLINE);
    b.rect(L.cx + 34, by + 34, 9, 2, PINKC[2]);
    b.rect(L.cx + 34, by + 34, 9, 1, PINKC[3]);
    for (const x of [33, 43]) b.rect(L.cx + x, by + 34, 1, 2, V3_OUTLINE);
  }
  private readers = new Map<string, Buf>();
  /** turnike karesi (kol 5 adımda açılır; önbellekli) */
  private reader(mode: 0 | 1, s: V3State) {
    const g = Math.round((s.gate ?? 0) * 5) / 5,
      key = `${mode}${s.on ? 1 : 0}${g}`;
    let r = this.readers.get(key);
    if (!r) this.readers.set(key, (r = readerSprite(!!mode, !!s.on, g).inked(V3_OUTLINE)));
    return r;
  }
  private fronds(b: Buf, S: Layers, t: number, gust: number) {
    S.fronds.forEach((F, i) => {
      const { h } = F.s,
        a = (1 + gust * 2.4) * Math.sin(t * (0.0016 + gust * 0.0052) + i * 1.9) + gust * 3;
      b.blitBent(F.s, F.x, F.y, (y) => a * (F.hang > 0 ? y / h : 1 - y / h) ** 1.4);
    });
  }

  /**
   * Yıldırım makineye düştüğü an: tüm sahne sert iki ton (soğuk beyaz gök ve zemin, mürekkep siluetler). Figür ve
   * vitrinler kendi ışığıyla ikiye bölünür, yüz okunur; ara ton, titreme yok.
   */
  private strikeFrame(b: Buf, s: V3State) {
    const L = this.L,
      S = this.st[0],
      D = this.layers(1),
      t = s.t,
      hot = pack(HOT),
      cold = pack(COLD);
    b.mode = 0;
    b.d.fill(hot);
    // tepede en yakın bulut sırası siyah kütle
    for (const r of [1, 2]) {
      const q = D.strips[r],
        x = Math.round((t / 1000) * (5 + r * 7) + r * 37) % q.w;
      for (const o of [x - q.w, x]) b.blitTwo(q, o, r === 1 ? -14 : 0, r === 1 ? 62 : 400, HOT, COLD);
    }
    b.blitTwo(D.city, 0, 0, 150, HOT, COLD);
    b.blitTwo(D.ground, 0, L.gy, 34, HOT, COLD);
    this.trees.forEach((_, i) => {
      const q = this.tree(i, t, 1);
      b.blitTwo(S.trees[i].trunk, q.tx, q.ty, 400, HOT, COLD, q.trunk);
      b.blitTwo(S.trees[i].crown, q.cx, q.cy, 400, HOT, COLD, q.crown);
    });
    // makineden kaçan uzun gölgeler (ışık kaynağı artık turnike): bank ve lamba sola uzar
    const line = (x: number, y: number, w: number) => {
      y = Math.round(y);
      if (y < L.gy || y >= L.H) return;
      for (let i = Math.max(0, Math.round(x)); i < Math.min(L.W, x + w); i++) b.d[y * L.W + i] = cold;
    };
    for (let y = 0; y < 34; y++) {
      const u = y / 34;
      line(L.cx - 52 - y * 2.2, L.feetY - 1 + y, 104 - u * 40);
      line(L.cx - 71 - y * 2.6, L.feetY - 4 + y * 0.7, 3);
    }
    const lx = L.cx - 68,
      ly = L.feetY - 4,
      by = L.feetY - 76;
    b.blitTwo(S.lamp, lx - 7 - INKED, ly - 82 - INKED, 190, HOT, COLD);
    b.blitTwo(S.bench, L.cx - (V3_BENCH.w >> 1) - INKED, by - INKED, 178, HOT, COLD);
    const act = pinarAct(s.act, t, L);
    if (act.seat) {
      b.blitTwo(S.bag, L.cx - 38 - INKED, by + 23 - INKED, 150, HOT, COLD);
      const f = this.fig(0, 1, act),
        x = L.cx - V3_FIG.ox,
        y = L.feetY - V3_FIG.feet - act.jolt;
      // mürekkep bank önünde 1 px beyaz kenar: figür ayrılır
      for (const [ox, oy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ])
        b.blitTwo(f, x + ox, y + oy, -1, HOT, COLD);
      b.blitTwo(f, x, y, 118, HOT, COLD);
    }
    const R = L.reader,
      rd = this.reader(0, s);
    b.blitTwo(rd, R.x - 14 - INKED, R.y - INKED, 128, HOT, COLD);
    this.st[0].fronds.forEach((F) => b.blitTwo(F.s, F.x + 2, F.y, 400, HOT, COLD));
    if (s.bolt) drawStrike(b, L, s.bolt, COLD);
    if (s.spark !== undefined) drawSparks(b, L, s.spark);
  }

  /** oturan Pınar karesi (önbellekli; poz ayrık, sınırlı sayıda: en çok `FIG_CAP` kare tutulur) */
  private fig(mode: 0 | 1, wk: number, act: PinarAct): Buf {
    const key = `${mode}:${wk}:${poseKey(act.seat!)}`;
    let f = this.figs.get(key);
    if (f) {
      this.figs.delete(key); // en son kullanılan sona
      this.figs.set(key, f);
      return f;
    }
    f = pinarSprite(!!mode, wk + 0.01, act.seat);
    this.figs.set(key, f);
    if (this.figs.size > FIG_CAP) this.figs.delete(this.figs.keys().next().value!);
    return f;
  }
  private run(plan: ParkPlan, i: number): RunFig {
    const key = plan + i;
    let f = this.runs.get(key);
    if (!f) this.runs.set(key, (f = runSprite(plan, i, this.closeQ)));
    return f;
  }
  /** güneşli bölümde her çizimde bir parça hazırlar (önce fırtına katmanları, sonra koşu kareleri): takılma olmaz */
  private warm() {
    if (!this.stormReady) {
      this.storming ??= this.build(1);
      if (this.storming.next().done) this.stormReady = true;
      return;
    }
    for (const p of Object.keys(PARK_PLANS) as ParkPlan[])
      for (let i = 0; i < PARK_PLANS[p].n; i++)
        if (!this.runs.has(p + i)) {
          this.run(p, i);
          return;
        }
  }
  /** yakın planda yüzün ortası */
  private closeY() {
    return Math.round(this.L.H - 43 * PARK_PLANS.close.k * this.closeQ);
  }
  /** ayakta / koşan Pınar: kare kendi boyunda, ayak tabanı bank hizası + `dy`; yakın planda yüz ekranın ortasında */
  private drawStand(b: Buf, act: PinarAct) {
    const L = this.L,
      f = this.run(act.plan!, act.frame),
      close = act.plan === 'close';
    this.plan = act.plan!;
    b.blit(
      f.s,
      L.cx + act.dx - f.ox,
      (close ? this.closeY() + [16, 6, 0, 0][act.frame] : L.feetY + act.dy) - f.oy - act.jolt,
    );
  }
  /** su sıçraması: basan botun iki yanına yay çizen damlalar (soğuk açık mavi) + ayak altı halkası */
  private drawSplash(b: Buf, act: PinarAct) {
    if (!act.splash) return;
    const L = this.L,
      z = act.z,
      k = z > 1.5 ? 2 : 1,
      fy = L.feetY + act.dy,
      fx = Math.round(L.cx + act.dx + act.splash.foot * 6.4 * z),
      a = act.splash.age;
    b.raw = true;
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1,
        spread = 7 + (i >> 1) * 4,
        px = fx + side * Math.round(spread * (0.5 + a) * z * 0.8),
        py = fy - Math.round((1 - (2 * a - 1) ** 2) * (4 + (i >> 1) * 2) * z) - k;
      b.rect(px, py, k, k, i < 3 ? 0xe0ecff : 0x9fb6d8);
    }
    for (let q = 0; q < 26; q++) {
      const w = (q / 26) * Math.PI * 2,
        r = (6 + a * 5) * z;
      if (q % 3) b.p(fx + Math.cos(w) * r, fy + Math.sin(w) * r * 0.28, 0x8fa8cc);
    }
    b.raw = false;
  }

  /**
   * Bir kare çiz: RGBA (W×H×4). Dönen dizi sonraki çağrıda yeniden kullanılır. Koşu da bu tampona çizilir: her plan
   * kendi pikselinde ayrı kare. `_split` eski çağrı biçimi (CoverScene) için durur, çizimi değiştirmez.
   */
  render(s: V3State, _split = false): Uint8ClampedArray {
    this.plan = null;
    if (s.act !== undefined && s.act > 150 && s.act < V3_T.strike) this.warm();
    const L = this.L,
      n = L.W * L.H,
      storm = Math.round(clamp(s.storm ?? 0) * 8) / 8; // palet adımı: 8 kademe
    const o = new Uint32Array(this.out.buffer);
    if (s.bolt?.hit && (s.flash ?? 0) >= 0.75) {
      this.strikeFrame(this.a, s);
      o.set(this.a.d);
      return this.out;
    }
    if (storm <= 0) {
      this.frame(this.a, 0, s);
      o.set(this.a.d);
    } else if (storm >= 1) {
      this.frame(this.a, 1, s);
      o.set(this.a.d);
    } else {
      this.frame(this.a, 0, s);
      this.frame(this.b2, 1, s);
      const A = this.a.d,
        B = this.b2.d,
        k = Math.round(storm * 256);
      for (let i = 0; i < n; i++) {
        const p = A[i],
          q = B[i];
        const r = ((p & 255) * (256 - k) + (q & 255) * k) >> 8,
          g = (((p >> 8) & 255) * (256 - k) + ((q >> 8) & 255) * k) >> 8,
          bl = (((p >> 16) & 255) * (256 - k) + ((q >> 16) & 255) * k) >> 8;
        o[i] = (0xff000000 | (bl << 16) | (g << 8) | r) >>> 0;
      }
    }
    const fl = clamp(s.flash ?? 0);
    if (fl > 0) {
      // şimşek parlaması: soğuk beyaz, gökte güçlü, zeminde kenar ışığı gibi
      const d = this.out;
      for (let y = 0; y < L.H; y++) {
        const k = fl * (y < L.gy ? 1 : 0.85);
        for (let x = 0; x < L.W; x++) {
          const i = (y * L.W + x) * 4;
          // sert ışık: koyular koyu kalır (dış çizgi, gölge), açıklar soğuk beyaza patlar; yarı soluk
          const g = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
          d[i] = d[i] + (clamp(((d[i] + g) * 0.5 - 34) * 2.5, 0, 255) - d[i]) * k;
          d[i + 1] = d[i + 1] + (clamp(((d[i + 1] + g) * 0.5 - 34) * 2.6, 0, 255) - d[i + 1]) * k;
          d[i + 2] = d[i + 2] + (clamp(((d[i + 2] + g) * 0.5 - 30) * 2.8, 0, 255) - d[i + 2]) * k;
        }
      }
    }
    return this.out;
  }

  /** Eski ayrı koşu katmanı: v3 çiziminde yok (koşu park tamponunda), her zaman null. */
  lifted(
    _D: number,
  ): { px: Uint8ClampedArray; w: number; h: number; m: number; x: number; y: number } | null {
    return null;
  }
  /** Eski ön katman (`lifted` null olduğundan çağrılmaz): boş tampon. */
  layer(): Uint8ClampedArray {
    return new Uint8ClampedArray(this.L.W * this.L.H * 4);
  }
  /** Ekrandaki kare, tam sayı ölçekle (önizleme + test). Boyut (W·D)×(H·D). */
  compose(s: V3State, D: number) {
    const d = Math.max(1, Math.round(D) || 1),
      L = this.L,
      W = L.W * d,
      H = L.H * d,
      o = new Uint32Array(W * H),
      base = new Uint32Array(this.render(s).buffer);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) o[y * W + x] = base[((y / d) | 0) * L.W + ((x / d) | 0)];
    return { d: new Uint8ClampedArray(o.buffer), w: W, h: H };
  }
}

/**
 * Siluet testi (yalnız önizleme): bank gri, Pınar tek renk koyu; "oturuyor" okunuyor mu diye bakılır.
 * Dönen: RGBA, V3_BENCH.w × (V3_FIG.feet + 4).
 */
export function v3Silhouette(): { w: number; h: number; data: Uint8ClampedArray } {
  const w = V3_BENCH.w,
    h = V3_FIG.feet + 4,
    data = new Uint8ClampedArray(w * h * 4).fill(255);
  const put = (s: Buf, ox: number, oy: number, r: number, g: number, bl: number) => {
    for (let y = 0; y < s.h; y++)
      for (let x = 0; x < s.w; x++) {
        const X = x + ox,
          Y = y + oy;
        if (!(s.d[y * s.w + x] >>> 24) || X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const o = (Y * w + X) * 4;
        data[o] = r;
        data[o + 1] = g;
        data[o + 2] = bl;
      }
  };
  for (let i = 0; i < w * h; i++) data.set([0xe9, 0xe4, 0xd6, 255], i * 4);
  put(benchSprite(false), 0, V3_FIG.feet - 76, 0xb9, 0xb2, 0xa2);
  put(pinarSprite(false, 0), (w >> 1) - V3_FIG.ox, 0, 0x15, 0x17, 0x1c);
  return { w, h, data };
}

/**
 * Zaman çizelgesi (ms, sahne başından). Kart FO5, Cenk 2026-12-03: "kart okuma olayı olmasın açılışta yıldırım şimşek
 * sekansı başlasın ve yıldırım makine çaksın makine öyle çalışsın ve o çalıştı an gökte gerilimle mesai başlangıç saati
 * belirsin ve pınar o an kalkıp koşmaya başlasın"; rev 2: "yıldırım ilk çakışında düşsün makineye. ve 9 yazısı daha
 * gerilimli büyük gelsin süre başladı gibi"; FO6: "açılışta parkta güneşli açılışı göremedim" (manipülatif vitrin:
 * önce fazla parlak broşür parkı, sonra maske düşer). Güneşli park (Pınar sakin, latte yudumu) → bulutlar gelir,
 * ışık düşer, yağmur başlar (`cloud` → `storm`) → ilk ve tek yıldırım makineye (`strike`) → makine çalışır + gökte
 * büyük 09:00 + Pınar kalkar (`power`) → saat yerine çarpar (`clock`) → Pınar kameraya koşar (`run` → `end`).
 */
export const V3_T = {
  /** broşür hâli biter: bulutlar gelir, ışık düşer, yağmur başlar */
  cloud: 2500,
  /** fırtına tam (gök kararmış, yağmur tam) */
  storm: 3300,
  /** yıldırım turnikeye düşer (kıvılcım) */
  strike: 3500,
  /** makine çalışır (ışık, ekran, kol açılır), gökte 09:00 büyük girer, Pınar kalkar */
  power: 3750,
  /** saat yerine oturur: beyaz flaş, sarsıntı, kıvılcım (`power` + `V3_FX.clockInMs`) */
  clock: 4200,
  /** Pınar yoldan kameraya koşar (`V3_RUN`: uzak, yakın, orta, yakın plan) */
  run: 4050,
  end: 5850,
} as const;
/** kıvılcım süresi (strike'tan), saatin büyük girişi ve oturuş gerilimi (ms) */
export const V3_FX = { sparkMs: 900, clockInMs: 450, clockHitMs: 450 } as const;
/**
 * Saat yerine çarpınca ekran sarsıntısı (sanat pikseli; CoverScene kamerayı figür pikseli başına cihaz pikseliyle
 * kaydırır, önizleme araçları aynı kaymayı uygular): her `V3_SHAKE.stepMs`'de bir adım, sönümlenerek sıfıra.
 */
export const V3_SHAKE = {
  stepMs: 30,
  steps: [
    [2, -1],
    [-2, 1],
    [1, 2],
    [-2, -1],
    [1, 0],
    [-1, 1],
    [0, -1],
  ] as readonly (readonly [number, number])[],
};
/** `age` (ms, `V3_T.clock`'tan): o anki sarsıntı kayması [dx, dy] (sanat pikseli, tam sayı); dışında [0, 0]. */
export function v3Shake(age: number): [number, number] {
  if (!(age >= 0)) return [0, 0];
  const st = V3_SHAKE.steps[Math.floor(age / V3_SHAKE.stepMs)];
  return st ? [st[0], st[1]] : [0, 0];
}
/**
 * Sahne başından `ms` sonra durum (`t` hariç: sahne saatini çağıran verir). 0–2500 güneşli broşür parkı; 2500–3300
 * gök kararır (8 palet kademesi), yağmur başlar; 3500'de yıldırım makineye düşer (kıvılcım), 3750'de makine çalışır +
 * gökte 09:00 büyük girer + Pınar kalkar, 4200'de saat yerine çarpar (beyaz flaş), 4050–5850 Pınar kameraya koşar
 * (`pinarAct`).
 */
export function openingTimeline(ms: number): Omit<V3State, 't'> {
  const T = V3_T,
    m = Number.isFinite(ms) ? Math.max(0, ms) : 0,
    s: Omit<V3State, 't'> = {
      act: m,
      storm: ease((m - T.cloud) / (T.storm - T.cloud)),
      rain: clamp((m - T.cloud - 200) / (T.storm - T.cloud - 200)),
    };
  s.on = m >= T.power;
  s.gate = ease((m - T.power) / 260);
  if (m >= T.strike && m < T.strike + V3_FX.sparkMs) s.spark = (m - T.strike) / V3_FX.sparkMs;
  if (m >= T.power) s.clock = m - T.power;
  const d = m - T.strike;
  if (d >= 0 && d < 420) {
    s.bolt = { seed: 21, dx: 0, age: d / 420, hit: true };
    // çift çakım: parla, kıs, yeniden parla, sön
    s.flash = d < 70 ? 1 : d < 130 ? 0.25 : d < 200 ? 0.8 : Math.max(0, 0.5 * (1 - (d - 200) / 220));
  }
  // saat yerine çarpar: kısa beyaz flaş
  const c = m - T.clock;
  if (c >= 0 && c < 160) s.flash = Math.max(s.flash ?? 0, c < 50 ? 0.85 : 0.85 * (1 - (c - 50) / 110));
  return s;
}
