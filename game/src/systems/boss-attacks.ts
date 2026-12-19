/**
 * Boss saldırıları: veri şeması, saf geometri ve doğrulayıcı (ADR 0018 §3, F2B). Phaser yok; `bosses.ts` tek
 * yürütücüsü (`runAttacks`) ve uyarı çizimi (`drawBossTells`) aynı geometri fonksiyonlarını kullanır: uyarı alanı =
 * hasar alanı. Veri `data/boss-attacks.json` (sayılar Game Designer'ın).
 *
 * Şekiller (az sayıda primitive):
 * | Şekil | Ne | Uyarı (tele) |
 * | --- | --- | --- |
 * | `fan` | oyuncuya nişanlı n'li mermi yelpazesi (`spread` rad) | atıştan önce nişan çizgileri |
 * | `volley` | oyuncuya nişanlı, aynı doğrultuda arka arkaya n mermi (`gap` px) | tek nişan çizgisi |
 * | `ring` | n'li mermi halkası (`spin`: açı boss animasyonuyla döner) | mermilerin çıkacağı noktalar |
 * | `spray` | sabit hızlı mermiler (`vel`), `home` güdümlü dönüş (rad/sn) | çıkış işareti + yön çizgileri |
 * | `cone` | boss durur, yön kilitlenir; bitişte koni içindeyse tek vuruş | dolan koni (aynı r, arc) |
 * | `zone` | oyuncunun o anki yerine elips alan; `tele` sonra içindeyse tek vuruş | dolan elips (aynı r, ry) |
 * | `band` | oyuncunun x'inde dikey şerit (`w`); `tele` sonra içindeyse tek vuruş | şerit (GameScene) |
 * | `line` | boss hazırlanır (yön kilitli), sonra `dash` sn `mul` × hızla atılır; hasar gövde teması | şerit + ok |
 * | `summon` | boss çevresine n destek düşmanı (hasar vermez; T10 maiyeti `minions` da bu şekil) | doğacakları yerde dolan halka + ışık sütunu |
 * | `retinue` | boss lider (BL1, F2C): sahadaki en yakın n düşman maiyet, kalanlar kaçar; saat kilidi + süre/öfke (hasar vermez; yalnız lider bayrağı açıkken, tek sefer) | boss'a kapanan toplanma halkası |
 * | `laser` | T27 göz lazeri: boss durur, zeminde ayaktan oyuncuya kilitli `len` × `w` hat; `tele` sonra `beam` sn ışın (oyuncuya en çok `turn` rad/sn döner), ışın içinde bir kez vurur | aynı hat (ince kenarlar) + gözde parlama |
 */
import type { Sfx } from './audio';

export type AtkShape =
  'fan' | 'volley' | 'ring' | 'spray' | 'cone' | 'zone' | 'band' | 'line' | 'summon' | 'retinue' | 'laser';

export interface AtkFx {
  /** sarsıntı [ms, px] */
  shake?: [number, number];
  sfx?: Sfx;
  haptic?: boolean;
}

export interface AtkDef {
  id: string;
  shape: AtkShape;
  /** uyarı süresi (ms, tam sayı); cone/line/zone/band'da hazırlık/gecikme süresinin kendisi */
  tele: number;
  /** bekleme (sn); `cdRand` > 0 ise + rng × cdRand */
  cd: number;
  cdRand?: number;
  /** ilk bekleme (sn) */
  t0: number;
  /** start: bekleme hazırlık sırasında da akar (kepçe) · end: saldırı bitince akmaya başlar (atılma; varsayılan) */
  cdFrom?: 'start' | 'end';
  /** sayaç doğumda değil koşul ilk sağlandığında `t0`'dan başlar (o zamana kadar Hale ertelemesi işlemez) */
  lazy?: boolean;
  /** Hale ultisinin ertelemesi (`delayAtk`) bu sayaca işlemez */
  noDelay?: boolean;
  when?: 'calm' | 'rage';
  below?: number;
  trig?: number;
  dmg?: number;
  /** hasar boss gövdesinin temasından (line) */
  contact?: boolean;
  oy?: number;
  r?: number;
  ry?: number;
  arc?: number;
  w?: number;
  count?: number;
  spread?: number;
  gap?: number;
  speed?: number;
  life?: number;
  vel?: [number, number][];
  home?: number;
  spin?: boolean;
  spr?: string[];
  rageExtra?: number;
  spawn?: string;
  rx?: number;
  mul?: number;
  dash?: number;
  summonMod?: boolean;
  bark?: string;
  barkP?: number;
  say?: boolean;
  tip?: string;
  weak?: boolean;
  fx?: AtkFx;
  color?: string;
  tl?: number;
  v2?: boolean;
  /** retinue (boss lider): süre sn (genel/tempo değerini ezer; `boss-lead.json` timerMin–timerMax aralığına kırpılır) */
  timer?: number;
  /** retinue: false = süre/öfke yok (saat boss sahada kaldıkça durur) */
  timed?: boolean;
  /** retinue (G3 eşlik): tema düşmanları; yakında az düşman varsa ekran dışından gelir, boss boyunca takviye */
  kind?: string[];
  /** retinue (G3 eşlik): girişte maiyet tabanı (yoksa `boss-lead.json escort.min`) */
  min?: number;
  /** retinue (G3): bu boss lider iken dalga hızı çarpanı (yoksa `boss-lead.json spawnMul`) */
  spawnMul?: number;
  /** summon (T10 maiyet): sırayla dönen türler (yoksa `spawn`) */
  spawns?: string[];
  /** öfkeliyken bekleme çarpanı (< 1 sıklaşır) */
  rageCd?: number;
  /** summon: doğan birimin can / puan çarpanı */
  hpMul?: number;
  xpMul?: number;
  /** summon: T10 boss maiyeti (doğan birim `Enemy.minion`) */
  minion?: boolean;
  /** zone (T31 Mute Bey "sessize"): içindeyken vurulan kahraman [hız çarpanı, sn] yavaşlar */
  slow?: [number, number];
  /** laser (T27): hat uzunluğu (px, boss ayağından) */
  len?: number;
  /** laser: ışının tutulduğu süre (sn; uyarı `tele` bittikten sonra) */
  beam?: number;
  /** laser: ışın sırasında oyuncuya dönüş hızı tavanı (rad/sn; 0 ya da yok = hat sabit) */
  turn?: number;
}

/**
 * T10 boss maiyeti (Cenk 2026-12-13): boss sahadayken `every` sn'de bir etrafında `count` kendi birimi doğar.
 * Veri `boss-attacks.json minions.<boss>`; listeye `minions` kimlikli `summon` saldırısı olarak eklenir (`attacksOf`).
 */
export interface MinionDef {
  every: number;
  count: number;
  /** tek tür ya da sırayla dönen liste (ED türleri) */
  type: string | string[];
  t0?: number;
  tele?: number;
  rx?: number;
  ry?: number;
  /** öfkede bekleme çarpanı */
  rage?: number;
  hp?: number;
  xp?: number;
  say?: boolean;
  color?: string;
}

export interface BossAtkData {
  _?: string;
  rules: { teleMin: number; hitR: number };
  /** ADR 0018 §7b: `v2: true` saldırılar yalnız bu bayrak açıkken */
  v2: boolean;
  bosses: Record<string, AtkDef[]>;
  /** T10 boss maiyeti (boss başına; yoksa maiyet yok) */
  minions?: Record<string, MinionDef>;
}

/** Boss başına saldırı durumu (Enemy.atk): bekleme sayaçları, meşgul saldırı (cone/line), kilitli yön, açık alanlar. */
export interface AtkState {
  t: Record<string, number>;
  busy?: string;
  dir?: number;
  zone: Record<string, { x: number; y: number; t: number }>;
  /** T27 lazer: açık hat (saldırı id'si → yön + geçen süre) */
  beam?: Record<string, BeamState>;
}

/** Açık lazer hattı: `a` yön (rad; uyarıda kilitli, ışında `turn` ile döner), `t` başlangıçtan beri sn, `hit` vurdu. */
export interface BeamState {
  a: number;
  t: number;
  hit?: boolean;
}

export const TAU = Math.PI * 2;
/** mermi şekilleri (`ebul` havuzu) */
export const PROJ: ReadonlySet<AtkShape> = new Set(['fan', 'volley', 'ring', 'spray']);
/** hazırlanırken boss'u meşgul eden şekiller (bu adım sonraki saldırılar işlenmez) */
export const BUSY: ReadonlySet<AtkShape> = new Set(['cone', 'line', 'laser']);

/** Boss lider (BL1) saldırısı mı: yalnız lider bayrağı açıkken etkin (`boss-lead.json enabled`, `?bosslead=1`). */
export const isLead = (d: AtkDef) => d.shape === 'retinue';

/**
 * Bu boss'un etkin saldırıları (veri sırası); `v2` saldırılar yalnız v2 bayrağı, `retinue` yalnız lider bayrağı
 * açıkken (kapalıyken liste F2B ile aynı: bugünkü oyun).
 */
export function attacksOf(data: BossAtkData, type: string, v2 = data.v2, lead = false): AtkDef[] {
  const out = (data.bosses[type] ?? []).filter((d) => (v2 || !d.v2) && (lead || !isLead(d))),
    m = data.minions?.[type];
  if (m) out.push(minionAtk(m));
  return out;
}

export const MINION_ID = 'minions';
const minionMemo = new WeakMap<MinionDef, AtkDef>();
/** Maiyet verisinden çağırma saldırısı (listenin sonunda; aynı veri → aynı nesne). */
export function minionAtk(m: MinionDef): AtkDef {
  let d = minionMemo.get(m);
  if (!d) {
    const types = typeof m.type === 'string' ? [m.type] : m.type;
    d = {
      id: MINION_ID,
      shape: 'summon',
      t0: m.t0 ?? 4,
      cd: m.every,
      tele: m.tele ?? 800,
      spawn: types[0],
      spawns: types,
      count: m.count,
      rx: m.rx ?? 34,
      ry: m.ry ?? 24,
      summonMod: true,
      rageCd: m.rage,
      hpMul: m.hp,
      xpMul: m.xp,
      say: m.say,
      color: m.color,
      minion: true,
    };
    minionMemo.set(m, d);
  }
  return d;
}

/** Görüş kutusu (dünya birimi) */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Çağırma doğuş yerleri (uyarı ile doğuş aynı noktalar): boss çevresinde n'li halka (rx × ry). Boss görüş
 * kutusunun içindeyse noktalar kutunun içine kırpılır (maiyet ekranda doğar); oyuncuya `minD`'den yakın nokta
 * oyuncudan dışa itilir (üstüne doğmaz), sonra yine kutuya kırpılır.
 */
export function summonSlots(
  cx: number,
  cy: number,
  n: number,
  rx: number,
  ry: number,
  o: { box?: Box; px?: number; py?: number; minD?: number } = {},
): { x: number; y: number }[] {
  const { box } = o,
    inBox = !!box && cx >= box.x0 && cx <= box.x1 && cy >= box.y0 && cy <= box.y1,
    clamp = (p: { x: number; y: number }) => {
      if (!inBox) return p;
      p.x = Math.min(box!.x1, Math.max(box!.x0, p.x));
      p.y = Math.min(box!.y1, Math.max(box!.y0, p.y));
      return p;
    };
  return ringAngles(n).map((a) => {
    const p = clamp({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
    if (o.px !== undefined && o.py !== undefined && o.minD) {
      let dx = p.x - o.px,
        dy = p.y - o.py,
        d = Math.hypot(dx, dy);
      if (d < o.minD) {
        if (d < 1e-6) {
          // tam üstünde: boss'tan dışa doğru
          dx = Math.cos(a);
          dy = Math.sin(a);
          d = 1;
        }
        p.x = o.px + (dx / d) * o.minD;
        p.y = o.py + (dy / d) * o.minD;
        clamp(p);
      }
    }
    return p;
  });
}

/** Başlangıç durumu (doğumda; prototipteki `st 4`, `shotT 3`, `ct 3` vb. veride `t0`; `lazy` sayaçlar boş). */
export function initAtk(defs: AtkDef[]): AtkState {
  const t: Record<string, number> = {};
  for (const d of defs) if (!d.lazy) t[d.id] = d.t0;
  return { t, zone: {} };
}

/** Hale (uçak modu): boss'un başlamış saldırı sayaçları `sec` sn ertelenir (`noDelay` ve başlamamış `lazy` hariç). */
export function delayAtk(st: AtkState, defs: AtkDef[], sec: number) {
  for (const d of defs) if (!d.noDelay && typeof st.t[d.id] === 'number') st.t[d.id] += sec;
}

/** uyarı süresi (sn) */
export const teleS = (d: AtkDef) => d.tele / 1000;

/** n'li yelpaze açıları: a0 merkezde, `spread` aralıkla (eski `a0 + k × spread`, k = −(n−1)/2 … (n−1)/2). */
export function fanAngles(a0: number, n: number, spread: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(a0 + (i - (n - 1) / 2) * spread);
  return out;
}

/** n'li halka açıları (eşit aralık, `phase` kayması). */
export function ringAngles(n: number, phase = 0): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push((i / n) * TAU + phase);
  return out;
}

/** açı farkını [−π, π] aralığına getirir */
export function wrap(a: number) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

/** (px, py) noktası (ox, oy) tepeli, `dir` yönlü, r yarıçaplı, `arc` derece koninin içinde mi (sınır dahil). */
export function inCone(px: number, py: number, ox: number, oy: number, dir: number, r: number, arc: number) {
  const dx = px - ox,
    dy = py - oy,
    d = Math.hypot(dx, dy),
    da = wrap(Math.atan2(dy, dx) - dir);
  return d <= r && Math.abs(da) <= (arc / 2) * (Math.PI / 180);
}

/** Koni uyarısının köşeleri (tepe + yay üstünde seg+1 nokta): `inCone` ile aynı r ve arc. */
export function conePoly(ox: number, oy: number, dir: number, r: number, arc: number, seg = 10) {
  const half = (arc / 2) * (Math.PI / 180),
    pts = [{ x: ox, y: oy }];
  for (let k = 0; k <= seg; k++) {
    const a = dir - half + (2 * half * k) / seg;
    pts.push({ x: ox + Math.cos(a) * r, y: oy + Math.sin(a) * r });
  }
  return pts;
}

/** Elips alan (yarı eksenler r ve r × ry) içinde mi (sınır dahil). */
export function inZone(px: number, py: number, zx: number, zy: number, r: number, ry: number) {
  const dx = (px - zx) / r,
    dy = (py - zy) / (r * ry);
  return dx * dx + dy * dy <= 1;
}

/** Dikey şerit (merkez bx, genişlik w) içinde mi. */
export const inBand = (px: number, bx: number, w: number) => Math.abs(px - bx) < w / 2;

/** Atılma şeridi: (ox, oy)'dan (ux, uy) birim yönünde `len` boyunca, `w` genişlik; uyarı dikdörtgeni köşeleri. */
export function lineRect(ox: number, oy: number, ux: number, uy: number, len: number, w: number) {
  const nx = -uy * (w / 2),
    ny = ux * (w / 2),
    ex = ox + ux * len,
    ey = oy + uy * len;
  return [
    { x: ox + nx, y: oy + ny },
    { x: ex + nx, y: ey + ny },
    { x: ex - nx, y: ey - ny },
    { x: ox - nx, y: oy - ny },
  ];
}

/** Atılma şeridi içinde mi (uzunluk boyunca izdüşüm 0…len, yanal ≤ w/2). */
export function inLine(
  px: number,
  py: number,
  ox: number,
  oy: number,
  ux: number,
  uy: number,
  len: number,
  w: number,
) {
  const dx = px - ox,
    dy = py - oy,
    along = dx * ux + dy * uy,
    side = Math.abs(-dx * uy + dy * ux);
  return along >= 0 && along <= len && side <= w / 2;
}

/**
 * T27 lazer hattı: (ox, oy) boss ayağından `a` yönünde `len` boyunca `w` genişlik. Uyarı ve ışın bu dikdörtgeni çizer,
 * isabet `inLaser` aynı dikdörtgen (oyuncunun ayak noktası; zemin alanları gibi).
 */
export const laserRect = (ox: number, oy: number, a: number, len: number, w: number) =>
  lineRect(ox, oy, Math.cos(a), Math.sin(a), len, w);
export const inLaser = (px: number, py: number, ox: number, oy: number, a: number, len: number, w: number) =>
  inLine(px, py, ox, oy, Math.cos(a), Math.sin(a), len, w);

/** `a` açısını `want`'a doğru en çok `max` rad döndürür (kısa yoldan; NaN girdi → `a`). */
export function turnToward(a: number, want: number, max: number) {
  if (!Number.isFinite(want) || !(max > 0)) return a;
  const d = wrap(want - a);
  return a + Math.max(-max, Math.min(max, d));
}

/** Lazerin evresi: uyarı (`tele`), ışın (`beam` sn), bitti. */
export type BeamPhase = 'tell' | 'beam' | 'done';
export function beamPhase(t: number, d: AtkDef): BeamPhase {
  const T = teleS(d);
  return t < T ? 'tell' : t < T + (d.beam ?? 0) ? 'beam' : 'done';
}

/**
 * Lazer adımı (saf): süre ilerler; uyarıda yön kilitli ve hasar yok; ışında yön oyuncuya en çok `turn` rad/sn döner,
 * oyuncu (px, py) hattın içindeyse saldırı başına bir kez `hit`. Uyarıdan ışına geçen adımda yalnız ışın payı kadar
 * döner (dönüş uyarı süresini yemez).
 */
export function beamStep(
  b: BeamState,
  d: AtkDef,
  dt: number,
  ox: number,
  oy: number,
  px: number,
  py: number,
): { phase: BeamPhase; hit: boolean } {
  const T = teleS(d);
  b.t += Number.isFinite(dt) && dt > 0 ? dt : 0;
  const phase = beamPhase(b.t, d);
  if (phase !== 'beam') return { phase, hit: false };
  b.a = turnToward(b.a, Math.atan2(py - oy, px - ox), (d.turn ?? 0) * Math.min(dt, b.t - T));
  const hit = !b.hit && inLaser(px, py, ox, oy, b.a, d.len!, d.w!);
  if (hit) b.hit = true;
  return { phase, hit };
}

/** Atılma uyarısının uzunluğu: atılma yolu (hız × mul × süre) + gövde erimi (w/2). */
export const lineLen = (d: AtkDef, spd: number) => spd * (d.mul ?? 1) * (d.dash ?? 0) + (d.w ?? 0) / 2;

/** Mermi hızı (px/sn): `speed` ya da `vel` vektörlerinin en hızlısı. */
export function projSpeed(d: AtkDef) {
  if (d.vel?.length) return Math.max(...d.vel.map(([x, y]) => Math.hypot(x, y)));
  return d.speed ?? 0;
}

/**
 * Kaçış mesafesi (px): alanın en kötü noktasındaki oyuncunun alandan çıkmak için yürümesi gereken en kısa yol.
 * Koni: iç teğet çember yarıçapı r·sin α / (1 + sin α) (α yarım açı; α ≥ 90° → r/2). Elips: kısa yarı eksen (alan
 * oyuncunun bulunduğu yere düşer, merkezden çıkış). Şerit/atılma: w/2 (oyuncu ortada). Mermi: çarpışma yarıçapı
 * (`hitR`, nişan doğrultusundan yana adım). Çağırma: 0 (hasar vermez).
 */
export function escapeDist(d: AtkDef, hitR: number): number {
  switch (d.shape) {
    case 'cone': {
      const r = d.r ?? 0,
        a = Math.min(90, (d.arc ?? 0) / 2) * (Math.PI / 180);
      return a >= Math.PI / 2 ? r / 2 : (r * Math.sin(a)) / (1 + Math.sin(a));
    }
    case 'zone':
      return (d.r ?? 0) * Math.min(1, d.ry ?? 1);
    case 'band':
    case 'line':
    case 'laser':
      return (d.w ?? 0) / 2;
    case 'summon':
    case 'retinue':
      return 0;
    default:
      return hitR;
  }
}

/** Hasar veren saldırı mı (çağırma ve maiyet değil). */
export const damaging = (d: AtkDef) => d.shape !== 'summon' && d.shape !== 'retinue';

/**
 * Veri doğrulayıcı: boş liste = geçerli. `spd` oyuncunun tipik (en yavaş persona) hızı; `bosses` ED'deki boss
 * türleri; `enemies` ED türleri (çağırma hedefi); `contactReach` boss türü → gövde temas erimi (r + 6, GameScene).
 * Kurallar: her boss ≥ 2 saldırı (maiyet sayılmaz); id tekil; uyarı tam sayı ms ve ≥ teleMin; kaçılabilirlik spd ×
 * uyarı ≥ kaçış mesafesi; güdümlü mermi oyuncudan yavaş; şekle özgü alanlar dolu; atılma şeridi gövde eriminden dar
 * değil; maiyet (`retinue`) boss başına en çok bir ve listenin başında (meşgul saldırı sayacını durdurmasın).
 */
export function validateAttacks(
  data: BossAtkData,
  o: { spd: number; bosses: string[]; enemies: string[]; contactReach?: Record<string, number> },
): string[] {
  const bad: string[] = [],
    { teleMin, hitR } = data.rules,
    need: Record<AtkShape, (keyof AtkDef)[]> = {
      fan: ['count', 'spread', 'speed', 'life', 'dmg', 'spr', 'tl'],
      volley: ['count', 'gap', 'speed', 'life', 'dmg', 'spr', 'tl'],
      ring: ['count', 'speed', 'life', 'dmg', 'spr'],
      spray: ['vel', 'life', 'dmg', 'spr'],
      cone: ['r', 'arc', 'dmg'],
      zone: ['r', 'ry', 'dmg'],
      band: ['w', 'dmg'],
      line: ['w', 'mul', 'dash', 'contact'],
      summon: ['spawn', 'count', 'rx', 'ry'],
      retinue: [],
      laser: ['w', 'len', 'beam', 'dmg'],
    };
  for (const b of o.bosses) if (!data.bosses[b]) bad.push(`${b}: saldırı listesi yok`);
  for (const [type, list] of Object.entries(data.bosses)) {
    if (!o.bosses.includes(type)) bad.push(`${type}: ED'de boss değil`);
    const fight = list.filter((d) => !isLead(d)).length + (data.minions?.[type] ? 1 : 0),
      leads = list.filter(isLead).length;
    if (fight < 2) bad.push(`${type}: ${fight} saldırı (en az 2)`);
    if (leads > 1) bad.push(`${type}: ${leads} maiyet (en çok 1)`);
    if (leads && !isLead(list[0])) bad.push(`${type}: maiyet listenin başında değil`);
    const ids = new Set<string>();
    for (const d of list) {
      const at = `${type}.${d.id}`;
      if (ids.has(d.id)) bad.push(`${at}: id tekrar`);
      ids.add(d.id);
      if (!need[d.shape]) {
        bad.push(`${at}: bilinmeyen şekil ${d.shape}`);
        continue;
      }
      for (const k of need[d.shape]) if (d[k] === undefined) bad.push(`${at}: ${k} eksik`);
      for (const k of d.kind ?? []) if (!o.enemies.includes(k)) bad.push(`${at}: eşlik türü ${k} ED'de yok`);
      if (!Number.isInteger(d.tele) || d.tele < teleMin)
        bad.push(`${at}: uyarı ${d.tele} ms (tam sayı, ≥ ${teleMin})`);
      if (!(d.cd > 0) || !(d.t0 >= 0)) bad.push(`${at}: cd/t0 geçersiz`);
      if (damaging(d) && !d.contact && !((d.dmg ?? 0) > 0)) bad.push(`${at}: hasar yok`);
      const esc = escapeDist(d, hitR),
        run = o.spd * teleS(d);
      if (damaging(d) && run < esc)
        bad.push(`${at}: kaçılamaz (${run.toFixed(1)} px < ${esc.toFixed(1)} px)`);
      if (d.home && projSpeed(d) >= o.spd) bad.push(`${at}: güdümlü mermi oyuncudan hızlı (${projSpeed(d)})`);
      if (d.spawn && !o.enemies.includes(d.spawn)) bad.push(`${at}: çağırma türü yok ${d.spawn}`);
      if (isLead(d) && d.count !== undefined && !(Number.isInteger(d.count) && d.count >= 0))
        bad.push(`${at}: maiyet sayısı ${d.count}`);
      if (d.shape === 'line' && o.contactReach?.[type] !== undefined && (d.w ?? 0) / 2 < o.contactReach[type])
        bad.push(`${at}: şerit (${d.w}) gövde eriminden dar (${o.contactReach[type]})`);
      if (d.shape === 'laser') {
        // dönen hattın ucu oyuncudan yavaş: hattın her yerinde yana yürüyerek önde kalınır
        const tip = (d.turn ?? 0) * (d.len ?? 0);
        if (tip >= o.spd) bad.push(`${at}: hat ucu oyuncudan hızlı döner (${tip.toFixed(1)} px/sn)`);
        if (!((d.beam ?? 0) > 0) || !((d.len ?? 0) > 0) || !((d.w ?? 0) > 0))
          bad.push(`${at}: beam/len/w geçersiz`);
      }
    }
  }
  for (const [type, m] of Object.entries(data.minions ?? {})) {
    const at = `${type}.minions`,
      types = typeof m.type === 'string' ? [m.type] : m.type;
    if (!o.bosses.includes(type)) bad.push(`${at}: ED'de boss değil`);
    if (data.bosses[type]?.some((d) => d.id === MINION_ID)) bad.push(`${at}: id tekrar`);
    if (!(m.every > 0)) bad.push(`${at}: every ${m.every}`);
    if (!(Number.isInteger(m.count) && m.count >= 1)) bad.push(`${at}: count ${m.count}`);
    if (!types.length) bad.push(`${at}: tür yok`);
    for (const k of types) if (!o.enemies.includes(k)) bad.push(`${at}: tür ${k} ED'de yok`);
    for (const k of types) if (o.bosses.includes(k)) bad.push(`${at}: tür ${k} boss`);
    const tele = m.tele ?? 800;
    if (!Number.isInteger(tele) || tele < teleMin)
      bad.push(`${at}: uyarı ${tele} ms (tam sayı, ≥ ${teleMin})`);
    if (m.rage !== undefined && !(m.rage > 0 && m.rage <= 1)) bad.push(`${at}: rage ${m.rage} (0–1)`);
    if (tele / 1000 >= m.every) bad.push(`${at}: uyarı bekleme süresinden uzun`);
  }
  return bad;
}
