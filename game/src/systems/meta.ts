import { mulText } from './num-fmt';
import { CHOICES, DAYRULE, DAYS, FAZ2, LOSE, TWISTS, T_END, type Twist, rideOf } from '../data';
import { agendaPay } from './agenda';
import { BAL, bossLeaveNext } from './balance';
import { choiceFlags, choicePay, v2On } from './choices';
import { scopeOf } from './calendar';
import { FLAG_RULES, noteDay, tourNo } from './lines/day-log';
import { selfTwistOk } from './self-murat';
import { AXES, activeGifts, addRel, giftFx, giftsOf, relLine, relOf, unlockGifts } from './rel';
import { contractName, contractPayMul } from './contract';
import { gradeDayEnd, gradeFx, gradeText, gradeWeek } from './faz3';
import { freshPick } from './gen';
import { goldLine, liraOf, type GoldBag } from './bullion';
import type { Rng } from './rng';
import { Save, emptyStats, type SaveData } from './save';

/**
 * Meta döngü — prototipteki payout(), pickTwist(), endGame() kayıt kısmı ve mesai sonu metinleri.
 * Saf fonksiyonlar: sahneden bağımsız, birim testli (meta.test.ts).
 */
export interface RunResult {
  win: boolean;
  kills: number;
  level: number;
  /** oyun saati (sn, 0..900) */
  t: number;
  /** günün kuralı id'si: pzt/sal/car/per/cum */
  rule: string;
  /** hafta no (1..); prim katsayısı için */
  week?: number;
  /** GM fazla mesaide yenilmeden çıktı: ertesi gün "Müdür seni tanıyor" */
  gmLeft?: boolean;
  /** Fatura Kes ayrıcalığıyla biriken ek prim (₺, çarpanlardan önce) */
  bonus?: number;
  /** Fesih nedeni (son vuran düşman/boss tipi; kazanınca yok sayılır): diyalog koşulları `tries`/`lastDeath` (D2) */
  killer?: string;
  /** Sicil Dosyası için: oynanan karakter, gerçek süre (sn), yenilen boss'lar (sn), seçilen özel kartlar */
  persona?: string;
  secs?: number;
  bosses?: { type: string; sec: number }[];
  perks?: Record<string, number>;
  /** günün gündemi ve mesai laneti (systems/agenda.ts): prime ek pay (lanetinki yalnız kazanınca) */
  agenda?: string | null;
  curse?: string | null;
  /** Faz 2 (R11 Atla): run primine toplamsal ek pay (0,03 × atlama); yoksa yok */
  f2pay?: number;
  /** Faz 2 tutanak dökümü: Atla sayısı */
  f2skips?: number;
  /** Faz 3 R20 Performans Notu (0/yok = bugünkü oyun): hafta rampası donar, prim ×(1 + 0,1 × not) */
  grade?: number;
  /** Faz 3 R19 Sözleşme Tipi (yalnız madde açıkken; `faz3-items f3Run`): prim çarpanı, Sicil kullanım sayacı */
  contract?: string;
  /** F6W toplanan altın (çeşit başına adet; özellik kapalıyken yok): gün sonunda çarpansız prime eklenir */
  bullion?: GoldBag;
  /** karşılaşılan boss'lar (doğanlar; GM kaçtıysa da): Gün Defteri `bossMet` (ADR 0021) */
  met?: string[];
}
export interface Pay {
  base: number;
  mult: number;
  total: number;
  why: string[];
  /** Faz E tutanak satırları (seçim, öfkeli boss, ilişki, "Cevap vermedin."); yoksa yok */
  log?: string[];
}

/**
 * Hafta zorluğu (docs/design/content-plan-v3.md §7.2; sayılar `balance.json` week): w = hafta no (1, 2, …). Her hafta
 * düşman canı, doğma hızı, boss canı ve prim artar (tavanlı); işe alışma dönemi (EASE) yalnız ilk `easeWeeks` hafta.
 */
export function weekScale(w: number, d = 0) {
  const k = Math.max(0, Math.floor(w) - 1),
    W = BAL.week,
    D = BAL.day,
    dd = Math.max(0, Math.min(4, Math.floor(Number.isFinite(d) ? d : 0))),
    r = (x: { per: number; cap: number }) => Math.min(x.cap, 1 + x.per * k),
    g = (per: number) => 1 + per * dd; // gün eğrisi (Pzt 0 … Cum 4; Faz A ayar turu)
  return {
    hp: r(W.hp) * g(D.hp),
    spawn: r(W.spawn) * g(D.spawn),
    boss: r(W.boss) * g(D.boss),
    /** boss saldırı hasarı çarpanı (GameScene.damagePlayer ve boss teması) */
    bossDmg: r(W.bossDmg) * g(D.bossDmg),
    /** hafta no (tempo-hafta boss hasarı, balance.ts bossDmgMul) */
    week: Math.max(1, Math.floor(w)),
    pay: r(W.pay),
    ease: k < W.easeWeeks,
    /** başlıktaki zorluk göstergesi (🌶️ sayısı) */
    peppers: Math.min(W.peppersCap, k),
    /** boss.leave eşiği bu hafta (F2F: 3. haftadan 3) */
    leaveNext: bossLeaveNext(Math.floor(w)),
  };
}

/**
 * Seviye başına prim. T35 (2026-12-13): 1,5 → 2,4; T30g sonrası mesai sonu seviyesi ~21 → ~13,5, günlük prim aynı kalsın
 * (docs/design/2026-12-12-parametric-progression.md §6.6).
 */
export const PAY_PER_LV = 2.4;

/** Prim: (etkisiz/24 + seviye × PAY_PER_LV + saat payı×45 + kazanınca 45) × tempo `pay`. Cuma kazancı ve "Maaş yattı" ×2. */
export function payout(r: RunResult, twistId?: string | null): Pay {
  const base = Math.round(
    (r.kills / 24 + r.level * PAY_PER_LV + (r.t / T_END) * 45 + (r.win ? 45 : 0)) * PACE.pay + (r.bonus ?? 0),
  );
  let mult = 1;
  const why: string[] = [];
  if (r.bonus) why.push(`Kesilen faturalar +₺${r.bonus}`);
  const g = r.grade ?? 0,
    wk = gradeWeek(r.week ?? 1, g), // not açıkken hafta rampası (prim dahil) donar
    wp = weekScale(wk).pay;
  if (wp > 1) {
    mult *= wp;
    why.push(`Hafta ${wk} zorluk primi`);
  }
  const gp = g >= 1 ? gradeFx(g, false).pay : 1;
  if (g >= 1) {
    mult *= gp;
    why.push(`Not ${g} · ${gradeText(g, false)?.name ?? ''} +%${Math.round((gp - 1) * 100)}`);
  }
  // R19: sözleşme primi Not primiyle çarpılır, ikisinin çarpımı en az ×0,5 (K15)
  if (r.contract) {
    const cm = contractPayMul(r.contract, gp);
    if (cm !== 1) {
      mult *= cm;
      why.push(`${contractName(r.contract)} ${mulText(cm)}`);
    }
  }
  if (r.win && r.rule === 'cum') {
    mult *= 2;
    why.push('Cuma çifte prim');
  }
  if (twistId === 'fatura') {
    mult *= 1.5;
    why.push('Fatura ödendi');
  }
  if (twistId === 'maas') {
    mult *= 2;
    why.push('Maaş yattı');
  }
  // gündem + lanet: toplamsal ek pay, [-%15, +%60] sınırlı, mevcut çarpana × (1 + ek)
  const ag = agendaPay(r.agenda, r.curse, r.win);
  if (ag.extra) mult *= 1 + ag.extra;
  why.push(...ag.why);
  // Faz 2: Atla payı; tutanakta döküm satırı
  if (r.f2pay && r.f2pay > 0) {
    mult *= 1 + r.f2pay;
    const pc = (x: number) => `+%${Math.round(x * 100)}`;
    if (r.f2skips) why.push(`Atla (${r.f2skips}×) ${pc(r.f2skips * FAZ2.atla.pay)}`);
  }
  return { base, mult, total: Math.round(base * mult), why };
}

/**
 * Akşam twist'i: dünküyle aynı olmayan; %60 ihtimalle personaya özel olanlardan (her karaktere özel hikâye). Sabit
 * twist'ler havuzda yok; `fixed.pool` olan (F4E `murat`) yalnız Hikâye dilimi kapalıyken (`slice` null) havuzda kalır.
 */
export function pickTwist(
  persona: string,
  recent: string | readonly string[] | null,
  rng: Rng,
  slice: string | null = null,
): Twist {
  const sc = rideOf(persona).sc,
    R = typeof recent === 'string' ? [recent] : (recent ?? []),
    ok = (x: Twist) => !x.rides || x.rides.includes(sc),
    free = (x: Twist) => !x.fixed || (!!x.fixed.pool && !slice),
    // Murat Bey oynanırken adı geçen twist yok (systems/self-murat.ts)
    pool = TWISTS.filter((x) => free(x) && (!x.who || x.who === persona) && ok(x) && selfTwistOk(x, persona)),
    no = pool.filter((x) => x.who === persona).length,
    ng = pool.length - no,
    // karaktere özel twist payı ≈ %70 (eskiden "%60 önce kendi havuzu"): özel olanların ağırlığı buna göre
    wOwn = no && ng ? ((7 / 3) * ng) / no : 1;
  // dinamik üretim çekirdeği (systems/gen.ts): ağırlık × tazelik; dünkü twist gelmez, yakın geçmiş az gelir
  return freshPick(
    pool,
    (x) => x.id,
    (x) => (x.who === persona ? wOwn : 1),
    R,
    rng.next(),
  );
}

/**
 * Sabit twist (F4B E4): Hikâye diliminde (`slice` = mod, kapalıyken null) kazanılan günün (`day` mutlak, kazanmadan
 * önceki) sabit twist'i; yoksa null (rastgele seçim). Veri: twists.json `fixed`.
 */
export function fixedTwist(
  slice: string | null,
  persona: string,
  day: number,
  list: readonly Twist[] = TWISTS,
) {
  if (!slice || !Number.isFinite(day) || day < 0) return null;
  const week = Math.floor(day / 5) + 1,
    d = day % 5;
  return (
    list.find(
      (x) =>
        x.fixed &&
        x.fixed.mode.includes(slice) &&
        x.fixed.persona.includes(persona) &&
        x.fixed.week === week &&
        x.fixed.day === d,
    ) ?? null
  );
}

/** Sicil Dosyası: oynama süresi, seri, karakter başına en iyiler ve özel kartlar, boss karnesi. */
export function recordStats(sv: SaveData, r: RunResult, pay: Pay) {
  const st = (sv.stats ??= emptyStats());
  st.secs += Math.round(r.secs ?? 0);
  st.streak = r.win ? st.streak + 1 : 0;
  st.bestStreak = Math.max(st.bestStreak, st.streak);
  if (r.persona) {
    const ps = (st.per[r.persona] ??= { runs: 0, wins: 0, bestKills: 0, bestPay: 0, bestLv: 0, perks: {} });
    ps.runs++;
    if (r.win) ps.wins++;
    ps.bestKills = Math.max(ps.bestKills, r.kills);
    ps.bestPay = Math.max(ps.bestPay, pay.total);
    ps.bestLv = Math.max(ps.bestLv, r.level);
    for (const [id, n] of Object.entries(r.perks ?? {})) ps.perks[id] = (ps.perks[id] ?? 0) + n;
  }
  if (r.contract) (st.contract ??= {})[r.contract] = (st.contract[r.contract] ?? 0) + 1;
  for (const b of r.bosses ?? []) {
    const bs = (st.boss[b.type] ??= { kills: 0, best: 0 });
    bs.kills++;
    bs.best = bs.best ? Math.min(bs.best, Math.round(b.sec)) : Math.round(b.sec);
  }
}

/**
 * Günün sonucunu kayda işle. Kazanınca gün ilerler, twist'in ertesi gün etkisi (next) yazılır;
 * kaybedince Fesih sayılır, aynı gün tekrar. Dönen: hafta bitti mi (Cuma kazancı → hafta sonu dükkânı).
 */
export function applyDayEnd(sv: SaveData, r: RunResult, pay: Pay, twist: Twist | null): { weekEnd: boolean } {
  const friday = sv.day % 5 === 4;
  // diyalog seçimi primi (systems/choices.ts): payout'tan sonra burada; tutanak aynı `pay` nesnesini gösterir
  const cp = choicePay(sv.secim);
  if (cp.mul !== 1) {
    const before = Math.round((pay.base * pay.mult * cp.mul) / cp.angryMul);
    pay.mult *= cp.mul;
    pay.total = Math.round(pay.base * pay.mult);
    pay.why.push(...cp.why);
    // öfkeli boss satırına kazanç: "devrildi, prim ×1,5 (+₺X)"
    if (cp.angryMul !== 1) {
      const x = pay.total - before,
        i = cp.log.findIndex((l) => l.includes('→ devrildi'));
      if (i >= 0 && x > 0) cp.log[i] += ` (+₺${x})`;
    }
  }
  if (v2On()) {
    // Faz E: kalıcı hediye primi (Torpil), sonra ilişki değişikliği + eşik (docs/design/choices-v2.md §3)
    const rel0 = relOf(sv.rel),
      have = giftsOf(sv.gifts),
      gp = giftFx(activeGifts(rel0, have)).pay;
    if (gp !== 1) {
      pay.mult *= gp;
      pay.total = Math.round(pay.base * pay.mult);
      pay.why.push(`Torpil +%${Math.round((gp - 1) * 100)}`);
    }
    const d = sv.secim?.rel,
      rel1 = addRel(rel0, d),
      opened = unlockGifts(rel1, have);
    const log = [...cp.log];
    for (const a of AXES) {
      const dv = d?.[a];
      if (typeof dv === 'number' && Number.isFinite(dv) && dv !== 0)
        log.push(relLine(a, dv, rel1[a], opened));
    }
    // soğukluk (−3) kalıcı değil: eşiğe inince bir kez "YENİ" kartı, −2'ye çıkınca kendiliğinden kalkar
    const chill = Object.entries(CHOICES.v2?.gifts ?? {})
      .filter(([, g]) => g.cold && !g.off && rel0[g.axis] > g.at && rel1[g.axis] <= g.at)
      .map(([id]) => id);
    // iş arkadaşı ilişkisi (`rel.<persona>`, çay ocağı gelen geçen) aynı nesnede: eksenler yazılırken korunur (F4E)
    const keep = sv.rel && typeof sv.rel === 'object' ? sv.rel : {};
    sv.rel = { ...keep, ...rel1 };
    if (opened.length) sv.gifts = [...have, ...opened];
    if (opened.length || chill.length) sv.giftsNew = [...giftsOf(sv.giftsNew), ...opened, ...chill];
    if (log.length) pay.log = log;
  }
  // F6W gram altın: çarpanlardan sonra düz eklenir (toplama yazısındaki +₺ ile aynı), tutanakta kendi satırı
  const gl = liraOf(r.bullion),
    gLine = goldLine(r.bullion);
  if (gl > 0 && gLine) {
    pay.total += gl;
    pay.log = [...(pay.log ?? []), gLine];
  }
  sv.gold += pay.total;
  sv.earned += pay.total;
  sv.runs++;
  sv.kills += r.kills;
  sv.bestKills = Math.max(sv.bestKills ?? 0, r.kills);
  sv.bestPay = Math.max(sv.bestPay ?? 0, pay.total);
  recordStats(sv, r, pay);
  gradeDayEnd(sv, { win: r.win, friday, persona: r.persona, grade: r.grade }); // R20: rozet + sonraki not
  noteDayLog(sv, r, twist);
  sv.secim = null; // seçimler yalnız o gün (Cenk)
  sv.agenda = null;
  sv.curse = null;
  if (r.win) {
    sv.wins++;
    if (friday) sv.friWins = (sv.friWins ?? 0) + 1;
    sv.next = r.gmLeft ? 'mudur' : (twist?.next ?? null);
    sv.lastTwist = twist?.id ?? null;
    sv.day++;
  } else {
    sv.fesih++;
    sv.next = null;
  }
  return { weekEnd: r.win && friday };
}

/**
 * Gün Defteri (ADR 0021; `lines/day-log.ts`): oynanan takvimin bugünkü kaydı, seçimler silinmeden ve gün ilerlemeden
 * önce. Yalnız `applyDayEnd` çağırır: Vaka, Fazla Mesai ve yarıda bırakılan mesai deftere yazmaz.
 */
function noteDayLog(sv: SaveData, r: RunResult, twist: Twist | null) {
  if (!sv.lines) return;
  const scope = scopeOf(sv);
  noteDay(
    (sv.lines.days ??= {}),
    {
      scope,
      tour: scope === 'story' ? tourNo(sv) : 0,
      day: sv.day,
      persona: r.persona ?? 'pinar',
      win: r.win,
      killer: r.killer || 'zombie',
      met: r.met,
      beat: r.bosses?.map((b) => b.type),
      secim: sv.secim,
      curse: r.curse ?? sv.curse ?? null,
      agenda: r.agenda ?? sv.agenda ?? null,
      twist: twist?.id ?? null,
      flags: choiceFlags(sv.secim),
    },
    FLAG_RULES,
  );
}

/**
 * Mesai sonu ekranının ana metni. Kazanınca yarının kuralı + twist etkisi. Kaybedince ölüm sebebi (`LOSE[killer]`) +
 * kapanış satırları (T28b: `systems/fired.ts closeLines`, çağıran seçer ve geçmişe yazar), her biri ayrı paragraf;
 * kapanış yoksa yalnız ölüm sebebi.
 */
export function overText(
  sv: SaveData,
  win: boolean,
  weekEnd: boolean,
  twist: Twist | null,
  killer: string,
  close: readonly string[] = [],
): string {
  if (!win) return [LOSE[killer] ?? LOSE.zombie, ...close.filter((l) => l?.trim())].join('\n\n');
  const d = sv.day % 5;
  const head = weekEnd
    ? 'Haftayı bitirdin. Hafta sonu seni bekliyor; Pazartesi de seni bekliyor, ama daha sabırlı.'
    : `Yarın: ${DAYS[d].toLocaleUpperCase('tr')}. ${DAYRULE[d].rule}`;
  return head + (twist?.eff ? ' ' + twist.eff : '');
}

/**
 * Mesai hızı (F6B: tek tempo; F5X Cenk 2026-12-10 tempo seçimi kalktı, tam mesai silindi). Oyun saati hep 900 sn
 * (09:00–18:00, olaylar ve boss'lar aynı saatte); gerçek süre `scale` ile kısalır, aynı ilerleme için XP artar, boss canı
 * ve düşman dalgasının büyümesi azalır. Sayılar `balance.json` pace.quick (scale, xp, bossHp, waveDiv, pay, ultiFill);
 * burada yalnız başlık seçicisi etiketi.
 */
export const PACE = Object.assign(BAL.pace.quick, { label: 'Survivor', min: '5–6' } as const);

/**
 * Başlıktaki seçici: Survivor · Fazla Mesai (mod menüsü kapalıyken). Kayıtta mod `prefs.mode` ('survivor' | 'overtime').
 */
export type RunMode = 'quick' | 'ot';
/** Kayıtlı mod → seçicinin segmenti. Fazla Mesai yalnız açıkken; değilse Survivor. Saf: birim testi meta.test.ts. */
export function modeOf(raw: string | null, otOn: boolean): RunMode {
  return (raw === 'overtime' || raw === 'ot') && otOn ? 'ot' : 'quick';
}

export const MetaSettings = {
  /** Başlıkta seçili mod (`prefs.mode`, eski `of_mode`). */
  mode(otOn: boolean): RunMode {
    return modeOf(Save.prefs.mode, otOn);
  },
  setMode(m: RunMode) {
    Save.prefs.mode = m === 'ot' ? 'overtime' : 'survivor';
    Save.write();
  },
  /** En uzun dayanılan oyun saati (sn; kayıtta `best`, eski `of_best`). Güncellenirse yeni değeri döner. */
  best(t: number): number {
    const b = Math.max(+Save.best || 0, Math.min(t, T_END));
    Save.best = b;
    Save.write();
    return b;
  },
};
