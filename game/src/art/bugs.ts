import type Phaser from 'phaser';
import { Pix } from '../ui/pixelkit';

/**
 * Ofis böcekleri (docs/design/content-plan-v3.md §5): küçük, 2 kareli yürüme. Açılışta kodla çizilir → doku
 * `bug_<id>`, kareler `<id>_walk_<i>`, animasyon `<id>_walk`. Artist çizimi atlas'ta aynı adla varsa o kullanılır.
 * Yüz sağa bakar (diğer düşmanlar gibi; sola giderken çevrilir).
 */
type Draw = (p: Pix, f: number) => void;

const BROWN: [string, string, string, string] = ['#2e1608', '#5a2f12', '#8a4a1e', '#b8733a'];
const DARK: [string, string, string, string] = ['#120a06', '#24150c', '#3a2416', '#553620'];
const SNAKE: [string, string, string, string] = ['#0f3a24', '#1f6b42', '#3aa865', '#7be09a'];
const TICK: [string, string, string, string] = ['#3a0a10', '#6e1420', '#a3232f', '#d9505a'];
const TAG: [string, string, string, string] = ['#8a8f9a', '#c8ccd4', '#eceef2', '#ffffff'];

/** Kadrolu Hamamböceği: kahverengi gövde, uzun antenler, 6 bacak, boynunda altın yaka kartı */
const hamam: Draw = (p, f) => {
  const body = p.region(BROWN);
  p.ellipse(body, 12, 9, 8.5, 4.2);
  p.line('#2e1608', 6, 8, 17, 8); // kanat ayrımı
  const head = p.region(DARK);
  p.ellipse(head, 21, 9, 3.2, 3);
  // antenler (kare kare titrer)
  const a = f ? 1 : 0;
  p.line('#24150c', 22, 7, 25, 3 + a).line('#24150c', 25, 3 + a, 27, 1 + a);
  p.line('#24150c', 23, 8, 26, 5 - a);
  // bacaklar: kare başına çapraz çift
  const L = '#24150c';
  for (const [x, k] of [
    [7, 0],
    [11, 1],
    [15, 0],
  ] as [number, number][]) {
    const s = (k + f) % 2 ? 1 : -1;
    p.line(L, x, 12, x + s, 14).line(L, x + 1, 12, x + 1 - s, 15);
  }
  // kadrolu yaka kartı: boyundan inen kordon + altın kart (gövdeden ayrı okunur)
  p.line('#c9a227', 19, 10, 19, 12);
  p.rect(p.region(['#6b4a10', '#b8860b', '#e6b422', '#ffe27a'], { flat: true }), 18, 13, 3, 3);
  p.dot(18, 13, '#ffe27a');
  p.dot(22, 8, '#f4f1e8'); // göz parıltısı
  p.dots('#d08a50', [
    [7, 6],
    [8, 6],
    [9, 6],
    [8, 7],
  ]); // kabuk parlaması (sol üst)
};

/** Fitne Fücur: S çizerek süzülen yılan, mor benekler, çatal pembe dil, sinsi yarım göz */
const fitne: Draw = (p, f) => {
  const body = p.region(SNAKE),
    ph = f ? Math.PI : 0;
  for (let x = 2; x <= 21; x += 0.5) {
    const y = 8 + 2.4 * Math.sin(x / 3.2 + ph),
      r = 1.4 + (x / 21) * 1.1;
    p.ellipse(body, x, y, r, r);
  }
  const head = p.region(SNAKE);
  const hy = 8 + 2.4 * Math.sin(21 / 3.2 + ph);
  p.ellipse(head, 24, hy, 3.4, 2.8);
  for (const x of [6, 11, 16]) p.dot(x, Math.round(8 + 2.4 * Math.sin(x / 3.2 + ph)), '#7a52c8');
  p.dot(23, Math.round(hy) - 2, '#b8f5c8'); // baş parlaması
  p.line('#15171c', 24, Math.round(hy) - 1, 26, Math.round(hy) - 1).dot(25, Math.round(hy), '#ffd84d'); // yarım kapalı göz
  const ty = Math.round(hy) + 1;
  p.line('#ff7d8e', 27, ty, 29, ty)
    .dot(30, ty - 1, '#ff7d8e')
    .dot(30, ty + 1, '#ff7d8e');
};

/** Ticket Kenesi: koyu kırmızı yuvarlak gövde, 8 bacak, sırtında beyaz bilet etiketi (#) */
const kene: Draw = (p, f) => {
  const L = '#3a0a10';
  for (let i = 0; i < 4; i++) {
    const s = (i + f) % 2 ? 1 : 0,
      x = 4 + i * 2;
    p.line(L, x, 9, x - 1, 11 + s).line(L, x + 5, 9, x + 6, 11 + s);
  }
  const body = p.region(TICK);
  p.ellipse(body, 8, 6.5, 5, 4);
  const head = p.region(DARK);
  p.ellipse(head, 13.5, 7, 1.8, 1.6);
  // sırtında bilet etiketi: "#" okunur, köşe delikli
  const tag = p.region(TAG, { flat: true });
  p.rect(tag, 4, 3, 7, 5);
  p.line('#15171c', 6, 4, 6, 6).line('#15171c', 8, 4, 8, 6).line('#15171c', 5, 5, 9, 5); // "#"
  p.dot(10, 3, '#c8ccd4');
};

const BUGS: { id: string; w: number; h: number; draw: Draw }[] = [
  { id: 'hamam', w: 30, h: 17, draw: hamam },
  { id: 'fitne', w: 33, h: 15, draw: fitne },
  { id: 'kene', w: 17, h: 14, draw: kene },
];

/** BootScene.create'de çağır. */
export function buildBugs(scene: Phaser.Scene) {
  const tex = scene.textures;
  for (const b of BUGS) {
    const key = `bug_${b.id}`;
    if (tex.exists(key) || tex.get('sp').has(`${b.id}_walk_0`)) continue;
    const frames = [0, 1].map((f) => {
      const p = new Pix(b.w, b.h);
      b.draw(p, f);
      return p.render();
    });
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
