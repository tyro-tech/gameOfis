import type Phaser from 'phaser';
import { Haptic } from '../platform/haptics';
import { Audio } from './audio';
import { Sound } from './sound';
import { BOSS_ATK, BOSSMOD, ED, bossHex } from '../data';
import { bossModText, hiddenAt, regenAmt } from './bossmod';
import { readTime } from './speech';
import { PACE } from './meta';
import { BAL, bossHpW, bossLeaves } from './balance';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { bossKick, gmFriMul, m55Max, openWeak } from './choices-fx';
import { shakeCss } from '../platform/screen';
import { Encounter } from './encounter';
import type { Line } from './lines/types';
import { line } from './lines/book';
import { leadBegin, leadReady } from './boss-lead-fx';
import { ikTip } from '../art/ik-art';
import { bulletPx, hitPxOf, PXFX_TEX, pxAt, pxDur, pxFrame, pxOrigin, type PxfxName } from '../art/pxfx';
import {
  aimDashes,
  BAND_AFTER,
  bandFrame,
  bandTiles,
  BossTellArt,
  CAN_PEN,
  dirFrame,
  laneArrows,
  leadTellOf,
  ringRot,
  ringTellOf,
  spritePoint,
  summonMarkOf,
  TELL_GROUND_D,
  tellIdx,
  zoneArt,
} from './boss-tell-art';
import { GmTellArt } from './gm-tell-art';
import { drawLaser, laserBegin } from './boss-laser-art';
import { SHOT_GROUND } from './room-solid';
import { Access } from '../ui/access';
import { INK, hatchSegs, laneRungs, tellLook } from '../ui/a11y-look';
import {
  attacksOf,
  beamStep,
  conePoly,
  fanAngles,
  inBand,
  inCone,
  inZone,
  initAtk,
  lineLen,
  lineRect,
  ringAngles,
  summonSlots,
  TAU,
  teleS,
  type AtkDef,
  type AtkFx,
  type AtkState,
} from './boss-attacks';

/**
 * Bosslar — prototipteki boss() (v2-game.js), bossAI(), updShots() içindeki ebul/bands ve kill() boss dalı.
 *
 * Saldırılar veride (`data/boss-attacks.json`, ADR 0018 §3, F2B): `runAttacks` tek yürütücü, şekil başına bir dal
 * (fan, volley, ring, spray, cone, zone, band, line, laser, summon, retinue); geometri ve doğrulayıcı `systems/boss-attacks.ts`.
 * Boss lider (F2C) de bir saldırı: `retinue` girdisi yalnız lider bayrağı açıkken listede, ateşlenince
 * `boss-lead-fx.ts leadBegin` (saat kilidi + maiyet/kaçış, süre/öfke encounter'da).
 * Boss'a özel kalan davranış yalnız trait: Hayro tepsi sırası (`kseg` izi), Bedo silah bağışıklığı (GameScene.hit),
 * Kilitçioğlu süre sınırı ve saat kilidi.
 *
 * | Boss | Saldırılar (veri sırası) |
 * | --- | --- |
 * | Hayro Şef (12:00, id `kuyruk`; boss-hayro.md; K12 kısa kanca) | porsiyon alanı (can < %50), kepçe konisi (yakında, durur), 3'lü tepsi yelpazesi; tepsili sıra (`kseg`, 12; Çarşamba 24) |
 * | İK (13:20; F5O eşit takvim, systems/boss-schedule.ts) | 5'li not yelpazesi; dikey bant (öfkede iki bant) |
 * | BEDO AI (14:40) | 3 bot çağırma; sakinken 3'lü prompt dizisi; öfkede 10'lu prompt halkası; silah bağışıklığı |
 * | CEO (16:00) | 6 yalaka; öfkede 12'li mail halkası; 2 güdümlü "hafta sonu" maili; hazırlanıp atılma (Cuma ×1,5 can) |
 * | Kilitçioğlu (17:55) | ayakta kaldıkça saat ilerlemez; 3 toplantı daveti; son dakika işi alanı (`rush`, F2D canlı) |
 * | (boss lider bayrağı) | 5 boss'un hepsi (G3): listenin başında `retinue` (uyarı halkası, sonra maiyet) |
 *
 * Her saldırının önünde veride `tele` ms (≥ 500) görünür uyarı; uyarı alanı vuruş testiyle aynı geometri.
 */

export interface EnemyBullet {
  /** sprite karesi (`<k>_0`) */
  k: string;
  /** hasar kaynağı (boss türü; ptlog / "beni ne öldürdü") */
  src: string;
  /** saldırı id'si (boss-attacks.json; hasar kaynağı dökümü, `GameScene.hurtTap`) */
  atk?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
  dmg: number;
  home?: boolean;
  /** güdümlü dönüş hızı (rad/sn) */
  turn?: number;
  dead?: boolean;
  spr: Phaser.GameObjects.Image;
  /** PixelLab mermi karesi (T3/T8b `bulletPx`; yoksa atlas `<k>_0`); isabeti `hitPxOf` */
  px?: PxfxName;
}
export interface Band {
  x: number;
  w: number;
  t: number;
  T: number;
  dmg: number;
  src: string;
  /** saldırı id'si (boss-attacks.json; hasar kaynağı dökümü) */
  atk?: string;
  fx?: AtkFx;
  hit?: boolean;
  /** Faz E sakin müdür: hasar çarpanı (yoksa 1) */
  k?: number;
}

/** Kilitçioğlu'nun sahnede kalabileceği en uzun gerçek süre (sn). */
export const M55_MAX = 35;

/**
 * Bu boss'un etkin saldırıları (veri; `v2` bayrağı kapalıyken yeni saldırılar yok; `lead` boss lider bayrağı açıkken
 * `retinue` girdisi de listede: `s.lead`).
 */
const defsOf = (type: string, lead = false) => attacksOf(BOSS_ATK, type, BOSS_ATK.v2, lead);
/** Saldırı durumu (doğumda `GameScene.spawn` kurar; başka yoldan doğan boss için burada). */
export function atkOf(e: Enemy): AtkState {
  return (e.atk ??= initAtk(defsOf(e.type)));
}
/** Doğumda saldırı durumu (GameScene.spawn, boss). */
export const bossAtk = (type: string) => initAtk(defsOf(type));
/** Atılma hız çarpanı (line saldırısı; GameScene hareketi). */
export const dashMul = (e: Enemy) => defsOf(e.type).find((d) => d.shape === 'line')?.mul ?? 1;

/** öfke: Faz E öfkeli seçim / boss lider "Toplantı uzadı" ya da can < rageAt (Bedo Erken Erişim) ?? %50 */
const rageNow = (e: Enemy) => !!e.rageOn || e.hp < e.maxhp * (e.rageAt ?? 0.5);
/**
 * Saldırı bu adım işler mi: `calm` öfkesizken (Bedo öfkesi kalıcı: `e.angry`), `rage` öfkeliyken (`mark`: öfkeyi
 * işaretler; prototipte Bedo yarı canda öfkelenip sakin diziyi bırakır), `below` can oranı altında.
 */
function active(e: Enemy, d: AtkDef, mark = false) {
  if (d.below !== undefined && !(e.hp < e.maxhp * d.below)) return false;
  if (d.when === 'calm') return !e.angry;
  if (d.when === 'rage') {
    const r = rageNow(e);
    if (r && mark) e.angry = true;
    return r;
  }
  return true;
}

/** Saldırı şu an işliyor mu (uyarı çizimiyle aynı koşul; boss pozu, art/boss-look.ts). */
export function atkOn(s: GameScene, e: Enemy, id: string) {
  const d = defsOf(e.type, !!s.lead).find((x) => x.id === id);
  return !!d && (d.shape === 'retinue' ? leadReady(s, e) : active(e, d));
}

/** Çağırma doğuş yerleri (uyarı ve doğuş aynı): boss ekrandaysa görüş kutusunda, oyuncudan ≥ `MINION_MIN_D`. */
export const MINION_MIN_D = 30;
const SLOT_INSET = 14;
function slotsOf(s: GameScene, e: Enemy, d: AtkDef) {
  const v = s.view(),
    p = s.p,
    hw = v.w / 2 - SLOT_INSET,
    hh = v.h / 2 - SLOT_INSET;
  return summonSlots(e.x, e.y, d.count!, d.rx!, d.ry!, {
    box: { x0: p.x - hw, y0: p.y - hh, x1: p.x + hw, y1: p.y + hh },
    px: p.x,
    py: p.y,
    minD: MINION_MIN_D,
  });
}

const colors: Record<string, number> = {};
/**
 * T34C tehlike alanı ek izi (ui/a11y-look.ts tellLook): yüksek kontrastta koyu dış çizgi, renk körü yardımında içi
 * çapraz tarama. İkisi de kapalıyken hiçbir şey çizmez (bugünkü uyarı).
 */
function zoneMark(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  rx: number,
  ry: number,
  c: number,
  F: number,
) {
  const T = tellLook(Access.look);
  if (T.under) g.lineStyle(F + 2, INK, 0.9).strokeEllipse(x, y, rx * 2, ry * 2);
  if (T.hatch) {
    const segs = hatchSegs(x, y, rx, ry, T.hatchGap);
    for (const [w, cc] of [
      [F + 2, INK],
      [F, c],
    ] as const) {
      g.lineStyle(w, cc, 0.9);
      for (const [x0, y0, x1, y1] of segs) g.lineBetween(x0, y0, x1, y1);
    }
  }
}
const col = (c = '#ffd84d') => (colors[c] ??= parseInt(c.slice(1), 16));

/**
 * Boss saldırı uyarıları (GameScene.drawFx): her saldırı kendi şeklinin uyarısını vuruş testiyle aynı geometride
 * gösterir. T8b: PixelLab şeritleri (`boss-tell-art.ts`, yalnız görsel) — öncü halka, çağırma yarığı, alanlar,
 * mermi halkası, Performans Müdürü kalem ucu ve bant sütunu; şeridi olmayan şekiller (nişan, koni, atılma şeridi
 * kenarı) yarı saydam dolgu yerine opak kesikli çizgi. Şerit uyarı süresince oynar (`tellIdx(u)`).
 */
export function drawBossTells(s: GameScene, g: Phaser.GameObjects.Graphics) {
  const pu = 0.5 + 0.5 * Math.sin(s.rt * 18),
    // FB8: uyarı çizgileri bir basamak kalın; vuruş alanını gösteren şerit, yay, elips sınırları aynı
    F = s.fxUp;
  GmTellArt.begin(s);
  BossTellArt.begin(s);
  laserBegin(s);
  for (const e of s.bosses) {
    if (e.dead || e.seg || !e.atk) continue;
    const st = e.atk;
    for (const d of defsOf(e.type, !!s.lead)) {
      const c = col(d.color),
        oy = e.y + (d.oy ?? 0),
        T = teleS(d);
      if (d.shape === 'line' || d.shape === 'cone') {
        if (st.busy !== d.id || (e.wind ?? 0) <= 0) continue;
        const u = 1 - e.wind! / T;
        if (d.shape === 'line') {
          // atılma şeridi (yön kilitli): opak kenarlar + uca kayan PixelLab okları (genişlik = gövde erimi,
          // uzunluk = atılma yolu + erim; alan aynı)
          const ux = e.ddx ?? 0,
            uy = e.ddy ?? 0,
            L = lineLen(d, e.spd),
            pts = lineRect(e.x, oy, ux, uy, L, d.w!),
            fr = dirFrame(ux, uy);
          const TL = tellLook(Access.look);
          if (TL.under)
            g.lineStyle(F * TL.wMul + 2, INK, 1)
              .lineBetween(pts[0].x, pts[0].y, pts[1].x, pts[1].y)
              .lineBetween(pts[3].x, pts[3].y, pts[2].x, pts[2].y);
          g.lineStyle(F * TL.wMul, c, 1);
          g.lineBetween(pts[0].x, pts[0].y, pts[1].x, pts[1].y).lineBetween(
            pts[3].x,
            pts[3].y,
            pts[2].x,
            pts[2].y,
          );
          // T34C renk körü yardımı: şerit boyunca enine basamak (merdiven deseni)
          if (TL.hatch) {
            const hw = d.w! / 2,
              nx = -uy * hw,
              ny = ux * hw;
            g.lineStyle(F, c, 0.9);
            for (const k of laneRungs(L)) {
              const cx = e.x + ux * k,
                cy = oy + uy * k;
              g.lineBetween(cx - nx, cy - ny, cx + nx, cy + ny);
            }
          }
          for (const k of laneArrows(L, u)) BossTellArt.add(s, 'gm_dash_tell', fr, e.x + ux * k, oy + uy * k);
        } else {
          // koni (kepçe): şeridi yalnız vuruş anı (`kuyruk_ladle_swing`); uyarı opak dış çizgi + dolan yay (r × u)
          const pts = conePoly(e.x, oy, st.dir ?? 0, d.r!, d.arc!) as Phaser.Math.Vector2[];
          g.lineStyle(F, 0x15171c, 1).strokePoints(pts, true);
          g.lineStyle(F, c, 0.75 + 0.25 * pu).strokePoints(pts, true);
          const a0 = (st.dir ?? 0) - ((d.arc! / 2) * Math.PI) / 180,
            a1 = (st.dir ?? 0) + ((d.arc! / 2) * Math.PI) / 180;
          g.lineStyle(2 * F, c, 1)
            .beginPath()
            .arc(e.x, oy, d.r! * u, a0, a1)
            .strokePath();
          // T34C renk körü yardımı: koninin içinde ışınlar (yelpaze deseni)
          if (tellLook(Access.look).hatch) {
            g.lineStyle(F, c, 0.9);
            for (let k = 1; k < 4; k++) {
              const a = a0 + ((a1 - a0) * k) / 4;
              g.lineBetween(e.x, oy, e.x + Math.cos(a) * d.r!, oy + Math.sin(a) * d.r!);
            }
          }
        }
        continue;
      }
      if (d.shape === 'laser') {
        // T27 göz lazeri: hat = isabet dikdörtgeni (`laserRect`), göz sprite'tan (boss-laser-art.ts)
        const b = st.beam?.[d.id];
        if (b) drawLaser(s, g, e, d, b, F);
        continue;
      }
      if (d.shape === 'zone') {
        const z = st.zone[d.id];
        if (!z) continue;
        const u = Math.min(1, z.t / T),
          art = zoneArt(e.type, d.id);
        if (art) {
          // alan elipsi şeridin içinde (r × ry birebir): porsiyon yukarıdan düşer (ayak sırası), iş saati zeminde
          BossTellArt.add(s, art.tell, tellIdx(art.tell, u), z.x, z.y, {
            depth: art.ground ? TELL_GROUND_D : z.y - 0.5,
          });
          zoneMark(g, z.x, z.y, d.r!, d.r! * d.ry!, c, F);
          continue;
        }
        // şeridi olmayan alan: dolan elips (vuruş alanı) + üstüne kapanan halka
        const R = d.r!,
          Ry = R * d.ry!;
        g.fillStyle(c, 0.1 + 0.25 * u).fillEllipse(z.x, z.y, R * 2, Ry * 2);
        g.lineStyle(F, c, 0.6 + 0.4 * pu).strokeEllipse(z.x, z.y, R * 2 * (2 - u), Ry * 2 * (2 - u));
        g.lineStyle(F, c, 0.5).strokeEllipse(z.x, z.y, R * 2, Ry * 2);
        zoneMark(g, z.x, z.y, R, Ry, c, F);
        continue;
      }
      if (d.shape === 'band') continue; // bantlar aşağıda (s.bands)
      if (d.shape === 'retinue' && !leadReady(s, e)) continue;
      const t = st.t[d.id] ?? 9;
      if (t >= T || !active(e, d)) continue;
      const u = 1 - t / T;
      if (d.shape === 'retinue') {
        // maiyet: boss'a kapanan kesikli halka + içe bakan oklar (boss renginde; Hayro'da beyaz kesik, zayıf yan 1)
        const px = leadTellOf(e.type);
        BossTellArt.add(s, px, tellIdx(px, u), e.x, e.y);
        continue;
      }
      if (d.shape === 'fan' || d.shape === 'volley') {
        // nişan: ateş açılarının aynısı (aimAt), dışa dolan opak kesikler (koyu altlık + boss rengi)
        const a0 = aimAt(s, e.x, oy),
          as = d.shape === 'fan' ? fanAngles(a0, d.count!, d.spread!) : [a0],
          dash = aimDashes(d.tl!, u);
        for (const [w, cc] of [
          [F + 2, 0x15171c],
          [F, c],
        ] as const) {
          g.lineStyle(w, cc, 1);
          for (const a of as) {
            const cx = Math.cos(a),
              sy = Math.sin(a);
            for (const [d0, d1] of dash)
              g.lineBetween(e.x + cx * d0, oy + sy * d0, e.x + cx * d1, oy + sy * d1);
          }
        }
        // Performans Müdürü: kırmızı kalemin ucunda büyüyen nişan yıldızı (boss ölçeğinde, sprite'a bağlı)
        if (e.type === 'can' && d.id === 'grades' && e.spr?.active) {
          const sp = e.spr,
            sc = Math.abs(sp.scaleX),
            [tx, ty] = ikTip(sp.frame.name) ?? [CAN_PEN.x, CAN_PEN.y],
            [x, y] = spritePoint(sp.x, sp.y, sp.displayOriginX, sp.displayOriginY, sc, sp.flipX, tx, ty);
          BossTellArt.add(s, 'can_grades_tell', tellIdx('can_grades_tell', u), x, y, {
            sc,
            depth: sp.depth + 0.02,
          });
        }
      } else if (d.shape === 'ring') {
        // halka: mermilerin çıkacağı açılarda düğümler, halka r 14 → 24 (Bedo boss'la döner)
        const px = ringTellOf(e.type),
          ph = d.spin ? e.anim : 0;
        if (px)
          BossTellArt.add(s, px, tellIdx(px, u), e.x, oy, {
            rot: ringRot(ph, d.count!),
            depth: (e.spr?.depth ?? e.y) + 0.02,
          });
        else {
          const R = 14 + 10 * u;
          g.fillStyle(c, 1);
          for (const a of ringAngles(d.count!, ph))
            g.fillRect(Math.round(e.x + Math.cos(a) * R), Math.round(oy + Math.sin(a) * R), 2 * F, 2 * F);
        }
      } else if (d.shape === 'spray') {
        // güdümlü mail: çıkış yönleri + T3 PixelLab uyarısı (baş üstü "!", telefon parlaması, kırmızı dış çizgi
        // nabzı; yalnız görsel, tele süresi aynı). Eski yanıp sönen nokta yalnız sprite yoksa
        if (e.spr?.active) GmTellArt.show(s, e.spr, u, s.rt);
        else g.fillStyle(c, 0.4 + 0.6 * pu).fillCircle(e.x, oy - 10, (3 + 2 * pu) * F);
        g.lineStyle(F, c, 0.3 + 0.5 * u);
        for (const [vx, vy] of d.vel!) {
          const k = 16 / (Math.hypot(vx, vy) || 1);
          g.lineBetween(e.x, oy, e.x + vx * k, oy + vy * k);
        }
      } else if (d.shape === 'summon') {
        // çağırma (T10 maiyet + T8b şerit): doğacakları yerde yarık + ışık sütunu şeridi (son karede doğar).
        // Noktalar doğuşla aynı (`slotsOf`); ayak sırasında
        const px = summonMarkOf(e.type),
          i = tellIdx(px, u);
        for (const q of slotsOf(s, e, d)) {
          const x = Math.round(q.x),
            y = Math.round(q.y);
          BossTellArt.add(s, px, i, x, y, { depth: y - 0.5 });
        }
      }
    }
  }
  drawBands(s, g, F);
  GmTellArt.end(s);
  BossTellArt.end(s);
}

/**
 * Performans Müdürü'nün not bantları (T8b): ekran boyu sütun PixelLab dama karolarıyla (yarı saydam dolgu ve tam
 * ekran beyaz yok); son %40 sık dama, vuruştan sonra iki kare sık kalır, isabet şeridi `can_band_hit` ayrı (fx).
 * Genişlik = vuruş genişliği `w` (40, şerit 40).
 */
function drawBands(s: GameScene, g: Phaser.GameObjects.Graphics, F: number) {
  if (!s.bands.length) return;
  const wv = s.cameras.main.worldView;
  for (const b of s.bands) {
    const u = Math.min(1, b.t / b.T);
    if (b.hit && b.t - b.T > BAND_AFTER) continue;
    if (b.src !== 'can') {
      // T31 Mute Bey "paylaş": İK'nın dama şeridi değil, boss renginde ekran boyu dikdörtgen (vuruş genişliği `w`);
      // dolgu uyarı boyunca koyulaşır, kenarlar opak, vuruşta bir an dolu
      const c = col(bossHex(b.src)),
        x0 = b.x - b.w / 2;
      g.fillStyle(c, b.hit ? 0.55 : 0.08 + 0.3 * u).fillRect(x0, wv.y, b.w, wv.height);
      g.lineStyle(F, 0x15171c, 1).strokeRect(x0 - F, wv.y - F, b.w + 2 * F, wv.height + 2 * F);
      g.lineStyle(F, c, 1).strokeRect(x0, wv.y, b.w, wv.height);
      continue;
    }
    const fr = bandFrame(b.t, u, !!b.hit);
    for (const y of bandTiles(wv.y, wv.height)) BossTellArt.add(s, 'can_band_tell', fr, b.x, y);
  }
}

/**
 * Olay zaman çizelgesinden: boss'u ekran kenarında doğur; karşılaşma makinesi (systems/encounter.ts) kurulur ve
 * niyetleri uygulanır: `intro` → giriş kartı + slow-mo (`bossIntro`). Saat kilidi niyeti (`lock`, Kilitçioğlu)
 * makinede tutulur; GameScene her adım `clock-lock`'a yansıtır. `card`: kahramanın boss repliği kartta cevap olur
 * (yoksa cevap sahada söylenir, eskisi gibi).
 */
export function spawnBoss(
  s: GameScene,
  type: string,
  time: string,
  quote: string,
  card = false,
  reply: Line | null = null,
  short = false,
  fixed = false,
) {
  const e = s.spawnRing(type, s.ot ? null : (BAL.boss.enter?.[type] ?? null)); // K12: kanca boss'u görüş içinde girer
  e.enc = new Encounter(type);
  for (const i of e.enc.begin())
    if (i.k === 'intro') bossIntro(s, type, time, quote, card, reply, short, fixed);
  if (type === 'gm' && s.rule === 'cum') {
    const k = gmFriMul(s); // ×1,5; Faz E Kıdem hediyesi ×1,25
    e.hp *= k;
    e.maxhp *= k;
  }
  if (type === 'kuyruk') {
    const n = s.rule === 'car' ? 24 : 12;
    for (let i = 0; i < n; i++) {
      const sg = s.spawn('kseg', e.x, e.y);
      sg.hp = sg.maxhp *= PACE.bossHp * (s.ot ? 1 : bossHpW('kuyruk')); // K12: tepsili sıra da kanca boyu
      sg.seg = true;
      sg.head = e;
      e.segs!.push(sg);
    }
  }
  bossKick(s, e); // diyalog seçimi: boss sahnesinde Lafı kes → hızlı başlar, ilk darbe senden (systems/choices-fx.ts)
  applyBossMod(s, e, s.bmod[type]);
  return e;
}

/** kahramanın boss repliği bekleme süresi (rt sn; kart açıkken dünya durur, sahadaki eski zamanlama) */
const REPLY_DELAY = 2.6;

/**
 * `intro` niyeti: ağır çekim, VS giriş kartı (UIScene, ui/vs-intro.ts; `short`: kısa sürüm), sarsıntı, ses. Kahramanın boss repliği
 * (`quip('boss')`, seçilen satırı döndürür) kartta boss sözüne cevap olur (Cenk 2026-12-04); boss × persona çifti
 * varsa (`data/vs-lines.json`, F5M) kart çifti söyler, bu replik yalnız yedektir; her iki durumda sahada
 * ikinci kez balon açılmaz (`GameScene.introReply`). Headless adımda (`manual`: kart dünyayı durdurmaz) cevap
 * sahada da kalır: balon akışı ve simülasyon eskisiyle aynı (bot eşliği).
 */
function bossIntro(
  s: GameScene,
  type: string,
  time: string,
  quote: string,
  card: boolean,
  then: Line | null,
  short = false,
  fixed = false,
) {
  s.slowmo = 1.6;
  // VS girişi (F2A): parlama yok (vizyon §7, WCAG 2.3.1); kart kendi yarılarıyla girer
  // giriş repliğinin kahraman cevabı varsa (`then`; ör. "Tepsin hâlâ bende." → Pınar'ın intikam satırı) kartta o
  if (then) s.speech.avoid(then.id);
  // F6V: kısa VS'de de kahraman kartta cevap verir (eskiden kısa VS'de sessiz girer, `then` cevabı hiç söylenmezdi:
  // Cenk "pınarın kendisi geliyor ama sözü gelmeden kesiliyor"); kart cevap okunana dek açık (encounter.ts vsPlan)
  const picked = then ? then.text : s.speech.quip('boss', REPLY_DELAY, 1, [type], type),
    reply = card ? picked : null;
  if (reply && !s.manual) s.introReply = { text: reply, until: s.rt + REPLY_DELAY + 1 };
  s.events.emit('bossintro', {
    type,
    name: ED[type].name ?? type,
    time,
    quote,
    mod: bossModText(s.bmod[type]),
    reply,
    short,
    // Hikâye: söz ve cevap motordan (VS sırası, cuts.ts bossQuote); kart çifti yeniden aramaz
    ...(fixed ? { fixed } : {}),
  });
  shakeCss(s.cameras.main, 350, 4);
  Sound.boss(type, short ? 1 : 0.75); // tam girişte sahnenin kendi sesleri de var (entrance-art.ts)
  Haptic.heavy();
}
/**
 * Faz 2 R13 gündem maddesi doğumda (systems/bossmod.ts; `s.bmod` yalnız Faz 2 açıkken dolu): can/hız çarpanı,
 * "Herkes Davetli" kopyaları (boss değil: yalnız temasla vurur, boss listesine girmez, halka/ok yok), boss üstünde
 * madde adı. Zamanlı etkiler `bossModTick`'te. "Ertelendi" çizelgede (`delayBosses`).
 */
export function applyBossMod(s: GameScene, e: Enemy, id: string | undefined) {
  const m = id ? BOSSMOD.mods[id] : undefined;
  if (!m) return;
  e.bm = id;
  const f = m.fx;
  if (f.hp) {
    e.hp *= f.hp;
    e.maxhp *= f.hp;
  }
  if (f.spd) e.spd *= f.spd;
  if (f.copies) {
    const [n, k] = f.copies;
    for (let i = 0; i < n; i++) {
      if (s.full()) break;
      const a = (i / n) * TAU + 0.6,
        c = s.spawn(e.type, e.x + Math.cos(a) * 34, e.y + Math.sin(a) * 24);
      c.boss = false;
      c.decoy = true;
      c.hp = c.maxhp = e.maxhp * k;
      c.xp = 1;
      s.bosses = s.bosses.filter((b) => b !== c);
    }
  }
  const t = bossModText(id);
  if (t) s.floatText(e.x, e.y - 46, t.name, bossHex(e.type));
}

/**
 * Gündem maddesinin zamanlı etkileri (her adım, bossAI başında). Döner: true = boss çekildi (Kısa Toplantı), AI'ya
 * gerek yok. Kamera Kapalı: hedeflenemez penceresi (`e.hidden`; `GameScene.nearest/bossNear` atlar, alan vurur).
 * Toplantı Uzatıldı: yarı canın altında bir kez geri dolar. Ek Katılımcı: `summonMod` saldırılarının sayacı (çağırmalar, İK bandı) daha hızlı akar.
 */
export function bossModTick(s: GameScene, e: Enemy, dt: number): boolean {
  const m = e.bm ? BOSSMOD.mods[e.bm] : undefined;
  if (!m) return false;
  const f = m.fx,
    age = s.rt - (e.born ?? s.rt);
  if (f.hide) e.hidden = hiddenAt(age, f.hide);
  const g = regenAmt(e.hp, e.maxhp, !!e.bmUsed, f.regen);
  if (g > 0) {
    e.bmUsed = true;
    e.hp = Math.min(e.maxhp, e.hp + g);
    s.floatText(e.x, e.y - 40, `+%${Math.round((f.regen?.[1] ?? 0) * 100)}`, '#5be0a3');
  }
  if (f.summon && f.summon > 0 && f.summon < 1) {
    const st = atkOf(e);
    for (const d of attacksOf(BOSS_ATK, e.type)) if (d.summonMod) st.t[d.id] -= dt * (1 / f.summon - 1);
  }
  if (f.leave && age > f.leave) {
    // süre doldu: ödülsüz çekilir (boss karnesine işlenmez), Hayro'nun sırası da dağılır
    // başlık onaylı madde adı; alt satır ekip onaylı (approvals/2026-12-02-faz2-hints.md §2, boss adı başlıkta yok)
    for (const sg of e.segs ?? []) if (!sg.dead) s.kill(sg, true);
    s.kill(e, true);
    // T21: kart boss düştükten sonra (boss akışı; başka boss ayaktaysa düşer)
    s.banner(m.name.toLocaleUpperCase('tr'), 'Toplantı bitti. Boss ödülsüz kalktı.', false, true);
    return true;
  }
  return false;
}

/** (x, y) çıkışından oyuncunun vurulma noktasına (p.y - 10; çarpışma testiyle aynı) açı. */
const aimAt = (s: GameScene, x: number, y: number) => Math.atan2(s.p.y - 10 - y, s.p.x - x);
function shoot(s: GameScene, b: Omit<EnemyBullet, 'spr' | 't' | 'px'>) {
  // T3/T8b: PixelLab mermileri (GM maili/halka zarfı, tepsi, not kâğıdı, prompt; döngü); yoksa atlas `<k>_0`
  const px = bulletPx(b.k, b.src, b.atk),
    spr = px
      ? s.add
          .image(b.x, b.y, PXFX_TEX, pxFrame(px, 0))
          .setDepth(1e5)
          .setOrigin(...pxOrigin(px))
      : s.add.image(b.x, b.y, 'sp', `${b.k}_0`).setDepth(1e5);
  s.ebul.push({ ...b, t: 0, spr, px });
}

/**
 * T8b tek seferlik PixelLab efekti (isabet, vuruş anı): sahnenin efekt listesine (`GameScene.addFx`, simülasyon
 * saatiyle yaşlanır, kartta donar). Yalnız görsel: RNG yok, simülasyona dokunmaz; efekt listesi olmayan test
 * sahnesinde hiçbir şey yapmaz. `feet` derinlik (ayak sırası), `sc` tam sayı ölçek.
 */
function pxFx(
  s: GameScene,
  px: PxfxName,
  x: number,
  y: number,
  feet: number,
  flip = false,
  sc = 1,
  tex?: string,
) {
  if (typeof s.addFx !== 'function' || !Number.isFinite(x) || !Number.isFinite(y)) return;
  // `tex`: CEO'nun kendi kıyafetindeki artgörüntü (yoksa şeridin kendisi)
  const ghost = tex?.startsWith('boss_') ? { ghost: tex } : null;
  s.addFx({ k: 'px', px, x, y, T: pxDur(px), sc, flip, layer: 'top', feet, ...ghost });
}
/** Kahraman gövdesine isabet (manifest: gövde ortası p.y − 12; kahramanın hemen önünde). */
const heroHit = (s: GameScene, px: PxfxName) => pxFx(s, px, s.p.x, s.p.y - 12, s.p.y + 0.5);
/** GM atılma artgörüntüsü aralığı (sn) ve son bırakılış / temas efekti (boss başına; yalnız görsel durum). */
const GHOST_EVERY = 0.08;
const dashFx = new WeakMap<Enemy, { ghost: number; hit: boolean }>();

/** Vuruş anı geri bildirimi (veri `fx`): sarsıntı, ses, titreşim. Simülasyonu değiştirmez. */
function feel(s: GameScene, fx: AtkFx | undefined) {
  if (!fx) return;
  if (fx.shake) shakeCss(s.cameras.main, fx.shake[0], fx.shake[1]);
  if (fx.sfx) Audio.sfx(fx.sfx);
  if (fx.haptic) Haptic.heavy();
}

/** Saldırı söz/ipucu kancaları: balon (bossq.json `atk`; `barkP` olasılık, 1'de RNG çağrılmaz), havuz lafı. */
function talk(s: GameScene, e: Enemy, d: AtkDef) {
  if (d.say) s.enemySay(e); // havuzdan, tekrar etmeyen (data/say.json)
  if (d.bark && (d.barkP === undefined || s.rng.next() < d.barkP)) bossBark(s, e, d.bark);
}

/** Anlık şekiller: ateş (mermi), bant, çağırma. */
function fire(s: GameScene, e: Enemy, d: AtkDef) {
  const p = s.p,
    x = e.x,
    y = e.y + (d.oy ?? 0),
    spr = d.spr ?? [],
    bullet = (i: number, vx: number, vy: number, bx = x, by = y) =>
      shoot(s, {
        k: spr[i % spr.length],
        src: e.type,
        atk: d.id,
        x: bx,
        y: by,
        vx,
        vy,
        life: d.life!,
        dmg: d.dmg!,
      });
  switch (d.shape) {
    case 'fan':
      fanAngles(aimAt(s, x, y), d.count!, d.spread!).forEach((a, i) =>
        bullet(i, Math.cos(a) * d.speed!, Math.sin(a) * d.speed!),
      );
      break;
    case 'volley': {
      // aynı doğrultuda arka arkaya (öndeki önde)
      const a = aimAt(s, x, y),
        c = Math.cos(a),
        sn = Math.sin(a);
      for (let i = 0; i < d.count!; i++)
        bullet(i, c * d.speed!, sn * d.speed!, x - c * i * d.gap!, y - sn * i * d.gap!);
      break;
    }
    case 'ring':
      ringAngles(d.count!, d.spin ? e.anim : 0).forEach((a, i) =>
        bullet(i, Math.cos(a) * d.speed!, Math.sin(a) * d.speed!),
      );
      break;
    case 'spray':
      d.vel!.forEach(([vx, vy], i) =>
        shoot(s, {
          k: spr[i % spr.length],
          src: e.type,
          atk: d.id,
          x,
          y,
          vx,
          vy,
          life: d.life!,
          dmg: d.dmg!,
          home: true,
          turn: d.home,
        }),
      );
      break;
    case 'band': {
      const xs = [p.x];
      if (d.rageExtra && rageNow(e)) xs.push(p.x + (s.rng.next() < 0.5 ? -1 : 1) * d.rageExtra); // öfkeli: iki şerit
      // Faz E sakin müdür: bant hasar çarpanı (k)
      for (const bx of xs)
        s.bands.push({
          x: bx,
          w: d.w!,
          t: 0,
          T: teleS(d),
          k: e.calm,
          dmg: d.dmg!,
          src: e.type,
          atk: d.id,
          fx: d.fx,
        });
      break;
    }
    case 'summon': {
      // T10 maiyet: uyarıdaki noktalarda, türler sırayla (`spawns`); düşman tavanı (boss çağrıları 260)
      if (s.full()) break;
      const types = d.spawns ?? [d.spawn!];
      slotsOf(s, e, d).forEach((q, i) => {
        if (s.full()) return;
        const m = s.spawn(types[i % types.length], q.x, q.y);
        if (d.hpMul) m.hp = m.maxhp = m.maxhp * d.hpMul;
        if (d.xpMul) m.xp *= d.xpMul;
        if (d.minion) m.minion = e.type;
      });
      break;
    }
    case 'retinue':
      leadBegin(s, e, d); // boss lider: saat kilidi + maiyet/kaçış (encounter niyetleri, boss-lead-fx)
      break;
  }
}

/**
 * T8b GM atılması (yalnız görsel): her `GHOST_EVERY` sn boss'un yerinde kırmızı dama artgörüntüsü (boss ölçeğinde,
 * boss'un arkasında, aynı aynalama); gövde teması (GameScene temas testiyle aynı elips) atılma başına bir kez
 * `gm_dash_hit`.
 */
function dashArt(s: GameScene, e: Enemy, dt: number) {
  const st = dashFx.get(e);
  if (!st) return;
  st.ghost -= dt;
  if (st.ghost <= 0) {
    st.ghost += GHOST_EVERY;
    const sc = Math.max(1, Math.abs(e.spr?.scaleX ?? s.fxUp ?? 1));
    pxFx(s, 'gm_dash_ghost', e.x, e.y, e.y - 1, !!e.spr?.flipX, sc, e.spr?.texture?.key);
  }
  const p = s.p;
  if (!st.hit && Math.hypot(p.x - e.x, (p.y - e.y) * 1.4) < e.r + 6) {
    st.hit = true;
    heroHit(s, 'gm_dash_hit');
  }
}

/**
 * Meşgul eden şekiller (cone, line): hazırlık (`e.wind`, uyarı = `tele`) → vuruş. Meşgulken hareket kipi döner ve
 * sonraki saldırılar bu adım işlenmez (prototip: kepçe sırasında tepsi sayacı, atılma sırasında hiçbir şey).
 */
function busyStep(s: GameScene, e: Enemy, d: AtkDef, st: AtkState, dt: number): 'dash' | 'wind' | null {
  const p = s.p,
    oy = d.oy ?? 0;
  st.t[d.id] ??= d.t0; // lazy: ilk işlendiği adımda başlar
  if (d.cdFrom === 'start') st.t[d.id] -= dt; // kepçe: bekleme hazırlık sırasında da akar
  if (st.busy === d.id) {
    if (d.shape === 'line' && (e.dash ?? 0) > 0) {
      dashArt(s, e, dt);
      e.dash! -= dt;
      if (e.dash! <= 0) {
        st.busy = undefined;
        if (d.weak) openWeak(s, e); // Faz E zaafı: atılma şeridinin sonunda duvarda durur
      }
      return 'dash';
    }
    e.wind! -= dt;
    if (e.wind! > 0) return 'wind';
    e.wind = 0;
    feel(s, d.fx);
    if (d.shape === 'line') {
      // yön hazırlık başında kilitlendi (yerdeki şerit): oyuncu kaçabilir; hasar gövde teması (GameScene)
      e.dash = d.dash!;
      dashFx.set(e, { ghost: 0, hit: false });
      return 'dash';
    }
    st.busy = undefined;
    // T8b: kepçe yayı vuruş anında boss gövdesine (sağa bakan şerit, sola dönükse aynalı; boss'un önünde)
    pxFx(s, 'kuyruk_ladle_swing', e.x, e.y + oy, e.y + 0.5, e.face < 0);
    if (inCone(p.x, p.y, e.x, e.y + oy, st.dir!, d.r!, d.arc!)) {
      s.damagePlayer(d.dmg!, e.type, d.id, e); // oda fiziği: kepçe duvar ardına işlemez
      heroHit(s, 'boss_hit');
    }
    if (d.weak) openWeak(s, e); // Faz E zaafı: kepçe vuruşundan sonra nefes
    return 'wind';
  }
  if (d.cdFrom !== 'start') st.t[d.id] -= dt;
  if (st.busy || st.t[d.id] > 0 || !active(e, d, true)) return null;
  if (d.trig !== undefined && Math.hypot(p.x - e.x, p.y - e.y) > d.trig) return null;
  st.t[d.id] = d.cdRand ? d.cd + s.rng.next() * d.cdRand : d.cd;
  st.busy = d.id;
  e.wind = teleS(d);
  if (d.shape === 'line') {
    const dx = p.x - e.x,
      dy = p.y - e.y,
      dd = Math.hypot(dx, dy) || 1;
    e.ddx = dx / dd;
    e.ddy = dy / dd;
  } else {
    st.dir = Math.atan2(p.y - (e.y + oy), p.x - e.x);
    e.face = p.x < e.x ? -1 : 1;
  }
  Sound.event('warn');
  talk(s, e, d);
  if (d.tip) s.events?.emit('tip', d.tip); // ilk-kez ipucu (görülmüşse UIScene yok sayar)
  return null;
}

/**
 * T31 "sessize": alan kahramanı `k` hız çarpanıyla `t` sn yavaşlatır (üst üste binmez: en güçlü çarpan, en uzun süre).
 * Mahmut ultisi (dokunulmazlık) ve seçim sonrası bağışıklıkta işlemez; geçersiz değer yok sayılır.
 */
export function zoneSlow(
  s: Pick<GameScene, 'atkSlowT' | 'atkSlowK' | 'ultiShield' | 'pickGrace'>,
  v: [number, number],
) {
  const [k, t] = v;
  if (s.ultiShield > 0 || s.pickGrace > 0) return;
  if (!(k > 0 && k < 1) || !(t > 0)) return;
  s.atkSlowK = s.atkSlowT > 0 ? Math.min(s.atkSlowK, k) : k;
  s.atkSlowT = Math.max(s.atkSlowT, t);
}

/** Gecikmeli alan (zone): oyuncunun o anki yerine düşer, `tele` sonra içindeyse bir kez; açıkken sayaç durur. */
function zoneStep(s: GameScene, e: Enemy, d: AtkDef, st: AtkState, dt: number) {
  const z = st.zone[d.id],
    p = s.p;
  if (z) {
    z.t += dt;
    if (z.t >= teleS(d)) {
      // T8b: alanın kendi vuruşu (porsiyon sıçraması / iş saati şok halkası) alan merkezine
      const art = zoneArt(e.type, d.id);
      if (art) pxFx(s, art.hit, z.x, z.y, z.y);
      if (inZone(p.x, p.y, z.x, z.y, d.r!, d.ry!)) {
        s.damagePlayer(d.dmg!, e.type, d.id, z);
        heroHit(s, 'boss_hit');
        if (d.slow) zoneSlow(s, d.slow);
      }
      feel(s, d.fx);
      delete st.zone[d.id];
    }
    return;
  }
  if (!active(e, d, true)) return;
  st.t[d.id] = (st.t[d.id] ?? d.t0) - dt; // lazy: koşul ilk sağlandığında başlar
  if (st.t[d.id] > 0) return;
  st.t[d.id] = d.cd;
  st.zone[d.id] = { x: p.x, y: p.y, t: 0 };
  if (d.dmg) Sound.event('warn');
  talk(s, e, d);
}

/**
 * T27 göz lazeri (`laser`): boss durur (`wind`), hat ayaktan oyuncunun o anki yerine kilitlenir; `tele` boyunca
 * yalnız uyarı (hasar yok), sonra `beam` sn ışın oyuncuya en çok `turn` rad/sn döner ve içindeyse bir kez vurur.
 * Sürerken sonraki saldırılar beklemede (listede `lead`'den hemen sonra). Bekleme `cd`, ışın bitince akar.
 */
function laserStep(s: GameScene, e: Enemy, d: AtkDef, st: AtkState, dt: number): 'wind' | null {
  const p = s.p,
    ox = e.x,
    oy = e.y + (d.oy ?? 0),
    b = st.beam?.[d.id];
  if (b) {
    const T = teleS(d),
      was = b.t,
      r = beamStep(b, d, dt, ox, oy, p.x, p.y);
    if (r.phase === 'tell') {
      e.wind = Math.max(0, T - b.t);
      return 'wind';
    }
    e.wind = 0;
    if (was < T) feel(s, d.fx); // ışının ilk adımı
    if (r.hit) {
      s.damagePlayer(d.dmg!, e.type, d.id, e); // ışın duvar/camdan geçmez
      heroHit(s, 'boss_hit');
    }
    if (r.phase === 'beam') return 'wind';
    delete st.beam![d.id];
    st.busy = undefined;
    if (d.weak) openWeak(s, e);
    return null;
  }
  st.t[d.id] ??= d.t0; // lazy: ilk işlendiği adımda başlar
  if (st.busy) return null;
  st.t[d.id] -= dt;
  if (st.t[d.id] > 0 || !active(e, d, true)) return null;
  if (d.trig !== undefined && Math.hypot(p.x - e.x, p.y - e.y) > d.trig) return null;
  const a = Math.atan2(p.y - oy, p.x - ox);
  if (!Number.isFinite(a)) return null;
  st.t[d.id] = d.cdRand ? d.cd + s.rng.next() * d.cdRand : d.cd;
  st.busy = d.id;
  (st.beam ??= {})[d.id] = { a, t: 0 };
  e.wind = teleS(d);
  Sound.event('warn');
  talk(s, e, d);
  if (d.tip) s.events?.emit('tip', d.tip);
  return 'wind';
}

/**
 * Tek saldırı yürütücüsü: boss'un veri listesi sırayla. Sayaçlı şekiller `t0`'dan geri sayar, uyarı `tele` öncesi
 * çizilir (`tip`: uyarı başladığı adımda ilk-kez ipucu), sıfırda ateşler ve `cd`'ye döner. Hareket kipi döner.
 */
export function runAttacks(s: GameScene, e: Enemy, dt: number): 'walk' | 'dash' | 'wind' {
  const st = atkOf(e);
  for (const d of defsOf(e.type, !!s.lead)) {
    if (d.shape === 'retinue' && !leadReady(s, e)) continue; // tek sefer, bir anda tek lider
    if (d.shape === 'zone') {
      zoneStep(s, e, d, st, dt);
      continue;
    }
    if (d.shape === 'cone' || d.shape === 'line') {
      const m = busyStep(s, e, d, st, dt);
      if (m) return m;
      continue;
    }
    if (d.shape === 'laser') {
      const m = laserStep(s, e, d, st, dt);
      if (m) return m;
      continue;
    }
    if (!active(e, d, true)) continue;
    const was = st.t[d.id] ?? d.t0, // lazy: koşul ilk sağlandığında başlar
      now = (st.t[d.id] = was - dt),
      T = teleS(d);
    // ilk-kez ipucu `bossRing` (systems/hints.ts): büyüyen uyarı halkası çizilmeye başladığı adımda
    if (d.tip && was >= T && now < T) s.events?.emit('tip', d.tip);
    if (d.dmg && T > 0 && was >= T && now < T) Sound.event('warn'); // kaçılacak an: hep aynı ses
    if (now > 0) continue;
    st.t[d.id] = (d.cdRand ? d.cd + s.rng.next() * d.cdRand : d.cd) * (d.rageCd && rageNow(e) ? d.rageCd : 1);
    fire(s, e, d);
    if (d.weak) openWeak(s, e); // Faz E zaafı: saldırıyı bitirince nefes
    talk(s, e, d);
  }
  return 'walk';
}

/** Boss davranışı; hareket kipi döner: 'walk' (oyuncuya yürü), 'dash' (atıl), 'wind' (hazırlan, dur). */
export function bossAI(s: GameScene, e: Enemy, dt: number): 'walk' | 'dash' | 'wind' {
  const rng = s.rng;
  if (bossModTick(s, e, dt)) return 'walk';
  // sıradaki toplantı (balance.json boss.leave): sonra gelen boss başladıysa ödülsüz kalkar; boss'lar üst üste binmez
  // Mülakat Günü (ADR 0022): yenilmeyen boss çekilmez, kovalar
  if (!s.ot && !s.iv && !e.seg && bossLeaves(e, s.bosses, BAL, s.ws.leaveNext)) {
    e.left = true;
    for (const sg of e.segs ?? []) if (!sg.dead) s.kill(sg, true);
    s.kill(e, true);
    // T21: sonraki boss sahada → boss akışı kartı düşer (savaşta bildirim yok)
    s.banner('', 'Toplantı bitti. Boss ödülsüz kalktı.', false, true);
    return 'walk';
  }
  e.sayT! -= dt;
  if (e.sayT! <= 0) {
    e.sayT = 4 + rng.next() * 3;
    s.enemySay(e);
  }
  for (const k in e.imm!) e.imm![k] -= dt;

  // trait: Hayro'nun tepsili sırası başın izinden gelir
  if (e.type === 'kuyruk') {
    const path = e.path!,
      last = path[path.length - 1];
    if (!last || Math.hypot(last[0] - e.x, last[1] - e.y) > 3) {
      path.push([e.x, e.y]);
      if (path.length > 200) path.shift();
    }
    e.segs!.forEach((sg, i) => {
      const q = path[path.length - 1 - (i + 1) * 4];
      if (q && !sg.dead) {
        sg.face = q[0] < sg.x ? -1 : 1;
        sg.x = q[0];
        sg.y = q[1];
      }
    });
  }
  // trait: Kilitçioğlu süre sınırı (denetim 2026-11-30: run'ların %12,5'i 17:55'te kilitleniyordu): 35 gerçek
  // sn sonra toplantıya girer, saat yeniden akar; yenilmiş sayılmaz (boss karnesine işlenmez)
  if (e.type === 'm55' && !s.iv && s.rt - (e.born ?? s.rt) > m55Max(s, M55_MAX)) {
    s.kill(e, true);
    s.banner('KİLİTÇİOĞLU TOPLANTIYA GİRDİ', '"Bunu yazılı iletirim." Saat yeniden akıyor.', false, true); // T21: kalktıktan sonra
    return 'walk';
  }
  return runAttacks(s, e, dt);
}

/** Boss saldırı balonu (bossq.json `<tür>.atk`; bark `atk:k`): ana zamanlayıcının lafını da erteler. */
function bossBark(s: GameScene, e: Enemy, k: string) {
  const t = line({ ch: 'bark', who: `boss:${e.type}`, on: `atk:${k}` })?.text;
  if (!t) return;
  s.say(e, t, readTime(t, true), 'boss');
  s.speech.heard(e);
  e.sayT = Math.max(e.sayT ?? 0, 3);
}

/** Boss öldü: son sözü (bossq.json `death`; şimdilik Hayro) yerinde kalan hayalet konuşmacıyla. */
export function bossDeath(s: GameScene, e: Enemy) {
  const t = line({ ch: 'bark', who: `boss:${e.type}`, on: 'death' })?.text;
  if (!t || e.seg) return;
  const ghost = { x: e.x, y: e.y, type: e.type }; // balon rengi ve yüksekliği boss tipinden
  s.say(ghost, t, readTime(t, true), 'boss');
}

/** Düşman mermileri (güdümlü olanlar `turn` rad/sn döner) ve gecikmeli bantlar. */
export function updateBossProjectiles(s: GameScene, dt: number) {
  const p = s.p,
    hitR = BOSS_ATK.rules.hitR;
  for (const b of s.ebul) {
    b.t += dt;
    if (b.home) {
      const a = Math.atan2(p.y - 10 - b.y, p.x - b.x),
        c = Math.atan2(b.vy, b.vx),
        tr = b.turn ?? 0;
      let d = a - c;
      while (d > Math.PI) d -= TAU;
      while (d < -Math.PI) d += TAU;
      const na = c + Math.max(-tr * dt, Math.min(tr * dt, d)),
        sp = Math.hypot(b.vx, b.vy);
      b.vx = Math.cos(na) * sp;
      b.vy = Math.sin(na) * sp;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.t > b.life) b.dead = true;
    // oda fiziği: boss mermisi duvar/cama çarpınca söner (kural yoksa room null)
    if (s.room?.wallAt(b.x, b.y + SHOT_GROUND)) {
      s.room.stat.shot++;
      b.dead = true;
      continue;
    }
    if (Math.hypot(b.x - p.x, b.y - (p.y - 10)) < hitR) {
      b.dead = true;
      // Faz D stat basamağı (Ajan Mehmet): boss mermisinden kaçınma ihtimali; kit yoksa RNG çağrılmaz
      if (s.kitDodge > 0 && s.rng.next() < s.kitDodge) continue;
      s.damagePlayer(b.dmg, b.src, b.atk);
      heroHit(s, hitPxOf(b.px)); // T8b: merminin kendi isabeti (yalnız görsel)
    }
  }
  for (const b of s.ebul) if (b.dead) b.spr.destroy();
  s.ebul = s.ebul.filter((b) => !b.dead);
  for (const b of s.bands) {
    b.t += dt;
    if (b.t >= b.T && !b.hit) {
      b.hit = true;
      feel(s, b.fx);
      // T8b: bant vuruşu kahraman hizasında, ayak çizgisinde (kahramanın arkasında); isabette gövde kıvılcımı
      if (b.src === 'can') pxFx(s, 'can_band_hit', b.x, p.y, p.y - 0.5);
      if (inBand(p.x, b.x, b.w)) {
        // oda fiziği: bandı atan boss'la arada duvar varsa işlemez
        s.damagePlayer(
          b.dmg * (b.k ?? 1),
          b.src,
          b.atk,
          s.room ? s.bosses.find((o) => o.type === b.src && !o.dead) : null,
        );
        heroHit(s, 'boss_hit');
      }
    }
  }
  s.bands = s.bands.filter((b) => b.t < b.T + 0.3);
}

/**
 * Mermi ölçeği istisnası (T8b zayıf yan 2): yok. Tepsi yeniden çizildi (yandan çelik tepsi + iki bardak, koyu
 * çizgi) ve ×1'de telefonda okunuyor; büyütme gerekirse buraya tam sayı (ör. 2).
 */
const TRAY_SC: Partial<Record<PxfxName, number>> = {};

export function syncBossProjectiles(s: GameScene) {
  const F = s.fxUp; // FB8: boss mermisi görseli bir basamak iri (çarpışma yarıçapı değişmez)
  for (const b of s.ebul) {
    b.spr.setPosition(Math.round(b.x), Math.round(b.y));
    const px = b.px,
      k = px ? (TRAY_SC[px] ?? 1) : F; // T3: PixelLab karesi karakterlerle aynı ölçekte (fxUp yok)
    if (b.spr.scaleX !== k) b.spr.setScale(k);
    if (px) {
      const fr = pxAt(px, b.t); // T3: zarf döngüsü (simülasyon yaşıyla)
      if (b.spr.frame.name !== fr) b.spr.setFrame(fr);
    }
  }
}
