import type Phaser from 'phaser';
import { WD, type ModFx } from '../data';
import type { GameScene, Enemy } from '../scenes/GameScene';
import { BRUSH } from '../art/brush-table';
import { DND_ANCHOR, DND_H, DND_W, HALE_SIGN_FRAMES } from '../art/hale-art';
import { PXFX_TEX, pxFrame, pxOrigin } from '../art/pxfx';
import { Access } from '../ui/access';
import { aimDef, aimFor, type AimPromise, type AimSign } from './aim-modes';
import { MARK_CAP, brushPop, brushRing } from './brush-view';
import { bugSpeed } from './bugs';
import { slowMul } from './faz2';
import { NOTIFY } from './notify';
import { reach } from './room-solid';
import { leadSpot, links, segDist, signFits, type Spot } from './sig-spots';
import { Sound } from './sound';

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
  /** nabız karesi kalan süre (yalnız çizim) */
  lit: number;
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
}
const PLACED = new WeakMap<object, Placed>();
const placed = (s: GameScene): Placed => {
  let q = PLACED.get(s.p);
  if (!q) PLACED.set(s.p, (q = { vows: [], kept: 0, signs: [], R: 0, wait: 0, line: 0, lines: [] }));
  return q;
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
    return;
  }
  let boss = false;
  s.query(v.x, v.y - UP, v.R, (e) => {
    boss ||= !!e.boss;
    s.hit(e, v.dmg, e.x - v.x, e.y - v.y, v.id);
  });
  brushPop(s, v.id, v.x, v.y - UP, v.R, boss);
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
  s.brush?.want(id, R);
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
  g.lit = A.lit;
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
  }
  q.signs = q.signs.filter((g) => g.t < g.life);
  q.wait -= dt;
  if (q.wait <= 0) {
    q.wait = POLL;
    const threat =
      s.nearest(p.x, p.y, 1, A.near).length > 0 ||
      (!!M?.clearBul && s.ebul.some((b) => inArea(s, p, A.near, b)));
    if (threat && signFits(p, q.signs, R, R * A.gap, (g) => busy(s, g, R))) {
      q.signs.push({ x: p.x, y: p.y, t: 0, life: A.life * (p.durMul ?? 1), lit: 0 });
      while (q.signs.length > A.n) q.signs.shift(); // yenisi en eskisini kaldırır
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

const SIGN_TEX = 'sig_sign';
/** Levha kareleri (`art/hale-art.ts hale_dnd_*`, 24×32): ilk levhada bir kez dokuya. */
function signTex(s: GameScene): boolean {
  if (s.textures.exists(SIGN_TEX)) return true;
  const cv = document.createElement('canvas');
  cv.width = DND_W * 2;
  cv.height = DND_H;
  const g = cv.getContext('2d');
  if (!g) return false;
  for (let k = 0; k < 2; k++) {
    const im = g.createImageData(DND_W, DND_H);
    im.data.set(HALE_SIGN_FRAMES[`hale_dnd_${k}`]().pixels());
    g.putImageData(im, k * DND_W, 0);
  }
  const t = s.textures.addCanvas(SIGN_TEX, cv);
  for (let k = 0; k < 2; k++) t?.add(`${k}`, 0, k * DND_W, 0, DND_W, DND_H);
  return !!t;
}
const POOL = new WeakMap<object, Phaser.GameObjects.Image[]>();
const hue = (id: string, k: number) => parseInt((BRUSH[id]?.ramp[k] ?? '#ffffff').slice(1), 16);
/** ömrün son bu kadar sn'si soluk */
const FADE = 1;

/** Yerdeki sözler ve levhalar: zemin işareti `g` katmanına, balon ve levha havuzlu Image'a. Yalnız çizim. */
export function drawPlaced(s: GameScene, g: Phaser.GameObjects.Graphics) {
  const q = PLACED.get(s.p);
  if (!q) return;
  let pool = POOL.get(s.p);
  if (!pool) POOL.set(s.p, (pool = []));
  let n = 0;
  const VA = Access.vfxAlpha,
    img = (
      tex: string,
      fr: string,
      x: number,
      y: number,
      o: readonly [number, number],
      d: number,
      sc: number,
      a: number,
    ) => {
      const im = (pool![n] ??= s.add.image(0, 0, tex, fr));
      n++;
      if (im.texture.key !== tex || im.frame.name !== fr) im.setTexture(tex, fr);
      im.setOrigin(...o)
        .setPosition(Math.round(x), Math.round(y))
        .setDepth(d)
        .setScale(sc)
        .setAlpha(a)
        .setVisible(true);
    };
  const V = hue('sessiz', 2),
    V2 = hue('sessiz', 1);
  for (const [a, b] of q.lines) {
    g.lineStyle(5, V, 0.25 * VA).lineBetween(a.x, a.y, b.x, b.y);
    g.lineStyle(1, V2, 0.9 * VA).lineBetween(a.x, a.y, b.x, b.y);
  }
  for (const k of q.signs) {
    if (!s.onScreen(k, q.R + 20)) continue;
    const a = (k.life - k.t < FADE ? 0.5 : 1) * VA;
    g.fillStyle(V, 0.1 * a).fillCircle(k.x, k.y - UP, q.R);
    g.lineStyle(1, V, 0.55 * a).strokeCircle(k.x, k.y - UP, q.R);
    if (signTex(s)) img(SIGN_TEX, k.lit > 0 ? '1' : '0', k.x, k.y, [DND_ANCHOR.x, DND_ANCHOR.y], k.y, 1, a);
  }
  for (const v of q.vows) {
    if (!s.onScreen(v, v.R + 20)) continue;
    const u = Math.min(1, v.t / v.T),
      c = hue(v.id, 2),
      px = WD[v.id]?.sure ? 'hallettik_proj' : 'hbub_proj',
      nf = WD[v.id]?.sure ? 2 : 3;
    // geri sayım: dış halka patlama alanı, içteki dolgu ona doğru büyür; değince patlar
    g.fillStyle(c, 0.25 * VA).fillCircle(v.x, v.y - UP, v.R * u);
    g.lineStyle(2, c, 0.9 * VA).strokeCircle(v.x, v.y - UP, v.R);
    // balon kalabalığın üstünde (mermi katmanı), noktaları sayar; evrimde söz çok, balon küçük
    img(
      PXFX_TEX,
      pxFrame(px, Math.min(nf - 1, Math.floor(u * nf))),
      v.x,
      v.y - 12,
      pxOrigin(px),
      1e5,
      WD[v.id]?.sure ? 1 : 2,
      VA,
    );
  }
  for (; n < pool.length; n++) pool[n].setVisible(false);
}
