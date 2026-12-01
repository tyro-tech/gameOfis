import { Composition, Folder } from 'remotion';
import { PROMO_LEN, Promo } from './Promo';
import { ColdOpen } from './scenes/ColdOpen';
import { EndCard, END_LEN } from './scenes/EndCard';
import { HERO_LEN, HeroCuts } from './scenes/HeroCuts';
import { LOCKED_LEN, Locked } from './scenes/Locked';
import { SKYLINE_LEN, SkylineScene } from './scenes/Skyline';
import { FPS, H, W } from './lib/theme';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Tanitim" component={Promo} durationInFrames={PROMO_LEN} fps={FPS} width={W} height={H} />
    <Folder name="Sahneler">
      <Composition id="Sabah" component={ColdOpen} durationInFrames={90} fps={FPS} width={W} height={H} />
      <Composition
        id="Atasehir"
        component={SkylineScene}
        durationInFrames={SKYLINE_LEN}
        fps={FPS}
        width={W}
        height={H}
      />
      <Composition
        id="Personel"
        component={HeroCuts}
        durationInFrames={HERO_LEN}
        fps={FPS}
        width={W}
        height={H}
      />
      <Composition
        id="Kilitli"
        component={Locked}
        durationInFrames={LOCKED_LEN}
        fps={FPS}
        width={W}
        height={H}
      />
      <Composition
        id="Kapanis"
        component={EndCard}
        durationInFrames={END_LEN}
        fps={FPS}
        width={W}
        height={H}
      />
    </Folder>
  </>
);
