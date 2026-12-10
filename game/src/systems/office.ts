import Phaser from 'phaser';
import { glowTexture } from '../ui/frames';
import { LABEL_FONT, labelFontReady, pixelLabelCanvas } from '../ui/pixel-label';
import { FLOOR, LOBBY, blockOf, col, planBlock, type BlockPlan, type PlanRect } from './floor-plan';

/**
 * Ofis zemini ve dekoru (F6M kat planı): dünya 320 birimlik bloklar, her blok `floor-plan.ts planBlock` ile run
 * tohumundan (bölge tipi + el yapımı varyant + ayna; şablonlar `data/office-rooms.json`). IT şirketi, Ataşehir 24. kat
 * "Kartal Yuvası"; merkez blok her run asansör lobisi + resepsiyon + tabela.
 * Blok görüşe (+ MARGIN) girince bir kez kurulur: zemin + duvar + zemin parçaları + gölgeler tek Graphics, mobilyalar
 * Image (anahtar veriden, atlasta yoksa atlanır: Artist yeni kareyi aynı adla ekleyince görünür). Görüşten
 * 2 × MARGIN uzaklaşınca silinir. Eskiden 96'lık hücre deseniydi ve kamera her 64 birimde bütün zemini yeniden
 * çiziyordu. Çarpışma yok (Cenk, F6M): herkes mobilyanın içinden geçer.
 */
const T = 16,
  MARGIN = 96;

/** Kartal Yuvası tabelasının dünya konumu (spawn'un sol üstü). */
export const SIGN = { x: -24, y: -46 };
const SIGN_KEY = 'fx_sign_label';

interface BlockView {
  plan: BlockPlan;
  gfx: Phaser.GameObjects.Graphics;
  imgs: Phaser.GameObjects.Image[];
}

/** renk karışımı (0 → a, 1 → b) */
const mixCol = (a: number, b: number, t: number) => {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};
const tileHash = (i: number, j: number) => {
  let h = Math.imul(i + 7, 374761393) + Math.imul(j - 3, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};

export class Office {
  private blocks = new Map<string, BlockView>();
  private racks: Phaser.GameObjects.Image[] = [];
  private key = '';
  /** fazla mesai karanlığı (GameScene.setOvertimeDark): monitör ışıkları karanlık katmanın üstüne çıkar */
  private night: { depth: number } | null = null;
  /** ölçüm (F6M rapor): kurulan blok sayısı ve toplam kurma süresi (ms) */
  readonly perf = { built: 0, buildMs: 0 };

  constructor(
    private scene: Phaser.Scene,
    private seed = 0,
  ) {
    scene.add.image(SIGN.x, SIGN.y, 'sp', 'psign_0').setDepth(-9e5);
    // FB6: tabela yazısı oyunun pixel fontunda, dünya pikseli ızgarasında (ui/pixel-label.ts: Tiny5 8 px = 1 dünya
    // pikseli, ikili piksel, 1 px düşen gölge), levhanın hemen ÜSTÜNDE iki satır.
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
    const r = (m: number) => [
      blockOf(v.x - m),
      blockOf(v.right + m),
      blockOf(v.y - m),
      blockOf(v.bottom + m),
    ];
    const want = r(MARGIN),
      key = want.join(',');
    if (key !== this.key) {
      this.key = key;
      this.sync(want, r(MARGIN * 2));
    }
    const f = Math.floor(time / 400);
    this.racks.forEach((m, n) => m.setFrame(`prack_${(f + n) % 2}`));
  }

  /** Kurulu blokların planı (sonraki kart: kapı noktaları → doğuş kaynağı). */
  plans(): BlockPlan[] {
    return [...this.blocks.values()].map((b) => b.plan);
  }
  /** Ölçüm: kurulu blok, nesne (Image + Graphics) ve Graphics komut sayısı. */
  stats() {
    let objects = 0,
      cmds = 0;
    for (const b of this.blocks.values()) {
      objects += b.imgs.length + 1;
      cmds += (b.gfx as unknown as { commandBuffer: unknown[] }).commandBuffer.length;
    }
    return { blocks: this.blocks.size, objects, cmds, ...this.perf };
  }

  private sync([i0, i1, j0, j1]: number[], [k0, k1, l0, l1]: number[]) {
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const id = `${i},${j}`;
        if (!this.blocks.has(id)) this.blocks.set(id, this.build(i, j));
      }
    for (const [id, b] of this.blocks)
      if (b.plan.bi < k0 || b.plan.bi > k1 || b.plan.bj < l0 || b.plan.bj > l1) {
        b.gfx.destroy();
        b.imgs.forEach((m) => m.destroy());
        this.blocks.delete(id);
      }
    this.racks = [...this.blocks.values()]
      .flatMap((b) => b.imgs)
      .filter((m) => m.frame.name.startsWith('prack'));
  }

  private build(bi: number, bj: number): BlockView {
    const t0 = performance.now();
    const plan = planBlock(bi, bj, this.seed),
      g = this.scene.add.graphics().setDepth(-1e6);
    // zemin: koridor şeritleri + oda (bölge tonu)
    const B = plan.block,
      Rm = plan.room,
      c = Rm.x - B.x;
    for (const r of [
      { x: B.x, y: B.y, w: B.w, h: c },
      { x: B.x, y: Rm.y + Rm.h, w: B.w, h: c },
      { x: B.x, y: Rm.y, w: c, h: Rm.h },
      { x: Rm.x + Rm.w, y: Rm.y, w: c, h: Rm.h },
    ])
      this.pattern(g, r, FLOOR.corridor.pattern, col(FLOOR.corridor.a), col(FLOOR.corridor.b));
    this.pattern(g, Rm, plan.floor.pattern, col(plan.floor.a), col(plan.floor.b));
    for (const p of plan.pads) this.pad(g, p, p.style);
    this.walls(g, plan);
    // mobilya gölgeleri (alt kenarda)
    const tex = this.scene.textures.get('sp'),
      has = (k: string) => tex.has(`${k}_0`);
    g.fillStyle(0x000000, 0.25);
    for (const it of plan.items) {
      if (!has(it.key)) continue;
      const f = tex.get(`${it.key}_0`);
      g.fillEllipse(it.x, it.y + f.height / 2 - 1, f.width * 0.9, 4);
    }
    if (plan.zone === LOBBY) g.fillEllipse(SIGN.x, SIGN.y + 10, 36, 4);

    const imgs: Phaser.GameObjects.Image[] = [];
    for (const it of plan.items) {
      if (!has(it.key)) continue; // anahtar henüz atlasta yok (Artist): sessizce atla
      imgs.push(this.scene.add.image(it.x, it.y, 'sp', `${it.key}_0`).setDepth(-9e5 + it.y * 0.01));
      // ışık (G4, Katana Zero yaklaşımı): masadaki monitörlerin yumuşak mavi parıltısı, additive; masayla
      // birlikte kurulur/silinir. Tek doku, shader yok.
      if (it.key === 'pdesk')
        imgs.push(
          this.light(
            this.scene.add
              .image(it.x, it.y - 17, glowTexture(this.scene))
              .setDisplaySize(64, 34)
              .setTint(0x4fd3ff)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setData('d0', -9e5 + it.y * 0.01 + 0.001)
              .setName('light'),
          ),
        );
    }
    this.perf.built++;
    this.perf.buildMs += performance.now() - t0;
    return { plan, gfx: g, imgs };
  }

  /** Zemin deseni dünya ızgarasına hizalı (bloklar arası dikiş yok). */
  private pattern(g: Phaser.GameObjects.Graphics, r: PlanRect, pattern: string, a: number, b: number) {
    if (r.w <= 0 || r.h <= 0) return;
    g.fillStyle(a).fillRect(r.x, r.y, r.w, r.h);
    const x1 = r.x + r.w,
      y1 = r.y + r.h,
      clip = (x: number, y: number, w: number, h: number) => {
        const X = Math.max(x, r.x),
          Y = Math.max(y, r.y),
          W = Math.min(x + w, x1) - X,
          H = Math.min(y + h, y1) - Y;
        if (W > 0 && H > 0) g.fillRect(X, Y, W, H);
      };
    if (pattern === 'parquet') {
      // tahta şeritler: 8'lik sıralar, dönüşümlü ton, sırayla kayan derzler
      const seam = mixCol(a, 0x000000, 0.3);
      for (let y = Math.floor(r.y / 8) * 8; y < y1; y += 8) {
        const row = y / 8;
        if (row & 1) {
          g.fillStyle(b);
          clip(r.x, y, r.w, 8);
        }
        g.fillStyle(seam);
        clip(r.x, y, r.w, 1);
        for (let x = Math.floor(r.x / 48) * 48 + mod48(row * 20); x < x1; x += 48) clip(x, y, 1, 8);
      }
      return;
    }
    const step = pattern === 'tile' ? T : 2 * T;
    g.fillStyle(b);
    for (let y = Math.floor(r.y / step) * step; y < y1; y += step)
      for (let x = Math.floor(r.x / step) * step; x < x1; x += step)
        if (((x / step + y / step) & 1) !== 0) clip(x, y, step, step);
    if (pattern === 'carpet') {
      // halı lifleri: karo başına bir açık, dörtte birinde bir koyu piksel
      const lt = mixCol(a, 0xffffff, 0.06),
        dk = mixCol(a, 0x000000, 0.18);
      for (let y = Math.floor(r.y / T) * T; y < y1; y += T)
        for (let x = Math.floor(r.x / T) * T; x < x1; x += T) {
          const h = tileHash(x / T, y / T);
          g.fillStyle(lt);
          clip(x + (h % 16), y + ((h >>> 4) % 16), 1, 1);
          if ((h & 96) === 96) {
            g.fillStyle(dk);
            clip(x + ((h >>> 8) % 16), y + ((h >>> 12) % 16), 1, 1);
          }
        }
    }
    // derz çizgileri: halıda 32'de bir, seramikte 16'da bir
    g.fillStyle(0x000000, pattern === 'tile' ? 0.28 : 0.22);
    for (let x = Math.ceil(r.x / step) * step; x < x1; x += step) g.fillRect(x, r.y, 1, r.h);
    for (let y = Math.ceil(r.y / step) * step; y < y1; y += step) g.fillRect(r.x, y, r.w, 1);
  }

  /** Zemin parçası (masa, tezgâh, asansör, raf, halı, yükseltilmiş taban…); renkler veriden. */
  private pad(g: Phaser.GameObjects.Graphics, p: PlanRect, style: string) {
    const st = FLOOR.styles[style];
    if (!st) return;
    const fill = col(st.fill),
      hi = col(st.hi),
      line = col(st.line),
      { x, y, w, h } = p;
    if (st.solid) g.fillStyle(0x000000, 0.25).fillRect(x + 1, y + h, w, 2); // düşen gölge
    g.fillStyle(fill).fillRect(x, y, w, h);
    switch (style) {
      case 'raised':
      case 'tile':
        g.fillStyle(line);
        for (let q = 0; q < w; q += 8) g.fillRect(x + q, y, 1, h);
        for (let q = 0; q < h; q += 8) g.fillRect(x, y + q, w, 1);
        return;
      case 'stairs':
        for (let q = 0; q < h; q += 8) {
          g.fillStyle(hi).fillRect(x, y + q, w, 2);
          g.fillStyle(line).fillRect(x, y + q + 6, w, 1);
        }
        return;
      case 'rug':
      case 'mat':
        g.lineStyle(1, line).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
        g.lineStyle(1, hi).strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
        return;
      case 'elevator':
        // çerçeve, iki kanat, orta derz, üstte kat göstergesi
        g.fillStyle(hi).fillRect(x + 3, y + 6, w - 6, h - 8);
        g.fillStyle(fill).fillRect(x + 5, y + 8, w / 2 - 6, h - 10);
        g.fillStyle(fill).fillRect(x + w / 2 + 1, y + 8, w / 2 - 6, h - 10);
        g.fillStyle(line).fillRect(x + w / 2 - 0.5, y + 8, 1, h - 10);
        g.fillStyle(0xe6b422).fillRect(x + w / 2 - 3, y + 2, 6, 2);
        break;
      case 'shelf':
        g.fillStyle(hi);
        if (w >= h) for (let q = 2; q < w - 2; q += 10) g.fillRect(x + q, y + 2, 6, h - 4);
        else for (let q = 2; q < h - 2; q += 10) g.fillRect(x + 2, y + q, w - 4, 6);
        break;
      case 'boxes':
        g.fillStyle(hi).fillRect(x, y, w, 2);
        g.fillStyle(line, 0.5).fillRect(x + w / 2 - 0.5, y, 1, h);
        break;
      default:
        g.fillStyle(hi).fillRect(x, y, w, 2); // masa / tezgâh üst ışığı (sol üst)
    }
    g.lineStyle(1, line).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  /** İnce duvar (koyu, üstte bir piksel ışık) ve cam bölme (açık camgöbeği, 24'te bir dikme); kapıda eşik. */
  private walls(g: Phaser.GameObjects.Graphics, plan: BlockPlan) {
    const W = FLOOR.walls;
    for (const w of plan.walls) {
      if (w.kind === 'glass') {
        g.fillStyle(col(W.glass.fill), W.glass.alpha).fillRect(w.x, w.y, w.w, w.h);
        g.fillStyle(col(W.glass.hi));
        if (w.w >= w.h) for (let q = 0; q <= w.w - 2; q += 24) g.fillRect(w.x + q, w.y, 2, w.h);
        else for (let q = 0; q <= w.h - 2; q += 24) g.fillRect(w.x, w.y + q, w.w, 2);
      } else {
        g.fillStyle(col(W.wall.fill)).fillRect(w.x, w.y, w.w, w.h);
        g.fillStyle(col(W.wall.hi));
        if (w.w >= w.h) g.fillRect(w.x, w.y + 1, w.w, 1);
        else g.fillRect(w.x + 1, w.y, 1, w.h);
      }
    }
    g.fillStyle(col(W.sill));
    const half = FLOOR.doorW / 2 - 1;
    for (const d of plan.doors) {
      if (!d.room) continue;
      if (d.dir === 'n' || d.dir === 's') g.fillRect(d.x - half, d.y - (d.dir === 's' ? 2 : 0), half * 2, 2);
      else g.fillRect(d.x - (d.dir === 'e' ? 2 : 0), d.y - half, 2, half * 2);
    }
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
    for (const b of this.blocks.values()) for (const m of b.imgs) if (m.name === 'light') this.light(m);
  }
}

const mod48 = (n: number) => ((n % 48) + 48) % 48;
