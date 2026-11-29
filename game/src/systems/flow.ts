import type Phaser from 'phaser';
import { MORNING, type PersonaId } from '../data';
import { CutSettings, morningShort } from './cuts';
import { Save } from './save';
import { TUT_AT } from './tutorial';

/**
 * Sahneler arası akış — prototipteki goMorning(): ilk gün uzun prolog, sonra kısa sabah, sonra mesai.
 * Ara sahneler kapalıysa doğrudan mesai. Çağıran sahne kapanır (Game/UI de durdurulur).
 */
export function goMorning(scene: Phaser.Scene, persona: PersonaId) {
  const sm = scene.scene;
  for (const k of ['Game', 'UI', 'Cut', 'Shop']) if (k !== scene.scene.key && sm.isActive(k)) sm.stop(k);
  const game = { scene: 'Game', data: { persona } };
  // ilk gün, eğitim görülmediyse: prologun metrobüse kadarki panelleri → oynanabilir metrobüs eğitimi
  if (!Save.data.seenTut && Save.data.day === 0) {
    Save.data.seenProlog = true;
    Save.write();
    const tut = { scene: 'Game', data: { persona, tutorial: true } };
    if (CutSettings.skip) return sm.start(tut.scene, tut.data);
    return sm.start('Cut', { list: MORNING.slice(0, TUT_AT), persona, last: 'Metrobüse bin', next: tut });
  }
  if (CutSettings.skip) return sm.start(game.scene, game.data);
  const first = !Save.data.seenProlog;
  if (first) {
    Save.data.seenProlog = true;
    Save.write();
  }
  sm.start('Cut', { list: first ? MORNING : morningShort(), persona, next: game });
}

/** Ana menüye dön (oyun sahnelerini kapat). */
export function toTitle(scene: Phaser.Scene) {
  const sm = scene.scene;
  for (const k of ['Game', 'UI', 'Cut', 'Shop']) if (k !== scene.scene.key && sm.isActive(k)) sm.stop(k);
  sm.start('Title');
}
