import { layers, type EnemyFrame } from './enemy-art';

/**
 * Düşman v2, küçük evrak: mesaj balonu (`wa`), takvim (`cal`), onay dosyası (`onay`), uçan davet (`invite`).
 * Harita tekniği (mail ve bot gibi): harf haritaları, 3–4 ton, tek yüz. Okunur yazı, uygulama rengi/simgesi yok:
 * balon mercan ve papatyalı (yeşil/mavi sohbet balonu değil), takvimde gün kutuları dişe dönüşür. ÖNİZLEME, bağlı değil.
 */
type Set = Record<string, () => EnemyFrame>;

// ---------- mesaj balonu: çenesi durmaz ----------
export const WA_W = 16,
  WA_H = 15;
const WA_KEY: Record<string, string> = {
  P: '#cc6a5c',
  L: '#e08e7e',
  s: '#9e4a48',
  k: '#3a1a22',
  w: '#e9e2d2',
  r: '#e7a196',
  y: '#e3b341',
  g: '#5f9a62',
};
const DAISY = ['.w.', 'wyw', '.w.'],
  TAIL = ['.Pss..', 'Pss...', 's.....'];
const wa = (rows: string[], y: number, flower = 1) =>
  layers(WA_W, WA_H, WA_KEY, [rows, 1, y], [TAIL, 2, y + rows.length - 1], [DAISY, 10, y - flower]);
const WA: Set = {
  // çene kapalı, dişler sıkılı
  wa_0: wa(
    [
      '..LLLLLLLPPP..',
      '.LLPPPPPPPPPs.',
      'LPkkPPPPkkPPPs',
      'LPwkkPPkkwPPPs',
      'LPwkPPPPkwPPPs',
      'LPPkkkkkkkPPPs',
      'PPPkwkwkwkPPss',
      '.PPPkkkkkPPPs.',
      '..ssssssssss..',
    ],
    3,
  ),
  // ağız kocaman, balon uzar
  wa_1: wa(
    [
      '...LLLLLLPP...',
      '.LLPPPPPPPPPs.',
      '.LkkPPPPkkPPs.',
      '.LwkkPPkkwPPs.',
      '.LPkkkkkkkPPs.',
      '.LPkwwwwwkPPs.',
      '.PPkrrrrrkPPs.',
      '.PPkrrrrrkPss.',
      '.PPPkkkkkPPs..',
      '...ssssssss...',
    ],
    2,
  ),
  // nefes alır: balon basık
  wa_2: wa(
    [
      '..LLLLLLLLPP..',
      'LLPPPPPPPPPPPs',
      'LPkkPPPPkkPPPs',
      'LPwkkPPkkwPPPs',
      'LPPPPPPPPPPPPs',
      'PPPPkkkkPPPPss',
      '.PPPPPPPPPPss.',
      '..ssssssssss..',
    ],
    4,
  ),
  wa_hit_0: wa(
    [
      '..LLLLLLLPPP..',
      '.LwwwPPwwwPPs.',
      'LPwkwPPwkwPPPs',
      'LPwwwPPwwwPPPs',
      'LPPPPkkkPPPPPs',
      'LPPPPkrkPPPPPs',
      'PPPPPkkkPPPPss',
      '.PPPPPPPPPPss.',
      '..ssssssssss..',
    ],
    3,
    2,
  ),
  // balon patlar: parçalar dağılır, papatya havada
  wa_death_0: layers(
    WA_W,
    WA_H,
    WA_KEY,
    [['.LL', 'LP.'], 2, 2],
    [['PP.', '.Ps'], 11, 3],
    [['Ls', 'P.'], 1, 7],
    [['.s', 'Ps'], 13, 8],
    [['P..', 'PPs'], 3, 11],
    [['.Ps', 'ss.'], 10, 11],
    [DAISY, 6, 5],
  ),
  // geriye sönük lastik ve dimdik papatya kalır
  wa_death_1: layers(
    WA_W,
    WA_H,
    WA_KEY,
    [['.LLLPPPPP.', 'LPkPPkPPPs', '.ssssssss.'], 3, 11],
    [['.g.', '.g.', 'gg.'], 7, 8],
    [DAISY, 7, 5],
  ),
};

// ---------- takvim: tepine tepine gelir ----------
export const CAL_W = 16,
  CAL_H = 19;
const CAL_KEY: Record<string, string> = {
  n: '#3a3d4c',
  R: '#b83f49',
  r: '#d3616a',
  d: '#7f2834',
  P: '#c5c2c6',
  L: '#dad8d8',
  s: '#96939f',
  k: '#231d28',
  w: '#ece8dd',
  b: '#2f2b38',
  B: '#4a4556',
};
const PAGE = (mouth: string[]) => [
    '..nn......nn..',
    'rrnnRRRRRRnnRd',
    'rRRRRRRRRRRRRd',
    'dddddddddddddd',
    'LPkkPPPPPPkkPs',
    'LPPkkPPPPkkPPs',
    'LPPwkPPPPwkPPs',
    ...mouth,
    'PPPPPPPPPPPLL.',
    'sssssssssssL..',
  ],
  /** gün kutuları ağızda diş olur */
  TEETH = ['LPkkkkkkkkkkPs', 'LPkwkwkwkwkkPs', 'LPkkkkkkkkkkPs'],
  GROWL = ['LPPPPPPPPPPPPs', 'LPkkkkkkkkkkPs', 'LPkwkwkwkwkkPs'],
  LEG = ['bB', 'bB', 'bbb'],
  STUB = ['bB', 'bbb'];
const cal = (
  y: number,
  mouth: string[],
  a: [string[], number, number],
  b: [string[], number, number],
  skew = 0,
) => layers(CAL_W, CAL_H, CAL_KEY, a, b, [PAGE(mouth), 1, y, skew]);
const CAL: Set = {
  cal_0: cal(3, TEETH, [STUB, 3, 16], [STUB, 10, 16]),
  cal_1: cal(1, GROWL, [LEG, 3, 15], [['bB', 'bbb'], 11, 13], 0.6),
  cal_2: cal(3, TEETH, [STUB, 4, 16], [STUB, 9, 16]),
  cal_3: cal(1, GROWL, [['bB', 'bbb'], 2, 13], [LEG, 10, 15], -0.6),
  cal_hit_0: cal(
    2,
    ['LPPPPPPPPPPPPs', 'LPPPPkkkkPPPPs', 'LPPPPkkkkPPPPs'],
    [LEG, 2, 15],
    [STUB, 11, 14],
    -0.8,
  ),
  // yaprağı kopar; altından aynı takvim çıkar
  cal_death_0: layers(
    CAL_W,
    CAL_H,
    CAL_KEY,
    [STUB, 3, 16],
    [STUB, 10, 16],
    [
      [
        '..nn......nn..',
        'rrnnRRRRRRnnRd',
        'dddddddddddddd',
        'LPPkkPPPPkkPPs',
        'LPPPPPPPPPPPPs',
        'LPPPPkkkkPPPPs',
        'sssssssssssss.',
      ],
      1,
      9,
    ],
    [['..LLLLPP.', '.LkPPkPs.', 'LPPkkPs..', '.ssss....'], 4, 2, -1],
  ),
  // sırtüstü serilir, kendi yaprağı üstünü örter
  cal_death_1: layers(
    CAL_W,
    CAL_H,
    CAL_KEY,
    [['bb', 'bb'], 1, 15],
    [['.RRRRRRRRRRRR.', 'rRnRRRRRRRRnRd', 'dddddddddddddd'], 1, 15],
    [['..LLLLLLL..', 'LLPkkPkkPPs', 'PPPPkkkPPPs', '.ss.sssss..'], 2, 12],
  ),
};

// ---------- onay dosyası: bıkkın memur ----------
export const ONAY_W = 15,
  ONAY_H = 16;
const ONAY_KEY: Record<string, string> = {
  Y: '#c08c2c',
  L: '#d6aa46',
  d: '#8f651f',
  D: '#6b4a18',
  w: '#bebab3',
  W: '#aaa6a6',
  k: '#2b2026',
  e: '#ece8dc',
  R: '#b83a45',
  r: '#d8646b',
  b: '#33303c',
  B: '#4e4a5a',
};
const FOLD = (eyes: string[], mouth: string) => [
    'LLLLL.wwwwww.',
    'LYYYYdwwwwwWW',
    'LLLLLLLLLLLLd',
    'LYYYYYYYYYYYd',
    ...eyes,
    'LYYYYYYYYYYYd',
    mouth,
    'LYYYYYYYYYYYd',
    'YYYYYYYYYYYdd',
    '.ddddddddddd.',
  ],
  BORED = ['LYkkkYYkkkYYd', 'LYeekYYeekYYd'],
  BLINK = ['LYYYYYYYYYYYd', 'LYkkkYYkkkYYd'],
  SEAL = ['.rR.', 'rRRR', 'RRRR', '.RR.'];
const onay = (y: number, rows: string[], L: [number, number], R: [number, number], skew = 0) =>
  layers(
    ONAY_W,
    ONAY_H,
    ONAY_KEY,
    [['bB', 'bbb'], L[0], L[1]],
    [['bB', 'bbb'], R[0], R[1]],
    [rows, 1, y, skew],
    [SEAL, 9, y + 7],
  );
const ONAY: Set = {
  onay_0: onay(1, FOLD(BORED, 'LYYYkkkkYYYYd'), [2, 13], [8, 13]),
  onay_1: onay(2, FOLD(BORED, 'LYYYkkkkYYYYd'), [4, 13], [7, 13]),
  onay_2: onay(1, FOLD(BLINK, 'LYYYkkkkYYYYd'), [3, 12], [9, 13]),
  onay_3: onay(2, FOLD(BORED, 'LYYYkkkkYYYYd'), [3, 13], [8, 13]),
  onay_hit_0: onay(2, FOLD(['LYeeeYYeeeYYd', 'LYekeYYekeYYd'], 'LYYYYkkYYYYYd'), [1, 13], [10, 12], -0.8),
  // açılır, evrak fışkırır
  onay_death_0: layers(
    ONAY_W,
    ONAY_H,
    ONAY_KEY,
    [['wwwW', 'wWWw', 'wwwW'], 1, 2, 0.8],
    [['wwww', 'WWWw', 'wwwW'], 9, 2, -0.8],
    [['wwwW', 'wWWw'], 5, 5],
    [['LLLLLLLLLLLLd', 'LYYYYYYYYYYYd', 'LYkkYYYkkYYYd', 'YYYYkkkYYYYdd', '.ddddddddddd.'], 1, 9],
    [SEAL, 9, 10],
  ),
  // yere yatar; mühür nihayet basılmıştır
  onay_death_1: layers(
    ONAY_W,
    ONAY_H,
    ONAY_KEY,
    [['..wwwwwwww..', 'LLLLLLLLLLLLd', 'YYYYYYYYYYYYd', 'ddddddddddddD'], 1, 11],
    [['..DD..', '.DLDD.', '..DD..', '..DD..', 'rRRRRR', 'RRRRRR'], 4, 5],
  ),
};

// ---------- uçan davet: kurdeleli kart, fırıl fırıl döner ----------
export const INVITE_S = 20;
const INV_KEY: Record<string, string> = {
  P: '#b0a999',
  L: '#c9c3b5',
  s: '#857f70',
  g: '#b98a3a',
  k: '#2b2026',
  e: '#ece8dc',
  R: '#b23a5e',
  r: '#d8668a',
  D: '#7a2440',
};
const BOW = ['.rr..rr.', 'rRRrrRRr', '.RD..DR.'],
  FRONT = [
    'LLLLLLLLLLLs',
    'LggggggggggS'.replace('S', 's'),
    'LgkkPPPPkkgs',
    'LgPkkPPkkPgs',
    'LgPekPPekPgs',
    'LgPPPPPPPPgs',
    'LgkPPPPPPkgs',
    'LgPkkkkkkPgs',
    'LgPPkeekPPgs',
    'LgPPPkkPPPgs',
    'Lggggggggggs',
    'ssssssssssss',
  ],
  SIDE = [
    'LLLLLLLs',
    'Lggggggs',
    'LgkPPkgs',
    'LgekPegs',
    'LgPPPPgs',
    'LgkPPkgs',
    'LgPkkPgs',
    'LgPekPgs',
    'LgPPPPgs',
    'LgPPPPgs',
    'Lggggggs',
    'ssssssss',
  ],
  EDGE = Array.from({ length: 12 }, (_, i) => (i ? 'Ls' : 'LL')),
  BACK = [
    'LLLLLLLLLLLs',
    'LsPPPPPPPPss',
    'LPsPPPPPPsPs',
    'LPPsPPPPsPPs',
    'LPPPsPPsPPPs',
    'LPPPPRRPPPPs',
    'LPPPRrRRPPPs',
    'LPPPPRRPPPPs',
    'LPPPPPPPPPPs',
    'LPPPPPPPPPPs',
    'LPPPPPPPPPPs',
    'ssssssssssss',
  ];
const inv = (rows: string[], y: number, bow = BOW, skew = 0) =>
  layers(
    INVITE_S,
    INVITE_S,
    INV_KEY,
    [rows, 10 - rows[0].length / 2, y, skew],
    [bow, 10 - Math.floor(bow[0].length / 2), y - 2],
  );
const INVITE: Set = {
  invite_0: inv(FRONT, 5),
  invite_1: inv(SIDE, 4, ['.rrr.', 'rRrRr', '.D.D.'], 0.8),
  invite_2: inv(EDGE, 4, ['rr', 'RR', 'RD']),
  invite_3: inv(BACK, 5),
  invite_4: inv(EDGE, 5, ['rr', 'RR', 'RD']),
  invite_5: inv(SIDE, 5, ['.rrr.', 'rRrRr', '.D.D.'], -0.8),
  invite_hit_0: inv(
    [...FRONT.slice(0, 2), 'LgeeePPeeegs', 'LgekePPekegs', 'LgeeePPeeegs', ...FRONT.slice(5, 6)].concat([
      'LgPPkkkkPPgs',
      'LgPPkkkkPPgs',
      ...FRONT.slice(5, 7).map(() => 'LgPPPPPPPPgs'),
      ...FRONT.slice(10),
    ]),
    5,
    BOW,
    -1.2,
  ),
  // buruşur, yere düşer; kurdelesi hâlâ düzgün
  invite_death_0: layers(
    INVITE_S,
    INVITE_S,
    INV_KEY,
    [['..LLPPPP..', '.LPsPPPPs.', 'LPkPsPkPPs', 'LPPkPPsPPs', '.PPkkkPss.', '..ssssss..'], 5, 12],
    [BOW, 6, 9],
  ),
};

export const PAPER_FRAMES: Set = { ...WA, ...CAL, ...ONAY, ...INVITE };
