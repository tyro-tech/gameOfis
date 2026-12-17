import type Phaser from 'phaser';

/**
 * Atlas kare takma adları (FK2): kahraman karesi `<spr>_<anim>_<i>` olmayan oynanabilir persona için mevcut karelerden
 * takma ad. Murat Bey'in atlasta yalnız 6 karelik tepsili yürüyüşü var (`murat_0..5`, NPC); kahraman yolu
 * (`_idle`/`_walk`/`_attack`, dış çizgi, ara sahne) bunlardan beslenir. Artist `murat_idle_*` vb. çizerse o kare
 * öncelikli (var olan ad ezilmez).
 */
export const FRAME_ALIAS: Record<string, string[]> = {
  murat_walk: ['murat_0', 'murat_1', 'murat_2', 'murat_3', 'murat_4', 'murat_5'],
  murat_idle: ['murat_3', 'murat_3', 'murat_0', 'murat_0'],
  murat_attack: ['murat_1', 'murat_2', 'murat_1'],
  murat_hit: ['murat_0', 'murat_0', 'murat_0'],
  murat_death: ['murat_0', 'murat_1', 'murat_2', 'murat_3', 'murat_4', 'murat_5', 'murat_5'],
  // Sizi Ararız (ADR 0022) yer tutucu: "Bir dakikan var mı?" karesi; artist aynı adlarla (`sizi_<i>`) çizince düşer
  sizi: ['dakika_0', 'dakika_1', 'dakika_2', 'dakika_3', 'dakika_4', 'dakika_5'],
};

/** Takma ad kareleri: [yeni ad, kaynak] (kaynak atlasta yoksa ya da yeni ad zaten varsa atlanır). Saf. */
export function aliasPlan(has: (n: string) => boolean, map = FRAME_ALIAS): [string, string][] {
  const out: [string, string][] = [];
  for (const [k, src] of Object.entries(map))
    src.forEach((s, i) => {
      const n = `${k}_${i}`;
      if (has(s) && !has(n)) out.push([n, s]);
    });
  return out;
}

/** Takma adla eklenmiş kareler (gerçek çizim değil): ör. ölüm anı (T24) yürüyüşten ödünç kareyi oynatmaz. */
export const ALIASED = new Set<string>();

/** BootScene: animasyonlar kurulmadan önce takma ad karelerini dokuya ekle (pivot dahil). */
export function addFrameAliases(scene: Phaser.Scene, key = 'sp') {
  const tex = scene.textures.get(key);
  for (const [n, s] of aliasPlan((x) => tex.has(x))) {
    const f = tex.get(s),
      nf = tex.add(n, f.sourceIndex, f.cutX, f.cutY, f.cutWidth, f.cutHeight);
    if (!nf) continue;
    ALIASED.add(n);
    if (f.customPivot) {
      nf.customPivot = true;
      nf.pivotX = f.pivotX;
      nf.pivotY = f.pivotY;
    }
  }
}
