import { GOLD, type GoldData, type GoldKind } from '../data';

/**
 * F6W gram altın (Cenk'in fikri; veri `data/gold.json`). Saf modül: Phaser yok, rastgelelik yalnız çağıranın verdiği
 * `r()` (sahnede kendi tohumlu akışı `streamRng(seed, 'gold')`: ana simülasyon RNG'si çekilmez, denge botu aynı
 * kalır). Sahne yapıştırıcısı `bullion-fx.ts`, gün sonu `meta.applyDayEnd` (prime eklenir, tutanakta satır).
 *
 * - Kaynak: sıradan düşman `norm`, grubun ana tipi `group` (şanslı), mini boss `mini` ve ödüllü boss `boss` (kesin).
 * - Çeşit: gram (taban), çeyrek ve tam (nadir; her biri kendi şansıyla, değeri gram × `mul`).
 * - Yerde en çok `maxGround` altın (telefon nesne bütçesi); dolunca yeni düşen en yakın altına eklenir (değer kaybolmaz).
 * - Kapalı: Fazla Mesai, eğitim (metrobüs), Vaka (`goldOn`).
 */
export type GoldSrc = 'norm' | 'group' | 'mini' | 'boss';
export type GoldBag = Record<GoldKind, number>;
export const GOLD_KINDS: readonly GoldKind[] = ['gram', 'ceyrek', 'tam'];
/** nadirden yaygına (zar sırası) */
const RARE: readonly GoldKind[] = ['tam', 'ceyrek'];

export interface GoldItem {
  x: number;
  y: number;
  bag: GoldBag;
  /** yaşı (sn; parıltı) */
  a: number;
  mag?: boolean;
  sp?: number;
  got?: boolean;
}

export const emptyBag = (): GoldBag => ({ gram: 0, ceyrek: 0, tam: 0 });
export const bagCount = (b: GoldBag) => b.gram + b.ceyrek + b.tam;
/** torbanın görünen çeşidi: içindeki en değerli */
export const bagKind = (b: GoldBag): GoldKind => (b.tam > 0 ? 'tam' : b.ceyrek > 0 ? 'ceyrek' : 'gram');

/** Torbanın ₺ değeri. */
export function liraOf(b: Partial<GoldBag> | null | undefined, d: GoldData = GOLD): number {
  if (!b) return 0;
  let v = 0;
  for (const k of GOLD_KINDS) {
    const n = b[k];
    if (typeof n === 'number' && Number.isFinite(n) && n > 0) v += n * d.lira * (d.kinds[k]?.mul ?? 1);
  }
  return Math.round(v);
}

/** `?gold=0` kapatır, `?gold=1` açar; yoksa veri bayrağı. */
export function goldFlag(search: string, d: Pick<GoldData, 'on'> = GOLD): boolean {
  const m = /[?&]gold=([01])\b/.exec(search);
  return m ? m[1] === '1' : !!d.on;
}

/** Run başında: özellik bu run'da açık mı (gün kuralı, eğitim değil, Vaka/Fazla Mesai değil). */
export function goldOn(
  search: string,
  run: { rule: string; tutorial: boolean },
  d: Pick<GoldData, 'on'> = GOLD,
): boolean {
  return goldFlag(search, d) && run.rule === 'day' && !run.tutorial;
}

/** Devrilen düşmanın kaynağı; düşürmeyecekse null (segment, ödülsüz çekilen boss). */
export function goldSrc(
  e: { type: string; boss?: boolean; seg?: boolean; grp?: boolean },
  reward: boolean,
  d: GoldData = GOLD,
): GoldSrc | null {
  if (e.seg) return null;
  if (e.boss) return reward ? 'boss' : null;
  if (d.mini.types.includes(e.type)) return 'mini';
  return e.grp ? 'group' : 'norm';
}

/** Bir parçanın çeşidi: nadirler kendi şansıyla, kalanı gram (kesin düşüş). */
function pieceKind(r: number, d: GoldData): GoldKind {
  let acc = 0;
  for (const k of RARE) {
    acc += d.kinds[k]?.chance ?? 0;
    if (r < acc) return k;
  }
  return 'gram';
}

/**
 * Düşüş zarı. `norm`/`group`: tek zar; nadirler (tam, çeyrek) kendi şanslarıyla, sonra gram şansı (ayrı bantlar,
 * toplam şans = gram + çeyrek + tam). `mini`/`boss`: `n` parça kesin, her parça nadir şansıyla terfi eder.
 */
export function rollGold(src: GoldSrc, r: () => number, d: GoldData = GOLD): GoldBag {
  const b = emptyBag();
  if (src === 'mini' || src === 'boss') {
    const n = Math.max(0, Math.floor(src === 'mini' ? d.mini.n : d.boss.n));
    for (let i = 0; i < n; i++) b[pieceKind(r(), d)]++;
    return b;
  }
  const x = r();
  let acc = 0;
  for (const k of RARE) {
    acc += d.kinds[k]?.chance ?? 0;
    if (x < acc) {
      b[k]++;
      return b;
    }
  }
  if (x < acc + (src === 'group' ? d.chance.group : d.chance.norm)) b.gram++;
  return b;
}

/**
 * Yere bırak: yer doluysa en yakın altına eklenir (yeni nesne yok). Döner: yeni nesne (sahne sprite kurar) ya da
 * null (eklendi / boş torba / geçersiz konum).
 */
export function dropGold(
  items: GoldItem[],
  bag: GoldBag,
  x: number,
  y: number,
  d: Pick<GoldData, 'maxGround'> = GOLD,
): GoldItem | null {
  if (bagCount(bag) <= 0 || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const live = items.filter((g) => !g.got);
  if (live.length >= Math.max(1, d.maxGround)) {
    let best = live[0],
      bd = Infinity;
    for (const g of live) {
      const dd = Math.hypot(g.x - x, g.y - y);
      if (dd < bd) {
        bd = dd;
        best = g;
      }
    }
    for (const k of GOLD_KINDS) best.bag[k] += bag[k];
    return null;
  }
  const it: GoldItem = { x, y, bag: { ...bag }, a: 0 };
  items.push(it);
  return it;
}

/** Toplama mesafesi (XP gemiyle aynı) */
export const GOLD_GRAB = 7;

/**
 * Çekim ve toplama (GameScene.updGems ile aynı kural): mıknatıs alanına giren altın oyuncuya hızlanarak gelir,
 * `GOLD_GRAB` içinde toplanır. Döner: bu adımda toplananlar (listeden çıkarılmaz; çağıran süzer).
 */
export function stepGold(items: GoldItem[], px: number, py: number, mag: number, dt: number): GoldItem[] {
  const got: GoldItem[] = [];
  if (!Number.isFinite(px) || !Number.isFinite(py) || !(dt >= 0)) return got;
  for (const g of items) {
    if (g.got) continue;
    g.a += dt;
    const dx = px - g.x,
      dy = py - 8 - g.y,
      dist = Math.hypot(dx, dy) || 1;
    if (g.mag || dist < mag) {
      g.mag = true;
      g.sp = (g.sp || 60) + 400 * dt;
      const st = Math.min(g.sp * dt, dist);
      g.x += (dx / dist) * st;
      g.y += (dy / dist) * st;
    }
    if (Math.hypot(px - g.x, py - 8 - g.y) < GOLD_GRAB) {
      g.got = true;
      got.push(g);
    }
  }
  return got;
}

/** Run toplamına ekle. */
export function addBag(total: GoldBag, b: GoldBag) {
  for (const k of GOLD_KINDS) total[k] += b[k];
  return total;
}

/** Toplama yazısının gövdesi: "GRAM ALTIN +₺3" (çeşit torbadaki en değerli). */
export function toastBody(b: GoldBag, d: GoldData = GOLD): string {
  return `${d.kinds[bagKind(b)].label} +₺${liraOf(b, d)}`;
}

/** Espri satırı: çeşidin havuzundan, bir öncekini tekrarlamadan (havuz boşsa null). */
export function toastQ(b: GoldBag, r: number, last: string | null, d: GoldData = GOLD): string | null {
  const pool = d.kinds[bagKind(b)]?.q ?? [];
  if (!pool.length) return null;
  const cand = pool.length > 1 ? pool.filter((s) => s !== last) : pool;
  return cand[Math.min(cand.length - 1, Math.floor(Math.max(0, r) * cand.length))];
}

/** Gün sonu tutanağı: "Gram altın: 2 · Çeyrek: 1 (+₺18)"; hiç toplanmadıysa null. */
export function goldLine(b: Partial<GoldBag> | null | undefined, d: GoldData = GOLD): string | null {
  if (!b) return null;
  const n = (k: GoldKind) => (typeof b[k] === 'number' && b[k]! > 0 ? b[k]! : 0);
  if (n('gram') + n('ceyrek') + n('tam') <= 0) return null;
  const parts = [`Gram altın: ${n('gram')}`];
  if (n('ceyrek')) parts.push(`Çeyrek: ${n('ceyrek')}`);
  if (n('tam')) parts.push(`Tam: ${n('tam')}`);
  return `${parts.join(' · ')} (+₺${liraOf(b, d)})`;
}
