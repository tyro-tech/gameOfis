import type React from 'react';
import { KA_H, KA_SKY_TOP, drawKeyArt, keyArtLayout } from '../../../game/src/art/keyart';
import PERSONA from '../../../game/src/data/persona.json';
import type { Atlas } from './atlas';
import { PixelCanvas, drawSprite, tinted } from './pixel';
import { FPS, W } from './theme';

/** Kapaktaki kahramanlar (oyundaki ui/keyart-view.ts KA_HEROES). */
export const KA_HEROES = ['pinar', 'mahmut', 'ibo', 'serkan'] as const;
/** Videoda kapak ölçeği: 1080 / 5 = 216 sanat pikseli genişlik, 140 × 5 = 700 px yükseklik. */
export const KS = 5;
export const L = keyArtLayout(W / KS);
export const ART_H = KA_H * KS;
export { KA_SKY_TOP };

const sprOf = (id: string) => (PERSONA as Record<string, { spr: string }>)[id].spr;

/**
 * Kapak resmi + kaldırımdaki kahramanlar ve zombiler, tek pixel tuvalinde (oyundaki keyart-view ile aynı yerleşim).
 * lit: yanık pencere sayısı; heroDrop 0..1 (kahramanlar yukarıdan iner); zomb 0..1 (zombiler kenardan sızar);
 * walk: kahramanlar yürüsün mü (kapanış). Kare zamanı `f` (Remotion karesi).
 */
export function Skyline(p: {
  atlas: Atlas;
  f: number;
  lit: number;
  heroDrop?: number;
  zomb?: number;
  walk?: boolean;
  beacon?: boolean;
  style?: React.CSSProperties;
}) {
  const { atlas, f } = p;
  const t = f / FPS;
  return (
    <PixelCanvas
      w={L.w}
      h={KA_H}
      scale={KS}
      style={p.style}
      draw={(g) => {
        drawKeyArt(g, L, p.lit);
        // ikaz lambası (700 ms'de bir yanıp söner)
        if (p.beacon !== false && Math.floor(t / 0.7) % 2 === 0) {
          g.fillStyle = '#ff5d73';
          g.fillRect(L.beacon.x, L.beacon.y, 1, 1);
        }
        const zk = p.zomb ?? 1;
        const zf = atlas.list('zombie_walk');
        L.zombies.forEach((z, i) => {
          const idx = (Math.floor(t * 10) + i * 2) % zf.length;
          const fr = zf[idx].n as HTMLCanvasElement;
          const from = z.x < L.w / 2 ? -20 : L.w + 20;
          const x = Math.round(from + (z.x - from) * zk);
          drawSprite(g, tinted(fr, z.far ? '#564c78' : '#7c72a4', `z${idx}`), x, z.feet, z.flip);
        });
        L.heroes.forEach((h, i) => {
          const spr = sprOf(KA_HEROES[i]);
          const an = p.walk ? 'walk' : 'idle';
          const fr = atlas.list(`${spr}_${an}`);
          const img = fr[(Math.floor(t * (p.walk ? 10 : 6)) + i) % fr.length].n as HTMLCanvasElement;
          const d = Math.max(0, Math.min(1, ((p.heroDrop ?? 1) * 4 - i * 0.35) / 1.6));
          // Back.Out iniş: 14 sanat pikseli yukarıdan
          const e = 1 + 2.70158 * Math.pow(d - 1, 3) + 1.70158 * Math.pow(d - 1, 2);
          if (d <= 0) return;
          g.globalAlpha = Math.min(1, d * 3);
          drawSprite(g, img, h.x, Math.round(h.feet - 14 * (1 - e)), h.flip);
          g.globalAlpha = 1;
        });
      }}
    />
  );
}
