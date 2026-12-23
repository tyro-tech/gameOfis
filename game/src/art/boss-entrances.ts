import type Phaser from 'phaser';
import { BEDO_ENTRANCE } from './bedo-entrance';
import { dropPage, loadPage, pageInfo } from './boss-pages';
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
  gm: { ...ink(CEO_ENTRANCE), lean: 'left' }, // telefonun halkası solda; Fazla Mesai finali (Yönetim Kurulu) da bununla girer
  m55: ink(KILIT_ENTRANCE),
  sizi: ink(SIZI_ENTRANCE), // Mülakat Günü 18:00 finali (systems/interview-fx.ts)
};

export const entrancePage = (type: string) => `ent_${type}`;
/** Bu boss'un sahnesi, sayfası yüklüyse. Yüklü değilse null: VS kartı büstle açılır, oyun beklemez. */
export const entranceOf = (scene: Phaser.Scene, type: string) =>
  ENTRANCES[type] && scene.textures.exists(entrancePage(type)) ? ENTRANCES[type] : null;
export const pageOf = (scene: Phaser.Scene, type: string) => pageInfo(scene, entrancePage(type));

/** sahnesi oynamış, bırakılacak sayfalar */
const used = new Set<string>();
/**
 * Sırası gelen boss'ların sayfasını arka planda getirir (UIScene kart açılmadan önce çağırır: açılışta iş yok, boss
 * gelince takılma yok); oynamış ve yakında yeniden gelmeyecek sahnenin dokusunu (3,4–6 MB) bırakır.
 */
export function warmEntrance(scene: Phaser.Scene, types: readonly string[]) {
  for (const t of types) if (ENTRANCES[t]) loadPage(scene, entrancePage(t));
  for (const t of used) {
    used.delete(t);
    if (!types.includes(t)) dropPage(scene, entrancePage(t));
  }
}
/** Kart kapandı: bir sonraki `warmEntrance` sayfayı bırakabilir. */
export const entranceDone = (type: string) => void used.add(type);
/** Gün bitti, sahne kapanıyor: hepsi bırakılır. */
export function dropEntrances(scene: Phaser.Scene) {
  used.clear();
  for (const t in ENTRANCES) dropPage(scene, entrancePage(t));
}
