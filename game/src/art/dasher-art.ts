import type Phaser from 'phaser';
import { Pix, type Ramp } from '../ui/pixelkit';

/**
 * Deadline Koşucusu (ed.json `dasher`, simülasyon `systems/dasher.ts`): teslim saatine yetişmeye çalışan ofis
 * çalışanı. Özgün çizim: dağınık kahve saç, kolları sıvalı beyaz gömlek, gevşemiş turuncu kravat, kurşuni
 * pantolon; önünde koç başı gibi tuttuğu kırmızı dosya. Sağa bakan 3/4 önden, öne eğik; insan boyu 40×34, ayak
 * tabanı y=32. Okuma anahtarı: turuncu kravat + kırmızı dosya + öne eğik siluet.
 *
 * Kareler `dasher_<anim>_<i>`: walk 6 (telaşlı yürüyüş), tele 2 (çömelir, hedef alır: uyarı), dash 2 (yatay
 * atılış, kravat arkada dümdüz), tired 2 (eller dizde, ter). Doku `bug_dasher` (GameScene.spawn ve codex bu
 * önekle kodla çizilmiş düşmanı bulur); animasyonlar `dasher_walk|tele|dash|tired`. Atlas `sp`'de aynı adla kare
 * varsa o kullanılır.
 */
const SHIRT: Ramp = ['#5c6270', '#b4c0ce', '#e6ebf2', '#ffffff'];
const PANTS: Ramp = ['#1c1f28', '#2c303c', '#434957', '#646b7c'];
const SHOE: Ramp = ['#120f14', '#221d26', '#352e3a', '#4c4352'];
const SKIN: Ramp = ['#9a6c43', '#d99b74', '#f2c29b', '#ffe2c8'];
const HAIR: Ramp = ['#2a160c', '#4a2a16', '#6e4024', '#94603a'];
const TIE: Ramp = ['#7a3410', '#c25a1c', '#ff8a3a', '#ffc08a'];
const FILE: Ramp = ['#5e0f18', '#a3202e', '#e0404c', '#ff8a8a'];
const INK = '#15171c',
  SWEAT = '#a8dcff';

type P = [number, number];
interface Pose {
  head: P;
  sh: P; // omuz (gövde üstü orta)
  hip: P;
  /** arka/ön bacak: diz, ayak (ayak = taban ortası) */
  bk: P;
  bf: P;
  fk: P;
  ff: P;
  /** arka kol eli, ön kol dirseği ve eli (dosya ele bağlı) */
  bh: P;
  fe: P;
  fh: P;
  /** dosya: 'up' dikey (göğüs önünde), 'ram' yatay (önde) */
  file: 'up' | 'ram';
  /** kravat ucu (düğümden); `back`: gövdenin arkasında omuz üstünden geriye savrulur */
  tie: P;
  tieBack?: boolean;
  eye: 'open' | 'lock' | 'shut';
  mouth?: boolean;
  sweat?: P[];
}

/** kalın parça: (x0,y0) → (x1,y1) boyunca w×w kareler */
function seg(p: Pix, r: number, a: P, b: P, w: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i <= n; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / n,
      y = a[1] + ((b[1] - a[1]) * i) / n;
    p.rect(r, Math.round(x - (w - 1) / 2), Math.round(y - (w - 1) / 2), w, w);
  }
}

function leg(p: Pix, hip: P, knee: P, foot: P, dark: boolean) {
  const pants = p.region(dark ? (['#14161d', '#1c1f28', '#2c303c', '#434957'] as Ramp) : PANTS);
  seg(p, pants, hip, knee, 3);
  seg(p, pants, knee, [foot[0], foot[1] - 2], 3);
  const shoe = p.region(SHOE);
  p.rect(shoe, foot[0] - 1, foot[1] - 1, 4, 2);
}

function draw(o: Pose): Pix {
  const p = new Pix(40, 34);
  const [hx, hy] = o.head,
    [sx, sy] = o.sh,
    [px, py] = o.hip;
  // arka kol (gölgede), arka bacak
  const backArm = p.region(SHIRT);
  seg(p, backArm, [sx - 1, sy + 1], o.bh, 2);
  p.rect(p.region(SKIN), o.bh[0] - 1, o.bh[1], 2, 2);
  leg(p, [px - 1, py], o.bk, o.bf, true);
  const knot: P = [sx + 1, sy + 1];
  if (o.tieBack) seg(p, p.region(TIE, { soft: true }), [sx - 1, sy], o.tie, 2); // gövdenin arkasında
  // gövde: gömlek
  const shirt = p.region(SHIRT);
  p.poly(shirt, [
    [sx - 3, sy],
    [sx + 3, sy],
    [px + 3, py],
    [px - 3, py],
  ]);
  // kemer
  p.line(INK, px - 3, py - 1, px + 3, py - 1);
  // ön bacak
  leg(p, [px + 1, py], o.fk, o.ff, false);
  // kravat: düğüm yakada, önden sarkar (atılışta arkada)
  if (!o.tieBack) seg(p, p.region(TIE, { soft: true }), [knot[0], knot[1] + 1], o.tie, 2);
  p.dot(knot[0], knot[1], '#ffc08a').dot(knot[0] + 1, knot[1], '#c25a1c');
  // boyun + kafa
  const skin = p.region(SKIN);
  p.rect(skin, hx - 2, hy + 3, 3, 2);
  p.ellipse(skin, hx, hy, 4, 4.4);
  // saç: üstte ve arkada; ucu geriye taranmış tutamlar (hız)
  const hair = p.region(HAIR);
  p.shape(hair, (x, y) => ((x - hx + 0.6) / 4.6) ** 2 + ((y - hy + 0.4) / 4.6) ** 2 <= 1 && y < hy - 1.4);
  p.shape(hair, (x, y) => ((x - hx + 0.6) / 4.6) ** 2 + ((y - hy + 0.4) / 4.6) ** 2 <= 1 && x < hx - 1.6);
  p.rect(hair, hx - 6, hy - 3, 2, 1).rect(hair, hx - 5, hy - 1, 1, 1);
  p.rect(hair, hx + 1, hy - 5, 2, 1);
  // kulak
  p.dot(hx - 1, hy + 1, '#d99b74');
  // göz + kaş (yakın göz sağda)
  if (o.eye === 'open')
    p.dots(INK, [
      [hx + 2, hy],
      [hx + 2, hy + 1],
    ]).dot(hx + 3, hy, '#ffffff');
  else if (o.eye === 'lock')
    p.dots(INK, [
      [hx + 2, hy],
      [hx + 3, hy],
    ]);
  else
    p.dots(INK, [
      [hx + 2, hy + 1],
      [hx + 3, hy + 1],
    ]);
  p.line('#2a160c', hx + 1, hy - 2 + (o.eye === 'lock' ? 1 : 0), hx + 3, hy - 1);
  p.dot(hx - 0, hy, INK); // uzak göz
  if (o.mouth)
    p.dots('#6e2a1c', [
      [hx + 3, hy + 3],
      [hx + 2, hy + 3],
    ]);
  else p.dot(hx + 3, hy + 3, '#9a6c43');
  // ön kol (sıvalı gömlek + çıplak ön kol) ve dosya
  const arm = p.region(SHIRT);
  seg(p, arm, [sx + 2, sy + 1], o.fe, 2);
  const fore = p.region(SKIN);
  seg(p, fore, o.fe, o.fh, 2);
  const file = p.region(FILE);
  const [fx, fy] = o.fh;
  if (o.file === 'up') {
    p.rect(file, fx + 1, fy - 4, 3, 7);
    p.line('#ffffff', fx + 2, fy - 3, fx + 2, fy + 1); // içindeki kâğıt kenarı
  } else {
    p.rect(file, fx + 1, fy - 1, 7, 3);
    p.line('#ffffff', fx + 2, fy - 1, fx + 6, fy - 1);
  }
  p.rect(p.region(SKIN), fx, fy - 1, 2, 2); // parmaklar dosyanın önünde
  for (const s of o.sweat ?? []) p.dot(s[0], s[1], SWEAT).dot(s[0], s[1] + 1, '#5fb0e8');
  return p;
}

/** Yürüyüş: 6 kare, öne eğik telaşlı adım; 1 px zıplama. */
function walk(f: number): Pix {
  const ph = (f / 6) * Math.PI * 2,
    sw = Math.round(5 * Math.sin(ph)),
    lift = (v: number) => (v > 0 ? -1 : 0),
    b = f % 3 === 1 ? -1 : 0;
  const hip: P = [18, 22 + b];
  return draw({
    head: [24, 8 + b],
    sh: [21, 14 + b],
    hip,
    bf: [18 - sw, 32 + lift(-Math.cos(ph))],
    bk: [17 - Math.round(sw / 2), 27 + b],
    ff: [19 + sw, 32 + lift(Math.cos(ph))],
    fk: [20 + Math.round(sw / 2), 27 + b],
    bh: [18 - Math.round(sw / 2), 20 + b],
    fe: [23, 18 + b],
    fh: [26, 17 + b],
    file: 'up',
    tie: [22 + (f % 3 === 0 ? 1 : 0), 20 + b],
    eye: 'open',
  });
}

/** Uyarı: çömelir, dosyayı öne doğrultur, gözünü kısar (kare 1 bir piksel daha alçak + ter). */
function tele(f: number): Pix {
  const d = f;
  return draw({
    head: [25, 13 + d],
    sh: [21, 18 + d],
    hip: [16, 25 + d],
    bk: [11, 28],
    bf: [7, 32],
    fk: [22, 26 + d],
    ff: [23, 32],
    bh: [14, 24 + d],
    fe: [24, 21 + d],
    fh: [28, 21 + d],
    file: 'ram',
    tie: [23, 24 + d],
    eye: 'lock',
    sweat: f ? [[29, 8]] : [[28, 9]],
  });
}

/** Atılış: neredeyse yatay; kravat arkada dümdüz, dosya koç başı gibi önde. */
function dash(f: number): Pix {
  const a = f ? 1 : 0;
  return draw({
    head: [29, 13 + a],
    sh: [24, 17 + a],
    hip: [16, 22],
    bk: [10, 24 - a],
    bf: [4, 26 - 2 * a],
    fk: [22, 27],
    ff: [25 - 3 * a, 32],
    bh: [17, 22 + a],
    fe: [28, 19 + a],
    fh: [31, 19 + a],
    file: 'ram',
    tie: [12 - a, 14 + a],
    tieBack: true,
    eye: 'lock',
    mouth: true,
  });
}

/** Yorgun: eller dizde, başı düşük, ter; kare 1 nefesle bir piksel aşağı. */
function tired(f: number): Pix {
  const d = f;
  return draw({
    head: [25, 14 + d],
    sh: [21, 17 + d],
    hip: [16, 23],
    bk: [14, 28],
    bf: [13, 32],
    fk: [21, 27],
    ff: [23, 32],
    bh: [18, 26],
    fe: [23, 22 + d],
    fh: [22, 26],
    file: 'up',
    tie: [23, 24 + d],
    eye: 'shut',
    mouth: true,
    sweat: f
      ? [
          [30, 9],
          [20, 7],
        ]
      : [
          [30, 11],
          [21, 8],
        ],
  });
}

export const DASHER_ANIMS: Record<string, { n: number; fps: number; repeat: number; f: (i: number) => Pix }> =
  {
    walk: { n: 6, fps: 12, repeat: -1, f: walk },
    tele: { n: 2, fps: 10, repeat: -1, f: tele },
    dash: { n: 2, fps: 14, repeat: -1, f: dash },
    tired: { n: 2, fps: 3, repeat: -1, f: tired },
  };

/** Kare adı → çizim (saf; testte `pixels()` okunur). */
export const DASHER_FRAMES: Record<string, () => Pix> = Object.fromEntries(
  Object.entries(DASHER_ANIMS).flatMap(([a, d]) =>
    Array.from({ length: d.n }, (_, i) => [`dasher_${a}_${i}`, () => d.f(i)] as const),
  ),
);

/** Boot: kareleri `bug_dasher` dokusuna diz, animasyonları kur (atlas `sp`'de `dasher_walk_0` varsa atla). */
export function buildDasher(scene: Phaser.Scene) {
  const tex = scene.textures,
    key = 'bug_dasher';
  if (tex.exists(key) || tex.get('sp').has('dasher_walk_0')) return;
  const names = Object.keys(DASHER_FRAMES);
  const cv = document.createElement('canvas');
  cv.width = 40 * names.length;
  cv.height = 34;
  const cx = cv.getContext('2d')!;
  names.forEach((n, i) => cx.drawImage(DASHER_FRAMES[n]().render(), i * 40, 0));
  const t = tex.addCanvas(key, cv)!;
  names.forEach((n, i) => t.add(n, 0, i * 40, 0, 40, 34));
  for (const [a, d] of Object.entries(DASHER_ANIMS))
    scene.anims.create({
      key: `dasher_${a}`,
      frames: Array.from({ length: d.n }, (_, i) => ({ key, frame: `dasher_${a}_${i}` })),
      frameRate: d.fps,
      repeat: d.repeat,
    });
}
