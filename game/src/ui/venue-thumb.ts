import Phaser from 'phaser';
import { drawOfficeArt, officeArtPixels } from '../art/office-art';
import { PK } from '../art/block-floor';
import { paintOf } from '../art/venue-paint';
import { SURVIVOR } from '../data';
import {
  BLOCK,
  ROOM,
  allVariants,
  decorOf,
  expandVariant,
  mapOf,
  solidItems,
  type BlockPlan,
} from '../systems/floor-plan';
import { wallRuleOf } from '../systems/walls';

/**
 * Mekân kartının küçük resmi: o katın gerçek planından bir kesit (`office-rooms.json maps.<harita>.pic`), oyundaki zemin
 * ve eşya kareleriyle; ayrı çizim yok. 1 dünya birimi = 1 mantıksal px. Haritası ya da `pic`i olmayan mekân boş zemin
 * döner. Doku mekân × ölçü başına bir kez, seçim sayfası ilk açılınca kurulur.
 */
export function venueThumb(scene: Phaser.Scene, venue: string, w: number, h: number): string {
  const key = `venue_${venue}_${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  paint(scene, cv.getContext('2d')!, venue, w, h);
  scene.textures.addCanvas(key, cv)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

function paint(scene: Phaser.Scene, g: CanvasRenderingContext2D, venue: string, w: number, h: number) {
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#4a4c56';
  g.fillRect(0, 0, w, h);
  // kendi haritası olmayan mekân Mülakat'ın katında geçer (GameScene ile aynı seçim)
  const map = SURVIVOR.venues[venue]?.map ?? wallRuleOf({ mode: 'survivor', iv: true })?.map,
    M = mapOf(map),
    art = paintOf(M),
    pic = M?.pic,
    at = pic && allVariants(map).find(({ v }) => v.id === pic.at);
  if (!M || !pic || !at) return;
  const loc = expandVariant(at.v, false),
    rim = (BLOCK - ROOM) / 2,
    // kesit odanın içinde kalır
    clamp = (c: number, n: number) => Math.round(Math.max(0, Math.min(ROOM - n, c - n / 2)));
  g.translate(-clamp(pic.x, w), -clamp(pic.y, h));
  if (art) {
    const move = <R extends { x: number; y: number }>(r: R): R => ({ ...r, x: r.x + rim, y: r.y + rim }),
      floor = document.createElement('canvas');
    floor.width = floor.height = PK;
    const px = art.floor(loc.pads.map(move), solidItems(loc as unknown as BlockPlan, map).map(move), false);
    floor.getContext('2d')!.putImageData(new ImageData(px as Uint8ClampedArray<ArrayBuffer>, PK, PK), 0, 0);
    g.drawImage(floor, -rim, -rim);
  } else {
    const name = `${M.zones[at.zone]?.floor.tile}_0`,
      f = officeArtPixels(name);
    if (f)
      for (let y = 0; y < ROOM; y += f.h)
        for (let x = 0; x < ROOM; x += f.w)
          if (Math.abs(x - pic.x) < w && Math.abs(y - pic.y) < h) drawOfficeArt(g, name, x, y);
  }
  const sp = scene.textures.get('sp');
  // arkadan öne: duvar hücresi alt kenarına, eşya ayağına göre
  const parts = [
    ...loc.walls.map((q) => ({ z: q.y + q.h, put: () => drawOfficeArt(g, q.key, q.x, q.y) })),
    ...loc.items.map((it) => {
      const name = `${it.key}_0`,
        px = officeArtPixels(name),
        fr = px || !sp.has(name) ? null : sp.get(name),
        iw = px?.w ?? fr?.width ?? 0,
        ih = px?.h ?? fr?.height ?? 0,
        x = Math.round(it.x - iw / 2),
        y = Math.round(it.y - ih / 2);
      return {
        z: it.y + ih / 2,
        put: () => {
          if (!art && !decorOf(it.key, map)) {
            g.fillStyle = 'rgba(0,0,0,0.25)';
            g.fillRect(x + 2, y + ih - 2, iw - 4, 4);
          }
          if (px) drawOfficeArt(g, name, x, y);
          else if (fr)
            g.drawImage(
              fr.source.image as CanvasImageSource,
              fr.cutX,
              fr.cutY,
              fr.cutWidth,
              fr.cutHeight,
              x,
              y,
              iw,
              ih,
            );
        },
      };
    }),
  ].sort((a, b) => a.z - b.z);
  for (const p of parts) p.put();
}
