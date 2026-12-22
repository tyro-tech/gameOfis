import type Phaser from 'phaser';
import { COL, FONT_BODY } from './theme';
import { Access } from './access';

/**
 * Mesai Kartı ve HUD gündem rozeti için pixel parçalar (Lodos Erhan, T4): kâğıt not simgesi, ceza/ödül işaretleri,
 * seçim düğmesi, mola panelinin "Bugün" bloğu. Hepsi ASCII harita → tam sayı ölçekli kareler (1 px outline #15171c,
 * ışık sol üst). Renk tek başına anlam taşımasın diye işaret biçimi de ayrışır: zarar kırmızı ▼, ödül sarı ▲.
 */
export type Tone = 'good' | 'bad' | 'none';
export const TONE = {
  bad: { hex: '#ff8f9c', n: 0xff5d73, ink: 0xd6334a },
  good: { hex: '#ffd84d', n: 0xffd84d, ink: 0xc98a00 },
  none: { hex: COL.muted, n: 0xa79fbd, ink: 0x8a8070 },
} as const;

const PAL: Record<string, number> = {
  '#': 0x15171c, // outline
  p: 0xf4f0e6, // kâğıt
  w: 0xffffff, // parlak kenar
  s: 0xd8cfba, // kâğıt gölge
  l: 0x8a8070, // satır
  b: 0x3a66d6, // ataş
  y: 0xffd84d, // başlık şeridi
  r: 0xff4d5e, // lanet noktası
  R: 0xb3243a, // nokta gölge
  k: 0x15171c,
  c: 0xd63a52, // seçili radyo (kâğıtta kırmızı kalem)
  t: 0xffffff, // radyo tiki
  g: 0x15171c, // radyo halka
};

/** Kâğıt not (10×12): ataşlı, sarı başlık şeridi, satırlar. ×2 = 20×24 px. */
const noteRow = (inner: string) => `#w${inner}s#`;
const NOTE = [
  '..#bbbb#..',
  '###bbbb###',
  noteRow('pppppp'),
  noteRow('yyyyyy'),
  noteRow('pppppp'),
  noteRow('llllll'),
  noteRow('pppppp'),
  noteRow('llllpp'),
  noteRow('pppppp'),
  noteRow('llllll'),
  noteRow('pppppp'),
  '##########',
];
/** Lanet noktası (6×6): kırmızı, koyu çizgili, sol üstte parıltı. */
const DOT = ['.####.', '#wrrR#', '#rrrR#', '#rrRR#', '#rRRR#', '.####.'];
/** ▼ zarar (7×4), ▲ ödül, – etkisiz (5×2) */
const DOWN = ['#######', '.#####.', '..###..', '...#...'];
const UP = ['...#...', '..###..', '.#####.', '#######'];
const DASH = ['#####', '#####'];
/** radyo (8×8): boş halka / seçili (dolu + tik) */
const RING = ['..gggg..', '.g....g.', 'g......g', 'g......g', 'g......g', 'g......g', '.g....g.', '..gggg..'];
const RING_ON = [
  '..cccc..',
  '.cccccc.',
  'cccccctc',
  'ccccctcc',
  'ctcctccc',
  'ccttcccc',
  '.cccccc.',
  '..cccc..',
];

function paint(
  g: Phaser.GameObjects.Graphics,
  rows: string[],
  x: number,
  y: number,
  sc: number,
  col?: number,
) {
  rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === '.') return;
      const c = col !== undefined && ch === '#' ? col : (PAL[ch] ?? PAL.k);
      g.fillStyle(c, 1).fillRect(x + i * sc, y + j * sc, sc, sc);
    }),
  );
}

/** Kâğıt not simgesi; `dot` varsa sağ üstte kırmızı lanet noktası. (0,0) sol üst; boyut `noteSize(sc)`. */
export function noteIcon(scene: Phaser.Scene, x: number, y: number, sc: number, dot = false) {
  const g = scene.add.graphics();
  paint(g, NOTE, x, y, sc);
  if (dot) paint(g, DOT, x + (NOTE[0].length - 3) * sc, y - 2 * sc, sc);
  return g;
}
/** Kırmızı lanet noktası (6×6 sanat pikseli) verilen Graphics'e. */
export function curseDot(g: Phaser.GameObjects.Graphics, x: number, y: number, sc: number) {
  paint(g, DOT, x, y, sc);
}
export const noteSize = (sc: number) => ({ w: 10 * sc, h: 12 * sc });

/** Ceza/ödül işareti: ▼ kırmızı, ▲ sarı, – gri (8 px yüksekliğinde). Açık zeminde (`paper`) koyu tonlar. */
export function toneMark(scene: Phaser.Scene, x: number, y: number, tone: Tone, paper = false, col?: number) {
  const g = scene.add.graphics(),
    rows = tone === 'bad' ? DOWN : tone === 'good' ? UP : DASH;
  paint(g, rows, x, y, 2, col ?? (paper ? TONE[tone].ink : TONE[tone].n));
  return g;
}
export const MARK_W = 14;

/** Seçim düğmesi (radyo): seçiliyken dolu + tik. 16×16; yeniden çizmek için aynı `g` ile çağır. */
export function drawRadio(g: Phaser.GameObjects.Graphics, x: number, y: number, on: boolean) {
  g.clear();
  paint(g, on ? RING_ON : RING, x, y, 2);
}

/** Etki satırları (ton → renk + işaret). */
export interface EffLine {
  s: string;
  tone: Tone;
}
/** Mola panelindeki "Bugün" bloğu için bölüm. */
export interface TodaySec {
  tag: string;
  title?: string;
  lines: EffLine[];
}

/** İşaretli etki satırı: işaret + sarmalı metin. Nesneleri ve yüksekliği döner (kapa eklemek çağıranın işi). */
export function effRow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  l: EffLine,
  color: string,
  fsPx: number,
  paper = false,
) {
  const lh = Math.round(fsPx * 1.3),
    mark = toneMark(scene, x, y + Math.round((lh - 8) / 2), l.tone, paper),
    t = scene.add.text(x + MARK_W + 8, y, l.s, {
      fontFamily: FONT_BODY,
      fontSize: `${fsPx}px`,
      fontStyle: '800',
      color,
      wordWrap: { width: w - MARK_W - 8 },
    });
  return { objs: [mark, t], h: Math.max(lh, t.height) };
}

/**
 * Mola paneli "Bugün" bloğu (açık kâğıt zemin): her bölüm küçük etiket + kalın başlık + işaretli etki satırları.
 * Etki metni koyu mürekkep (kâğıtta sarı okunmaz), anlamı işaret verir. `blockH` = yükseklik.
 */
export function todayBlock(scene: Phaser.Scene, left: number, inner: number, secs: TodaySec[]) {
  const c = scene.add.container(0, 0);
  let y = 0;
  secs.forEach((s, i) => {
    if (i) {
      c.add(scene.add.rectangle(left, y + 3, inner, 1, 0x1b1724, 0.16).setOrigin(0));
      y += 10;
    }
    const tag = scene.add.text(left, y + 1, s.tag, {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '800',
      color: '#6b6480',
    });
    c.add(tag);
    let ty = y + tag.height;
    if (s.title) {
      const t = scene.add
        .text(left + inner, y, s.title, {
          fontFamily: FONT_BODY,
          fontSize: Access.fs(14),
          fontStyle: '800',
          color: COL.paperInk,
          align: 'right',
          wordWrap: { width: inner - tag.width - 12 },
        })
        .setOrigin(1, 0);
      c.add(t);
      ty = y + Math.max(tag.height, t.height);
    }
    ty += 4;
    for (const l of s.lines) {
      const r = effRow(scene, left, ty, inner, l, '#2c2640', parseInt(Access.fs(14)), true);
      c.add(r.objs);
      ty += r.h + 3;
    }
    y = ty;
  });
  return Object.assign(c, { blockH: Math.max(0, y - 3) });
}
