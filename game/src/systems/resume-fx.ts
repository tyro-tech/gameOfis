/**
 * Yarıda bırak / devam et: sahne yapıştırıcısı (saf kurallar `systems/run-snap.ts`; survivor-mode.md §9.7).
 *
 * - `resumeInit` (init): bu run devam mı (kayıttaki görüntü) yoksa yeni mi (yeni Mülakat run'ı eski görüntüyü siler).
 * - `resumeApply` (create, UI kaplamasından önce): görüntüyü sahneye yazar; geçmiş gün olayları ve dalga pencereleri
 *   dökülmeden atlanır, sahada yalnız açılış seyrek doğuşu.
 * - `resumeTick` (her adım): oyun saati değişince, güvenli ilk anda checkpoint alır ve yerel kayda yazar. Boss, Sizi
 *   Ararız, terfi kartı, giriş kartı, ağır çekim, uyarı/işaret, bekleyen bildirim varken ertelenir.
 * - `resumeLeave` (mola "Yarıda bırak", uygulama arka plana): son checkpoint'i, can = min(checkpoint, şimdi) ile yazar.
 * - `resumeEnd` (run sonu): görüntüyü siler.
 *
 * Kapalı modda (`resumeOn` false) hiçbir fonksiyon kayda dokunmaz; RNG çekilmez (bayt bayt bugünkü run).
 */
import { SURVIVOR } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { bossUp } from './boss-hush';
import { Save } from './save';
import {
  SNAP_V,
  clearSnap,
  clone,
  hourOf,
  leaveHp,
  putSnap,
  readSnap,
  resumeOn,
  snapHour,
  STAY_T,
  type RunSnap,
} from './run-snap';
import type { RunConfig } from './run-config';

/** Görüntüye giren sahne alanları (JSON; build, kartlar, puan, sayaçlar). Sırası önemsiz. */
const FIELDS = [
  'w',
  'pas',
  'wt',
  'perks',
  'stats',
  'picked',
  'evoLog',
  'ivEvos',
  'bossLog',
  'bossMet',
  'killer',
  'ivNoHit',
  'tazUsed',
  'bonusPay',
  'rerolls',
  'pendingLv',
  'bonusLv',
  'extraPicks',
  'xpHold',
  'bank',
  'muratVisits',
  'drop',
  'gl',
  'surv',
  'title',
] as const;

interface St {
  /** son checkpoint'in oyun saati (09..18); 8 = henüz yok */
  hour: number;
  /** son checkpoint (bellekte; diske de yazıldı) */
  snap: RunSnap | null;
  /** devam edilen görüntü (create'te uygulanır) */
  load: RunSnap | null;
}
const ST = new WeakMap<GameScene, St>();

/** Devam edilen run mı (ödül/skor kapısı: devam eden run Günün Vakası'na girmez; Vaka zaten kapalı). */
export const resumed = (g: GameScene) => !!ST.get(g)?.load;

/**
 * init: kapalı modda null. Açıkken `cfg.resume` ve geçerli görüntü varsa onu döndürür (çağıran form kademesini alır);
 * değilse eski görüntüyü siler (yeni run tek slotu boşaltır).
 */
export function resumeInit(g: GameScene, cfg: RunConfig): RunSnap | null {
  ST.delete(g);
  if (!resumeOn(cfg)) return null;
  const r = Save.apply((sv) => readSnap(sv)),
    load = cfg.resume && r.kind === 'ok' && r.snap.persona === cfg.persona ? r.snap : null;
  if (!load && r.kind !== 'none') {
    Save.apply((sv) => clearSnap(sv));
    Save.write();
  }
  ST.set(g, { hour: 8, snap: null, load });
  return load;
}

type Bag = Record<string, unknown>;
const bag = (g: GameScene) => g as unknown as Bag;

/** create: görüntüyü sahneye yaz (oyuncu, build, RNG, Faz 2, Mülakat, loot, ulti, saat). */
export function resumeApply(g: GameScene): void {
  const st = ST.get(g),
    s0 = st?.load;
  if (!st || !s0) return;
  const s = clone(s0),
    G = bag(g);
  for (const k of FIELDS) if (k in s.g && s.g[k] !== undefined) G[k] = s.g[k];
  Object.assign(g.p, s.pl);
  const R = s.rng;
  if (Number.isFinite(R.rng)) g.rng.state = R.rng;
  if (Number.isFinite(R.card)) g.cardRng.state = R.card;
  if (Number.isFinite(R.zarf)) g.zarfRng.state = R.zarf;
  if (Number.isFinite(R.line)) g.lineRng.state = R.line;
  if (Number.isFinite(R.drop)) g.dropRng.state = R.drop;
  const banned = Array.isArray(s.f2.banned) ? (s.f2.banned as string[]) : [];
  Object.assign(g.f2, s.f2, { banned: new Set(banned) });
  const iv = g.iv;
  if (iv) {
    Object.assign(iv, s.iv);
    if (Number.isFinite(R.iv)) iv.rng.state = R.iv;
    iv.card = 0; // mülakat kartı ilk açılışta gösterildi; devamda dünya hemen akar
  }
  const L = g.loot;
  if (L && s.loot) {
    L.broken = new Map(s.loot.broken);
    Object.assign(L.stats, s.loot.stats);
    L.tipped = s.loot.tipped;
    L.guaranteed = s.loot.guaranteed;
    if (Number.isFinite(R.loot)) L.rng.state = R.loot;
  }
  if (g.ultiBar && s.ulti !== null && Number.isFinite(s.ulti)) g.ultiBar.v = s.ulti;
  // checkpoint'e kadar olan gün olayları zaten oynandı: dökmeden at; dalga pencereleri o saatten
  for (const ev of g.timeline.due(s.t)) void ev;
  g.waves?.skipTo(s.t);
  g.t = s.t;
  g.recompute();
  g.p.hp = Math.max(1, Math.min(g.p.maxHp, s.hp));
  st.hour = hourOf(s.t);
  st.snap = s0;
}

/** Checkpoint alınabilir mi: ekranda hiçbir tören/tehlike yok (yarıda kalan durum yazılmasın). */
function safe(g: GameScene): boolean {
  const iv = g.iv;
  return (
    !!iv &&
    !g.over &&
    !g.dying &&
    !g.firing &&
    !g.choosing &&
    !g.cutting &&
    !g.revealing &&
    !g.paused &&
    !(g.slowmo > 0) &&
    !bossUp(g.bosses) &&
    !(iv.card > 0) &&
    !iv.finale &&
    !iv.final &&
    iv.pend.length === 0 &&
    iv.warns.length === 0 &&
    iv.marks.length === 0 &&
    g.hush.size === 0 &&
    !g.hush.held
  );
}

function capture(g: GameScene): RunSnap {
  const G = bag(g),
    p = g.p,
    iv = g.iv!,
    L = g.loot,
    f: Bag = {};
  for (const k of FIELDS) f[k] = G[k];
  return clone<RunSnap>({
    v: SNAP_V,
    persona: g.persona,
    seed: g.rng.seed,
    k: g.form.k,
    venue: SURVIVOR.venue,
    t: g.t,
    hp: p.hp,
    pay: g.pendingPay(),
    g: f,
    pl: { level: p.level, xp: p.xp, xpNext: p.xpNext, kills: p.kills, revive: p.revive },
    rng: {
      rng: g.rng.state,
      card: g.cardRng.state,
      zarf: g.zarfRng.state,
      line: g.lineRng.state,
      drop: g.dropRng.state,
      iv: iv.rng.state,
      ...(L ? { loot: L.rng.state } : {}),
    },
    f2: { ...g.f2, banned: [...g.f2.banned] },
    iv: { first: iv.first, met: iv.met, hidden: iv.hidden, log: iv.log, trk: iv.trk },
    loot: L ? { broken: [...L.broken], stats: L.stats, tipped: L.tipped, guaranteed: L.guaranteed } : null,
    ulti: g.ultiBar ? g.ultiBar.v : null,
  });
}

function write(s: RunSnap) {
  Save.apply((sv) => putSnap(sv, s));
  Save.write();
}

/** Her adım: saat başı (güvenli ilk anda) checkpoint. Kapalı modda hemen döner. */
export function resumeTick(g: GameScene): void {
  const st = ST.get(g);
  if (!st || hourOf(g.t) <= st.hour || !safe(g)) return;
  st.hour = hourOf(g.t);
  st.snap = capture(g);
  write(st.snap);
}

/**
 * 18:00 "Kal" (Fazla Mesai uzantısı, `startOt` çağırır): günün sonu checkpoint'i, saat 18:00'in hemen öncesine (`STAY_T`)
 * yazılır. FM ortasında çıkılırsa (Yarıda bırak, arka plan, kapanış) günün primi kaybolmaz: Devam et 18:00 "Kal?"
 * kartına döner (aynı build, can = min), Vazgeç bu checkpoint'in primini öder. FM ilerlemesi yazılmaz; FM sırasında
 * saat başı checkpoint yok (saat 18'e kilitli).
 */
export function resumeStay(g: GameScene): void {
  const st = ST.get(g);
  if (!st || !g.iv) return;
  const s = capture(g);
  s.t = Math.min(s.t, STAY_T);
  st.hour = 18;
  st.snap = s;
  write(s);
}

/**
 * Yarıda bırak / arka plan: son checkpoint'i bırakılan anın canıyla yaz. Checkpoint yoksa (09:00 kartı) ya da run
 * bittiyse yazmaz. Yazıldıysa checkpoint saati döner (onay metni), değilse null.
 */
export function resumeLeave(g: GameScene): number | null {
  const st = ST.get(g);
  if (!st?.snap || g.over || g.dying) return null;
  st.snap = { ...st.snap, hp: leaveHp(st.snap.hp, g.p.hp) };
  write(st.snap);
  return snapHour(st.snap.t);
}

/** Mola satırı: son checkpoint saati (yoksa null; kapalı modda null). */
export const resumeHour = (g: GameScene): number | null => {
  const s = ST.get(g)?.snap;
  return s ? snapHour(s.t) : null;
};

/** Mola düğmesi: bu run yarıda bırakılabilir mi (mod verisi). */
export const resumable = (g: GameScene) => ST.has(g);

/** Run sonu (18:00 ya da fesih): görüntü silinir. */
export function resumeEnd(g: GameScene): void {
  if (!ST.has(g)) return;
  ST.delete(g);
  Save.apply((sv) => clearSnap(sv));
}
