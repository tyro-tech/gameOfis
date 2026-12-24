/**
 * Sahneli karakter seçimi: boydan figür + kendi sahnesi, tek kayıt (Cenk 2026-12-24, telefon A düzeni). Yeni persona =
 * buraya bir kayıt; kaydı olmayan persona eski görünümle çalışır.
 *
 *   STAGE[id]?.figure()   292×592 kare, 1 çizim pikseli = 1 kare pikseli. Çizimi 1–5 sn sürer: oyunda ÇİZİLMEZ, `heroes`
 *                         atlası gibi önceden gömülür. `idle` bekleyiş kareleri (ilki `figure` ile aynı).
 *   foot                  [eksen sütunu, taban satırı] (kare pikseli): figürün bu noktası sahnenin [cx, floor] noktasına
 *                         oturur → sol üst köşe = [cx − foot[0], floor − foot[1]].
 *   top                   ilk dolu satır (kare pikseli); boy = foot[1] − top. Bütün figürler aynı ölçekte: kısa boylu
 *                         olan aynı zeminde kısa durur, ekrana göre büyütülmez.
 *   scene(v)              ekranı dolduran arka plan, temas gölgesi içinde. `v` çizim pikselinde: w = css en / k,
 *                         h = css boy / k (k = bir çizim pikselinin css boyu: telefon 1, 1440×900 1,5), cx ve floor
 *                         figürün yeri. 40–110 ms: ekran boyu değişince bir kez çizilir, gerilmez.
 *
 * Telefon A (402×874, k 1): panel x 10–192, cx 284 (Timur 279), floor 702. PC (1440×900, k 1,5): cx 604, floor 583.
 */
import type { PersonaId } from '../data';
import type { Pt } from './cel';
import type { ArtFrame } from './hero-look';
import { HALE_FEET, HALE_FOOT, HALE_IDLE, HALE_SHADE, stageHale } from './stage-hale';
import { haleStage } from './stage-hale-scene';
import { HUSEYIN_FEET, HUSEYIN_FOOT, HUSEYIN_IDLE, HUSEYIN_SHADE, stageHuseyin } from './stage-huseyin';
import { huseyinStage } from './stage-huseyin-scene';
import { CANVAS } from './stage-kit';
import { MURAT_FEET, MURAT_FOOT, MURAT_IDLE, MURAT_SHADE, stageMurat } from './stage-murat';
import { muratStage } from './stage-murat-scene';
import { PINAR_FEET, PINAR_SOLE, stagePinar } from './stage-pinar';
import { ground, pinarStage, timurStage, type Plate, type StageView } from './stage-scenes';
import { stageTimur, TIMUR_FEET, TIMUR_SOLE } from './stage-timur';

export interface StageLook {
  figure: () => ArtFrame;
  idle: readonly (() => ArtFrame)[];
  foot: Pt;
  top: number;
  scene: (v: StageView) => ArtFrame;
  /** arka ışığın rengi: kilitli siluette yalnız bu kalır */
  rim: string;
}
/** sahne + figürün yere düşen gölgesi */
const lit =
  (draw: (v: StageView) => Plate, feet: [number, number, number][], shade: string) =>
  (v: StageView): ArtFrame => {
    const g = draw(v);
    ground(
      g,
      feet.map(([x, y, r]) => [v.cx + x, v.floor + y, r]),
      shade,
    );
    return g;
  };

export const STAGE: Partial<Record<PersonaId, StageLook>> = {
  pinar: {
    figure: () => stagePinar(),
    idle: [
      () => stagePinar(),
      () => stagePinar(0, false, 9),
      () => stagePinar(1, false, 12),
      () => stagePinar(1, false, 4),
      () => stagePinar(0, true),
    ],
    foot: [CANVAS.at[0], PINAR_SOLE],
    top: 8,
    scene: lit(pinarStage, PINAR_FEET, '#1d1433'),
    rim: '#ff7fa8',
  },
  timur: {
    figure: () => stageTimur(),
    idle: [() => stageTimur(), () => stageTimur(1)],
    foot: [CANVAS.at[0], TIMUR_SOLE],
    top: 9,
    scene: lit(timurStage, TIMUR_FEET, '#071a22'),
    rim: '#ffc94d',
  },
  hale: {
    figure: () => stageHale(),
    idle: HALE_IDLE,
    foot: HALE_FOOT,
    top: 17,
    scene: lit(haleStage, HALE_FEET, HALE_SHADE),
    rim: '#b48cff',
  },
  huseyin: {
    figure: () => stageHuseyin(),
    idle: HUSEYIN_IDLE,
    foot: HUSEYIN_FOOT,
    top: 25,
    scene: lit(huseyinStage, HUSEYIN_FEET, HUSEYIN_SHADE),
    rim: '#ff9a3c',
  },
  murat: {
    figure: () => stageMurat(),
    idle: MURAT_IDLE,
    foot: MURAT_FOOT,
    top: 28,
    scene: lit(muratStage, MURAT_FEET, MURAT_SHADE),
    rim: '#ff9a7a',
  },
};
