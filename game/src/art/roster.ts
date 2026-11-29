import type Phaser from 'phaser';

/**
 * IT kadrosu (docs/PLAN-ICERIK-V3.md §3): zombinin rol çeşitleri. Ayrı çizim yok; açılışta zombi kareleri
 * (walk/attack/hit/death/idle) rol rengine boyanır → doku `ros_<rol>`, kareler `<rol>_<anim>_<i>`,
 * animasyonlar `<rol>_<anim>`. Pixel artist rol çizerse aynı adlarla atlas'a ekler, bu üretim atlanır.
 */
export interface Role {
  id: string;
  /** doğma ağırlığı (0 = yalnızca özel kuralla) */
  w: number;
  /** ceket [ana, gölge] */
  jacket: [string, string];
  tie?: string;
  badge?: string;
  hp?: number;
  spd?: number;
  sc?: number;
  xp?: number;
  dmg?: number;
}
export const ROSTER: Role[] = [
  { id: 'stajyer', w: 3, jacket: ['#7fa6d4', '#5f86b4'], badge: '#ffd84d', hp: 0.8, spd: 1.15 },
  { id: 'yazilimci', w: 3, jacket: ['#2f6b4a', '#225036'], tie: '#2f6b4a' },
  { id: 'analist', w: 2, jacket: ['#b9a27a', '#94805c'], tie: '#2f8f83' },
  { id: 'support', w: 2, jacket: ['#d9822b', '#b0651c'], tie: '#d9822b' },
  { id: 'mudur', w: 2, jacket: ['#2c3e6b', '#223055'] },
  // nadir, iri, dayanıklı: öğleden sonra %3 (GameScene.spawn)
  {
    id: 'direktor',
    w: 0,
    jacket: ['#1b1b22', '#101016'],
    tie: '#e6b422',
    badge: '#e6b422',
    hp: 5,
    spd: 0.8,
    sc: 1.25,
    xp: 6,
    dmg: 1.5,
  },
];
export const ROLE = Object.fromEntries(ROSTER.map((r) => [r.id, r])) as Record<string, Role>;
/** zombi kareleri içindeki renkler (atlas'tan ölçüldü) */
const Z = { jacket: '#5c6270', jacketS: '#454a56', tie: '#a3302f', badge: '#2f6bff' };
const ANIMS = ['walk', 'attack', 'hit', 'death', 'idle'];

const rgb = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** BootScene.create: zombi animasyonları oluşturulduktan sonra çağır. */
export function buildRoster(scene: Phaser.Scene) {
  const tex = scene.textures;
  for (const r of ROSTER) {
    const key = `ros_${r.id}`;
    if (tex.exists(key) || tex.get('sp').has(`${r.id}_walk_0`)) continue;
    const frames: { name: string; f: Phaser.Textures.Frame }[] = [];
    for (const a of ANIMS)
      for (let i = 0; tex.get('sp').has(`zombie_${a}_${i}`); i++)
        frames.push({ name: `${r.id}_${a}_${i}`, f: tex.getFrame('sp', `zombie_${a}_${i}`) });
    if (!frames.length) continue;
    const fw = Math.max(...frames.map((x) => x.f.cutWidth)),
      fh = Math.max(...frames.map((x) => x.f.cutHeight));
    const cv = document.createElement('canvas');
    cv.width = fw * frames.length;
    cv.height = fh;
    const cx = cv.getContext('2d')!;
    cx.imageSmoothingEnabled = false;
    frames.forEach(({ f }, i) =>
      cx.drawImage(
        f.source.image as CanvasImageSource,
        f.cutX,
        f.cutY,
        f.cutWidth,
        f.cutHeight,
        i * fw,
        0,
        f.cutWidth,
        f.cutHeight,
      ),
    );
    // renk değişimi (tam eşleşme)
    const map = new Map<string, number[]>([
      [Z.jacket, rgb(r.jacket[0])],
      [Z.jacketS, rgb(r.jacket[1])],
    ]);
    if (r.tie) map.set(Z.tie, rgb(r.tie));
    if (r.badge) map.set(Z.badge, rgb(r.badge));
    const img = cx.getImageData(0, 0, cv.width, cv.height),
      d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const h = '#' + ((1 << 24) | (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).slice(1);
      const to = map.get(h);
      if (to) [d[i], d[i + 1], d[i + 2]] = to;
    }
    cx.putImageData(img, 0, 0);
    const t = tex.addCanvas(key, cv)!;
    frames.forEach(({ name, f }, i) => t.add(name, 0, i * fw, 0, f.cutWidth, f.cutHeight));
    // animasyonlar zombininkilerle aynı hız ve tekrar
    for (const a of ANIMS) {
      const src = scene.anims.get(`zombie_${a}`);
      if (!src) continue;
      scene.anims.create({
        key: `${r.id}_${a}`,
        frames: src.frames.map((_, i) => ({ key, frame: `${r.id}_${a}_${i}` })),
        frameRate: src.frameRate,
        repeat: src.repeat,
      });
    }
  }
}
