/**
 * Playtest kaydının sahne bağı (T23; saf kısım `systems/playtest-log.ts`). GameScene'de yalnız birkaç kanca çağrısı:
 * `tick` (step başı), `hurt` (damagePlayer), `pick` (choose), `ptEnd` (end). Terfi ekranı kapanışı (`chosen`),
 * Fazla Mesai başlangıcı/bitişi (`otStart`, `otOver`) ve yarıda bırakma (`shutdown`) sahne olaylarından.
 */
import type { GameScene } from '../scenes/GameScene';
import { Save } from './save';
import { PtRecorder, ptEnabled, pushRun, type KV, type PtResult } from './playtest-log';

/** yarıda bırakılan mesai bundan kısaysa kaydedilmez (sn, simülasyon) */
const QUIT_MIN_SECS = 20;

const store = (): KV | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};

/** Kayıt açıksa (ya da test zorladıysa) mesainin kaydedicisi; eğitim/yolculukta yok. */
export function ptAttach(g: GameScene, force: boolean): PtRecorder | null {
  const q = typeof location !== 'undefined' ? location.search : '';
  if (g.tutorial || !(force || ptEnabled(q, store()))) return null;
  const rec = new PtRecorder(
    {
      day: Save.data.day,
      week: Save.weekNo(),
      dayIdx: Save.dayIdx(),
      agenda: g.agenda ?? null,
      curse: g.curse ?? null,
      grade: g.grade || 0,
      contract: g.contract ?? null,
    },
    g,
  );
  const chosen = () => rec.promoted(g);
  const otStart = () => rec.begin(g, g.ot?.entry);
  const otOver = (r: { how: PtResult }) => ptEnd(g, r.how);
  g.events.on('chosen', chosen);
  g.events.on('otStart', otStart);
  g.events.on('otOver', otOver);
  g.events.once('shutdown', () => {
    if (!rec.done && rec.secs >= QUIT_MIN_SECS) ptEnd(g, 'quit');
    g.events.off('chosen', chosen);
    g.events.off('otStart', otStart);
    g.events.off('otOver', otOver);
  });
  return rec;
}

/** Mesai bitti: girdi kayda (halka tampon). */
export function ptEnd(g: GameScene, result: PtResult) {
  const rec = g.ptlog,
    kv = store();
  if (!rec || !kv) return;
  const e = rec.finish(g, result, new Date());
  if (e) pushRun(kv, e);
}
