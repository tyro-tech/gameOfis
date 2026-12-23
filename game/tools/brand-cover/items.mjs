import { part, INK } from './kit.mjs';
// el uzayı: bilek (0,0), eşya merkezi yaklaşık (0,-120)
export const phone = (
  id,
  r = 0,
) => `<g transform="translate(0 -128) rotate(${r})">${part(id, 'M -46 -88 Q -46 -104 -30 -104 L 30 -104 Q 46 -104 46 -88 L 46 88 Q 46 104 30 104 L -30 104 Q -46 104 -46 88 Z', '#2b2f42', { sw: 8, off: [4, 6], extra: `<rect x="-35" y="-88" width="70" height="164" rx="8" fill="#dff3f6"/><path d="M -35 20 L 35 -40 L 35 76 L -35 76 Z" fill="#b5dde6"/><circle cx="0" cy="-26" r="27" fill="#e3233d"/><path d="M -13 -20 q -4 -16 6 -18 l 4 9 q -5 4 2 10 q 7 6 10 0 l 8 4 q -2 11 -18 5 q -10 -4 -12 -10 z" fill="#fff" transform="rotate(8 0 -26)"/><g stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity="0.55"><path d="M -20 26 H 20 M -12 42 H 12"/></g>` })}
<g fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"><path d="M -66 -92 Q -76 -72 -70 -50 M -86 -100 Q -100 -72 -90 -40 M 66 -92 Q 76 -72 70 -50 M 86 -100 Q 100 -72 90 -40"/></g></g>`;
export const calendar = (id, r = 0) => `<g transform="translate(-6 -150) rotate(${r})">${part(
  id,
  'M -96 -104 L 98 -108 L 102 104 L 60 112 L 20 106 L -30 114 L -94 108 Z',
  '#fffdf6',
  {
    sw: 8,
    off: [5, 7],
    shade: [
      ['M -100 -112 L 104 -114 L 104 -62 L -100 -58 Z', '#e3233d'],
      ['M 60 -60 L 110 -62 L 110 120 L 40 120 Z', '#d9dce8'],
    ],
    extra: `<path d="M -100 -60 L 104 -64" stroke="${INK}" stroke-width="6"/><g stroke="${INK}" stroke-width="4" opacity="0.8"><path d="M -92 -26 L 100 -28 M -92 8 L 100 6 M -92 42 L 100 40 M -92 76 L 100 74 M -56 -60 V 108 M -18 -60 V 108 M 20 -62 V 108 M 58 -62 V 108"/></g><g fill="#e3233d"><rect x="-51" y="-22" width="28" height="25"/><rect x="25" y="13" width="28" height="24"/><rect x="-13" y="47" width="28" height="24"/><rect x="-88" y="13" width="27" height="24" opacity="0.6"/></g>`,
  },
)}
<g fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"><path d="M -52 -122 V -92 M 0 -124 V -94 M 52 -126 V -96"/></g><ellipse cx="38" cy="25" rx="34" ry="28" fill="none" stroke="#e3233d" stroke-width="8" transform="rotate(-10 38 25)"/></g>`;
export const folder = (id, r = 0) =>
  `<g transform="translate(0 -128) rotate(${r})">${part(id + 'p2', 'M -96 -112 L 70 -124 L 84 60 L -84 74 Z', '#d9dce8', { sw: 7, off: [3, 4] })}${part(id + 'p1', 'M -84 -100 L 92 -98 L 90 80 L -86 80 Z', '#fffdf6', { sw: 7, off: [2, 3], extra: `<g stroke="#8b90a8" stroke-width="6" stroke-linecap="round"><path d="M -60 -80 H 40 M -60 -62 H 64"/></g>` })}${part(
    id,
    'M -112 -46 L -52 -46 L -36 -66 L 24 -66 L 34 -46 L 112 -46 L 104 92 L -106 92 Z',
    '#f0a83c',
    {
      sw: 8,
      off: [5, 7],
      shade: [
        ['M 40 -60 L 120 -60 L 120 100 L 66 100 Z', '#cf7f1c'],
        ['M -112 74 H 120 V 100 H -112 Z', '#cf7f1c', 0.7],
      ],
      extra: `<rect x="-78" y="-22" width="84" height="40" rx="5" fill="#fffdf6" stroke="${INK}" stroke-width="5"/><path d="M -64 -6 H -10 M -64 7 H -26" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    },
  )}</g>`;
export const pad = (id, r = 0) =>
  `<g transform="translate(0 -112) rotate(${r})">${part(id + 'b', 'M -56 -56 L 60 -56 L 60 60 L -56 60 Z', '#d9507f', { sw: 7, off: [5, 8] })}${part(id, 'M -60 -62 L 54 -62 L 54 28 L 28 54 L -60 54 Z', '#ff8fb8', { sw: 8, off: [0, 0], extra: `<path d="M 54 28 L 28 28 L 28 54 Z" fill="#ffd0e2" stroke="${INK}" stroke-width="5"/><path d="M -40 -34 q 10 -11 20 0 t 20 0 t 20 0 t 16 -2 M -40 -8 q 10 -11 20 0 t 20 0 t 14 0 M -40 18 q 10 -11 20 0 t 16 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` })}</g>`;
