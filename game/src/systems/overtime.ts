import { OVERTIME, type OvertimeTune } from '../data';
import MODES_ from '../data/modes.json';
import { MODES, type ModeId } from './mode';
import { CURSES, NO_FX, curseOf, mergeFx, type DayFx } from './agenda';
import type { Rng } from './rng';
import type { SaveData } from './save';

/**
 * Fazla Mesai modu (docs/design/overtime-mode.md): 18:00 → 24:00, 6 "saat". Her saat bir iş yükü (Q düşman) +
 * kapanış boss'u; saat duvar saati değil ilerlemedir. 24:00'te final (Yönetim Kurulu) ölünce mod BİTER (sonsuz yok).
 * Saf modül: Phaser yok, Math.random yok (overtime.test.ts). GameScene kancaları: startOvertime / otStep / otContinue /
 * otHome / otFinish; UIScene kartları ui/overtime-ui.ts. Cenk 2026-12-18: ayrı mod değil, 18:00 "Kal?" uzantısı
 * (`stayRuleOf`); 'title' girişi yalnız motor/bot yolu (lobide ve başlıkta düğmesi yok).
 */
export const OT = OVERTIME;
export type OtEntry = 'title' | 'stay';
export type OtPhase = 'intro' | 'horde' | 'boss' | 'calm' | 'breather' | 'won' | 'dead' | 'home' | 'dawn';
/** won: 24:00'te eve gitti · home: nefeste eve gitti · dead: fesih (prim %50) · dawn: 09:00'a dayandı (Sabahçı) */
export type OtEnd = 'won' | 'dead' | 'home' | 'dawn';

/**
 * Telefon FPS tavanları (§8; kabul ölçütü 11: tek yer). Cihazda tutmazsa ilk kısılan `wave` 160 → 130, sonra parçacık.
 * wave: normal doğuş tavanı · en: boss çağrıları dahil mutlak tavan · bullets: düşman mermisi (fazlası doğmaz) ·
 * gems: yerde XP kâğıdı (üstü en yakınla birleşir) · dmgNum: canlı düşman bunun üstündeyken hasar sayısı yok ·
 * fxHalfFrom: bu saatten itibaren ölüm parçacığı bütçesi %50.
 */
export const OT_CAP = { wave: 160, en: 190, bullets: 80, gems: 150, dmgNum: 120, fxHalfFrom: 4 } as const;

/** 18:00'den dakika → "HH:MM" (360 → "24:00"). */
export function clockText(min: number, night = false) {
  const v = Number.isFinite(min) ? Math.max(0, Math.floor(min)) : 0,
    // 24:00'e kadar "24:00" yazılır; Sabahla'da (night ya da 24:00 sonrası) gece yarısından sonra 00:00, 01:00…
    m = 18 * 60 + (night || v > 360 ? v : Math.min(360, v)),
    h = night || v > 360 ? Math.floor(m / 60) % 24 : Math.floor(m / 60);
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Saat h'nin iş yükü (h 1..6). */
export const hourQ = (h: number, t: OvertimeTune = OT.tune) =>
  h >= t.dawn.finalHour
    ? 0 // 09:00: yalnız CEO
    : Math.round(t.q1.quick * (1 + t.qStep * (h - 1)) * hard(h, t));
/** 05:40 sonrası sert dalgalar: `dawn.hardFrom` saatinden itibaren ek çarpan */
const hard = (h: number, t: OvertimeTune) => (h >= t.dawn.hardFrom ? t.dawn.hardMul : 1);

/** Düşman gücü (sayı değil güç artar): can, hız (tavanlı), temas hasarı. */
export function enemyMul(h: number, t: OvertimeTune = OT.tune) {
  const k = Math.max(0, h - 1);
  return {
    hp: (1 + t.hpStep * k) * hard(h, t),
    spd: 1 + Math.min(t.spdCap, t.spdStep * k),
    dmg: 1 + t.dmgStep * k,
  };
}
/** Boss canı ve saldırı hasarı çarpanı (ana gün canının üstüne). */
export function bossMul(h: number, t: OvertimeTune = OT.tune) {
  const k = Math.max(0, h - 1);
  return { hp: (1 + t.bossHpStep * k) * hard(h, t), dmg: 1 + t.bossDmgStep * k };
}
/** Boss saldırı hasarı: saat adımı × saatin boss'una göre ek çarpan (`bossDmgBy`, T11). */
export const bossDmgOf = (h: number, type: string | null | undefined, t: OvertimeTune = OT.tune) =>
  bossMul(h, t).dmg * ((type && t.bossDmgBy?.[type]) || 1);
/** Fazla Mesai'ye özel persona alınan hasar çarpanı (`dtkBy`, T11). */
export const otDtk = (persona: string, t: OvertimeTune = OT.tune) => t.dtkBy?.[persona] || 1;
/**
 * Boss hızlanması (`bossRush`, T7): hız × (1 + mul), tavan max(şimdiki hız, oyuncu hızı × over). Tavan her adımda
 * yeniden ölçülür: oyuncu sonradan hızlansa da boss sonunda yetişir. Bozuk girdi (NaN, ≤ 0) hızı bozmaz.
 */
export function rushSpd(spd: number, pSpd: number, t: OvertimeTune = OT.tune) {
  const s = Number.isFinite(spd) && spd > 0 ? spd : 0,
    p = Number.isFinite(pSpd) && pSpd > 0 ? pSpd : 0,
    cap = Math.max(s, p * t.bossRush.over),
    up = Math.max(s, 1) * (1 + t.bossRush.mul);
  return Math.min(up, cap) || s;
}
/** Karanlık düzeyi: saat 1 → dark[0], saat 6 → dark[1] (doğrusal). */
export function darkLevel(h: number, t: OvertimeTune = OT.tune) {
  const [a, b] = t.dark;
  return a + ((b - a) * (Math.min(t.hours, Math.max(1, h)) - 1)) / Math.max(1, t.hours - 1);
}

/** Puan: tamamlanan saat × 1000·h + öldürme + temiz boss bonusu; toplam × 1,10^lanet. */
export function otScore(
  r: { hoursDone: number; kills: number; clean: number; curses: number },
  t: OvertimeTune = OT.tune,
) {
  let s = r.kills * t.score.kill + r.clean * t.score.clean;
  for (let h = 1; h <= r.hoursDone; h++) s += t.score.hour * h;
  return Math.round(s * Math.pow(t.score.curse, r.curses));
}

/** Kayıttaki fazla mesai alanı (eski kayıtta yok). */
export interface OtSave {
  /** kilit: 1. hafta Cuma kazanıldı */
  open: boolean;
  /** ilk giriş ipucu görüldü (oyun içi kural kartı; ilk koşu bitince yazılır) */
  seen: boolean;
  /** 12+ uyarısı onaylandı (Cenk 2026-12-02: yalnız ilk girişte; 2026-12-18'den beri ilk "Kal?" kartında) */
  warned?: boolean;
  /** genel rekor: ulaşılan dakika (18:00'den), puan, persona */
  best: { min: number; score: number; persona: string } | null;
  per: Record<string, { min: number; score: number }>;
  /** 09:00'a dayanma sayısı (Sabahçı rozeti) ve persona başına */
  dawn?: number;
  dawnPer?: Record<string, number>;
  /** haftalık prim tavanı: hafta no ve o hafta ödenen */
  week: number;
  paid: number;
  /** fazla mesaiden ödenen toplam (ortalama günlük prim hesabından düşülür) */
  total: number;
  runs: number;
}
export const emptyOt = (): OtSave => ({
  open: false,
  seen: false,
  best: null,
  per: {},
  week: 0,
  paid: 0,
  total: 0,
  runs: 0,
});
export const otOf = (sv: SaveData): OtSave => (sv.ot = { ...emptyOt(), ...(sv.ot ?? {}) });

/**
 * Başlıkta Fazla Mesai seçilebilir mi. Cenk 2026-12-02: herkese baştan açık (`overtime.json` `openForAll`); bayrak
 * kapalıysa eski kilit: kayıtta bayrak ya da en az bir Cuma kazanılmış (1. hafta Cuma'sı ilk Cuma'dır).
 * Gün sonu "Kal?" kartı da aynı kapıyı kullanır (`stayOk`).
 */
export const otUnlocked = (sv: SaveData, data: { openForAll?: boolean } = OT) =>
  !!data.openForAll || !!sv.ot?.open || (sv.friWins ?? 0) >= 1;
/**
 * Gün sonu "Kal?" kartı çıkar mı (saf; overtime-fx.ts stayOffer sahneden doldurur). Cenk 2026-12-02: `openForAll`
 * açıkken her kazanılan günde; kapalıyken eski kilit (Cuma kazancı, `otUnlocked`). Hiçbir zaman: kaybedilen gün,
 * 3. hafta finali, hikâyedeki GM fazla mesaisi, eğitim/yolculuk, zaten fazla mesaide, Vaka (R21 `daily`).
 */
export interface StayCtx {
  win: boolean;
  finale: boolean;
  gmStory: boolean;
  tutorial: boolean;
  inOt: boolean;
  /** Vaka (günlük meydan okuma, R21): o kol GameScene'e `daily` alanını ekleyince stayOffer bunu doldurur */
  daily?: boolean;
  /** modun verisinde Kal yok (`stayRuleOf` null) */
  off?: boolean;
}
export const stayOk = (c: StayCtx, sv: SaveData, data: { openForAll?: boolean } = OT) =>
  c.win && !c.finale && !c.gmStory && !c.tutorial && !c.inOt && !c.daily && !c.off && otUnlocked(sv, data);

/**
 * 18:00 "Kal?" uzantısı profili (Cenk 2026-12-18; `modes.json stayRules`, mod `stay` alanı). Fazla Mesai ayrı mod değil:
 * Hikâye (`day`: 6 saat, 24:00 kararı, akşam akışı) ve Survivor Mülakat Günü (`iv`: 3 saat, son saatin boss'u düşünce
 * Sizi Ararız) uzantısı. `ivOnly` profil Mülakat dışı run'da (takvimli gün `?iv=0`) `else` profiline döner.
 */
export interface StayRule {
  /** fazla mesai saat sayısı (18:00 + hours) */
  hours: number;
  /** son saatten sonra: `evening` 24:00 kararı + akşam akışı, `sizi` Sizi Ararız + karne */
  end: 'evening' | 'sizi';
}
type StayRaw = (StayRule & { ivOnly?: boolean; else?: string }) | null;
export function stayRuleOf(
  cfg: { mode: ModeId; iv?: boolean },
  rules: Record<string, StayRaw> = MODES_.stayRules as unknown as Record<string, StayRaw>,
): StayRule | null {
  let r = rules[MODES[cfg.mode]?.stay ?? 'none'] ?? null;
  if (r?.ivOnly && !cfg.iv) r = rules[r.else ?? 'none'] ?? null;
  return r && r.hours >= 1
    ? { hours: Math.floor(r.hours), end: r.end === 'sizi' ? 'sizi' : 'evening' }
    : null;
}
/** Kal ile başlayan koşunun ayarı: saat sayısı profilden (aynı sayıysa ayar nesnesi aynen). */
export const stayTune = (rule: StayRule | null, t: OvertimeTune = OT.tune): OvertimeTune =>
  rule && rule.hours !== t.hours ? { ...t, hours: rule.hours } : t;
/** İlk "Kal?" kartında 12+ uyarısı gerekir mi: yalnız ilk sefer (onaylanana kadar; eskiden başlık girişindeydi). */
export const needsOtWarning = (sv: SaveData) => !sv.ot?.warned;
/** 12+ uyarısı onaylandı (ilk "Kal"). */
export const markOtWarned = (sv: SaveData) => {
  otOf(sv).warned = true;
};
/** Gün sonu (applyDayEnd'den sonra): Cuma kazanıldıysa bayrağı yaz. Yeni açıldıysa true. */
export function markOtUnlock(sv: SaveData): boolean {
  if (sv.ot?.open || (sv.friWins ?? 0) < 1) return false;
  otOf(sv).open = true;
  return true;
}

/** Rekor: önce ulaşılan saat, eşitlikte puan. */
const better = (a: { min: number; score: number }, b: { min: number; score: number } | null | undefined) =>
  !b || a.min > b.min || (a.min === b.min && a.score > b.score);
/** Sonucu kayda işle: genel ve persona rekoru. */
export function recordOt(sv: SaveData, persona: string, min: number, score: number, dawn = false) {
  const o = otOf(sv),
    r = { min, score },
    newBest = better(r, o.best),
    newPer = better(r, o.per[persona]);
  o.runs++;
  if (dawn) {
    o.dawn = (o.dawn ?? 0) + 1;
    (o.dawnPer ??= {})[persona] = (o.dawnPer[persona] ?? 0) + 1;
  }
  if (newBest) o.best = { ...r, persona };
  if (newPer) o.per[persona] = r;
  return { newBest, newPer };
}

/**
 * Ortalama günlük prim: tüm kaydın mesai başı ortalaması (kayıtta haftalık geçmiş yok; tasarım "o haftanın"
 * diyor, yaklaşık), fazla mesai primi hariç. Hiç mesai yoksa `pay.fallbackDay`.
 */
export function avgDayPay(sv: SaveData, t: OvertimeTune = OT.tune) {
  const e = (sv.earned ?? 0) - (sv.ot?.total ?? 0);
  return sv.runs > 0 && e > 0 ? e / sv.runs : t.pay.fallbackDay;
}

/**
 * Prim (§5): tamamlanan saat × ortalama günlük prim × perHour × pace.pay; eve git/24:00 tam, ölüm × death.
 * Haftalık tavan = weekCap × ortalama günlük prim (çiftçilik ana ekonomiyi ezmesin). Kayda yazar, ödeneni döner.
 */
export function payOt(
  sv: SaveData,
  r: { hoursDone: number; how: OtEnd; pacePay: number; week: number },
  t: OvertimeTune = OT.tune,
) {
  const o = otOf(sv),
    avg = avgDayPay(sv, t);
  if (o.week !== r.week) {
    o.week = r.week;
    o.paid = 0;
  }
  const raw = r.hoursDone * avg * t.pay.perHour * r.pacePay * (r.how === 'dead' ? t.pay.death : 1),
    room = Math.max(0, avg * t.pay.weekCap - o.paid),
    v = Math.max(0, Math.round(Math.min(raw, room)));
  o.paid += v;
  o.total += v;
  sv.gold += v;
  sv.earned += v;
  return { v, capped: raw > room + 0.5 };
}

/** Nefes kartı lanet adayları: aktif olmayan, personaya uygun (not.persona) en çok 2 lanet; seed'li. */
export function curseOffer(active: readonly string[], persona: string, rng: Rng): string[] {
  const pool = CURSES.filter((c) => !active.includes(c.id) && !c.not?.persona?.includes(persona)).map(
    (c) => c.id,
  );
  const out: string[] = [];
  while (pool.length && out.length < 2) out.push(pool.splice(rng.int(pool.length), 1)[0]);
  return out;
}

/** Birden çok lanetin birleşik etkisi (çarpanlar çarpılır, Çaysız varsa regen0). */
export function mergeCurses(ids: readonly string[]): DayFx {
  const o: DayFx = { ...NO_FX, ew: {}, boss: {} };
  for (const id of ids) {
    const f = mergeFx(null, curseOf(id));
    for (const k of ['espd', 'ehp', 'spawn', 'heal', 'hp', 'area', 'xp'] as const) o[k] *= f[k];
    if (f.regen0) o.regen0 = true;
    for (const [k, v] of Object.entries(f.ew)) o.ew[k] = (o.ew[k] ?? 1) * v;
  }
  return o;
}

/**
 * Onaylı satır havuzu; `approved:false` ya da anahtar yoksa null (kabul ölçütü 13: oyun düşmez, yer tutucu yok,
 * çağıran nötr sistem metni kullanır ya da satırı atlar).
 */
export function otLines(key: string, data: { approved: boolean; lines: Record<string, string[]> } = OT) {
  if (!data.approved) return null;
  const L = data.lines[key]?.filter((s) => typeof s === 'string' && s.trim());
  return L?.length ? L : null;
}
/** Bir adımın sonucu: GameScene doğurur / duyurur. */
export interface OtStepOut {
  /** doğacak bütçe düşmanı sayısı; ilk `strong` tanesi güçlü tür */
  spawn: number;
  strong: number;
  /** "Mesai uzadı" takviyesi geldi */
  stall: boolean;
  /** boss evresinde "Mesai uzadı": boss hızlanır (`bossRush`; GameScene `rushSpd` uygular) */
  rush: boolean;
  /** boss girmeli */
  boss: boolean;
  /** nefes kartı açılmalı */
  breather: boolean;
  /** yeni saat başladı (bant) */
  hourStart: boolean;
}

/**
 * Bir fazla mesai koşusunun durumu. Saat döngüsü: intro (doğuşsuz) → horde (bütçe akar) → boss → calm (8 sn) →
 * breather (kart; dünya donuk) → sonraki saat. Saat 6'nın boss'u (final) ölünce `won`.
 */
export class OtRun {
  hour = 1;
  phase: OtPhase = 'intro';
  phaseT = 0;
  /** bu saatin iş yükü (takviyelerle büyür), doğan ve kapatılan bütçe düşmanı */
  q: number;
  spawned = 0;
  killed = 0;
  hordeT = 0;
  stallT = 0;
  /** koşu boyu takviye sayısı (bot raporu "takviye/koşu") */
  stalls = 0;
  /** bu saatin takviyeleri: `stallBoss`'a varınca boss girer (saat başı sıfır) */
  hourStalls = 0;
  /** bu boss'un hızlanma sayısı (boss girişinde sıfır) ve koşu boyu toplam (bot raporu) */
  bossRush = 0;
  rushes = 0;
  private rushT = 0;
  private spawnT = 0;
  private strongDue = 0;
  private announced = false;
  hoursDone = 0;
  /** hasar almadan kapatılan boss sayısı; bu saatin boss'unda hasar alındı mı */
  clean = 0;
  bossHurt = false;
  /** aktif lanetler (birikir, kalkmaz) */
  curses: string[] = [];
  /** ilk giriş ipucu kartı açık (dünya donuk) */
  card = false;
  constructor(
    readonly entry: OtEntry,
    readonly tune: OvertimeTune = OT.tune,
  ) {
    this.q = hourQ(1, tune);
  }
  /** dünya donuk mu (nefes kartı ya da ipucu kartı) */
  get hold() {
    return this.phase === 'breather' || this.card;
  }
  get over() {
    return this.phase === 'won' || this.phase === 'dead' || this.phase === 'home' || this.phase === 'dawn';
  }
  /** saatin boss'u; Sabahla'da sıra başa sarar (7. saat yine Hayro Şef) */
  get bossType() {
    const B = this.tune.bosses;
    if (this.last) return this.tune.dawn.finalBoss;
    return B[(this.hour - 1) % B.length] ?? 'gm';
  }
  /** 24:00 saati (ilk Yönetim Kurulu): düşünce "Eve git / Sabahla" kararı */
  get final() {
    return this.hour === this.tune.hours;
  }
  /** 09:00 (Sabahla'nın sonu): kapıdan CEO girer; yenilir ya da `dawn.hold` sn dayanılırsa mod biter */
  get last() {
    return this.hour >= this.tune.dawn.finalHour;
  }
  /** Sabahla seçildi mi / saat 24:00'ü geçti mi (HUD saati 00:00'dan sarar) */
  get night() {
    return this.hour > this.tune.hours;
  }
  /** iş yükü oranı 0–1 */
  load() {
    return this.q > 0 ? Math.min(1, this.killed / this.q) : 1;
  }
  /**
   * HUD saati (18:00'den dakika): iş yükü %0 → XX:00, %100 → XX:50; boss ayaktayken XX:50'de durur, boss ölünce
   * (XX+1):00. Final ölünce 24:00 (360); Sabahla'da artmaya devam eder (rekor = ulaşılan dakika).
   */
  clockMin() {
    const base = (this.hour - 1) * 60;
    if (this.phase === 'won') return this.hoursDone * 60;
    if (this.last) return base; // 09:00'da saat durur (GM)
    if (this.phase === 'calm' || this.phase === 'breather') return base + 60;
    if (this.phase === 'boss') return base + 50;
    if (this.over) return base + (this.hoursDone >= this.hour ? 60 : Math.floor(50 * this.load()));
    return base + Math.floor(50 * this.load());
  }
  /** Bu saatte güçlü tür payı (saat 1: 0, her saat +strongStep). */
  strongShare() {
    return this.tune.strongStep * (this.hour - 1);
  }
  private go(ph: OtPhase) {
    this.phase = ph;
    this.phaseT = 0;
  }
  /**
   * Adım. dt: dünya süresi (sn); alive: canlı bütçe düşmanı; room: normal doğuş tavanına kalan yer; mom: doğuş hızı
   * çarpanı (momentum, tavanlı).
   */
  step(dt: number, alive: number, room: number, mom = 1): OtStepOut {
    const out: OtStepOut = {
      spawn: 0,
      strong: 0,
      stall: false,
      rush: false,
      boss: false,
      breather: false,
      hourStart: false,
    };
    if (this.over || this.hold) return out;
    const t = this.tune;
    if (!(dt > 0)) dt = 0;
    this.phaseT += dt;
    if (this.phase === 'intro') {
      if (!this.announced) {
        this.announced = true;
        out.hourStart = true;
      }
      if (this.phaseT >= t.intro) this.go('horde');
      return out;
    }
    if (this.phase === 'horde') {
      this.hordeT += dt;
      // kaçarak oyalanma önlemi: eşik aşılınca her stallEvery sn'de 1 güçlü + (pack−1) normal, iş yüküne eklenir
      if (this.hordeT >= t.stallAfter.quick) {
        this.stallT -= dt;
        if (this.stallT <= 0) {
          this.stallT = t.stallEvery;
          this.stalls++;
          this.hourStalls++;
          this.q += t.stallPack;
          this.strongDue++;
          out.stall = true;
        }
      }
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.spawned < this.q) {
        const n = Math.max(
          0,
          Math.min(t.batch + t.batchStep * (this.hour - 1), this.q - this.spawned, Math.floor(room)),
        );
        out.spawn = n;
        out.strong = Math.min(n, this.strongDue);
        this.strongDue -= out.strong;
        this.spawned += n;
        this.spawnT = t.spawnEvery / Math.max(0.1, mom);
      }
      // bütçe bitti, kalan az: boss girer (kalanlar boss'la kalır). Kaçarak oyalanan: `stallBoss` takviyeden sonra
      // boss yine girer (saat sonsuz uzamaz)
      if ((this.spawned >= this.q && alive <= t.leftover) || this.hourStalls >= t.stallBoss) {
        this.go('boss');
        this.bossHurt = false;
        this.bossRush = 0;
        this.rushT = 0;
        out.boss = true;
      }
      return out;
    }
    // boss evresinde kaçma önlemi (T7): boss ayaktayken saat XX:50'de durur; `bossRush.after` sn'den sonra her
    // `every` sn'de boss hızlanır, kaçan oyuncuya yetişir (ya yener ya ölür; saat sonsuza dek durmaz). 09:00 hariç.
    if (this.phase === 'boss' && !this.last) {
      const R = t.bossRush;
      if (this.phaseT >= R.after.quick) {
        this.rushT -= dt;
        if (this.rushT <= 0) {
          this.rushT = R.every;
          this.bossRush++;
          this.rushes++;
          out.rush = true;
        }
      }
      return out;
    }
    if (this.phase === 'calm' && this.phaseT >= t.calm) {
      this.go('breather');
      out.breather = true;
    }
    return out;
  }
  /** Bütçe düşmanı kapatıldı. */
  onKill() {
    this.killed++;
  }
  /**
   * Saatin boss'u düştü (ya da sahneden çıktı): sakin evre → nefes kartı. 24:00 (ilk final) ise true döner: nefes
   * kartı "Eve git / Sabahla" kararıdır (Eve git → `end('won')`, Sabahla → `nextHour`; sonsuz döngü).
   */
  bossDown(clean = !this.bossHurt) {
    if (this.phase !== 'boss') return false;
    this.hoursDone = this.hour;
    if (clean) this.clean++;
    if (this.last) return false; // 09:00: çağıran end('dawn') der
    this.go('calm');
    return this.final;
  }
  /** Nefes kartı kapandı: (seçilen lanet eklenir) sonraki saat. */
  nextHour(curse?: string | null) {
    if (this.phase !== 'breather') return false;
    if (curse && !this.curses.includes(curse)) this.curses.push(curse);
    this.hour++;
    this.q = hourQ(this.hour, this.tune);
    this.spawned = this.killed = 0;
    this.hordeT = this.stallT = 0;
    this.hourStalls = 0; // önceki saatin takviyeleri bu saatin boss'unu erken çağırmaz
    this.spawnT = 0;
    this.strongDue = 0;
    this.announced = false;
    this.go('intro');
    return true;
  }
  end(how: OtEnd) {
    if (this.over) return false;
    this.phase = how;
    return true;
  }
}
