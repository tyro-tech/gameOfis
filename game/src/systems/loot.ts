import LOOT_ from '../data/loot.json';
import { MODES, type ModeId } from './mode';
import { streamRng } from './gen';
import { blockOf, itemRect, planBlock, type BlockPlan, type PlanRect } from './floor-plan';
import { hm } from './interview';

/**
 * C — kırılabilir dekor ve zemin eşyaları (survivor gap §C; veri `data/loot.json`). Saf: Phaser yok, `Save` yok.
 * Mod başına `modes.json loot` profili seçer (`if survivor` dalı yok); `none` = kapalı, durum yok, RNG çekilmez.
 * Yer: kat planının 320'lik bloğu başına tohumdan en çok bir kırılabilir (`spotOf`), aynı tohum aynı kat.
 * Sahne tarafı `loot-fx.ts`, çizim `art/loot-art.ts`.
 */

export type PropId = 'sebil' | 'yazici' | 'koli' | 'cop';
export type LootPick = 'simit' | 'sil' | 'klasor' | 'bakim';
/** Kırılabilirden düşen: zemin eşyası, ₺ (`lira`, prime) ya da büyük XP gem'i (`gem`) */
export type LootDrop = LootPick | 'lira' | 'gem';

export interface LootRule {
  /** yalnız Mülakat Günü (`RunConfig.iv`); takvimli Survivor kapalı */
  ivOnly: boolean;
  /** oyuncunun bloğundan kaç blok uzağa kadar kırılabilir kurulur (Chebyshev) */
  near: number;
  /**
   * p: blok başına zar; sep: seyreltme (varsa): |Δbi|, |Δbj| ≤ sep komşu bloklarda zarı daha küçük (öncelikli) aday
   * varsa bu blok boş kalır. sep 1 → telefon görüşünde (≤ 2 × 4 blok) en çok 2 kırılabilir.
   */
  block: { p: number; skip0: boolean; tries: number; pad: number; sep?: number; edge?: number };
  /** kırılan kırılabilirin aynı yerde dönmesi, gerçek sn (görüş dışındayken) */
  respawn: number;
  drops: Partial<Record<LootDrop, number>>;
  bossDrops: Partial<Record<LootDrop, number>>;
  /** düşmandan düşen eşyanın bu moddaki karşılığı (`pickups.ts rollDrop`; eşik ve zar aynı) */
  swap: Record<string, string>;
  /**
   * kırılabilir türleri (VS meşalesi gibi tek, hep aynı görünen tür; Cenk 2026-12-20). Yoksa mekânın bütün türleri.
   * Mekânda listedeki tür yoksa kırılabilir de yok.
   */
  kinds?: PropId[];
  /** ilk kırılabilir ekrana girince bir kez gösterilen ilk-kez ipucu (`hints.ts` kimliği; yoksa ipucu yok) */
  tip?: string;
  /** güçlü eşyalar: `strongAfter` (oyun saati "HH:MM") öncesi kırılabilirden çıkmaz, zar kalanlarla */
  strong?: LootDrop[];
  strongAfter?: string;
  /** false: sıradan düşman eşya bırakmaz (yalnız XP gem; zar yine çekilir) */
  foeDrops?: boolean;
  /** kırılabilirden düşen ₺ (prime düz) */
  lira?: number;
  /** kırılabilirden düşen büyük gem'in taban değeri (× saat XP katı) */
  gemXp?: number;
  /** ilk `by` gerçek sn içinde hiç kırılabilir kırılmadıysa oyuncunun önüne `d` uzağa tek seferlik kırılabilir */
  guarantee?: { by: number; d: number };
  /** büyük gem'in altında parlayan halka */
  halo?: boolean;
  /**
   * gem tavanı (VS mekaniği, `gem-cap.ts`): yerde toplanmamış gem bu sayıya ulaşınca yeni düşen gem çıkmaz, değeri tek
   * taşma gem'ine eklenir. Yoksa tavan yok.
   */
  gemCap?: number;
  /**
   * kırılma sözü: kırılınca `p` ihtimalle kahraman balonu (`PropDef.says`, approved iken); aradan en az `cd` gerçek sn,
   * aynı satır art arda yok. Yoksa söz balonu yok (zar da çekilmez).
   */
  say?: { p: number; cd: number };
  /**
   * zayıf oyuncu telafisi: can oranı `hp` altındayken kırılabilirin simit ağırlığı × `simit` (boss tablosu aynı) ve
   * sıradan düşman `foe` ihtimalle oyuncunun ayağına simit bırakır (`foeDrops` false iken; zar zaten çekiliyor, RNG sayısı
   * aynı); `until` oyun saatinden sonra düşman simidi yok, `max` run başına en çok. `lv` geride kalan oyuncu şartı:
   * seviye ≤ a + b × (09:00'dan beri saat) − behind iken (terfi eğrisinin gerisinde; yoksa şart yok)
   */
  low?: {
    hp: number;
    simit: number;
    foe?: number;
    until?: string;
    max?: number;
    lv?: { a: number; b: number; behind: number };
  };
}
export interface PropDef {
  name: string;
  r: number;
  line?: string;
  /** kırılma sözü havuzu (kahraman balonu; `rule.say` varsa ve approved iken) */
  says?: string[];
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

/**
 * Bu mekânda kurulabilen kırılabilirler (venues yoksa her mekân; Arşiv Kolisi yalnız Arşiv Bodrumu). `rule.kinds`
 * varsa yalnız o türler (Mülakat: tek tür).
 */
export function propsFor(venue: string, rule?: Pick<LootRule, 'kinds'> | null): PropId[] {
  return PROP_IDS.filter((id) => {
    const v = LOOT.props[id].venues;
    return (!v || v.includes(venue)) && (!rule?.kinds || rule.kinds.includes(id));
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
  const kinds = propsFor(venue, rule);
  if (!kinds.length) return null;
  const r = streamRng(seed, `loot:${bi},${bj}`);
  const u = r.next();
  if (u >= B.p) return null;
  if (B.sep) {
    // seyreltme: komşu adaylardan zarı en küçük olan kalır (eşitlikte blok kimliği); sonuç tohumdan, sıra bağımsız
    for (let di = -B.sep; di <= B.sep; di++)
      for (let dj = -B.sep; dj <= B.sep; dj++) {
        if (!di && !dj) continue;
        const i = bi + di,
          j = bj + dj;
        if (B.skip0 && i === 0 && j === 0) continue;
        const v = rawRoll(seed, i, j);
        if (v < B.p && (v < u || (v === u && (i < bi || (i === bi && j < bj))))) return null;
      }
  }
  const k = kinds[r.int(kinds.length)];
  const room = plan.room;
  // edge: VS meşalesi gibi duvar dibi / eşya kenarı / yol kıyısı; o pay içinde boş aday yoksa ilk boş aday
  let free: PropSpot | null = null;
  for (let i = 0; i < B.tries; i++) {
    const x = Math.round(room.x + B.pad + r.next() * (room.w - 2 * B.pad)),
      y = Math.round(room.y + B.pad + r.next() * (room.h - 2 * B.pad));
    if (blocked(plan, x, y, B.pad)) continue;
    const at = { id: `${bi},${bj}`, k, x, y };
    if (!B.edge || blocked(plan, x, y, B.edge)) return at;
    free ??= at;
  }
  return free;
}

/** bloğun ham kırılabilir zarı (spotOf ilk çekişi; seyreltme komşuları için) */
const rawRoll = (seed: number, bi: number, bj: number) => streamRng(seed, `loot:${bi},${bj}`).next();

/** Ağırlıklı seçim, `u` ∈ [0,1). Boş/bozuk tabloda null. */
export function rollLoot(w: Partial<Record<LootDrop, number>>, u: number): LootDrop | null {
  const ks = (Object.keys(w) as LootDrop[]).filter((k) => (w[k] ?? 0) > 0);
  const sum = ks.reduce((a, k) => a + w[k]!, 0);
  if (!(sum > 0) || !Number.isFinite(u)) return null;
  let x = Math.min(Math.max(u, 0), 0.999999) * sum;
  for (const k of ks) if ((x -= w[k]!) < 0) return k;
  return ks[ks.length - 1];
}

/** Bu oyun saatinde düşebilecekler: `strong` eşyalar `strongAfter` öncesi tablodan çıkar (kural yoksa tablo aynı). */
export function dropTable(rule: LootRule, t: number): Partial<Record<LootDrop, number>> {
  const after = rule.strongAfter ? hm(rule.strongAfter) : NaN;
  if (!rule.strong?.length || !Number.isFinite(after) || (Number.isFinite(t) && t >= after))
    return rule.drops;
  const out: Partial<Record<LootDrop, number>> = {};
  for (const [k, v] of Object.entries(rule.drops) as [LootDrop, number][])
    if (!rule.strong.includes(k)) out[k] = v;
  return out;
}

/**
 * Kırılabilirden düşen: boss ya da Sizi Ararız sahadayken yalnız can (gap §C); güçlü eşya saatinden önce çıkmaz.
 * `heal`: simit ağırlığı katı (Aday Beyan Formu K2 `tea`; 1 → tablo aynı nesne, bayt bayt). Boss tablosu dokunulmaz.
 */
export const dropOf = (rule: LootRule, bossOn: boolean, u: number, t = Infinity, heal = 1, luck = 0) =>
  rollLoot(bossOn ? rule.bossDrops : luckW(healW(dropTable(rule, t), heal), rule, luck), u);

/** S3 Şans (Karar 3): `strong` eşyaların ağırlığı × (1 + luck); luck 0 ya da güçlü yoksa aynı nesne (bayt bayt). */
export function luckW(w: Partial<Record<LootDrop, number>>, rule: LootRule, luck: number) {
  if (!(luck > 0) || !rule.strong?.length) return w;
  const out = { ...w };
  for (const k of rule.strong) if (out[k]) out[k] = out[k]! * (1 + luck);
  return out;
}

/** Düşük can telafisi katı (`rule.low`; yoksa, can yüksekse ya da bozuk girdide 1). */
export function lowHeal(rule: Pick<LootRule, 'low'>, hpFrac: number): number {
  const l = rule.low;
  return l && Number.isFinite(hpFrac) && hpFrac < l.hp && l.simit > 0 ? l.simit : 1;
}

/** Düşük canda sıradan düşmanın simit ihtimali (`rule.low.foe`; yoksa, can yüksekse, `until` geçtiyse ya da `max` dolduysa 0). */
export function lowFoe(
  rule: Pick<LootRule, 'low'> | null | undefined,
  hpFrac: number,
  t = 0,
  given = 0,
  lv = 0,
): number {
  const l = rule?.low;
  if (!l?.foe || !Number.isFinite(hpFrac) || hpFrac >= l.hp) return 0;
  if (l.until && t >= hm(l.until)) return 0;
  if (l.lv && lv > l.lv.a + (l.lv.b * t) / 100 - l.lv.behind) return 0;
  return l.max !== undefined && given >= l.max ? 0 : l.foe;
}

/** Simit ağırlığı × `heal` (1 ya da simit yoksa aynı tablo). */
export function healW(w: Partial<Record<LootDrop, number>>, heal: number) {
  return heal === 1 || !w.simit ? w : { ...w, simit: w.simit * heal };
}

/** Sıradan düşman eşya bırakır mı (kural yoksa evet: Hikâye/Fazla Mesai bugünkü gibi). */
export const foeDrops = (rule: LootRule | null | undefined) => rule?.foeDrops !== false;

/**
 * Garanti kırılabilirin yeri (saf, RNG yok): oyuncunun baktığı yönden başlayıp 45°'lik adımlarla `d` uzaklıkta
 * duvar/eşya dışındaki ilk nokta; `ok` ek koşul (ör. ekranda). Yoksa null.
 */
export function guaranteeSpot(
  x: number,
  y: number,
  dir: { x: number; y: number },
  d: number,
  seed: number,
  pad: number,
  ok: (p: { x: number; y: number }) => boolean = () => true,
  plan: (bi: number, bj: number) => BlockPlan = (bi, bj) => planBlock(bi, bj, seed),
): { x: number; y: number } | null {
  const a0 = Math.atan2(dir.y || 0, dir.x || 1);
  for (let i = 0; i < 8; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 4),
      px = Math.round(x + Math.cos(a) * d),
      py = Math.round(y + Math.sin(a) * d);
    if (!blocked(plan(blockOf(px), blockOf(py)), px, py, pad) && ok({ x: px, y: py }))
      return { x: px, y: py };
  }
  return null;
}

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

/** Kırılma sözü hafızası: son balon anı (`rt`) ve son satırın sırası. */
export interface SayMem {
  at: number;
  last: number;
}

/**
 * Kırılma sözü (saf): `rule.say` ve onaylı `says` yoksa null, zar çekilmez. Cooldown dolmadıysa null, zar çekilmez.
 * `rng()` önce ihtimal, tutarsa satır (son satır dışındakilerden). Söylenince `mem` güncellenir.
 */
export function breakSay(
  rule: Pick<LootRule, 'say'> | null | undefined,
  def: Pick<PropDef, 'says' | 'approved'> | undefined,
  mem: SayMem,
  now: number,
  rng: () => number,
): string | null {
  const S = rule?.say,
    pool = def?.approved ? (def.says ?? []) : [];
  if (!S || !pool.length || now - mem.at < S.cd) return null;
  if (rng() >= S.p) return null;
  const n = pool.length,
    skip = n > 1 && mem.last >= 0 && mem.last < n ? 1 : 0;
  let i = Math.min(n - 1 - skip, Math.floor(rng() * (n - skip)));
  if (skip && i >= mem.last) i++;
  mem.at = now;
  mem.last = i;
  return pool[i];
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

/**
 * Ekran başına kırılabilir sayısı (ölçüm, saf): (cx, cy) merkezli w×h görüşte kurulu kırılabilir noktası. Kırılma ve
 * garanti hesaba katılmaz (üst sınır). Telefon z3 görüşü 402×874 dünya birimi (~1,3 × 2,7 blok).
 */
export function propsInView(
  cx: number,
  cy: number,
  w: number,
  h: number,
  seed: number,
  rule: LootRule,
  venue: string,
  map: string | null = null,
): number {
  let n = 0;
  for (let bi = blockOf(cx - w / 2); bi <= blockOf(cx + w / 2); bi++)
    for (let bj = blockOf(cy - h / 2); bj <= blockOf(cy + h / 2); bj++) {
      const sp = spotOf(bi, bj, seed, rule, venue, planBlock(bi, bj, seed, map));
      if (sp && Math.abs(sp.x - cx) <= w / 2 && Math.abs(sp.y - cy) <= h / 2) n++;
    }
  return n;
}
