import type Phaser from 'phaser';
import { MORNING, type CutPanel } from '../data';
import type { GameScene } from '../scenes/GameScene';

/**
 * Oynanabilir metrobüs eğitimi — prototipteki startTutorial()/tutStep()/tutDone()/drawBus().
 * Saat donuk; kalabalık otobüste sağa, Ünalan kapısına ilerlersin:
 *  0) yürü (x > 140) → 1) 7 "uyuyan yolcu" uyanır, saldırı otomatik → 2) hepsi bitince terfi kartı →
 *  3) kart seçilince kapı açılır, kapıya varınca biter. Can %30'un altına düşmez.
 */
export const TUT_DOOR = 430;
const TUT_Y = 36;
const SAYY = [
  'Arkaya ilerleyelim!',
  'Ayağıma bastın.',
  'İnecek var mı?',
  'Kapı kapı!',
  'Çantanı önüne al.',
  "Ünalan'da iniyorum, dur.",
  'Bu sefer de doldu.',
  'Kimin teri bu?',
];
const SPRS = ['dakika', 'guard', 'kidemli', 'hediye', 'torpilli', 'fikir', 'm55'];
/** Kapıya varınca, prologun kalanından önce gelen panel. */
const REACHED: CutPanel = {
  sc: 'metro',
  meta: '07:55 · ÜNALAN',
  t: 'Kapıdan fırlatıldın. Ceketinin bir düğmesi metrobüste kaldı.',
  q: 'Her sabah biraz eksik inersin. Buna kariyer denir.',
};
/** Prologda metrobüs paneline kadarki kısım eğitimden önce, kalanı sonra (Cenk: az oku, çok oyna). */
export const TUT_AT = MORNING.findIndex((p) => p.sc === 'metro') + 1;

export interface Rider {
  x: number;
  y: number;
  hx: number;
  hy: number;
  face: number;
  spr: Phaser.GameObjects.Sprite;
}
export interface TutState {
  ph: 0 | 1 | 2 | 3;
  sayT: number;
  shut: boolean;
  done: boolean;
  /** açılış banner'ı ve ipucu gösterildi mi (UI dinlemeye başladıktan sonra, ilk adımda) */
  said: boolean;
  crowd: Rider[];
  bus: Phaser.GameObjects.Graphics;
}

export function startTutorial(s: GameScene): TutState {
  const crowd: Rider[] = [];
  for (let x = 34; x < TUT_DOOR - 20; x += 11) {
    const n = 1 + s.rng.int(3);
    for (let k = 0; k < n; k++) {
      const y = -30 + s.rng.next() * 60;
      if (Math.abs(x) < 20 && Math.abs(y) < 14) continue;
      const key = SPRS[s.rng.int(SPRS.length)];
      const spr = s.add.sprite(x, y, 'sp', `${key}_0`);
      if (s.anims.exists(key)) spr.play({ key, startFrame: s.rng.int(2) });
      crowd.push({ x, y, hx: x, hy: y, face: s.rng.next() < 0.5 ? -1 : 1, spr });
    }
  }
  return {
    ph: 0,
    sayT: 2,
    shut: false,
    done: false,
    said: false,
    crowd,
    bus: s.add.graphics().setDepth(-1e6),
  };
}

export function tutStep(s: GameScene, T: TutState, dt: number) {
  const p = s.p,
    clamp = (v: number) => Math.max(-TUT_Y, Math.min(TUT_Y, v));
  p.y = clamp(p.y);
  if (!T.said) {
    T.said = true;
    s.banner('06:20 · METROBÜS', "Ünalan'da inmen lazım. Kapı sağda. Aradaki 140 kişi bunu bilmiyor.");
    s.events.emit('hint', '☝️ Parmağını sürükle · Kapıya kadar ilerle →');
  }
  // yolcularla itişme: sen de itilirsin, onlar da; sonra yerlerine dönerler
  for (const c of T.crowd) {
    const dx = p.x - c.x,
      dy = (p.y - c.y) * 1.3,
      d = Math.hypot(dx, dy);
    if (d < 9 && d > 0.01) {
      const pu = 9 - d;
      p.x += (dx / d) * pu * 0.55;
      p.y += (dy / d) * pu * 0.4;
      c.x -= (dx / d) * pu * 0.45;
      c.y -= (dy / d) * pu * 0.3;
      c.face = dx < 0 ? -1 : 1;
    }
    c.x += (c.hx - c.x) * Math.min(1, dt * 0.8);
    c.y = clamp(c.y + (c.hy - c.y) * Math.min(1, dt * 0.8));
  }
  for (const e of s.en) e.y = clamp(e.y);
  T.sayT -= dt;
  if (T.sayT <= 0) {
    T.sayT = 1.6 + s.rng.next() * 1.5;
    const near = T.crowd.filter((c) => Math.abs(c.x - p.x) < 70);
    if (near.length && s.bubbles.length < 3) s.say(s.rng.pick(near), s.rng.pick(SAYY), 2.4);
  }
  if (T.ph === 0 && p.x > 140) {
    T.ph = 1;
    for (let i = 0; i < 7; i++) s.spawn('zombie', p.x + 60 + i * 14, -28 + s.rng.next() * 56).spd *= 0.8;
    s.events.emit('hint', null);
    s.banner('UYUYAN YOLCULAR UYANDI', 'Saldırı otomatik. Sen sadece yürü ve onlara yaklaşma.');
    s.say(p, s.persona === 'pinar' ? 'Kulaklığım nerede?!' : 'Evladım bir yer verin, belim.', 2.8, 'hero');
  }
  if (T.ph === 1 && s.en.length === 0) {
    T.ph = 2;
    p.xp = p.xpNext;
    s.banner('TERFİ!', 'Her seviyede bir kart seç. Silahlar ve yetenekler birikir.');
  }
  if (T.ph === 2 && !s.choosing && p.level > 1) {
    T.ph = 3;
    s.banner('ÜNALAN', 'Kapı açılıyor. 3 saniye. Koş.');
  }
  if (T.ph < 3 && p.x > TUT_DOOR - 16) {
    p.x = TUT_DOOR - 16;
    if (!T.shut) {
      T.shut = true;
      s.say(
        p,
        s.persona === 'pinar' ? 'Kapı açılmıyor, önce şu zombiler.' : 'Durakta değiliz daha. Ben bilirim.',
        2.8,
        'hero',
      );
    }
  }
  if (p.hp < p.maxHp * 0.3) p.hp = p.maxHp * 0.3;
  if (T.ph >= 3 && p.x >= TUT_DOOR - 6) s.tutDone(true);
}

/** Eğitimden sonra oynanacak prolog parçası (kapıya vardıysan "kapıdan fırlatıldın" paneliyle). */
export function tutorialRest(reached: boolean): CutPanel[] {
  return [...(reached ? [REACHED] : []), ...MORNING.slice(TUT_AT)];
}

/** Otobüs içi: hızla akan dış ışıklar, koltuklar, tutunma direkleri, sarı çizgi, Ünalan kapısı (yeşil IN lambası). */
export function drawBus(s: GameScene, T: TutState) {
  const g = T.bus,
    v = s.cameras.main.worldView,
    x0 = v.x - 8,
    W = v.width + 16,
    top = -50,
    bot = 50;
  g.clear();
  g.fillStyle(0x14172a).fillRect(x0, v.y - 8, W, v.height + 16);
  g.fillStyle(0x0d1022).fillRect(x0, top - 34, W, 30);
  for (let i = 0; i < 14; i++) {
    const sx = ((((i * 53 - s.rt * 90 - v.x * 0.2) % (W + 60)) + W + 60) % (W + 60)) - 30;
    g.fillStyle(i % 3 ? 0xffd84d : 0xff9a5a).fillRect(Math.round(v.x + sx), top - 24 + (i % 3) * 6, 8, 2);
  }
  g.fillStyle(0xe9e4d6)
    .fillRect(x0, top - 38, W, 4)
    .fillRect(x0, top - 4, W, 4)
    .fillRect(x0, bot + 2, W, 6);
  g.fillStyle(0xd63a52).fillRect(x0, bot + 4, W, 1);
  g.fillStyle(0x4a4f63).fillRect(x0, top, W, bot - top + 2);
  g.fillStyle(0x454a5d);
  for (let x = Math.floor(x0 / 6) * 6; x < x0 + W; x += 6) g.fillRect(x, top, 1, bot - top);
  g.fillStyle(0xe6c84d).fillRect(x0, -40, W, 1).fillRect(x0, 40, W, 1);
  for (let x = Math.floor(x0 / 26) * 26; x < x0 + W + 26; x += 26) {
    g.fillStyle(0x2f6bff)
      .fillRect(x, top + 1, 16, 7)
      .fillRect(x, bot - 7, 16, 7);
    g.fillStyle(0x1f4fc7)
      .fillRect(x, top + 7, 16, 1)
      .fillRect(x, bot - 1, 16, 1);
  }
  for (let x = Math.floor(x0 / 48) * 48; x < x0 + W + 48; x += 48) {
    g.fillStyle(0xc3c9d2)
      .fillRect(x + 20, top - 4, 1, bot - top + 4)
      .fillRect(x + 19, -1, 3, 3);
  }
  const dx = TUT_DOOR,
    bl = Math.floor(s.rt * 4) % 2;
  g.fillStyle(0x9aa6b8).fillRect(dx, top - 38, 22, bot - top + 40);
  g.fillStyle(0xc3c9d2)
    .fillRect(dx + 2, top - 34, 8, bot - top + 30)
    .fillRect(dx + 12, top - 34, 8, bot - top + 30);
  g.fillStyle(T.ph >= 3 && bl ? 0x5be0a3 : 0x1f8a4c).fillRect(dx + 6, top - 44, 10, 5);
  for (const c of T.crowd)
    c.spr
      .setPosition(Math.round(c.x), Math.round(c.y))
      .setFlipX(c.face < 0)
      .setDepth(c.y);
}
