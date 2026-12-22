/**
 * On bir oynanabilir kahramanın v2 kaydı (Cenk 2026-12-22): çizim dosyalarını `HeroLook` biçimine getirir. Kare sırası
 * çizerin sırasıdır; sahne kareyi buradaki adla (dinleme, imza hareketi, söz) sorar. Yeni persona = aşağıya bir kayıt.
 * Mürekkep setine geçen persona: `<id>-ink-*.ts` + `npm run game:heroes` + `INK_LOOKS`'a tek `ink(...)` satırı.
 * Çizim ve sütun ölçüleri Vitest'te denetlenir (art/hero-look.test.ts).
 */
import type { PersonaId } from '../data';
import type { Pt } from './cel';
import { ERHAN_ANIMS, ERHAN_FIGURE_FACE, ERHAN_FIGURE_FRAMES, ERHAN_FRAMES } from './erhan-art';
import { HALE_ANIMS, HALE_FIGURE_FACE, HALE_FIGURE_FRAMES, HALE_FRAMES } from './hale-art';
import type { ArtFrame, HeroFigure, HeroLook } from './hero-look';
import { HUSEYIN_ANIMS, HUSEYIN_FIGURE_FACE, HUSEYIN_FIGURE_FRAMES, HUSEYIN_FRAMES } from './huseyin-art';
import { IBO_ANIMS, IBO_FIGURE_FACE, IBO_FIGURE_FRAMES, IBO_FRAMES } from './ibo-art';
import { MAHMUT_ANIMS, MAHMUT_FIGURE_FACE, MAHMUT_FIGURE_FRAMES, MAHMUT_FRAMES } from './mahmut-art';
import { MEHMET_ANIMS, MEHMET_FIGURE_FACE, MEHMET_FIGURE_FRAMES, MEHMET_FRAMES } from './mehmet-art';
import { MURAT_ANIMS, MURAT_FIGURE_FACE, MURAT_FIGURE_FRAMES, MURAT_FRAMES } from './murat-art';
import { NURI_ANIMS, NURI_FIGURE_FACE, NURI_FIGURE_FRAMES, NURI_FRAMES } from './nuri-art';
import { PINAR_ANIMS, PINAR_FIGURE_FACE, PINAR_FIGURE_FRAMES, PINAR_FRAMES } from './pinar-art';
import { SERKAN_ANIMS, SERKAN_FIGURE_FACE, SERKAN_FIGURE_FRAMES, SERKAN_FRAMES } from './serkan-art';
import { TIMUR_ANIMS, TIMUR_FIGURE_FACE, TIMUR_FIGURE_FRAMES, TIMUR_FRAMES } from './timur-art';

type Frames = Readonly<Record<string, () => ArtFrame>>;
/** Kareleri kodla çizilen kayıt (atlas değil). */
export type DrawnLook = HeroLook & {
  field: { frames: Frames };
  figure: { frames: readonly (() => ArtFrame)[] };
};
type Seq = Omit<HeroFigure, 'w' | 'h' | 'frames' | 'idle' | 'face'>;
/** Ortak ölçü (bütün çizimler): saha 64×60, çapa (0.5, 44/60); büyük figür 120×92, kare 0 bekleyiş. */
const look = (
  anims: HeroLook['field']['anims'],
  frames: Frames,
  hit: number,
  fig: Frames,
  face: readonly Pt[],
  seq: Seq,
): DrawnLook => ({
  field: { w: 64, h: 60, anchor: { x: 0.5, y: 44 / 60 }, anims, frames, hit },
  figure: { w: 120, h: 92, frames: Object.values(fig), idle: 0, face: face[0], ...seq },
});

/** Kodla çizilen kayıtlar. Mürekkep setine geçen personanınki de kalır: ara sahneler iki kat ayrıntıyı bu çizimden üretir. */
export const DRAWN_LOOKS: Partial<Record<PersonaId, DrawnLook>> = {
  pinar: look(PINAR_ANIMS, PINAR_FRAMES, 2, PINAR_FIGURE_FRAMES, PINAR_FIGURE_FACE, {
    listen: [1],
    move: [
      [2, 190],
      [3, 480],
    ],
    hit: 1,
    talk: [4],
    body: [16, 107],
    wide: [9, 107],
    top: 4,
    burst: [90, 62],
  }),
  // gazeteyi katlar → parmak havada → basar (kâğıt başının üstüne fırlar)
  mahmut: look(MAHMUT_ANIMS, MAHMUT_FRAMES, 3, MAHMUT_FIGURE_FRAMES, MAHMUT_FIGURE_FACE, {
    listen: [1],
    move: [
      [2, 300],
      [3, 240],
      [4, 560],
    ],
    hit: 2,
    talk: [5],
    body: [9, 109],
    wide: [9, 118],
    top: 9,
    burst: [96, 40],
  }),
  ibo: look(IBO_ANIMS, IBO_FRAMES, 3, IBO_FIGURE_FRAMES, IBO_FIGURE_FACE, {
    listen: [1],
    move: [
      [2, 240],
      [3, 260],
      [4, 560],
    ],
    hit: 2,
    talk: [5, 6],
    body: [13, 97],
    wide: [10, 119],
    top: 11,
    burst: [98, 58],
  }),
  // yelpaze → gerilme → atış → "ara beni"
  serkan: look(SERKAN_ANIMS, SERKAN_FRAMES, 2, SERKAN_FIGURE_FRAMES, SERKAN_FIGURE_FACE, {
    listen: [1],
    move: [
      [2, 280],
      [3, 200],
      [4, 460],
      [5, 420],
    ],
    hit: 2,
    talk: [6, 7],
    body: [16, 110],
    wide: [12, 119],
    top: 3,
    burst: [94, 42],
  }),
  // bardak dolar, tek bakış → tepsi parmakta döner → fırlatış
  murat: look(MURAT_ANIMS, MURAT_FRAMES, 4, MURAT_FIGURE_FRAMES, MURAT_FIGURE_FACE, {
    listen: [1],
    move: [
      [2, 460],
      [3, 340],
      [4, 480],
    ],
    hit: 2,
    talk: [5],
    body: [8, 118],
    wide: [17, 118],
    top: 11,
    burst: [96, 26],
  }),
  // göz devirir → kulaklığa dokunur → sessizlik → arkasını döner
  hale: look(HALE_ANIMS, HALE_FRAMES, 2, HALE_FIGURE_FRAMES, HALE_FIGURE_FACE, {
    listen: [1],
    move: [
      [2, 360],
      [3, 200],
      [4, 520],
      [5, 420],
    ],
    hit: 2,
    talk: [6],
    body: [0, 92],
    wide: [0, 104],
    top: 9,
    burst: [100, 20],
  }),
  // not alır; ajanda kapanır → tek tuş → her yer onay mührü → ceketi ilikler
  huseyin: look(HUSEYIN_ANIMS, HUSEYIN_FRAMES, 2, HUSEYIN_FIGURE_FRAMES, HUSEYIN_FIGURE_FACE, {
    listen: [1, 2],
    loop: 2,
    move: [
      [3, 280],
      [4, 300],
      [5, 480],
      [6, 380],
    ],
    hit: 1,
    talk: [7, 8],
    body: [12, 107],
    wide: [1, 107],
    top: 9,
    burst: [92, 46],
  }),
  // yudum, gelen mail, telefonu altlık yapma; avuç toplanır → söz avuçta kalır → söner
  timur: look(TIMUR_ANIMS, TIMUR_FRAMES, 2, TIMUR_FIGURE_FRAMES, TIMUR_FIGURE_FACE, {
    listen: [1, 2, 3],
    move: [
      [4, 220],
      [5, 520],
      [6, 380],
    ],
    hit: 1,
    talk: [7, 8],
    body: [12, 111],
    wide: [14, 119],
    top: 3,
    burst: [88, 46],
  }),
  // parmağını ıslatır, kaldırır, "olmaz" diye başını sallar; toplar → savurur → hava açar
  erhan: look(ERHAN_ANIMS, ERHAN_FRAMES, 2, ERHAN_FIGURE_FRAMES, ERHAN_FIGURE_FACE, {
    listen: [1, 2, 3, 4],
    loop: 2,
    move: [
      [5, 260],
      [6, 500],
      [7, 380],
    ],
    hit: 1,
    talk: [8, 9],
    body: [18, 110],
    wide: [4, 114],
    top: 6,
    burst: [84, 52],
  }),
  // parmağı kulaklıkta dinler, iki kopyası gelir; üçü kravatını düzeltir → gözlüğü iter → camlar parlar
  mehmet: look(MEHMET_ANIMS, MEHMET_FRAMES, 1, MEHMET_FIGURE_FRAMES, MEHMET_FIGURE_FACE, {
    listen: [1, 2],
    move: [
      [3, 340],
      [4, 460],
      [5, 520],
    ],
    hit: 1,
    talk: [6, 7],
    body: [15, 103],
    wide: [10, 116],
    top: 10,
    burst: [86, 58],
  }),
  // gülü koklar → uzatır → eğilir → iki yana açılır; saldırıda gül 3. karede elden çıkmış olur
  nuri: look(NURI_ANIMS, NURI_FRAMES, 3, NURI_FIGURE_FRAMES, NURI_FIGURE_FACE, {
    listen: [1, 2],
    move: [
      [3, 260],
      [4, 380],
      [5, 360],
      [6, 420],
    ],
    hit: 1,
    talk: [7, 8],
    body: [9, 106],
    wide: [4, 114],
    top: 12,
    burst: [92, 30],
  }),
};

/** Mürekkep figürünün çizimden ölçülen yerleri; `listen`, `loop`, `move`, `talk` yazılmazsa kodla çizilen kayıttan. */
type InkFig = Pick<Seq, 'body' | 'wide' | 'top' | 'burst'> & Partial<Seq>;
/**
 * Mürekkep seti (atlas `heroes`): saha 64×60, figür 240×184, avatar 64×72. Kare adları, sayıları ve sahadaki elden çıkış
 * karesi kodla çizilen kaydınki; `extra` = sıra dışı figür kareleri (`<id>f_<ad>`; indisleri sıradaki karelerden sonra).
 */
const ink = (id: PersonaId, fig: InkFig, extra: readonly string[] = []): HeroLook => {
  const { field, figure } = DRAWN_LOOKS[id]!,
    { listen, loop, move, hit, talk } = figure;
  return {
    field: { ...field, frames: null },
    figure: {
      w: 240,
      h: 184,
      frames: [...figure.frames.map((_, i) => `${id}f_${i}`), ...extra.map((x) => `${id}f_${x}`)],
      idle: 0,
      face: [104, 78],
      ...{ listen, loop, move, hit, talk },
      ...fig,
    },
    avatar: `${id}_avatar`,
  };
};

/** Mürekkep setine geçenler (atlas); buradaki kayıt oyunda çizilenin yerine geçer. */
const INK_LOOKS: Partial<Record<PersonaId, HeroLook>> = {
  // yudum, sonra bakış; gerilme → fırlatma; story çekerken ağzı oynar
  pinar: ink(
    'pinar',
    { listen: [1, 5], talk: [6, 4], body: [17, 180], wide: [0, 240], top: 3, burst: [196, 90] },
    ['listen', 'talk'],
  ),
  ibo: ink('ibo', { body: [29, 182], wide: [6, 238], top: 24, burst: [196, 118] }),
  // ek kare `said`: lafı bitince ağzı kapanır
  mahmut: ink('mahmut', { talk: [5, 6], body: [14, 224], wide: [0, 240], top: 24, burst: [180, 40] }, [
    'said',
  ]),
  murat: ink('murat', { body: [29, 224], wide: [24, 226], top: 23, burst: [168, 44] }),
  hale: ink('hale', { talk: [6, 7], body: [1, 182], wide: [0, 216], top: 12, burst: [193, 61] }, ['said']),
  serkan: ink('serkan', { body: [25, 225], wide: [0, 240], top: 4, burst: [178, 44] }),
  huseyin: ink('huseyin', { body: [29, 204], wide: [18, 206], top: 20, burst: [160, 146] }),
  mehmet: ink('mehmet', { body: [28, 182], wide: [0, 240], top: 21, burst: [87, 71] }),
  erhan: ink('erhan', { talk: [8, 9, 10], body: [28, 218], wide: [1, 218], top: 12, burst: [176, 142] }, [
    'said',
  ]),
  timur: ink('timur', { body: [30, 206], wide: [30, 206], top: 4, burst: [172, 86] }),
  nuri: ink('nuri', { body: [21, 180], wide: [0, 240], top: 25, burst: [181, 78] }),
};

export const HERO_LOOKS: Partial<Record<PersonaId, HeroLook>> = { ...DRAWN_LOOKS, ...INK_LOOKS };
