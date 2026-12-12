import { ED, FIRED, T_END, type FiredCard, type FiredData } from '../data';
import { ELEV_DUR, SLAM_DUR, hourKey } from '../art/fired-scene';
import { FLOOR } from './floor-plan';
import { freshPick, recentOf, remember } from './gen';
import type { SaveData } from './save';

/**
 * Kovulma sahnesi (T25c; çizim T25b `art/fired-scene.ts`, metin T25a onaylı `data/fired.json`). Saf modül: Phaser yok,
 * rastgelelik çağıranın `r()`'ı (GameScene `this.rng`), birim testli (`fired.test.ts`).
 *
 * Akış: ölüm anı (T24, `hero-death.ts`) biter → `firedSlam` (SLAM_DUR) → `firedElevator` (ELEV_DUR) → mevcut mesai sonu
 * (`GameScene.end(false)`: tutanak, Fazla Mesai sonucu ya da Günün Vakası). Saat simülasyon saniyesi: `GameScene.step`
 * (ve elle adımlı kipte gerçek kare süresi) ilerletir; sahne (`FiredScene`) yalnız çizer. Dokunuş/tuş geçer, ama ilk
 * `tapLock` sn'deki dokunuş yok sayılır (ölürken parmak ekrandaydı).
 *
 * Kart seçimi (öncelik): %`persona` persona havuzu (o persona için varsa) → %`gen` genel havuz araya girer → öldürenin
 * `by.<killer>` havuzu (`gradeD`/`gradeC` → `can`) → bölge → saat → genel. Havuz içinde `freshPick`; oyuncu geçmişinde
 * persona başına son 6 kart (`hist['fired:<persona>']`), bir önceki kart (havuzda başkası varsa) gelmez.
 */
export const FIRED_T = {
  /** ilk dokunuşu yok sayma süresi (sn) */
  tapLock: 0.4,
  /** persona havuzu olasılığı */
  persona: 0.25,
  /** genel havuzun araya girme olasılığı */
  gen: 0.3,
} as const;

export const firedLen = () => SLAM_DUR + ELEV_DUR;

export interface FiredPick {
  /** geçmiş kimliği: `<havuz>.<sıra>` (ör. `by.zombie.1`) */
  id: string;
  /** havuz yolu (`persona.pinar`, `gen`, `by.can`, `zone.kitchen`, `time.ogle`) */
  pool: string;
  card: FiredCard;
}
export interface Firing extends FiredPick {
  /** geçen süre (sn): slam + asansör */
  t: number;
  /** süre doldu (bir kez), mesai sonu çağrıldı */
  done: boolean;
}

export interface FiredCtx {
  persona: string;
  /** öldüren tip (`GameScene.killer`) */
  killer: string;
  /** bölge anahtarı (`firedZone`); yoksa null */
  zone?: string | null;
  /** oyun içi saat (9..18; Fazla Mesai 18+) */
  hour: number;
}

/** Performans notu düşmanları (D/C) Performans Müdürü'nün kartını kullanır. */
export const killerKey = (k: string) => (k === 'gradeD' || k === 'gradeC' ? 'can' : k);

const nonEmpty = (a: FiredCard[] | undefined): a is FiredCard[] => Array.isArray(a) && a.length > 0;

/** Kartın geleceği havuz. `r()` [0,1). */
export function firedPool(ctx: FiredCtx, r: () => number, D: FiredData = FIRED): [string, FiredCard[]] {
  const per = D.persona[ctx.persona];
  if (nonEmpty(per) && r() < FIRED_T.persona) return [`persona.${ctx.persona}`, per];
  if (nonEmpty(D.gen) && r() < FIRED_T.gen) return ['gen', D.gen];
  const k = killerKey(ctx.killer || 'zombie');
  if (nonEmpty(D.by[k])) return [`by.${k}`, D.by[k]];
  if (ctx.zone && nonEmpty(D.zone[ctx.zone])) return [`zone.${ctx.zone}`, D.zone[ctx.zone]];
  const h = hourKey(Number.isFinite(ctx.hour) ? ctx.hour : 9);
  if (nonEmpty(D.time[h])) return [`time.${h}`, D.time[h]];
  return ['gen', D.gen];
}

/** Kart seç (geçmişe yazmaz). `recent[0]` bir önceki kart. */
export function pickFired(
  ctx: FiredCtx,
  r: () => number,
  recent: readonly string[] = [],
  D: FiredData = FIRED,
): FiredPick {
  const [pool, cards] = firedPool(ctx, r, D),
    items = cards.map((card, i) => ({ id: `${pool}.${i}`, card }));
  const it = freshPick(
    items,
    (x) => x.id,
    () => 1,
    recent,
    r(),
  );
  return { id: it.id, pool, card: it.card };
}

/** Kayıtla seçim: geçmişten okur, seçileni yazar (persona başına son HIST_CAP = 6 kart). */
export function firedPick(sv: Pick<SaveData, 'hist'>, ctx: FiredCtx, r: () => number, D: FiredData = FIRED) {
  const p = pickFired(ctx, r, recentOf(sv.hist, 'fired', ctx.persona), D);
  sv.hist = remember(sv.hist ?? {}, 'fired', ctx.persona, p.id);
  return p;
}

export function firedStart(p: FiredPick): Firing {
  return { ...p, t: 0, done: false };
}
/** Sayacı ilerlet; süre bu çağrıda dolduysa true (bir kez). Bozuk dt sayılmaz. */
export function firedStep(f: Firing, dt: number) {
  if (f.done) return false;
  if (Number.isFinite(dt) && dt > 0) f.t += dt;
  if (f.t < firedLen()) return false;
  f.done = true;
  return true;
}
/** Dokunuş/tuş: kilit süresinden sonra sonuna atlar (true); kilitteyken ya da bittiyse yok sayılır. */
export function firedTap(f: Firing) {
  if (f.done || f.t < FIRED_T.tapLock) return false;
  f.t = firedLen();
  return true;
}
/** Ekrandaki sahne ve onun yerel zamanı. */
export function firedPhase(t: number): { scene: 'slam' | 'elevator'; t: number } {
  const v = Number.isFinite(t) && t > 0 ? t : 0;
  return v < SLAM_DUR ? { scene: 'slam', t: v } : { scene: 'elevator', t: Math.min(v - SLAM_DUR, ELEV_DUR) };
}

/**
 * Bölge anahtarı (kart `zone.*`): yakındaki işaretli kaynak (asansör, merdiven, WC → merdiven) önce, sonra bloğun
 * bölgesi kat planı kapı simgesi adıyla (exec → manager; lobi → elevator). Eşleşmeyen (açık ofis, lounge…) null.
 */
export function firedZone(zone: string | null | undefined, door?: string | null): string | null {
  const icon = FLOOR.doorIcon as Record<string, string | undefined>;
  if (door && (door === 'elevator' || door === 'stair' || door === 'wc')) return icon[door] ?? null;
  if (!zone) return null;
  if (zone === 'lobby') return 'elevator';
  return icon[zone] ?? null;
}

/** Ölüm saati (ışık): gün içi 09:00–18:00 doğrusal; Fazla Mesai saatinden (`HH:MM`) gece yarısı sonrası 05:00'e kadar karanlık. */
export function firedHour(t: number, otClock?: string | null) {
  if (otClock) {
    const h = parseInt(otClock, 10);
    return Number.isFinite(h) ? (h < 5 ? 23 : h) : 20;
  }
  const k = Number.isFinite(t) ? Math.min(1, Math.max(0, t / T_END)) : 0;
  return 9 + 9 * k;
}

/** Kovan figürü: boss büstü + boss kareleri, ya da animasyon adı adayları (ilk var olan). */
export type FiredFig = { boss: string } | { anims: string[] };
/** Kart `w`'si bir rolse (kovan öldüren değil) figürü; insanlar zombi kadrosundan (art/roster.ts) */
const ROLE_FIG: Record<string, FiredFig> = {
  'AI Ajan Bedo': { boss: 'bedo' },
  'Performans Müdürü': { boss: 'can' },
  'Son Dakika Müdürü': { boss: 'm55' },
  'Genel Müdür': { boss: 'gm' },
  'Hayro Şef': { boss: 'kuyruk' },
  Güvenlik: { anims: ['guard'] },
  İK: { anims: ['ik_walk', 'zombie_idle'] },
  Müdür: { anims: ['mudur_a_walk', 'zombie_idle'] },
  'Bilgi İşlem': { anims: ['yazilimci_a_walk', 'zombie_idle'] },
  Finans: { anims: ['muhasebe_walk', 'zombie_idle'] },
  'İdari İşler': { anims: ['idari_walk', 'zombie_idle'] },
  Danışman: { anims: ['analist_a_walk', 'zombie_idle'] },
  // otomatik sistem: Otomasyon Botu ikonu
  Sistem: { anims: ['bot', 'zombie_idle'] },
};
/** boss saldırısı / not düşmanı → sahibi boss */
const OWNER: Record<string, string> = { weekend: 'gm', prompt: 'bedo', gradeD: 'can', gradeC: 'can' };

export function firedFigure(card: Pick<FiredCard, 'w'>, killer: string): FiredFig {
  const role = ROLE_FIG[card.w];
  if (role) return role;
  const k = OWNER[killer] ?? (killer || 'zombie');
  if (ED[k]?.boss) return { boss: k };
  const spr = ED[k]?.spr ?? k;
  return { anims: [`${spr}_idle`, spr, `${spr}_walk`, 'zombie_idle'] };
}
