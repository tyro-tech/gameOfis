/**
 * T3 GM mail uyarısı (YALNIZ GÖRSEL; tele süresi/hasar/hız/güdüm/sayı `boss-attacks.json`'da, değişmez):
 * `drawBossTells` `spray` dalı boss'un ayak noktasına PixelLab `gm_tell` karesini (baş üstü "!" + telefonda büyüyen
 * parlama, 6 kare tele boyunca) ve boss'un arkasına kırmızı dış çizgi nabzı (`#ff0f00`, 0,15 sn periyot) koyar.
 * Dış çizgi `ui/hero-outline.ts` dokusu (boss kareleri `^<spr>_\d+$`), shader/postFX yok.
 *
 * Görüntüler sahne başına küçük havuzda: `begin` → uyarıdaki her boss için `show` → `end` (kullanılmayan gizlenir).
 * Saf kısım (`tellFrame`, `tellOrigin`, `pulseAlpha`) Vitest'te.
 */
import type Phaser from 'phaser';
import { PXFX, PXFX_TEX, flipOx, pxFrame } from '../art/pxfx';
import { heroOutline } from '../ui/hero-outline';

/** gm_tell karesinde boss sprite'ının sol üst köşesi (manifest notu: 64×68 karede (0, 12)) */
export const GM_TELL_OFS = { x: 0, y: 12 } as const;
/** kırmızı dış çizgi rengi ve nabız periyodu (sn) */
export const GM_TELL_OUTLINE = { color: '#ff0f00', period: 0.15 } as const;

/** Tele ilerlemesi `u` (0 → 1) için kare indeksi (son karede kalır; NaN → 0). */
export function tellFrame(u: number): number {
  const n = PXFX.gm_tell.frames;
  return Number.isFinite(u) && u > 0 ? Math.min(n - 1, Math.floor(u * n)) : 0;
}
/**
 * Uyarı karesinin origin'i: boss sprite'ının çizim orijini (`displayOriginX/Y`, piksel; atlas pivotu) karede
 * `GM_TELL_OFS` kadar kaymış → aynı noktaya oturur, aynalama aynı eksende.
 */
export function tellOrigin(dox: number, doy: number): [number, number] {
  const d = PXFX.gm_tell;
  return [(GM_TELL_OFS.x + dox) / d.w, (GM_TELL_OFS.y + doy) / d.h];
}
/** Nabız alfası (0,35–1), `rt` sn; periyot `GM_TELL_OUTLINE.period`. */
export function pulseAlpha(rt: number): number {
  const ph = ((Number.isFinite(rt) ? rt : 0) / GM_TELL_OUTLINE.period) * Math.PI * 2;
  return 0.675 + 0.325 * Math.sin(ph);
}

interface Slot {
  tell: Phaser.GameObjects.Image;
  ol: Phaser.GameObjects.Image | null;
}
interface Pool {
  slots: Slot[];
  n: number;
}
const POOLS = new WeakMap<Phaser.Scene, Pool>();

export const GmTellArt = {
  begin(scene: Phaser.Scene) {
    let P = POOLS.get(scene);
    if (!P) POOLS.set(scene, (P = { slots: [], n: 0 }));
    P.n = 0;
  },
  /**
   * Boss sprite'ı `spr` için uyarı karesi + dış çizgi (karelerin öneki sprite'ın o anki karesinden, ör. `gm`). `u` tele ilerlemesi, `rt` nabız saati. Sprite yok/yok edilmiş
   * ise hiçbir şey çizmez (donma yok).
   */
  show(scene: Phaser.Scene, spr: Phaser.GameObjects.Sprite | undefined, u: number, rt: number) {
    const P = POOLS.get(scene);
    if (!P || !spr?.active || !scene.textures.exists(PXFX_TEX)) return;
    let sl = P.slots[P.n];
    // sahne yeniden kurulunca (restart) eski görüntüler yok edilmiş olur: yeniden üret
    if (!sl || !sl.tell.active) {
      sl?.ol?.destroy();
      sl = { tell: scene.add.image(0, 0, PXFX_TEX, pxFrame('gm_tell', 0)), ol: null };
      P.slots[P.n] = sl;
    }
    P.n++;
    const sprKey = spr.frame.name.replace(/_\d+$/, '');
    const fr = pxFrame('gm_tell', tellFrame(u)),
      [ox, oy] = tellOrigin(spr.displayOriginX, spr.displayOriginY),
      sx = Math.abs(spr.scaleX),
      sy = Math.abs(spr.scaleY);
    if (sl.tell.frame.name !== fr) sl.tell.setFrame(fr);
    sl.tell
      .setOrigin(flipOx(ox, spr.flipX), oy) // T25: aynalı boss'ta uyarı da aynı eksende (Phaser kutu içinde aynalar)
      .setPosition(spr.x, spr.y)
      .setScale(sx, sy)
      .setFlipX(spr.flipX)
      .setDepth(spr.depth + 0.02)
      // v2 karesinde (`boss_*`) uyarı pozun kendisinde (büyüyen rozet, telefon flaşı); şerit eski telefona göre
      .setVisible(spr.texture.key === 'sp');
    // kırmızı dış çizgi: boss'un o anki karesiyle, arkasında, nabızlı
    const key = heroOutline(
      scene,
      sprKey,
      GM_TELL_OUTLINE.color,
      new RegExp(`^${sprKey}_\\d+$`),
      spr.texture.key,
    );
    if (!key) return;
    if (!sl.ol?.active || sl.ol.texture.key !== key) {
      sl.ol?.destroy();
      sl.ol = scene.add.image(0, 0, key, spr.frame.name);
    }
    const fn = spr.frame.name,
      ok = sl.ol.texture.has(fn);
    if (ok && sl.ol.frame.name !== fn) sl.ol.setFrame(fn);
    sl.ol
      .setPosition(spr.x, spr.y)
      .setScale(sx, sy)
      .setFlipX(spr.flipX)
      .setDepth(spr.depth - 0.01)
      .setAlpha(pulseAlpha(rt))
      .setVisible(ok);
  },
  end(scene: Phaser.Scene) {
    const P = POOLS.get(scene);
    if (!P) return;
    for (let i = P.n; i < P.slots.length; i++) {
      const sl = P.slots[i];
      if (sl.tell.active && sl.tell.visible) sl.tell.setVisible(false);
      if (sl.ol?.active && sl.ol.visible) sl.ol.setVisible(false);
    }
  },
};
