import { ED, FIRED, T_END, type FiredCard, type FiredData } from '../data';
import { ELEV_DUR, SLAM_DUR, hourKey } from '../art/fired-scene';
import { FLOOR } from './floor-plan';
import { freshPick, recentOf, remember } from './gen';
import type { SaveData } from './save';

/**
 * Kovulma sahnesi (T25c; çizim T25b `art/fired-scene.ts`, metin T25a onaylı `data/fired.json`). Saf modül: Phaser yok,
 * rastgelelik çağıranın `r()`'ı (GameScene `this.rng`), birim testli (`fired.test.ts`).
 *
 * Akış: ölüm anı (T24, `hero-death.ts`) biter → `firedSlam` → `firedElevator` → mevcut mesai sonu (`GameScene.end(false)`:
 * tutanak, Fazla Mesai sonucu ya da Günün Vakası). Saat simülasyon saniyesi: `GameScene.step` (ve elle adımlı kipte
 * gerçek kare süresi) ilerletir; sahne (`FiredScene`) yalnız çizer.
 *
 * Oyuncu geçer (T28b, Cenk 2026-12-12: "çok hızlı geçiyor… sahneleri enterla ben geçebilirim"): her sahne animasyonunu
 * oynar, son pozda bekler. Dokunuş/Enter/Space bir sonraki sahneye (`firedTap`), "Geç ›"/Esc bütün sekansı atlar
 * (`firedSkip`). Her sahnenin ilk `tapLock` sn'sindeki girdi yok sayılır (ölürken parmak ekrandaydı; çift dokunuş iki
 * sahneyi birden geçmesin). Güvenlik: `maxWait` sn sonra sahne kendiliğinden geçer. `auto` (headless test, denge botu:
 * `manual`) eski deterministik yol: sahne süresi dolunca geçer, artan süre sonraki sahneye taşınır (toplam
 * SLAM_DUR + ELEV_DUR).
 *
 * Kart seçimi (öncelik): %`persona` persona havuzu (o persona için varsa) → %`gen` genel havuz araya girer → öldürenin
 * `by.<killer>` havuzu (`gradeD`/`gradeC` → `can`) → bölge → saat → genel. Havuz içinde `freshPick`; oyuncu geçmişinde
 * persona başına son 6 kart (`hist['fired:<persona>']`), bir önceki kart (havuzda başkası varsa) gelmez.
 */
export const FIRED_T = {
  /** her sahnenin ilk girdisini yok sayma süresi (sn) */
  tapLock: 0.6,
  /** güvenlik: oyuncu geçmezse sahne bu kadar sn sonra kendiliğinden geçer */
  maxWait: 30,
  /** persona havuzu olasılığı */
  persona: 0.25,
  /** genel havuzun araya girme olasılığı */
  gen: 0.3,
} as const;

/** Otomatik kipte sekansın toplam süresi (sn) */
export const firedLen = () => SLAM_DUR + ELEV_DUR;

export interface FiredPick {
  /** geçmiş kimliği: `<havuz>.<sıra>` (ör. `by.zombie.1`) */
  id: string;
  /** havuz yolu (`persona.pinar`, `gen`, `by.can`, `zone.kitchen`, `time.ogle`) */
  pool: string;
  card: FiredCard;
}
export type FiredSceneId = 'slam' | 'elevator';
export interface Firing extends FiredPick {
  /** ekrandaki sahne */
  scene: FiredSceneId;
  /** sahnenin yerel zamanı (sn) */
  t: number;
  /** toplam geçen süre (sn; test ve kayıt için) */
  all: number;
  /** sahne süresi dolunca kendiliğinden geç (headless test, denge botu) */
  auto: boolean;
  /** sekans bitti (bir kez), mesai sonu çağrıldı */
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

/** Performans notu düşmanları (D/C) İK'nın kartını kullanır. */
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

export function firedStart(p: FiredPick, auto = false): Firing {
  return { ...p, scene: 'slam', t: 0, all: 0, auto, done: false };
}
/** Sahnenin animasyon süresi (sn). */
export const sceneDur = (s: FiredSceneId) => (s === 'slam' ? SLAM_DUR : ELEV_DUR);

/** Sonraki sahneye geç; asansörden sonra sekans biter (true). `carry`: sonraki sahneye taşınan süre. */
function advance(f: Firing, carry = 0) {
  if (f.scene === 'slam') {
    f.scene = 'elevator';
    f.t = Math.max(0, carry);
    return false;
  }
  f.done = true;
  return true;
}
/**
 * Sayacı ilerlet; sekans bu çağrıda bittiyse true (bir kez). Bozuk dt sayılmaz. `auto` kipte sahne süresi dolunca,
 * her kipte `maxWait` sn sonra sahne geçer.
 */
export function firedStep(f: Firing, dt: number) {
  if (f.done) return false;
  if (Number.isFinite(dt) && dt > 0) {
    f.t += dt;
    f.all += dt;
  }
  for (let guard = 0; guard < 2 && !f.done; guard++) {
    const dur = sceneDur(f.scene);
    if (f.auto && f.t >= dur) {
      if (advance(f, f.t - dur)) return true;
    } else if (f.t >= FIRED_T.maxWait) {
      if (advance(f)) return true;
    } else break;
  }
  return false;
}
/** Kilit süresi geçti mi (girdi kabul edilir; ipucu bununla görünür). */
export const firedReady = (f: Firing | null | undefined) => !!f && !f.done && f.t >= FIRED_T.tapLock;
/** Dokunuş / Enter / Space: kilitten sonra sonraki sahneye; asansörde sekansı bitirir. Kabul edildiyse true. */
export function firedTap(f: Firing) {
  if (!firedReady(f)) return false;
  advance(f);
  return true;
}
/** "Geç ›" / Esc: kilitten sonra bütün sekansı atlar. Kabul edildiyse true. */
export function firedSkip(f: Firing) {
  if (!firedReady(f)) return false;
  f.done = true;
  return true;
}
/** Elevator döngüsü (sn): ok göstergesinin 3 karesi (1/8 sn) */
const ELEV_LOOP = 0.375;
/**
 * Çizim zamanı: animasyon süresince yerel zaman; sonra durak. Slam son pozda kalır (hız/şok çizgileri 1/4 hızla akar),
 * asansör son 0,375 sn'yi döngüler (▼ ok kayar, kovan idle).
 */
export function firedDrawT(scene: FiredSceneId, t: number) {
  const v = Number.isFinite(t) && t > 0 ? t : 0;
  if (scene === 'slam') return v < SLAM_DUR ? v : SLAM_DUR + (v - SLAM_DUR) / 4;
  return v < ELEV_DUR ? v : ELEV_DUR - ELEV_LOOP + ((v - ELEV_DUR) % ELEV_LOOP);
}

/** Kapanış satırının hafızası (son N satır tekrar etmez) */
export const CLOSE_RECENT = 4;
/** Ölüm saatinin dilimindeki kapanış havuzunun olasılığı (yoksa genel) */
export const CLOSE_TIME_P = 0.5;

/** Son `CLOSE_RECENT` kimlikte olmayan bir öğe; hepsi yakın geçmişteyse bir önceki dışında, tek öğe varsa o. */
function freshOf<T extends { id: string }>(items: T[], recent: readonly string[], r: number): T | null {
  if (!items.length) return null;
  const block = new Set(recent.slice(0, CLOSE_RECENT)),
    fresh = items.filter((x) => !block.has(x.id)),
    pool = fresh.length ? fresh : items.length > 1 ? items.filter((x) => x.id !== recent[0]) : items,
    v = Number.isFinite(r) ? Math.min(Math.max(r, 0), 0.999999) : 0;
  return pool[Math.floor(v * pool.length)] ?? pool[0];
}

/**
 * Fesih tutanağı kapanışı (T28b): [kapanış, yarın] satırları (boş havuzda o satır yok). Kapanış %`CLOSE_TIME_P` ölüm
 * saatinin dilimi (`hourKey`), aksi hâlde genel (dilim boşsa genel, genel boşsa dilim). Kapanış ve yarın ayrı ayrı son
 * `CLOSE_RECENT` satırı tekrar etmez; seçilen `hist['fired-close:all']` / `hist['fired-tomorrow:all']`'a yazılır.
 */
export function closeLines(
  sv: Pick<SaveData, 'hist'>,
  hour: number,
  r: () => number,
  D: FiredData['close'] | undefined = FIRED.close,
): string[] {
  if (!D) return [];
  const h = hourKey(Number.isFinite(hour) ? hour : 9),
    time = (D.time?.[h] ?? []).map((s, i) => ({ id: `time.${h}.${i}`, s })),
    gen = (D.gen ?? []).map((s, i) => ({ id: `gen.${i}`, s })),
    tom = (D.tomorrow ?? []).map((s, i) => ({ id: `tomorrow.${i}`, s })),
    hist = (sv.hist ??= {}),
    out: string[] = [];
  const useTime = time.length > 0 && (!gen.length || r() < CLOSE_TIME_P),
    c = freshOf(useTime ? time : gen, recentOf(hist, 'fired-close', 'all'), r());
  if (c) {
    remember(hist, 'fired-close', 'all', c.id, CLOSE_RECENT);
    out.push(c.s);
  }
  const y = freshOf(tom, recentOf(hist, 'fired-tomorrow', 'all'), r());
  if (y) {
    remember(hist, 'fired-tomorrow', 'all', y.id, CLOSE_RECENT);
    out.push(y.s);
  }
  return out;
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
  // boss adları (Cenk 2026-12-13): İK tek kişidir, boss'tur; İK imzalı her kart onun büstü
  'BEDO AI': { boss: 'bedo' },
  İK: { boss: 'can' },
  Kilitçioğlu: { boss: 'm55' },
  CEO: { boss: 'gm' },
  'Hayro Şef': { boss: 'kuyruk' },
  Güvenlik: { anims: ['guard'] },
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
/** öldüren kaynak → sahibi (boss saldırısı ise boss'un tipi, değilse kendisi); karne Çıkış sebebi de bunu okur */
export const killerOwner = (k: string) => OWNER[k] ?? k;

export function firedFigure(card: Pick<FiredCard, 'w'>, killer: string): FiredFig {
  const role = ROLE_FIG[card.w];
  if (role) return role;
  const k = OWNER[killer] ?? (killer || 'zombie');
  if (ED[k]?.boss) return { boss: k };
  const spr = ED[k]?.spr ?? k;
  return { anims: [`${spr}_idle`, spr, `${spr}_walk`, 'zombie_idle'] };
}
