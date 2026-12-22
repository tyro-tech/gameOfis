import type Phaser from 'phaser';
import { MORNING, rideOf, rideText, type CutPanel } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { camZoom, snapDev } from './pixel-cam';
import { BUBBLE_CAP } from '../ui/bubble-art';
import { spriteFrame } from '../ui/portrait';

/**
 * Oynanabilir yolculuk — prototipteki startTutorial()/tutStep()/tutDone()/drawBus(), araç türüne göre.
 * Saat donuk; kalabalık araçta sağa, kapıya ilerlersin:
 *  0) yürü (x > 140) → 1) "uyuyan yolcular" uyanır, saldırı otomatik → 2) hepsi bitince terfi kartı →
 *  3) kart seçilince kapı açılır, kapıya varınca biter. Can %30'un altına düşmez.
 * İlk gün: metrobüs eğitimi (yukarıdaki tam akış). Sonraki günler (daily): karakterin kendi aracında kısa
 * yolculuk (Cenk 2026-11-30: "diğer araçlarda da oynayayım"): terfi yok, uyanan yolcular bitince kapı açılır.
 */
export const TUT_DOOR = 430;
/** araç türleri: iç görünüm, koridor yarı genişliği, kapı uzaklığı, yolcu lafları, kapı tabelası */
interface Vehicle {
  door: number;
  half: number;
  seat: [number, number];
  floor: number;
  rail: number;
  sleepers: number;
  stop: string;
  say: string[];
  /** açılış alt yazısı, uyananların başlığı/alt yazısı (varsayılan: yolcu metinleri) */
  intro?: string;
  wake?: [string, string];
}
const VEH: Record<string, Vehicle> = {
  metro: {
    door: TUT_DOOR,
    half: 36,
    seat: [0x2f6bff, 0x1f4fc7],
    floor: 0x4a4f63,
    rail: 0xc3c9d2,
    sleepers: 7,
    stop: 'ÜNALAN',
    say: [
      'Arkaya ilerleyelim!',
      'Ayağıma bastın.',
      'İnecek var mı?',
      'Kapı kapı!',
      'Çantanı önüne al.',
      "Ünalan'da iniyorum, dur.",
      'Bu sefer de doldu.',
      'Kimin teri bu?',
    ],
  },
  bus: {
    door: 360,
    half: 32,
    seat: [0xc0392b, 0x8e2a20],
    floor: 0x3e4256,
    rail: 0xe6c84d,
    sleepers: 5,
    stop: 'PLAZA DURAĞI',
    say: [
      'Arkaya ilerleyelim!',
      'Şoför bey, inecek var!',
      'Kartım yetmedi, biri basar mı?',
      'Pencereyi kapatın, cereyan.',
      'Bu otobüs Ataşehir’e gidiyor mu?',
      'Teyzeye yer verin!',
      'Durakta durmadı, gördün mü?',
    ],
  },
  dolmus: {
    door: 260,
    half: 24,
    seat: [0xb8a07a, 0x8a7550],
    floor: 0x5a4a3a,
    rail: 0x9aa6b8,
    sleepers: 4,
    stop: 'MÜSAİT BİR YER',
    say: [
      'Şoför bey, müsait bir yerde!',
      'Parayı uzatır mısınız?',
      'Bir kişi daha alır.',
      'Üstü kalsın. Kalmasın.',
      'Arkadakiler, sıkışalım!',
    ],
  },
  servis: {
    door: 300,
    half: 28,
    seat: [0x6b7a99, 0x4f5a75],
    floor: 0x50566b,
    rail: 0xc3c9d2,
    sleepers: 5,
    stop: 'PLAZA GİRİŞİ',
    say: [
      'Bu koltuk benim, 2014’ten beri.',
      'Klima açık mı kapalı mı?',
      'Servis yine geç kaldı.',
      'Muhasebe arkaya, IT öne.',
      'Kim bu yeni? Kartı var mı?',
    ],
  },
};
// Trafik (araba/scooter ile gelenler): E-5 kilit, araba bırakılıp duran arabaların arasından plazaya yürünür
VEH.traffic = {
  door: 380,
  half: 40,
  seat: [0, 0],
  floor: 0x2a2d3e,
  rail: 0xe9e4d6,
  sleepers: 5,
  stop: 'PLAZA OTOPARKI',
  say: [
    'Korna çalma, ileri gidemiyoruz!',
    'Bu şerit benim!',
    'Navigasyon 3 dk diyor. 40 dk oldu.',
    'Sağdan geçme!',
    'Abi araban kaldı, nereye?',
    'Emniyet şeridi boş, gir!',
  ],
  intro: '{ARAC} kenarda kaldı, trafik kilit. Plazaya yürü; otopark bariyeri sağda.',
  wake: ['ÖFKELİ SÜRÜCÜLER İNDİ', 'Korna çalmakla yetinmediler.'],
};
const vehOf = (kind: string) => VEH[kind] ?? VEH.metro;
/** trafikte duran araba (çarpışma kutusu, renk, korna sayacı) */
export interface Car {
  x: number;
  y: number;
  w: number;
  h: number;
  col: number;
  honk: number;
}
const CAR_COLS = [0x5a5f73, 0x8a3a3a, 0x2f4f6e, 0x6e6a4e, 0x3e3e48, 0xc9c3b2, 0x2f6b4a];
/** sabahın etkisi kalabalığı değiştirir: tıklım tıklım ×1,6, boş koltuk ×0,6 */
const crowdMul = (morn?: string | null) => (morn === 'kalabalik' ? 1.6 : morn === 'koltuk' ? 0.6 : 1);
/** karaktere göre uyananlara ve kapalı kapıya tepki (Mahmut "evladım" demez) */
const WAKE: Record<string, string> = {
  pinar: 'Kulaklığım nerede?!',
  mahmut: 'Bir yer verin. Prim günüm doldu.',
  ibo: 'Bu koltuk 2014’ten beri benim.',
  serkan: 'Abi bir kaydır, hallederiz.',
  hale: 'Kimse beni uyandırmasın. Geç.',
  huseyin: 'Uyanın, toplantıya geç kalıyoruz.',
  erhan: 'Uyanın, lodos var!',
  mehmet: 'Merkez, yolcular uyandı.',
  timur: 'Uyanın. Acele etmeden.',
  nuri: 'Uyandınız mı? Ben uyandırdım.',
};
const SHUT: Record<string, string> = {
  pinar: 'Kapı açılmıyor, önce şu zombiler.',
  mahmut: 'Durakta değiliz daha. Ben bilirim.',
  ibo: 'Kapı kilitli. Root cause: yolcular.',
  serkan: 'Şoför abi, bir dakika, hallederiz.',
  hale: 'Kapı açılmıyor. Neyse.',
  huseyin: 'Şoför bey, gruba yazıyorum.',
  erhan: 'Kapı kilitli. Rüzgâr ters.',
  mehmet: 'Kapı açılmıyor. Kaçınılmaz.',
  timur: 'Kapı açılacak. Bekle.',
  nuri: 'Kapı bana açılır. Genelde.',
};
const SPRS = ['dakika', 'guard', 'kidemli', 'hediye', 'torpilli', 'fikir', 'kilit'];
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
  /** araç türü (sabah yolu sahnesi: metro, bus, dolmus, servis) */
  kind: string;
  /** her günkü kısa yolculuk mu (terfi yok) */
  daily: boolean;
  door: number;
  half: number;
  sayT: number;
  shut: boolean;
  done: boolean;
  /** açılış banner'ı ve ipucu gösterildi mi (UI dinlemeye başladıktan sonra, ilk adımda) */
  said: boolean;
  crowd: Rider[];
  bus: Phaser.GameObjects.Graphics;
  /** trafik: duran arabalar */
  cars: Car[];
}

export function startTutorial(s: GameScene, kind = 'metro', daily = false, morn?: string | null): TutState {
  const V = vehOf(kind),
    cm = crowdMul(morn),
    crowd: Rider[] = [];
  const door = daily ? Math.round(V.door * 1.25) : V.door,
    cars: Car[] = [];
  if (kind === 'traffic') {
    // üç şerit (y −26, 0, 26), şerit başına aralıklı arabalar; başlangıç ve kapı önü boş, aralardan geçilir
    for (const ly of [-26, 0, 26]) {
      let x = 30 + s.rng.int(30);
      while (x < door - 40) {
        const w = 28 + s.rng.int(10);
        if (!(ly === 0 && x < 60))
          cars.push({ x, y: ly, w, h: 15, col: s.rng.pick(CAR_COLS), honk: s.rng.next() * 4 });
        x += w + Math.round((14 + s.rng.int(18)) / cm);
      }
    }
  }
  for (let x = 34; kind !== 'traffic' && x < door - 20; x += 11) {
    const n = Math.max(0, Math.round((1 + s.rng.int(3)) * cm));
    for (let k = 0; k < n; k++) {
      const y = -(V.half - 6) + s.rng.next() * (V.half - 6) * 2;
      if (Math.abs(x) < 20 && Math.abs(y) < 14) continue;
      const key = SPRS[s.rng.int(SPRS.length)];
      const f0 = spriteFrame(s, key),
        spr = s.add.sprite(x, y, f0.key, f0.frame);
      if (s.anims.exists(key)) spr.play({ key, startFrame: s.rng.int(2) });
      crowd.push({ x, y, hx: x, hy: y, face: s.rng.next() < 0.5 ? -1 : 1, spr });
    }
  }
  return {
    ph: 0,
    kind,
    daily,
    // her günkü yolculuk biraz daha uzun (~15 sn; ilk ölçümde 5–8 sn'de bitiyordu)
    door,
    half: V.half,
    sayT: 2,
    shut: false,
    done: false,
    said: false,
    crowd,
    bus: s.add.graphics().setDepth(-1e6),
    cars,
  };
}

export function tutStep(s: GameScene, T: TutState, dt: number) {
  const p = s.p,
    V = vehOf(T.kind),
    clamp = (v: number) => Math.max(-T.half, Math.min(T.half, v));
  p.y = clamp(p.y);
  if (!T.said) {
    T.said = true;
    if (T.daily) {
      const r = rideOf(s.persona);
      s.banner(
        r.meta,
        V.intro ? rideText(V.intro, r) : `${V.stop}: inmen lazım. Kapı sağda. Aradakiler bunu bilmiyor.`,
      );
      // günlük yolculukta da talimat (denetim 2026-11-30: trafik yolculuğunda hiç talimat yoktu)
      s.events.emit(
        'hint',
        T.kind === 'traffic'
          ? 'Parmağını sürükle · Otopark bariyeri sağda →'
          : 'Parmağını sürükle · Kapıya kadar ilerle →',
      );
    } else {
      s.banner('06:20 · METROBÜS', "Ünalan'da inmen lazım. Kapı sağda. Aradaki 140 kişi bunu bilmiyor.");
      s.events.emit('hint', '☝️ Parmağını sürükle · Kapıya kadar ilerle →');
    }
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
  // trafik: arabaların içinden geçilmez (en kısa eksenden dışarı itilir); kornalar, sürücü lafları
  for (const c of T.cars) {
    const dx = p.x - c.x,
      dy = p.y - c.y,
      ox = c.w / 2 + 4 - Math.abs(dx),
      oy = c.h / 2 + 3 - Math.abs(dy);
    if (ox > 0 && oy > 0) {
      if (ox < oy) p.x += Math.sign(dx || 1) * ox;
      else p.y += Math.sign(dy || 1) * oy;
    }
    c.honk -= dt;
    if (c.honk <= 0) {
      c.honk = 3 + s.rng.next() * 5;
      if (Math.abs(c.x - p.x) < 90) s.floatText(c.x, c.y - 12, 'DÜT!', '#ffd84d');
    }
  }
  T.sayT -= dt;
  if (T.sayT <= 0) {
    T.sayT = 1.6 + s.rng.next() * 1.5;
    const near: { x: number; y: number }[] = [...T.crowd, ...T.cars].filter((c) => Math.abs(c.x - p.x) < 70);
    if (near.length && s.bubbles.length < BUBBLE_CAP.total) s.say(s.rng.pick(near), s.rng.pick(V.say), 2.4);
  }
  if (T.ph === 0 && p.x > 140) {
    T.ph = 1;
    const n = T.daily ? V.sleepers : 7;
    for (let i = 0; i < n; i++)
      s.spawn('zombie', p.x + 60 + i * 14, -(T.half - 8) + s.rng.next() * (T.half - 8) * 2).spd *= 0.8;
    s.events.emit('hint', null);
    s.banner(
      V.wake?.[0] ?? 'UYUYAN YOLCULAR UYANDI',
      V.wake?.[1] ??
        (T.daily
          ? 'Kapıya giden yol onlardan geçiyor.'
          : 'Saldırı otomatik. Sen sadece yürü ve onlara yaklaşma.'),
    );
    s.say(p, WAKE[s.persona] ?? WAKE.pinar, 2.8, 'hero');
  }
  if (T.daily) {
    // her günkü yolculukta terfi yok: puan birikmez, yolcular bitince kapı açılır
    p.xp = 0;
    if (T.ph === 1 && s.en.length === 0) {
      T.ph = 3;
      s.banner(
        V.stop,
        T.kind === 'traffic' ? 'Bariyer kalktı. Kartını okut, koş.' : 'Kapı açılıyor. 3 saniye. Koş.',
      );
    }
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
  if (T.ph < 3 && p.x > T.door - 16) {
    p.x = T.door - 16;
    if (!T.shut) {
      T.shut = true;
      s.say(p, SHUT[s.persona] ?? SHUT.pinar, 2.8, 'hero');
    }
  }
  if (p.hp < p.maxHp * 0.3) p.hp = p.maxHp * 0.3;
  if (T.ph >= 3 && p.x >= T.door - 6) s.tutDone(true);
}

/** Eğitimden sonra oynanacak prolog parçası (kapıya vardıysan "kapıdan fırlatıldın" paneliyle). */
export function tutorialRest(reached: boolean): CutPanel[] {
  // Ataşehir ve turnike panelleri atlandı (Cenk: "araçtan sonraki 4 sayfa çok uzun"): Murat'la tanışma +
  // ofisin dönüşmüş hâli kalır
  return [
    ...(reached ? [REACHED] : []),
    ...MORNING.slice(TUT_AT).filter((p) => p.sc !== 'levent' && p.sc !== 'turnike'),
  ];
}

/** Otobüs içi: hızla akan dış ışıklar, koltuklar, tutunma direkleri, sarı çizgi, Ünalan kapısı (yeşil IN lambası). */
export function drawBus(s: GameScene, T: TutState) {
  const V = vehOf(T.kind),
    g = T.bus,
    v = s.cameras.main.worldView,
    x0 = v.x - 8,
    W = v.width + 16,
    top = -(T.half + 14),
    bot = T.half + 14;
  g.clear();
  if (T.kind === 'traffic') return drawTraffic(s, T, g, x0, W, v);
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
  g.fillStyle(V.floor).fillRect(x0, top, W, bot - top + 2);
  g.fillStyle(0x000000, 0.06);
  for (let x = Math.floor(x0 / 6) * 6; x < x0 + W; x += 6) g.fillRect(x, top, 1, bot - top);
  g.fillStyle(0xe6c84d, 1)
    .fillRect(x0, -(T.half + 4), W, 1)
    .fillRect(x0, T.half + 4, W, 1);
  for (let x = Math.floor(x0 / 26) * 26; x < x0 + W + 26; x += 26) {
    g.fillStyle(V.seat[0])
      .fillRect(x, top + 1, 16, 7)
      .fillRect(x, bot - 7, 16, 7);
    g.fillStyle(V.seat[1])
      .fillRect(x, top + 7, 16, 1)
      .fillRect(x, bot - 1, 16, 1);
  }
  for (let x = Math.floor(x0 / 48) * 48; x < x0 + W + 48; x += 48) {
    g.fillStyle(V.rail)
      .fillRect(x + 20, top - 4, 1, bot - top + 4)
      .fillRect(x + 19, -1, 3, 3);
  }
  const dx = T.door,
    bl = Math.floor(s.rt * 4) % 2;
  g.fillStyle(0x9aa6b8).fillRect(dx, top - 38, 22, bot - top + 40);
  g.fillStyle(0xc3c9d2)
    .fillRect(dx + 2, top - 34, 8, bot - top + 30)
    .fillRect(dx + 12, top - 34, 8, bot - top + 30);
  g.fillStyle(T.ph >= 3 && bl ? 0x5be0a3 : 0x1f8a4c).fillRect(dx + 6, top - 44, 10, 5);
  const z = camZoom(s); // yolcular 1 cihaz pikseli ızgarasında (systems/pixel-cam.ts)
  for (const c of T.crowd)
    c.spr
      .setPosition(snapDev(c.x, z), snapDev(c.y, z))
      .setFlipX(c.face < 0)
      .setDepth(c.y);
}

/** Trafik: asfalt, kaldırımlar, şerit çizgileri, duran arabalar (fren lambaları yanıp söner), otopark bariyeri. */
function drawTraffic(
  s: GameScene,
  T: TutState,
  g: Phaser.GameObjects.Graphics,
  x0: number,
  W: number,
  v: Phaser.Geom.Rectangle,
) {
  const top = -(T.half + 8),
    bot = T.half + 8,
    blink = Math.floor(s.rt * 3) % 2;
  g.fillStyle(0x14172a).fillRect(x0, v.y - 8, W, v.height + 16);
  // kaldırımlar (üstte plaza tarafı) + asfalt
  g.fillStyle(0x6b6f7e).fillRect(x0, top - 22, W, 22);
  g.fillStyle(0x4a4e5c).fillRect(x0, top - 2, W, 2);
  g.fillStyle(0x2a2d3e).fillRect(x0, top, W, bot - top);
  g.fillStyle(0x6b6f7e).fillRect(x0, bot, W, 14);
  // şerit çizgileri (kesikli)
  g.fillStyle(0xe9e4d6, 0.7);
  for (const ly of [-13, 13])
    for (let x = Math.floor(x0 / 24) * 24; x < x0 + W + 24; x += 24) g.fillRect(x, ly, 12, 1);
  // arabalar: gövde, cam, fren ve ön lambalar
  for (const c of T.cars) {
    if (c.x + c.w < x0 - 10 || c.x - c.w > x0 + W + 10) continue;
    const L = c.x - c.w / 2,
      Tp = c.y - c.h / 2;
    g.fillStyle(0x000000, 0.3).fillRect(L + 1, Tp + c.h - 1, c.w, 3);
    g.fillStyle(c.col, 1).fillRect(L, Tp, c.w, c.h);
    g.fillStyle(0x0f1428, 1).fillRect(L + 6, Tp + 2, c.w - 14, c.h - 6);
    g.fillStyle(0xffffff, 0.25).fillRect(L + 6, Tp + 2, c.w - 14, 1);
    g.fillStyle(blink ? 0xff3b3b : 0x7a1d1d, 1)
      .fillRect(L, Tp + 2, 2, 3)
      .fillRect(L, Tp + c.h - 5, 2, 3);
    g.fillStyle(0xffe9a8, 1)
      .fillRect(L + c.w - 2, Tp + 2, 2, 3)
      .fillRect(L + c.w - 2, Tp + c.h - 5, 2, 3);
  }
  // otopark bariyeri: direk + kırmızı-beyaz kol (açılınca kalkar), yeşil lamba
  const dx = T.door,
    open = T.ph >= 3,
    seg = (bot - top) / 8;
  g.fillStyle(0x9aa6b8, 1).fillRect(dx, top - 30, 6, bot - top + 30);
  g.fillStyle(open && blink ? 0x5be0a3 : 0x1f8a4c, 1).fillRect(dx, top - 36, 6, 5);
  for (let k = 0; k < 8; k++) {
    g.fillStyle(k % 2 ? 0xffffff : 0xd63a52, 1);
    if (open) g.fillRect(dx + 1, top - 30 - (k + 1) * 6, 4, 6);
    else g.fillRect(dx + 1, top + k * seg, 4, seg);
  }
}
