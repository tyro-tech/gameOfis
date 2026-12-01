import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { KA_SIGN_Y } from '../../../game/src/art/keyart';
import { BADGE_H, BADGE_W, TS_H, TS_READER, TS_W, badge, turnstile } from '../../../game/src/art/turnstile';
import { useAtlas } from '../lib/atlas';
import { BODY, PIX } from '../lib/fonts';
import { PixelImage, shake } from '../lib/pixel';
import { ART_H, KA_SKY_TOP, KS, L, Skyline } from '../lib/skyline';
import { C, W, logoStyle } from '../lib/theme';

/**
 * 2) Ataşehir 05:40 → kapak: pencereler tek tek yanar (24. kat en son), kahramanlar iner, zombiler sızar,
 * "OF!" … "İŞ" çakılır (sarsıntı), slogan + yer satırı. Altta plaza girişi: yaka kartı süzülür, "KARTINI OKUT";
 * sonda kart okutulur (LED yeşil, kanatlar açılır, "ONAYLANDI") ve beyaz parlamayla kahraman tanıtımına geçilir.
 * Oyundaki CoverScene'in birebir video sürümü (aynı çizim kodu).
 */
export const SKYLINE_LEN = 128; // vuruş 4 → 10
const ART_TOP = 470;
const SLAM_OF = 43, // vuruş 6
  SLAM_IS = 53, // vuruş 6,5
  READ = 96; // vuruş 8,5
const TK = 7; // turnike/kart ölçeği (tam sayı)
const tsClosed = turnstile(false, 'red'),
  tsOpen = turnstile(true, 'green'),
  badgeCv = badge();

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const SkylineScene: React.FC = () => {
  const f = useCurrentFrame();
  const atlas = useAtlas();
  if (!atlas) return null;
  const N = L.windows.length;
  const lit = Math.round(interpolate(f, [4, 40], [0, N], clamp));
  const sh = shake(f, SLAM_OF + 5, 6, 10, 1);
  const sh2 = shake(f, SLAM_IS + 5, 8, 18, 2);
  const cam = { x: sh.x + sh2.x, y: sh.y + sh2.y };
  const slam = (at: number) => ({
    opacity: interpolate(f, [at, at + 2], [0, 1], clamp),
    scale: interpolate(f, [at, at + 5], [2.6, 1], { ...clamp, easing: Easing.in(Easing.cubic) }),
  });
  const logoY = 250;
  // alt blok
  const floorTop = ART_TOP + ART_H;
  const badgeTop = floorTop + 46,
    tsTop = badgeTop + BADGE_H * TK + 26,
    tsLeft = Math.round(W / 2 - (TS_W * TK) / 2),
    readerX = tsLeft + TS_READER.x * TK,
    readerY = tsTop + TS_READER.y * TK;
  const bob = Math.round(Math.sin((f / 30) * Math.PI * 1.4) * 8);
  const fly = interpolate(f, [READ, READ + 5], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const read = f >= READ + 5;
  const bx = W / 2 + (readerX + 2 * TK - W / 2) * fly,
    by =
      badgeTop +
      (BADGE_H * TK) / 2 +
      bob * (1 - fly) +
      (readerY + 2 * TK - badgeTop - (BADGE_H * TK) / 2) * fly,
    bs = TK - (TK - 3) * fly;
  const uiIn = interpolate(f, [62, 74], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ backgroundColor: KA_SKY_TOP, overflow: 'hidden' }}>
      <AbsoluteFill style={{ translate: `${cam.x}px ${cam.y}px` }}>
        {/* gök: kapağın üstü + yıldızlar */}
        {Array.from({ length: 22 }, (_, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: ((i * 97) % 1000) * 1.08,
              top: ((i * 61) % 1000) * 0.44,
              width: 5,
              height: 5,
              background: '#fff1c8',
              opacity: 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(f / 9 + i * 0.7)),
            }}
          />
        ))}
        <Skyline
          atlas={atlas}
          f={f}
          lit={lit}
          heroDrop={interpolate(f, [52, 70], [0, 1], clamp)}
          zomb={interpolate(f, [44, 76], [0, 1], { ...clamp, easing: Easing.out(Easing.sin) })}
          style={{
            position: 'absolute',
            left: 0,
            top: ART_TOP,
            opacity: interpolate(f, [0, 14], [0, 1], clamp),
          }}
        />
        {/* 24. kat tabelası okutulunca parlar */}
        <div
          style={{
            position: 'absolute',
            left: (L.tower.x1 + 2) * KS,
            top: ART_TOP + (KA_SIGN_Y - 1) * KS,
            width: 11 * KS,
            height: 9 * KS,
            background: '#fff1a8',
            opacity: interpolate(f, [READ + 5, READ + 7, READ + 18], [0, 0.95, 0], clamp),
          }}
        />
        {/* logo: OF! … İŞ çakılır */}
        <div
          style={{ position: 'absolute', top: logoY, width: W, display: 'flex', justifyContent: 'center' }}
        >
          <span style={{ ...logoStyle(216), ...slam(SLAM_OF), display: 'inline-block' }}>OF!</span>
          <span style={{ ...logoStyle(216), ...slam(SLAM_IS), display: 'inline-block' }}>İŞ</span>
        </div>
        <div
          style={{
            position: 'absolute',
            top: logoY + 250,
            width: W,
            textAlign: 'center',
            fontFamily: BODY,
            fontWeight: 800,
            fontSize: 58,
            color: '#fbf7ee',
            WebkitTextStroke: `12px ${C.outline}`,
            paintOrder: 'stroke fill',
            opacity: interpolate(f, [62, 70], [0, 1], clamp),
            translate: `0 ${interpolate(f, [62, 70], [16, 0], clamp)}px`,
          }}
        >
          Beyaz yaka paça hayatta kal.
        </div>
        <div
          style={{
            position: 'absolute',
            top: logoY + 340,
            width: W,
            textAlign: 'center',
            fontFamily: BODY,
            fontWeight: 800,
            fontSize: 32,
            letterSpacing: 5,
            color: '#e9c75a',
            WebkitTextStroke: `8px ${C.outline}`,
            paintOrder: 'stroke fill',
            opacity: interpolate(f, [68, 76], [0, 1], clamp),
          }}
        >
          ATAŞEHİR · 24. KAT · KARTAL YUVASI
        </div>
        {/* plaza girişi */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: floorTop,
            width: W,
            height: 2000,
            background: '#1a1626',
          }}
        />
        <div style={{ opacity: uiIn, translate: `0 ${Math.round((1 - uiIn) * 60)}px` }}>
          <div
            style={{
              position: 'absolute',
              left: W / 2 - 330,
              top: tsTop + TS_H * TK - 30,
              width: 660,
              height: 60,
              borderRadius: '50%',
              background: '#0b0a10',
              opacity: 0.6,
            }}
          />
          <PixelImage
            src={read ? tsOpen : tsClosed}
            scale={TK}
            style={{ position: 'absolute', left: tsLeft, top: tsTop }}
          />
          {/* LED parlaması */}
          <div
            style={{
              position: 'absolute',
              left: tsLeft + 10 * TK,
              top: tsTop + 2.5 * TK,
              width: 5 * TK,
              height: 3 * TK,
              background: read ? '#5be0a3' : '#ff5d73',
              opacity: read ? 0.55 : 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(f / 4)),
            }}
          />
          <PixelImage
            src={badgeCv}
            scale={1}
            style={{
              position: 'absolute',
              left: Math.round(bx - (BADGE_W * bs) / 2),
              top: Math.round(by - (BADGE_H * bs) / 2),
              width: BADGE_W * bs,
              height: BADGE_H * bs,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: tsTop + TS_H * TK + 34,
              width: W,
              textAlign: 'center',
              fontFamily: PIX,
              fontWeight: 700,
              fontSize: 76,
              letterSpacing: 6,
              color: read ? C.mint : C.postit,
              WebkitTextStroke: `12px ${C.outline}`,
              paintOrder: 'stroke fill',
              opacity: read ? 1 : 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(f / 5)),
            }}
          >
            {read ? 'ONAYLANDI' : 'KARTINI OKUT'}
          </div>
        </div>
      </AbsoluteFill>
      {/* geçiş: beyaz parlama */}
      <AbsoluteFill
        style={{
          backgroundColor: '#fff8e0',
          opacity: interpolate(f, [READ + 16, READ + 22, SKYLINE_LEN], [0, 1, 1], clamp),
        }}
      />
    </AbsoluteFill>
  );
};
