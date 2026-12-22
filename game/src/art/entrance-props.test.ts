import { describe, expect, it } from 'vitest';
import { BEDO_ENTRANCE } from './bedo-entrance';
import { CEO_ENTRANCE } from './ceo-entrance';
import { HAYRO_ENTRANCE } from './hayro-entrance';
import { IK_ENTRANCE } from './ik-entrance';
import { KILIT_ENTRANCE } from './kilitcioglu-entrance';
import { MUTE_ENTRANCE } from './mute-entrance';
import { SIZI_ENTRANCE } from './sizi-entrance';

// 2026-12-22: Mute Bey'in davet kartları başka bir işte silindi, `frames[i]` boş kaldı; girişi önceden üreten UIScene
// her karede hata verdi ve Survivor'ın çizimi dondu. Boş kare burada yakalanır.
describe('boss girişinde savrulan eşya kareleri', () => {
  it.each(
    Object.entries({
      BEDO_ENTRANCE,
      CEO_ENTRANCE,
      HAYRO_ENTRANCE,
      IK_ENTRANCE,
      KILIT_ENTRANCE,
      MUTE_ENTRANCE,
      SIZI_ENTRANCE,
    }),
  )('%s: her kare çizilir ve doludur', (_, a) => {
    expect(a.prop!.frames.length).toBeGreaterThan(0);
    for (const f of a.prop!.frames) {
      const d = f().pixels();
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
      expect(n).toBeGreaterThan(20);
    }
  });
});
