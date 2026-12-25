import Phaser from 'phaser';
import { addOfficeArtTexture, drawOfficeArt, officeArtPixels, officeArtSheet } from '../art/office-art';
import { PK } from '../art/block-floor';
import { paintOf } from '../art/venue-paint';
import { glowTexture } from '../ui/frames';
import { LABEL_FONT, labelFontReady, pixelLabelCanvas } from '../ui/pixel-label';
import {
  FLOOR,
  LOBBY,
  blockOf,
  col,
  corridorOf,
  decorOf,
  doorCells,
  lobbyFloorOf,
  mapOf,
  openKey,
  shutKey,
  planBlock,
  solidItems,
  type BlockPlan,
  type PlanRect,
} from './floor-plan';
import type { GateDoor } from './waves';
import { blockSeen } from './render-perf';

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
 * Mobilya çarpışmasız (Cenk, F6M): herkes eşyanın içinden geçer. Duvar/cam yalnız oyuncuyu durdurur (E6, `walls.ts`);
 * kareler zemin katmanında kalır (−9e5), kişi, balon ve yazılar hep üstte.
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
  /** duvardaki kapı kareleri, hücre sol üstü `x,y` → Image (F6S: grup çıkarken `_1` açık kare) */
  doors: Map<string, Phaser.GameObjects.Image>;
  /** görüş ayıklaması (perf, 2026-12-18): blok şu an çiziliyor mu */
  shown: boolean;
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
  /** F6S: şu an açık çizilen kapı kareleri */
  private opened = new Set<Phaser.GameObjects.Image>();
  /** kapı kuralı: kapalı karesi (`_2`) çizilen kapılar */
  private closed = new Set<Phaser.GameObjects.Image>();
  /** ölçüm (F6M rapor): kurulan blok sayısı ve toplam kurma süresi (ms) */
  readonly perf = { built: 0, buildMs: 0 };

  constructor(
    private scene: Phaser.Scene,
    private seed = 0,
    /** kat planı profili (`office-rooms.json maps`; Mülakat modern kat), yoksa bugünkü plan */
    private map: string | null = null,
  ) {
    addOfficeArtTexture(scene); // F6N `office` dokusu (duvar, kapı, asansör, bölge eşyaları, zemin)
    for (const f of [
      lobbyFloorOf(map),
      ...Object.values(FLOOR.zones).map((z) => z.floor),
      ...Object.values(mapOf(map)?.zones ?? {}).map((z) => z.floor),
    ])
      if (f.tile) this.floorTexture(f.tile);
    const m = mapOf(map),
      art = paintOf(m);
    if (art) this.addMapArt(art.frames);
    if (m?.sign) {
      // haritanın kendi tabelası (yalnız kat numarası, yazısız)
      scene.add.image(SIGN.x, SIGN.y, 'office', `${m.sign}_0`).setDepth(-9e5);
      return;
    }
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

  /** `open`: grup çıkan oda kapıları (F6S, `waves-fx openDoors`); o kapıların karesi açık (`_1`) çizilir. `shut`: bütün oda kapıları kapalı (`_2`). */
  update(time: number, open: GateDoor[] | null = null, shut = false) {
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
    this.cull(v);
    this.openDoors(shut ? null : open);
    this.shutDoors(shut);
    const f = Math.floor(time / 400);
    this.anims.forEach((m, n) => {
      const k = m.getData('k') as string;
      m.setFrame(`${k}_${(f + n) % FLOOR.anim[k]}`);
    });
  }

  /**
   * Açık kapı karesi (F6S, F6N `door_*_1`): grup çıkan kapının duvar hücreleri (E6b: ağız boyunca span hücre, kapı
   * noktası ağzın dış kenar ortası) açık kareye geçer, liste dışına düşen kapanır. Karesi olmayan kapı (işaretli
   * kaynak) atlanır. Yalnız çizim.
   */
  private openDoors(open: GateDoor[] | null) {
    if (!open?.length && !this.opened.size) return;
    const want = new Set<Phaser.GameObjects.Image>();
    for (const d of open ?? []) {
      const b = this.blocks.get(`${blockOf(d.x)},${blockOf(d.y)}`);
      if (!b) continue;
      for (const c of doorCells(b.plan, d.x, d.y)) {
        const m = b.doors.get(`${c.x},${c.y}`);
        if (m) want.add(m);
      }
    }
    for (const m of this.opened)
      if (!want.has(m)) {
        if (m.active) m.setFrame(m.getData('door'));
        this.opened.delete(m);
      }
    for (const m of want)
      if (!this.opened.has(m)) {
        const k = openKey(m.getData('door') as string);
        if (m.texture.has(k)) m.setFrame(k);
        this.opened.add(m);
      }
  }

  /** Kapı kuralı (`WallGrid.shut`): kapalıyken görünen bütün kapılar `_2` karesinde, açılınca eski kareye. Yalnız çizim. */
  private shutDoors(on: boolean) {
    if (!on) {
      for (const m of this.closed) if (m.active && !this.opened.has(m)) m.setFrame(m.getData('door'));
      this.closed.clear();
      return;
    }
    for (const b of this.blocks.values())
      for (const m of b.doors.values()) {
        if (this.closed.has(m)) continue;
        const k = shutKey(m.getData('door') as string);
        if (m.texture.has(k)) m.setFrame(k);
        this.closed.add(m);
      }
  }

  /**
   * Görüş ayıklaması (docs/engineering/2026-12-18-survivor-density-perf.md): Phaser Graphics kamera dışında da her
   * karede komut tamponunu baştan işler (kat zemini blok başına ~4,7 bin komut); payda tutulan ama görünmeyen bloğun
   * Graphics, döşeme ve görüntüleri çizilmez. Yalnız çizim: blok kurma/silme, kapı ve animasyon aynı.
   */
  private cull(v: Phaser.Geom.Rectangle) {
    for (const b of this.blocks.values()) {
      const on = blockSeen(b.plan.block, v);
      if (on === b.shown) continue;
      b.shown = on;
      b.gfx.setVisible(on);
      b.top.setVisible(on);
      b.tile?.setVisible(on);
      for (const m of b.imgs) m.setVisible(on);
    }
  }

  /** Kurulu blokların planı (test ve ölçüm). */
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
        b.imgs.forEach((m) => {
          this.opened.delete(m);
          this.closed.delete(m);
          m.destroy();
        });
        this.blocks.delete(id);
      }
    this.anims = [...this.blocks.values()].flatMap((b) => b.imgs).filter((m) => m.getData('k'));
  }

  private build(bi: number, bj: number): BlockView {
    const t0 = performance.now();
    const plan = planBlock(bi, bj, this.seed, this.map),
      scene = this.scene,
      g = scene.add.graphics().setDepth(-1e6);
    // zemin: koridor şeritleri + oda (bölge tonu); `paint` haritasında hepsi tek blok resmi
    const B = plan.block,
      Rm = plan.room,
      c = Rm.x - B.x,
      art = paintOf(mapOf(this.map)),
      paint = art ? this.paintTexture(plan) : null;
    for (const r of [
      { x: B.x, y: B.y, w: B.w, h: c },
      { x: B.x, y: Rm.y + Rm.h, w: B.w, h: c },
      { x: B.x, y: Rm.y, w: c, h: Rm.h },
      { x: Rm.x + Rm.w, y: Rm.y, w: c, h: Rm.h },
    ]) {
      if (paint) break;
      const cr = corridorOf(this.map); // harita koridoru (modern kat), yoksa classic
      this.pattern(g, r, cr.pattern, col(cr.a), col(cr.b));
    }
    const tileKey = !paint && plan.floor.tile ? this.floorTexture(plan.floor.tile) : null;
    const tile = tileKey
      ? scene.add
          .tileSprite(Rm.x, Rm.y, Rm.w, Rm.h, tileKey)
          .setOrigin(0, 0)
          .setDepth(-1e6 + 1)
      : null;
    if (!tile && !paint) this.pattern(g, Rm, plan.floor.pattern, col(plan.floor.a), col(plan.floor.b));
    // halı, paspas, seramik, merdiven ve gölgeler: döşeme karesinin üstünde ayrı Graphics
    const top = scene.add.graphics().setDepth(-1e6 + 2);
    if (!paint) for (const p of plan.pads) this.pad(top, p, p.style);
    const sp = scene.textures.get('sp'),
      of = scene.textures.get('office'),
      src = (k: string) => (of.has(`${k}_0`) ? 'office' : sp.has(`${k}_0`) ? 'sp' : null);
    top.fillStyle(0x000000, 0.25);
    for (const it of plan.items) {
      const s = src(it.key);
      if (!s || decorOf(it.key, this.map)) continue; // süs gölgesiz (modern kat; classic'te süs yok)
      if (paint) continue; // blok resmi katı eşyanın gölgesini kendi boyar
      const f = scene.textures.getFrame(s, `${it.key}_0`);
      top.fillEllipse(it.x, it.y + f.height / 2 - 1, f.width * 0.9, 4);
    }
    if (plan.zone === LOBBY) top.fillEllipse(SIGN.x, SIGN.y + 10, 36, 4);

    const imgs: Phaser.GameObjects.Image[] = paint
        ? [scene.add.image(B.x, B.y, paint).setOrigin(0, 0).setDepth(-1e6)]
        : [],
      doors = new Map<string, Phaser.GameObjects.Image>();
    // blok kodu: resim varyant başına ortak, kod blok koordinatından; harf kareleri zeminin hemen üstünde
    if (art?.spots)
      for (const p of plan.pads)
        if (p.style === 'spot')
          for (const c of art.spots(p))
            imgs.push(
              scene.add
                .image(c.x, c.y, 'office', c.key)
                .setOrigin(0, 0)
                .setDepth(-1e6 + 1),
            );
    // duvar / cam / kapı (F6N): 16'lık hücre, kare 16×22 sol üstten, derinlik hücre alt kenarı
    for (const w of plan.walls)
      if (of.has(w.key)) {
        const m = scene.add
          .image(w.x, w.y, 'office', w.key)
          .setOrigin(0, 0)
          .setDepth(-9e5 + (w.y + w.h) * 0.01);
        imgs.push(m);
        if (w.door) doors.set(`${w.x},${w.y}`, m.setData('door', w.key));
      }
    for (const it of plan.items) {
      const s = src(it.key);
      if (!s) continue; // anahtar iki dokuda da yok: sessizce atla (Artist aynı adla ekleyince görünür)
      const m = scene.add.image(it.x, it.y, s, `${it.key}_0`);
      // `office` eşyaları alt orta çapalı (F6N kuralı): veri merkez verir, ayak = merkez + yarım boy
      if (s === 'office') m.setOrigin(0.5, 1).setY(it.y + m.height / 2);
      m.setDepth(-9e5 + it.y * 0.01);
      const dc = decorOf(it.key, this.map);
      if (dc) m.setAlpha(dc.alpha).setTint(dc.tint); // süs: soluk ve koyu, etkileşimli sanılmasın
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
    return { plan, gfx: g, tile, top, imgs, doors, shown: true };
  }

  /**
   * Mekân karelerini `office` dokusuna ikinci kaynak olarak ekler (kare aramaları `office` üstünden sürer). Yalnız o
   * haritada: başka katta doku ve açılış maliyeti aynı kalır.
   */
  private addMapArt(names: string[]) {
    const t = this.scene.textures.get('office');
    if (t.has(names[0])) return;
    const s = officeArtSheet(document, 256, names),
      src = new Phaser.Textures.TextureSource(t, s.canvas, s.canvas.width, s.canvas.height);
    src.setFilter(Phaser.Textures.FilterMode.NEAREST);
    const i = t.source.push(src) - 1;
    for (const f of s.frames) t.add(f.name, i, f.x, f.y, f.w, f.h);
  }

  /** Blok resmi (`paint` haritası): varyant × ayna başına bir doku, ilk görüldüğünde boyanır, sahneler arası kalır. */
  private paintTexture(plan: BlockPlan): string {
    const key = `pfl_${this.map}_${plan.variant}_${plan.mirror ? 1 : 0}`, // varyant adı mekânlar arasında ortak (lobby)
      tx = this.scene.textures;
    if (tx.exists(key)) return key;
    const rel = <R extends PlanRect>(r: R): R => ({ ...r, x: r.x - plan.block.x, y: r.y - plan.block.y }),
      cv = document.createElement('canvas');
    cv.width = cv.height = PK;
    const px = paintOf(mapOf(this.map))!.floor(
      plan.pads.map(rel),
      solidItems(plan, this.map).map(rel),
      plan.mirror,
    );
    cv.getContext('2d')!.putImageData(new ImageData(px as Uint8ClampedArray<ArrayBuffer>, PK, PK), 0, 0);
    tx.addCanvas(key, cv)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    return key;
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
