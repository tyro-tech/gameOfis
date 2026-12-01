import type Phaser from 'phaser';
import { Pix, type Ramp } from '../ui/pixelkit';

/**
 * Ofis böcekleri (docs/design/content-plan-v3.md §5; görünüm kanonu docs/art/office-bugs.md): insansı ofis
 * çalışanı böcekler ve Şahmeran biçiminde Fitne Fücur. 4 kareli yürüme. Açılışta kodla çizilir → doku
 * `bug_<id>`, kareler `<id>_walk_<i>`, animasyon `<id>_walk`. Artist çizimi atlas'ta aynı adla varsa o kullanılır.
 * Yüz sağa bakar (diğer düşmanlar gibi; sola giderken çevrilir). İnsan boyu 40×34, ayak tabanı y=33.
 */
type Draw = (p: Pix, f: number) => void;

const SHELL: Ramp = ['#2e1608', '#5a2f12', '#8a4a1e', '#b8733a'];
const CHIT: Ramp = ['#120a06', '#24150c', '#3a2416', '#553620'];
const SHIRT: Ramp = ['#5c6270', '#b4c0ce', '#e6ebf2', '#ffffff'];
const PANTS: Ramp = ['#17151c', '#26232c', '#3a3646', '#5a506e'];
const GOLD: Ramp = ['#6b4a10', '#b8860b', '#e6b422', '#ffe27a'];
const SNAKE: Ramp = ['#0f3a24', '#1f6b42', '#3aa865', '#7be09a'];
const BELLY: Ramp = ['#8a6d00', '#c9a227', '#e3bf55', '#f5e3a0'];
const SKIN: Ramp = ['#9a6c43', '#d99b74', '#f2c29b', '#ffe2c8'];
const HAIR: Ramp = ['#0b0910', '#17151c', '#26232c', '#3a3646'];
const ROBE: Ramp = ['#2c1e4a', '#5c35aa', '#7b4bd6', '#b48cff'];
const TICK: Ramp = ['#3a0a10', '#6e1420', '#a3232f', '#d9505a'];
const TAG: Ramp = ['#8a8f9a', '#c8ccd4', '#eceef2', '#ffffff'];
const PINK: Ramp = ['#94405c', '#ff4f8b', '#ff8fb1', '#ffd6de'];

/** 2 px kalınlığında uzuv (bacak/kol): (x0,y0) → (x1,y1) */
const limb = (p: Pix, r: number, x0: number, y0: number, x1: number, y1: number, w = 2) =>
  p.poly(r, [
    [x0, y0],
    [x0 + w, y0],
    [x1 + w, y1],
    [x1, y1],
  ]);

/** Yürüme: 0 ve 2 adım (bacaklar açık), 1 ve 3 geçiş (gövde 1 px yukarıda) */
const bobOf = (f: number) => (f % 2 ? -1 : 0);
const stepOf = (f: number, a = 2) => [a, 0, -a, 0][f];

/**
 * Kadrolu Hamamböceği: iki ayak üstünde memur, sağa bakan 3/4 önden. Parlak kahve kafa kabuğu, başın üstünden
 * çıkan uzun antenler, iri kara göz (yakın) + küçük göz (uzak), ağız kıskaçları; kısa kollu gömlek önü + bordo
 * kravat, altın "kadrolu" yaka kartı; arkada kanat kabuğunun kenarı, gövde yanlarından fazladan bir çift bacak,
 * pantolonun altından ince kitin bacaklar.
 */
const hamam: Draw = (p, f) => {
  const b = bobOf(f),
    s = stepOf(f),
    a = f % 2,
    L = '#24150c';
  // arka bacak + arka kol (gövdenin arkasında)
  const backLeg = p.region(CHIT);
  limb(p, backLeg, 18, 27 + b, 18 - s, 31);
  p.rect(backLeg, 17 - s, 31, 4, 2);
  const backArm = p.region(CHIT);
  limb(p, backArm, 16, 15 + b, 14 + s / 2, 21 + b);
  // kanat kabuğunun kenarı (sırtta, yalnız sol kenardan görünür)
  const wing = p.region(SHELL);
  p.poly(wing, [
    [14, 14 + b],
    [17, 14 + b],
    [17, 25 + b],
    [13, 24 + b],
  ]);
  // fazladan bacak çifti (gövdenin iki yanından)
  p.line(L, 16, 19 + b, 12, 21 + b).line(L, 12, 21 + b, 11, 23 + b - a);
  p.line(L, 26, 20 + b, 29, 22 + b).line(L, 29, 22 + b, 29, 24 + b + a);
  // ön bacak
  const legs = p.region(CHIT);
  limb(p, legs, 22, 27 + b, 22 + s, 31);
  p.rect(legs, 21 + s, 31, 4, 2);
  // pantolon
  const pants = p.region(PANTS);
  p.rect(pants, 17, 23 + b, 9, 5);
  // gömlek önü
  const shirt = p.region(SHIRT);
  p.poly(shirt, [
    [16, 13 + b],
    [26, 13 + b],
    [26, 23 + b],
    [17, 23 + b],
  ]);
  p.line(L, 17, 23 + b, 25, 23 + b); // kemer
  p.dot(22, 23 + b, '#c9a227'); // toka
  // yaka + kravat (önün ortası, yüzün tarafına kayık)
  p.dots('#b4c0ce', [
    [20, 14 + b],
    [24, 14 + b],
  ]);
  p.dot(22, 14 + b, '#a3232f')
    .line('#6e1420', 22, 15 + b, 22, 20 + b)
    .dot(22, 21 + b, '#3a0a10');
  p.dot(21, 15 + b, '#a3232f');
  // kadrolu yaka kartı: kordon + altın kart (kravatın solunda, önde)
  p.line('#c9a227', 19, 14 + b, 19, 17 + b);
  p.rect(p.region(GOLD, { flat: true }), 18, 18 + b, 3, 3);
  p.dot(18, 18 + b, '#ffe27a');
  // ön kol (kitin, kısa gömlek kolundan çıkar) + iki parmaklı pençe
  const arm = p.region(CHIT);
  limb(p, arm, 26, 16 + b, 28 - s / 2, 21 + b);
  p.dot(30 - s / 2, 22 + b, L).dot(28 - s / 2, 23 + b, L);
  p.rect(p.region(SHIRT, { flat: true }), 25, 14 + b, 3, 2); // kısa kol ağzı
  // kafa
  const head = p.region(SHELL);
  p.ellipse(head, 21.5, 8.5 + b, 5.5, 4.8);
  // gözler: yakın iri göz (sağda), uzak küçük göz
  p.dots('#15171c', [
    [23, 6 + b],
    [24, 6 + b],
    [23, 7 + b],
    [24, 7 + b],
    [25, 7 + b],
    [24, 8 + b],
    [25, 8 + b],
    [19, 7 + b],
    [19, 8 + b],
  ]);
  p.dot(23, 6 + b, '#f4f1e8').dot(19, 7 + b, '#8a8f9a');
  // ağız parçaları: iki kıskaç + palp
  p.dots(L, [
    [21, 11 + b],
    [20, 12 + b],
    [24, 11 + b],
    [25, 12 + b],
    [22, 12 + b],
  ]);
  p.dot(23, 11 + b, '#5a2f12');
  // kabuk parlaması (sol üst)
  p.dots('#d08a50', [
    [18, 5 + b],
    [19, 5 + b],
    [17, 6 + b],
  ]);
  // antenler: başın üstünden, biri geriye biri öne kavis; kare kare titrer
  p.line(L, 20, 4 + b, 18, 1 + b)
    .line(L, 18, 1 + b, 13, 0 + a)
    .line(L, 13, a, 9, 3 + a);
  p.line(L, 23, 4 + b, 25, 1 + b)
    .line(L, 25, 1 + b, 30, 0 + a)
    .line(L, 30, a, 34, 3 + a);
};

/**
 * Fitne Fücur: Şahmeran halk motifi (kamu malı folklor), özgün çizim. Kadın baş ve gövde üstü, altın taç,
 * uzun siyah saç, mor kaftan, altın gerdanlık; belden aşağısı pullu yılan kuyruğu, kuyruk ucunda küçük yılan
 * başı. Ofis dokunuşu: bir eli kulakta pembe telefon, öbür eli ağız kenarında "psst"; boynunda yaka kartı.
 * Yarım kapalı göz, hafif gülüş: zarif ama sinsi. Mizah davranışta (dedikodu), kadınlıkta değil.
 */
const fitne: Draw = (p, f) => {
  const b = bobOf(f),
    ph = (f * Math.PI) / 2;
  // kuyruk: belden sola süzülen S, ucu yukarı kalkar
  const tail = p.region(SNAKE);
  const pts: [number, number, number][] = [];
  for (let t = 0; t <= 1.0001; t += 0.025) {
    const x = 21 - 17 * t,
      y = 29.5 + 1.8 * Math.sin(t * 7 + ph) - Math.max(0, t - 0.78) * 22,
      r = 3.2 - 2 * t;
    pts.push([x, y, r]);
    p.ellipse(tail, x, y, r, r);
  }
  // kuyruk kıvrımı (gövdenin altında halka)
  const coil = p.region(SNAKE);
  p.ellipse(coil, 23.5, 29.5, 6, 3.5);
  // karın şeridi + pul benekleri
  const belly = p.region(BELLY, { soft: true });
  p.ellipse(belly, 24.5, 31, 4, 1.4);
  for (let i = 4; i < pts.length - 6; i += 5) {
    const [x, y] = pts[i];
    p.dot(x, y - 1, '#1f6b42').dot(x + 1, y, '#7be09a');
  }
  p.dots('#1f6b42', [
    [21, 28],
    [24, 27],
    [27, 28],
  ]);
  // kuyruk ucunda yılan başı: dil dışarıda
  const [tx, ty] = pts[pts.length - 1];
  const sh = p.region(SNAKE);
  p.ellipse(sh, tx, ty - 1, 2.2, 1.8);
  p.dot(tx + 1, ty - 2, '#ffd84d');
  p.line('#ff7d8e', tx - 2, ty - 1, tx - 3, ty - 1 - (f % 2));
  // uzun saç (arkada, sırta iner)
  const hair = p.region(HAIR);
  p.ellipse(hair, 23, 9 + b, 5.8, 5.4);
  p.poly(hair, [
    [17.5, 9 + b],
    [22, 9 + b],
    [22, 22 + b],
    [18, 23 + b],
  ]);
  // kaftan (gövde üstü), beli kuyruğa oturur
  const robe = p.region(ROBE);
  p.poly(robe, [
    [20, 15 + b],
    [27, 15 + b],
    [29, 27],
    [19, 27],
  ]);
  // altın gerdanlık + yaka kartı
  p.dots('#e6b422', [
    [21, 16 + b],
    [22, 17 + b],
    [23, 17 + b],
    [24, 17 + b],
    [25, 16 + b],
  ]);
  p.line('#2c3e66', 26, 16 + b, 26, 19 + b);
  p.rect(p.region(TAG, { flat: true }), 25, 20 + b, 3, 3);
  p.dot(25, 20 + b, '#5b8cff');
  // yüz
  const face = p.region(SKIN);
  p.ellipse(face, 25.2, 10 + b, 4, 4.4);
  p.poly(hair, [
    [21, 5 + b],
    [29, 5 + b],
    [28, 7 + b],
    [24, 8 + b],
    [22, 10 + b],
  ]); // kâkül
  p.line('#15171c', 26, 9 + b, 28, 9 + b).dot(27, 10 + b, '#15171c'); // yarım kapalı göz
  p.dot(28, 12 + b, '#c86a86').dot(27, 12 + b, '#94405c'); // yan gülüş
  p.dot(26, 11 + b, '#e07aa8'); // allık
  p.dot(22, 12 + b, '#ffd84d'); // küpe
  // taç: üç sivri uç, ortada kırmızı taş
  const crown = p.region(GOLD);
  p.rect(crown, 21, 3 + b, 8, 2);
  p.poly(crown, [
    [21, 3 + b],
    [21.5, 0 + b + 1],
    [23, 3 + b],
  ]);
  p.poly(crown, [
    [24, 3 + b],
    [25, b],
    [26, 3 + b],
  ]);
  p.poly(crown, [
    [27, 3 + b],
    [28.5, b + 1],
    [29, 3 + b],
  ]);
  p.dot(25, 3 + b, '#ff0f00');
  // arka kol: kulakta pembe telefon
  const backArm = p.region(ROBE);
  limb(p, backArm, 20, 16 + b, 16, 14 + b);
  p.rect(p.region(SKIN, { flat: true }), 17, 12 + b, 2, 2);
  const phone = p.region(PINK);
  p.rect(phone, 17, 6 + b, 3, 6);
  p.dot(18, 7 + b, '#ffd6de');
  // ön kol: ağız kenarında "psst" eli
  const arm = p.region(ROBE);
  limb(p, arm, 26, 16 + b, 29, 14 + b);
  const hand = p.region(SKIN, { flat: true });
  p.rect(hand, 30, 11 + b, 2, 3);
};

/**
 * Ticket Kenesi: iki ayak üstünde küçük destek elemanı. Kan kırmızısı şişkin gövde, küçük koyu kafa, kulaklıklı
 * mikrofon (helpdesk), beyaz gömlek yakası; gövdeye yapışık bilet etiketi (#); 8 bacağın 2'si ayak, 2'si
 * öne uzanan yapışma kolu, 4'ü yanlardan sallanır.
 */
const kene: Draw = (p, f) => {
  const b = bobOf(f),
    s = stepOf(f, 1),
    a = f % 2;
  const L = '#3a0a10';
  // yan bacaklar (gövdenin arkasında)
  p.line(L, 8, 12 + b, 5, 10 + b - a).line(L, 8, 15 + b, 4, 16 + b + a);
  // ayaklar
  const backLeg = p.region(CHIT);
  limb(p, backLeg, 11, 17 + b, 11 - s, 21);
  const leg = p.region(CHIT);
  limb(p, leg, 15, 17 + b, 15 + s, 21);
  // gövde
  const body = p.region(TICK);
  p.ellipse(body, 13, 12 + b, 6.5, 6);
  p.dots('#d9505a', [
    [9, 8 + b],
    [10, 7 + b],
  ]);
  // bilet etiketi: "#" okunur, köşe delikli
  const tag = p.region(TAG, { flat: true });
  p.rect(tag, 9, 11 + b, 6, 5);
  p.line('#15171c', 11, 12 + b, 11, 14 + b)
    .line('#15171c', 13, 12 + b, 13, 14 + b)
    .line('#15171c', 10, 13 + b, 14, 13 + b);
  p.dot(9, 11 + b, '#c8ccd4');
  // gömlek yakası
  p.dots('#eceef2', [
    [17, 8 + b],
    [18, 9 + b],
    [19, 9 + b],
  ]);
  // kafa
  const head = p.region(['#1a0508', '#3a0a10', '#5a1622', '#6e1420']);
  p.ellipse(head, 20, 6 + b, 3.6, 3.2);
  p.dot(21, 5 + b, '#f4f1e8'); // göz
  p.dots('#6e1420', [
    [24, 7 + b],
    [24, 8 + b],
  ]); // hortum
  // kulaklık + mikrofon
  p.line('#8a8f9a', 18, 2 + b, 21, 2 + b).dot(17, 3 + b, '#8a8f9a');
  p.rect(p.region(PANTS, { flat: true }), 17, 4 + b, 2, 3);
  p.line('#8a8f9a', 18, 7 + b, 21, 9 + b).dot(22, 9 + b, '#ff5d73');
  // öne uzanan yapışma kolları
  p.line(L, 18, 12 + b, 22, 11 + b - a).line(L, 22, 11 + b - a, 24, 12 + b - a);
  p.line(L, 18, 14 + b, 22, 15 + b + a).line(L, 22, 15 + b + a, 24, 14 + b + a);
};

export interface BugArt {
  id: string;
  w: number;
  h: number;
  frames: number;
  draw: Draw;
}

export const BUGS: BugArt[] = [
  { id: 'hamam', w: 40, h: 34, frames: 4, draw: hamam },
  { id: 'fitne', w: 40, h: 34, frames: 4, draw: fitne },
  { id: 'kene', w: 28, h: 23, frames: 4, draw: kene },
];

/** Bir böceğin yürüme karelerini çiz (önizleme araçları da kullanır). */
export function bugFrames(b: BugArt): HTMLCanvasElement[] {
  return Array.from({ length: b.frames }, (_, f) => {
    const p = new Pix(b.w, b.h);
    b.draw(p, f);
    return p.render();
  });
}

/** BootScene.create'de çağır. */
export function buildBugs(scene: Phaser.Scene) {
  const tex = scene.textures;
  for (const b of BUGS) {
    const key = `bug_${b.id}`;
    if (tex.exists(key) || tex.get('sp').has(`${b.id}_walk_0`)) continue;
    const frames = bugFrames(b);
    const cv = document.createElement('canvas');
    cv.width = b.w * frames.length;
    cv.height = b.h;
    const cx = cv.getContext('2d')!;
    frames.forEach((c, i) => cx.drawImage(c, i * b.w, 0));
    const t = tex.addCanvas(key, cv)!;
    frames.forEach((_, i) => t.add(`${b.id}_walk_${i}`, 0, i * b.w, 0, b.w, b.h));
    scene.anims.create({
      key: `${b.id}_walk`,
      frames: frames.map((_, i) => ({ key, frame: `${b.id}_walk_${i}` })),
      frameRate: 8,
      repeat: -1,
    });
  }
}
