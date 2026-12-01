import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { useAtlas } from '../lib/atlas';
import { BODY, PIX } from '../lib/fonts';
import { shake } from '../lib/pixel';
import { ART_H, KA_SKY_TOP, Skyline } from '../lib/skyline';
import { C, W, logoStyle } from '../lib/theme';

/**
 * 7) Kapanış: Ataşehir, bütün pencereler yanık, dört kahraman yürüyor. Logo çakılır, slogan, yer satırı;
 * altta "Tarayıcıda oyna" + adres. Son karede sessizce kalır.
 */
export const END_LEN = 128;
const ART_TOP = 820;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const atlas = useAtlas();
  if (!atlas) return null;
  const sh = shake(f, 10, 7, 14, 4);
  const pop = (a: number) => ({
    opacity: interpolate(f, [a, a + 6], [0, 1], clamp),
    translate: `0 ${Math.round(interpolate(f, [a, a + 8], [24, 0], { ...clamp, easing: Easing.out(Easing.cubic) }))}px`,
  });
  return (
    <AbsoluteFill style={{ backgroundColor: KA_SKY_TOP, translate: `${sh.x}px ${sh.y}px` }}>
      {Array.from({ length: 26 }, (_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: ((i * 97) % 1000) * 1.08,
            top: 40 + ((i * 61) % 1000) * 0.76,
            width: 5,
            height: 5,
            background: '#fff1c8',
            opacity: 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(f / 9 + i * 0.7)),
          }}
        />
      ))}
      <Skyline
        atlas={atlas}
        f={f + 300}
        lit={Infinity}
        walk
        style={{ position: 'absolute', left: 0, top: ART_TOP }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: ART_TOP + ART_H,
          width: W,
          height: 600,
          background: '#1a1626',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 330,
          width: W,
          textAlign: 'center',
          opacity: interpolate(f, [4, 6], [0, 1], clamp),
          scale: `${interpolate(f, [4, 10], [2.4, 1], { ...clamp, easing: Easing.in(Easing.cubic) })}`,
        }}
      >
        <span style={logoStyle(230)}>OF!İŞ</span>
      </div>
      <div
        style={{
          position: 'absolute',
          top: 600,
          width: W,
          textAlign: 'center',
          fontFamily: BODY,
          fontWeight: 800,
          fontSize: 62,
          color: '#fbf7ee',
          WebkitTextStroke: `12px ${C.outline}`,
          paintOrder: 'stroke fill',
          ...pop(18),
        }}
      >
        Beyaz yaka paça hayatta kal.
      </div>
      <div
        style={{
          position: 'absolute',
          top: 700,
          width: W,
          textAlign: 'center',
          fontFamily: BODY,
          fontWeight: 800,
          fontSize: 34,
          letterSpacing: 5,
          color: '#e9c75a',
          WebkitTextStroke: `8px ${C.outline}`,
          paintOrder: 'stroke fill',
          ...pop(24),
        }}
      >
        ATAŞEHİR · 24. KAT · KARTAL YUVASI
      </div>
      <div
        style={{
          position: 'absolute',
          top: ART_TOP + ART_H + 110,
          width: W,
          textAlign: 'center',
          ...pop(40),
        }}
      >
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 44, color: C.muted, letterSpacing: 2 }}>
          Tarayıcıda oyna
        </div>
        <div
          style={{
            display: 'inline-block',
            marginTop: 22,
            padding: '20px 44px 16px',
            background: C.postit,
            border: `6px solid ${C.outline}`,
            boxShadow: `0 10px 0 #b8941f, 0 10px 0 6px ${C.outline}`,
            fontFamily: PIX,
            fontWeight: 700,
            fontSize: 52,
            color: C.paperInk,
          }}
        >
          tyro-tech.github.io/gameOfis
        </div>
      </div>
    </AbsoluteFill>
  );
};
