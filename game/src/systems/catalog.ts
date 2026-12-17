import { BOSSC, ED, EVOS, LOSE, PD, PERSONA, SAY, WD, type PersonaId } from '../data';
import { BUGTXT } from './bug-data';

/**
 * Oyun kataloğunun verisi (ADR 0019 §6): oyun kataloğu aracı (`codex/build.ts`, `npm run game:catalog`) ve çay ocağının
 * dedikodu panosu aynı listeyi okur. Saf modül: Phaser yok, DOM yok, kayıt okumaz (görülenler parametre).
 * - `catalogEntries()`: düşman, boss, silah, evrim, pasif; katalogdaki sırayla ve katalogdaki adlarla.
 * - `catalogView(seen)`: aynı liste, görülmeyen öğenin adı `HIDDEN`; araç `'all'` ile çağırır (her şey görüldü).
 * - `clueProgress`: panodaki ipucu sayısı ve gerçek son şartı (b) (story-bible "Gerçek son şartı").
 * Birim testi catalog.test.ts (katalog çıktısıyla birebirlik: eski satır içi okuma burada aynen).
 */

/** düşman görünen adları (boss'lar ED.name'den) */
export const ENAME: Record<string, string> = {
  zombie: 'Plaza Zombisi',
  yalaka: 'Yalaka',
  wa: 'Departman Grubu',
  mail: 'Reply-All',
  cal: 'Toplantı Daveti',
  dakika: '"Bir Dakikan Var mı?"',
  bot: 'Otomasyon Botu',
  torpilli: 'Torpilli',
  kidemli: 'Kıdemli',
  fikir: 'Fikir Hırsızı',
  onay: 'Onay Zinciri',
  hediye: 'Hediye Parası',
  kseg: 'Tepsi Sırası',
  // T10 Performans Müdürü maiyeti; düz işlev adı (ad Narrative'den gelirse değişir)
  sahmeran: 'Ofis Şahmeranı',
  // ofis böcekleri: onaylı adlar data/bugs.json'dan (Kadrolu Hamdi, Fitne Fücur, Ticket Kenan, Onay Salih, CC Sinanlar)
  ...BUGTXT.names,
};
/** replik durumlarının katalog başlıkları */
export const QUIPN: Record<string, string> = {
  start: 'Mesai başı',
  lvl: 'Terfi',
  evo: 'Evrim',
  hurt: 'Hasar',
  low: 'Can az',
  crowd: 'Kalabalık',
  idle: 'Boşta',
  streak: 'Seri',
  boss: 'Boss geldi',
  bossdown: 'Boss yenildi',
  late: 'Mesai sonu',
  cay: 'Çay',
  simit: 'Simit',
  mail: 'Toplu mail',
  zarf: 'Zarf',
  pick_gold: 'Gram altın',
};
/** görülmemiş öğenin adı (Sicil'deki gizli persona ile aynı işaret) */
export const HIDDEN = '???';

export interface EnemyEntry {
  id: string;
  name: string;
  spr: string;
  hp: number;
  spd: number;
  dmg: number;
  xp: number;
  says?: string[];
  lose?: string;
  /** ofis böceği kartı (tür + tek satır), onaylı metin data/bugs.json */
  bug?: { tur: string; line: string };
  /** El Kitabı satırı (onaylı, `ed.json line`) */
  line?: string;
}
export interface BossEntry {
  id: string;
  name: string;
  spr: string;
  color: string;
  hp: number;
  spd: number;
  dmg: number;
  says?: string[];
  lose?: string;
}
export interface WeaponEntry {
  id: string;
  name: string;
  icon: string;
  desc: string[];
  dmg: number[];
  cd?: number[];
  /** yalnız bu personanın kartı: persona id ve görünen lakabı */
  only?: { id: string; name: string };
  /** evrimi: eş pasif + evrimin adı/ikonu + reçete metni */
  evo?: { p: string; pIcon: string; pName: string; to: string; toIcon: string; toName: string; txt: string };
}
export interface EvoEntry {
  w: string;
  wName: string;
  p: string;
  pName: string;
  to: string;
  icon: string;
  name: string;
  desc: string;
}
export interface PassiveEntry {
  id: string;
  icon: string;
  name: string;
  desc: string;
}
export interface CatalogEntries {
  enemies: EnemyEntry[];
  bosses: BossEntry[];
  weapons: WeaponEntry[];
  evos: EvoEntry[];
  passives: PassiveEntry[];
}

const isBoss = (k: string) => k in BOSSC;

/** Katalogdaki her şey, katalog sırasıyla (veri dosyalarının sırası). Her çağrı yeni nesne. */
export function catalogEntries(): CatalogEntries {
  const enemies = Object.keys(ED)
    .filter((k) => !isBoss(k) && k !== 'kseg')
    .map((id): EnemyEntry => {
      const E = ED[id],
        b = BUGTXT.codex[id];
      return {
        id,
        name: ENAME[id] ?? E.name ?? id,
        spr: E.spr,
        hp: E.hp,
        spd: E.spd,
        dmg: E.dmg,
        xp: E.xp,
        ...(SAY[id] ? { says: SAY[id] } : {}),
        ...(LOSE[id] ? { lose: LOSE[id] } : {}),
        ...(b ? { bug: { tur: b.tur, line: b.line } } : {}),
        ...(E.line ? { line: E.line } : {}),
      };
    });
  const bosses = Object.keys(BOSSC).map((id): BossEntry => {
    const E = ED[id];
    return {
      id,
      name: E.name ?? id,
      spr: E.spr,
      color: BOSSC[id],
      hp: E.hp,
      spd: E.spd,
      dmg: E.dmg,
      ...(SAY[id] ? { says: SAY[id] } : {}),
      ...(LOSE[id] ? { lose: LOSE[id] } : {}),
    };
  });
  const weapons = Object.entries(WD)
    .filter(([, d]) => !d.evo)
    .map(([id, d]): WeaponEntry => {
      const v = EVOS.find((x) => x.w === id);
      return {
        id,
        name: d.name,
        icon: d.icon,
        desc: d.desc,
        dmg: d.dmg,
        ...(d.cd ? { cd: d.cd } : {}),
        ...(d.only ? { only: { id: d.only, name: PERSONA[d.only as PersonaId]?.lakap ?? d.only } } : {}),
        ...(v
          ? {
              evo: {
                p: v.p,
                pIcon: PD[v.p].icon,
                pName: PD[v.p].name,
                to: v.to,
                toIcon: WD[v.to].icon,
                toName: WD[v.to].name,
                txt: v.txt,
              },
            }
          : {}),
      };
    });
  const evos = EVOS.map((v): EvoEntry => ({
    w: v.w,
    wName: WD[v.w].name,
    p: v.p,
    pName: PD[v.p].name,
    to: v.to,
    icon: WD[v.to].icon,
    name: WD[v.to].name,
    desc: WD[v.to].desc[0],
  }));
  const passives = Object.entries(PD).map(([id, p]): PassiveEntry => ({
    id,
    icon: p.icon,
    name: p.name,
    desc: p.desc,
  }));
  return { enemies, bosses, weapons, evos, passives };
}

/** Görülenler (kayıttan `seenOf`; araçta `'all'`). Liste yoksa hiçbiri görülmemiş. */
export interface CatalogSeen {
  enemy?: readonly string[];
  boss?: readonly string[];
  weapon?: readonly string[];
  evo?: readonly string[];
}
/** Kayıt alanlarından görülenler: `seen.enemy`, `seenBoss`, `seen.weapon`, `evoSeen`. Bozuk alan → boş. */
export function seenOf(sv: {
  seen?: { enemy?: unknown; weapon?: unknown } | null;
  seenBoss?: unknown;
  evoSeen?: unknown;
}): CatalogSeen {
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  return {
    enemy: list(sv.seen?.enemy),
    boss: list(sv.seenBoss),
    weapon: list(sv.seen?.weapon),
    evo: list(sv.evoSeen),
  };
}

type Seen<T> = T & { seen: boolean };
export interface CatalogView {
  enemies: Seen<EnemyEntry>[];
  bosses: Seen<BossEntry>[];
  weapons: Seen<WeaponEntry>[];
  evos: Seen<EvoEntry>[];
  passives: PassiveEntry[];
  /** görülen / toplam (pano başlığı) */
  count: { seen: number; total: number };
}

/**
 * Katalog görünümü: görülmeyen düşman/boss/silah/evrimin adı `HIDDEN`, diğer alanlar kalır (çizim tarafı `seen`'e
 * bakıp siluet çizer). `'all'` → her şey görüldü (katalog aracı). Aynı girdi → aynı görünüm.
 */
export function catalogView(seen: CatalogSeen | 'all'): CatalogView {
  const all = seen === 'all',
    has = (l: readonly string[] | undefined, id: string) => all || !!l?.includes(id),
    e = catalogEntries(),
    mask = <T extends { name: string }>(x: T, ok: boolean): Seen<T> =>
      ok ? { ...x, seen: true } : { ...x, name: HIDDEN, seen: false };
  const s = all ? {} : seen;
  const v = {
    enemies: e.enemies.map((x) => mask(x, has(s.enemy, x.id))),
    bosses: e.bosses.map((x) => mask(x, has(s.boss, x.id))),
    weapons: e.weapons.map((x) => mask(x, has(s.weapon, x.id))),
    evos: e.evos.map((x) => mask(x, has(s.evo, x.to))),
    passives: e.passives,
  };
  const groups = [v.enemies, v.bosses, v.weapons, v.evos];
  return {
    ...v,
    count: {
      seen: groups.reduce((n, g) => n + g.filter((x) => x.seen).length, 0),
      total: groups.reduce((n, g) => n + g.length, 0),
    },
  };
}

/** Pano ipucu tanımı (data/hub.json `clues`): hangi Hikâye haftası/gününe ait. Metni ayrı (Narrative, onaylı). */
export interface ClueDef {
  id: string;
  week: number;
  day: number;
  /** Hikâye finaline girince (son haftanın Cuma kazancı) panoya eklenir (F4E `h2-cum`) */
  final?: boolean;
}
/** Gerçek son şartı (b) eşikleri (Designer; data/hub.json `trueEnd`). */
export interface ClueGoal {
  clues: number;
  perWeek: number;
}
export interface ClueProgress {
  have: number;
  total: number;
  /** hafta → o haftadan toplanan */
  perWeek: Record<number, number>;
  /** şart (b): en az `clues` ipucu ve her haftadan en az `perWeek` */
  ok: boolean;
}

/** Panodaki ipucu ilerlemesi: yalnız tanımlı ipuçları sayılır (bilinmeyen/tekrar id yok sayılır). */
export function clueProgress(
  have: readonly string[],
  defs: readonly ClueDef[],
  goal: ClueGoal,
): ClueProgress {
  const got = new Set(have),
    perWeek: Record<number, number> = {};
  for (const d of defs) perWeek[d.week] = (perWeek[d.week] ?? 0) + (got.has(d.id) ? 1 : 0);
  const n = Object.values(perWeek).reduce((a, b) => a + b, 0);
  return {
    have: n,
    total: defs.length,
    perWeek,
    ok: n >= goal.clues && Object.values(perWeek).every((w) => w >= goal.perWeek),
  };
}
