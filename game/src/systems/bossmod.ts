/**
 * Faz 2 R13 boss gündem maddesi (docs/design/faz2-systems.md §6, veri `data/bossmod.json`).
 * Saf kurallar (Vitest): hangi boss bugün hangi maddeyle gelir (`pickBossMods`), "Ertelendi"nin çizelgeye etkisi
 * (`delayBosses`), "Kamera Kapalı" görünmezlik penceresi (`hiddenAt`). Sahneye uygulama `bosses.ts`
 * (`applyBossMod`, `bossModTick`). Metin (ad + tek satır) Cenk onaylı, oyuncuya yalnız Faz 2 açıkken çıkar.
 *
 * Kurallar: boss başına `chance` (%40), günde en çok `maxPerDay` (2) maddeli boss, 1. hafta Pazartesi hiç.
 * Eksen tekliği: o gün başka kaynaktan değişen boss'a madde gelmez (gündem `boss[tip]`, gün kuralı Çarşamba →
 * Hayro, Cuma → GM). Seçim tohumlu (`layerRng('bossmod', persona, gün, mesai)`): aynı gün yeniden girişte aynı.
 */
import { BOSSMOD, clockStr, type BossMod, type BossModData, type DayEvent } from '../data';
import { layerRng } from './gen';

/** gün kuralı → o gün değişen boss (systems/bosses.ts spawnBoss: `car` Hayro ×2 segment, `cum` GM %50 can) */
export const RULE_BOSS: Record<string, string> = { car: 'kuyruk', cum: 'gm' };

export interface BossModCtx {
  persona: string;
  day: number;
  runs: number;
  /** hafta no (1'den) ve gün sırası (0 = Pazartesi) */
  week: number;
  dayIdx: number;
  /** gün kuralı id'si (`DAYRULE`) */
  rule: string;
  /** gündemin değiştirdiği boss tipleri (`agenda.json boss`) */
  agendaBoss: readonly string[];
  /** bugünkü boss tipleri, çizelge sırasıyla */
  bosses: readonly string[];
}

/** madde bu boss'a uygun mu (`only` yoksa hepsi) */
export const modFits = (m: BossMod, type: string) => !m.only || m.only.includes(type);

/** Bugünün maddeleri: boss tipi → madde id. Her boss için iki RNG çekişi (sabit tüketim: sıra/tavan değişse de kararlı). */
export function pickBossMods(c: BossModCtx, data: BossModData = BOSSMOD): Record<string, string> {
  const out: Record<string, string> = {};
  if (c.week <= 1 && c.dayIdx === 0) return out; // ilk karşılaşma saf boss
  const rng = layerRng('bossmod', c.persona, c.day, c.runs);
  let n = 0;
  for (const type of c.bosses) {
    const r = rng.next(),
      r2 = rng.next();
    if (n >= data.maxPerDay || out[type] || r >= data.chance) continue;
    if (c.agendaBoss.includes(type) || RULE_BOSS[c.rule] === type) continue;
    const pool = Object.entries(data.mods).filter(([, m]) => modFits(m, type) && m.w > 0);
    const tot = pool.reduce((a, [, m]) => a + m.w, 0);
    if (!pool.length || tot <= 0) continue;
    let k = r2 * tot,
      id = pool[pool.length - 1][0];
    for (const [mid, m] of pool)
      if ((k -= m.w) < 0) {
        id = mid;
        break;
      }
    out[type] = id;
    n++;
  }
  return out;
}

const HEAVY = (e: DayEvent) => e.do === 'boss' || e.do === 'murat' || e.do === 'end';
/**
 * "Ertelendi" (`fx.delay`): boss olayı `delay` oyun-sn sonraya kayar, saat etiketi yeniden yazılır. Kayan boss
 * komşu ağır olaya (boss, Murat Bey, gün sonu) `delayGap`'ten yakın kalırsa madde düşer, olay yerinde kalır.
 * Girdiler değişmez; dönen `mods` düşen maddeler çıkmış hâlidir.
 */
export function delayBosses(
  events: readonly DayEvent[],
  mods: Readonly<Record<string, string>>,
  data: BossModData = BOSSMOD,
): { events: DayEvent[]; mods: Record<string, string> } {
  const ev = events.map((e) => ({ ...e })),
    out = { ...mods };
  for (const e of ev) {
    if (e.do !== 'boss' || !e.type) continue;
    const id = out[e.type],
      d = id ? data.mods[id]?.fx.delay : undefined;
    if (!d) continue;
    const t = e.t + d;
    if (ev.some((o) => o !== e && HEAVY(o) && Math.abs(o.t - t) < data.delayGap)) {
      delete out[e.type];
      continue;
    }
    e.t = t;
    e.time = clockStr(t);
  }
  return { events: ev.sort((a, b) => a.t - b.t), mods: out };
}

/** "Kamera Kapalı": doğumdan `age` sn sonra hedeflenemez mi (her `every` sn'nin son `dur` sn'si) */
export function hiddenAt(age: number, hide: readonly [number, number] | undefined) {
  if (!hide || !(age > 0)) return false;
  const [every, dur] = hide;
  return every > 0 && age % every >= every - dur;
}

/** "Toplantı Uzatıldı": eşiğin altına inince bir kez geri dolacak can (yoksa 0) */
export function regenAmt(
  hp: number,
  maxhp: number,
  used: boolean,
  regen: readonly [number, number] | undefined,
) {
  if (!regen || used || !(maxhp > 0) || hp <= 0) return 0;
  return hp < maxhp * regen[0] ? maxhp * regen[1] : 0;
}

/** Oyuncuya çıkan metin: ad + tek satır (yalnız Faz 2 açıkken çağrılır) */
export const bossModText = (id: string | undefined, data: BossModData = BOSSMOD) => {
  const m = id ? data.mods[id] : undefined;
  return m?.name ? { name: m.name, line: m.line ?? '' } : null;
};
