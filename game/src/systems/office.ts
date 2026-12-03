import Phaser from 'phaser';
import { glowTexture } from '../ui/frames';
import { LABEL_FONT, labelFontReady, pixelLabelCanvas } from '../ui/pixel-label';

/**
 * Ofis zemini ve dekoru — prototipteki drawFloor()/officeProps() ile aynı yerleşim (hash'e bağlı, deterministik).
 * IT şirketi, Ataşehir 24. kat "Kartal Yuvası": halı karolar, her 3. hücre satırı koridor,
 * masa adaları, sunucu kabinleri (yükseltilmiş zemin), kanban, sebil, bozuk kahve makinesi, puf, yazıcı.
 * Zemin tek Graphics'e, kamera 64 px'lik bir parça değiştirince yeniden çizilir; mobilyalar görünür hücrelerde Image.
 */
const T = 16,
  D = 96,
  CHUNK = 64,
  MARGIN = 96;

export function hash(a: number, b: number) {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
const isCorridor = (j: number) => ((j % 3) + 3) % 3 === 1;

type Prop = [kind: string, x: number, y: number];
export function officeProps(i: number, j: number): Prop[] {
  if (i === -1 && j === -1) return []; // Kartal Yuvası tabelasının hücresi
  if (isCorridor(j)) return [];
  const h = hash(i, j),
    k = h % 12,
    ox = i * D + 8 + ((h >>> 4) % 18),
    oy = j * D + 30 + ((h >>> 12) % 30);
  const extra: Prop[] = (h >>> 20) % 3 === 0 ? [['pplant', ox + 82, oy - 4]] : [];
  if (k <= 4)
    return [
      ['pdesk', ox + 18, oy],
      ['pchair', ox + 20, oy + 16],
      ['pdesk', ox + 56, oy],
      ['pchair', ox + 54, oy + 16],
      ...extra,
    ];
  if (k === 5)
    return [
      ['floorRaised', ox, oy],
      ['prack', ox + 8, oy],
      ['prack', ox + 24, oy],
      ['prack', ox + 40, oy],
    ];
  if (k === 6)
    return [['pboard', ox + 20, oy], ['pchair', ox + 8, oy + 12], ['pchair', ox + 34, oy + 14], ...extra];
  if (k === 7)
    return [
      ['pcooler', ox + 10, oy],
      ['pplant', ox + 26, oy],
      ['pdesk', ox + 62, oy + 6],
      ['pchair', ox + 64, oy + 22],
    ];
  if (k === 8)
    return [
      ['pcoffee', ox + 10, oy],
      ['pplant', ox + 26, oy + 2],
      ['pdesk', ox + 62, oy],
      ['pchair', ox + 64, oy + 16],
    ];
  if (k === 9)
    return [
      ['pbean', ox + 12, oy],
      ['pbean', ox + 32, oy + 4],
      ['pplant', ox + 50, oy - 2],
      ['pboard', ox + 76, oy],
    ];
  if (k === 10)
    return [['pprinter', ox + 12, oy], ['pdesk', ox + 50, oy], ['pchair', ox + 52, oy + 16], ...extra];
  return [['pdesk', ox + 18, oy], ['pchair', ox + 20, oy + 16], ['pplant', ox + 44, oy], ...extra];
}

/** Kartal Yuvası tabelasının dünya konumu (spawn'un sol üstü). */
export const SIGN = { x: -24, y: -46 };
const SIGN_KEY = 'fx_sign_label';

export class Office {
  private floor: Phaser.GameObjects.Graphics;
  private cells = new Map<string, Phaser.GameObjects.Image[]>();
  private racks: Phaser.GameObjects.Image[] = [];
  private key = '';
  /** fazla mesai karanlığı (GameScene.setOvertimeDark): monitör ışıkları karanlık katmanın üstüne çıkar */
  private night: { depth: number } | null = null;

  constructor(private scene: Phaser.Scene) {
    this.floor = scene.add.graphics().setDepth(-1e6);
    scene.add.image(SIGN.x, SIGN.y, 'sp', 'psign_0').setDepth(-9e5);
    // FB6: tabela yazısı oyunun pixel fontunda, dünya pikseli ızgarasında (ui/pixel-label.ts: Tiny5 8 px = 1 dünya
    // pikseli, ikili piksel, 1 px düşen gölge), levhanın hemen ÜSTÜNDE iki satır. Eskiden Rubik 5 px tek satır levhanın
    // altındaydı, kahramanın kafasına ve balonuna biniyordu (doğuş noktası 0,0)
    void labelFontReady().then(() => {
      if (!scene.sys.isActive() && !scene.sys.isPaused()) return; // sahne bu arada kapandı
      if (!scene.textures.exists(SIGN_KEY))
        scene.textures.addCanvas(
          SIGN_KEY,
          pixelLabelCanvas(['ATAŞEHİR · 24. KAT', 'KARTAL YUVASI'], LABEL_FONT, 8, 0xe6b422, 0x121019),
        );
      const lab = scene.add.image(0, 0, SIGN_KEY).setOrigin(0, 0).setDepth(-9e5);
      lab.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
      // levhanın (40×22, alt orta çapa) üst kenarının hemen üstünde, ortasına hizalı, tam dünya pikselinde
      lab.setPosition(Math.round(SIGN.x - lab.width / 2), SIGN.y - 22 - lab.height);
    });
  }

  update(time: number) {
    const v = this.scene.cameras.main.worldView;
    const key = `${Math.floor(v.x / CHUNK)},${Math.floor(v.y / CHUNK)},${Math.round(v.width)},${Math.round(v.height)}`;
    if (key !== this.key) {
      this.key = key;
      const x0 = Math.floor(v.x / CHUNK) * CHUNK - MARGIN,
        y0 = Math.floor(v.y / CHUNK) * CHUNK - MARGIN,
        x1 = x0 + v.width + CHUNK + MARGIN * 2,
        y1 = y0 + v.height + CHUNK + MARGIN * 2;
      this.drawFloor(x0, y0, x1, y1);
      this.syncProps(x0, y0, x1, y1);
    }
    const f = Math.floor(time / 400);
    this.racks.forEach((r, n) => r.setFrame(`prack_${(f + n) % 2}`));
  }

  private drawFloor(x0: number, y0: number, x1: number, y1: number) {
    const g = this.floor;
    g.clear();
    const i0 = Math.floor(x0 / T),
      i1 = Math.ceil(x1 / T),
      j0 = Math.floor(y0 / T),
      j1 = Math.ceil(y1 / T);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const X = i * T,
          Y = j * T,
          alt = ((i >> 1) + (j >> 1)) & 1,
          cor = isCorridor(Math.floor((j * T) / D));
        g.fillStyle(cor ? (alt ? 0x35304a : 0x38334d) : alt ? 0x2b2739 : 0x2f2a3e).fillRect(X, Y, T, T);
        const h = hash(i + 7, j - 3);
        g.fillStyle(0x38324a).fillRect(X + (h % 16), Y + ((h >>> 4) % 16), 1, 1);
        if (h & 32) g.fillStyle(0x26222f).fillRect(X + ((h >>> 8) % 16), Y + ((h >>> 12) % 16), 1, 1);
      }
    g.fillStyle(0x000000, 0.22);
    for (let i = i0; i <= i1; i++) if (!(i & 1)) g.fillRect(i * T, j0 * T, 1, (j1 - j0 + 1) * T);
    for (let j = j0; j <= j1; j++) if (!(j & 1)) g.fillRect(i0 * T, j * T, (i1 - i0 + 1) * T, 1);
    // yükseltilmiş zemin (sunucu kabinleri) ve mobilya gölgeleri
    for (const [k, x, y] of this.propsIn(x0, y0, x1, y1)) {
      if (k === 'floorRaised') {
        g.fillStyle(0x3a3f4b).fillRect(x, y - 30, 56, 36);
        g.fillStyle(0x2e323c);
        for (let q = 0; q < 56; q += 8) g.fillRect(x + q, y - 30, 1, 36);
        for (let q = 0; q < 36; q += 8) g.fillRect(x, y - 30 + q, 56, 1);
        continue;
      }
      const w = this.scene.textures.getFrame('sp', `${k}_0`)?.width ?? 12;
      g.fillStyle(0x000000, 0.25).fillEllipse(x, y, w * 0.9, 5);
    }
    g.fillStyle(0x000000, 0.25).fillEllipse(SIGN.x, SIGN.y, 36, 6);
  }

  private propsIn(x0: number, y0: number, x1: number, y1: number): Prop[] {
    const out: Prop[] = [];
    for (let i = Math.floor(x0 / D) - 1; i <= Math.floor(x1 / D); i++)
      for (let j = Math.floor(y0 / D) - 1; j <= Math.floor(y1 / D); j++) out.push(...officeProps(i, j));
    return out;
  }

  private syncProps(x0: number, y0: number, x1: number, y1: number) {
    const want = new Set<string>();
    for (let i = Math.floor(x0 / D) - 1; i <= Math.floor(x1 / D); i++)
      for (let j = Math.floor(y0 / D) - 1; j <= Math.floor(y1 / D); j++) {
        const id = `${i},${j}`;
        want.add(id);
        if (this.cells.has(id)) continue;
        const imgs = officeProps(i, j)
          .filter(([k]) => k !== 'floorRaised')
          .map(([k, x, y]) => this.scene.add.image(x, y, 'sp', `${k}_0`).setDepth(-9e5 + y * 0.01));
        // ışık (G4, Katana Zero yaklaşımı): masadaki monitörlerin yumuşak mavi parıltısı, additive; masayla
        // birlikte kurulur/silinir. Tek doku, shader yok.
        for (const [k, x, y] of officeProps(i, j))
          if (k === 'pdesk')
            imgs.push(
              this.light(
                this.scene.add
                  .image(x, y - 17, glowTexture(this.scene))
                  .setDisplaySize(64, 34)
                  .setTint(0x4fd3ff)
                  .setBlendMode(Phaser.BlendModes.ADD)
                  .setData('d0', -9e5 + y * 0.01 + 0.001)
                  .setName('light'),
              ),
            );
        this.cells.set(id, imgs);
      }
    for (const [id, imgs] of this.cells)
      if (!want.has(id)) {
        imgs.forEach((m) => m.destroy());
        this.cells.delete(id);
      }
    this.racks = [...this.cells.values()].flat().filter((m) => m.frame.name.startsWith('prack'));
  }

  /** Monitör ışığının gece/gündüz hali: gündüz masanın hemen üstünde, gece karanlık katmanın üstünde ve parlak. */
  private light(m: Phaser.GameObjects.Image) {
    return m
      .setDepth(this.night ? this.night.depth : (m.getData('d0') as number))
      .setAlpha(this.night ? 0.55 : 0.32);
  }
  /** Fazla mesai karanlığı: `depth` karanlık katmanın üstü; null = gündüz. */
  setNight(n: { depth: number } | null) {
    if ((this.night?.depth ?? null) === (n?.depth ?? null)) return;
    this.night = n;
    for (const imgs of this.cells.values()) for (const m of imgs) if (m.name === 'light') this.light(m);
  }
}
