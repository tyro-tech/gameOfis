/**
 * Denge ölçüleri: bot (`tools/balance-gate.mjs`, `tools/playtest-compare.mjs`) ve oyuncu kaydı (`systems/playtest-log.ts`)
 * aynı koddan okur (T23). Girdi bir koşu listesi (`RunRec`, `balance.mjs` DUMP satırının alt kümesi), çıktı
 * `data/balance.json` `targets.metrics` adlarıyla ölçüler (gapPmMed, bossPmMed, minHpPm, hurtPm, floorPm, ultiFill…).
 * Saf, bağımlılıksız: Node araçları bu dosyayı doğrudan içe aktarır (tip silme), yalnız silinebilir TS sözdizimi.
 * Süreler simülasyon saniyesi (gerçek süre; kart ekranı ve mola sayılmaz). Saat anahtarı oyun saati (9..17;
 * Fazla Mesai'de 18 + saat).
 */

/** Terfi ekranı: açıldığı an (sn), saat anahtarı, sv; `w` taban (promo.gap) yüzünden bekledi mi */
export interface PromoRec {
  rt: number;
  h: number;
  lv: number;
  w?: boolean;
  /** T40 bilgi: açıldığında boss sahadaydı (serbest) */
  b?: boolean;
  /** T40: boss girişinden (doğuş ya da giriş kartı kapanışı) sonraki 5 sn içinde açıldı (olmamalı) */
  bi?: boolean;
}
/** Saat başı sayaç: örnek sayısı (1 sn'de bir), canlı sıradan düşman toplamı, en düşük can oranı, alınan hasar, terfi, sv */
export interface HourRec {
  n: number;
  en: number;
  minHp: number;
  hurt: number;
  promo: number;
  lv: number;
  /**
   * Hasar kaynağı dökümü (F2G; yalnız bot, `GameScene.hurtTap`): anahtar başına candan düşen (can, `hurt` ile aynı
   * birim, toplamı `hurt`). Anahtarlar: `touch`, `btouch:<boss>`, `atk:<boss>:<saldırı id>`, `kene`, `borc`, `?` …
   */
  by?: Record<string, number>;
}
/** Devrilen boss: doğuştan ölüme sn, doğuş saati anahtarı, ölüm anının oyun saati (t) */
export interface BossRec {
  type: string;
  sec: number;
  h?: number | null;
  t?: number;
}
export interface RunRec {
  win: boolean;
  stuck?: boolean;
  /** oyun saati (0 = 09:00, 900 = 18:00) */
  t: number;
  lv: number;
  maxHp: number;
  hurt: number;
  /** hayatta kalma aracının emdiği hasar (can; Pınar kalkan, Hüseyin tutanak), yoksa 0 / alan yok */
  absorbed?: number;
  persona?: string;
  promo?: PromoRec[];
  hr?: Record<string, HourRec>;
  ttk?: BossRec[];
  bossLeft?: { type?: string; h: number | null }[];
  bossGone?: { type?: string; h: number | null }[];
  /** damagePlayer kaynağı başına alınan hasar (maxHp oranı); temas bu sayaçta yok, toplamda (`hurt`) var */
  src?: Record<string, number>;
  /** ulti dolum süreleri (sn, ateşlemeden ya da mesai başından hazır olana) */
  ulFill?: { s: number; h: number }[];
  ot?: { min?: number } | null;
  /** Faz D: alınan evrim sayısı ve mesai sonu silah → sv (`balance.mjs` `evo`, `wl`) */
  evo?: number;
  wl?: Record<string, number>;
  /** T30g: seçilen her kartın anı (gerçek sn, mesai başından; zarf dahil) */
  pickT?: number[];
  /** T30g: ekrandaki (görüş kutusu) toplanmamış gem sayısı, run ortalaması */
  gem?: { scrMean: number };
}
/** ölçü kipi: mesai (`quick`; F6B tek tempo) ya da Fazla Mesai */
export type Tempo = 'quick' | 'ot';
export type Metrics = Record<string, number | string | null>;

/** Oyun saati dönemleri (dahil): sabah 09–11, öğle 12–14, öğleden sonra 15–17 */
export const PERIODS = { am: [9, 11], noon: [12, 14], pm: [15, 17] } as const;
export type Period = keyof typeof PERIODS;
export const inPeriod = (h: number, p: Period) => h >= PERIODS[p][0] && h <= PERIODS[p][1];
/** 17:55 (oyun t): bu saatten sonraki kayıp "geç kayıp" */
export const LATE_T = 800 + (55 / 60) * 100;

/** Saat anahtarı: mesaide oyun saati (9..17), Fazla Mesai'de 17 + saat (18, 19, …). */
export const hourKey = (t: number, otHour: number | null | undefined) =>
  otHour != null ? 17 + otHour : 9 + Math.min(8, Math.floor(Math.max(0, t) / 100));

const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
export const med = (xs: number[]) => (xs.length ? sorted(xs)[Math.floor(xs.length / 2)] : null);
export const quant = (xs: number[], k: number) =>
  xs.length ? sorted(xs)[Math.min(xs.length - 1, Math.floor(k * xs.length))] : null;
export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const min = (xs: number[]) => (xs.length ? Math.min(...xs) : null);
const nn = (xs: (number | null)[]) => xs.filter((x): x is number => x != null && Number.isFinite(x));

/** T39: iki ekran bu kadar gerçek sn'den yakınsa "ardışık ekran" (tek kapı kuralı: 0 olmalı). */
export const BURST_S = 3;

/**
 * T39 tek kapı kart temposu (docs/design/2026-12-12-parametric-progression.md §7): tüm seçim ekranları (terfi, ikramiye,
 * evrim, Fazla Mesai saat kartı; `promo[]` her ekranın açılışı, aynı ekrandaki 2/2 tek sayılır). Simülasyon ekranda
 * donar: açılış − önceki açılış = önceki kapanıştan bu yana oynanış. Ölçüler: `scr60` (ilk 60 sn ekran, medyan) ve
 * `scr60Max`, `scrRun` (koşu başı ekran, medyan), `scrGapMed` (ekranlar arası, medyan), `scrGapMin` (en kısa, tüm
 * koşular), `scrBurst` (≤ BURST_S sn arayla açılan ekran, toplam), `scrBoss` (T40 bilgi: boss sahadayken açılan, toplam; hedefsiz), `scrBossIntro` (T40 kural:
 * boss girişinden sonraki 5 sn içinde açılan, toplam; 0 olmalı).
 */
export function screenPace(R: RunRec[]): Metrics {
  const W = R.filter((r) => Array.isArray(r.promo));
  if (!W.length)
    return {
      scr60: null,
      scr60Max: null,
      scrRun: null,
      scrGapMed: null,
      scrGapMin: null,
      scrBurst: null,
      scrBoss: null,
      scrBossIntro: null,
    };
  const gaps: number[] = [],
    c60: number[] = [];
  let burst = 0,
    boss = 0,
    intro = 0;
  for (const r of W) {
    const ts = r.promo!.map((x) => x.rt);
    boss += r.promo!.filter((x) => x.b).length;
    intro += r.promo!.filter((x) => x.bi).length;
    c60.push(ts.filter((t) => t <= 60).length);
    for (let i = 1; i < ts.length; i++) {
      const g = ts[i] - ts[i - 1];
      gaps.push(g);
      if (g <= BURST_S) burst++;
    }
  }
  return {
    scr60: med(c60),
    scr60Max: Math.max(...c60),
    scrRun: med(W.map((r) => r.promo!.length)),
    scrGapMed: med(gaps),
    scrGapMin: min(gaps),
    scrBurst: burst,
    scrBoss: boss,
    scrBossIntro: intro,
  };
}

/**
 * Koşu listesinin ölçüleri (`balance-gate.mjs` satırı ya da oyuncunun koşuları). `spread`: persona başına kazanma
 * farkı (yalnız --full). Ölçü yoksa (veri yok) null.
 */
export function measure(R: RunRec[], tempo: Tempo, o: { spread?: boolean; maxLv?: number } = {}): Metrics {
  const m: Metrics = {};
  m.win = R.length ? R.filter((r) => r.win).length / R.length : null;
  m.sv = med(R.map((r) => r.lv));
  // Faz D (character-kits §5): mesai başı evrim (ortalama) ve son kademeye çıkmış silah sayısı (medyan); alan yoksa
  // null. Evrimleşen silah son kademe sayılır (§8): evrimde temel silah `wl`'den çıkar, evrim sv 1 kalır (havuza
  // girmez), yani tam silah = sv ≥ `maxLv` olanlar + alınan evrim sayısı (`evo`; evrim yalnız terfi kartından, ikisi
  // örtüşmez). `maxLv`: silah kademesi (`balance.json` promo.maxLv; T30g 3, eski 5)
  const maxLv = o.maxLv ?? 5;
  const withEvo = R.filter((r) => typeof r.evo === 'number');
  m.evoRun = mean(withEvo.map((r) => r.evo!));
  const withWl = R.filter((r) => r.wl && typeof r.wl === 'object');
  m.svMax = med(withWl.map((r) => Object.values(r.wl!).filter((v) => v >= maxLv).length + (r.evo ?? 0)));
  // T30g (belge §4): ilk 60 gerçek sn'de seçilen kart (medyan), mesai başına kart (medyan), ekrandaki gem (ortalama)
  const withPick = R.filter((r) => Array.isArray(r.pickT));
  m.pick60 = med(withPick.map((r) => r.pickT!.filter((t) => t <= 60).length));
  m.pick60Max = withPick.length
    ? Math.max(...withPick.map((r) => r.pickT!.filter((t) => t <= 60).length))
    : null;
  m.picks = med(withPick.map((r) => r.pickT!.length));
  m.gemScr = mean(nn(R.map((r) => r.gem?.scrMean ?? null)));
  Object.assign(m, screenPace(R));
  // terfi aralığı: ardışık terfi ekranları arası (sn), sonraki ekranın saatine göre (Fazla Mesai: tüm kart ekranları)
  const gaps: Record<Period | 'ot' | 'otLv', number[]> = { am: [], noon: [], pm: [], ot: [], otLv: [] };
  for (const r of R) {
    const ps = r.promo ?? [];
    // mesai: terfi (SV artan) ekranları arası; ikramiye (zarf, aynı SV) ekranı sayılmaz (T1, balance-spec §20: T6'dan
    // beri ikramiye ayrı ekran, araya girince "terfi aralığı" kart aralığına dönüşüyordu)
    let last = ps[0];
    for (let i = 1; i < ps.length; i++) {
      const g = ps[i].rt - ps[i - 1].rt,
        h = ps[i].h;
      if (tempo === 'ot') {
        if (h >= 19) gaps.ot.push(g); // 18:00 açılış paketi hariç
        // en kısa yalnız puan terfisinde (seviye artan ekran; F2E): saat sonu nefes kartının garanti terfisi tasarım
        if (h >= 19 && ps[i].lv !== ps[i - 1].lv) gaps.otLv.push(g);
      } else if (ps[i].lv !== last.lv) {
        for (const p of ['am', 'noon', 'pm'] as const) if (inPeriod(h, p)) gaps[p].push(ps[i].rt - last.rt);
        last = ps[i];
      }
    }
  }
  if (tempo === 'ot') {
    m.gapOt = med(gaps.ot);
    m.gapOtMin = min(gaps.otLv);
    m.otHour = med(nn(R.map((r) => r.ot?.min ?? null)));
    m.ultiFill = med(R.flatMap((r) => (r.ulFill ?? []).map((x) => x.s)));
    return m;
  }
  m.gapAmMed = med(gaps.am);
  m.gapAmMin = min(gaps.am);
  m.gapNoonMed = med(gaps.noon);
  m.gapNoonMin = min(gaps.noon);
  // G2 (balance-spec §17): kapı öğlede en kısayı değil p10'u yargılar (en kısa = öğlenin en düşük seviyesindeki taban)
  m.gapNoonP10 = quant(gaps.noon, 0.1);
  m.gapPmMed = med(gaps.pm);
  m.gapPmMin = min(gaps.pm);
  const hours = (r: RunRec, p: Period) =>
    Object.keys(r.hr ?? {})
      .map(Number)
      .filter((h) => inPeriod(h, p) && r.hr![h].n > 0);
  const withPm = R.filter((r) => hours(r, 'pm').length);
  m.promoPm = med(nn(withPm.map((r) => mean(hours(r, 'pm').map((h) => r.hr![h].promo)))));
  // boss ölüm süresi (doğuş saati h): 12:00 ve öğleden sonra
  const ttk = R.flatMap((r) => r.ttk ?? []),
    noon = ttk.filter((b) => b.h === 12).map((b) => b.sec),
    pm = ttk.filter((b) => b.h != null && b.h >= 15 && b.h <= 17).map((b) => b.sec);
  m.bossNoonMed = med(noon);
  m.bossNoonMin = min(noon);
  m.bossPmMed = med(pm);
  m.bossPmMin = min(pm);
  const pmH = (b: { h: number | null }) => b.h != null && b.h >= 15 && b.h <= 17;
  const left = R.flatMap((r) => r.bossLeft ?? []).filter(pmH).length,
    gone = R.flatMap((r) => r.bossGone ?? []).filter(pmH).length;
  m.bossPmKill = pm.length + left + gone ? pm.length / (pm.length + left + gone) : null;
  m.bossCount = `${noon.length}/${pm.length}/${left}/${gone}`;
  const losses = R.filter((r) => !r.win && !r.stuck);
  m.lateLoss = losses.length ? losses.filter((r) => r.t >= LATE_T).length / losses.length : null;
  m.hurtPm = med(nn(withPm.map((r) => mean(hours(r, 'pm').map((h) => r.hr![h].hurt / (r.maxHp || 1))))));
  m.minHpPm = quant(
    withPm.map((r) => Math.max(0, Math.min(...hours(r, 'pm').map((h) => r.hr![h].minHp)))),
    0.1,
  );
  // tek kaynağın alınan hasar payı (damagePlayer kaynağı: gm, bedo, kuyruk …; temas toplamda var, sayaçta yok)
  const src: Record<string, number> = {};
  let tot = 0;
  for (const r of R) {
    tot += (r.hurt ?? 0) / (r.maxHp || 1);
    for (const [k, v] of Object.entries(r.src ?? {})) src[k] = (src[k] ?? 0) + v;
  }
  const top = Object.entries(src).sort((a, b) => b[1] - a[1])[0];
  m.bossShare = top && tot > 0 ? top[1] / tot : null;
  m.bossShareKey = top?.[0] ?? null;
  const enemy = (p: Period) => med(nn(R.map((r) => mean(hours(r, p).map((h) => r.hr![h].en / r.hr![h].n)))));
  m.enemyAm = enemy('am');
  m.enemyNoon = enemy('noon');
  m.enemyPm = enemy('pm');
  // taban (promo.gap) devreye girme: öğleden sonra puan terfilerinin (seviye artan ekran) kaçı tabanda bekledi
  {
    let n = 0,
      w = 0;
    for (const r of R) {
      const ps = r.promo ?? [];
      for (let i = 1; i < ps.length; i++)
        // terfi → terfi: ikramiye ekranından sonraki bekleme kart temposu (pace.card, T6), taban değil (T1, §20)
        if (
          ps[i].lv !== ps[i - 1].lv &&
          (i === 1 || ps[i - 1].lv !== ps[i - 2].lv) &&
          inPeriod(ps[i].h, 'pm') &&
          ps[i].w !== undefined
        ) {
          n++;
          if (ps[i].w) w++;
        }
    }
    m.floorPm = n ? w / n : null;
  }
  // ulti dolum süresi (sn, ateşlemeden hazır olana), medyan
  m.ultiFill = med(R.flatMap((r) => (r.ulFill ?? []).map((x) => x.s)));
  if (o.spread) {
    const byP: Record<string, number[]> = {};
    for (const r of R) (byP[r.persona ?? '?'] ??= []).push(r.win ? 1 : 0);
    const w = nn(Object.values(byP).map(mean));
    m.spread = w.length > 1 ? Math.max(...w) - Math.min(...w) : null;
  }
  return m;
}

/** Hasar kaynağı sınıfı (`hurtBreakdown`): sıradan temas, boss teması, boss saldırısı, boss mermisi, diğer. */
export type HurtCat = 'temas' | 'bossTemas' | 'bossAtk' | 'mermi' | 'diger';
export const HURT_CATS: readonly HurtCat[] = ['temas', 'bossTemas', 'bossAtk', 'mermi', 'diger'];
/**
 * Döküm anahtarının sınıfı. `shot`: mermi atan saldırılar (`<boss>:<id>`, boss-attacks.json şekli fan / volley /
 * ring / spray); verilmezse tüm saldırılar `bossAtk`.
 */
export function hurtCat(k: string, shot?: ReadonlySet<string>): HurtCat {
  if (k === 'touch') return 'temas';
  if (k.startsWith('btouch:')) return 'bossTemas';
  if (k.startsWith('atk:')) return shot?.has(k.slice(4)) ? 'mermi' : 'bossAtk';
  return 'diger';
}
/** boss-attacks.json `bosses` → mermi atan saldırı anahtarları (`<boss>:<id>`) */
export const SHOT_SHAPES = new Set(['fan', 'volley', 'ring', 'spray']);
export function shotKeys(bosses: Record<string, { id: string; shape: string }[]>) {
  const out = new Set<string>();
  for (const [b, list] of Object.entries(bosses))
    for (const a of list) if (SHOT_SHAPES.has(a.shape)) out.add(`${b}:${a.id}`);
  return out;
}
export interface HurtRow {
  k: string;
  cat: HurtCat;
  /** dönemdeki toplam alınan hasardaki pay (0–1; koşular havuzlu, maxHp oranıyla) */
  share: number;
  /** pay × `hurtPm` (saat başı max can oranı; toplamı hurtPm) */
  pm: number | null;
}
/**
 * `hurtPm`'in kaynağa dökümü (F2G, balance-spec §15.1). `hurtPm` değişmez: o koşu başı medyan; burada koşuların
 * dönem saatlerindeki `by` sayaçları maxHp oranıyla havuzlanır, pay = anahtar / toplam, `pm` = pay × hurtPm. Döküm
 * verisi yoksa (oyuncu kaydı, eski DUMP) null. `cats`: sınıf toplamları (HURT_CATS sırası).
 */
export function hurtBreakdown(
  R: RunRec[],
  shot?: ReadonlySet<string>,
  p: Period = 'pm',
  hurtPm?: number | null,
): { rows: HurtRow[]; cats: HurtRow[] } | null {
  const sum: Record<string, number> = {};
  let tot = 0,
    any = false;
  for (const r of R)
    for (const [hk, o] of Object.entries(r.hr ?? {})) {
      if (!inPeriod(Number(hk), p) || !(o.n > 0) || !o.by) continue;
      any = true;
      for (const [k, v] of Object.entries(o.by)) {
        const x = v / (r.maxHp || 1);
        if (!Number.isFinite(x) || x <= 0) continue;
        sum[k] = (sum[k] ?? 0) + x;
        tot += x;
      }
    }
  if (!any) return null;
  const hp = hurtPm === undefined ? (measure(R, 'quick').hurtPm as number | null) : hurtPm;
  const row = (k: string, cat: HurtCat, v: number): HurtRow => {
    const share = tot > 0 ? v / tot : 0;
    return { k, cat, share, pm: hp == null ? null : share * hp };
  };
  const rows = Object.entries(sum)
    .map(([k, v]) => row(k, hurtCat(k, shot), v))
    .sort((a, b) => b.share - a.share);
  const cats = HURT_CATS.map((c) =>
    row(
      c,
      c,
      rows.filter((x) => x.cat === c).reduce((a, x) => a + x.share * tot, 0),
    ),
  );
  return { rows, cats };
}

/** Yüzde gösterilen ölçüler (oran 0–1) */
export const PCT_METRICS = /^(win|bossPmKill|lateLoss|hurtPm|bossShare|spread|floorPm)$/;
/** Ölçü değerini kısa yaz: oranlar %, minHp iki hane, tam sayılar olduğu gibi, diğerleri bir hane. */
export const fmtMetric = (id: string, v: number | string | null | undefined) =>
  v == null || (typeof v === 'number' && Number.isNaN(v))
    ? '–'
    : typeof v === 'string'
      ? v
      : PCT_METRICS.test(id)
        ? `%${Math.round(v * 100)}`
        : /^minHp/.test(id)
          ? v.toFixed(2)
          : Number.isInteger(v)
            ? String(v)
            : v.toFixed(1);

/**
 * Karşılaştırmada kullanılan ölçüler (oyuncu ↔ bot profili). Ağırlık: terfi ritmi ve boss süresi en sağlam ölçüler
 * (gate `hard` listesi); can ve hasar daha gürültülü.
 */
export const COMPARE_METRICS: Record<string, number> = {
  sv: 1,
  gapAmMed: 1,
  gapNoonMed: 1,
  gapPmMed: 1,
  bossNoonMed: 1,
  bossPmMed: 1,
  minHpPm: 0.5,
  hurtPm: 0.5,
  win: 0.5,
  ultiFill: 0.5,
};

/**
 * İki ölçü kümesinin uzaklığı: ortak (ikisinde de sayı olan) ölçülerde ağırlıklı göreli fark ortalaması
 * |a − b| / max(|a|, |b|), 0 = aynı, 1 = çok farklı. Ortak ölçü yoksa null.
 */
export function distance(a: Metrics, b: Metrics, w: Record<string, number> = COMPARE_METRICS) {
  let s = 0,
    n = 0;
  for (const [id, k] of Object.entries(w)) {
    const x = a[id],
      y = b[id];
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y))
      continue;
    const d = Math.max(Math.abs(x), Math.abs(y));
    s += k * (d > 1e-9 ? Math.abs(x - y) / d : 0);
    n += k;
  }
  return n ? s / n : null;
}
