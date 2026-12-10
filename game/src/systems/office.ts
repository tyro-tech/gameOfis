import Phaser from 'phaser';
import { addOfficeArtTexture, drawOfficeArt, officeArtPixels } from '../art/office-art';
import { glowTexture } from '../ui/frames';
import { LABEL_FONT, labelFontReady, pixelLabelCanvas } from '../ui/pixel-label';
import {
  FLOOR,
  LOBBY,
  blockOf,
  col,
  doorIcon,
  nearestDoor,
  planBlock,
  type BlockPlan,
  type PlanRect,
} from './floor-plan';
import { spawnDist } from './spawn-ring';
import type { GateDoor, WaveDirector } from './waves';

/**
 * Ofis zemini ve dekoru (F6M kat planı): dünya 320 birimlik bloklar, her blok `floor-plan.ts planBlock` ile run
 * tohumundan (bölge tipi + el yapımı varyant + ayna; şablonlar `data/office-rooms.json`). IT şirketi, Ataşehir 24. kat
 * "Kartal Yuvası"; merkez blok her run asansör lobisi + resepsiyon + tabela.
 * Blok görüşe (+ MARGIN) girince bir kez kurulur, görüşten 2 × MARGIN uzaklaşınca silinir:
 * - oda zemini F6N karesinden döşenen tek TileSprite (karesi olmayan bölgede kodla desen), koridor + zemin parçası
 *   (halı, paspas, seramik, merdiven) + gölgeler Graphics;
 * - duvar/cam/kapı F6N `office` karesi (16'lık ızgara, kollar `floor-plan` hesaplar), eşyalar Image: anahtar
 *   veriden, önce `office` dokusu (alt orta çapa), yoksa `sp` atlası; ikisinde de yoksa atlanır.
 * Eskiden 96'lık hücre deseniydi ve kamera her 64 birimde bütün zemini yeniden çiziyordu.
 * Çarpışma yok (Cenk, F6M): herkes mobilyanın içinden geçer.
 */
const T = 16,
  MARGIN = 96;

/** Kartal Yuvası tabelasının dünya konumu (spawn'un sol üstü). */
export const SIGN = { x: -24, y: -46 };
const SIGN_KEY = 'fx_sign_label';

interface BlockView {
  plan: BlockPlan;
  /** zemin: koridor (+ karesiz bölgede oda deseni) */
  gfx: Phaser.GameObjects.Graphics;
  /** döşenen oda zemini (F6N karesi) */
  tile: Phaser.GameObjects.TileSprite | null;
  /** zemin parçaları + gölgeler */
  top: Phaser.GameObjects.Graphics;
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
const mod48 = (n: number) => ((n % 48) + 48) % 48;

export class Office {
  private blocks = new Map<string, BlockView>();
  /** çok kareli eşyalar (sunucu ışıkları, çay ocağı buharı): `anim` verisiyle döner */
  private anims: Phaser.GameObjects.Image[] = [];
  private key = '';
  /** kurulacak bloklar: görünür olan hemen, yalnız paydaki kare başına bir tane (telefonda takılma olmasın) */
  private pending: [number, number][] = [];
  /** fazla mesai karanlığı (GameScene.setOvertimeDark): monitör ışıkları karanlık katmanın üstüne çıkar */
  private night: { depth: number } | null = null;
  /** ölçüm (F6M rapor): kurulan blok sayısı ve toplam kurma süresi (ms) */
  readonly perf = { built: 0, buildMs: 0 };

  constructor(
    private scene: Phaser.Scene,
    private seed = 0,
  ) {
    addOfficeArtTexture(scene); // F6N `office` dokusu (duvar, kapı, asansör, bölge eşyaları, zemin)
    for (const z of [FLOOR.lobby, ...Object.values(FLOOR.zones)])
      if (z.floor.tile) this.floorTexture(z.floor.tile);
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
    if (this.pending.length) {
      const [a0, a1, b0, b1] = r(0);
      let budget = 1;
      this.pending = this.pending.filter(([i, j]) => {
        const id = `${i},${j}`;
        if (this.blocks.has(id)) return false;
        const seen = i >= a0 && i <= a1 && j >= b0 && j <= b1;
        if (!seen && budget <= 0) return true;
        if (!seen) budget--;
        this.blocks.set(id, this.build(i, j));
        return false;
      });
      this.anims = [...this.blocks.values()].flatMap((b) => b.imgs).filter((m) => m.getData('k'));
    }
    const f = Math.floor(time / 400);
    this.anims.forEach((m, n) => {
      const k = m.getData('k') as string;
      m.setFrame(`${k}_${(f + n) % FLOOR.anim[k]}`);
    });
  }

  /**
   * Grup uyarısını (E2) gerçek kapıya bağlar: kapının sanal doğuş noktasına (oyuncu + kapı açısı × doğuş halkası,
   * `waves-fx` ile aynı) `doorSnap` içindeki en yakın kat kapısı; kapı o noktadan çok uzaklaşmadıkça aynı kalır
   * (rozet titremesin). Kapı yoksa null (sanal kapı). Doğuşun kendisi henüz halkada (sonraki kart kapıya taşır).
   */
  bindWaves(wv: WaveDirector, hero: () => { x: number; y: number } | null | undefined) {
    const stick = new Map<number, GateDoor>(),
      snap = FLOOR.doorSnap;
    wv.door = (gate) => {
      const p = hero(),
        cam = this.scene.cameras?.main,
        a = wv.gates[gate];
      if (!p || !cam || !(cam.zoom > 0) || a === undefined) return null;
      const R = spawnDist(cam.width / cam.zoom, cam.height / cam.zoom, a),
        x = p.x + Math.cos(a) * R,
        y = p.y + Math.sin(a) * R,
        old = stick.get(gate);
      if (old && Math.hypot(old.x - x, old.y - y) <= snap * 1.5) return old;
      const d = nearestDoor(x, y, this.seed, snap),
        out = d ? { x: d.x, y: d.y, zone: doorIcon(d.kind) } : null;
      if (out) stick.set(gate, out);
      else stick.delete(gate);
      return out;
    };
  }

  /** Kurulu blokların planı (sonraki kart: kapı noktaları → doğuş kaynağı). */
  plans(): BlockPlan[] {
    return [...this.blocks.values()].map((b) => b.plan);
  }
  /** Ölçüm: kurulu blok, nesne (Image + Graphics + TileSprite) ve Graphics komut sayısı. */
  stats() {
    let objects = 0,
      cmds = 0;
    for (const b of this.blocks.values()) {
      objects += b.imgs.length + 2 + (b.tile ? 1 : 0);
      for (const g of [b.gfx, b.top])
        cmds += (g as unknown as { commandBuffer: unknown[] }).commandBuffer.length;
    }
    return { blocks: this.blocks.size, objects, cmds, ...this.perf };
  }

  private sync([i0, i1, j0, j1]: number[], [k0, k1, l0, l1]: number[]) {
    this.pending = [];
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) if (!this.blocks.has(`${i},${j}`)) this.pending.push([i, j]);
    for (const [id, b] of this.blocks)
      if (b.plan.bi < k0 || b.plan.bi > k1 || b.plan.bj < l0 || b.plan.bj > l1) {
        b.gfx.destroy();
        b.top.destroy();
        b.tile?.destroy();
        b.imgs.forEach((m) => m.destroy());
        this.blocks.delete(id);
      }
    this.anims = [...this.blocks.values()].flatMap((b) => b.imgs).filter((m) => m.getData('k'));
  }

  private build(bi: number, bj: number): BlockView {
    const t0 = performance.now();
    const plan = planBlock(bi, bj, this.seed),
      scene = this.scene,
      g = scene.add.graphics().setDepth(-1e6);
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
    const tileKey = plan.floor.tile ? this.floorTexture(plan.floor.tile) : null;
    const tile = tileKey
      ? scene.add
          .tileSprite(Rm.x, Rm.y, Rm.w, Rm.h, tileKey)
          .setOrigin(0, 0)
          .setDepth(-1e6 + 1)
      : null;
    if (!tile) this.pattern(g, Rm, plan.floor.pattern, col(plan.floor.a), col(plan.floor.b));
    // halı, paspas, seramik, merdiven ve gölgeler: döşeme karesinin üstünde ayrı Graphics
    const top = scene.add.graphics().setDepth(-1e6 + 2);
    for (const p of plan.pads) this.pad(top, p, p.style);
    const sp = scene.textures.get('sp'),
      of = scene.textures.get('office'),
      src = (k: string) => (of.has(`${k}_0`) ? 'office' : sp.has(`${k}_0`) ? 'sp' : null);
    top.fillStyle(0x000000, 0.25);
    for (const it of plan.items) {
      const s = src(it.key);
      if (!s) continue;
      const f = scene.textures.getFrame(s, `${it.key}_0`);
      top.fillEllipse(it.x, it.y + f.height / 2 - 1, f.width * 0.9, 4);
    }
    if (plan.zone === LOBBY) top.fillEllipse(SIGN.x, SIGN.y + 10, 36, 4);

    const imgs: Phaser.GameObjects.Image[] = [];
    // duvar / cam / kapı (F6N): 16'lık hücre, kare 16×22 sol üstten, derinlik hücre alt kenarı
    for (const w of plan.walls)
      if (of.has(w.key))
        imgs.push(
          scene.add
            .image(w.x, w.y, 'office', w.key)
            .setOrigin(0, 0)
            .setDepth(-9e5 + (w.y + w.h) * 0.01),
        );
    for (const it of plan.items) {
      const s = src(it.key);
      if (!s) continue; // anahtar iki dokuda da yok: sessizce atla (Artist aynı adla ekleyince görünür)
      const m = scene.add.image(it.x, it.y, s, `${it.key}_0`);
      // `office` eşyaları alt orta çapalı (F6N kuralı): veri merkez verir, ayak = merkez + yarım boy
      if (s === 'office') m.setOrigin(0.5, 1).setY(it.y + m.height / 2);
      m.setDepth(-9e5 + it.y * 0.01);
      if ((FLOOR.anim[it.key] ?? 1) > 1) m.setData('k', it.key);
      imgs.push(m);
      // ışık (G4, Katana Zero yaklaşımı): masadaki monitörlerin yumuşak mavi parıltısı, additive; masayla
      // birlikte kurulur/silinir. Tek doku, shader yok.
      const gy = FLOOR.glow[it.key];
      if (gy !== undefined)
        imgs.push(
          this.light(
            scene.add
              .image(it.x, it.y + gy, glowTexture(scene))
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
    return { plan, gfx: g, tile, top, imgs };
  }

  /** F6N zemin karesinden döşenebilir tek doku (TileSprite kendi dokusuyla döşer, atlas karesiyle değil). */
  private floorTexture(tile: string): string | null {
    const key = `ofl_${tile}`;
    if (this.scene.textures.exists(key)) return key;
    const px = officeArtPixels(`${tile}_0`);
    if (!px) return null;
    const cv = document.createElement('canvas');
    cv.width = px.w;
    cv.height = px.h;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    drawOfficeArt(g, `${tile}_0`, 0, 0);
    this.scene.textures.addCanvas(key, cv)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    return key;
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

  /** Zemin parçası (halı, paspas, seramik, merdiven); renkler veriden. Katı eşyalar F6N karesi. */
  private pad(g: Phaser.GameObjects.Graphics, p: PlanRect, style: string) {
    const st = FLOOR.styles[style];
    if (!st) return;
    const fill = col(st.fill),
      hi = col(st.hi),
      line = col(st.line),
      { x, y, w, h } = p;
    g.fillStyle(fill).fillRect(x, y, w, h);
    if (style === 'tile') {
      g.fillStyle(line);
      for (let q = 0; q < w; q += 8) g.fillRect(x + q, y, 1, h);
      for (let q = 0; q < h; q += 8) g.fillRect(x, y + q, w, 1);
    } else if (style === 'stairs') {
      for (let q = 0; q < h; q += 8) {
        g.fillStyle(hi).fillRect(x, y + q, w, 2);
        g.fillStyle(line).fillRect(x, y + q + 6, w, 1);
      }
    } else {
      g.lineStyle(1, line).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      g.lineStyle(1, hi).strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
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
