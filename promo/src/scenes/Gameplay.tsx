import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from 'remotion';
import { HERO_COL } from '../../../game/src/ui/heroArt';
import { BEAT } from '../lib/beat';
import { Clip } from '../lib/clip';
import { W } from '../lib/theme';

/**
 * 5–6) Oynanış: oyundan kare kare yakalanmış kesitler (tools/capture.mjs; aynı tohum = aynı görüntü).
 * Kesitler vuruşta değişir; geçiş = karakter renginde eğik şerit silmesi (cut-in diliyle aynı).
 * Boss bölümü: Genel Müdür'ün oyun içi gelişi (giriş kartı + ağır çekim) ve dövüş.
 */
export const CLIPS = [
  // ad, persona (geçiş rengi), kesitin başlangıç karesi, uzunluk (kare)
  { name: 'horde', id: 'pinar', start: 20, len: Math.round(3 * BEAT) },
  { name: 'cards', id: 'serkan', start: 6, len: Math.round(3 * BEAT) },
  { name: 'ibo', id: 'ibo', start: 10, len: 0 },
] as const;
export const GAME_LEN = 170;
const lens = (() => {
  const a = CLIPS[0].len,
    b = CLIPS[1].len;
  return [a, b, GAME_LEN - a - b];
})();
const starts = [0, lens[0], lens[0] + lens[1]];
/** terfi kartlarının açıldığı kare (Oynanış içinde; lvl efekti) */
export const CARD_AT = starts[1] + 13; // kesitte kart 19. karede açılır, başlangıç 6
export const BOSS_LEN = 172;
/** boss giriş kartının geldiği kare (Boss bölümü içinde) */
export const BOSS_AT = 7; // kesitte ekran 11. karede kararıyor; başlangıç 4
/** boss kesiti iki parça: giriş kartının durağan ortası atlanır (4–93, sonra 180–263) */
const BOSS_A = { start: 4, len: 89 },
  BOSS_B = { start: 180 }; // Genel Müdür oyuncunun yanında (kırmızı halka)
const LAST: Record<string, number> = { horde: 149, cards: 119, ibo: 99, boss: 319 };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Eğik şerit silmesi: `at` karesinde ekranı soldan sağa geçer (8 kare), ortasında kesit değişir. */
export const Wipe: React.FC<{ color: string }> = ({ color }) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, 8], [-1.4 * W, 1.4 * W], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          left: x - 200,
          top: -400,
          width: W * 0.9,
          height: 2800,
          rotate: '14deg',
          background: color,
          boxShadow: '0 0 0 26px #15171c',
        }}
      />
    </AbsoluteFill>
  );
};

export const Gameplay: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#000' }}>
    {CLIPS.map((c, i) => (
      <Sequence key={c.name} from={starts[i]} durationInFrames={lens[i]}>
        <Clip name={c.name} start={c.start} last={LAST[c.name]} />
      </Sequence>
    ))}
    {CLIPS.slice(1).map((c, i) => (
      <Sequence key={c.name + 'w'} from={starts[i + 1] - 4} durationInFrames={9}>
        <Wipe color={HERO_COL[c.id as keyof typeof HERO_COL]} />
      </Sequence>
    ))}
  </AbsoluteFill>
);

export const BossPart: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#000' }}>
    <Sequence durationInFrames={BOSS_A.len}>
      <Clip name="boss" start={BOSS_A.start} last={LAST.boss} />
    </Sequence>
    <Sequence from={BOSS_A.len}>
      <Clip name="boss" start={BOSS_B.start} last={LAST.boss} />
    </Sequence>
  </AbsoluteFill>
);
