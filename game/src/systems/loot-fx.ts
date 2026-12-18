import type Phaser from 'phaser';
import { Audio } from './audio';
import { streamRng } from './gen';
import type { Rng } from './rng';
import { blockOf } from './floor-plan';
import {
  LOOT,
  blocksNear,
  canRespawn,
  dropOf,
  freezable,
  lineOf,
  lootRuleOf,
  spotOf,
  sweepable,
  tipDue,
  type LootPick,
  type LootRule,
  type PropId,
  type PropSpot,
} from './loot';
import { LOOT_TEX } from '../art/loot-art';
import type { GameScene } from '../scenes/GameScene';
import type { RunConfig } from './run-config';
import { addPick } from './pickups';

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

export interface PropState extends PropSpot {
  /** kırıldığı an (`s.rt`), sağlamsa null */
  broke: number | null;
  spr?: Phaser.GameObjects.Image;
  glow?: Phaser.GameObjects.Ellipse;
}

export interface LootRun {
  rule: LootRule;
  venue: string;
  seed: number;
  rng: Rng;
  /** oyuncunun bloğu (değişince yakın bloklar yeniden kurulur) */
  bi: number;
  bj: number;
  props: Map<string, PropState>;
  /** kırılma anları, blok kapsam dışına çıksa da hatırlanır */
  broken: Map<string, number>;
  spots: Map<string, PropSpot | null>;
  /** kural `tip` ipucu bu run'da verildi mi (yalnız UI olayı; simülasyonu etkilemez) */
  tipped: boolean;
  /** bot / test dökümü */
  stats: { broke: number; drops: Partial<Record<LootPick, number>>; used: Partial<Record<LootPick, number>> };
}

export function makeLoot(s: GameScene, cfg: RunConfig, venue: string): LootRun | null {
  const rule = lootRuleOf(cfg);
  if (!rule) return null;
  return {
    rule,
    venue,
    seed: s.rng.seed,
    rng: streamRng(s.rng.seed, 'loot'),
    bi: NaN,
    bj: NaN,
    props: new Map(),
    broken: new Map(),
    spots: new Map(),
    tipped: false,
    stats: { broke: 0, drops: {}, used: {} },
  };
}

function spot(L: LootRun, bi: number, bj: number) {
  const id = `${bi},${bj}`;
  if (!L.spots.has(id)) {
    if (L.spots.size >= SPOT_CACHE) L.spots.clear();
    L.spots.set(id, spotOf(bi, bj, L.seed, L.rule, L.venue));
  }
  return L.spots.get(id) ?? null;
}

function dropSprites(p: PropState) {
  p.spr?.destroy();
  p.glow?.destroy();
  p.spr = p.glow = undefined;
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
    if (!want.has(id)) {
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
  const k = dropOf(L.rule, bossOn(s), L.rng.next());
  if (k) {
    addPick(s, k, p.x, p.y + 6);
    L.stats.drops[k] = (L.stats.drops[k] ?? 0) + 1;
  }
  s.addFx({ k: 'pop', x: p.x, y: p.y - 8, R: 14, T: 0.3 });
  const line = lineOf(def);
  if (line) s.floatText(p.x, p.y - 26, line, '#e8e8e8', 1, undefined, 1.6);
  Audio.sfx('hit', { vary: 120 });
}

export function lootStep(s: GameScene, L: LootRun) {
  const pl = s.p;
  if (!pl || !Number.isFinite(pl.x) || !Number.isFinite(pl.y)) return;
  refresh(L, pl.x, pl.y);
  // ilk-kez ipucu: ilk sağlam kırılabilir ekrana girince bir kez (UIScene `tip` → offerHint; görülmüşse yok sayar)
  const tip = tipDue(L.rule, L.tipped, L.props.values(), (p) => s.onScreen(p, -TIP_IN));
  if (tip) {
    L.tipped = true;
    s.events.emit('tip', tip);
  }
  for (const p of L.props.values()) {
    if (p.broke !== null) {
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

const texOf = (s: GameScene, frame: string) => (s.textures.get('sp').has(frame) ? 'sp' : LOOT_TEX);

export function lootSync(s: GameScene, L: LootRun) {
  for (const p of L.props.values()) {
    const broken = p.broke !== null;
    const frame = `${p.k}_${broken ? 1 : 0}`;
    if (!p.spr) {
      p.glow = s.add.ellipse(p.x, p.y, 22, 9, 0x9fd8ff, 0.2).setDepth(-500);
      p.spr = s.add.image(p.x, p.y, texOf(s, frame), frame).setOrigin(0.5, 1).setDepth(p.y);
    } else if (p.spr.frame.name !== frame) p.spr.setTexture(texOf(s, frame), frame);
    if (broken) {
      const age = s.rt - p.broke!;
      p.glow!.setVisible(false);
      p.spr.setAlpha(age < WRECK_T ? 1 - (0.5 * age) / WRECK_T : 0).setVisible(age < WRECK_T);
    } else {
      p.glow!.setVisible(true).setFillStyle(0x9fd8ff, 0.14 + 0.1 * Math.sin(s.rt * 4 + p.x));
      p.spr.setAlpha(1).setVisible(true);
    }
  }
}

/**
 * Loot eşyasının etkisi (`applyPick`); loot eşyası değilse false. Simit `pickups.ts`'te kalır (bugünkü can).
 * Ad + onaylı söz kahramanın üstünde (söz yoksa yalnız ad).
 */
export function lootApply(s: GameScene, k: string): boolean {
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
