import { Audio } from '@remotion/media';
import { AbsoluteFill, Sequence, interpolate, staticFile } from 'remotion';
import './lib/fonts';
import { beat } from './lib/beat';
import { ColdOpen } from './scenes/ColdOpen';
import { EndCard, END_LEN } from './scenes/EndCard';
import { Gameplay, GAME_LEN, BossPart, BOSS_LEN, CARD_AT, BOSS_AT, Wipe } from './scenes/Gameplay';
import { HERO_COL } from '../../game/src/ui/heroArt';
import { HERO_LEN, HeroCuts, CUT_AT } from './scenes/HeroCuts';
import { LOCKED_LEN, Locked } from './scenes/Locked';
import { SKYLINE_LEN, SkylineScene } from './scenes/Skyline';

/**
 * OF!İŞ tanıtım videosu: 30 sn, 1080×1920 (dikey; mağaza önizlemesi / Reels / Shorts), 30 fps.
 * Kesmeler başlık müziğinin vuruş ızgarasında (lib/beat.ts). Sahne sırası:
 *   05:40 → Ataşehir + logo + kart → 4 kahraman → +6 kilitli → oynanış → boss → kapanış.
 */
export const T = {
  cold: 0,
  sky: beat(4), // 90
  heroes: beat(10), // 218
  locked: beat(18), // 388
  game: beat(20), // 430
  boss: beat(28), // 600
  end: beat(28) + 172, // 772
};
export const PROMO_LEN = T.end + END_LEN; // 900

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const Sfx: React.FC<{ at: number; src: string; vol?: number }> = ({ at, src, vol = 0.6 }) => (
  <Sequence from={at} durationInFrames={60} layout="none">
    <Audio src={staticFile(`audio/${src}`)} volume={vol} />
  </Sequence>
);

export const Promo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#000' }}>
    <Sequence from={T.cold} durationInFrames={T.sky - T.cold} name="05:40">
      <ColdOpen />
    </Sequence>
    <Sequence from={T.sky} durationInFrames={SKYLINE_LEN} name="Ataşehir + logo">
      <SkylineScene />
    </Sequence>
    <Sequence from={T.heroes} durationInFrames={HERO_LEN} name="Personel">
      <HeroCuts />
    </Sequence>
    <Sequence from={T.locked} durationInFrames={LOCKED_LEN} name="+6 kilitli">
      <Locked />
    </Sequence>
    <Sequence from={T.game} durationInFrames={GAME_LEN} name="Oynanış">
      <Gameplay />
    </Sequence>
    <Sequence from={T.boss} durationInFrames={BOSS_LEN} name="Boss">
      <BossPart />
    </Sequence>
    <Sequence from={T.end} durationInFrames={END_LEN} name="Kapanış">
      <EndCard />
    </Sequence>

    {/* geçiş silmeleri vuruşta, kesmenin tam ortasında (4 kare önce başlar) */}
    <Sequence from={T.game - 4} durationInFrames={9} name="silme → oynanış">
      <Wipe color={HERO_COL.pinar} />
    </Sequence>
    <Sequence from={T.boss - 4} durationInFrames={9} name="silme → boss">
      <Wipe color="#c2384f" />
    </Sequence>
    <Sequence from={T.end - 4} durationInFrames={9} name="silme → kapanış">
      <Wipe color="#ffd84d" />
    </Sequence>

    {/* müzik: başlık parçası 5. karede, boss bölümünde boss parçası, kapanışta başlık parçası yeniden (vuruş başı) */}
    <Sequence from={beat(0)} durationInFrames={T.boss - beat(0)} name="mus_title" layout="none">
      <Audio
        src={staticFile('audio/mus_title.mp3')}
        loop
        volume={(f) =>
          interpolate(
            f,
            [0, 60, T.sky - beat(0), T.boss - beat(0) - 8, T.boss - beat(0)],
            [0, 0.32, 0.6, 0.6, 0],
            clamp,
          )
        }
      />
    </Sequence>
    <Sequence from={T.boss} durationInFrames={BOSS_LEN} name="mus_boss" layout="none">
      <Audio
        src={staticFile('audio/mus_boss.mp3')}
        volume={(f) => interpolate(f, [0, 4, BOSS_LEN - 10, BOSS_LEN], [0, 0.65, 0.65, 0], clamp)}
      />
    </Sequence>
    <Sequence from={T.end} durationInFrames={END_LEN} name="mus_title (kapanış)" layout="none">
      <Audio
        src={staticFile('audio/mus_title.mp3')}
        volume={(f) => interpolate(f, [0, 3, END_LEN - 30, END_LEN], [0, 0.6, 0.6, 0], clamp)}
      />
    </Sequence>

    {/* efektler (oyunun kendi sesleri) */}
    <Sfx at={T.sky + 43} src="boom.wav" vol={0.55} />
    <Sfx at={T.sky + 53} src="boom.wav" vol={0.75} />
    <Sfx at={T.sky + 101} src="pick.wav" vol={0.7} />
    {CUT_AT.map((c) => (
      <Sfx key={c} at={T.heroes + c + 1} src="swing.wav" vol={0.5} />
    ))}
    <Sfx at={T.locked + 21} src="boom.wav" vol={0.6} />
    <Sfx at={T.game + CARD_AT} src="lvl.wav" vol={0.5} />
    <Sfx at={T.boss + BOSS_AT} src="boss.wav" vol={0.45} />
    <Sfx at={T.end + 5} src="boom.wav" vol={0.6} />
    <Sfx at={T.end + 12} src="win.wav" vol={0.5} />
  </AbsoluteFill>
);
