import type Phaser from 'phaser';
import { Haptic } from '../platform/haptics';
import { Audio } from './audio';
import { BOSSC, BOSSMOD, ED, type EnemyDef } from '../data';
import { bossModText, hiddenAt, regenAmt } from './bossmod';
import { readTime } from './speech';
import { pace } from './meta';
import { BAL, bossHpW, bossLeaves } from './balance';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { bossKick, gmFriMul, m55Max, openWeak } from './choices-fx';
import { shakeCss } from '../platform/screen';
import { Encounter } from './encounter';
import type { Line } from './lines/types';
import { line } from './lines/book';

/**
 * Bosslar — prototipteki boss() (v2-game.js), bossAI(), updShots() içindeki ebul/bands ve kill() boss dalı.
 *
 * | Boss | Davranış |
 * | --- | --- |
 * | Hayro Şef (12:00, id `kuyruk`; docs/design/boss-hayro.md; K12 kısa kanca: görüş içinde girer, can × `boss.hpW`) | tepsili sıra (`kseg`, 12; Çarşamba 24) şefin izinden gelir, şef ölünce dağılır; 4,5 sn'de 3'lü tepsi; yakına kepçe savurma (0,6 sn durur, 100° yay); can < %50 porsiyon alanı (0,8 sn sonra) |
 * | Performans Müdürü (15:00, eski Çan Eğrisi) | 2,8 sn'de bir 5'li not yelpazesi; 6,5 sn'de bir dikey kırmızı bant (yarı canda iki bant), bant 17 hasar |
 * | AI Ajan Bedo (16:30) | 6 sn'de bir 3 bot; aynı silahla 28 vuruştan sonra o silaha 12 sn bağışık; yarı canda öfke: 10'lu prompt halkası |
 * | Genel Müdür (17:30) | 5 sn'de bir 6 yalaka; 4 sn'de bir 2 güdümlü "hafta sonu" maili; 0,6 sn hazırlanıp atılma (Cuma ×1,5 can) |
 * | Son Dakika Müdürü (17:55) | ayakta kaldıkça saat ilerlemez; 5 sn'de bir 3 toplantı daveti |
 *
 * 2026-12-01 (denetim: Kuyruk, Bedo ve GM oyuncuya neredeyse hiç hasar vermiyordu; tehdidin %34–40'ı tek banttı):
 * Hayro Şef (eski Kuyruk başı) 4,5 sn'de bir oyuncuya 3'lü tepsi yelpazesi fırlatır (8 hasar); Bedo sakinken 4 sn'de
 * bir oyuncuya 3'lü prompt dizisi (7); GM yarı canın altında 6 sn'de bir 12'li hafta sonu maili halkası (8).
 * Hepsinin önünde 0,6 sn uyarı (drawBossTells).
 */
const TAU = Math.PI * 2;

/** Hayro Şef'in saldırı sayıları (ed.json `kuyruk.ladle` / `kuyruk.portion`). */
interface HayroDef extends EnemyDef {
  ladle: { trig: number; cd: number; wind: number; r: number; arc: number; dmg: number };
  portion: { below: number; every: number; r: number; T: number; dmg: number };
}
const HAYRO = () => ED.kuyruk as HayroDef;
/** Hayro'nun saldırı ve ölüm balonları (bossq.json `kuyruk.atk`, `death`) */

export interface EnemyBullet {
  k: 'prompt' | 'gradeC' | 'gradeD' | 'weekend' | 'tray';
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
  dmg: number;
  home?: boolean;
  dead?: boolean;
  spr: Phaser.GameObjects.Image;
}
export interface Band {
  x: number;
  w: number;
  t: number;
  T: number;
  hit?: boolean;
  /** Faz E sakin müdür: hasar çarpanı (yoksa 1) */
  k?: number;
}

/** GM'nin atılma hazırlığı (sn): yerde kırmızı şeritle uyarır (Cenk: boss saldırıları önceden belli olsun) */
export const WIND = 0.8;
/** Saldırıdan bu kadar önce uyarı çizilir (sn) */
export const TELL = 0.6;

/**
 * Boss saldırı uyarıları (zemine çizilir, GameScene.drawFx): GM atılma şeridi + ok, Performans Müdürü not
 * yelpazesi nişan çizgileri, Bedo mermi halkası, GM "hafta sonu" maili işareti, destek çağırma halkaları.
 */
export function drawBossTells(s: GameScene, g: Phaser.GameObjects.Graphics) {
  const pu = 0.5 + 0.5 * Math.sin(s.rt * 18),
    // FB8: uyarı çizgileri/noktaları bir basamak kalın; vuruş alanını gösteren şerit, yay, elips sınırları aynı
    F = s.fxUp;
  for (const e of s.bosses) {
    if (e.dead || e.seg) continue;
    // GM: atılma şeridi (yön kilitli), dolarak koyulaşır; ucunda ok
    if (e.type === 'gm' && (e.wind ?? 0) > 0) {
      const u = 1 - e.wind! / WIND,
        L = e.spd * 4.5 * 0.6 + 26,
        ux = e.ddx ?? 0,
        uy = e.ddy ?? 0,
        nx = -uy * 11,
        ny = ux * 11,
        ex = e.x + ux * L,
        ey = e.y + uy * L;
      g.fillStyle(0xff3b4e, 0.12 + 0.3 * u);
      g.fillPoints(
        [
          { x: e.x + nx, y: e.y + ny },
          { x: ex + nx, y: ey + ny },
          { x: ex - nx, y: ey - ny },
          { x: e.x - nx, y: e.y - ny },
        ] as Phaser.Math.Vector2[], // fillPoints yalnız x, y okur
        true,
      );
      g.lineStyle(F, 0xff3b4e, 0.6 + 0.4 * pu);
      g.lineBetween(e.x + nx, e.y + ny, ex + nx, ey + ny).lineBetween(e.x - nx, e.y - ny, ex - nx, ey - ny);
      g.fillStyle(0xff3b4e, 0.7 + 0.3 * pu).fillTriangle(
        ex + ux * 10,
        ey + uy * 10,
        ex + nx * 0.9,
        ey + ny * 0.9,
        ex - nx * 0.9,
        ey - ny * 0.9,
      );
    }
    // Performans Müdürü: not yelpazesinin nişan çizgileri
    if (e.type === 'can' && (e.shotT ?? 9) < TELL) {
      const a0 = aimAt(s, e.x, e.y - 20),
        u = 1 - e.shotT! / TELL;
      g.lineStyle(F, 0xb98cff, 0.25 + 0.55 * u);
      for (let k = -2; k <= 2; k++) {
        const a = a0 + k * 0.22;
        g.lineBetween(e.x, e.y - 20, e.x + Math.cos(a) * 80, e.y - 20 + Math.sin(a) * 80);
      }
    }
    // Bedo (öfkeli): mermi halkasından önce dönen kesikli halka
    if (e.type === 'bedo' && e.angry && (e.shotT ?? 9) < TELL) {
      const u = 1 - e.shotT! / TELL,
        R = 14 + 10 * u;
      for (let k = 0; k < 20; k += 2) {
        const a = (k / 20) * Math.PI * 2 + s.rt * 4;
        g.fillStyle(0x2fd0ff, 0.5 + 0.5 * pu).fillRect(
          Math.round(e.x + Math.cos(a) * R),
          Math.round(e.y - 20 + Math.sin(a) * R),
          2 * F,
          2 * F,
        );
      }
    }
    // Kuyruk: tepsi yelpazesinden önce üç nişan çizgisi (sarı)
    if (e.type === 'kuyruk' && (e.shotT ?? 9) < TELL) {
      const u = 1 - e.shotT! / TELL,
        a0 = aimAt(s, e.x, e.y - 18);
      g.lineStyle(F, 0xffd84d, 0.25 + 0.55 * u);
      for (const k of [-1, 0, 1]) {
        const a = a0 + k * 0.3;
        g.lineBetween(e.x, e.y - 18, e.x + Math.cos(a) * 70, e.y - 18 + Math.sin(a) * 70);
      }
    }
    // Hayro Şef: kepçe yayı (durduğu sürece dolan sarı dilim) ve porsiyon alanı (daralan halka)
    if (e.type === 'kuyruk') {
      const H = HAYRO();
      if ((e.wind ?? 0) > 0 && e.ldir !== undefined) {
        const u = 1 - e.wind! / H.ladle.wind,
          half = (H.ladle.arc / 2) * (Math.PI / 180),
          pts = [{ x: e.x, y: e.y - 6 }];
        for (let k = 0; k <= 10; k++) {
          const a = e.ldir - half + (2 * half * k) / 10;
          pts.push({ x: e.x + Math.cos(a) * H.ladle.r, y: e.y - 6 + Math.sin(a) * H.ladle.r });
        }
        g.fillStyle(0xffd84d, 0.12 + 0.3 * u).fillPoints(pts as Phaser.Math.Vector2[], true);
        g.lineStyle(F, 0xffd84d, 0.5 + 0.5 * pu).strokePoints(pts as Phaser.Math.Vector2[], true);
      }
      const P = e.portion;
      if (P) {
        const u = Math.min(1, P.t / H.portion.T),
          R = H.portion.r;
        g.fillStyle(0xffd84d, 0.1 + 0.25 * u).fillEllipse(P.x, P.y, R * 2, R * 1.4);
        g.lineStyle(F, 0xffd84d, 0.6 + 0.4 * pu).strokeEllipse(P.x, P.y, R * 2 * (2 - u), R * 1.4 * (2 - u));
      }
    }
    // Bedo (sakin): prompt dizisinden önce tek nişan çizgisi (camgöbeği)
    if (e.type === 'bedo' && !e.angry && (e.aimT ?? 9) < TELL) {
      const u = 1 - e.aimT! / TELL,
        a = aimAt(s, e.x, e.y - 20);
      g.lineStyle(F, 0x2fd0ff, 0.3 + 0.6 * u);
      g.lineBetween(e.x, e.y - 20, e.x + Math.cos(a) * 90, e.y - 20 + Math.sin(a) * 90);
    }
    // GM (yarı can): halkadan önce büyüyen kırmızı çember
    if (e.type === 'gm' && (e.rageOn || e.hp < e.maxhp * 0.5) && (e.ringT ?? 9) < TELL) {
      const u = 1 - e.ringT! / TELL;
      g.lineStyle(2 * F, 0xff3b4e, 0.3 + 0.6 * u);
      g.strokeEllipse(e.x, e.y - 12, 20 + 40 * u, 14 + 28 * u);
    }
    // GM: "hafta sonu" maili gelmeden yanıp sönen işaret
    if (e.type === 'gm' && (e.shotT ?? 9) < TELL)
      g.fillStyle(0xff3b4e, 0.4 + 0.6 * pu).fillCircle(e.x, e.y - 34, (3 + 2 * pu) * F);
    // destek çağırma (Bedo botları, GM yalakaları, Son Dakika davetleri): doğacakları yerde halkalar
    const n = e.type === 'bedo' ? 3 : e.type === 'gm' ? 6 : e.type === 'm55' ? 3 : 0;
    if (n && (e.st ?? 9) < TELL) {
      const rx = e.type === 'm55' ? 26 : 30,
        ry = e.type === 'gm' ? 24 : 20;
      g.lineStyle(F, 0xffd84d, 0.4 + 0.5 * pu);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        g.strokeEllipse(e.x + Math.cos(a) * rx, e.y + Math.sin(a) * ry, 12, 6);
      }
    }
  }
}

/** Performans Müdürü bandının hasarı (denetim 2026-11-30: 22'de alınan tüm hasarın %34–40'ı bu banttandı). */
export const BAND_DMG = 17;

/** Son Dakika Müdürü'nün sahnede kalabileceği en uzun gerçek süre (sn). */
export const M55_MAX = 35;

/**
 * İlk-kez ipucu `bossRing` (systems/hints.ts): büyüyen uyarı halkası (Bedo öfkeli mermi halkası, GM yarı can hafta
 * sonu maili halkası) çizilmeye başladığı adımda (sayaç `TELL` eşiğini geçince). UIScene görülmüşse yok sayar.
 */
function ringTip(s: GameScene, was: number, now: number) {
  if (was >= TELL && now < TELL) s.events?.emit('tip', 'bossRing');
}

/**
 * Olay zaman çizelgesinden: boss'u ekran kenarında doğur; karşılaşma makinesi (systems/encounter.ts) kurulur ve
 * niyetleri uygulanır: `intro` → giriş kartı + slow-mo (`bossIntro`). Saat kilidi niyeti (`lock`, Son Dakika Müdürü)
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
) {
  const e = s.spawnRing(type, s.ot ? undefined : BAL.boss.enter?.[type]); // K12: kanca boss'u görüş içinde girer
  e.enc = new Encounter(type);
  for (const i of e.enc.begin()) if (i.k === 'intro') bossIntro(s, type, time, quote, card, reply, short);
  if (type === 'gm' && s.rule === 'cum') {
    const k = gmFriMul(s); // ×1,5; Faz E Kıdem hediyesi ×1,25
    e.hp *= k;
    e.maxhp *= k;
  }
  if (type === 'kuyruk') {
    const n = s.rule === 'car' ? 24 : 12;
    for (let i = 0; i < n; i++) {
      const sg = s.spawn('kseg', e.x, e.y);
      sg.hp = sg.maxhp *= pace(s.quick).bossHp * (s.ot ? 1 : bossHpW('kuyruk')); // K12: tepsili sıra da kanca boyu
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
 * (`quip('boss')`, seçilen satırı döndürür) kartta boss sözüne cevap olur (Cenk 2026-12-04); sahada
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
) {
  s.slowmo = 1.6;
  // VS girişi (F2A): parlama yok (vizyon §7, WCAG 2.3.1); kart kendi yarılarıyla girer
  // giriş repliğinin kahraman cevabı varsa (`then`; ör. "Tepsin hâlâ bende." → Pınar'ın intikam satırı) kartta o
  if (then) s.speech.avoid(then.id);
  // kısa VS (≤ 1 sn) yalnız boss satırı: kahramanın repliği kartta değil, sahada eskisi gibi söylenir
  const picked = then ? (short ? null : then.text) : s.speech.quip('boss', REPLY_DELAY, 1, [type], type),
    reply = card && !short ? picked : null;
  if (reply && !s.manual) s.introReply = { text: reply, until: s.rt + REPLY_DELAY + 1 };
  s.events.emit('bossintro', {
    type,
    name: ED[type].name ?? type,
    time,
    quote,
    mod: bossModText(s.bmod[type]),
    reply,
    short,
  });
  shakeCss(s.cameras.main, 350, 4);
  Audio.sfx('boss');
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
  if (t) s.floatText(e.x, e.y - 46, t.name, BOSSC[e.type] ?? '#ff5d73');
}

/**
 * Gündem maddesinin zamanlı etkileri (her adım, bossAI başında). Döner: true = boss çekildi (Kısa Toplantı), AI'ya
 * gerek yok. Kamera Kapalı: hedeflenemez penceresi (`e.hidden`; `GameScene.nearest/bossNear` atlar, alan vurur).
 * Toplantı Uzatıldı: yarı canın altında bir kez geri dolar. Ek Katılımcı: çağırma sayacı (`st`) daha hızlı akar.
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
  if (f.summon && f.summon > 0 && f.summon < 1 && e.st !== undefined) e.st -= dt * (1 / f.summon - 1);
  if (f.leave && age > f.leave) {
    // süre doldu: ödülsüz çekilir (boss karnesine işlenmez), Hayro'nun sırası da dağılır
    // başlık onaylı madde adı; alt satır ekip onaylı (approvals/2026-12-02-faz2-hints.md §2, boss adı başlıkta yok)
    s.banner(m.name.toLocaleUpperCase('tr'), 'Toplantı bitti. Boss ödülsüz kalktı.');
    for (const sg of e.segs ?? []) if (!sg.dead) s.kill(sg, true);
    s.kill(e, true);
    return true;
  }
  return false;
}

/** (x, y) çıkışından oyuncunun vurulma noktasına (p.y - 10; çarpışma testiyle aynı) açı. */
const aimAt = (s: GameScene, x: number, y: number) => Math.atan2(s.p.y - 10 - y, s.p.x - x);
function shoot(s: GameScene, b: Omit<EnemyBullet, 'spr' | 't'>) {
  const spr = s.add.image(b.x, b.y, 'sp', `${b.k}_0`).setDepth(1e5);
  s.ebul.push({ ...b, t: 0, spr });
}

/** Boss davranışı; hareket kipi döner: 'walk' (oyuncuya yürü), 'dash' (atıl), 'wind' (hazırlan, dur). */
export function bossAI(s: GameScene, e: Enemy, dt: number): 'walk' | 'dash' | 'wind' {
  const p = s.p,
    rng = s.rng;
  if (bossModTick(s, e, dt)) return 'walk';
  // sıradaki toplantı (balance.json boss.leave): sonra gelen boss başladıysa ödülsüz kalkar; boss'lar üst üste binmez
  if (!s.ot && !e.seg && bossLeaves(e, s.bosses)) {
    e.left = true;
    s.banner('', 'Toplantı bitti. Boss ödülsüz kalktı.');
    for (const sg of e.segs ?? []) if (!sg.dead) s.kill(sg, true);
    s.kill(e, true);
    return 'walk';
  }
  e.sayT! -= dt;
  if (e.sayT! <= 0) {
    e.sayT = 4 + rng.next() * 3;
    s.enemySay(e);
  }
  for (const k in e.imm!) e.imm![k] -= dt;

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
    const H = HAYRO();
    // porsiyon alanı (can < %50; en çok 1 açık): oyuncunun o anki yerine, T sn sonra içindeyse bir kez hasar
    if (e.portion) {
      e.portion.t += dt;
      if (e.portion.t >= H.portion.T) {
        const P = e.portion,
          dx = (p.x - P.x) / H.portion.r,
          dy = (p.y - P.y) / (H.portion.r * 0.7);
        if (dx * dx + dy * dy <= 1) s.damagePlayer(H.portion.dmg, 'kuyruk');
        Audio.sfx('boom');
        e.portion = undefined;
      }
    } else if (e.hp < e.maxhp * H.portion.below) {
      e.portT = (e.portT ?? H.portion.every / 2) - dt;
      if (e.portT <= 0) {
        e.portT = H.portion.every;
        e.portion = { x: p.x, y: p.y, t: 0 };
        hayroSay(s, e, 'portion');
      }
    }
    // kepçe savurma: oyuncu yakındaysa durur (wind), uyarı yayı dolar, bitişte yay içindeyse tek vuruş
    e.ladleT = (e.ladleT ?? 0) - dt;
    if ((e.wind ?? 0) > 0) {
      e.wind! -= dt;
      if (e.wind! <= 0) {
        e.wind = 0;
        const dx = p.x - e.x,
          dy = p.y - (e.y - 6),
          d = Math.hypot(dx, dy);
        let da = Math.atan2(dy, dx) - e.ldir!;
        while (da > Math.PI) da -= TAU;
        while (da < -Math.PI) da += TAU;
        if (d <= H.ladle.r + 6 && Math.abs(da) <= (H.ladle.arc / 2) * (Math.PI / 180))
          s.damagePlayer(H.ladle.dmg, 'kuyruk');
        shakeCss(s.cameras.main, 160, 2);
        Audio.sfx('hit');
        openWeak(s, e); // Faz E zaafı: kepçe vuruşundan sonra nefes
      }
      return 'wind';
    }
    if (e.ladleT <= 0 && Math.hypot(p.x - e.x, p.y - e.y) <= H.ladle.trig) {
      e.ladleT = H.ladle.cd;
      e.wind = H.ladle.wind;
      e.ldir = Math.atan2(p.y - (e.y - 6), p.x - e.x);
      e.face = p.x < e.x ? -1 : 1;
      hayroSay(s, e, 'ladle');
      s.events?.emit('tip', 'kepce'); // ilk-kez ipucu (görülmüşse UIScene yok sayar)
    }
    // Hayro Şef: oyuncuya 3'lü tepsi yelpazesi
    e.shotT! -= dt;
    if (e.shotT! <= 0) {
      e.shotT = 4.5;
      if (rng.next() < 0.3) hayroSay(s, e, 'tray');
      const a0 = aimAt(s, e.x, e.y - 18);
      for (const k of [-1, 0, 1]) {
        const a = a0 + k * 0.3;
        shoot(s, {
          k: 'tray',
          x: e.x,
          y: e.y - 18,
          vx: Math.cos(a) * 48,
          vy: Math.sin(a) * 48,
          life: 4,
          dmg: 8,
        });
      }
    }
    return 'walk';
  }
  if (e.type === 'bedo') {
    e.st! -= dt;
    if (e.st! <= 0) {
      e.st = 6;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU;
        if (s.full()) break;
        s.spawn('bot', e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 20).stolen = 0;
      }
    }
    // sakin evre: oyuncuya 3'lü prompt dizisi (arka arkaya, aynı doğrultuda)
    if (!e.angry) {
      e.aimT = (e.aimT ?? 3) - dt;
      if (e.aimT <= 0) {
        e.aimT = 4;
        const a = aimAt(s, e.x, e.y - 20),
          c = Math.cos(a),
          sn = Math.sin(a);
        for (let i = 0; i < 3; i++)
          shoot(s, {
            k: 'prompt',
            x: e.x - c * i * 9,
            y: e.y - 20 - sn * i * 9,
            vx: c * 60,
            vy: sn * 60,
            life: 4,
            dmg: 7,
          });
        openWeak(s, e); // Faz E zaafı: prompt dizisini bitirince "işleniyor"
      }
    }
    // öfke: yarı can (Faz E Erken Erişim %35; öfkeli seçimde baştan)
    if (e.rageOn || e.hp < e.maxhp * (e.rageAt ?? 0.5)) {
      e.angry = true;
      ringTip(s, e.shotT!, (e.shotT! -= dt));
      if (e.shotT! <= 0) {
        e.shotT = 2.6;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU + e.anim;
          shoot(s, {
            k: 'prompt',
            x: e.x,
            y: e.y - 20,
            vx: Math.cos(a) * 42,
            vy: Math.sin(a) * 42,
            life: 5,
            dmg: 10,
          });
        }
      }
    }
    return 'walk';
  }
  if (e.type === 'can') {
    e.shotT! -= dt;
    if (e.shotT! <= 0) {
      e.shotT = 2.8;
      const a0 = aimAt(s, e.x, e.y - 20); // eskiden ayaktan nişan: 10 px yukarıdan geçip ıskalıyordu
      for (let k = -2; k <= 2; k++) {
        const a = a0 + k * 0.22;
        shoot(s, {
          k: k % 2 ? 'gradeC' : 'gradeD',
          x: e.x,
          y: e.y - 20,
          vx: Math.cos(a) * 55,
          vy: Math.sin(a) * 55,
          life: 4,
          dmg: 9,
        });
      }
      openWeak(s, e); // Faz E zaafı: not yelpazesini attıktan sonra kalemini arar
    }
    e.st! -= dt;
    if (e.st! <= 0) {
      e.st = 6.5;
      const xs = [p.x];
      if (e.rageOn || e.hp < e.maxhp * 0.5) xs.push(p.x + (rng.next() < 0.5 ? -1 : 1) * 58); // öfkeli: baştan iki şerit
      for (const x of xs) s.bands.push({ x, w: 40, t: 0, T: 1.5, k: e.calm }); // Faz E sakin müdür: bant hasarı
      s.enemySay(e); // havuzdan, tekrar etmeyen (data/say.json)
    }
    return 'walk';
  }
  if (e.type === 'm55') {
    // süre sınırı (denetim 2026-11-30: run'ların %12,5'i 17:55'te kilitleniyordu): 35 gerçek sn sonra
    // toplantıya girer, saat yeniden akar; yenilmiş sayılmaz (boss karnesine işlenmez)
    if (s.rt - (e.born ?? s.rt) > m55Max(s, M55_MAX)) {
      s.banner('SON DAKİKA MÜDÜRÜ TOPLANTIYA GİRDİ', '"Bunu yazılı iletirim." Saat yeniden akıyor.');
      s.kill(e, true);
      return 'walk';
    }
    e.st! -= dt;
    if (e.st! <= 0) {
      e.st = 5;
      for (let i = 0; i < 3; i++) {
        if (s.full()) break;
        const a = (i / 3) * TAU;
        s.spawn('cal', e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 20);
      }
      s.enemySay(e); // havuzdan, tekrar etmeyen (data/say.json)
    }
    return 'walk';
  }
  if (e.type === 'gm') {
    e.st! -= dt;
    if (e.st! <= 0) {
      e.st = 5;
      for (let i = 0; i < 6; i++) {
        if (s.full()) break;
        const a = (i / 6) * TAU;
        s.spawn('yalaka', e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 24);
      }
    }
    // yarı canın altında (Faz E öfkeli: baştan): 12'li hafta sonu maili halkası (güdümsüz)
    if (e.rageOn || e.hp < e.maxhp * 0.5) {
      const was = e.ringT ?? 2;
      ringTip(s, was, (e.ringT = was - dt));
      if (e.ringT <= 0) {
        e.ringT = 6;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          shoot(s, {
            k: 'weekend',
            x: e.x,
            y: e.y - 20,
            vx: Math.cos(a) * 38,
            vy: Math.sin(a) * 38,
            life: 5,
            dmg: 8,
          });
        }
      }
    }
    e.shotT! -= dt;
    if (e.shotT! <= 0) {
      e.shotT = 4;
      for (const sx of [-1, 1])
        shoot(s, { k: 'weekend', x: e.x, y: e.y - 24, vx: sx * 30, vy: -30, life: 7, dmg: 12, home: true });
      s.enemySay(e); // havuzdan, tekrar etmeyen (data/say.json)
    }
    if (e.dash! > 0) {
      e.dash! -= dt;
      if (e.dash! <= 0) openWeak(s, e); // Faz E zaafı: atılma şeridinin sonunda duvarda durur
      return 'dash';
    }
    if (e.wind! > 0) {
      e.wind! -= dt;
      if (e.wind! <= 0) {
        // yön hazırlık başında kilitlendi (yerdeki kırmızı şerit): oyuncu kaçabilir
        e.dash = 0.6;
        shakeCss(s.cameras.main, 250, 3);
        Audio.sfx('boss');
        Haptic.heavy();
        return 'dash';
      }
      return 'wind';
    }
    e.ct! -= dt;
    if (e.ct! <= 0) {
      e.ct = 4 + rng.next() * 1.5;
      e.wind = WIND;
      const dx = p.x - e.x,
        dy = p.y - e.y,
        d = Math.hypot(dx, dy) || 1;
      e.ddx = dx / d;
      e.ddy = dy / d;
    }
    return 'walk';
  }
  return 'walk';
}

/** Hayro Şef saldırı balonu (bossq.json `kuyruk.atk`; bark `atk:k`): ana zamanlayıcının lafını da erteler. */
function hayroSay(s: GameScene, e: Enemy, k: string) {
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

/** Düşman mermileri (GM'nin "hafta sonu" maili güdümlü) ve Performans Müdürü'nün not bantları. */
export function updateBossProjectiles(s: GameScene, dt: number) {
  const p = s.p;
  for (const b of s.ebul) {
    b.t += dt;
    if (b.home) {
      const a = Math.atan2(p.y - 10 - b.y, p.x - b.x),
        c = Math.atan2(b.vy, b.vx);
      let d = a - c;
      while (d > Math.PI) d -= TAU;
      while (d < -Math.PI) d += TAU;
      const na = c + Math.max(-1.6 * dt, Math.min(1.6 * dt, d)),
        sp = Math.hypot(b.vx, b.vy);
      b.vx = Math.cos(na) * sp;
      b.vy = Math.sin(na) * sp;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.t > b.life) b.dead = true;
    if (Math.hypot(b.x - p.x, b.y - (p.y - 10)) < 7) {
      b.dead = true;
      // Faz D stat basamağı (Ajan Mehmet): boss mermisinden kaçınma ihtimali; kit yoksa RNG çağrılmaz
      if (s.kitDodge > 0 && s.rng.next() < s.kitDodge) continue;
      s.damagePlayer(
        b.dmg,
        b.k === 'weekend' ? 'gm' : b.k === 'prompt' ? 'bedo' : b.k === 'tray' ? 'kuyruk' : 'can',
      );
    }
  }
  for (const b of s.ebul) if (b.dead) b.spr.destroy();
  s.ebul = s.ebul.filter((b) => !b.dead);
  for (const b of s.bands) {
    b.t += dt;
    if (b.t >= b.T && !b.hit) {
      b.hit = true;
      shakeCss(s.cameras.main, 200, 3);
      Audio.sfx('boom');
      if (Math.abs(p.x - b.x) < b.w / 2) s.damagePlayer(BAND_DMG * (b.k ?? 1), 'can');
    }
  }
  s.bands = s.bands.filter((b) => b.t < b.T + 0.3);
}

export function syncBossProjectiles(s: GameScene) {
  const F = s.fxUp; // FB8: boss mermisi görseli bir basamak iri (çarpışma yarıçapı değişmez)
  for (const b of s.ebul) {
    b.spr.setPosition(Math.round(b.x), Math.round(b.y));
    if (b.spr.scaleX !== F) b.spr.setScale(F);
  }
}
