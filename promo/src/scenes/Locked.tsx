import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { HERO_COL, HERO_H, HERO_W, heroBust } from '../../../game/src/ui/heroArt';
import { BODY, PIX } from '../lib/fonts';
import { PixelImage, shake, silhouette } from '../lib/pixel';
import { C, W } from '../lib/theme';

/**
 * 4) Kilitli altı: açılacak personalar siluet (oyundaki seçim ekranı gibi: koyu gövde, karakter renginde arka ışık),
 * sırayla belirir; üstüne kırmızı "İK ONAYI BEKLENİYOR" damgası çakılır (oyundaki onaylı arayüz metni).
 */
export const LOCKED_LEN = 42; // vuruş 18 → 20
const IDS = ['hale', 'huseyin', 'erhan', 'mehmet', 'timur', 'nuri'] as const;
const sils = IDS.map((id) => silhouette(heroBust(id).canvas, HERO_COL[id]));
const S = 4,
  GX = 36,
  GY = 30,
  cellW = HERO_W * S,
  cellH = HERO_H * S,
  gridW = 3 * cellW + 2 * GX,
  top0 = 560;
const STAMP = 21; // vuruş 19
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const Locked: React.FC = () => {
  const f = useCurrentFrame();
  const sh = shake(f, STAMP + 4, 7, 14, 3);
  return (
    <AbsoluteFill style={{ backgroundColor: '#100d18', translate: `${sh.x}px ${sh.y}px` }}>
      <div
        style={{
          position: 'absolute',
          top: 310,
          width: W,
          textAlign: 'center',
          fontFamily: PIX,
          fontWeight: 700,
          fontSize: 150,
          color: C.ink,
          WebkitTextStroke: `20px ${C.outline}`,
          paintOrder: 'stroke fill',
          opacity: interpolate(f, [0, 5], [0, 1], clamp),
        }}
      >
        +6
      </div>
      <div
        style={{
          position: 'absolute',
          top: 250,
          width: W,
          textAlign: 'center',
          fontFamily: BODY,
          fontWeight: 800,
          fontSize: 40,
          letterSpacing: 8,
          color: C.muted,
          opacity: interpolate(f, [0, 5], [0, 1], clamp),
        }}
      >
        PERSONEL DOSYASI
      </div>
      {sils.map((cv, i) => {
        const a = interpolate(f, [2 + i * 2, 8 + i * 2], [0, 1], {
          ...clamp,
          easing: Easing.out(Easing.back(1.8)),
        });
        const col = HERO_COL[IDS[i]];
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: W / 2 - gridW / 2 + (i % 3) * (cellW + GX),
              top: top0 + Math.floor(i / 3) * (cellH + GY) + Math.round((1 - a) * 40),
              width: cellW,
              height: cellH,
              opacity: Math.min(1, a * 1.5),
              // vesikalık: karakter renginde koyu zemin, ince çerçeve (siluet okunsun)
              background: `linear-gradient(180deg, ${col}55, ${col}22)`,
              boxShadow: `inset 0 0 0 6px ${col}88, 0 0 0 6px #0b0a10`,
              overflow: 'hidden',
            }}
          >
            <PixelImage src={cv} scale={S} style={{ position: 'absolute', left: 0, top: 0 }} />
          </div>
        );
      })}
      <div
        style={{
          position: 'absolute',
          top: top0 + cellH - 70,
          width: W,
          display: 'flex',
          justifyContent: 'center',
          opacity: interpolate(f, [STAMP, STAMP + 2], [0, 1], clamp),
          scale: `${interpolate(f, [STAMP, STAMP + 5], [2.4, 1], { ...clamp, easing: Easing.in(Easing.cubic) })}`,
        }}
      >
        <div
          style={{
            rotate: '-9deg',
            border: `10px solid ${C.red}`,
            background: 'rgba(244,240,230,.9)',
            padding: '18px 40px 14px',
            fontFamily: BODY,
            fontWeight: 800,
            fontSize: 96,
            lineHeight: 1.05,
            color: C.red,
            textAlign: 'center',
          }}
        >
          İK ONAYI
          <br />
          BEKLENİYOR
        </div>
      </div>
    </AbsoluteFill>
  );
};
