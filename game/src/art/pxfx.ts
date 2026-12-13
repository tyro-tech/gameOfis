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
/** Phaser origin'i (çapa / boyut): flipX çapa etrafında aynalar. */
export const pxOrigin = (n: PxfxName): [number, number] => [def(n).ax / def(n).w, def(n).ay / def(n).h];

/** Bütün kareler tek tuvalde: raf yerleşimi (1 px aralık, en çok `maxW` geniş). Saf (test). */
export function pxLayout(maxW = 1024) {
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
