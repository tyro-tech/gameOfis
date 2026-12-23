import { BEDO_ENTRANCE } from './bedo-entrance';
import { CEO_ENTRANCE } from './ceo-entrance';
import type { EntranceArt, EntranceSpec } from './entrance-art';
import { HAYRO_ENTRANCE } from './hayro-entrance';
import { IK_ENTRANCE } from './ik-entrance';
import { KILIT_ENTRANCE } from './kilitcioglu-entrance';
import { MUTE_ENTRANCE } from './mute-entrance';
import { SIZI_ENTRANCE } from './sizi-entrance';

/** İnce piksel sahne: ölçü, süre ve ses kaydı aynı; kareler `ent_<tür>` sayfasından, birim başına 2 piksel. */
const ink = ({ frames: _, prop, ...a }: EntranceArt): EntranceSpec => ({
  ...a,
  px: 2,
  prop: prop && { n: prop.n, px: 2 },
});
/**
 * Boss sahnesi kaydı (iç kimlik → veri). `*-ink-figure.ts`'teki `*_INK_ENTRANCE` ile aynı olduğunu `boss-pages.test.ts`
 * sınar; çizim dosyaları oyuna girmez (yalnız atlas aracı okur).
 */
export const ENTRANCES: Readonly<Record<string, EntranceSpec>> = {
  mute: ink(MUTE_ENTRANCE),
  kuyruk: ink(HAYRO_ENTRANCE),
  can: ink(IK_ENTRANCE),
  bedo: ink(BEDO_ENTRANCE),
  gm: ink(CEO_ENTRANCE), // Fazla Mesai finali (Yönetim Kurulu) da bununla girer
  m55: ink(KILIT_ENTRANCE),
  sizi: ink(SIZI_ENTRANCE), // Mülakat Günü 18:00 finali (systems/interview-fx.ts)
};
