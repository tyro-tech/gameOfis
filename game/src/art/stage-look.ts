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
 * Telefon A (402×874, k 1): panel x 10–192, cx 284 (kayıttaki `cx` başka derse o), floor 702. PC (1440×900, k 1,5): cx 604, floor 583.
 */
import type { PersonaId } from '../data';
import type { Pt } from './cel';
import type { ArtFrame } from './hero-look';
import { ERHAN_FEET, ERHAN_IDLE, ERHAN_SOLE, stageErhan } from './stage-erhan';
import { ERHAN_MOVE } from './stage-erhan-move';
import { ERHAN_SHADE, erhanStage } from './stage-erhan-scene';
import { HALE_FEET, HALE_FOOT, HALE_IDLE, HALE_SHADE, stageHale } from './stage-hale';
import { HALE_MOVE } from './stage-hale-move';
import { haleStage } from './stage-hale-scene';
import { HUSEYIN_FEET, HUSEYIN_FOOT, HUSEYIN_IDLE, HUSEYIN_SHADE, stageHuseyin } from './stage-huseyin';
import { HUSEYIN_MOVE } from './stage-huseyin-move';
import { huseyinStage } from './stage-huseyin-scene';
import { IBO_FEET, IBO_IDLE, IBO_SOLE, stageIbo } from './stage-ibo';
import { IBO_MOVE } from './stage-ibo-move';
import { iboStage } from './stage-ibo-scene';
import { CANVAS } from './stage-kit';
import { MAHMUT_FEET, MAHMUT_IDLE, MAHMUT_SOLE, stageMahmut } from './stage-mahmut';
import { MAHMUT_MOVE } from './stage-mahmut-move';
import { mahmutStage } from './stage-mahmut-scene';
import { MEHMET_FEET, MEHMET_IDLE, MEHMET_SOLE, stageMehmet } from './stage-mehmet';
import { MEHMET_MOVE } from './stage-mehmet-move';
import { MEHMET_SHADE, mehmetStage } from './stage-mehmet-scene';
import { MURAT_FEET, MURAT_FOOT, MURAT_IDLE, MURAT_SHADE, stageMurat } from './stage-murat';
import { MURAT_MOVE } from './stage-murat-move';
import { muratStage } from './stage-murat-scene';
import { NURI_FEET, NURI_IDLE, NURI_SOLE, stageNuri } from './stage-nuri';
import { NURI_MOVE } from './stage-nuri-move';
import { NURI_SHADE, nuriStage } from './stage-nuri-scene';
import { PINAR_FEET, PINAR_SOLE, stagePinar } from './stage-pinar';
import { PINAR_MOVE } from './stage-pinar-move';
import { ground, pinarStage, timurStage, type Plate, type StageView } from './stage-scenes';
import { SERKAN_FEET, SERKAN_IDLE, SERKAN_SOLE, stageSerkan } from './stage-serkan';
import { SERKAN_MOVE } from './stage-serkan-move';
import { serkanStage } from './stage-serkan-scene';
import { stageTimur, TIMUR_FEET, TIMUR_SOLE } from './stage-timur';
import { TIMUR_MOVE } from './stage-timur-move';

export interface StageLook {
  figure: () => ArtFrame;
  idle: readonly (() => ArtFrame)[];
  /** imza hareketi: karaktere geçince bir kez; son karesinden bekleyişin 0. karesine (poz) geçilir. Kareler `figure` ile
   *  aynı tuval ve çapada (efekt karenin içinde); `ms` toplamı 900–1200, `hit` vuruş karesinin sırası */
  move?: { frames: readonly (() => ArtFrame)[]; ms: readonly number[]; hit: number };
  foot: Pt;
  top: number;
  /** telefon A'da (402 geniş) eksenin sütunu; yoksa 284 */
  cx?: number;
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
    move: PINAR_MOVE,
    foot: [CANVAS.at[0], PINAR_SOLE],
    top: 8,
    scene: lit(pinarStage, PINAR_FEET, '#1d1433'),
    rim: '#ff7fa8',
  },
  timur: {
    figure: () => stageTimur(),
    idle: [() => stageTimur(), () => stageTimur(1)],
    move: TIMUR_MOVE,
    foot: [CANVAS.at[0], TIMUR_SOLE],
    top: 9,
    cx: 279,
    scene: lit(timurStage, TIMUR_FEET, '#071a22'),
    rim: '#ffc94d',
  },
  hale: {
    figure: () => stageHale(),
    idle: HALE_IDLE,
    move: HALE_MOVE,
    foot: HALE_FOOT,
    top: 17,
    scene: lit(haleStage, HALE_FEET, HALE_SHADE),
    rim: '#b48cff',
  },
  huseyin: {
    figure: () => stageHuseyin(),
    idle: HUSEYIN_IDLE,
    move: HUSEYIN_MOVE,
    foot: HUSEYIN_FOOT,
    top: 25,
    scene: lit(huseyinStage, HUSEYIN_FEET, HUSEYIN_SHADE),
    rim: '#ff9a3c',
  },
  murat: {
    figure: () => stageMurat(),
    idle: MURAT_IDLE,
    move: MURAT_MOVE,
    foot: MURAT_FOOT,
    top: 28,
    scene: lit(muratStage, MURAT_FEET, MURAT_SHADE),
    rim: '#ff9a7a',
  },
  erhan: {
    figure: () => stageErhan(),
    idle: ERHAN_IDLE,
    move: ERHAN_MOVE,
    foot: [CANVAS.at[0], ERHAN_SOLE],
    top: 17,
    cx: 286,
    scene: lit(erhanStage, ERHAN_FEET, ERHAN_SHADE),
    rim: '#4fd3ff',
  },
  mehmet: {
    figure: () => stageMehmet(),
    idle: MEHMET_IDLE,
    move: MEHMET_MOVE,
    foot: [CANVAS.at[0], MEHMET_SOLE],
    top: 7,
    scene: lit(mehmetStage, MEHMET_FEET, MEHMET_SHADE),
    rim: '#aab6cc',
  },
  nuri: {
    figure: () => stageNuri(),
    idle: NURI_IDLE,
    move: NURI_MOVE,
    foot: [CANVAS.at[0], NURI_SOLE],
    top: 30,
    cx: 287,
    scene: lit(nuriStage, NURI_FEET, NURI_SHADE),
    rim: '#ffc4d6',
  },
  mahmut: {
    figure: () => stageMahmut(),
    idle: MAHMUT_IDLE,
    move: MAHMUT_MOVE,
    foot: [CANVAS.at[0], MAHMUT_SOLE],
    top: 29,
    scene: lit(mahmutStage, MAHMUT_FEET, '#1c2a14'),
    rim: '#ffb347',
  },
  ibo: {
    figure: () => stageIbo(),
    idle: IBO_IDLE,
    move: IBO_MOVE,
    foot: [CANVAS.at[0], IBO_SOLE],
    top: 29,
    scene: lit(iboStage, IBO_FEET, '#070b10'),
    rim: '#5be0a3',
  },
  serkan: {
    figure: () => stageSerkan(),
    idle: SERKAN_IDLE,
    move: SERKAN_MOVE,
    foot: [CANVAS.at[0], SERKAN_SOLE],
    top: 9,
    scene: lit(serkanStage, SERKAN_FEET, '#141d40'),
    rim: '#6ea8ff',
  },
};
