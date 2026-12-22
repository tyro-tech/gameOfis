/**
 * Prolog sahnelerinin kaydı (Cenk 2026-12-22): burada adı olan sahne yeni düzenle oynar (güvenli kadraj 288×162, dikey telefonda 324×312'ye uzar), olmayan eski 160×90
 * çizimiyle (`art/cutscenes.js`, `story-scenes.ts`, `commute-scenes.ts`) büyütülür; yani sahneler tek tek yayınlanabilir.
 * Yeni sahne = `art/prolog-<ad>.ts` içinde bir `PrologScene` + aşağıya bir satır. Oynatıcı: `scenes/CutScene.ts`.
 */
import type { PersonaId } from '../data';
import type { SceneOpts } from './cutscenes';
import { heroFigure } from './hero-look';
import { homeScene } from './prolog-home';
import { Stage, type PrologScene } from './prolog-kit';
import { bedoArrScene, gmElevScene, gmRevScene, perfScene } from './prolog-boss';
import { escalScene } from './prolog-escal';
import { yemek2Scene, yemekScene } from './prolog-lunch';
import { metroScene } from './prolog-metro';
import { bedoMailScene, inboxScene, officeScene } from './prolog-office';
import { busScene, dolmusScene, servisScene, trafficScene } from './prolog-ride';
import { blackScene, leventScene, streetScene } from './prolog-street';
import { cayScene } from './prolog-tea';
import { turnikeScene } from './prolog-turnike';

export { BOT, PH, PW, SH, SIDE, SW, TOP } from './prolog-kit';
const SCENES: Readonly<Record<string, (id: PersonaId) => PrologScene>> = {
  home: homeScene,
  metro: metroScene,
  turnike: turnikeScene,
  street: streetScene,
  escal: escalScene,
  levent: leventScene,
  bus: busScene,
  dolmus: dolmusScene,
  servis: servisScene,
  traffic: trafficScene,
  black: blackScene,
  cay: cayScene,
  office: officeScene,
  inbox: inboxScene,
  yemek: yemekScene,
  yemek2: yemek2Scene,
  bedoMail: bedoMailScene,
  bedoArr: bedoArrScene,
  gmElev: gmElevScene,
  gmRev: gmRevScene,
  perf: perfScene,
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
  /** Görünen pencere: güvenli kadrajın üst, alt ve yan payı (sanat pikseli; yatay ekranda 0). */
  frame(top: number, bot: number, side: number) {
    this.stage.frame(top, bot, side);
  }
  get size() {
    return { w: this.stage.w, h: this.stage.h };
  }
  private at(sc: string, o: SceneOpts) {
    const key = [sc, o.ev ? 1 : 0, o.wx, o.walk ? 1 : 0, o.alarm ? 1 : 0, o.id, o.clk].join();
    return { key, i: this.next.get(key) ?? 0, s: this.scene(sc) };
  }
  /** İlk kare tek seferde çizilebilir mi (`first` işleri bitti mi)? Bitmediyse oynatıcı kapağı kapalı tutar. */
  ready(sc: string, o: SceneOpts) {
    const { i, s } = this.at(sc, o);
    return i >= Math.min(s.first?.(o) ?? 0, s.warm.length);
  }
  /** Sıradaki sahnelerin eksik karelerinden birini üret; iş kalmadıysa false. */
  warm(list: readonly { sc: string; o: SceneOpts }[]): boolean {
    for (const { sc, o } of list) {
      if (!hasProlog(sc, this.id)) continue;
      const { key, i, s } = this.at(sc, o);
      if (i >= s.warm.length) continue;
      if (s.warm[i](o) !== true) this.next.set(key, i + 1);
      return true;
    }
    return false;
  }
  /**
   * RGBA (küçük uçlu 32 bit) tampona çiz: `new Uint32Array(imageData.data.buffer)`, boyu `size`. `shut` 0..1: göz kapağı
   * (açılış); `fade`: alttan bu kadar satır panel zeminine erir.
   */
  draw(sc: string, t: number, o: SceneOpts, out: Uint32Array, shut = 0, fade = 0) {
    this.scene(sc).draw(this.stage, t, o);
    if (shut > 0) this.stage.lids(shut, 0x0e0c16);
    this.stage.out(out, fade);
  }
}
