import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { storyScenes } from '../../../game/src/art/story-scenes';
import { KA_SKY_TOP } from '../../../game/src/art/keyart';
import MORNING from '../../../game/src/data/morning.json';
import { useAtlas } from '../lib/atlas';
import { BODY, PIX } from '../lib/fonts';
import { PixelCanvas } from '../lib/pixel';
import { C, FPS } from '../lib/theme';

/**
 * 1) 05:40 — prologun ilk paneli (oyundaki `home` sahnesi, Pınar yastıkta; 1,2 sn'de alarm çalar).
 * Künye ve metin oyundakiyle aynı (data/morning.json, onaylı). Metin daktilo gibi akar (oyunda 24 ms'de 2 harf).
 */
const PANEL = MORNING[0] as { meta: string; t: Record<string, string> };
const TEXT = PANEL.t.pinar;

export const ColdOpen: React.FC = () => {
  const f = useCurrentFrame();
  const atlas = useAtlas();
  if (!atlas) return null;
  const sc = storyScenes(atlas.env('pinar')).home;
  const t = f / FPS;
  // daktilo: 0,4 sn'den sonra saniyede 60 harf (oyunda ~83/sn); satır ~1,7 sn'de biter, ~1 sn okunur
  const typed = Math.max(0, Math.floor((t - 0.4) * 60));
  return (
    <AbsoluteFill style={{ backgroundColor: '#0e0c16' }}>
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 560,
          fontFamily: PIX,
          fontSize: 46,
          color: C.postit,
          letterSpacing: 2,
          opacity: interpolate(f, [4, 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
        }}
      >
        {PANEL.meta}
      </div>
      <PixelCanvas
        w={160}
        h={90}
        scale={6}
        style={{
          position: 'absolute',
          left: 60,
          top: 640,
          opacity: interpolate(f, [0, 8], [0, 1], { extrapolateRight: 'clamp' }),
        }}
        draw={(g) => {
          g.save();
          sc(g, t, {});
          g.restore();
          g.fillStyle = 'rgba(0,0,0,.35)';
          g.fillRect(0, 0, 160, 3);
          g.fillRect(0, 87, 160, 3);
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 60,
          right: 60,
          top: 1220,
          fontFamily: BODY,
          fontWeight: 600,
          fontSize: 54,
          lineHeight: 1.38,
          color: C.ink,
        }}
      >
        {TEXT.slice(0, typed)}
        <span style={{ opacity: typed < TEXT.length && f % 10 < 5 ? 1 : 0, color: C.postit }}>▌</span>
      </div>
      {/* sona doğru karar: siyaha değil, gökyüzü rengine sön (bir sonraki sahne) */}
      <AbsoluteFill
        style={{
          backgroundColor: KA_SKY_TOP,
          opacity: interpolate(f, [80, 90], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.in(Easing.quad),
          }),
        }}
      />
    </AbsoluteFill>
  );
};
