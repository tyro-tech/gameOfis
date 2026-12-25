import type Phaser from 'phaser';
import { Access } from '../ui/access';
import { INK, breakLook } from '../ui/a11y-look';
import { Audio } from './audio';
import { streamRng } from './gen';
import { luckK } from './tiers';
import type { Rng } from './rng';
import { blockOf, planBlock } from './floor-plan';
import {
  LOOT,
  blocksNear,
  breakSay,
  canRespawn,
  dropOf,
  lowHeal,
  freezable,
  lineOf,
  lootRuleOf,
  spotOf,
  sweepable,
  tipDue,
  type LootDrop,
  type LootPick,
  type LootRule,
  type PropId,
  type PropSpot,
  type SayMem,
} from './loot';
import { readTime } from './speech';
import { LOOT_TEX } from '../art/loot-art';
import type { GameScene } from '../scenes/GameScene';
import type { RunConfig } from './run-config';
import { addPick } from './pickups';
import { ivDiff } from './interview';
import { venueRush } from './venue';
import { facingDir } from './aim';
import { guaranteeSpot, propsFor } from './loot';
import { clearY } from './float-merge';

/**
 * C — kırılabilir dekor + zemin eşyası, sahne tarafı (saf kurallar `loot.ts`, veri `data/loot.json`).
 * Kancalar: `makeLoot` (create; kural yoksa null → hiçbir kanca çalışmaz, RNG çekilmez), `lootStep` (step),
 * `lootSync` (render), `lootApply` (`pickups.ts applyPick`). Zar kendi akışından (`streamRng(seed, 'loot')`).
 * Kırılabilir çarpışmasız (mobilya gibi); kahraman değince ya da kahraman mermisi üstünden geçince kırılır.
 */

/** Kırılabilir dokunma payı: kahraman kutusu (dünya birimi; kahraman ayak noktası ile prop tabanı arası) */
const TOUCH_PAD = 8;
/** mermi payı */
const SHOT_PAD = 4;
/** kırık kare yerde kalma süresi (gerçek sn), sonra solar */
const WRECK_T = 4;
/** sahne başına plan önbelleği üst sınırı (gezdikçe büyümesin) */
const SPOT_CACHE = 400;
/** ipucu için kırılabilir ekranın bu kadar içinde olmalı (görüş kenarında yarım görünmesin) */
const TIP_IN = 16;
/** donmuş düşman tonu (çarpım) */
export const FREEZE_TINT = 0x6fb4ff;
/** kırılabilir zemin halkası (dünya birimi) */
const RING_W = 26,
  RING_H = 11;

export interface PropState extends PropSpot {
  /** kırıldığı an (`s.rt`), sağlamsa null */
  broke: number | null;
  /** garanti kırılabilir: blok dışına çıkınca sökülmez, dönmez */
  once?: boolean;
  spr?: Phaser.GameObjects.Image;
  glow?: Phaser.GameObjects.Ellipse;
  /** kırılabilir işareti: ince nabız halkası (dekordan ayırt edilsin; Cenk 2026-12-18) */
  ring?: Phaser.GameObjects.Ellipse;
}

export interface LootRun {
  rule: LootRule;
  venue: string;
  seed: number;
  /** kat planı profili (oda fiziği haritası; yoksa bugünkü plan) */
  map: string | null;
  rng: Rng;
  /** kırılma sözü zarı (ayrı akış `loot-say`: düşüş zarı kaymaz) ve hafızası (`rule.say`) */
  sayRng: Rng;
  say: SayMem;
  /** oyuncunun bloğu (değişince yakın bloklar yeniden kurulur) */
  bi: number;
  bj: number;
  props: Map<string, PropState>;
  /** kırılma anları, blok kapsam dışına çıksa da hatırlanır */
  broken: Map<string, number>;
  spots: Map<string, PropSpot | null>;
  /** kural `tip` ipucu bu run'da verildi mi (yalnız UI olayı; simülasyonu etkilemez) */
  tipped: boolean;
  /** garanti kırılabilir kontrolü yapıldı (tek sefer) */
  guaranteed: boolean;
  /** bot / test dökümü; `lira` run boyunca kazanılan ₺ (kırılabilir + zarf) */
  stats: {
    broke: number;
    drops: Partial<Record<LootDrop, number>>;
    used: Partial<Record<LootPick, number>>;
    lira: number;
    /** düşük can telafisi simitleri (`rule.low.foe`) */
    pity?: number;
  };
}

export function makeLoot(
  s: GameScene,
  cfg: RunConfig,
  venue: string,
  map: string | null = null,
): LootRun | null {
  const rule = lootRuleOf(cfg);
  if (!rule) return null;
  return {
    rule,
    venue,
    seed: s.rng.seed,
    map,
    rng: streamRng(s.rng.seed, 'loot'),
    sayRng: streamRng(s.rng.seed, 'loot-say'),
    say: { at: -Infinity, last: -1 },
    bi: NaN,
    bj: NaN,
    props: new Map(),
    broken: new Map(),
    spots: new Map(),
    tipped: false,
    guaranteed: false,
    stats: { broke: 0, drops: {}, used: {}, lira: 0 },
  };
}

function spot(L: LootRun, bi: number, bj: number) {
  const id = `${bi},${bj}`;
  if (!L.spots.has(id)) {
    if (L.spots.size >= SPOT_CACHE) L.spots.clear();
    L.spots.set(id, spotOf(bi, bj, L.seed, L.rule, L.venue, planBlock(bi, bj, L.seed, L.map)));
  }
  return L.spots.get(id) ?? null;
}

function dropSprites(p: PropState) {
  p.spr?.destroy();
  p.glow?.destroy();
  p.ring?.destroy();
  p.spr = p.glow = p.ring = undefined;
}

/** Oyuncunun bloğu değişince `near` içindeki kırılabilirleri kur, uzaktakileri sök (kırılma hafızası kalır). */
function refresh(L: LootRun, x: number, y: number) {
  const bi = blockOf(x),
    bj = blockOf(y);
  if (bi === L.bi && bj === L.bj) return;
  L.bi = bi;
  L.bj = bj;
  const want = new Set<string>();
  for (const [i, j] of blocksNear(bi, bj, L.rule.near)) {
    const sp = spot(L, i, j);
    if (!sp) continue;
    want.add(sp.id);
    if (!L.props.has(sp.id)) L.props.set(sp.id, { ...sp, broke: L.broken.get(sp.id) ?? null });
  }
  for (const [id, p] of L.props)
    if (!want.has(id) && !p.once) {
      dropSprites(p);
      L.props.delete(id);
    }
}

/** Boss ya da Sizi Ararız sahada mı (gap §C: o sırada kırılabilirden yalnız can düşer). */
const bossOn = (s: GameScene) => s.marked.some((e) => !e.dead && !e.seg);

function breakProp(s: GameScene, L: LootRun, p: PropState) {
  p.broke = s.rt;
  L.broken.set(p.id, s.rt);
  L.stats.broke++;
  const def = LOOT.props[p.k];
  // K2 simidi azaltır; düşük can telafisi ve mekân akını (Yemekhane) artırır
  const heal = (s.form?.tea ?? 1) * lowHeal(L.rule, s.p.hp / s.p.maxHp) * venueRush(s.venue, s.t).food;
  const k = dropOf(L.rule, bossOn(s), L.rng.next(), s.t, heal, luckK(s.pas, s.tier, 'strong'));
  if (k === 'gem')
    s.addGem(p.x, p.y + 4, Math.max(1, Math.round((L.rule.gemXp ?? 10) * ivDiff(s.t, false).xp)), true);
  else if (k) addPick(s, k, p.x, p.y + 6);
  if (k) L.stats.drops[k] = (L.stats.drops[k] ?? 0) + 1;
  s.addFx({ k: 'pop', x: p.x, y: p.y - 8, R: 14, T: 0.3 });
  const line = lineOf(def);
  if (line) s.floatText(p.x, p.y - 26, line, '#e8e8e8', 1, undefined, 1.6);
  // kırılma sözü: kahraman balonu (`rule.say` ihtimal + cooldown, aynı satır art arda yok; tek konuşma kuyruğu)
  const brk = breakSay(L.rule, def, L.say, s.rt, () => L.sayRng.next());
  if (brk) s.say(s.p, brk, readTime(brk), 'hero');
  Audio.sfx('hit', { vary: 120 });
}

/** Kırılabilir ya da prim ₺'si kazanıldı (kırılabilir düşüşü, zarf): prime düz eklenir, yüzen yazı. */
export function lootLira(s: GameScene, n: number, x = s.p.x, y = s.p.y - 30) {
  if (!(n > 0)) return;
  s.bonusPay += n;
  if (s.loot) s.loot.stats.lira += n;
  s.floatText(x, clearY(s.floats, x, y), `+₺${n}`, '#ffd84d'); // eşya satırının üstüne binmez
}

/**
 * İlk `guarantee.by` gerçek sn içinde hiç kırılabilir kırılmadıysa ve ekranda sağlamı yoksa oyuncunun baktığı yöne
 * `d` uzağa tek seferlik bir kırılabilir (RNG yok; ilk 3 dk garantisi). Bir kez bakılır.
 */
function guarantee(s: GameScene, L: LootRun) {
  const G = L.rule.guarantee;
  if (!G || L.guaranteed || s.rt < G.by) return;
  L.guaranteed = true;
  if (L.stats.broke > 0) return;
  for (const p of L.props.values()) if (p.broke === null && s.onScreen(p, -TIP_IN)) return;
  const k = propsFor(L.venue, L.rule)[0];
  if (!k) return;
  const pl = s.p,
    dir = facingDir(pl),
    at = guaranteeSpot(
      pl.x,
      pl.y,
      dir,
      G.d,
      L.seed,
      L.rule.block.pad,
      (q) => s.onScreen(q, -TIP_IN),
      (bi, bj) => planBlock(bi, bj, L.seed, L.map),
    );
  if (!at) return;
  L.props.set('g', { id: 'g', k, x: at.x, y: at.y, broke: null, once: true });
}
export function lootStep(s: GameScene, L: LootRun) {
  const pl = s.p;
  if (!pl || !Number.isFinite(pl.x) || !Number.isFinite(pl.y)) return;
  refresh(L, pl.x, pl.y);
  guarantee(s, L);
  // ilk-kez ipucu: ilk sağlam kırılabilir ekrana girince bir kez (UIScene `tip` → offerHint; görülmüşse yok sayar)
  const tip = tipDue(L.rule, L.tipped, L.props.values(), (p) => s.onScreen(p, -TIP_IN));
  if (tip) {
    L.tipped = true;
    s.events.emit('tip', tip);
  }
  for (const p of L.props.values()) {
    if (p.broke !== null) {
      if (p.once) {
        if (s.rt - p.broke > WRECK_T) {
          dropSprites(p);
          L.props.delete(p.id);
        }
        continue;
      }
      if (canRespawn(p.broke, s.rt, L.rule.respawn, s.onScreen(p, 24))) {
        p.broke = null;
        L.broken.delete(p.id);
        dropSprites(p); // kırık kare yerine sağlam kare yeniden kurulur
      }
      continue;
    }
    const r = LOOT.props[p.k].r;
    if (Math.hypot(pl.x - p.x, pl.y - p.y) < r + TOUCH_PAD) {
      breakProp(s, L, p);
      continue;
    }
    for (const sh of s.shots)
      if (!sh.dead && Math.abs(sh.x - p.x) < r + SHOT_PAD && Math.abs(sh.y - (p.y - r)) < r + SHOT_PAD) {
        breakProp(s, L, p);
        break;
      }
  }
}

/** T34C renk körü yardımı: kırılabilir halkasının dört köşesinde parantez (hedef çerçevesi; boss çentiğinden ayrı). */
function breakBrackets(s: GameScene, x: number, y: number, hx: number, hy: number, w: number) {
  const G = s.a11yLayer,
    a = 5;
  for (const [cw, cc] of [
    [w + 2, INK],
    [w, 0x9fd8ff],
  ] as const) {
    G.lineStyle(cw, cc, 1);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const cx = Math.round(x + sx * hx),
          cy = Math.round(y + sy * hy);
        G.lineBetween(cx, cy, cx - sx * a, cy).lineBetween(cx, cy, cx, cy - sy * a);
      }
  }
}

const texOf = (s: GameScene, frame: string) => (s.textures.get('sp').has(frame) ? 'sp' : LOOT_TEX);

export function lootSync(s: GameScene, L: LootRun) {
  for (const p of L.props.values()) {
    const broken = p.broke !== null;
    const frame = `${p.k}_${broken ? 1 : 0}`;
    if (!p.spr) {
      p.glow = s.add.ellipse(p.x, p.y, 22, 9, 0x9fd8ff, 0.2).setDepth(-500);
      p.ring = s.add.ellipse(p.x, p.y, RING_W, RING_H).setStrokeStyle(1, 0x9fd8ff, 0.8).setDepth(-499);
      p.spr = s.add.image(p.x, p.y, texOf(s, frame), frame).setOrigin(0.5, 1).setDepth(p.y);
    } else if (p.spr.frame.name !== frame) p.spr.setTexture(texOf(s, frame), frame);
    if (broken) {
      const age = s.rt - p.broke!;
      p.glow!.setVisible(false);
      p.ring!.setVisible(false);
      p.spr.setAlpha(age < WRECK_T ? 1 - (0.5 * age) / WRECK_T : 0).setVisible(age < WRECK_T);
    } else {
      const k = Math.sin(s.rt * 4 + p.x);
      p.glow!.setVisible(true).setFillStyle(0x9fd8ff, 0.14 + 0.1 * k);
      // halka nabız gibi büyür ve söner (tam sayı boy: pixel art); dekorda yok, kırılınca kalkar
      const g = Math.round(2 + 2 * k),
        BL = breakLook(Access.look); // T34C: kapalıyken w 1, alfa 0,55 + 0,3k (bugünkü)
      p.ring!.setVisible(true)
        .setSize(RING_W + 2 * g, RING_H + g)
        .setStrokeStyle(BL.w, 0x9fd8ff, BL.alphaMin + 0.3 * k);
      if (BL.brackets) breakBrackets(s, p.x, p.y, (RING_W + 2 * g) / 2 + 2, (RING_H + g) / 2 + 2, BL.w);
      p.spr.setAlpha(1).setVisible(true);
    }
  }
}

/**
 * Loot eşyasının etkisi (`applyPick`); loot eşyası değilse false. Simit `pickups.ts`'te kalır (bugünkü can).
 * Ad + onaylı söz kahramanın üstünde (söz yoksa yalnız ad).
 */
export function lootApply(s: GameScene, k: string): boolean {
  if (k === 'lira') {
    lootLira(s, s.loot?.rule.lira ?? 0);
    return true;
  }
  if (k !== 'sil' && k !== 'klasor' && k !== 'bakim') return false;
  const def = LOOT.picks[k],
    p = s.p,
    L = s.loot;
  if (L) L.stats.used[k] = (L.stats.used[k] ?? 0) + 1;
  if (k === 'sil') {
    for (const e of [...s.en]) if (sweepable(e) && s.onScreen(e)) s.kill(e, false, true);
    s.addFx({ k: 'ring', x: p.x, y: p.y - 8, R: 60, T: 0.35, c: 0xff7a7a });
  } else if (k === 'klasor') {
    for (const g of s.gems) g.mag = true;
  } else {
    const T = def.T ?? 3;
    for (const e of s.en)
      if (freezable(e)) {
        e.stun = Math.max(e.stun, T);
        e.frz = s.rt + T;
      }
    s.addFx({ k: 'ring', x: p.x, y: p.y - 8, R: 60, T: 0.35, c: FREEZE_TINT });
  }
  // kırılınca çıkan kırılabilir sözü hâlâ havadaysa eşyanın ad + sözü onun yerine geçer (üst üste binmesin)
  for (let i = s.floats.length - 1; i >= 0; i--) if (PROP_LINES.has(s.floats[i].v)) s.floats.splice(i, 1);
  const c = def.c ?? '#ffffff';
  s.floatText(p.x, p.y - 34, def.name, c);
  const line = lineOf(def);
  if (line) s.floatText(p.x, p.y - 22, line, '#e8e8e8', 1, undefined, 1.8);
  return true;
}

const PROP_LINES = new Set(
  Object.values(LOOT.props)
    .map((d) => lineOf(d))
    .filter((v): v is string => !!v),
);

/** Düşman donmuş mu (Sistem Bakımda; çizim tonu). */
export const frozen = (e: { stun: number; frz?: number }, rt: number) => e.stun > 0 && (e.frz ?? -1) > rt;

export type { PropId };
