import MODES_ from '../data/modes.json';
import { MODES, type AimId, type ModeId } from './mode';

/**
 * Mod başına silah nişanı (Survivor "A — Nişan", `docs/design/research/2026-12-17-survivor-mechanics-gap.md` §2.A).
 * Saf: Phaser yok. Profil verisi `modes.json aims`, mod seçimi `modes.json modes[].aim` (kamera kalıbı).
 *
 * - `auto`: profil boş; her silah bugünkü (en yakına / rastgele) nişanla, bayt bayt aynı.
 * - `skill`: profilde adı geçen silah kimliği (evrim kendi kimliğiyle: Altın Kartvizit büyük bumerang, Venti büyük
 *   yay + buz; Cenk 2026-12-18) yeni
 *   yörüngeyle atar: `facing` baktığı yöne düz seri (bıçak), `boomerang` baktığı yöne gidip yavaşlayan ve kahramana
 *   dönen kart (haç), `lob` yukarı yay çizip baktığı yöne düşen bardak (balta). Sayılar veride. `cone` (Lodos/Poyraz,
 *   T26d Cenk 2026-12-18 "alan saldırılar lodos belki yöne doğru olabilir"): yörünge silahın kendisinde kalır, yalnız
 *   yön değişir: baktığı yöndeki konide (`wd.json coneDeg`) en yakına (boss önce), konide kimse yoksa düz baktığı yöne
 *   (`systems/aim.ts coneAim`). Profilde yoksa en yakın düşmana (bugünkü).
 *
 * Silah değiştiricisi (Tadil / imza) kendi nişanını söylüyorsa (Kartvizit "Hedefli Network" `aim`, Latte "Sıra
 * Beklemem" `line`, "Etkileşim Odaklı" `crowd`) o kazanır: seçilen kartın kimliği bozulmaz (`weapons.ts` çağrı yeri).
 */
export interface AimFacing {
  by: 'facing';
  /** mermi hızı (px/sn; Tadil `spd` ezer) */
  spd: number;
  /** ömür (sn) */
  life: number;
  /** yelpaze adımı (rad) */
  fan: number;
}
export interface AimBoomerang {
  by: 'boomerang';
  /** en uzak nokta (px): doğrusal yavaşlamayla `out` sn'de durur */
  range: number;
  /** gidiş süresi (sn) */
  out: number;
  /** dönüş azami hızı (px/sn) */
  back: number;
  /** dönüşte 0'dan `back`'e çıkış süresi (sn) */
  ramp: number;
  /** yelpaze adımı (rad) */
  fan: number;
  /** kahramana bu kadar yaklaşınca yakalanır (px) */
  catchR: number;
  /** güvenlik: en uzun ömür (sn) */
  maxLife: number;
  /** dönüşte delme hakkı yenilenir (gidişte ve dönüşte vurur) */
  refill: boolean;
}
export interface AimLob {
  by: 'lob';
  /** iniş uzaklığı (px, baktığı yönde) */
  dist: number;
  /** uçuş süresi (sn) */
  T: number;
  /** yay yüksekliği (px; eski kavis 18) */
  arcH: number;
  /** bardaklar arası yelpaze adımı (rad) */
  fan: number;
  /** inişte buz: R × sıçrama r, ömür sn, tik hasarı × hasar, oranlı yavaşlatma (Tadil A Buzlu Zemin varsa o) */
  ice: { R: number; life: number; dmg: number; slow: number } | null;
}
/** Koni nişanı (Lodos/Poyraz): sayı yok; açı silah verisinde (`wd.json coneDeg`), menzil silahın `len + 20`. */
export interface AimCone {
  by: 'cone';
}
/**
 * Karşı darbe (imza ilk dalga, Timur Avuç İçi / Tek Ders; `systems/sig-fire.ts`): `reach` px içindeki en yakına
 * (boss önce) vurur; sıradan düşman `spd` px/sn ile kahramandan uzağa fırlar, hız `fly` sn'de doğrusal sıfırlanır.
 * Uçarken mermidir: `hitR` px içindeki düşmana silah hasarı × `ratio` vurur, en çok `pierce` kişi. `chain` > 0
 * (evrim): çarpılan sıradan düşman da (bir kuşak, `chain` kuşağa dek) aynı yöne fırlar.
 */
export interface AimCounter {
  by: 'counter';
  reach: number;
  spd: number;
  fly: number;
  hitR: number;
  ratio: number;
  pierce: number;
  chain: number;
  /** darbe sıçraması: hedef çevresindekilere hasar × splash (bugünkü Avuç İçi 0,4) */
  splash: number;
}
/**
 * Seken tepsi (imza ilk dalga, Murat Tepsi Turu / Çay Ocağı; `systems/sig-fire.ts`): yörünge yerine kahraman merkezli
 * görüş kutusunda (`edge` px içeri) düz giden, kenardan ve değdiği düşmandan seken tepsi. Kırılmaz. Sayı ve hız
 * kademe dizisi (`n`, `spd`; son eleman tekrarlanır). Aynı düşmana en sık `hitCd` sn'de bir vurur.
 */
export interface AimBounce {
  by: 'bounce';
  n: number | number[];
  spd: number | number[];
  hitR: number;
  hitCd: number;
  edge: number;
  /** düşmandan düşmana: değdiği düşmandan sonra bu px içindeki sıradakine yönelir (0 = aynasal sekme) */
  seek: number;
}
/**
 * Dönüştürme (S2, Nuri Gül / Buket; `systems/sig-fire.ts charmFire`): gülün değdiği sıradan düşman `sec` sn kahramanın
 * tarafına geçer (bugünkü `convert`), `every` sn'de bir `seek` px içindeki en yakın düşmana yönelir ve değince silah
 * hasarı × `mul` vurur. `burst` > 0: tarafa geçmişken ölen düşmandan en yakınlara o kadar yeni gül saçılır (Buket).
 */
export interface AimCharm {
  by: 'charm';
  sec: number;
  every: number;
  mul: number;
  seek: number;
  burst: number;
  /** müttefik her vuruşta hedefin temas hasarı × `recoil` can kaybeder (dövüşerek ölür; Buket saçılması buna bağlı) */
  recoil: number;
}
/**
 * Çatallanan mesaj (imza ikinci dalga, Hüseyin Gruba Yaz / Herkese Yanıtla; `systems/sig-spread.ts forkFire`): `range` px
 * içindeki en yakına (boss önce) gider; `gap` sn'de bir kuşak ilerler: alan her düşmandan `hop` px içindeki, mesajı
 * almamış en yakın `split` kişiye bölünür. `gen` kuşak (ilk alan 1. kuşak; 0 = sınırsız), toplam en çok `cap` hedef.
 * Hasar kuşak başına × `grow`, en çok × `growMax`. `gen`, `split`, `cap` kademe dizisi olabilir.
 */
export interface AimFork {
  by: 'fork';
  range: number;
  hop: number;
  gap: number;
  gen: number | number[];
  split: number | number[];
  cap: number | number[];
  grow: number;
  growMax: number;
}
/**
 * İzini süren dublör (imza ikinci dalga, Mehmet Kopyalar / Ajans; `systems/sig-spread.ts shadowFire`): `n` dublör (kademe;
 * + Adet, en çok `max`) kahramanın yürüdüğü yolda geride: ilki `gap0` px, sonrakiler `gap` px arayla; `every` sn'de bir
 * çevresine vurur. `life` sn yaşar, her atışta yenilenir (0 = kalıcı). Vuruş `wd.json dmg` × `mul` (kademe): eski
 * kopyalar üst üste birikirdi (sv 3'te ~5, Ajans'ta ~11 birden), dublör sayısı sabit. Yarıçap `wd.json r` × `rMul`;
 * değen sıradan düşman `push` px savrulur (0 = yok). Yakın Takip dalı: aralık × `closeGap`, vuruş arası × `closeEvery`.
 */
export interface AimShadow {
  by: 'shadow';
  n: number | number[];
  max: number;
  gap0: number;
  gap: number;
  life: number;
  every: number;
  mul: number | number[];
  rMul: number;
  push: number;
  closeGap: number;
  closeEvery: number;
}
/**
 * Gecikmeli söz (ikinci dalga, Serkan Hallederiz / Hallettik; `systems/sig-place.ts`): `reach` px içindeki en yakınlara
 * (boss önce) yere söz konur, `T` sn sonra patlar; yarıçap silahınki × `rMul`, kahramana yarıçap × `near`'dan yakın
 * konmaz. `miss` olasılıkla hiç patlamaz (evrim `sure`: hiç). `chain` > 0: patlayan söz `seek` px içindeki en yakına
 * hasarı × `chainMul` yeni söz doğurur, en çok `chain` kuşak. `cap` yerdeki söz tavanı, `say` kaç tutulan sözde bir yazı.
 */
export interface AimPromise {
  by: 'promise';
  reach: number;
  T: number;
  rMul: number;
  near: number;
  miss: number;
  chain: number;
  chainMul: number;
  seek: number;
  cap: number;
  say: number;
}
/**
 * Dikilen levha (ikinci dalga, Hale Sessize Al / Rahatsız Etmeyin; `systems/sig-place.ts`): `near` px içinde tehdit
 * varsa bulunduğu yere levha, en sık `every` sn'de bir, `life` sn durur, en çok `n` (yenisi en eskisini kaldırır).
 * Nabız aralığı silahın beklemesi, alanı yarıçapı × `rMul`; değdiği `slowT` sn yavaşlar. Yarıçap × `gap`'ten yakına ya
 * da düşman gören levhanın alanına ikincisi dikilmez. `link` > 0 (evrim): o kadar px içindeki levhalar arasında hat;
 * `lineEvery` sn'de bir hattın `lineW` px yakınındakine nabız hasarı × `lineMul` + yavaşlatma. `lit` nabız karesi (sn).
 */
export interface AimSign {
  by: 'sign';
  n: number;
  life: number;
  every: number;
  near: number;
  gap: number;
  rMul: number;
  slowT: number;
  lit: number;
  link: number;
  lineW: number;
  lineEvery: number;
  lineMul: number;
}
export type AimDef =
  | AimFacing
  | AimBoomerang
  | AimLob
  | AimCone
  | AimCounter
  | AimBounce
  | AimCharm
  | AimFork
  | AimShadow
  | AimPromise
  | AimSign;
export type AimProfile = Readonly<Record<string, AimDef>>;

export const AIMS = MODES_.aims as unknown as Record<AimId, AimProfile>;

export const aimOf = (mode: ModeId): AimProfile => AIMS[MODES[mode]?.aim] ?? AIMS.auto;

/**
 * Run'ın nişan profili. Kamera kuralıyla aynı (`ui/camera-mode.ts cameraFor`): mülakatsız Survivor eski takvimli
 * gündür (Hikâye motoru; bot/kapının gün satırları), Hikâye'ninkini alır. Mülakat Günü `survivor`'unkini.
 */
export const aimFor = (cfg: { mode: ModeId; iv?: boolean } | undefined): AimProfile =>
  cfg ? aimOf(cfg.mode === 'survivor' && !cfg.iv ? 'story' : cfg.mode) : AIMS.auto;

/** Silahın bu profildeki nişanı; yoksa null (bugünkü davranış). */
export const aimDef = (p: AimProfile, id: string): AimDef | null => p[id] ?? null;

const pos = (v: unknown) => typeof v === 'number' && v > 0 && Number.isFinite(v);
/** Pozitif sayı ya da boş olmayan pozitif sayı dizisi (kademe başına değer). */
const posLv = (v: unknown) => (Array.isArray(v) ? v.length > 0 && v.every(pos) : pos(v));
/** Kademe dizisinden değer (`i` taşarsa son eleman); tekil sayı da olur. */
export const lvOf = (v: number | number[], i: number): number =>
  Array.isArray(v) ? v[Math.max(0, Math.min(i, v.length - 1))] : v;

/**
 * Yörünge silahın kendisinde mi (koni, karşı darbe, seken tepsi, dönüştürme, çatal, dublör, söz, levha): `aimFire`
 * atlar, silah kendi yolunu sorar.
 */
export const ownPath = (d: AimDef | null): d is Exclude<AimDef, AimFacing | AimBoomerang | AimLob> =>
  d?.by === 'cone' ||
  d?.by === 'counter' ||
  d?.by === 'bounce' ||
  d?.by === 'charm' ||
  d?.by === 'fork' ||
  d?.by === 'shadow' ||
  d?.by === 'promise' ||
  d?.by === 'sign';

/** Silah bu profilde koni nişanıyla mı (Lodos/Poyraz; `weapons.ts lodos`)? */
export const isCone = (p: AimProfile, id: string): boolean => aimDef(p, id)?.by === 'cone';

/**
 * `modes.json aims` doğrulaması. `weapons`: tanımlı silah kimlikleri (`WD`); `coneDeg`: silahın koni açısı (koni
 * nişanında > 0 olmalı; verilmezse denetlenmez).
 */
export function validateAims(weapons: readonly string[], coneDeg?: (id: string) => unknown): string[] {
  const err: string[] = [];
  if (!AIMS.auto || Object.keys(AIMS.auto).length) err.push('auto profili boş olmalı');
  for (const [pid, prof] of Object.entries(AIMS))
    for (const [w, d] of Object.entries(prof)) {
      const at = `${pid}.${w}`;
      if (!weapons.includes(w)) err.push(`${at}: bilinmeyen silah`);
      const nums: Record<AimDef['by'], string[]> = {
        facing: ['spd', 'life'],
        boomerang: ['range', 'out', 'back', 'ramp', 'catchR', 'maxLife'],
        lob: ['dist', 'T', 'arcH'],
        cone: [],
        counter: ['reach', 'spd', 'fly', 'hitR', 'ratio', 'pierce', 'splash'],
        bounce: ['hitR', 'hitCd', 'edge'],
        charm: ['sec', 'every', 'mul', 'seek'],
        fork: ['range', 'hop', 'gap', 'grow', 'growMax'],
        shadow: ['max', 'gap0', 'gap', 'every', 'rMul', 'closeGap', 'closeEvery'],
        promise: ['reach', 'T', 'rMul', 'near', 'cap', 'say'],
        sign: ['n', 'life', 'every', 'near', 'gap', 'rMul', 'slowT', 'lit'],
      };
      const need = nums[d.by];
      if (!need) {
        err.push(`${at}: by geçersiz`);
        continue;
      }
      for (const k of need)
        if (!pos((d as unknown as Record<string, unknown>)[k])) err.push(`${at}.${k} > 0 değil`);
      if (d.by === 'cone') {
        if (coneDeg && !pos(coneDeg(w))) err.push(`${at}: wd.json coneDeg > 0 değil`);
        continue;
      }
      if (d.by === 'counter') {
        if (!(Number.isInteger(d.chain) && d.chain >= 0)) err.push(`${at}.chain ≥ 0 tam sayı değil`);
        if (!Number.isInteger(d.pierce)) err.push(`${at}.pierce tam sayı değil`);
        continue;
      }
      if (d.by === 'charm') {
        if (!(Number.isInteger(d.burst) && d.burst >= 0)) err.push(`${at}.burst ≥ 0 tam sayı değil`);
        if (!(typeof d.recoil === 'number' && d.recoil >= 0 && Number.isFinite(d.recoil)))
          err.push(`${at}.recoil ≥ 0 değil`);
        continue;
      }
      if (d.by === 'fork') {
        for (const k of ['split', 'cap'] as const)
          if (!posLv(d[k]) || ![d[k]].flat().every(Number.isInteger))
            err.push(`${at}.${k} kademe dizisi geçersiz`);
        if (![d.gen].flat().every((g) => Number.isInteger(g) && g >= 0) || ![d.gen].flat().length)
          err.push(`${at}.gen ≥ 0 tam sayı değil`);
        continue;
      }
      if (d.by === 'shadow') {
        if (!posLv(d.n) || ![d.n].flat().every((n) => Number.isInteger(n) && n <= d.max))
          err.push(`${at}.n kademe dizisi geçersiz`);
        if (!posLv(d.mul)) err.push(`${at}.mul kademe dizisi geçersiz`);
        if (!(typeof d.push === 'number' && d.push >= 0 && Number.isFinite(d.push)))
          err.push(`${at}.push ≥ 0 değil`);
        if (!(typeof d.life === 'number' && d.life >= 0 && Number.isFinite(d.life)))
          err.push(`${at}.life ≥ 0 değil`);
        continue;
      }
      if (d.by === 'promise') {
        if (!(d.miss >= 0 && d.miss <= 1)) err.push(`${at}.miss 0..1 değil`);
        if (!(Number.isInteger(d.chain) && d.chain >= 0)) err.push(`${at}.chain ≥ 0 tam sayı değil`);
        if (d.chain > 0 && !(pos(d.seek) && pos(d.chainMul))) err.push(`${at}: zincir sayıları geçersiz`);
        continue;
      }
      if (d.by === 'sign') {
        if (!Number.isInteger(d.n)) err.push(`${at}.n tam sayı değil`);
        if (d.link !== 0 && ![d.link, d.lineW, d.lineEvery, d.lineMul].every(pos))
          err.push(`${at}: hat sayıları geçersiz`);
        continue;
      }
      if (d.by === 'bounce') {
        if (!posLv(d.n) || ![d.n].flat().every(Number.isInteger)) err.push(`${at}.n kademe dizisi geçersiz`);
        if (!posLv(d.spd)) err.push(`${at}.spd kademe dizisi geçersiz`);
        if (!(typeof d.seek === 'number' && d.seek >= 0 && Number.isFinite(d.seek)))
          err.push(`${at}.seek ≥ 0 değil`);
        continue;
      }
      if (!(typeof d.fan === 'number' && d.fan >= 0)) err.push(`${at}.fan geçersiz`);
      if (d.by === 'boomerang' && d.maxLife <= d.out) err.push(`${at}: maxLife ≤ out`);
      if (d.by === 'lob' && d.ice && !(pos(d.ice.R) && pos(d.ice.life) && d.ice.slow >= 0 && d.ice.dmg >= 0))
        err.push(`${at}.ice geçersiz`);
    }
  for (const m of Object.values(MODES)) if (!AIMS[m.aim]) err.push(`${m.id}: nişan yok ${m.aim}`);
  return err;
}

/** `n` mermiden `k`'ncısının açısı: `base` ortada, `step` aralıkla simetrik yelpaze. */
export const fanAngle = (base: number, k: number, n: number, step: number) => base + (k - (n - 1) / 2) * step;

/** Bakış vektörünün açısı; bozuk vektör (0/NaN) sağ. */
export const dirAngle = (d: { x: number; y: number }) =>
  Number.isFinite(d.x) && Number.isFinite(d.y) && (d.x || d.y) ? Math.atan2(d.y, d.x) : 0;

/** Bumerang uçuş durumu (`projectiles.ts Shot.bo`). */
export interface Boom {
  /** gidiş birim yönü */
  ux: number;
  uy: number;
  /** çıkış hızı (px/sn) = 2 · range / out */
  v0: number;
  out: number;
  back: number;
  ramp: number;
  catchR: number;
  maxLife: number;
  /** yaş (sn) */
  age: number;
  /** delme hakkı (dönüşte yenilenecekse) */
  pierce: number | null;
}

export const boomOf = (d: AimBoomerang, a: number, pierce: number): Boom => ({
  ux: Math.cos(a),
  uy: Math.sin(a),
  v0: (2 * d.range) / d.out,
  out: d.out,
  back: d.back,
  ramp: d.ramp,
  catchR: d.catchR,
  maxLife: d.maxLife,
  age: 0,
  pierce: d.refill ? pierce : null,
});

/** Gidiş hızı `age` anında: doğrusal yavaşlama, `out`'ta 0. */
export const boomSpeed = (b: Pick<Boom, 'v0' | 'out'>, age: number) => b.v0 * Math.max(0, 1 - age / b.out);

/**
 * Bumerangı `dt` ilerletir (saf; `sh` yerinde değişir). Gidiş: bakış yönünde yavaşlar. `out`'ta döner (dönüş anı
 * `true` döner: isabet kümesi sıfırlanır, delme yenilenir). Dönüş: kahramana (`hx, hy`) doğru `ramp` sn'de `back`
 * hızına çıkar; `catchR` içinde ya da `maxLife`'ta biter (`dead`). Hız vektörü (`vx, vy`) isabet itmesi için güncel.
 */
export function boomStep(
  sh: { x: number; y: number; vx?: number; vy?: number; back?: boolean; dead?: boolean; bo?: Boom },
  hx: number,
  hy: number,
  dt: number,
): boolean {
  const b = sh.bo;
  if (!b || !(dt > 0)) return false;
  const a0 = b.age;
  b.age += dt;
  let turned = false;
  if (!sh.back) {
    // gidişte kat edilen yol: hız doğrusal azaldığı için ortalama hız × süre (dt büyük de olsa en uzak noktayı aşmaz)
    const t1 = Math.min(b.age, b.out),
      d = ((boomSpeed(b, a0) + boomSpeed(b, t1)) / 2) * Math.max(0, t1 - a0),
      v = boomSpeed(b, b.age);
    sh.x += b.ux * d;
    sh.y += b.uy * d;
    sh.vx = b.ux * v;
    sh.vy = b.uy * v;
    if (b.age >= b.out) {
      sh.back = true;
      turned = true;
    }
  } else {
    const dx = hx - sh.x,
      dy = hy - sh.y,
      L = Math.hypot(dx, dy);
    if (!(L > b.catchR)) {
      sh.dead = true;
      return false;
    }
    const v = b.back * Math.min(1, (b.age - b.out) / b.ramp),
      step = Math.min(L, v * dt);
    sh.x += (dx / L) * step;
    sh.y += (dy / L) * step;
    sh.vx = (dx / L) * v;
    sh.vy = (dy / L) * v;
  }
  if (b.age >= b.maxLife) sh.dead = true;
  return turned;
}

/** Balta yayının iniş noktası: `from`'dan `a` açısında `dist` px. */
export const lobLand = (fx: number, fy: number, a: number, dist: number) => ({
  x: fx + Math.cos(a) * dist,
  y: fy + Math.sin(a) * dist,
});
