import {
  SURVIVOR,
  type DayEvent,
  type IvRow,
  type IvVenue,
  type SurvivorData,
  type VenueQueue,
  type VenueRestart,
} from '../data';
import { minT } from './boss-schedule';
import { streamRng } from './gen';
import { edgeDist } from './spawn-ring';

/**
 * Survivor Mülakat Günü (ADR 0022; docs/design/survivor-mode.md §2–§3, §6). Saf: Phaser yok, `Save` yok, rastgelelik
 * yalnız tohumdan (`streamRng`). Veri `data/survivor.json`; sahne yapıştırıcısı `systems/interview-fx.ts`.
 *
 * - Run = tek mülakat günü (takvim yok): 09:00–18:00, `scale` 2 (7,5 gerçek dk, oyun saati 50 gerçek sn), saat boss için durmaz.
 * - Saat senaryosu (§2.3): yarım saat satırları (ana tipler, en az canlı, doğuş aralığı, nefes), sabit saatte 7 imza
 *   olay (süpürme, kuşatma, akın), 3 elit, 4 boss 11:00–16:15 + mülakatçı 17:30 (Açık Ofis'te tohumdan).
 * - 18:00: "Sizi Ararız" (§3): ekran temizlenir, kaçınılmaz son; ona ulaşmak "mülakat tamamlandı".
 */

/** "HH:MM" → oyun sn (09:00 = 0, 18:00 = 900; HUD saatiyle aynı dakika, `boss-schedule.ts minT`). Bozuk → NaN. */
export function hm(s: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (!m) return NaN;
  return minT(+m[1] * 60 + +m[2] - 540) + 0; // -0 → 0
}

/** `t` anındaki yarım saat satırı ve sırası (09:00 öncesi ilk satır; satırsız veri null). */
export function rowAt(t: number, S: Pick<SurvivorData, 'rows'> = SURVIVOR): (IvRow & { i: number }) | null {
  const rows = S.rows;
  if (!rows.length) return null;
  let i = 0;
  for (let k = 0; k < rows.length; k++) if (hm(rows[k].at) <= t) i = k;
  return { ...rows[i], i };
}

/**
 * Zorluk eğrisi noktası (`survivor.json diff`): [oyun t, kat]; noktalar arası doğrusal, uçlarda sabit. Boş/bozuk → 1.
 */
export function curveAt(pts: readonly (readonly [number, number])[] | undefined, t: number): number {
  if (!pts?.length || !Number.isFinite(t)) return 1;
  if (t <= pts[0][0]) return pts[0][1];
  for (let k = 1; k < pts.length; k++) {
    const [t1, v1] = pts[k];
    if (t <= t1) {
      const [t0, v0] = pts[k - 1];
      return t1 > t0 ? v0 + ((v1 - v0) * (t - t0)) / (t1 - t0) : v1;
    }
  }
  return pts[pts.length - 1][1];
}

/**
 * Mülakat Günü zorluk katları (`survivor.json diff`, yalnız Survivor): sıradan düşmanın canı, temas hasarı, hızı ve
 * XP'si saatle (`hp`, `dmg`, `spd`, `xp` eğrisi; XP, canla birlikte terfi temposunu korur), boss canı sabit kat
 * (`boss`; mülakatçının `finalHp`'si üstüne). Sizi Ararız kendi formülüyle. Eğri yoksa 1.
 */
export function ivDiff(t: number, boss: boolean, S: Pick<SurvivorData, 'diff'> = SURVIVOR) {
  const D = S.diff;
  if (!D) return { hp: 1, dmg: 1, spd: 1, xp: 1 };
  return boss
    ? { hp: D.boss ?? 1, dmg: 1, spd: 1, xp: 1 }
    : { hp: curveAt(D.hp, t), dmg: curveAt(D.dmg, t), spd: curveAt(D.spd, t), xp: curveAt(D.xp, t) };
}

/**
 * Mülakat Günü temas tavanı (`survivor.json touchCap.hpPct`, yalnız Survivor): kalabalığın içinde alınan temas hasarı
 * saniyede en çok azami canın bu oranı (zırh `dtk` tavandan sonra işler: Yan Haklar alınan hasarı yine azaltır).
 * Kalabalık ölümü anlık değil, ≥ 1/hpPct sn sürer; oyuncu kaçmayı dener. Alan yoksa sınırsız (Infinity).
 */
export function ivTouchCap(S: Pick<SurvivorData, 'touchCap'> = SURVIVOR): number {
  const c = S.touchCap?.hpPct;
  return typeof c === 'number' && c > 0 ? c : Infinity;
}

/**
 * Mülakat'a özel persona alınan hasar çarpanı (`survivor.json dtkBy`, yalnız Survivor; Fazla Mesai `otDtk` ile aynı
 * desen). Persona farkını Mülakat'ta daraltır; imza saldırısı ve Hikâye/FM aynı. Alan ya da persona yoksa 1.
 */
export const ivDtk = (persona: string, S: Pick<SurvivorData, 'dtkBy'> = SURVIVOR) => S.dtkBy?.[persona] || 1;

/** Bu adımın temas hasarı `d` (dtk dahil), tavan `hpPct` (Infinity = sınırsız, `d` aynen döner). */
export function capTouch(d: number, dt: number, maxHp: number, dtk: number, hpPct: number): number {
  return hpPct === Infinity ? d : Math.min(d, hpPct * maxHp * dt * dtk);
}

/** [t0, t1) aralığı bir nefes satırıyla kesişiyor mu (grup doğmaz; §2.3 kabul ölçütü). */
export function breathIn(t0: number, t1: number, S: Pick<SurvivorData, 'rows'> = SURVIVOR): boolean {
  const rows = S.rows;
  for (let k = 0; k < rows.length; k++) {
    if (!rows[k].breath) continue;
    const a = hm(rows[k].at),
      b = k + 1 < rows.length ? hm(rows[k + 1].at) : 900;
    if (t0 < b && t1 > a) return true;
  }
  return false;
}

/**
 * Damla doğuş (`survivor.json trickle`; atılan düşman): `t` oyun sn, `dt` gerçek sn, `timers` girdi başına sayaç
 * (yerinde güncellenir), `alive(type)` canlı sayısı. Döner: bu adımda doğacak tipler. `from` öncesi, nefes satırında
 * ve canlı `max`'ta sayaç işlemez/doğuş yok (tavan dolunca sayaç `every`'de bekler: yer açılınca hemen gelir).
 */
export function trickleStep(
  t: number,
  dt: number,
  timers: number[],
  alive: (type: string) => number,
  S: Pick<SurvivorData, 'rows' | 'trickle'> = SURVIVOR,
): string[] {
  const out: string[] = [],
    L = S.trickle ?? [];
  if (!(dt > 0) || !Number.isFinite(t)) return out;
  const row = rowAt(t, S);
  for (let i = 0; i < L.length; i++) {
    const d = L[i];
    timers[i] ??= 0;
    if (!(t >= hm(d.from)) || row?.breath || !(d.every > 0)) continue;
    timers[i] = Math.min(d.every, timers[i] + dt);
    if (timers[i] >= d.every && alive(d.type) < d.max) {
      timers[i] = 0;
      out.push(d.type);
    }
  }
  return out;
}

/** Tipin satırlarda ilk göründüğü an (yoksa Infinity). */
export function firstRowT(type: string, S: Pick<SurvivorData, 'rows'> = SURVIVOR): number {
  for (const r of S.rows) if (r.types.includes(type)) return hm(r.at);
  return Infinity;
}

/**
 * Boss sırası: mülakatçı havuzdan tohumla (`iv:final`), kalanlar havuz sırasıyla saat başına. Açık Ofis'te panel
 * "Tüm Ofis": mülakatçı her run değişebilir.
 */
export function ivBossOrder(seed: number, S: Pick<SurvivorData, 'bosses'> = SURVIVOR) {
  const B = S.bosses,
    final = streamRng(seed, 'iv:final').pick(B.pool),
    order = B.pool.filter((x) => x !== final).slice(0, B.at.length);
  return { order, final };
}

/** Bir oyun dakikası (oyun sn): boss dakikası penceresi (`ivEvents`). */
export const IV_MIN = minT(1);

/**
 * Tek gün olay çizelgesi: gün olaylarından halka/fırtına/boss düşer, imza olaylar + elitler + boss saatleri girer.
 * Boss dakikası boş kalır: boss saatinin bir oyun dakikası içine düşen gün olayı (bant, Murat, hediye) boss'tan bir
 * dakika sonraya kayar (saat boss ayaktayken durur: olay boss düşünce, susturma kapısından gelir); tip bandı tipin
 * ilk satırını geçecekse bir dakika öncesine. `V`: mekânın açılış bandı metni (`start`; yoksa olayın kendi metni) ve
 * akın bandı (`rush.title/sub`; ikisi de boşsa bant yok).
 */
export function ivEvents(
  seed: number,
  base: readonly DayEvent[],
  S: SurvivorData = SURVIVOR,
  V: Pick<IvVenue, 'start' | 'rush'> = {},
): DayEvent[] {
  const out: DayEvent[] = [],
    { start, rush } = V;
  const bossOf = (type: string) => base.find((e) => e.do === 'boss' && e.type === type);
  const bossT = [...S.bosses.at, S.bosses.finalAt].map(hm);
  const day: readonly DayEvent[] =
    rush && (rush.title || rush.sub)
      ? [...base, { t: hm(rush.at), do: 'banner', title: rush.title ?? '', sub: rush.sub ?? '' }]
      : base;
  for (const e of day) {
    if (S.skip.includes(e.do)) continue;
    const ty = e.do === 'banner' && e.q ? S.intro[e.q] : undefined,
      lim = ty ? firstRowT(ty, S) : Infinity;
    // tip bandı, tip satırlarda erken geliyorsa o ana çekilir (oyuncu tipi ilk gördüğünde bandı da görür)
    let t = Math.min(e.t, lim);
    const b = e.do === 'end' ? undefined : bossT.find((x) => Math.abs(t - x) < IV_MIN);
    if (b !== undefined) t = b + IV_MIN > lim ? b - IV_MIN : b + IV_MIN;
    out.push(start && e.q === 'start' ? { ...e, t, sub: start.sub, subBy: start.subBy } : { ...e, t });
  }
  // T21: boss ayaktayken de ertelenmez (sabit saat; boss-hush.ts PASS_DO), kart değil, kendi uyarı rozeti var
  for (const v of S.events) out.push({ t: hm(v.at), do: 'iv', id: v.id, type: v.type, n: v.n, time: v.at });
  for (const el of S.elites) {
    const t = hm(el.at),
      type = el.type ?? rowAt(t, S)?.types[0] ?? 'zombie';
    out.push({ t, do: 'elite', type, time: el.at });
  }
  const { order, final } = ivBossOrder(seed, S);
  order.forEach((type, i) => {
    const at = S.bosses.at[i];
    out.push({ ...(bossOf(type) ?? {}), t: hm(at), do: 'boss', type, time: at });
  });
  out.push({
    ...(bossOf(final) ?? {}),
    t: hm(S.bosses.finalAt),
    do: 'boss',
    type: final,
    time: S.bosses.finalAt,
    hp: S.bosses.finalHp,
  });
  // aynı anda birden çok olay: kararlı sıra (girdi sırası), sonra zamana göre
  return out
    .map((e, i) => [e, i] as const)
    .sort((a, b) => a[0].t - b[0].t || a[1] - b[1])
    .map(([e]) => e);
}

/** İmza olayı tanımı (id ile). */
export const ivEventDef = (id: string | undefined, S: SurvivorData = SURVIVOR) =>
  S.events.find((v) => v.id === id) ?? null;

/** Yeniden başlatmanın `T`'inci saniyesi: donuk mu, hız katı, ışık kısıklığı (0–1; girişi ve açılışı yumuşak). */
export function rebootAt(T: number, R: Pick<VenueRestart, 'freeze' | 'boost' | 'boostSec' | 'fade'>) {
  const frozen = T < R.freeze,
    over = T - R.freeze;
  return {
    frozen,
    mul: !frozen && over < R.boostSec ? R.boost : 1,
    dim: frozen ? Math.min(1, Math.max(0, T) / REBOOT_IN) : Math.max(0, 1 - over / Math.max(1e-6, R.fade)),
    done: over >= Math.max(R.boostSec, R.fade),
  };
}
/** ışığın kısılma süresi (sn) */
const REBOOT_IN = 0.3;

/** Mülakat kartı süresi (gerçek sn): ilk görüşte uzun, sonra kısa (§6). */
export const cardDur = (seen: boolean, S: Pick<SurvivorData, 'card'> = SURVIVOR) =>
  seen ? S.card.next : S.card.first;

/** Satırın doğuşu: eksik canlı sayısının `fill` payı kadar ek düşman (en az canlıya doğru). */
export function rowDeficit(alive: number, row: Pick<IvRow, 'min'>, fill: number): number {
  const d = row.min - alive;
  return d > 0 && Number.isFinite(d) ? Math.ceil(d * Math.max(0, fill)) : 0;
}

// ---------------------------------------------------------------- formasyonlar (§2.4)

export interface Vec {
  x: number;
  y: number;
}

/**
 * Süpürme yönü: görüşün uzun ekseninde (dikey telefonda yukarı/aşağı, PC'de sol/sağ), `u` (0–1) hangi uçtan
 * geleceğini seçer. Dönüş birim vektör (gidiş yönü).
 */
export function sweepDir(w: number, h: number, u: number): Vec {
  const s = u < 0.5 ? 1 : -1;
  return h > w ? { x: 0, y: s } : { x: s, y: 0 };
}

export interface SweepMember {
  /** oyuncuya göre doğuş noktası */
  x: number;
  y: number;
  /** ömür (sn): karşı kenarı geçince sessizce silinir */
  life: number;
}

/**
 * Süpürme üyeleri: `rows` sıra, sıra içi `gapX`, sıralar arası `gapY`; ilk sıra görüş kenarından `spd × warn`
 * ötede (rozet yandıktan `warn` sn sonra görüşe girer), üyeler karşı kenarı geçince silinir (`life`).
 */
export function sweepPlan(
  w: number,
  h: number,
  dir: Vec,
  n: number,
  P: SurvivorData['sweep'],
  warn: number,
): SweepMember[] {
  const out: SweepMember[] = [];
  const along = dir.x !== 0 ? w / 2 : h / 2,
    rows = Math.max(1, Math.floor(P.rows)),
    per = Math.max(1, Math.ceil(n / rows)),
    start = along + 8 + P.spd * warn,
    // karşı kenar + son sıranın boyu + pay
    trip = start + along + 8 + rows * P.gapY,
    life = trip / Math.max(1e-6, P.spd) + P.life;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per),
      k = i % per,
      side = (k - (per - 1) / 2) * P.gapX + (r % 2 ? P.gapX / 2 : 0),
      back = start + r * P.gapY;
    // gidiş yönünün tersinden başlar
    out.push({
      x: -dir.x * back + (dir.x === 0 ? side : 0),
      y: -dir.y * back + (dir.y === 0 ? side : 0),
      life,
    });
  }
  return out;
}

export interface QueueMember extends SweepMember {
  type: string;
  /** kuyruğun sonundaki kişi */
  tail: boolean;
}

/**
 * Yemek kuyruğu (`VenueQueue`): `cols` × `len` düz sıra, arkasında ortada tek kişi (en son eleman). Süpürme gibi görüş
 * dışından girer, karşı kenarı geçince silinir. `side` oyuncuya yan uzaklık (işaretli).
 */
export function queuePlan(
  w: number,
  h: number,
  dir: Vec,
  side: number,
  Q: Pick<VenueQueue, 'cols' | 'len' | 'types' | 'gapX' | 'gapY' | 'tailGap' | 'spd'>,
  warn: number,
): QueueMember[] {
  const along = dir.x !== 0 ? w / 2 : h / 2,
    start = along + 8 + Q.spd * warn,
    // son kişi de karşı kenarı geçsin
    life = (start + Q.len * Q.gapY + Q.tailGap + along + 24) / Math.max(1e-6, Q.spd),
    out: QueueMember[] = [],
    put = (back: number, off: number, type: string, tail: boolean) =>
      out.push({
        x: -dir.x * back + (dir.x === 0 ? off : 0),
        y: -dir.y * back + (dir.y === 0 ? off : 0),
        life,
        type,
        tail,
      });
  for (let i = 0; i < Q.cols * Q.len; i++)
    put(
      start + Math.floor(i / Q.cols) * Q.gapY,
      side + ((i % Q.cols) - (Q.cols - 1) / 2) * Q.gapX,
      Q.types[i % Q.types.length],
      false,
    );
  put(start + (Q.len - 1) * Q.gapY + Q.tailGap, side, Q.types[0], true);
  return out;
}

/**
 * Kuyruğun şeridi: `side` ile aynı yanda, [en az, en çok] aralığında 10'ar birimlik adaylardan en az engelli (`hits`)
 * olanı; eşitlikte tohumun seçtiğine en yakını (engelsizse kendisi).
 */
export function clearLane(side: number, [a, b]: [number, number], hits: (at: number) => number): number {
  let best = side,
    n = hits(side);
  const sg = side < 0 ? -1 : 1;
  for (let k = a; n > 0 && k <= b; k += 10) {
    const h = hits(sg * k);
    if (h < n || (h === n && Math.abs(sg * k - side) < Math.abs(best - side))) {
      best = sg * k;
      n = h;
    }
  }
  return best;
}

/** Kuyruğun yönü ve yanı: run tohumunun ayrı akışından; ikisi de her kuyrukta (`i`) terse döner. */
export function queueWay(seed: number, i: number, w: number, h: number, [a, b]: [number, number]) {
  const flip = i % 2 ? 1 : 0,
    s = streamRng(seed, 'iv:queue'),
    up = s.next() < 0.5 ? 0 : 1,
    left = s.next() < 0.5 ? 0 : 1,
    k = streamRng(seed, `iv:queue:${i}`).next();
  return {
    dir: sweepDir(w, h, up === flip ? 0 : 1),
    side: (left === flip ? -1 : 1) * (a + (b - a) * k),
  };
}

/** Kuşatma boşluklarının açıları: ilki hareket yönünde, kalanlar çember üstünde eşit aralıkla. */
export function ringGaps(moveAng: number, gaps: number): number[] {
  const k = Math.max(1, Math.floor(gaps));
  return Array.from({ length: k }, (_, i) => moveAng + (i * 2 * Math.PI) / k);
}

/** İki açı arasındaki en küçük fark (0–π). */
const angDiff = (a: number, b: number) => {
  const d = Math.abs(((((a - b) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
  return d;
};

export interface RingPlan {
  /** üye açıları (boşluklar dışında, eşit aralıklı) */
  angs: number[];
  /** başlangıç ve duruş yarıçapı, içe yürüyüş hızı */
  R0: number;
  stop: number;
  v: number;
  /** boşluk yarım açısı (rad) ve boşluk merkezleri */
  half: number;
  gaps: number[];
}

/**
 * Kuşatma planı (§2.4): halka görüş dışında kurulur (ilk üye `warn` sn sonra görüşe girer: köşe yarıçapı
 * + hız × uyarı), içe yürür, kısa kenarın `stop` payına inince durur. Boşluk duruş yarıçapında en az `gap` birim
 * (yay uzunluğu, üye yarıçapı dahil), hareket yönünde açılır. Hız en az `spd`; PC'nin büyük görüşünde `closeT`
 * sn'de kapanacak kadar.
 */
export function ringPlan(
  w: number,
  h: number,
  n: number,
  moveAng: number,
  gaps: number,
  P: SurvivorData['ring'],
  warn: number,
  memberR = 8,
): RingPlan {
  const corner = Math.hypot(w, h) / 2,
    stop = P.stop * Math.min(w, h),
    v = Math.max(P.spd, (corner - stop) / Math.max(1, P.closeT - warn)),
    R0 = corner + v * warn,
    // yay boşluğu: üyelerin gövdesi dahil; çok küçük halkada en çok yarım tur
    half = Math.min(Math.PI / 2, (P.gap + 2 * memberR) / (2 * Math.max(1, stop))),
    g = ringGaps(moveAng, gaps),
    angs: number[] = [];
  // boşluklar dışında kalan yaya eşit dağıt (ince örnekleme: üyeler boşluğa düşmez)
  const N = Math.max(1, Math.floor(n)),
    free = 2 * Math.PI - 2 * half * g.length;
  if (free <= 0) return { angs, R0, stop, v, half, gaps: g };
  const step = free / N;
  let a = g[0] + half + step / 2,
    placed = 0,
    guard = 0;
  while (placed < N && guard++ < N * 64) {
    if (g.every((c) => angDiff(a, c) >= half)) {
      angs.push(a);
      placed++;
      a += step;
    } else a += step / 8;
  }
  return { angs, R0, stop, v, half, gaps: g };
}

/** Kuşatma üyesinin `T` sn sonraki yarıçapı (duruşta kalır). */
export const ringR = (p: Pick<RingPlan, 'R0' | 'stop' | 'v'>, T: number) =>
  Math.max(p.stop, p.R0 - p.v * Math.max(0, T));

/**
 * Formasyon üyesinin durumu (`Enemy.form`): halka merkezi sabit (oyuncuyu izlemez), `T` geçen sn, `max` ömür.
 * `gone`: süre dolunca sessizce dağılır (duvar); yoksa sıradan kovalayana döner (kuşatma).
 */
export interface FormState {
  cx: number;
  cy: number;
  ang: number;
  plan: RingPlan;
  T: number;
  max: number;
  gone?: boolean;
}

/**
 * Formasyon adımı (saf): yeni konum; süre dolunca `'chase'` (kuşatma serbest kalır) ya da `'gone'` (duvar dağılır).
 * Bozuk `dt` (NaN, eksi) zamanı ilerletmez.
 */
export function formStep(f: FormState, dt: number): Vec | 'chase' | 'gone' {
  if (Number.isFinite(dt) && dt > 0) f.T += dt;
  if (f.T >= f.max) return f.gone ? 'gone' : 'chase';
  const R = ringR(f.plan, f.T);
  return { x: f.cx + Math.cos(f.ang) * R, y: f.cy + Math.sin(f.ang) * R };
}

/** Görüş kutusunda en yakın kenara uzaklık (açı yönünde; `spawn-ring.ts edgeDist`, pay 0). */
export const viewEdge = (w: number, h: number, a: number) => edgeDist(w, h, a, 0);

// ---------------------------------------------------------------- Sizi Ararız (§3)

export interface SiziState {
  /** 18:00'den beri gerçek sn */
  T: number;
  /** doğan sayısı */
  n: number;
}

/** `T` anında sahada olması gereken Sizi Ararız sayısı (ilk `first` sn'de, sonra her `every` sn +1, en çok `max`). */
export function siziCount(T: number, F: SurvivorData['finale'] = SURVIVOR.finale): number {
  if (!(T >= F.first)) return 0;
  return Math.min(F.max, 1 + Math.floor((T - F.first) / Math.max(1e-6, F.every)));
}

/** Hız çarpanı (oyuncu hızına göre): `spd0`, her `spdEvery` sn +`spdUp`, tavan `spdMax`. */
export function siziSpeed(T: number, F: SurvivorData['finale'] = SURVIVOR.finale): number {
  const k = Math.floor(Math.max(0, T - F.first) / Math.max(1e-6, F.spdEvery));
  return Math.min(F.spdMax, F.spd0 + F.spdUp * k);
}

/** Dayanma primi oranı: her `payEvery` sn +`payStep`, en çok `payMax` (18:00'den sonra, ilk doğuştan). */
export function siziPay(T: number, F: SurvivorData['finale'] = SURVIVOR.finale): number {
  const k = Math.floor(Math.max(0, T - F.first) / Math.max(1e-6, F.payEvery));
  return Math.min(F.payMax, Math.round(F.payStep * k * 1000) / 1000);
}

/** Can: `hpK` × run'ın CEO canı × (sv / `svDiv`); bozuk girdide en az 1. */
export function siziHp(gmHp: number, level: number, F: SurvivorData['finale'] = SURVIVOR.finale): number {
  const v = F.hpK * gmHp * (Math.max(1, level) / Math.max(1, F.svDiv));
  return Number.isFinite(v) && v > 0 ? v : 1;
}

/** Ulti yavaşlatması Sizi Ararız'a `slow` oranında işler: dünyanın çarpanı `e` iken telafi çarpanı. */
export function siziSlowComp(e: number, F: SurvivorData['finale'] = SURVIVOR.finale): number {
  if (!(e > 0) || e >= 1) return 1;
  return (1 - (1 - e) * F.slow) / e;
}

/** Doğuş açısı: oyuncunun hareketinin tersi (duruyorsa son baktığı yönün tersi). */
export const siziAng = (dx: number, dy: number) => Math.atan2(-dy, -dx);

/**
 * Survivor menüden Mülakat Günü mü (ADR 0022): `?iv=1` açar, `?iv=0` kapatır; yoksa veri (`survivor.json on`), ama
 * `?test`'te kapalı (bugünkü headless testler takvimli günü sınar; Mülakat Günü testleri `?iv=1` ya da `iv: true`).
 */
export function ivOn(search: string, S: Pick<SurvivorData, 'on'> = SURVIVOR): boolean {
  const m = /[?&]iv(?:=([^&]*))?(?:&|$)/.exec(search);
  if (m) return m[1] !== '0';
  return S.on === true && !/[?&]test(?:[=&]|$)/.test(search);
}
