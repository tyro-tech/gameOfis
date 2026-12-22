/**
 * Prolog sahnelerinin kaydı (Cenk 2026-12-22): burada adı olan sahne 288×162 yeni düzenle oynar, olmayan eski 160×90
 * çizimiyle (`art/cutscenes.js`, `story-scenes.ts`, `commute-scenes.ts`) büyütülür; yani sahneler tek tek yayınlanabilir.
 * Yeni sahne = `art/prolog-<ad>.ts` içinde bir `PrologScene` + aşağıya bir satır. Oynatıcı: `scenes/CutScene.ts`.
 */
import type { PersonaId } from '../data';
import type { SceneOpts } from './cutscenes';
import { heroFigure } from './hero-look';
import { homeScene } from './prolog-home';
import { Stage, type PrologScene } from './prolog-kit';
import { metroScene } from './prolog-metro';
import { turnikeScene } from './prolog-turnike';

export { PH, PW } from './prolog-kit';
const SCENES: Readonly<Record<string, (id: PersonaId) => PrologScene>> = {
  home: homeScene,
  metro: metroScene,
  turnike: turnikeScene,
};
/** sahnenin yeni çizimi var mı (büyük figürü olmayan persona eski sahneyle oynar) */
export const hasProlog = (sc: string, id: PersonaId) => sc in SCENES && !!heroFigure(id);

/** Bir ara sahne oturumunun yeni sahneleri: kareler ilk soruşta üretilir, `warm` her çağrıda bir iş yapar. */
export class PrologReel {
  private made = new Map<string, PrologScene>();
  private next = new Map<string, number>();
  private stage = new Stage();
  constructor(private id: PersonaId) {}
  private scene(sc: string) {
    let s = this.made.get(sc);
    if (!s) this.made.set(sc, (s = SCENES[sc](this.id)));
    return s;
  }
  /** Sıradaki sahnelerin eksik karelerinden birini üret; iş kalmadıysa false. */
  warm(list: readonly { sc: string; o: SceneOpts }[]): boolean {
    for (const { sc, o } of list) {
      if (!hasProlog(sc, this.id)) continue;
      const { warm } = this.scene(sc),
        key = `${sc}${o.ev ? 1 : 0}${o.wx ?? ''}`,
        i = this.next.get(key) ?? 0;
      if (i >= warm.length) continue;
      this.next.set(key, i + 1);
      warm[i](o);
      return true;
    }
    return false;
  }
  /** RGBA (küçük uçlu 32 bit) tampona çiz: `new Uint32Array(imageData.data.buffer)` */
  draw(sc: string, t: number, o: SceneOpts, out: Uint32Array) {
    this.scene(sc).draw(this.stage, t, o);
    const { px } = this.stage;
    for (let i = 0; i < px.length; i++) {
      const c = px[i];
      out[i] = 0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16);
    }
  }
}
