import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from 'remotion';
import PERSONA from '../../../game/src/data/persona.json';
import { HERO_COL, HERO_H, HERO_W, heroBust } from '../../../game/src/ui/heroArt';
import { BODY, PIX } from '../lib/fonts';
import { PixelImage } from '../lib/pixel';
import { C, W } from '../lib/theme';

type P = { lakap: string; name: string; q: string };
const PD = PERSONA as Record<string, P>;
/** "Pınar · yeni mezun (23)" → "yeni mezun · 23" (oyundaki ui/persona-info roleLine) */
const roleLine = (p: P) =>
  p.name
    .split(' · ')
    .slice(1)
    .join(' · ')
    .replace(/\s*\((\d+)\)\s*$/, ' · $1');

/**
 * 3) Personel: dört kahramanın mesai başı cut-in'i (oyundaki HeroIntroScene dili): eğik şerit + hız çizgileri,
 * önden büst (64×72, ×12 tam sayı) sağdan Back.Out ile girer, kafası şeridin üstüne taşar, alt kenarı şeritle kesilir.
 * Üstte gün · 09:00 · MESAİ (her biri başka gün: "her gün farklı"), lakap, rol; altta motto balonu (onaylı q).
 */
/** her kahraman 2 vuruş (42,5 kare); başlangıçlar vuruş ızgarasında */
export const CUT_LEN = 43;
export const CUT_AT = [0, 42, 85, 127];
export const HERO_LEN = 170;
export const HEROES = [
  ['pinar', 'PAZARTESİ'],
  ['mahmut', 'SALI'],
  ['ibo', 'ÇARŞAMBA'],
  ['serkan', 'PERŞEMBE'],
] as const;
const ANG = -9.17; // derece (oyunda -0,16 rad)
const BAND_Y = 1010,
  BAND_H = 560,
  BS = 12; // büst ölçeği
const TAN = Math.tan((ANG * Math.PI) / 180);
const bandBottom = (x: number) => BAND_Y + BAND_H / 2 / Math.cos((ANG * Math.PI) / 180) + (x - W / 2) * TAN;
const busts = Object.fromEntries(HEROES.map(([id]) => [id, heroBust(id).canvas]));
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const darken = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.round(((n >> s) & 255) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

const HeroCut: React.FC<{ id: string; day: string; last: boolean }> = ({ id, day, last }) => {
  const f = useCurrentFrame();
  const P = PD[id],
    col = HERO_COL[id as keyof typeof HERO_COL];
  const band = interpolate(f, [0, 4], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const enter = interpolate(f, [2, 11], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const bw = HERO_W * BS,
    bh = HERO_H * BS,
    bx = Math.round(W / 2 - bw / 2 + (1 - enter) * (W * 0.9)),
    by = Math.round(bandBottom(W / 2) - bh + 14);
  // çıkış: son 5 karede her şey sola savrulur (son kahramanda kalır, sonraki sahne üstüne gelir)
  const out = last
    ? 0
    : interpolate(f, [CUT_LEN - 5, CUT_LEN], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const ox = Math.round(-out * W * 1.1);
  const txt = interpolate(f, [5, 10], [0, 1], clamp);
  const bub = interpolate(f, [12, 17], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  // hız çizgileri: kareye bağlı, tohumlu
  const lines = Array.from({ length: 30 }, (_, k) => {
    const len = 90 + ((k * 53) % 270),
      v = 2700 + ((k * 71) % 2100),
      span = W * 1.6;
    const x = ((((((k * 113) % span) - (f / 30) * v) % span) + span) % span) - W * 0.8;
    return { y: ((k * 37) % BAND_H) - BAND_H / 2, x, len, a: 0.18 + ((k * 29) % 40) / 100 };
  });
  return (
    <AbsoluteFill style={{ translate: `${ox}px 0` }}>
      <div
        style={{
          position: 'absolute',
          left: W / 2 - W * 0.8,
          top: BAND_Y - BAND_H / 2,
          width: W * 1.6,
          height: BAND_H,
          rotate: `${ANG}deg`,
          scale: `${band} 1`,
          background: darken(col, 0.38),
          borderTop: `12px solid ${col}`,
          borderBottom: `12px solid ${col}`,
          overflow: 'hidden',
        }}
      >
        {lines.map((l, k) => (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: l.x + W * 0.8,
              top: l.y + BAND_H / 2,
              width: l.len,
              height: 6,
              background: '#fff',
              opacity: l.a,
            }}
          />
        ))}
      </div>
      {/* büst: şeridin alt kenarının altı kesilir (oyundaki geometri maskesi) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          clipPath: `polygon(0 0, ${W}px 0, ${W}px ${bandBottom(W)}px, 0 ${bandBottom(0)}px)`,
        }}
      >
        <PixelImage src={busts[id]} scale={BS} style={{ position: 'absolute', left: bx, top: by }} />
      </div>
      <div style={{ position: 'absolute', top: 150, width: W, textAlign: 'center', opacity: txt }}>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 40, letterSpacing: 3, color: col }}>
          {day} · <span style={{ fontFamily: PIX }}>09:00</span> · MESAİ
        </div>
        <div
          style={{
            fontFamily: PIX,
            fontWeight: 700,
            fontSize: P.lakap.length > 15 ? 104 : 120,
            lineHeight: 1.1,
            marginTop: 14,
            color: '#fff',
            WebkitTextStroke: `20px #000`,
            paintOrder: 'stroke fill',
            translate: `${Math.round((1 - txt) * 40)}px 0`,
          }}
        >
          {P.lakap}
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 44, color: C.ink, marginTop: 6 }}>
          {roleLine(P)}
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 80,
          right: 80,
          top: bandBottom(W / 2) + 120,
          display: 'flex',
          justifyContent: 'center',
          opacity: bub,
          scale: `${0.9 + 0.1 * bub}`,
        }}
      >
        <div
          style={{
            position: 'relative',
            background: C.paper,
            border: `8px solid ${col}`,
            padding: '28px 40px',
            fontFamily: BODY,
            fontWeight: 800,
            fontSize: 52,
            lineHeight: 1.25,
            color: C.paperInk,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: -30,
              marginLeft: -24,
              width: 0,
              height: 0,
              borderLeft: '24px solid transparent',
              borderRight: '24px solid transparent',
              borderBottom: `30px solid ${col}`,
            }}
          />
          {P.q}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const HeroCuts: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#050308' }}>
    {HEROES.map(([id, day], i) => (
      <Sequence
        key={id}
        from={CUT_AT[i]}
        durationInFrames={i === HEROES.length - 1 ? HERO_LEN - CUT_AT[i] : CUT_LEN}
      >
        <HeroCut id={id} day={day} last={i === HEROES.length - 1} />
      </Sequence>
    ))}
    {/* girişte beyaz parlamadan açılış */}
    <Flash />
  </AbsoluteFill>
);

const Flash: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#fff8e0',
        opacity: interpolate(f, [0, 8], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
        pointerEvents: 'none',
      }}
    />
  );
};
