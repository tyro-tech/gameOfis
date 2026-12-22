import Phaser from 'phaser';
import type { Cel } from '../art/cel';
import { BEDO_ENTRANCE } from '../art/bedo-entrance';
import { CEO_ENTRANCE } from '../art/ceo-entrance';
import { moveFrame, type EntranceArt } from '../art/entrance-art';
import { HAYRO_ENTRANCE } from '../art/hayro-entrance';
import { IK_ENTRANCE } from '../art/ik-entrance';
import { KILIT_ENTRANCE } from '../art/kilitcioglu-entrance';
import { MUTE_ENTRANCE } from '../art/mute-entrance';
import { SIZI_ENTRANCE } from '../art/sizi-entrance';
import { playCue } from '../systems/cue';
import { ENT } from '../systems/entrance-plan';
import { FONT_PIX } from './theme';
import { mix, namePlate, stepParts, VP, type Part } from './vs-fx';
import { hidesMain, punchFit, stageFit } from './entrance-layout';
import { lcg, vsFrame, type Pt, type VsIn } from './vs-layout';

/**
 * Boss giriş sahnesi motoru (Cenk 2026-12-22: "anime gibi imza hareketiyle giriş yapsın"): boss tam figür, ekranı tek
 * başına doldurur; hazırlık (karanlık bant, hız çizgileri, parıltı) → patlama (ışın zemini, saçılan nesneler) → donan
 * poz → ad çarpar → şimşek sahneyi böler ve figür VS yerine oturur (ui/vs-intro.ts). Boss başına yalnız veri: aşağıdaki
 * tabloda satırı olmayan boss bugünkü kartla çalışır. Zaman çizelgesi `systems/entrance-plan.ts`; hareketi azalt
 * (`calm`): iki durağan poz, sabit zemin, sarsıntı/parlama/uçuş yok.
 */
const ENTRANCES: Readonly<Record<string, EntranceArt>> = {
  mute: MUTE_ENTRANCE,
  kuyruk: HAYRO_ENTRANCE,
  can: IK_ENTRANCE,
  bedo: BEDO_ENTRANCE,
  gm: CEO_ENTRANCE, // Fazla Mesai finali (Yönetim Kurulu) da bununla girer
  m55: KILIT_ENTRANCE,
  sizi: SIZI_ENTRANCE, // Mülakat Günü 18:00 finali (systems/interview-fx.ts)
};
export const entranceOf = (type: string): EntranceArt | null => ENTRANCES[type] ?? null;

/** dokudaki rim payı (kare pikseli): 1 px tam renk + 1 px yarı saydam */
const PAD = 2;

/** Kare → doku; boss renginde rim (büstlerdeki `rimTexture` ile aynı okuma, tek geçişte). */
function paint(scene: Phaser.Scene, key: string, cel: Cel, rim: number | null) {
  if (scene.textures.exists(key)) return key;
  const { w, h } = cel,
    P = rim == null ? 0 : PAD,
    W = w + P * 2,
    H = h + P * 2,
    src = cel.pixels(),
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!,
    img = g.createImageData(W, H),
    d = img.data;
  for (let y = 0; y < h; y++) d.set(src.subarray(y * w * 4, (y + 1) * w * 4), ((y + P) * W + P) * 4);
  if (rim != null) {
    let on = new Uint8Array(W * H);
    for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] ? 1 : 0;
    for (const al of [255, 110]) {
      const next = on.slice();
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          if (on[i]) continue;
          const l = x > 0,
            r = x < W - 1,
            u = y > 0,
            b = y < H - 1;
          if (
            (l && on[i - 1]) ||
            (r && on[i + 1]) ||
            (u && (on[i - W] || (l && on[i - W - 1]) || (r && on[i - W + 1]))) ||
            (b && (on[i + W] || (l && on[i + W - 1]) || (r && on[i + W + 1])))
          ) {
            next[i] = 1;
            d[i * 4] = rim >> 16;
            d[i * 4 + 1] = (rim >> 8) & 255;
            d[i * 4 + 2] = rim & 255;
            d[i * 4 + 3] = al;
          }
        }
      on = next;
    }
  }
  g.putImageData(img, 0, 0);
  scene.textures.addCanvas(key, cv);
  return key;
}

/** Giriş karesinin doku anahtarı; yoksa o anda üretilir (önceden `warmEntrance`). */
export function entranceTexture(scene: Phaser.Scene, type: string, f: string, col: number) {
  const key = `ent_${type}_${f}`;
  return scene.textures.exists(key) ? key : paint(scene, key, ENTRANCES[type].frames[f](), col);
}
const propTexture = (scene: Phaser.Scene, type: string, i: number) => {
  const key = `ent_${type}_prop${i}`;
  return scene.textures.exists(key) ? key : paint(scene, key, ENTRANCES[type].prop!.frames[i](), null);
};

/**
 * Sırası gelen boss'ların eksik karelerinden TEK birini üret (UIScene kart açılmadan önce aralıklarla çağırır: açılışta
 * iş yok, boss gelince takılma yok). Dokular oyun boyu kalır. Döner: üretecek kare vardı.
 */
export function warmEntrance(scene: Phaser.Scene, types: readonly string[], col: (type: string) => number) {
  for (const t of types) {
    const a = ENTRANCES[t];
    if (!a) continue;
    const f = Object.keys(a.frames).find((k) => !scene.textures.exists(`ent_${t}_${k}`));
    if (f) return !!entranceTexture(scene, t, f, col(t));
    const i = a.prop?.frames.findIndex((_, k) => !scene.textures.exists(`ent_${t}_prop${k}`)) ?? -1;
    if (i >= 0) return !!propTexture(scene, t, i);
  }
  return false;
}

/** saçılan nesnelerin durduğu yerler (ekran oranı): yüz, ad ve geçme etiketi boş kalır; son üçü ön planda */
const SPOTS: readonly (readonly [number, number])[] = [
  [0.36, 0.05],
  [0.66, 0.1],
  [0.08, 0.3],
  [0.95, 0.5],
  [0.05, 0.66],
  [0.3, 0.955],
  [0.62, 0.925],
  [0.95, 0.7],
  [0.22, 0.19],
  [0.9, 0.07],
  [0.09, 0.09],
  [0.08, 0.93],
];

export interface EntranceStage {
  /** alttan üste: zemin, figür ve önü (kartın kabına bu sırayla eklenir) */
  layers: Phaser.GameObjects.GameObject[];
  /** kartın saatiyle (ms) her kare */
  tick: (el: number, dt: number) => void;
  /** şimşek sahneyi böldü: zemin çekilir, ad `to` plakasına uçar; figürün son yeri ve ölçeği döner */
  cut: (to: Pt) => { x: number; y: number; sc: number };
}

export function entranceStage(
  scene: Phaser.Scene,
  type: string,
  o: {
    inp: VsIn;
    col: number;
    name: string;
    calm: boolean;
    shake: (ms: number, px: number) => void;
    mark: (k: string) => void;
  },
): EntranceStage {
  const a = ENTRANCES[type],
    { W, H } = o.inp,
    phone = W <= H,
    { col, calm } = o,
    F = stageFit(a, o.inp),
    span = Math.hypot(W, H),
    rnd = lcg(53),
    white = 0xffffff,
    // sarsıntıda kenardan dünya görünmesin
    M = 24,
    dark = mix(col, 0x07060c, 0.88),
    band = mix(col, 0x0a0a14, 0.66),
    // kare pikseli → ekran (figür ortasına göre)
    P = (p: readonly [number, number], y = F.y): Pt => ({
      x: F.x + (p[0] - a.w / 2) * F.sc,
      y: y + (p[1] - a.h / 2) * F.sc,
    }),
    back = scene.add.graphics(),
    fxG = scene.add.graphics(),
    fig = scene.add.image(F.x, F.y, entranceTexture(scene, type, a.move[0].f, col)).setScale(F.sc),
    parts: Part[] = [],
    B = P(a.burst),
    // bakış kesiti: karanlık üst boşlukta, ekran genişliğinde ince şerit (anime göz kesiti); figürün bandına değmez
    eye = (() => {
      const [ex, ey, ew, eh] = a.glint.eye,
        free = F.y - a.h * F.sc * 0.36 - 3 * F.sc;
      let k = 2;
      while (k < 16 && vsFrame(o.inp, k + 1).sc * eh <= free * 0.82 && vsFrame(o.inp, k).sc * ew < W * 1.05)
        k++;
      const sc = vsFrame(o.inp, k).sc,
        x = Math.round(phone ? W / 2 : W * 0.42),
        y = Math.round(free / 2),
        img = scene.add
          .image(0, 0, entranceTexture(scene, type, a.glint.f, col))
          .setOrigin((ex + PAD + ew / 2) / (a.w + PAD * 2), (ey + PAD + eh / 2) / (a.h + PAD * 2))
          .setCrop(ex + PAD, ey + PAD, ew, eh)
          .setScale(sc)
          .setPosition(x, y)
          .setVisible(false);
      return { img, x, y, hh: (eh * sc) / 2 };
    })(),
    streaks = Array.from({ length: phone ? 22 : 30 }, () => ({
      x: rnd() * W,
      y: rnd(),
      l: 40 + rnd() * W * 0.4,
      v: 900 + rnd() * 1500,
      c: rnd() < 0.3 ? white : col,
      a: 0.16 + rnd() * 0.3,
      h: (rnd() < 0.3 ? 2 : 1) * Math.max(2, Math.round(F.sc / 2)),
    }));

  // saçılan nesneler: figürün çevresindeki boşluklara (ekran oranı), son üçü önde ve büyük; ağır çekimde süzülür
  const n = a.prop && !calm ? Math.min(a.prop.n, SPOTS.length) : 0,
    cards = Array.from({ length: n }, (_, i) => {
      const [u, v] = SPOTS[SPOTS.length - n + i],
        to = { x: u * W - B.x, y: v * H - B.y },
        img = scene.add
          .image(B.x, B.y, propTexture(scene, type, i % a.prop!.frames.length))
          .setVisible(false),
        big = Math.max(1, Math.round(F.sc * 1.5)),
        // öndeki büyük nesne yüzü ve ana aksesuarı örtecekse (dar ekran) figürün arkasında kalır
        front =
          i >= n - 3 &&
          [0.94, 1.05].every(
            (k) =>
              !hidesMain(a, F, { x: B.x + to.x * k, y: B.y + to.y * k }, img.width * big, img.height * big),
          );
      return {
        img: img.setScale(front ? big : Math.max(1, Math.round(F.sc * (i % 2 ? 1 : 0.75)))),
        front,
        to,
        spin: 60 + rnd() * 60,
        ph: Math.floor(rnd() * a.prop!.frames.length),
      };
    });

  // ad: tek satır, sığan en büyük punto
  const t = scene.add
      .text(0, 0, o.name, { fontFamily: FONT_PIX, fontSize: '40px', fontStyle: '700', color: '#ffffff' })
      .setOrigin(0.5),
    sizes = phone ? [64, 56, 48, 40, 34, 28, 22] : [112, 96, 80, 64, 52],
    room = phone ? W - 24 : W * 0.5;
  let tw = 0,
    th = 0;
  for (const s of sizes) {
    t.setFontSize(s)
      .setStroke('#15111c', Math.round(s / 5))
      .setShadow(Math.round(s / 14), Math.round(s / 14), '#15111c', 0, true, true);
    th = Math.round(t.height + 8);
    tw = Math.round(t.width + 30 + th * 0.35);
    if (tw <= room) break;
  }
  const plate = namePlate(scene, tw, th, col, 'left').setPosition(-tw / 2, -th / 2),
    title = scene.add
      .container(
        phone ? Math.round(W / 2) : Math.round(Math.max(tw / 2 + 24, W * 0.25)),
        Math.round(phone ? Math.min(H - 36 - th / 2, F.foot + 10 + th / 2) : F.foot + 8 - th / 2),
        [plate, t],
      )
      .setAlpha(0);
  const front = scene.add.container(0, 0, [
    eye.img,
    ...cards.filter((c) => !c.front).map((c) => c.img),
    fig,
    ...cards.filter((c) => c.front).map((c) => c.img),
    fxG,
    title,
  ]);

  const star = (p: Pt, s: number, life: number, c = white, rot = 0) =>
    parts.push({ ...p, vx: 0, vy: 0, g: 0, life, t: 0, s, col: c, rot, vr: calm ? 0 : 2, shape: 3 });
  let cutAt = -1,
    glinted = false,
    drawn = false,
    hit = false,
    titled = false;

  const drawPrep = (el: number, dt: number) => {
    const k = calm ? 1 : Math.min(1, el / 130),
      top = F.y - a.h * F.sc * 0.36,
      bot = F.foot + 5 * F.sc,
      mid = (top + bot) / 2,
      hh = ((bot - top) / 2) * (1 - (1 - k) ** 3);
    back.fillStyle(dark, 1).fillRect(-M, -M, W + 2 * M, H + 2 * M);
    back.fillStyle(band, 1).fillRect(-M, mid - hh, W + 2 * M, hh * 2);
    for (const s of streaks) {
      if (!calm) s.x += s.v * dt;
      if (s.x > W + 20) s.x = -s.l - rnd() * W * 0.5;
      const y = mid + (s.y - 0.5) * 2 * hh * 0.94;
      back.fillStyle(s.c, s.a).fillRect(Math.round(s.x), Math.round(y), s.l, s.h);
    }
    back
      .fillStyle(col, 1)
      .fillRect(-M, mid - hh - F.sc, W + 2 * M, F.sc)
      .fillRect(-M, mid + hh, W + 2 * M, F.sc);
  };
  const drawEye = (el: number) => {
    // parıltıyla birlikte soldan girer, çekişle kaybolur
    const e = el - (a.glint.ms - 40),
      k = calm ? 1 : Math.min(1, Math.max(0, e) / 80);
    eye.img.setVisible(e >= 0).setX(Math.round(eye.x - (1 - k) ** 2 * W * 0.8));
    if (e < 0) return;
    const hh = eye.hh * k;
    back.fillStyle(band, 1).fillRect(-M, eye.y - hh, W + 2 * M, hh * 2);
    back
      .fillStyle(white, 1)
      .fillRect(-M, eye.y - hh - F.sc, W + 2 * M, F.sc)
      .fillRect(-M, eye.y + hh, W + 2 * M, F.sc);
    if (k >= 1 && !calm)
      for (const s of streaks.slice(0, 8))
        back
          .fillStyle(white, s.a)
          .fillRect(Math.round(s.x), Math.round(eye.y + (s.y - 0.5) * 1.8 * hh), s.l, s.h);
  };
  const drawHit = (el: number) => {
    // ışınlar: iki tonlu kamalar, saniyede ~11 kez yeniden çizilir (anime "kaynayan" zemin); sakin modda sabit
    const e = el - a.hitAt,
      heat = calm ? 0.25 : Math.max(0.2, 1 - e / 260),
      lo = mix(col, 0x0b1512, 0.62 - 0.2 * heat),
      hi = mix(mix(col, 0x0b1512, 0.3), white, 0.3 * heat),
      r = lcg(17 + (calm ? 0 : Math.floor(e / 90))),
      N = 22;
    back.fillStyle(lo, 1).fillRect(-M, -M, W + 2 * M, H + 2 * M);
    back.fillStyle(hi, 1);
    for (let i = 0; i < N; i++) {
      const an = ((i + r() * 0.5) / N) * Math.PI * 2,
        w = (0.28 + r() * 0.34) * (Math.PI / N);
      back.fillPoints(
        VP([
          B,
          { x: B.x + Math.cos(an - w) * span, y: B.y + Math.sin(an - w) * span },
          { x: B.x + Math.cos(an + w) * span, y: B.y + Math.sin(an + w) * span },
        ]),
        true,
      );
    }
    // ışık topağı: düz tonlu üç halka
    const R = 36 * F.sc * (calm ? 1 : Math.min(1, 0.4 + e / 120));
    back.fillStyle(mix(col, white, 0.25), 1).fillCircle(B.x, B.y, R);
    back.fillStyle(mix(col, white, 0.6), 1).fillCircle(B.x, B.y, R * 0.78);
    back.fillStyle(white, 1).fillCircle(B.x, B.y, R * 0.55);
  };

  const tick = (el: number, dt: number) => {
    if (cutAt >= 0) {
      fxG.clear();
      stepParts(fxG, parts, dt);
      return;
    }
    back.clear();
    const first = a.move.find((m) => m.ms > a.glint.ms)?.ms ?? a.hitAt;
    if (el < a.hitAt) drawPrep(el, dt);
    else drawHit(el);
    if (el < (calm ? a.hitAt : first)) drawEye(el);
    else eye.img.setVisible(false);
    // zemin gölgesi
    back.fillStyle(0x05070a, 0.5).fillEllipse(F.x, F.foot + F.sc, a.core * F.sc * 1.02, 9 * F.sc);

    // figür: sağdan kayarak girer, hazırlıkta ağır ağır çöker, vuruşta bir ölçek yaklaşıp oturur
    const slide = calm ? 0 : (1 - Math.min(1, el / 150)) ** 3 * W * 0.7,
      e = el - a.hitAt,
      punch = !calm && e >= 0 && e < 70,
      drift = calm
        ? e >= 0
          ? 4
          : 0
        : e >= 0
          ? 5 - Math.floor(Math.max(0, e - 70) / 190)
          : -Math.floor(el / 140),
      at = { sc: F.sc, x: Math.round(F.x + slide + drift * F.sc), y: F.y },
      pose = punch ? punchFit(a, o.inp, F, at.x) : at;
    fig
      .setTexture(entranceTexture(scene, type, moveFrame(a, el, calm), col))
      .setScale(pose.sc)
      .setPosition(pose.x, pose.y)
      .setAlpha(calm ? Math.min(1, el / 160) : 1);

    if (!glinted && el >= a.glint.ms) {
      glinted = true;
      if (!calm) playCue(a.sound?.glint);
      if (!calm) star(P(a.glint.at), 17 * F.sc, 0.24);
    }
    if (!drawn && el >= first) {
      drawn = true;
      if (!calm && !hit) playCue(a.sound?.draw);
    }
    if (!hit && e >= 0) {
      hit = true;
      o.mark('sign');
      playCue(a.sound?.hit, calm ? 0.5 : 1);
      if (!calm) {
        o.shake(240, 6);
        star(B, 52 * F.sc, 0.13, white, 0.35);
        // ayak tozu
        for (const s of [-1, 1])
          for (let i = 0; i < 7; i++)
            parts.push({
              x: F.x + s * a.core * 0.36 * F.sc,
              y: F.foot,
              vx: s * (60 + rnd() * 260),
              vy: -40 - rnd() * 170,
              g: 520,
              life: 0.35 + rnd() * 0.25,
              t: 0,
              s: F.sc * (rnd() < 0.4 ? 2 : 1),
              col: rnd() < 0.5 ? white : mix(col, white, 0.5),
              rot: 0,
              vr: 0,
              shape: 0,
            });
      }
    }
    if (hit)
      for (const c of cards) {
        // hızlı saçılır, sonra ağır çekimde süzülür
        const s = e / 1000,
          // öndekiler yolun yarısından, yaklaşma bitince belirir: büyük kart yüzün önünden geçmesin
          k = 1 - (c.front ? 0.45 : 1) * Math.exp(-s * 9) + (c.front ? 0.1 : 0.05) * s;
        c.img
          .setVisible(!c.front || e >= 70)
          .setPosition(Math.round(B.x + c.to.x * k), Math.round(B.y + c.to.y * k + s * s * 40))
          .setTexture(
            propTexture(
              scene,
              type,
              (c.ph + Math.floor(e / (e < 180 ? c.spin * 0.6 : c.spin * 1.7))) % a.prop!.frames.length,
            ),
          );
      }
    if (!titled && e >= ENT.titleAfter) {
      titled = true;
      o.mark('title');
      title.setScale(calm ? 1 : 2.3);
      scene.tweens.add({ targets: title, scale: 1, alpha: 1, duration: calm ? 160 : 110, ease: 'Cubic.In' });
      if (!calm) scene.time.delayedCall(105, () => title.active && cutAt < 0 && o.shake(160, 5));
    }
    fxG.clear();
    stepParts(fxG, parts, dt);
  };

  const cut = (to: Pt) => {
    cutAt = 1;
    const at = { x: fig.x, y: fig.y, sc: fig.scaleX };
    if (!calm) fig.setVisible(false);
    // sert kesme: zemin ve nesneler anında gider, iki yarı şimşeğin altından çıkar (sakin modda yumuşak)
    if (calm) scene.tweens.add({ targets: [back, fig], alpha: 0, duration: 150 });
    else back.setVisible(false);
    scene.tweens.killTweensOf(title);
    title.setAlpha(1);
    scene.tweens.add({
      targets: title,
      ...(calm ? {} : { x: to.x, y: to.y, scale: 0.45 }),
      alpha: 0,
      duration: 150,
      ease: 'Quad.In',
      onComplete: () => front.setVisible(false),
    });
    for (const c of cards)
      scene.tweens.add({
        targets: c.img,
        x: c.img.x + c.to.x * 0.5,
        y: c.img.y + c.to.y * 0.5,
        alpha: 0,
        duration: 150,
      });
    return at;
  };
  return { layers: [back, front], tick, cut };
}
