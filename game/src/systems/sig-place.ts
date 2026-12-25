import type Phaser from 'phaser';
import { WD, type ModFx } from '../data';
import type { GameScene, Enemy } from '../scenes/GameScene';
import { BRUSH } from '../art/brush-table';
import {
  BRACKET,
  DASH,
  HUSH_DIRS,
  HUSH_K,
  HUSH_STEP,
  hushDir,
  sigFrames,
  stain,
  type Disc,
  type Rim,
} from '../art/sig-art';
import { Access } from '../ui/access';
import { aimDef, aimFor, type AimPromise, type AimSign } from './aim-modes';
import { MARK_CAP, brushRing, brushSeal } from './brush-view';
import { bugSpeed } from './bugs';
import { slowMul } from './faz2';
import { NOTIFY } from './notify';
import { reach } from './room-solid';
import { leadSpot, links, segDist, signFits, type Spot } from './sig-spots';
import { Sound } from './sound';
import { VfxImgPool } from './vfx';

/**
 * İmza silahı ikinci dalga, yere konanlar (Cenk 2026-12-25 "Evet, başla"; `docs/design/2026-12-18-signature-weapons.md`
 * §2). Yalnız Mülakat Günü (`modes.json aims.skill`): Hallederiz gecikmeli söz (`by: 'promise'`), Sessize Al sabit levha
 * (`by: 'sign'`). `weapons.ts` iki silahın başında tek satır; profilde yoksa `false`, silah bugünkü yolunda bayt bayt
 * aynı. Saf hesap `sig-spots.ts`.
 *
 * Durum oyuncu nesnesine (`s.p`, her run yeni) ve temel silaha bağlı: evrimleşince yerdeki sözler ve levhalar kalır.
 * RNG: `s.hit` içindeki + söz başına bugünkü "sonra bakarız" zarı (`miss`). Çizim `drawPlaced` (GameScene `drawFx`).
 */
interface Vow extends Spot {
  id: string;
  t: number;
  T: number;
  R: number;
  dmg: number;
  /** zincir kuşağı (0 = elden) */
  gen: number;
}
interface Sign extends Spot {
  /** yaş ve ömür (sn) */
  t: number;
  life: number;
  /** nabız karesi kalan süre ve tamı (yalnız çizim) */
  lit: number;
  lit0: number;
}
/** Kalkan levha ya da tutulmayan söz: kısa son kareler (yalnız çizim). */
interface Gone extends Spot {
  sign: boolean;
  at: number;
}
interface Placed {
  vows: Vow[];
  /** tutulan söz sayacı ("Hallettik" yazısı) */
  kept: number;
  signs: Sign[];
  /** levhanın bugünkü alan yarıçapı (çizim) */
  R: number;
  /** yeni levhaya kalan (sn) */
  wait: number;
  /** sıradaki hat vuruşuna kalan (sn) */
  line: number;
  lines: [Sign, Sign][];
  gone: Gone[];
}
const PLACED = new WeakMap<object, Placed>();
const placed = (s: GameScene): Placed => {
  let q = PLACED.get(s.p);
  if (!q)
    PLACED.set(s.p, (q = { vows: [], kept: 0, signs: [], R: 0, wait: 0, line: 0, lines: [], gone: [] }));
  return q;
};
/** son kareler listesi: çizim ayıklar, çizim yoksa en çok 24 tutulur */
const leave = (s: GameScene, q: Placed, g: Spot, sign: boolean) => {
  if (q.gone.length >= 24) q.gone.shift();
  q.gone.push({ x: g.x, y: g.y, sign, at: s.rt });
};
const lv = (v: unknown, i: number): number =>
  Array.isArray(v) ? (v as number[])[Math.min(i, v.length - 1)] : ((v as number | undefined) ?? 0);
/** alan merkezi ayaktan bu kadar yukarıda: `query` görüş hattını tam yer noktasından sorar */
const UP = 6;
/** hedef yokken yoklama aralığı (sn) */
const POLL = 0.1;

// ---------- Hallederiz: gecikmeli söz ----------

/** Hedefin söz patlayana dek varacağı yer; duvarın ardına düşerse hedefin şimdiki yeri. */
function vowSpot(s: GameScene, e: Enemy, T: number, min: number): Spot {
  const p = s.p,
    go = s.room?.steer(e.x, e.y) ?? p,
    dx = go.x - e.x,
    dy = go.y - e.y,
    L = Math.hypot(dx, dy) || 1,
    sp = (e.spd || 0) * bugSpeed(e, e.slow > 0) * slowMul(e) * (s.camK ?? 1),
    left = Math.max(0, T - Math.max(0, e.stun || 0)), // sersem kalkana dek yürümez
    [vx, vy] = e.line ? [e.line.vx, e.line.vy] : [(dx / L) * sp, (dy / L) * sp],
    at = leadSpot(e.x, e.y, vx, vy, left, p.x, p.y, min);
  return !s.room || (reach(s, at) && !s.room.wallAt(at.x, at.y)) ? at : { x: e.x, y: e.y };
}

function addVow(
  s: GameScene,
  q: Placed,
  A: AimPromise,
  id: string,
  e: Enemy,
  R: number,
  dmg: number,
  gen: number,
) {
  if (q.vows.length >= A.cap) return;
  q.vows.push({ ...vowSpot(s, e, A.T, R * A.near), id, t: 0, T: A.T, R, dmg, gen });
}

/** Süresi dolan söz: tutulmaz ("Sonra bakarız") ya da patlar; evrimde en yakındakine yeni söz doğurur. */
function keepVow(s: GameScene, q: Placed, A: AimPromise, v: Vow) {
  if (!WD[v.id]?.sure && s.rng.next() < A.miss) {
    s.floatText(v.x, v.y - 14, 'Sonra bakarız', '#b9bec8');
    leave(s, q, v, false);
    return;
  }
  let boss = false;
  s.query(v.x, v.y - UP, v.R, (e) => {
    boss ||= !!e.boss;
    s.hit(e, v.dmg, e.x - v.x, e.y - v.y, v.id);
  });
  brushSeal(s, v.id, v.x, v.y - UP, v.R, v.gen, boss);
  Sound.weapon(v.id, s.persona);
  if (++q.kept % A.say === 0) s.floatText(v.x, v.y - 16, 'Hallettik', '#5be0a3');
  if (v.gen >= A.chain) return;
  const next = s.nearest(v.x, v.y, 1, A.seek)[0];
  if (next) addVow(s, q, A, v.id, next, v.R, v.dmg * A.chainMul, v.gen + 1);
}

/** Hallederiz / Hallettik (Mülakat Günü). Profilde yoksa `false`. */
export function promiseFire(s: GameScene, id: string, i: number, dt: number): boolean {
  const A = aimDef(aimFor(s.cfg), id);
  if (A?.by !== 'promise') return false;
  const p = s.p,
    W = WD[id],
    R = lv(W.r, i) * p.areaMul * A.rMul,
    q = placed(s);
  s.brush?.want(id, R, 'seal');
  if (q.vows.length) {
    const due: Vow[] = [];
    for (const v of q.vows) if ((v.t += dt) >= v.T) due.push(v);
    if (due.length) {
      q.vows = q.vows.filter((v) => v.t < v.T); // önce yer açılır: doğan söz tavana takılmasın
      for (const v of due) keepVow(s, q, A, v);
    }
  }
  if (s.wt[id] > 0) return true;
  const ts = s.nearest(p.x, p.y, lv(W.n, i) + (p.nAdd ?? 0), A.reach); // menzilde boss varsa ilk söz ona
  if (!ts.length) {
    s.wt[id] = POLL;
    return true;
  }
  for (const t of ts) addVow(s, q, A, id, t, R, lv(W.dmg, i), 0);
  s.attackAnim();
  s.wt[id] = lv(W.cd, i) * p.cdMul;
  return true;
}

// ---------- Sessize Al: dikilen levha ----------

const inArea = (s: GameScene, g: Spot, R: number, b: { x: number; y: number; dead?: boolean }) =>
  !b.dead && (b.x - g.x) ** 2 + (b.y - (g.y - UP)) ** 2 <= R * R && reach(s, b, g);

/** Levhanın alanında düşman var mı. */
function busy(s: GameScene, g: Spot, R: number): boolean {
  let any = false;
  s.query(g.x, g.y - UP, R, () => (any = true));
  return any;
}

/** Bir levhanın nabzı: bugünkü dalganın etkisi, merkezi levha. Alanı boşsa `false` (boşa nabız yok). */
function pulse(
  s: GameScene,
  id: string,
  g: Sign,
  R: number,
  dmg: number,
  A: AimSign,
  M: ModFx | undefined,
  got: Set<Enemy>,
): boolean {
  const p = s.p,
    hush: Enemy[] = [];
  let any = false;
  s.query(g.x, g.y - UP, R, (e) => {
    if (got.has(e)) return; // iki levhanın kesişiminde tek vuruş
    got.add(e);
    any = true;
    if (hush.length < MARK_CAP && !e.boss) hush.push(e);
    s.hit(e, dmg, e.x - p.x, e.y - p.y, id, true); // itme kahramandan uzağa
    if (e.boss) return;
    e.slow = Math.max(e.slow, A.slowT);
    if (M?.notifyStun && NOTIFY.has(e.type)) e.stun = Math.max(e.stun || 0, M.notifyStun);
  });
  if (M?.clearBul) for (const b of s.ebul) if (inArea(s, g, R, b)) any = b.dead = true;
  if (!any) return false;
  g.lit = g.lit0 = A.lit;
  brushRing(s, id, g.x, g.y - UP, R, !!M?.aura, M?.aura ? undefined : hush);
  return true;
}

/** Sessizlik hattı (evrim): levha çiftleri arasındaki doğruda duran yavaşlar ve hasar alır; duvar hattı keser. */
function hushLines(s: GameScene, id: string, q: Placed, dmg: number, A: AimSign, dt: number) {
  q.lines = links(q.signs, A.link).filter(([a, b]) => !s.room || reach(s, b, a));
  q.line -= dt;
  if (q.line > 0 || !q.lines.length) return;
  q.line = A.lineEvery;
  const got = new Set<Enemy>();
  for (const [a, b] of q.lines) {
    const x = (a.x + b.x) / 2,
      y = (a.y + b.y) / 2;
    s.query(x, y - UP, Math.hypot(a.x - b.x, a.y - b.y) / 2 + A.lineW, (e) => {
      if (got.has(e) || segDist(e.x, e.y, a, b) > A.lineW + e.r) return;
      got.add(e);
      s.hit(e, dmg * A.lineMul, 0, 0, id, true);
      if (!e.boss) e.slow = Math.max(e.slow, A.slowT);
    });
  }
}

/**
 * Sessize Al / Rahatsız Etmeyin (Mülakat Günü). Profilde yoksa `false`. Bekleme (`s.wt`, kart ve kademe çarpanlarıyla)
 * nabzın saatidir; dikme aralığı `every`. Dallar: Ruhen Yokum (`aura`) sık, zayıf, sade nabız; Görmezden Geldim
 * (`notifyStun`) ve Duymadım Say (`clearBul`) levhanın alanında.
 */
export function signFire(s: GameScene, id: string, i: number, dt: number, M: ModFx | undefined): boolean {
  const A = aimDef(aimFor(s.cfg), id);
  if (A?.by !== 'sign') return false;
  const p = s.p,
    W = WD[id],
    q = placed(s),
    R = (q.R = lv(W.r, i) * p.areaMul * (M?.rMul ?? 1) * A.rMul),
    dmg = lv(W.dmg, i) * (M?.dmgMul ?? 1);
  s.brush?.want(id, R);
  for (const g of q.signs) {
    g.t += dt;
    g.lit -= dt;
    if (g.t >= g.life) leave(s, q, g, true);
  }
  q.signs = q.signs.filter((g) => g.t < g.life);
  q.wait -= dt;
  if (q.wait <= 0) {
    q.wait = POLL;
    const threat =
      s.nearest(p.x, p.y, 1, A.near).length > 0 ||
      (!!M?.clearBul && s.ebul.some((b) => inArea(s, p, A.near, b)));
    if (threat && signFits(p, q.signs, R, R * A.gap, (g) => busy(s, g, R))) {
      q.signs.push({ x: p.x, y: p.y, t: 0, life: A.life * (p.durMul ?? 1), lit: 0, lit0: 1 });
      while (q.signs.length > A.n) leave(s, q, q.signs.shift()!, true); // yenisi en eskisini kaldırır
      q.wait = A.every;
      s.attackAnim();
      s.wt[id] = Math.min(s.wt[id], 0); // dikildiği an susturur
    }
  }
  if (s.wt[id] <= 0) {
    const got = new Set<Enemy>();
    let any = false;
    for (const g of q.signs) if (pulse(s, id, g, R, dmg, A, M, got)) any = true;
    s.wt[id] = any ? lv(W.cd, i) * p.cdMul * (M?.cdMul ?? 1) : POLL;
    if (any && !M?.aura) Sound.weapon(id, s.persona);
  }
  hushLines(s, id, q, dmg, A, dt);
  return true;
}

// ---------- çizim ----------

const ART = 'sig_art';
/** kare adı → çapa payı */
const ORG: Record<string, readonly [number, number]> = {};
/** Kareler (`art/sig-art.ts`) oyun başına bir kez dokuya; silah kuşanıldığı ilk karede, ilk sözden önce. */
function artTex(s: GameScene): boolean {
  if (s.textures.exists(ART)) return true;
  const F = sigFrames(),
    W = 256,
    at: [number, number][] = [];
  let x = 0,
    y = 0,
    row = 0;
  for (const f of F) {
    if (x + f.w > W) {
      x = 0;
      y += row + 1;
      row = 0;
    }
    at.push([x, y]);
    x += f.w + 1;
    row = Math.max(row, f.h);
  }
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = y + row;
  const g = cv.getContext('2d');
  if (!g) return false;
  const im = g.createImageData(W, cv.height),
    px = new Uint32Array(im.data.buffer); // küçük uçlu: ABGR
  F.forEach((f, n) => {
    for (let j = 0, i = 0; j < f.h; j++)
      for (let k = 0; k < f.w; k++, i++) {
        const c = f.px[i];
        if (c >= 0)
          px[(at[n][1] + j) * W + at[n][0] + k] =
            (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)) >>> 0;
      }
  });
  g.putImageData(im, 0, 0);
  const t = s.textures.addCanvas(ART, cv);
  if (!t) return false;
  F.forEach((f, n) => {
    t.add(f.name, 0, at[n][0], at[n][1], f.w, f.h);
    ORG[f.name] = [f.ax / f.w, f.ay / f.h];
  });
  return true;
}
const names = (p: string, n: number) => Array.from({ length: n }, (_, i) => `${p}_${i}`);
const VOW = names('vow', 6),
  MINI = names('mini', 6),
  DROP = names('drop', 3),
  S_IN = names('sign_in', 3),
  S_ON = names('sign_on', 2),
  S_HIT = names('sign_hit', 3),
  S_OUT = names('sign_out', 3),
  HUSH = Array.from({ length: HUSH_DIRS }, (_, d) => names(`hush_${d}`, HUSH_K));
/** hattaki dalga: yüksekten düze, geri (döşeme sırası + zaman) */
const WAVE = [0, 1, 2, 3, 2, 1];
/** patlamak üzere (sn); levhanın dikilmesi, kalkması / sözün buruşması (sn); hattın karesi (sn) */
const WARN = 0.3,
  PLANT = 0.2,
  GONE = 0.3,
  WAVE_DT = 0.11;
/** ömrün son bu kadar sn'si soluk */
const FADE = 1;
/** zemin izi: gölgenin üstünde, fırça izlerinin ve boss uyarılarının altında (`brush-view.ts LOW_D`) */
const AREA_D = -8e5 - 0.4,
  LINE_D = -8e5 - 0.35,
  /** balon kalabalığın üstünde (mermi katmanı), fırça efektlerinin altında */
  VOW_D = 1e5;

interface View {
  area: Phaser.GameObjects.Graphics;
  /** çizili izin özeti: değişmedikçe yeniden kurulmaz */
  key: number;
  line: VfxImgPool;
  sign: VfxImgPool;
  vow: VfxImgPool;
}
const VIEW = new WeakMap<object, View>();
const hue = (id: string, k: number) => parseInt((BRUSH[id]?.ramp[k] ?? '#ffffff').slice(1), 16);
const mix = (h: number, v: number) => (Math.imul(h, 31) + Math.round(v)) | 0;
const PT = { x: 0, y: 0 };

/** Bir grup diski tek leke olarak boya. */
function paint(
  g: Phaser.GameObjects.Graphics,
  D: Disc[],
  rim: Rim,
  c: number,
  a: number,
  c2: number,
  a2: number,
) {
  const e: number[] = [];
  g.fillStyle(c, a);
  stain(
    D,
    rim,
    (x, y, w, h) => g.fillRect(x, y, w, h),
    (x, y, w) => e.push(x, y, w),
  );
  g.fillStyle(c2, a2);
  for (let i = 0; i < e.length; i += 3) g.fillRect(e[i], e[i + 1], e[i + 2], 1);
}
const soon = (v: Vow) => v.T - v.t <= WARN;
const fading = (k: Sign) => k.life - k.t < FADE;
/** Alan izleri: yalnız elden konan sözler (zincirdekiler balonla yetinir) ve levhalar; liste değişince kurulur. */
function drawAreas(s: GameScene, q: Placed, w: View, VA: number) {
  let key = mix(7, VA * 100);
  for (const v of q.vows)
    if (!v.gen && s.onScreen(v, v.R + 20)) key = mix(mix(mix(mix(key, v.x), v.y), v.R), soon(v) ? 1 : 2);
  for (const k of q.signs)
    if (s.onScreen(k, q.R + 20)) key = mix(mix(mix(mix(key, k.x), k.y), q.R), fading(k) ? 3 : 4);
  if (key === w.key) return;
  w.key = key;
  w.area.clear();
  const disc = (o: Spot, r: number): Disc => ({
      x: Math.round(o.x),
      y: Math.round(o.y) - UP,
      r: Math.round(r),
    }),
    vows = q.vows.filter((v) => !v.gen && s.onScreen(v, v.R + 20)),
    signs = q.signs.filter((k) => s.onScreen(k, q.R + 20)),
    V = hue('sessiz', 2),
    G = hue('hallederiz', 2);
  for (const old of [false, true]) {
    const a = VA * (old ? 0.5 : 1);
    paint(
      w.area,
      signs.filter((k) => fading(k) === old).map((k) => disc(k, q.R)),
      DASH,
      V,
      0.07 * a,
      V,
      0.6 * a,
    );
  }
  paint(
    w.area,
    vows.map((v) => disc(v, v.R)),
    BRACKET,
    G,
    0.16 * VA,
    hue('hallederiz', 1),
    0.8 * VA,
  );
  paint(
    w.area,
    vows.filter(soon).map((v) => disc(v, v.R)),
    BRACKET,
    hue('hallederiz', 1),
    0.18 * VA,
    hue('hallederiz', 0),
    VA,
  );
}
/** `a`–`b` arasına 8 px'lik döşeme; dalga hat boyunca yürür. */
function drawHush(s: GameScene, w: View, a: Spot, b: Spot, VA: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    L = Math.hypot(dx, dy),
    n = Math.floor((L - HUSH_STEP) / HUSH_STEP),
    F = HUSH[hushDir(dx, dy)],
    t = Access.calm ? 0 : Math.floor(s.rt / WAVE_DT);
  for (let i = 0; i < n; i++) {
    const u = (L / 2 + (i - (n - 1) / 2) * HUSH_STEP) / L,
      f = F[WAVE[(i + t) % WAVE.length]];
    PT.x = a.x + dx * u;
    PT.y = a.y + dy * u - 1;
    if (s.onScreen(PT, 8)) w.line.add(f, PT.x, PT.y, 1, VA, false, ORG[f]);
  }
}
/** bu karede çizilen balonların yeri (x, y art arda); zincirde önceki balonun üstüne binen çizilmez */
const SEEN: number[] = [];
const hidden = (v: Spot, n: number) => {
  for (let i = 0; i < n; i += 2)
    if (Math.abs(SEEN[i] - v.x) < 10 && Math.abs(SEEN[i + 1] - v.y) < 8) return true;
  return false;
};
const step = (t: number, T: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor((t / T) * n)));

/** Yerdeki sözler, levhalar ve aralarındaki hat (GameScene `drawFx`). Yalnız çizim; kareler `art/sig-art.ts`. */
export function drawPlaced(s: GameScene) {
  const q = PLACED.get(s.p);
  if (!q || !artTex(s)) return;
  let w = VIEW.get(s.p);
  if (!w)
    VIEW.set(
      s.p,
      (w = {
        area: s.add.graphics().setDepth(AREA_D),
        key: 0,
        line: new VfxImgPool(s, LINE_D, 108, ART),
        sign: new VfxImgPool(s, 0, 8, ART),
        vow: new VfxImgPool(s, VOW_D, 40, ART),
      }),
    );
  const VA = Access.vfxAlpha,
    calm = Access.calm,
    p = s.p;
  drawAreas(s, q, w, VA);
  w.line.begin();
  w.sign.begin();
  w.vow.begin();
  for (const [a, b] of q.lines) drawHush(s, w, a, b, VA);
  for (const k of q.signs) {
    if (!s.onScreen(k, 40)) continue;
    const f = calm
      ? k.lit > 0
        ? S_HIT[1]
        : S_ON[0]
      : k.t < PLANT
        ? S_IN[step(k.t, PLANT, 3)]
        : k.lit > 0
          ? S_HIT[step(k.lit0 - k.lit, k.lit0, 3)]
          : S_ON[Math.floor(s.rt * 2) % 2];
    w.sign.add(f, k.x, k.y, 1, VA * (fading(k) ? 0.6 : 1), false, ORG[f], k.y);
  }
  while (q.gone.length && s.rt - q.gone[0].at >= GONE) q.gone.shift();
  for (const o of q.gone) {
    if (!s.onScreen(o, 40)) continue;
    const i = step(s.rt - o.at, GONE, 3),
      f = (o.sign ? S_OUT : DROP)[i];
    if (o.sign) w.sign.add(f, o.x, o.y, 1, VA, false, ORG[f], o.y);
    else w.vow.add(f, o.x, o.y, 1, VA, false, ORG[f]);
  }
  let seen = 0;
  for (const v of q.vows) {
    if (!s.onScreen(v, 40) || (v.gen && hidden(v, seen))) continue;
    SEEN[seen++] = v.x;
    SEEN[seen++] = v.y;
    const left = v.T - v.t,
      k = soon(v) ? (left > WARN / 2 ? 4 : 5) : step(v.t, v.T - WARN, 4),
      f = (WD[v.id]?.sure ? MINI : VOW)[k],
      // konunca zıplar, patlarken kalkar
      hop = calm ? 0 : v.t < 0.04 ? 3 : v.t < 0.08 || k === 5 ? 1 : 0,
      // kahramanın üstüne binen balon onun arkasında
      over = Math.abs(v.x - p.x) < 21 && v.y > p.y - 32 && v.y - 21 < p.y;
    w.vow.add(f, v.x, v.y - hop, 1, VA, false, ORG[f], over ? p.y - 0.02 : undefined);
  }
  w.line.end();
  w.sign.end();
  w.vow.end();
}
