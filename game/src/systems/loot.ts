import LOOT_ from '../data/loot.json';
import { MODES, type ModeId } from './mode';
import { streamRng } from './gen';
import { itemRect, planBlock, type BlockPlan, type PlanRect } from './floor-plan';

/**
 * C — kırılabilir dekor ve zemin eşyaları (survivor gap §C; veri `data/loot.json`). Saf: Phaser yok, `Save` yok.
 * Mod başına `modes.json loot` profili seçer (`if survivor` dalı yok); `none` = kapalı, durum yok, RNG çekilmez.
 * Yer: kat planının 320'lik bloğu başına tohumdan en çok bir kırılabilir (`spotOf`), aynı tohum aynı kat.
 * Sahne tarafı `loot-fx.ts`, çizim `art/loot-art.ts`.
 */

export type PropId = 'sebil' | 'yazici' | 'koli';
export type LootPick = 'simit' | 'sil' | 'klasor' | 'bakim';

export interface LootRule {
  /** yalnız Mülakat Günü (`RunConfig.iv`); takvimli Survivor kapalı */
  ivOnly: boolean;
  /** oyuncunun bloğundan kaç blok uzağa kadar kırılabilir kurulur (Chebyshev) */
  near: number;
  block: { p: number; skip0: boolean; tries: number; pad: number };
  /** kırılan kırılabilirin aynı yerde dönmesi, gerçek sn (görüş dışındayken) */
  respawn: number;
  drops: Partial<Record<LootPick, number>>;
  bossDrops: Partial<Record<LootPick, number>>;
  /** düşmandan düşen eşyanın bu moddaki karşılığı (`pickups.ts rollDrop`; eşik ve zar aynı) */
  swap: Record<string, string>;
  /** ilk kırılabilir ekrana girince bir kez gösterilen ilk-kez ipucu (`hints.ts` kimliği; yoksa ipucu yok) */
  tip?: string;
}
export interface PropDef {
  name: string;
  r: number;
  line?: string;
  /** El Kitabı satırı (approved iken) */
  hb?: string;
  approved?: boolean;
  venues?: string[];
}
export interface PickDef {
  name: string;
  line?: string;
  /** El Kitabı satırı (approved iken; `{n}` = T) */
  hb?: string;
  approved?: boolean;
  c?: string;
  T?: number;
}
interface LootData {
  rules: Record<string, LootRule | null>;
  props: Record<PropId, PropDef>;
  picks: Record<LootPick, PickDef>;
}
export const LOOT = LOOT_ as unknown as LootData;
export const PROP_IDS = Object.keys(LOOT.props) as PropId[];
export const LOOT_PICKS = Object.keys(LOOT.picks) as LootPick[];
/** loot profili anahtarları (`mode.ts` doğrulayıcısı) */
export const LOOT_RULE_IDS = Object.keys(LOOT.rules);

/** Mod + run yapılandırmasından loot kuralı; kapalıysa null (Hikâye, Fazla Mesai, Vaka, eğitim, takvimli Survivor). */
export function lootRuleOf(cfg: { mode: ModeId; iv?: boolean } | null | undefined): LootRule | null {
  if (!cfg) return null;
  const r = LOOT.rules[MODES[cfg.mode]?.loot ?? 'none'];
  if (!r) return null;
  if (r.ivOnly && !cfg.iv) return null;
  return r;
}

/** Bu mekânda kurulabilen kırılabilirler (venues yoksa her mekân; Arşiv Kolisi yalnız Arşiv Bodrumu). */
export function propsFor(venue: string): PropId[] {
  return PROP_IDS.filter((id) => {
    const v = LOOT.props[id].venues;
    return !v || v.includes(venue);
  });
}

export interface PropSpot {
  /** blok anahtarı `bi,bj` (kırılma/dönüş hafızası) */
  id: string;
  k: PropId;
  x: number;
  y: number;
}

const inside = (r: PlanRect, x: number, y: number, pad: number) =>
  x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;

/** Nokta duvara/eşyaya `pad`'den yakın mı (plan dünya koordinatında). */
export function blocked(plan: BlockPlan, x: number, y: number, pad: number) {
  for (const w of plan.walls) if (inside(w, x, y, pad)) return true;
  for (const it of plan.items) if (inside(itemRect(it), x, y, pad)) return true;
  for (const d of plan.doors) if (Math.abs(d.x - x) < pad * 2 && Math.abs(d.y - y) < pad * 2) return true;
  return false;
}

/**
 * Bloğun kırılabiliri (saf, tohumlu; aynı tohum + blok = aynı sonuç). Yoksa null: zar `p`'yi tutmadı, lobi (`skip0`),
 * mekânda uygun tür yok ya da `tries` denemede duvar/eşya dışında yer bulunmadı. Akış bloğa özel
 * (`streamRng(seed, 'loot:bi,bj')`): oyuncunun gezdiği sıra sonucu değiştirmez.
 */
export function spotOf(
  bi: number,
  bj: number,
  seed: number,
  rule: LootRule,
  venue: string,
  plan: BlockPlan = planBlock(bi, bj, seed),
): PropSpot | null {
  const B = rule.block;
  if (B.skip0 && bi === 0 && bj === 0) return null;
  const kinds = propsFor(venue);
  if (!kinds.length) return null;
  const r = streamRng(seed, `loot:${bi},${bj}`);
  if (r.next() >= B.p) return null;
  const k = kinds[r.int(kinds.length)];
  const room = plan.room;
  for (let i = 0; i < B.tries; i++) {
    const x = Math.round(room.x + B.pad + r.next() * (room.w - 2 * B.pad)),
      y = Math.round(room.y + B.pad + r.next() * (room.h - 2 * B.pad));
    if (!blocked(plan, x, y, B.pad)) return { id: `${bi},${bj}`, k, x, y };
  }
  return null;
}

/** Ağırlıklı seçim, `u` ∈ [0,1). Boş/bozuk tabloda null. */
export function rollLoot(w: Partial<Record<LootPick, number>>, u: number): LootPick | null {
  const ks = (Object.keys(w) as LootPick[]).filter((k) => (w[k] ?? 0) > 0);
  const sum = ks.reduce((a, k) => a + w[k]!, 0);
  if (!(sum > 0) || !Number.isFinite(u)) return null;
  let x = Math.min(Math.max(u, 0), 0.999999) * sum;
  for (const k of ks) if ((x -= w[k]!) < 0) return k;
  return ks[ks.length - 1];
}

/** Kırılabilirden düşen eşya: boss ya da Sizi Ararız sahadayken yalnız can (gap §C). */
export const dropOf = (rule: LootRule, bossOn: boolean, u: number) =>
  rollLoot(bossOn ? rule.bossDrops : rule.drops, u);

/** Düşmandan düşen eşyanın bu moddaki karşılığı (kural yoksa aynısı). */
export const swapPick = (rule: LootRule | null, k: string) => rule?.swap[k] ?? k;

/** Düşman alanları (Enemy'nin bu modülün baktığı kısmı). */
export interface FoeLike {
  dead?: boolean;
  boss?: boolean;
  seg?: boolean;
  elite?: unknown;
  sizi?: unknown;
  ally?: unknown;
  decoy?: boolean;
}
/** Tümünü Sil hedefi: sıradan düşman (boss, segment, elit, Sizi Ararız, Nuri müttefiki, Herkes Davetli kopyası hariç). */
export const sweepable = (e: FoeLike) =>
  !e.dead && !e.boss && !e.seg && !e.elite && !e.sizi && !e.ally && !e.decoy;
/** Sistem Bakımda hedefi: boss, segment, Sizi Ararız, müttefik, kopya donmaz; elit donar. */
export const freezable = (e: FoeLike) => !e.dead && !e.boss && !e.seg && !e.sizi && !e.ally && !e.decoy;

/** Onaylı söz ya da null (onaysızken oyuna yalnız ad çıkar). */
export const lineOf = (d: { line?: string; approved?: boolean } | undefined) =>
  d?.approved && d.line ? d.line : null;

/**
 * İlk-kez ipucu zamanı geldi mi: kural `tip` taşıyorsa (veri kapısı; Hikâye/Fazla Mesai'de kural yok) ve bu run'da
 * henüz verilmediyse, sağlam bir kırılabilir görüşteyken ipucu kimliği; değilse null.
 */
export function tipDue(
  rule: Pick<LootRule, 'tip'> | null | undefined,
  given: boolean,
  props: Iterable<{ x: number; y: number; broke: number | null }>,
  seen: (p: { x: number; y: number }) => boolean,
): string | null {
  if (given || !rule?.tip) return null;
  for (const p of props) if (p.broke === null && seen(p)) return rule.tip;
  return null;
}

/** El Kitabı satırı: onaylıysa `hb` (`{n}` → T; T yoksa `{n}`'li satır gösterilmez), değilse null (yalnız ad). */
export function hbOf(d: { hb?: string; approved?: boolean; T?: number } | undefined): string | null {
  const t = d?.approved && d.hb?.trim() ? d.hb : null;
  if (!t || !t.includes('{n}')) return t;
  return typeof d?.T === 'number' && Number.isFinite(d.T) ? t.split('{n}').join(String(d.T)) : null;
}

/** El Kitabı "Ofis Eşyaları" bölümü: önce kırılabilirler, sonra zemin eşyaları (veri sırası); ad + onaylı satır. */
export const lootBook = (data: LootData = LOOT): { name: string; body: string | null }[] =>
  [...Object.values(data.props), ...Object.values(data.picks)].map((d) => ({ name: d.name, body: hbOf(d) }));

/** `near` blok yarıçapındaki blok anahtarları (oyuncu bloğu merkez). */
export function blocksNear(bi: number, bj: number, near: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = bi - near; i <= bi + near; i++) for (let j = bj - near; j <= bj + near; j++) out.push([i, j]);
  return out;
}

/** Kırılan kırılabilir dönebilir mi: `respawn` sn geçti ve görüş dışında. */
export const canRespawn = (brokeAt: number, now: number, respawn: number, onScreen: boolean) =>
  now - brokeAt >= respawn && !onScreen;
