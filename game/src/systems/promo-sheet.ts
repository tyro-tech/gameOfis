import FORM_ from '../data/promo-form.json';
import { CAREER, EVOS, WD } from '../data';
import { freshPick, hash, recentOf, remember, type Hist } from './gen';
import { MAX_LV, maxWeapons } from './progression';
import type { CardOption } from './progression';

/**
 * Terfi ekranı H (T30f, Cenk 2026-12-12 "Evet, H olsun"): üstte ince org şeması, altta performans formu. Bu modül
 * saf: şema kutularının durumu (kademe çubuğu, rozet), unvan basamağı, metin kalıpları ve mizah havuzlarından seçim.
 * Çizim `ui/promo-schema.ts` ve `ui/choice-card.ts formRow`; sahne yapıştırıcısı `UIScene.showCards`.
 *
 * Kademe sayısı veriden/koddan gelir (`MAX_LV`, `balance.json` promo.maxLv; T30g'den beri 3), şema her sayıyla
 * çalışır. Metin `data/promo-form.json` (T30e CEO onaylı; `approved` kapalıyken mizah havuzları boş döner, düz sistem
 * etiketleri kalır).
 */
export interface PromoForm {
  approved: boolean;
  corner: { chance: number; perShift: number };
  ui: {
    form: Record<
      'title' | 'code' | 'instruction' | 'instructionPc' | 'amirPc' | 'signPc' | 'growthPc',
      string
    >;
    row: Record<'prefix' | 'evoChip' | 'evoChipDone' | 'notePrefix' | 'stamp' | 'stampKapsam', string>;
    schema: {
      title: string;
      stalePc: string;
      titleStep: string;
      heroPc: string;
      emptyPhone: string[];
      emptyPc: string[];
      badgeMax: string;
      badgeNew: string;
      badgeUp: string;
      badgeEvo: string;
    };
    chain: { titlePc: string; roles: string[]; seal: string };
    buttons: Record<'reroll' | 'skip' | 'kapsam' | 'cancel' | 'sheetPick' | 'sheetBack', string>;
    newTitle: string;
    kapsamHint: string;
  };
  titles: { generic: string[]; genericAt: number[] };
  note: string[];
  seal: string[];
  cornerLines: string[];
  /** onay zinciri ritüeli: paraf adımı başına bir satır (T12/T13, Cenk 2026-12-13) */
  parafAmir: string[];
  parafMudur: string[];
  parafIk: string[];
  /** havuz bazında kapı: false olan havuz boş döner (yuva görünmez). Anahtarı olmayan havuz onaylı sayılır. */
  poolApproved?: Partial<Record<PoolId, boolean>>;
}
export const FORM = FORM_ as PromoForm;

/** "{n}", "{type}", "{a}", "{b}", "{x}" yer tutucularını doldurur (bilinmeyen anahtar olduğu gibi kalır). */
export function fill(tpl: string, v: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));
}

/**
 * Silah kademe sayısı (`MAX_LV` = `balance.json` promo.maxLv; T30g: 3, Cenk onayı). Evrim tek
 * kademelidir; şemada çubuğu tam görünür (kutular aynı genişlikte kalsın diye parça sayısı temelinki).
 */
export const tiersOf = (_id: string | null): number => MAX_LV;

/** Şema kutusu: silah (sırası alınış sırası) ya da boş kadro. */
export interface SchemaBox {
  id: string | null;
  /** mevcut seviye (boşta 0) */
  lv: number;
  /** kademe sayısı (çubuk parça sayısı) */
  tiers: number;
  /** evrimleşmiş silah (altın) */
  evolved: boolean;
}
export function schemaBoxes(
  w: Readonly<Record<string, number>>,
  slots = maxWeapons(),
  tiers: (id: string | null) => number = tiersOf,
): SchemaBox[] {
  const out: SchemaBox[] = Object.keys(w)
    .slice(0, Math.max(slots, 0))
    .map((id) => {
      const t = Math.max(1, tiers(id)),
        evolved = !!WD[id]?.evo;
      return { id, lv: evolved ? t : (w[id] ?? 0), tiers: t, evolved };
    });
  while (out.length < slots) out.push({ id: null, lv: 0, tiers: Math.max(1, tiers(null)), evolved: false });
  return out;
}

export type Badge = 'max' | 'new' | 'up' | 'evo' | null;
export type Seg = 'on' | 'next' | 'off';
/** Kutunun görünümü (odaktaki karta göre). `hot`: kutu parlar. `ghost`: boş kadroya gelecek silah. */
export interface BoxView {
  badge: Badge;
  hot: boolean;
  seg: Seg[];
  ghost?: string;
}
/** Kahraman kutusu + silah kutuları (sıra: kahraman, 1..n). */
export interface SchemaView {
  hero: { hot: boolean; badge: Badge };
  boxes: BoxView[];
}
const segs = (b: SchemaBox, next: boolean): Seg[] =>
  Array.from({ length: b.tiers }, (_, k) =>
    k < Math.min(b.lv, b.tiers) ? 'on' : next && k === b.lv ? 'next' : 'off',
  );
/**
 * Rozet kuralları (T30f): odaktaki kart silahı bir kademe yükseltirse kutu "+1" ile parlar, sıradaki parça açık sarı;
 * yeni silah ilk boş kadroya "YENİ" (silah hayalet ikon); evrim temel silahın kutusuna "★ TERFİ"; Tadil o silahın
 * kutusunu rozetsiz parlatır; güçlendirme/özel hak kahramanı "+1" ile parlatır. Odakta değilken dolu silah "MAX";
 * evrimleşmiş silah rozetsiz, çubuğu tam. Kart yoksa (`o` null) yalnız durağan rozetler.
 */
export function schemaView(boxes: readonly SchemaBox[], o: CardOption | null): SchemaView {
  const view: SchemaView = { hero: { hot: false, badge: null }, boxes: [] };
  const target = (() => {
    if (!o) return -1;
    if (o.kind === 'w' && o.lv > 0) return boxes.findIndex((b) => b.id === o.id);
    if (o.kind === 'w') return boxes.findIndex((b) => b.id === null);
    if (o.kind === 'evo') return boxes.findIndex((b) => b.id === o.from);
    if (o.kind === 'mod') return boxes.findIndex((b) => b.id === o.id);
    return -1;
  })();
  boxes.forEach((b, i) => {
    const hot = i === target,
      full = !b.evolved && !!b.id && b.lv >= b.tiers;
    let badge: Badge = full ? 'max' : null,
      next = false,
      ghost: string | undefined;
    if (hot && o?.kind === 'w' && o.lv > 0) {
      badge = full ? 'max' : 'up';
      next = !full;
    } else if (hot && o?.kind === 'w') {
      badge = 'new';
      ghost = o.id;
    } else if (hot && o?.kind === 'evo') badge = 'evo';
    view.boxes.push({ badge, hot, seg: segs(b, next), ...(ghost ? { ghost } : {}) });
  });
  if (o && (o.kind === 'p' || o.kind === 'perk')) view.hero = { hot: true, badge: 'up' };
  return view;
}
/** Evrim töreni sonrası kutu: temel silahın yerine evrim, çubuk tam, "★ TERFİ". Kutu yoksa -1. */
export function promoteBox(boxes: SchemaBox[], from: string, to: string): number {
  const i = boxes.findIndex((b) => b.id === from);
  if (i >= 0) boxes[i] = { id: to, lv: boxes[i].tiers, tiers: boxes[i].tiers, evolved: true };
  return i;
}
/** Evrim kartının temel silahı (EVOS) */
export const evoFrom = (to: string) => EVOS.find((v) => v.to === to)?.w ?? null;

/**
 * Unvan basamağı: `career.json` persona merdiveni (seviye eşikleri `at`); karşılığı yoksa genel sıra (yedek). `cur`
 * bugünkü, `next` bir sonraki basamak (son basamakta null).
 */
export function titleStep(persona: string, level: number): { cur: string; next: string | null } {
  const L = CAREER[persona] as string[] | undefined,
    own = Array.isArray(L) && L.length > 0,
    ladder = own ? L : FORM.titles.generic,
    at = own ? CAREER.at : FORM.titles.genericAt;
  let i = 0;
  at.forEach((a, k) => {
    if (level >= a && k < ladder.length) i = k;
  });
  return { cur: ladder[i] ?? '', next: ladder[i + 1] ?? null };
}
/** Şema başlığı sağı: "{a} → {b}"; 26 karakteri aşarsa yalnız "→ {b}" (approvals §1 notu); son basamakta yalnız a. */
export function stepText(a: string, b: string | null, max = 26): string {
  if (!b) return a;
  const t = fill(FORM.ui.schema.titleStep, { a, b });
  return t.length > max ? `→ ${b}` : t;
}

/** Satır bandı "HEDEF n · tür"; `fits` yanlışsa "HEDEF n ·" düşer (approvals §1 notu). */
export const rowPrefix = (n: number, type: string, fits = true) =>
  fits ? fill(FORM.ui.row.prefix, { n, type }) : type;

/** Mizah havuzu katmanları (geçmiş `Save.data.hist['promo-<katman>:persona']`) */
export type PoolId = 'note' | 'seal' | 'corner' | ParafPool;
/** onay zinciri paraf havuzları, zincir sırasıyla (Amir → Müdür → İK; `FORM.ui.chain.roles` ile aynı sıra) */
export type ParafPool = 'parafAmir' | 'parafMudur' | 'parafIk';
export const PARAF_POOLS: readonly ParafPool[] = ['parafAmir', 'parafMudur', 'parafIk'];
/** Onaysız (global `approved` ya da `poolApproved[p] === false`) havuz boş: yuva hiç görünmez. */
export const poolOf = (p: PoolId): readonly string[] =>
  !FORM.approved || FORM.poolApproved?.[p] === false
    ? []
    : ((p === 'corner' ? FORM.cornerLines : FORM[p]) ?? []);
export const poolLayer = (p: PoolId) => `promo-${p}`;
const lineKey = (t: string) => hash(t).toString(36);
/** Son kaç satır hiç gelmez (havuzda en az 2 aday kalır); daha eskiler freshPick tazeliğiyle toparlanır. */
export const NO_REPEAT = 3;
/**
 * Havuzdan taze satır ve geçmişe yaz: son `NO_REPEAT` satır gelmez, daha eskiler freshPick ile az gelir. Onaysız ya da
 * boş havuzda null. `r` [0, 1) (oyun RNG'si; Math.random değil: aynı tohum aynı satır).
 */
export function pickLine(p: PoolId, hist: Hist, persona: string, r: number): string | null {
  const pool = poolOf(p);
  if (!pool.length) return null;
  const recent = recentOf(hist, poolLayer(p), persona),
    ban = new Set(recent.slice(0, Math.max(0, Math.min(NO_REPEAT, pool.length - 2)))),
    cand = pool.filter((t) => !ban.has(lineKey(t)));
  const t = freshPick(cand.length ? cand : pool, lineKey, () => 1, recent, r);
  remember(hist, poolLayer(p), persona, lineKey(t));
  return t;
}
/** Köşe notu çıkar mı: terfi ekranlarının ~`chance`'ı, mesai başına en çok `perShift` (CEO kararı). */
export function cornerDue(r: number, shownThisShift: number, cfg = FORM.corner): boolean {
  return FORM.approved && shownThisShift < cfg.perShift && r < cfg.chance;
}

/**
 * Evrim töreni zamanlaması (ms, ritüel başından; Cenk 2026-12-13: "son İK onay adımı hızlı geçiyor, esprileri
 * göremiyorum"). Eski "< 1 sn" çizgisinin yerine: Amir ve Müdür parafı ~650 ms arayla, İK parafından sonra altın mühür
 * ve mühür satırı; İK + mühür + satır kapanışa kadar ≥ 1,8 sn ekranda. Toplam `RITUAL_MS` ~3,5 sn.
 * Dokunuş (`ritualTap`): ilk dokunuş kalan adımları hemen gösterir, sonraki kapatır; mühürden sonraki `guard` ms'de
 * dokunuş yok sayılır (çift dokunuşla yanlışlıkla kapanmasın). Hareketi azalt: her şey baştan görünür, süre aynı.
 */
export const RITUAL = { paraf: [0, 650, 1300], seal: 1600, line: 1700, guard: 400 } as const;
export const RITUAL_MS = 3500;
/** İK parafı, mühür ve mühür satırı en az bu kadar ekranda kalır (doğal akışta) */
export const RITUAL_READ_MS = 1800;
/** Ritüel saati: başlangıç ve mührün göründüğü an (henüz görünmediyse null). */
export interface RitualClock {
  start: number;
  sealAt: number | null;
}
/** Dokunuşun etkisi: `reveal` kalan adımlar hemen görünür, `ignore` mühür koruması, `close` ritüel biter. */
export function ritualTap(c: RitualClock, now: number): 'reveal' | 'ignore' | 'close' {
  if (c.sealAt === null) return 'reveal';
  return now - c.sealAt < RITUAL.guard ? 'ignore' : 'close';
}
/** Kendiliğinden kapanış anı: doğal akışın sonu; mühür geç göründüyse (olmamalı) mühürden okuma süresi sonra. */
export const ritualEnd = (c: RitualClock): number =>
  Math.max(c.start + RITUAL_MS, (c.sealAt ?? c.start + RITUAL.seal) + RITUAL_READ_MS);

/**
 * Tam ekran yerleşim (T12, Cenk 2026-12-13 "ekranı tam kullanalım"): form satırları sığdıktan sonra kalan dikey payı
 * satırlara eşit dağıtır (satır başına en çok `cap`, tam sayı). Boşluk yoksa 0.
 */
export const rowGrow = (spare: number, n: number, cap: number): number =>
  n > 0 && spare > 0 ? Math.max(0, Math.min(cap, Math.floor(spare / n))) : 0;
/** satır başına büyüme tavanı (px): telefonda boşluk satırlara, PC'de ortalı formu dikeyde yayar */
export const ROW_GROW = { phone: 90, pc: 80 } as const;

/** Org şeması ölçüleri (T30f): telefonda üst şerit ≤ 100 px (yer yoksa 24 px başlık), PC'de solda 250 px sütun. */
export const SCHEMA = {
  phoneH: 100,
  slimH: 24,
  colW: 250,
  colGap: 20,
  formMaxW: 860,
  formMinPc: 520,
  gap: 8,
} as const;
type Box = { x: number; y: number; w: number; h: number };
/**
 * Form genişliği ve şema sütunu: telefonda ekran − 16 (en çok 480), PC'de 250 sütun + 20 + form (en çok 860, T12);
 * PC'de form 520'nin altına inerse sütun kalkar, şema telefondaki gibi üst şerit olur.
 */
export function sheetWidth(W: number, pc: boolean, m = 16): { fw: number; col: number } {
  if (!pc) return { fw: Math.min(W - 16, 480), col: 0 }; // T12: telefonda kenar payı 8 (ekranı tam kullan)
  const fw = Math.min(SCHEMA.formMaxW, W - 2 * m - SCHEMA.colW - SCHEMA.colGap);
  return fw >= SCHEMA.formMinPc
    ? { fw, col: SCHEMA.colW }
    : { fw: Math.min(SCHEMA.formMaxW, W - 2 * m), col: 0 };
}
export interface SheetIn {
  W: number;
  fw: number;
  col: number;
  /** blokun başlayabileceği en üst y (telefonda HUD altı, PC'de kenar payı) */
  top: number;
  /** yer yoksa çıkılabilecek en üst y (güvenli alan) */
  minTop: number;
  /** eylem + ipucu satırlarının altı (PC: tuş satırı, telefon: alt güvenli alan) */
  bottom: number;
  formH: number;
  /** formun altındaki eylem + ipucu yüksekliği (12 boşluk dahil) */
  below: number;
}
export interface SheetOut {
  schema: Box & { mode: 'phone' | 'pc'; slim: boolean };
  form: Box;
  /** eylem satırının üstü ve merkez x */
  actY: number;
  actX: number;
}
/**
 * Yerleşim (saf): telefonda şema + form tek blok alta yaslı (başparmak bölgesi); sığmazsa blok karartılmış HUD'un
 * üstüne çıkar, o da yetmezse şema 24 px başlığa iner, yine sığmazsa blok güvenli alanın altından başlar. PC'de şema sütunu ve form yan yana, eylem satırına kadar dikey
 * ortalı. Tam sayı koordinat.
 */
export function sheetPlace(i: SheetIn): SheetOut {
  const { W, fw, col, formH, below } = i,
    floor = i.bottom - below;
  if (col) {
    const x0 = Math.round(W / 2 - (col + SCHEMA.colGap + fw) / 2),
      y = Math.max(i.top, Math.round(i.top + (floor - i.top - formH) / 2));
    return {
      schema: { x: x0, y, w: col, h: formH, mode: 'pc', slim: false },
      form: { x: x0 + col + SCHEMA.colGap, y, w: fw, h: formH },
      actY: y + formH,
      actX: x0 + col + SCHEMA.colGap + Math.round(fw / 2),
    };
  }
  const x = Math.round(W / 2 - fw / 2);
  // HUD katmanın altında (karartılmış): yer yoksa şema önce HUD'un üstüne çıkar, o da yetmezse başlığa iner
  let slim = false,
    sy = Math.min(i.top, floor - formH - SCHEMA.gap - SCHEMA.phoneH);
  if (sy < i.minTop) {
    slim = true;
    sy = Math.max(i.minTop, Math.min(i.top, floor - formH - SCHEMA.gap - SCHEMA.slimH));
  }
  const sh = slim ? SCHEMA.slimH : SCHEMA.phoneH,
    fy = sy + sh + SCHEMA.gap;
  return {
    schema: { x, y: Math.round(sy), w: fw, h: sh, mode: 'phone', slim },
    form: { x, y: Math.round(fy), w: fw, h: formH },
    actY: Math.round(fy + formH),
    actX: Math.round(W / 2),
  };
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/**
 * KABUL damgasının yeri (saf, T30f cilası): `area` içinde `sw × sh` kutu, dolu dikdörtgenlerle (`occ`: çipler,
 * rozetler, metin) en az örtüşen konum; eşitlikte sağ alta en yakını. Boş yer varsa hiçbir çipin üstüne basmaz.
 * Dönüş kutunun merkezi (tam sayı).
 */
export function stampSpot(
  occ: Rect[],
  area: Rect,
  sw: number,
  sh: number,
  step = 4,
): { x: number; y: number } {
  const x1 = area.x + area.w - sw,
    y1 = area.y + area.h - sh;
  let best = { x: x1, y: y1 },
    bestS = Infinity;
  for (let y = y1; y >= area.y; y -= step)
    for (let x = x1; x >= area.x; x -= step) {
      const r = { x, y, w: sw, h: sh };
      let o = 0;
      for (const q of occ) o += overlap(r, q);
      const sc = o * 1e4 + (x1 - x) + (y1 - y) * 2;
      if (sc < bestS) {
        bestS = sc;
        best = { x, y };
      }
    }
  return { x: Math.round(best.x + sw / 2), y: Math.round(best.y + sh / 2) };
}
