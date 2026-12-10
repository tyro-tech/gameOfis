/**
 * Playtest kaydı (T23): Cenk oynarken mesai verisini yalnız bu cihazda tutar; bot profilleriyle karşılaştırmak için
 * (`tools/playtest-compare.mjs`). Hiçbir yere gönderilmez, kişisel veri yok (persona, mod, gün, sayılar).
 *
 * - Açma: `of_ptlog = '1'` (Ayarlar başlığına 5 dokunuş ya da `?log`; `?log=0` kapatır). Varsayılan kapalı.
 *   Test modunda (`?test` / `?silent`) hep kapalı; headless test yalnız sahne verisi `ptlog: true` ile zorlar.
 * - Mesai içinde yalnız sayaç (`tick` adım başı birkaç karşılaştırma; düşman sayımı 1 sn'de bir). Ağır iş (ölçü
 *   hesabı, JSON, localStorage) mesai bitince bir kez (`finish`).
 * - Kayıt halka tampon: en çok son `PT_KEEP` mesai (`of_ptlog_runs`).
 * - Ölçüler `systems/playtest-metrics.ts` ile (bot ile aynı kod); ham koşu (`run`) bot DUMP satırının biçiminde.
 */
import {
  hourKey,
  measure,
  med,
  type BossRec,
  type HourRec,
  type Metrics,
  type PromoRec,
  type RunRec,
  type Tempo,
} from './playtest-metrics';

export const PT_FLAG = 'of_ptlog',
  PT_RUNS = 'of_ptlog_runs',
  PT_KEEP = 50,
  PT_KIND = 'ofis-playtest',
  PT_V = 1;

export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem?(k: string): void;
}

/** URL'deki `?log` bayrağı: '1' aç, '0' kapat, yoksa null. */
export function logParam(search: string): '1' | '0' | null {
  const v = new URLSearchParams(search).get('log');
  if (v === null) return null;
  return v === '0' || v === 'off' ? '0' : '1';
}
export const isTestMode = (search: string) => /[?&](test|silent)\b/.test(search);

/**
 * Kayıt açık mı. `?log` kayda yazılır (bir kez açmak yeter; `?log=0` kapatır). Test modunda (`?test`/`?silent`) hep
 * kapalı ve kayda dokunulmaz.
 */
export function ptEnabled(search: string, kv: KV | null): boolean {
  if (isTestMode(search)) return false;
  const q = logParam(search);
  if (q) {
    if (kv) ptSetFlag(kv, q === '1');
    return q === '1';
  }
  try {
    return kv?.getItem(PT_FLAG) === '1';
  } catch {
    return false;
  }
}
export function ptSetFlag(kv: KV, on: boolean) {
  try {
    kv.setItem(PT_FLAG, on ? '1' : '0');
  } catch {
    /* özel mod */
  }
}
export function ptFlag(kv: KV | null) {
  try {
    return kv?.getItem(PT_FLAG) === '1';
  } catch {
    return false;
  }
}

/** Sahnenin kaydın okuduğu alanları (GameScene yapısal olarak sağlar; testte sahte nesne). */
export interface PtGame {
  t: number;
  rt: number;
  persona: string;
  choosing: boolean;
  pendingLv: number;
  lvlReady: number;
  p: { hp: number; maxHp: number; level: number; kills: number };
  en: readonly { dead?: boolean; boss?: boolean }[];
  bosses: readonly {
    type: string;
    dead?: boolean;
    seg?: boolean;
    left?: boolean;
    hp: number;
    maxhp: number;
  }[];
  bossLog: readonly { type: string; sec: number }[];
  ultiBar: { readonly ready: boolean; used: number } | null;
  ot: { run: { hour: number; clockMin(): number }; entry: string } | null;
  /** R21 Günün Vakası (varsa) */
  daily?: unknown;
}

/** koşu kipi (F6B: tam mesai 'tam' silindi; eski kayıtta kalan 'tam' satırı ham adıyla görünür) */
export type PtMode = 'kisa' | 'ot' | 'vaka';
export type PtResult = 'win' | 'dead' | 'quit' | 'won' | 'home' | 'dawn';
/** Koşu başı bağlam (kayıttan: gün, hafta; kişisel veri yok) */
export interface PtMeta {
  day: number;
  week: number;
  dayIdx: number;
  agenda?: string | null;
  curse?: string | null;
  grade?: number;
  contract?: string | null;
}
export interface PtCard {
  /** oyun saati (t; 0 = 09:00) */
  t: number;
  kind: string;
  id: string;
  br?: string;
}
/** Kayıttaki bir mesai */
export interface PtEntry {
  /** bitiş zamanı (ISO, dakika) */
  at: string;
  persona: string;
  mode: PtMode;
  /** Fazla Mesai girişi: başlıktan ya da 18:00 "Kal" */
  entry?: string;
  day: number;
  week: number;
  dayIdx: number;
  agenda?: string | null;
  curse?: string | null;
  grade?: number;
  contract?: string | null;
  result: PtResult;
  sv: number;
  kills: number;
  /** simülasyon sn (kart ekranı, mola hariç) */
  secs: number;
  cards: PtCard[];
  /** ilk evrimin oyun saati (t), yoksa null */
  evoAt: number | null;
  ulti: { used: number; fills: number[] } | null;
  /** ham koşu (bot DUMP biçimi): ölçüler bundan yeniden hesaplanabilir */
  run: RunRec;
  /** bitişte hesaplanan ölçüler (`measure([run])`) */
  m: Metrics;
}
export interface PtExport {
  kind: typeof PT_KIND;
  v: number;
  exported: string;
  runs: PtEntry[];
}

export const tempoOf = (mode: PtMode): Tempo => (mode === 'ot' ? 'ot' : 'quick');
export const modeOf = (g: Pick<PtGame, 'ot' | 'daily'>): PtMode => (g.ot ? 'ot' : g.daily ? 'vaka' : 'kisa');

/** yerel saatle "YYYY-MM-DDTHH:MM" (oyuncunun gününe göre; saat dilimi yazılmaz) */
export const localStamp = (d: Date) => {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`;
};
const r2 = (x: number) => Math.round(x * 100) / 100;
const r1 = (x: number) => Math.round(x * 10) / 10;

/**
 * Bir mesainin sayaçları. `tick` her simülasyon adımının başında (dt ham adım), `promoted` her terfi ekranı
 * kapanınca, `pick` her kart seçiminde, `hurt` damagePlayer kaynağıyla. `finish` girdiyi kurar.
 */
export class PtRecorder {
  mode: PtMode = 'kisa';
  entry: string | undefined;
  done = false;
  private simT = 0;
  private hr: Record<string, HourRec> = {};
  private cur: HourRec | null = null;
  private curH = -1;
  private promo: PromoRec[] = [];
  private waited = false;
  private lastHp = 0;
  private hurtSum = 0;
  /** hayatta kalma aracının emdiği hasar (can; kalkan, tutanak) */
  private absSum = 0;
  private minHp = 1;
  private nextSample = 0;
  private src: Record<string, number> = {};
  private ulWas = false;
  private ulFrom = 0;
  private ulFill: { s: number; h: number }[] = [];
  private seenBoss = new Map<object, { type: string; h: number; logged: boolean }>();
  private bossLogN = 0;
  private ttk: BossRec[] = [];
  private cards: PtCard[] = [];
  private evoAt: number | null = null;

  private meta: PtMeta;
  constructor(meta: PtMeta, g: PtGame) {
    this.meta = meta;
    this.begin(g);
  }

  /** Sayaçları sıfırla (mesai başı ya da Fazla Mesai'ye geçiş). */
  begin(g: PtGame, entry?: string) {
    this.mode = modeOf(g);
    this.entry = entry;
    this.done = false;
    this.simT = 0;
    this.hr = {};
    this.cur = null;
    this.curH = -1;
    this.promo = [];
    this.waited = false;
    this.lastHp = g.p.hp;
    this.hurtSum = 0;
    this.absSum = 0;
    this.minHp = 1;
    this.nextSample = 0;
    this.src = {};
    this.ulWas = !!g.ultiBar?.ready;
    this.ulFrom = 0;
    this.ulFill = [];
    this.seenBoss = new Map();
    this.bossLogN = g.bossLog.length;
    this.ttk = [];
    this.cards = [];
    this.evoAt = null;
  }

  /** mesai başından beri simülasyon sn */
  get secs() {
    return this.simT;
  }

  private hour(g: PtGame) {
    return hourKey(g.t, g.ot ? g.ot.run.hour : null);
  }

  /** Adım başı (GameScene.step): yalnız sayaç. */
  tick(g: PtGame, dt: number) {
    if (this.done) return;
    const p = g.p,
      h = this.hour(g);
    if (h !== this.curH) {
      this.curH = h;
      this.cur = this.hr[h] ??= { n: 0, en: 0, minHp: 1, hurt: 0, promo: 0, lv: 0 };
    }
    const o = this.cur!;
    this.simT += dt;
    const fr = p.maxHp > 0 ? p.hp / p.maxHp : 0;
    if (fr < o.minHp) o.minHp = fr;
    if (fr < this.minHp) this.minHp = fr;
    o.lv = p.level;
    if (p.hp < this.lastHp) {
      o.hurt += this.lastHp - p.hp;
      this.hurtSum += this.lastHp - p.hp;
    }
    this.lastHp = p.hp;
    if (g.pendingLv > 0 && !g.choosing && g.rt < g.lvlReady) this.waited = true;
    if (this.simT >= this.nextSample) {
      // 1 sn'de bir: canlı sıradan düşman
      this.nextSample = this.simT + 1;
      let n = 0;
      for (const e of g.en) if (!e.dead && !e.boss) n++;
      o.n++;
      o.en += n;
    }
    const U = g.ultiBar;
    if (U) {
      const rd = U.ready;
      if (rd && !this.ulWas) this.ulFill.push({ s: r1(this.simT - this.ulFrom), h });
      if (!rd && this.ulWas) this.ulFrom = this.simT;
      this.ulWas = rd;
    }
    // boss: doğuş saati (ilk görüldüğü adım); devrilen G.bossLog'a düşer
    for (const b of g.bosses)
      if (!b.seg && !this.seenBoss.has(b)) this.seenBoss.set(b, { type: b.type, h, logged: false });
    if (g.bossLog.length > this.bossLogN) {
      for (let i = this.bossLogN; i < g.bossLog.length; i++) {
        const x = g.bossLog[i];
        let bh: number | null = null;
        for (const s of this.seenBoss.values())
          if (s.type === x.type && !s.logged) {
            s.logged = true;
            bh = s.h;
            break;
          }
        this.ttk.push({ type: x.type, sec: r1(x.sec), h: bh, t: Math.round(g.t) });
      }
      this.bossLogN = g.bossLog.length;
    }
  }

  /** Terfi ekranı kapandı (GameScene 'chosen'): ekranın açıldığı an (dünya donuktu: aynı sn). */
  promoted(g: PtGame) {
    if (this.done) return;
    this.promo.push({ rt: r2(this.simT), h: this.hour(g), lv: g.p.level, w: this.waited });
    this.waited = false;
    const h = this.hr[this.hour(g)];
    if (h) h.promo++;
  }

  /** Kart seçildi (GameScene.choose). */
  pick(g: PtGame, o: { kind: string; id?: string; br?: string; amt?: number }) {
    if (this.done) return;
    const id = o.id ?? (o.amt != null ? String(o.amt) : '?');
    const c: PtCard = { t: Math.round(g.t), kind: o.kind, id };
    if (o.br) c.br = o.br;
    this.cards.push(c);
    if (o.kind === 'evo' && this.evoAt === null) this.evoAt = Math.round(g.t);
  }

  /** damagePlayer (kaynaklı hasar): can oranı olarak */
  hurt(src: string | undefined, amt: number, maxHp: number) {
    if (this.done || !(amt > 0) || !(maxHp > 0)) return;
    const k = src ?? '?';
    this.src[k] = (this.src[k] ?? 0) + amt / maxHp;
  }

  /** Hayatta kalma aracı hasar emdi (systems/survival.ts; can birimi, dtk sonrası). */
  absorbed(amt: number) {
    if (this.done || !(amt > 0)) return;
    this.absSum += amt;
  }

  /** Mesai bitti: girdi (ağır iş burada, bir kez). */
  finish(g: PtGame, result: PtResult, now: Date): PtEntry | null {
    if (this.done) return null;
    this.done = true;
    const p = g.p,
      win = result === 'win' || result === 'won' || result === 'home' || result === 'dawn';
    const bossLeft: { type: string; h: number | null }[] = [],
      bossGone: { type: string; h: number | null }[] = [];
    for (const b of g.bosses) {
      if (b.seg || b.dead) continue;
      const s = this.seenBoss.get(b);
      (b.left ? bossGone : bossLeft).push({ type: b.type, h: s?.h ?? null });
    }
    const src: Record<string, number> = {};
    for (const [k, v] of Object.entries(this.src)) src[k] = r2(v);
    for (const h of Object.values(this.hr)) {
      h.minHp = r2(h.minHp);
      h.hurt = r1(h.hurt);
    }
    const run: RunRec = {
      win: this.mode === 'ot' ? result !== 'dead' && result !== 'quit' : win,
      stuck: result === 'quit',
      t: Math.round(g.t),
      lv: p.level,
      maxHp: Math.round(p.maxHp),
      hurt: Math.round(this.hurtSum),
      absorbed: Math.round(this.absSum),
      persona: g.persona,
      promo: this.promo,
      hr: this.hr,
      ttk: this.ttk,
      bossLeft,
      bossGone,
      src,
      ulFill: this.ulFill,
      ...(g.ot ? { ot: { min: g.ot.run.clockMin() } } : {}),
    };
    const e: PtEntry = {
      at: localStamp(now),
      persona: g.persona,
      mode: this.mode,
      ...(this.entry ? { entry: this.entry } : {}),
      ...this.meta,
      result,
      sv: p.level,
      kills: p.kills,
      secs: Math.round(this.simT),
      cards: this.cards,
      evoAt: this.evoAt,
      ulti: g.ultiBar ? { used: g.ultiBar.used, fills: this.ulFill.map((x) => x.s) } : null,
      run,
      m: {},
    };
    e.m = measure([run], tempoOf(this.mode));
    e.m.minHp = r2(this.minHp);
    // aracın emdiği pay (emilen ÷ gelen); aracı olmayan personada 0
    const inc = this.absSum + this.hurtSum;
    e.m.absorb = inc > 0 ? r2(this.absSum / inc) : 0;
    return e;
  }
}

// ---------- kayıt (halka tampon) ----------

export function loadRuns(kv: KV | null): PtEntry[] {
  try {
    const a = JSON.parse(kv?.getItem(PT_RUNS) ?? '[]') as unknown;
    return Array.isArray(a) ? (a.filter((x) => x && typeof x === 'object') as PtEntry[]) : [];
  } catch {
    return [];
  }
}
/** Sona ekle, en çok `keep` (en eskiler düşer). Kota dolarsa en eskileri atarak yeniden dener. */
export function pushRun(kv: KV, e: PtEntry, keep = PT_KEEP): PtEntry[] {
  let runs = [...loadRuns(kv), e].slice(-keep);
  while (runs.length)
    try {
      kv.setItem(PT_RUNS, JSON.stringify(runs));
      return runs;
    } catch {
      runs = runs.slice(Math.ceil(runs.length / 4)); // kota: dörtte birini at
    }
  return runs;
}
export function clearRuns(kv: KV) {
  try {
    kv.removeItem?.(PT_RUNS);
  } catch {
    /* yok */
  }
}
/** Dışa aktarma (panoya / dosyaya): sürümlü zarf */
export function exportText(kv: KV | null, now: Date): string {
  const out: PtExport = { kind: PT_KIND, v: PT_V, exported: now.toISOString(), runs: loadRuns(kv) };
  return JSON.stringify(out);
}
export const exportName = (now: Date) => `ofis-playtest-${localStamp(now).slice(0, 10)}.json`;

// ---------- özet tablo (Ayarlar → Playtest kaydı) ----------

const MODE_TXT: Record<PtMode, string> = { kisa: 'kısa', ot: 'FM', vaka: 'vaka' };
const RES_TXT: Record<PtResult, string> = {
  win: 'kazandı',
  dead: 'kaybetti',
  quit: 'bıraktı',
  won: '24:00',
  home: 'eve',
  dawn: 'sabah',
};
const DAY_TXT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'];
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d) : '–');

/** Özet satırı: tarih, persona, mod, gün, sonuç, sv, terfi aralığı (ös medyan), boss süresi medyanı, en düşük can, ulti */
export function summaryRow(e: PtEntry): string[] {
  const ttk = med((e.run?.ttk ?? []).map((b) => b.sec));
  const at = typeof e.at === 'string' ? `${e.at.slice(8, 10)}.${e.at.slice(5, 7)}` : '–';
  return [
    at,
    String(e.persona ?? '?').slice(0, 6),
    MODE_TXT[e.mode] ?? String(e.mode),
    `H${e.week ?? '?'} ${DAY_TXT[e.dayIdx] ?? '?'}`,
    RES_TXT[e.result] ?? String(e.result),
    String(e.sv ?? '–'),
    num(e.m?.gapPmMed),
    num(ttk),
    num(e.m?.minHp, 2),
    e.ulti ? String(e.ulti.used) : '–',
  ];
}
export const SUMMARY_HEAD = ['Tarih', 'Kişi', 'Mod', 'Gün', 'Sonuç', 'sv', 'Terfi', 'Boss', 'Can', 'Ulti'];
/** Son `n` mesai, yeniden eskiye */
export const summaryRows = (runs: PtEntry[], n = 10) => runs.slice(-n).reverse().map(summaryRow);
