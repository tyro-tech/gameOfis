import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';

/**
 * Oyundan kare kare yakalanmış kesit (tools/capture.mjs → public/clips/<ad>/0000.jpg). 1080×1920, oyunla aynı 30 fps:
 * video karesi = oyun karesi (kodlama kaybı ve kare kayması yok). `start`: kesitin kaçıncı karesinden başlanır.
 */
export const Clip: React.FC<{ name: string; start?: number; last: number }> = ({ name, start = 0, last }) => {
  const f = useCurrentFrame();
  const i = Math.min(last, start + f);
  return (
    <AbsoluteFill>
      <Img
        src={staticFile(`clips/${name}/${String(i).padStart(4, '0')}.jpg`)}
        style={{ width: '100%', height: '100%' }}
      />
    </AbsoluteFill>
  );
};
