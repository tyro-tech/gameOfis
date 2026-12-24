/**
 * PixelLab pilot efektleri (T3, Cenk 2026-12-13 "Evet, bağlansın"): 12 yatay şerit PNG (`src/assets/vfx/*.png`, 1×,
 * palete oturtulmuş, yarı saydamlık yok) Boot'ta tek `pxfx` dokusunda birleşir; kare adı `<efekt>_<i>`.
 * Ölçüler ve çapalar pilot `manifest.json`'dan (docs/generated/pixellab-pilot/final, gitignore) buraya kopyalandı;
 * dosya ↔ tablo tutarlılığı `pxfx.test.ts`'te (PNG başlığından genişlik = frameW × frames).
 *
 * Neden ayrı PNG + çalışma anında birleştirme: kareler büyük (post_hit 61×80×8), vfx-art string kalıbına çevirmek
 * okunmaz bir dosya üretir; `public/assets/sprites.*` yalnız export/artist atlası. Tek doku = havuzlu Image'lar tek
 * batch'te (VfxImgPool), filter/shader yok.
 *
 * Saf kısım (tablo, kare/süre, ölçek) Phaser'sız; `loadPxfx`/`buildPxfx` yalnız BootScene'de.
 */

export interface PxfxDef {
  /** dosya adı (kebab-case, `src/assets/vfx/`) */
  file: string;
  w: number;
  h: number;
  frames: number;
  fps: number;
  /** çapa pikseli (karenin içinde): efektin dünyadaki noktası */
  ax: number;
  ay: number;
  loop: boolean;
  /** efektin kendi halkasının yarıçapı (px, 1×; bilgi: efekt hep ×1 çizilir, alana göre büyütülmez) */
  ring?: number;
  /** boss sprite'ına bağlı parça: boss ölçeğinde (`fxUp`) çizilir; yoksa dünya ölçeği ×1 */
  boss?: boolean;
}

export const PXFX = {
  latte_proj: { file: 'latte-proj.png', w: 11, h: 11, frames: 4, fps: 12, ax: 5, ay: 5, loop: true },
  venti_proj: { file: 'venti-proj.png', w: 15, h: 15, frames: 4, fps: 12, ax: 7, ay: 7, loop: true },
  latte_hit: {
    file: 'latte-hit.png',
    w: 38,
    h: 35,
    frames: 8,
    fps: 12,
    ax: 19,
    ay: 11,
    loop: false,
    ring: 16,
  },
  venti_hit: {
    file: 'venti-hit.png',
    w: 66,
    h: 41,
    frames: 8,
    fps: 12,
    ax: 33,
    ay: 17,
    loop: false,
    ring: 30,
  },
  post_proj: { file: 'post-proj.png', w: 16, h: 14, frames: 1, fps: 1, ax: 8, ay: 14, loop: true },
  post_hit: { file: 'post-hit.png', w: 61, h: 80, frames: 8, fps: 12, ax: 29, ay: 34, loop: false, ring: 22 },
  viral_split: {
    file: 'viral-split.png',
    w: 68,
    h: 80,
    frames: 7,
    fps: 12,
    ax: 34,
    ay: 34,
    loop: false,
    ring: 22,
  },
  viral_card_mini: { file: 'viral-card-mini.png', w: 9, h: 8, frames: 1, fps: 1, ax: 4, ay: 4, loop: true },
  death_poof: { file: 'death-poof.png', w: 39, h: 34, frames: 6, fps: 16, ax: 20, ay: 32, loop: false },
  death_pixels: { file: 'death-pixels.png', w: 41, h: 37, frames: 6, fps: 16, ax: 14, ay: 35, loop: false },
  gm_mail_proj: { file: 'gm-mail-proj.png', w: 27, h: 27, frames: 4, fps: 8, ax: 13, ay: 13, loop: true },
  gm_tell: { file: 'gm-tell.png', w: 64, h: 68, frames: 6, fps: 10, ax: 28, ay: 68, loop: false },
  // T8b boss saldırıları (PixelLab dalga 2; game/tools/pxfx-boss-prep.mjs rötuşlar). `boss`: boss ölçeğinde (fxUp)
  lead_tell: { file: 'lead-tell.png', w: 72, h: 52, frames: 6, fps: 10, ax: 36, ay: 26, loop: false },
  lead_tell_kuyruk: {
    file: 'lead-tell-kuyruk.png',
    w: 72,
    h: 52,
    frames: 6,
    fps: 10,
    ax: 36,
    ay: 26,
    loop: false,
  },
  lead_tell_can: { file: 'lead-tell-can.png', w: 72, h: 52, frames: 6, fps: 10, ax: 36, ay: 26, loop: false },
  lead_tell_bedo: {
    file: 'lead-tell-bedo.png',
    w: 72,
    h: 52,
    frames: 6,
    fps: 10,
    ax: 36,
    ay: 26,
    loop: false,
  },
  lead_tell_gm: { file: 'lead-tell-gm.png', w: 72, h: 52, frames: 6, fps: 10, ax: 36, ay: 26, loop: false },
  lead_tell_m55: { file: 'lead-tell-m55.png', w: 72, h: 52, frames: 6, fps: 10, ax: 36, ay: 26, loop: false },
  boss_hit: { file: 'boss-hit.png', w: 25, h: 23, frames: 6, fps: 16, ax: 12, ay: 12, loop: false },
  can_grade_proj: { file: 'can-grade-proj.png', w: 12, h: 13, frames: 4, fps: 12, ax: 6, ay: 6, loop: true },
  can_grades_tell: {
    file: 'can-grades-tell.png',
    w: 15,
    h: 15,
    frames: 6,
    fps: 10,
    ax: 7,
    ay: 7,
    loop: false,
    boss: true,
  },
  can_grade_hit: {
    file: 'can-grade-hit.png',
    w: 40,
    h: 36,
    frames: 13,
    fps: 16,
    ax: 20,
    ay: 17,
    loop: false,
  },
  can_band_tell: { file: 'can-band-tell.png', w: 40, h: 16, frames: 8, fps: 12, ax: 20, ay: 0, loop: true },
  can_band_hit: { file: 'can-band-hit.png', w: 46, h: 76, frames: 13, fps: 14, ax: 23, ay: 65, loop: false },
  summon_mark_gold: {
    file: 'summon-mark-gold.png',
    w: 28,
    h: 33,
    frames: 9,
    fps: 11,
    ax: 14,
    ay: 25,
    loop: false,
  },
  summon_mark_orange: {
    file: 'summon-mark-orange.png',
    w: 28,
    h: 33,
    frames: 9,
    fps: 11,
    ax: 14,
    ay: 25,
    loop: false,
  },
  summon_mark_cyan: {
    file: 'summon-mark-cyan.png',
    w: 28,
    h: 33,
    frames: 9,
    fps: 11,
    ax: 14,
    ay: 25,
    loop: false,
  },
  m55_rush_tell: { file: 'm55-rush-tell.png', w: 76, h: 56, frames: 9, fps: 10, ax: 38, ay: 28, loop: false },
  m55_rush_hit: { file: 'm55-rush-hit.png', w: 76, h: 56, frames: 8, fps: 14, ax: 38, ay: 28, loop: false },
  kuyruk_portion_tell: {
    file: 'kuyruk-portion-tell.png',
    w: 44,
    h: 84,
    frames: 8,
    fps: 10,
    ax: 22,
    ay: 70,
    loop: false,
  },
  kuyruk_portion_hit: {
    file: 'kuyruk-portion-hit.png',
    w: 36,
    h: 44,
    frames: 12,
    fps: 14,
    ax: 18,
    ay: 28,
    loop: false,
  },
  kuyruk_ladle_swing: {
    file: 'kuyruk-ladle-swing.png',
    w: 56,
    h: 52,
    frames: 9,
    fps: 16,
    ax: 25,
    ay: 31,
    loop: false,
  },
  kuyruk_tray_proj: {
    file: 'kuyruk-tray-proj.png',
    w: 16,
    h: 10,
    frames: 4,
    fps: 12,
    ax: 8,
    ay: 5,
    loop: true,
  },
  kuyruk_tray_hit: {
    file: 'kuyruk-tray-hit.png',
    w: 31,
    h: 26,
    frames: 7,
    fps: 16,
    ax: 11,
    ay: 12,
    loop: false,
  },
  bedo_prompt_proj: {
    file: 'bedo-prompt-proj.png',
    w: 14,
    h: 12,
    frames: 4,
    fps: 8,
    ax: 6,
    ay: 5,
    loop: true,
  },
  bedo_prompt_hit: {
    file: 'bedo-prompt-hit.png',
    w: 30,
    h: 22,
    frames: 10,
    fps: 18,
    ax: 12,
    ay: 9,
    loop: false,
  },
  bedo_ring_tell: {
    file: 'bedo-ring-tell.png',
    w: 60,
    h: 60,
    frames: 6,
    fps: 10,
    ax: 30,
    ay: 30,
    loop: false,
  },
  gm_ring_tell: { file: 'gm-ring-tell.png', w: 60, h: 60, frames: 6, fps: 10, ax: 30, ay: 30, loop: false },
  gm_ring_proj: { file: 'gm-ring-proj.png', w: 11, h: 9, frames: 2, fps: 6, ax: 5, ay: 4, loop: true },
  gm_dash_tell: { file: 'gm-dash-tell.png', w: 13, h: 13, frames: 8, fps: 1, ax: 6, ay: 6, loop: false },
  gm_dash_ghost: {
    file: 'gm-dash-ghost.png',
    w: 56,
    h: 56,
    frames: 3,
    fps: 12,
    ax: 28,
    ay: 53,
    loop: false,
    boss: true,
  },
  gm_dash_hit: { file: 'gm-dash-hit.png', w: 25, h: 23, frames: 10, fps: 16, ax: 12, ay: 12, loop: false },
  // T9b kahraman silahları (PixelLab dalga 2 + el çizimi; game/tools/pxfx-hero-prep.mjs). Hepsi dünya ölçeği ×1
  faks_ring_l1: {
    file: 'faks-ring-l1.png',
    w: 94,
    h: 78,
    frames: 7,
    fps: 24,
    ax: 47,
    ay: 39,
    loop: false,
    ring: 40,
  },
  faks_ring_l2: {
    file: 'faks-ring-l2.png',
    w: 110,
    h: 91,
    frames: 7,
    fps: 24,
    ax: 55,
    ay: 45,
    loop: false,
    ring: 48,
  },
  faks_ring_l3: {
    file: 'faks-ring-l3.png',
    w: 130,
    h: 107,
    frames: 7,
    fps: 24,
    ax: 65,
    ay: 53,
    loop: false,
    ring: 58,
  },
  telgraf_ring: {
    file: 'telgraf-ring.png',
    w: 162,
    h: 132,
    frames: 7,
    fps: 24,
    ax: 81,
    ay: 66,
    loop: false,
    ring: 74,
  },
  faks_hit: { file: 'faks-hit.png', w: 13, h: 13, frames: 4, fps: 20, ax: 6, ay: 6, loop: false },
  telgraf_hit: { file: 'telgraf-hit.png', w: 13, h: 13, frames: 4, fps: 20, ax: 6, ay: 6, loop: false },
  legacy_pool: {
    file: 'legacy-pool.png',
    w: 62,
    h: 46,
    frames: 8,
    fps: 8,
    ax: 31,
    ay: 23,
    loop: false,
    ring: 28,
  },
  monolit_pool: {
    file: 'monolit-pool.png',
    w: 82,
    h: 92,
    frames: 8,
    fps: 8,
    ax: 41,
    ay: 62,
    loop: false,
    ring: 38,
  },
  legacy_hit: { file: 'legacy-hit.png', w: 13, h: 13, frames: 4, fps: 20, ax: 6, ay: 6, loop: false },
  kv_proj: { file: 'kv-proj.png', w: 15, h: 11, frames: 4, fps: 16, ax: 7, ay: 5, loop: true },
  altinkv_proj: { file: 'altinkv-proj.png', w: 15, h: 11, frames: 4, fps: 16, ax: 7, ay: 5, loop: true },
  altinkv_spark: { file: 'altinkv-spark.png', w: 7, h: 7, frames: 3, fps: 15, ax: 3, ay: 3, loop: false },
  kv_hit: { file: 'kv-hit.png', w: 15, h: 13, frames: 4, fps: 20, ax: 7, ay: 6, loop: false },
  altinkv_hit: { file: 'altinkv-hit.png', w: 15, h: 13, frames: 4, fps: 20, ax: 7, ay: 6, loop: false },
  hbub_proj: { file: 'hbub-proj.png', w: 17, h: 14, frames: 3, fps: 6, ax: 8, ay: 6, loop: true },
  hallettik_proj: { file: 'hallettik-proj.png', w: 21, h: 17, frames: 2, fps: 6, ax: 10, ay: 7, loop: true },
  hbub_pop: { file: 'hbub-pop.png', w: 62, h: 56, frames: 7, fps: 20, ax: 31, ay: 30, loop: false, ring: 26 },
  hallettik_pop: {
    file: 'hallettik-pop.png',
    w: 74,
    h: 65,
    frames: 7,
    fps: 20,
    ax: 37,
    ay: 34,
    loop: false,
    ring: 32,
  },
  tepsi_cay: { file: 'tepsi-cay.png', w: 11, h: 17, frames: 3, fps: 8, ax: 5, ay: 9, loop: true },
  cayocagi_tray: { file: 'cayocagi-tray.png', w: 15, h: 17, frames: 3, fps: 8, ax: 7, ay: 10, loop: true },
  tepsi_trail: { file: 'tepsi-trail.png', w: 4, h: 4, frames: 1, fps: 1, ax: 1, ay: 1, loop: false },
  lodos_gust: { file: 'lodos-gust.png', w: 136, h: 64, frames: 10, fps: 24, ax: 8, ay: 32, loop: false },
  poyraz_gust: { file: 'poyraz-gust.png', w: 172, h: 80, frames: 10, fps: 24, ax: 8, ay: 40, loop: false },
  // kısa boylar (tools/gust-trim.mjs; seçim `gustPx`)
  lodos_gust_52: { file: 'lodos-gust-52.png', w: 52, h: 64, frames: 10, fps: 24, ax: 8, ay: 32, loop: false },
  lodos_gust_76: { file: 'lodos-gust-76.png', w: 76, h: 64, frames: 10, fps: 24, ax: 8, ay: 32, loop: false },
  lodos_gust_92: { file: 'lodos-gust-92.png', w: 92, h: 64, frames: 10, fps: 24, ax: 8, ay: 32, loop: false },
  lodos_gust_110: {
    file: 'lodos-gust-110.png',
    w: 110,
    h: 64,
    frames: 10,
    fps: 24,
    ax: 8,
    ay: 32,
    loop: false,
  },
  lodos_gust_124: {
    file: 'lodos-gust-124.png',
    w: 124,
    h: 64,
    frames: 10,
    fps: 24,
    ax: 8,
    ay: 32,
    loop: false,
  },
  poyraz_gust_100: {
    file: 'poyraz-gust-100.png',
    w: 100,
    h: 80,
    frames: 10,
    fps: 24,
    ax: 8,
    ay: 40,
    loop: false,
  },
  poyraz_gust_146: {
    file: 'poyraz-gust-146.png',
    w: 146,
    h: 80,
    frames: 10,
    fps: 24,
    ax: 8,
    ay: 40,
    loop: false,
  },
  poyraz_gust_160: {
    file: 'poyraz-gust-160.png',
    w: 160,
    h: 80,
    frames: 10,
    fps: 24,
    ax: 8,
    ay: 40,
    loop: false,
  },
  lodos_hit: { file: 'lodos-hit.png', w: 32, h: 26, frames: 7, fps: 20, ax: 10, ay: 14, loop: false },
  poyraz_hit: { file: 'poyraz-hit.png', w: 32, h: 30, frames: 7, fps: 20, ax: 14, ay: 15, loop: false },
  cay_splash: { file: 'cay-splash.png', w: 28, h: 26, frames: 5, fps: 20, ax: 14, ay: 16, loop: false },
} satisfies Record<string, PxfxDef>;

export type PxfxName = keyof typeof PXFX;
export const PXFX_NAMES = Object.keys(PXFX) as PxfxName[];
/** Doku anahtarı (tek doku, bütün kareler). */
export const PXFX_TEX = 'pxfx';

/** Tanım (geniş tip: `ring` isteğe bağlı). */
export const pxDef = (n: PxfxName): PxfxDef => PXFX[n];
const def = pxDef;

/** Kare adı `<efekt>_<i>`. */
export const pxFrame = (n: PxfxName, i: number) => `${n}_${i}`;
/** Bütün kare adları (dokuda olmalı). */
export const PXFX_FRAMES: string[] = PXFX_NAMES.flatMap((n) =>
  Array.from({ length: def(n).frames }, (_, i) => pxFrame(n, i)),
);

/** Tek seferlik efektin süresi (sn): kare / fps. */
export const pxDur = (n: PxfxName) => def(n).frames / def(n).fps;

/** `t` sn'deki kare indeksi: döngü sarar, tek seferlik son karede kalır; NaN/negatif → 0. */
export function pxIndex(n: PxfxName, t: number): number {
  const d = def(n),
    k = Number.isFinite(t) && t > 0 ? Math.floor(t * d.fps) : 0;
  return d.loop ? k % d.frames : Math.min(d.frames - 1, k);
}
/** `t` sn'deki kare adı. */
export const pxAt = (n: PxfxName, t: number) => pxFrame(n, pxIndex(n, t));
/** Phaser origin'i (çapa / boyut). Aynalarken `flipOx` (flipX tek başına çapa etrafında aynalamaz). */
const ORG = new Map<PxfxName, readonly [number, number]>();
/**
 * T25: aynalı çizimde yatay origin. Phaser 4.2.1 `flipX` pivotsuz karede (pxfx tuvali, `vfx` dokusu) görüntüyü
 * origin kutusunun İÇİNDE aynalar (TransformerImage: `x += 2·displayOriginX − width`), çapanın etrafında değil:
 * sol çapalı Lodos şeridi (ax 8 / 136) sola eserken kahramanın sağında, geriye dönük çiziliyordu. Origin'i de
 * aynalamak (1 − ox) çapa pikselini yerinde tutar. Atlas kareleri (`anchor` = customPivot) bundan etkilenmez.
 */
export const flipOx = (ox: number, flip: boolean) => (flip ? 1 - ox : ox);
/** Çapa (origin, 0–1). Önbellekli: çizim döngüsünde her kare yeni dizi yaratılmaz. */
export function pxOrigin(n: PxfxName): readonly [number, number] {
  let o = ORG.get(n);
  if (!o) ORG.set(n, (o = [def(n).ax / def(n).w, def(n).ay / def(n).h]));
  return o;
}

/**
 * Tuval genişliği: T9b rüzgâr şeritleri 1360 / 1720 px (10 kare), 1024'e sığmıyordu. 2048 her iPhone'un WebGL doku
 * sınırının (≥ 4096) çok altında.
 */
export const PX_SHEET_W = 2048;
/** Bütün kareler tek tuvalde: raf yerleşimi (1 px aralık, en çok `maxW` geniş). Saf (test). */
export function pxLayout(maxW = PX_SHEET_W) {
  const at: Record<string, { x: number; y: number }> = {};
  let x = 0,
    y = 0,
    rowH = 0,
    W = 0;
  for (const n of PXFX_NAMES) {
    const d = def(n),
      sw = d.w * d.frames;
    if (x > 0 && x + sw > maxW) {
      x = 0;
      y += rowH + 1;
      rowH = 0;
    }
    at[n] = { x, y };
    x += sw + 1;
    rowH = Math.max(rowH, d.h);
    W = Math.max(W, x - 1);
  }
  return { at, W, H: y + rowH };
}

/** PNG adresleri (Vite: derlemede karma adlı dosya). Anahtar: dosya adı. */
const URLS: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob('../assets/vfx/*.png', { eager: true, query: '?url', import: 'default' }) as Record<
      string,
      string
    >,
  ).map(([p, u]) => [p.split('/').pop()!, u]),
);
const srcKey = (n: PxfxName) => `pxfx_src_${n}`;

interface LoaderHost {
  load: { image(key: string, url: string): unknown };
}
/** BootScene.preload: şeritleri kuyruğa al. */
export function loadPxfx(scene: LoaderHost) {
  for (const n of PXFX_NAMES) {
    const u = URLS[def(n).file];
    if (u) scene.load.image(srcKey(n), u);
  }
}

interface TexHost {
  textures: {
    exists(k: string): boolean;
    get(k: string): { getSourceImage(): unknown };
    remove(k: string): unknown;
    addCanvas(
      k: string,
      c: HTMLCanvasElement,
    ): { add(n: string, s: number, x: number, y: number, w: number, h: number): unknown } | null;
  };
}
/**
 * BootScene.create: şeritleri tek `pxfx` tuvaline diz, kareleri ekle, kaynak dokuları sil. Yüklenemeyen şerit
 * boş kalır (kare yine tanımlı: görünmez efekt, çökme yok).
 */
export function buildPxfx(scene: TexHost, doc: Document = document) {
  if (scene.textures.exists(PXFX_TEX)) return;
  const L = pxLayout(),
    cv = doc.createElement('canvas');
  cv.width = L.W;
  cv.height = L.H;
  const g = cv.getContext('2d');
  if (g) {
    g.imageSmoothingEnabled = false;
    for (const n of PXFX_NAMES) {
      const k = srcKey(n);
      if (!scene.textures.exists(k)) continue;
      g.drawImage(scene.textures.get(k).getSourceImage() as CanvasImageSource, L.at[n].x, L.at[n].y);
      scene.textures.remove(k);
    }
  }
  const t = scene.textures.addCanvas(PXFX_TEX, cv);
  if (!t) return;
  for (const n of PXFX_NAMES) {
    const d = def(n);
    for (let i = 0; i < d.frames; i++) t.add(pxFrame(n, i), 0, L.at[n].x + i * d.w, L.at[n].y, d.w, d.h);
  }
}

/** Boss mermisi karesi (`EnemyBullet.k`) → PixelLab mermisi (döngü). Olmayan k atlas `<k>_0` ile kalır. */
export const BULLET_PX: Partial<Record<string, PxfxName>> = {
  weekend: 'gm_mail_proj',
  tray: 'kuyruk_tray_proj',
  gradeD: 'can_grade_proj',
  gradeC: 'can_grade_proj',
  prompt: 'bedo_prompt_proj',
};

/**
 * Boss mermisinin PixelLab karesi (T8b): GM öfke halkası zarfı güdümlü mailden ayrı (`gm_ring_proj`, halesiz,
 * küçük; 12'li halka ekranı kaplamasın), gerisi `BULLET_PX`. Yoksa atlas `<k>_0`.
 */
export function bulletPx(k: string, src?: string, atk?: string): PxfxName | undefined {
  if (k === 'weekend' && src === 'gm' && atk === 'ring') return 'gm_ring_proj';
  return BULLET_PX[k];
}

/** Mermi isabeti (T8b; kahraman gövde ortası). Bilinmeyen mermi ortak `boss_hit`. */
const HIT_OF: Partial<Record<PxfxName, PxfxName>> = {
  kuyruk_tray_proj: 'kuyruk_tray_hit',
  can_grade_proj: 'can_grade_hit',
  gm_ring_proj: 'can_grade_hit',
  bedo_prompt_proj: 'bedo_prompt_hit',
};
export const hitPxOf = (px: PxfxName | undefined): PxfxName => (px && HIT_OF[px]) || 'boss_hit';

/**
 * T9b kahraman silahı isabeti (vurulan düşmanın noktası; eski `vfx_<silah>_hit_*` ve `gen` kritik yıldızı kıvılcımı
 * yerine). Anahtar silah kimliği (evrim kendi satırında: Telgraf altın, Altın Kartvizit altın). `dy`: ayaktan yukarı
 * px (boss'ta iki katı). `null`: silah isabetini kendisi çizer (Lodos/Poyraz: rüzgâr başına en çok 3, yöne göre
 * aynalı), kıvılcım yok. Tabloda olmayan silah eski kıvılcımla kalır (`undefined`).
 */
export const HERO_HIT: Record<string, { px: PxfxName; dy: number } | null> = {
  faks: { px: 'faks_hit', dy: 10 },
  telgraf: { px: 'telgraf_hit', dy: 10 },
  legacy: { px: 'legacy_hit', dy: 8 },
  monolit: { px: 'legacy_hit', dy: 8 },
  tepsitur: { px: 'cay_splash', dy: 6 },
  cayocagi: { px: 'cay_splash', dy: 6 },
  lodos: null,
  poyraz: null,
  // fırça vuruşu kendi yıldızını taşır (art/brush-table.ts): üstüne sarı kıvılcım binmesin
  avuc: null,
  tekders: null,
  sessiz: null,
  dnd: null,
  latte: null,
  venti: null,
  grup: null,
  herkese: null,
  kartvizit: null,
  altinkv: null,
  hallederiz: null,
  hallettik: null,
};
export const heroHit = (wid?: string) => (wid && wid in HERO_HIT ? HERO_HIT[wid] : undefined);

/** Faks halkası şeridi (T9b): Telgraf kendi altın halkası; Faks halka yarıçapına en yakın seviye (Tadil B küçük halkaları l1). */
export function faksRingPx(id: string, R: number): PxfxName {
  if (id === 'telgraf') return 'telgraf_ring';
  return R < 44 ? 'faks_ring_l1' : R < 53 ? 'faks_ring_l2' : 'faks_ring_l3';
}

/** Rüzgâr şeridi kahramanın bu kadar önünden başlar (px, yalnız çizim): yüzü örtmez */
export const GUST_HAND = 18;
/** Çizimin ucu hasar alanını en çok bu kadar aşar (px) */
export const GUST_OVER = 6;
const GUSTS: Record<'lodos' | 'poyraz', readonly PxfxName[]> = {
  lodos: [
    'lodos_gust_52',
    'lodos_gust_76',
    'lodos_gust_92',
    'lodos_gust_110',
    'lodos_gust_124',
    'lodos_gust',
  ],
  poyraz: ['poyraz_gust_100', 'poyraz_gust_146', 'poyraz_gust_160', 'poyraz_gust'],
};
/** Şeridin ucunun kahramana uzaklığı (px). */
export const gustTip = (n: PxfxName) => GUST_HAND + def(n).w - def(n).ax;
/** Hasar alanı `L` px iken çizilecek boy: ucu alanı en çok `GUST_OVER` aşan en uzun şerit (hiçbiri sığmazsa en kısa). */
export function gustPx(id: 'lodos' | 'poyraz', L: number): PxfxName {
  const g = GUSTS[id];
  let n = g[0];
  for (const k of g) if (gustTip(k) <= L + GUST_OVER) n = k;
  return n;
}

/**
 * Lodos/Poyraz rüzgârının yerleşimi (T9b; Survivor dışı modlar, en yakın düşmana nişan): ekseni en yakın ana yön; sağa
 * çizili şerit, sol aynalı, aşağı/yukarı ±90°.
 */
export function gustPose(ux: number, uy: number): { flip: boolean; rot: number } {
  if (!Number.isFinite(ux) || !Number.isFinite(uy) || Math.abs(ux) >= Math.abs(uy))
    return { flip: ux < 0, rot: 0 };
  return { flip: false, rot: uy > 0 ? Math.PI / 2 : -Math.PI / 2 };
}

/**
 * Lodos/Poyraz koni yolunun yerleşimi (yalnız Survivor, `modes.json aims` `by: 'cone'`; T26 tur 2, CEO 2026-12-18:
 * rüzgâr son hareket yönüne, 8 yön / analog): şerit
 * sağa çizili; sağ yarıda (ux ≥ 0) aynasız, `rot` = hedef açısı; sol yarıda aynalı (sola bakar, `flipOx` çapayı
 * yerinde tutar) ve `rot` = açı − π. Böylece `rot` hep (−π/2, π/2]: şerit hiç baş aşağı çizilmez, çizim hasar
 * hattıyla (weapons.ts `inWind`, aynı ux/uy) tam aynı açıda. Phaser dönüşü origin (= çapa) etrafında, aynalama
 * yerel çerçevede. Eskiden (T9b) en yakın ana yöne yuvarlanıyordu (çaprazda şerit ile hasar 45° ayrık).
 */
export function gustPoseCone(ux: number, uy: number): { flip: boolean; rot: number } {
  if (!Number.isFinite(ux) || !Number.isFinite(uy) || (ux === 0 && uy === 0)) return { flip: false, rot: 0 };
  const a = Math.atan2(uy, ux);
  if (ux >= 0) return { flip: false, rot: a };
  let r = a - Math.PI;
  if (r <= -Math.PI) r += 2 * Math.PI;
  return { flip: true, rot: r === 0 ? 0 : r };
}
/** Bu kadar yukarı esen rüzgâr (uy < bu, ~22,5°) kahramanın arkasında çizilir: başının üstünden geçer, yüzünü örtmez. */
export const GUST_BEHIND_UY = -0.38;
/** Bir rüzgârda en çok bu kadar isabet efekti (düşman başına bir kez). */
export const GUST_HITS = 3;

/**
 * Legacy/Monolit birikintisi karesi (T9b, saf): 0–1 doğuş (bir kez), 2–5 döngü (ömür boyunca), 6–7 son 0,25 sn.
 * `t` yaş, `life` ömür (sn); NaN → 0.
 */
export function poolIdx(n: 'legacy_pool' | 'monolit_pool', t: number, life: number): number {
  const fps = PXFX[n].fps,
    a = Number.isFinite(t) && t > 0 ? t : 0,
    left = Number.isFinite(life) ? life - a : Infinity;
  if (left < POOL_END) return 6 + Math.min(1, Math.max(0, Math.floor((POOL_END - left) * fps)));
  const k = Math.floor(a * fps);
  return k < 2 ? k : 2 + ((k - 2) % 4);
}
/** Birikintinin söndüğü son süre (sn, 2 kare). */
export const POOL_END = 0.25;
/** Birikinti silahı evrimse (Monolit) büyük şerit. */
export const poolPx = (evo: boolean): 'legacy_pool' | 'monolit_pool' =>
  evo ? 'monolit_pool' : 'legacy_pool';

/** Altın Kartvizit izi: kartın 2 karede bir (kart 16 fps) bıraktığı parıltı aralığı (sn). */
export const KV_TRAIL_DT = 2 / PXFX.altinkv_proj.fps;
