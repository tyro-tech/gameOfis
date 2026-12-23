import { part, INK, addDefs } from './kit.mjs';
export const Z = '#a9cb88',
  ZS = '#7da376',
  ZL = '#d3e6ac',
  ZD = '#5c7f62',
  BAG = '#7a6a96';
addDefs(
  `<pattern id="zh" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><rect width="12" height="2.8" fill="#4f7058"/></pattern>`,
);
let n = 0;
const eye = (x, y, rx, ry, px, py, lid, pr = 8) => {
  const id = `ze${n++}`;
  addDefs(`<clipPath id="${id}"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/></clipPath>`);
  return `<path d="M ${x - rx * 0.9} ${y + ry * 0.8} Q ${x} ${y + ry * 1.75} ${x + rx * 0.9} ${y + ry * 0.8}" fill="${BAG}" opacity="0.75"/>
  <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fdf8dc"/><g clip-path="url(#${id})"><circle cx="${px}" cy="${py}" r="${pr}" fill="${INK}"/><circle cx="${px - 3}" cy="${py - 3}" r="${pr * 0.3}" fill="#fff"/>
  <path d="M ${x - rx - 5} ${y - ry - 5} H ${x + rx + 5} V ${y - ry + lid} Q ${x} ${y - ry + lid + 8} ${x - rx - 5} ${y - ry + lid} Z" fill="${ZS}"/><path d="M ${x - rx - 5} ${y - ry + lid} Q ${x} ${y - ry + lid + 8} ${x + rx + 5} ${y - ry + lid}" fill="none" stroke="${INK}" stroke-width="6"/></g>
  <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="6"/>`;
};
const MOUTHS = {
  // sarkık "eee" ağzı
  oh: `<path d="M -34 58 Q 4 44 46 60 Q 44 104 6 106 Q -32 102 -34 58 Z" fill="#3a1c28" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M -14 100 Q 4 80 30 98 Q 6 110 -14 100 Z" fill="#d9788a"/><path d="M -18 55 L -16 70 L 0 70 L 0 52 Z M 12 52 L 14 66 L 28 66 L 28 55 Z" fill="#fdf8dc" stroke="${INK}" stroke-width="3"/>`,
  // yana kayık ağız
  side: `<path d="M -44 74 Q -8 58 40 66 Q 60 70 56 82 Q 30 98 -10 94 Q -40 92 -44 74 Z" fill="#3a1c28" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M 14 66 L 15 80 L 30 80 L 31 66 Z" fill="#fdf8dc" stroke="${INK}" stroke-width="3"/><path d="M -20 91 Q 0 76 26 92 Q 0 98 -20 91 Z" fill="#d9788a"/>`,
  // kocaman esneme
  yawn: `<path d="M -30 48 Q 6 32 42 50 Q 52 112 8 116 Q -36 112 -30 48 Z" fill="#3a1c28" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M -18 106 Q 6 78 34 104 Q 8 118 -18 106 Z" fill="#d9788a"/><path d="M -10 42 L -9 58 L 6 58 L 6 39 Z" fill="#fdf8dc" stroke="${INK}" stroke-width="3"/><path d="M 14 116 L 14 102 L 27 100 L 28 113 Z" fill="#fdf8dc" stroke="${INK}" stroke-width="3"/>`,
};
const HAIRS = {
  mess: [
    'M -104 -30 Q -122 -118 -72 -146 L -84 -170 L -48 -154 L -44 -186 L -12 -158 L 10 -184 L 26 -156 L 62 -170 L 62 -146 Q 118 -120 104 -30 L 88 -44 Q 84 -86 58 -100 L 40 -82 L 20 -104 L -8 -82 L -32 -104 L -58 -82 Q -84 -76 -88 -40 Z',
    '#3a3440',
    '#5b5268',
  ],
  bob: [
    'M -96 96 Q -136 60 -122 -60 Q -112 -166 0 -168 Q 114 -166 122 -60 Q 134 60 98 96 L 80 60 Q 92 -10 74 -66 Q 10 -70 -30 -112 Q -50 -70 -82 -58 Q -92 0 -80 60 Z',
    '#8a4a34',
    '#b06a46',
  ],
  part: [
    'M -102 -20 Q -120 -120 -72 -150 Q -40 -176 6 -170 L 26 -188 L 34 -168 Q 118 -160 102 -20 L 90 -40 Q 90 -78 70 -92 Q 10 -76 -44 -118 Q -84 -92 -88 -36 Z',
    '#c98f4a',
    '#e6b672',
  ],
  pony: [
    'M -100 -24 Q -112 -140 -14 -160 Q -30 -214 24 -222 Q 74 -222 62 -176 Q 56 -160 40 -156 Q 112 -132 102 -24 L 88 -44 Q 70 -104 6 -112 Q -72 -104 -88 -44 Z',
    '#4a3f66',
    '#6d5f96',
  ],
};
// kafa + omuz; yerel merkez (0,0), boy ≈ 270
export function zombie({
  id,
  x,
  y,
  r = 0,
  s = 1,
  hair = 'mess',
  mouth = 'oh',
  eyes = [
    [-40, -8, 36, 38, -30, 6, 16],
    [46, -4, 27, 30, 40, -2, 10],
  ],
  suit = '#4d5570',
  suitD = '#363c54',
  tie = '#e3233d',
  over = '',
  flip = false,
  neckTilt = 0,
  hairC,
}) {
  const [hd, ...own] = HAIRS[hair];
  const [hf, hh] = hairC ?? own;
  const bodyG =
    `<g transform="rotate(${-r + neckTilt})">` +
    part(
      `${id}bd`,
      'M -56 128 Q -150 150 -186 210 Q -190 420 -120 640 L -96 1500 L 96 1500 L 120 640 Q 190 420 186 210 Q 150 150 56 128 Z',
      suit,
      {
        sw: 9,
        off: [4, 6],
        shade: [['M 60 120 L 240 160 L 240 1500 L 40 1500 Z', suitD]],
        extra: `<path d="M -46 120 L 0 250 L 46 120 Z" fill="#f4f3ee" stroke="${INK}" stroke-width="7"/><path d="M -46 124 L -86 200 L -20 300 L 0 250 Z M 46 124 L 86 200 L 20 300 L 0 250 Z" fill="${suitD}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M -12 168 L 16 166 L 12 194 L 34 300 L 6 330 L -16 300 L -4 194 Z" fill="${tie}" stroke="${INK}" stroke-width="6" stroke-linejoin="round" transform="rotate(9 0 180)"/>`,
      },
    ) +
    part(`${id}nk`, 'M -40 80 L -42 136 Q 0 176 42 136 L 40 80 Z', ZS, {
      sw: 7,
      off: [0, 0],
      shade: [['M -40 80 L 42 80 L 42 124 Q 0 140 -40 120 Z', ZD]],
    }) +
    `</g>`;
  const ear = (m) =>
    part(
      `${id}er${m ? 1 : 0}`,
      m ? 'M 86 -16 Q 118 -34 118 0 Q 116 34 86 30 Z' : 'M -86 -16 Q -118 -34 -118 0 Q -116 34 -86 30 Z',
      m ? ZS : Z,
      { sw: 7, off: [2, 3] },
    );
  const headP = part(
    `${id}hd`,
    'M -92 -40 Q -98 -134 0 -138 Q 98 -134 92 -40 L 90 30 Q 82 118 8 128 Q -74 122 -88 36 Z',
    Z,
    {
      sw: 8,
      off: [4, 6],
      shade: [
        ['M 60 -140 L 58 -30 L 72 30 L 44 90 L 6 140 L 120 140 L 120 -140 Z', ZS],
        ['M 70 -80 L 66 40 L 30 120 L 120 120 L 120 -80 Z', 'url(#zh)', 0.4],
        ['M -84 20 L -64 44 L -58 84 L -80 60 Z', ZL, 0.9],
        ['M -30 -120 L 20 -124 L 10 -96 L -26 -92 Z', ZL, 0.5],
      ],
    },
  );
  const nose = `<path d="M -2 6 Q 18 26 4 34 Q -6 36 -12 30" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
  const brow = `<path d="M -76 -62 L -20 -72 M 26 -62 L 74 -48" stroke="${INK}" stroke-width="12" stroke-linecap="butt"/>`;
  const hairP = part(`${id}hr`, hd, hf, {
    sw: 8,
    off: [3, 5],
    shade: [
      ['M -110 -40 Q -110 -130 -40 -150 Q -84 -110 -86 -40 Z', hh],
      ['M 0 -160 Q 40 -164 60 -150 Q 30 -140 8 -128 Z', hh, 0.8],
    ],
  });
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${flip ? -s : s} ${s})">${bodyG}${hair === 'bob' ? '' : ear(false) + ear(true)}${headP}${eyes.map((e) => eye(...e)).join('')}${brow}${nose}${MOUTHS[mouth]}${hairP}${over}</g>`;
}
export const glasses = `<g transform="rotate(8 0 -6)" fill="#fff" fill-opacity="0.18" stroke="${INK}" stroke-width="9"><rect x="-86" y="-50" width="80" height="78" rx="22"/><rect x="12" y="-48" width="74" height="72" rx="22"/><path d="M -6 -16 Q 4 -24 12 -16" fill="none"/></g>`;
// uzanan kol: (x1,y1) omuz tarafı → (x2,y2) bilek; eşya el uzayında (0,0 bilek, -y ileri)
export function reach({
  id,
  x1,
  y1,
  x2,
  y2,
  bend = 0,
  w = 84,
  suit = '#4d5570',
  suitD = '#363c54',
  item = '',
  s = 1,
  turn = 0,
  flip = 1,
  r = 0,
  g = [0, 0],
  round = false,
}) {
  const dx = x2 - x1,
    dy = y2 - y1,
    L = Math.hypot(dx, dy),
    a = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  const slv = part(
    `${id}sl`,
    `M ${-w * 0.62} ${L} Q ${-w * 0.6 + bend} ${L * 0.5} ${-w * 0.46} 26 L ${w * 0.46} 26 Q ${w * 0.62 + bend} ${L * 0.5} ${w * 0.66} ${L} ${round ? `Q ${w * 0.68} ${L + w * 0.58} 0 ${L + w * 0.6} Q ${-w * 0.64} ${L + w * 0.58} ${-w * 0.62} ${L}` : ''} Z`,
    suit,
    {
      sw: 8,
      off: [4, 5],
      shade: [
        [
          `M ${w * 0.1} 0 L ${w} 0 L ${w} ${L + (round ? 70 : 10)} L ${w * 0.16 + bend * 0.5} ${L + (round ? 70 : 10)} Z`,
          suitD,
        ],
      ],
      extra: `<path d="M ${-w * 0.5} ${L * 0.45} Q ${-w * 0.1} ${L * 0.52} ${w * 0.1} ${L * 0.42} M ${w * 0.6} ${L * 0.66} Q ${w * 0.2} ${L * 0.74} ${-w * 0.06} ${L * 0.66}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    },
  );
  const cuff = part(
    `${id}cf`,
    `M ${-w * 0.42} 34 L ${-w * 0.4} -4 L ${w * 0.4} -4 L ${w * 0.42} 34 Z`,
    '#f4f3ee',
    { sw: 7, off: [2, 3], shade: [[`M ${w * 0.1} -10 H ${w} V 40 H ${w * 0.1} Z`, '#c9c6cf']] },
  );
  const palm = part(
    `${id}pl`,
    'M -27 8 Q -34 -26 -30 -58 Q -28 -70 -14 -70 L 18 -70 Q 32 -68 32 -54 Q 34 -20 26 8 Z',
    Z,
    { sw: 7, off: [2, 3], shade: [['M 6 -74 H 50 V 14 H 4 Z', ZS]] },
  );
  // eşyanın önündeki baş parmak
  const thumb = part(
    `${id}th`,
    'M 22 -8 Q 46 -30 38 -66 Q 32 -92 16 -90 Q 4 -88 8 -72 Q 14 -50 -2 -34 Q 0 -12 22 -8 Z',
    Z,
    {
      sw: 6.5,
      off: [2, 3],
      shade: [
        ['M 8 -92 Q 26 -96 34 -74 L 12 -74 Z', '#e4e9c4'],
        ['M 28 -14 L 40 -30 L 36 -70 L 24 -40 Z', ZS],
      ],
    },
  );
  return `<g transform="translate(${x2} ${y2}) rotate(${a})">${slv}<g transform="scale(${flip * s} ${s}) rotate(${turn})">${palm}<g transform="translate(16 -64) rotate(${-turn}) scale(${flip} 1) rotate(${-a + r}) translate(${-g[0]} ${-g[1]})">${item}</g>${thumb}</g>${cuff}</g>`;
}
// kapı kenarını kavrayan dört parmak: dir=-1 sola doğru uzanır (sol kapı), +1 sağa
let gi = 0;
export function grip(x, y, dir, s = 1, r = 0) {
  const len = [58, 72, 70, 54];
  const f = len
    .map((l, i) => {
      const id = `gp${gi++}`,
        yy = i * 30;
      return part(
        id,
        `M -16 ${yy - 14} Q ${l * 0.5} ${yy - 17} ${l - 10} ${yy - 13} Q ${l + 4} ${yy - 11} ${l + 4} ${yy} Q ${l + 4} ${yy + 11} ${l - 10} ${yy + 13} Q ${l * 0.5} ${yy + 16} -16 ${yy + 14} Z`,
        Z,
        {
          sw: 7,
          off: [3, 5],
          shade: [
            [`M -16 ${yy + 4} H 90 V ${yy + 20} H -16 Z`, ZS],
            [
              `M ${l - 14} ${yy - 8} Q ${l} ${yy - 8} ${l} ${yy} Q ${l} ${yy + 7} ${l - 14} ${yy + 7} Z`,
              '#e4e9c4',
            ],
          ],
          extra: `<path d="M ${l * 0.42} ${yy - 12} q 5 6 0 12" fill="none" stroke="${ZD}" stroke-width="3.5" stroke-linecap="round"/>`,
        },
      );
    })
    .join('');
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${dir * s} ${s})">${f}</g>`;
}
