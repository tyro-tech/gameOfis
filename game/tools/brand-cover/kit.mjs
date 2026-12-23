// Pınar'ın başı, saçı, kulaklığı, bardağı ve parmakları: docs/art/2026-12-03-painted-icon/build.mjs'ten aynen (yüz yeniden çizilmez).
export const INK = '#15171c';
export const RIM = '#ff86a0';
let defs = '';
export const addDefs = (s) => {
  defs += s;
};
export const getDefs = () => defs;
// Tek parça: mürekkep gölgesi (sağ alta kayık = değişken kontur), dolgu, sert gölge şekilleri, kenar ışığı, kontur
function part(id, d, fill, { shade = [], rim, sw = 9, off = [5, 7], extra = '', tf = '' } = {}) {
  defs += `<path id="${id}" d="${d}"/><clipPath id="c-${id}"><use href="#${id}"/></clipPath>`;
  let rimEl = '';
  if (rim) {
    const [dx, dy, col, xmin = -400] = rim;
    defs += `<mask id="m-${id}" maskUnits="userSpaceOnUse" x="-400" y="-400" width="3400" height="4000"><use href="#${id}" fill="#fff"/><use href="#${id}" fill="#000" transform="translate(${-dx},${-dy})"/></mask>`;
    rimEl = `<rect x="${xmin}" y="-400" width="3400" height="4000" fill="${col}" mask="url(#m-${id})"/>`;
  }
  const sh = shade.map(([sd, sf, o = 1]) => `<path d="${sd}" fill="${sf}" opacity="${o}"/>`).join('');
  return `<g ${tf ? `transform="${tf}"` : ''}>
  <use href="#${id}" fill="${INK}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" transform="translate(${off[0]},${off[1]})"/>
  <use href="#${id}" fill="${fill}"/>
  <g clip-path="url(#c-${id})">${sh}${extra}</g>${rimEl}
  <use href="#${id}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/></g>`;
}
const mir = (x) => 1044 - x; // yüz ekseni x=522
// ---------- saç (arka) ----------
const HAIR = '#1b1a26';
const HAIR_HI = '#3d3a6b';
const hairBack = part(
  'hback',
  'M 520 292 C 400 288 344 372 340 500 L 326 770 L 716 770 L 704 500 C 698 372 640 288 520 292 Z',
  HAIR,
);
const SK = '#ecb68a',
  SK_S = '#c67f5b',
  SK_D = '#a9624a',
  SK_L = '#fbd9b2';
const tee = part('tee', 'M 448 752 L 596 752 L 560 900 L 490 900 Z', '#f6f1e6', {
  shade: [['M 448 752 L 596 752 L 590 812 Q 524 850 456 812 Z', '#c9c6cf']],
  off: [0, 0],
});
const neck = part('neck', 'M 466 630 L 466 778 Q 522 836 578 778 L 578 630 Z', SK_S, {
  shade: [
    ['M 466 630 L 578 630 L 578 716 Q 540 742 500 724 L 466 700 Z', SK_D],
    ['M 466 630 L 578 630 L 578 700 Q 540 716 466 684 Z', '#3a1c18'],
    ['M 466 700 L 482 716 L 484 796 L 466 778 Z', SK],
  ],
  off: [0, 0],
  sw: 8,
});
// ---------- yan tutamlar ----------
const strandL = part(
  'strL',
  'M 350 560 C 338 660 340 760 314 826 L 366 782 L 390 840 C 420 780 426 700 418 610 L 402 540 Z',
  HAIR,
  { shade: [['M 356 600 C 348 680 350 740 338 800 L 352 790 C 364 730 366 680 368 610 Z', HAIR_HI]] },
);
const strandR = part(
  'strR',
  'M 694 560 C 706 660 704 760 730 826 L 678 782 L 654 840 C 624 780 618 700 626 610 L 642 540 Z',
  HAIR,
  { rim: [13, 2, RIM] },
);

// ---------- yüz ----------
const face = part(
  'face',
  'M 398 440 C 393 510 396 566 416 610 Q 444 656 492 674 Q 522 684 552 674 Q 600 656 628 610 C 648 566 651 510 646 440 C 600 345 444 345 398 440 Z',
  SK,
  {
    sw: 8,
    off: [3, 5],
    extra: `<path d="M 400 580 C 398 480 432 408 528 356 C 612 408 646 480 644 580" fill="none" stroke="${SK_S}" stroke-width="22"/>`,
    shade: [
      // sağ yan sert gölge (ışık sol üst)
      ['M 630 430 L 618 500 L 632 556 L 612 624 L 584 662 L 670 690 L 670 430 Z', SK_S],
      ['M 634 470 L 626 556 L 604 630 L 670 680 L 670 470 Z', 'url(#hs)', 0.45],
      ['M 452 654 Q 522 700 592 654 L 580 672 Q 522 696 464 672 Z', SK_S],
      // sol yanak ışığı
      ['M 418 520 L 440 560 L 432 612 L 414 580 Z', SK_L, 0.8],
      ['M 470 418 L 520 400 L 512 440 L 478 446 Z', SK_L, 0.55],
    ],
  },
);

function eye(m) {
  const X = (x) => (m ? mir(x) : x);
  const P = (pts) => pts.map(([x, y]) => `${X(x)} ${y}`);
  const id = m ? 'eyeR' : 'eyeL';
  // yarı kapalı: düz üst kapak irisi keser
  const [a, b, c, d2] = P([
    [432, 523],
    [496, 520],
    [466, 547],
    [440, 536],
  ]);
  defs += `<clipPath id="${id}"><path d="M ${a} L ${b} Q ${c} ${X(440)} 536 Z M ${a} L ${b} L ${X(488)} 534 Q ${X(464)} 548 ${X(442)} 537 Z"/></clipPath>`;
  void d2;
  return `<g transform="translate(${X(466)} 524) scale(1.16 1.22) translate(${-X(466)} -521)">
  <path d="M ${X(428)} 506 Q ${X(464)} 492 ${X(500)} 505 L ${X(500)} 521 L ${X(428)} 524 Z" fill="#e3a57c"/>
  <path d="M ${X(430)} 505 Q ${X(464)} 493 ${X(498)} 504" fill="none" stroke="${SK_S}" stroke-width="3" stroke-linecap="round"/>
  <path d="M ${a} L ${b} L ${X(488)} 534 Q ${X(464)} 548 ${X(442)} 537 Z" fill="#fdf4e4"/>
  <g clip-path="url(#${id})">
    
    <circle cx="${X(466)}" cy="521" r="17" fill="#3a2118"/>
    <circle cx="${X(466)}" cy="522" r="8.5" fill="${INK}"/>
    <path d="M ${X(452)} 532 A 15 15 0 0 0 ${X(480)} 532 L ${X(476)} 528 A 11 11 0 0 1 ${X(456)} 528 Z" fill="#8a4a2c"/>
  </g>
  <circle cx="${m ? X(466) - 13 : 459}" cy="526" r="3.6" fill="#fff"/>
  <path d="M ${X(420)} 527 L ${X(432)} 515 L ${X(494)} 514 L ${X(496)} 520 L ${X(436)} 525 Z" fill="${INK}"/>
  <path d="M ${X(419)} 518 L ${X(436)} 518 L ${X(432)} 526 Z" fill="${INK}"/>
</g>
  <path d="M ${X(426)} 470 L ${X(492)} 466 L ${X(495)} 476 L ${X(432)} 480 Z" fill="#221c22"/>`;
}
const features = `
${eye(false)}${eye(true)}
<g transform="translate(0,-8)">
<path d="M 530 556 L 542 594 L 525 604 L 531 590 Z" fill="${SK_S}"/>
<path d="M 517 556 L 522 588 L 515 588 Z" fill="${SK_L}" opacity="0.9"/>
<path d="M 510 603 Q 522 611 538 602" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
</g>
<g transform="translate(0,-16)">
<path d="M 496 645 L 511 637 L 522 641 L 533 637 L 548 643 L 522 648 Z" fill="#c25a62"/>
<path d="M 501 648 Q 522 666 545 646 L 522 650 Z" fill="#e58e88"/>
<path d="M 493 647 L 522 649 L 550 644" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M 508 667 Q 522 673 538 665" fill="none" stroke="${SK_S}" stroke-width="4" stroke-linecap="round"/>
</g>
<ellipse cx="438" cy="592" rx="27" ry="15" fill="#f08a8a" opacity="0.5"/>
<ellipse cx="606" cy="592" rx="25" ry="15" fill="#e87878" opacity="0.5"/>
<g stroke="#e56f72" stroke-width="4" stroke-linecap="round" opacity="0.85">
  <path d="M 430 598 L 438 586"/><path d="M 442 599 L 450 587"/><path d="M 600 599 L 608 587"/><path d="M 612 599 L 620 587"/>
</g>`;

// ---------- ön saç (ortadan ayrık perde) ----------
const bangs = part(
  'bangs',
  'M 520 286 C 420 284 350 350 344 470 L 340 566 L 400 572 C 398 480 432 408 528 356 C 612 408 646 480 644 572 L 704 566 L 700 470 C 694 350 620 284 520 286 Z',
  HAIR,
  {
    rim: [14, 0, RIM, 548],
    shade: [
      ['M 500 300 C 430 312 384 360 372 450 L 366 520 L 384 470 C 398 390 440 340 512 316 Z', HAIR_HI],
      ['M 470 352 C 440 372 420 398 410 430 L 428 412 C 444 386 462 370 486 358 Z', '#5a57a0'],
      ['M 548 300 C 600 312 640 350 656 410 L 636 380 C 614 344 590 326 552 316 Z', HAIR_HI, 0.7],
    ],
    extra: `<path d="M 526 290 L 529 356" stroke="#0c0c12" stroke-width="5"/><g fill="none" stroke="#2f2c55" stroke-width="3.5" stroke-linecap="round"><path d="M 362 500 C 366 400 420 330 498 300"/><path d="M 388 470 C 400 390 446 336 508 306"/><path d="M 446 366 C 466 340 490 322 516 310"/><path d="M 682 500 C 678 400 624 330 548 300" opacity="0.7"/><path d="M 600 366 C 580 340 556 322 534 310" opacity="0.7"/></g>`,
  },
);

// ---------- kulaklık ----------
const PK = '#f58fb4',
  PK_S = '#d55f8e',
  PK_D = '#a83d6c',
  PK_L = '#ffc9dc';
const bandD = 'M 338 462 C 334 340 436 274 522 274 C 608 274 710 340 706 462';
const padD = 'M 410 310 C 444 284 482 276 522 276 C 562 276 600 284 634 310';
const stem = (m) => {
  const X = (x) => (m ? mir(x + 20) : x + 20);
  const d = `M ${X(318)} 466 C ${X(316)} 438 ${X(318)} 416 ${X(325)} 390`;
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="25" stroke-linecap="round"/>
  <path d="${d}" fill="none" stroke="${m ? '#b9b6c6' : '#eceaf2'}" stroke-width="12" stroke-linecap="round"/>
  <path d="M ${X(312)} 430 L ${X(325)} 428 M ${X(312)} 444 L ${X(324)} 442" stroke="${INK}" stroke-width="3"/>`;
};
const band = `
<path d="${padD}" fill="none" stroke="${INK}" stroke-width="46" stroke-linecap="round"/>
<path d="${padD}" fill="none" stroke="${PK_D}" stroke-width="32" stroke-linecap="round"/>
<path d="${bandD}" fill="none" stroke="${INK}" stroke-width="36" transform="translate(3,4)"/>
<path d="${bandD}" fill="none" stroke="${INK}" stroke-width="35"/>
<path d="${bandD}" fill="none" stroke="${PK}" stroke-width="22"/>
<path d="M 522 274 C 608 274 710 340 706 462" fill="none" stroke="${PK_S}" stroke-width="22"/>
<path d="M 702 440 C 704 340 614 282 540 274" fill="none" stroke="#ffb07a" stroke-width="5" transform="translate(7,-2)"/>
<path d="M 344 410 C 352 338 416 292 500 280" fill="none" stroke="${PK_L}" stroke-width="6" stroke-linecap="round" transform="translate(-3,-3)"/>
${stem(false)}${stem(true)}`;

// önden görünüş: kap (dış kabuk) + yastık yan yana, kulağın üstünde
function cup(m) {
  const X = (x) => (m ? mir(x + 20) : x + 20);
  const id = m ? 'R' : 'L';
  const shell = part(
    `shell${id}`,
    `M ${X(336)} 456 L ${X(318)} 456 Q ${X(286)} 470 ${X(284)} 545 Q ${X(286)} 620 ${X(318)} 636 L ${X(336)} 636 Z`,
    m ? PK_S : PK,
    {
      sw: 8,
      rim: m ? [10, 7, '#ffb07a'] : undefined,
      off: [3, 6],
      shade: m
        ? [[`M ${X(280)} 560 L ${X(340)} 540 L ${X(340)} 640 L ${X(280)} 640 Z`, PK_D]]
        : [
            ['M 300 572 Q 320 604 360 590 L 360 640 L 300 640 Z', PK_S],
            ['M 316 500 Q 318 482 332 474 L 338 482 Q 328 490 326 506 Z', '#fff', 0.9],
            ['M 314 520 L 322 520 L 322 560 L 315 556 Z', PK_L, 0.9],
          ],
      extra: `<path d="M ${X(324)} 462 L ${X(324)} 632" stroke="${PK_D}" stroke-width="4"/><circle cx="${X(316)}" cy="468" r="5" fill="${INK}"/>`,
    },
  );
  const cushion = part(
    `cush${id}`,
    `M ${X(332)} 468 Q ${X(360)} 466 ${X(362)} 494 L ${X(362)} 598 Q ${X(360)} 626 ${X(332)} 624 Z`,
    PK_D,
    {
      sw: 7,
      off: [0, 0],
      shade: m ? [] : [[`M 358 480 Q 370 480 370 500 L 370 560 L 358 560 Z`, PK_S]],
      extra: `<path d="M ${X(346)} 474 Q ${X(352)} 545 ${X(346)} 618" fill="none" stroke="#7d2a50" stroke-width="3"/>`,
    },
  );
  return `<g transform="translate(${X(326)} 546) scale(0.9) translate(${-X(326)} -546)">${shell + cushion}</g>`;
}

// ---------- topuz (küçük, dağınık; bandın arkasında) ----------
const bun =
  `<path d="M 480 234 Q 462 230 455 246 Q 468 239 481 246 Z M 566 230 Q 585 225 591 241 Q 578 235 566 242 Z M 538 197 Q 548 185 556 192 Q 546 191 544 201 Z" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
  part(
    'bun',
    'M 476 246 Q 466 208 498 198 Q 522 186 548 198 Q 580 206 570 246 Q 560 268 522 268 Q 486 268 476 246 Z',
    HAIR,
    {
      sw: 8,
      off: [3, 4],
      rim: [9, -1, RIM],
      shade: [
        ['M 484 226 Q 488 206 510 200 Q 498 212 496 230 Z', HAIR_HI],
        ['M 506 204 Q 516 198 528 198 Q 518 204 514 210 Z', '#5a57a0'],
      ],
      extra: `<g fill="none" stroke="${HAIR_HI}" stroke-width="3.5" stroke-linecap="round"><path d="M 490 244 Q 520 226 552 206"/><path d="M 500 252 Q 536 240 562 218"/><path d="M 482 232 Q 500 212 530 204" opacity="0.7"/></g>`,
    },
  );
function fing(i, y, x1, h) {
  const x0 = 190,
    j = x0 + (x1 - x0) * 0.5,
    a = (x0 + j) / 2,
    b = (j + x1) / 2;
  const d = `M ${x0} ${y - h - 1} Q ${a} ${y - h + 1.5} ${j} ${y - h - 1} Q ${b} ${y - h + 1} ${x1 - 8} ${y - h + 4} Q ${x1 + 3} ${y - h + 5} ${x1 + 4} ${y} Q ${x1 + 3} ${y + h - 5} ${x1 - 8} ${y + h - 4} Q ${b} ${y + h - 1} ${j} ${y + h + 1} Q ${a} ${y + h - 1} ${x0} ${y + h + 1} Q ${x0 - 13} ${y} ${x0} ${y - h - 1} Z`;
  const nail = `M ${x1 - 11} ${y - h + 6} Q ${x1 + 2} ${y - h + 6} ${x1 + 2} ${y} Q ${x1 + 2} ${y + h - 7} ${x1 - 11} ${y + h - 7} Q ${x1 - 15} ${y} ${x1 - 11} ${y - h + 6} Z`;
  return part(`fing${i}`, d, SK, {
    sw: 6,
    off: [2, 3],
    shade: [
      [
        `M ${x0 - 14} ${y + h * 0.3} L ${x1 + 8} ${y + h * 0.3} L ${x1 + 8} ${y + h + 6} L ${x0 - 14} ${y + h + 6} Z`,
        SK_S,
      ],
      [
        `M ${x0 - 4} ${y - h + 3} Q ${x0 + 6} ${y - h} ${x0 + 16} ${y - h + 3} L ${x0 + 14} ${y - h + 8} Q ${x0 + 6} ${y - h + 6} ${x0 - 2} ${y - h + 8} Z`,
        SK_L,
        0.9,
      ],
      [nail, '#f3719f'],
    ],
    extra: `<path d="${nail}" fill="none" stroke="#8f2c58" stroke-width="2.2"/><circle cx="${x1 - 8}" cy="${y - 2.5}" r="1.8" fill="#fff"/>
    <path d="M ${j} ${y - h + 3} Q ${j + 3} ${y - 3} ${j} ${y + 1}" fill="none" stroke="${SK_D}" stroke-width="2.5" stroke-linecap="round"/>`,
  });
}
const fingers =
  fing(3, 936, 238, 10) + fing(2, 913, 254, 11.5) + fing(1, 888, 262, 12) + fing(0, 863, 254, 11.5);
const HANDT = 'rotate(-5 160 960)';
const strawD = 'M 240 806 L 204 712 L 152 694';
const straw = `
<path d="${strawD}" fill="none" stroke="${INK}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round" transform="translate(4,5)"/>
<path d="${strawD}" fill="none" stroke="${INK}" stroke-width="33" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${strawD}" fill="none" stroke="#35b06c" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${strawD}" fill="none" stroke="#ff7fae" stroke-width="18" stroke-dasharray="13 24" stroke-dashoffset="4" stroke-linejoin="round"/>
<path d="M 234 800 L 203 720" fill="none" stroke="#b9f2cf" stroke-width="4" stroke-linecap="round" opacity="0.9" transform="translate(-4,0)"/>`;
const glass = part(
  'glass',
  'M 150 812 L 334 812 L 314 1038 Q 312 1052 298 1052 L 186 1052 Q 172 1052 170 1038 Z',
  '#f3ead8',
  {
    sw: 9,
    rim: [12, 0, '#ffb07a'],
    shade: [
      ['M 150 812 L 334 812 L 330 850 Q 290 842 244 852 Q 196 862 154 848 Z', '#e9f1f2'],
      [
        'M 154 848 Q 196 862 244 852 Q 290 842 330 850 L 322 936 Q 280 922 240 938 Q 196 952 162 934 Z',
        '#5f3620',
      ],
      [
        'M 162 934 Q 196 952 240 938 Q 280 922 322 936 L 316 990 Q 276 972 238 990 Q 200 1004 167 986 Z',
        '#96603a',
      ],
      ['M 167 986 Q 200 1004 238 990 Q 276 972 316 990 L 312 1050 L 172 1050 Z', '#d2aa80'],
      ['M 290 812 L 334 812 L 312 1050 L 280 1050 Z', '#3b1d10', 0.3],
    ],
    extra: `
    <g stroke="${INK}" stroke-width="4" stroke-linejoin="round">
      <path d="M 176 836 L 222 826 L 232 870 L 186 880 Z" fill="#f7fbfb" opacity="0.93"/>
      <path d="M 244 850 L 290 842 L 296 888 L 250 896 Z" fill="#e2eef0" opacity="0.9"/>
      <path d="M 206 890 L 246 902 L 236 940 L 196 928 Z" fill="#f2e2cc" opacity="0.85"/>
    </g>
    <path d="M 184 842 L 214 836 L 216 846 L 186 852 Z M 252 856 L 280 851 L 281 859 L 253 864 Z" fill="#fff"/>
    <path d="M 166 826 L 180 826 L 196 1050 L 184 1050 Z" fill="#fff" opacity="0.6"/>`,
  },
);
const lid = part(
  'lid',
  'M 146 782 Q 136 782 136 794 L 136 808 Q 136 820 148 820 L 336 820 Q 348 820 348 808 L 348 794 Q 348 782 338 782 Z',
  '#fbfaf5',
  {
    sw: 9,
    rim: [12, 0, '#ffb07a'],
    shade: [['M 136 804 L 348 804 L 348 822 L 136 822 Z', '#c8cbd6']],
  },
);
const HEAD = 'translate(522 330) scale(1.2 1.07) translate(-522 -330)';
addDefs(`
<pattern id="hs" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><rect width="9" height="2" fill="#8f4f3c"/></pattern>
<pattern id="hb" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><rect width="11" height="2.4" fill="#3f5f9c"/></pattern>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.16  0 0 0 0 0.05  0 0 0 0.9 -0.28"/></filter>`);
const bunG = `<g transform="translate(522 264) scale(1.2 1.28) translate(-522 -264)">${bun}</g>`;
export {
  part,
  mir,
  SK,
  SK_S,
  SK_D,
  SK_L,
  HAIR,
  HAIR_HI,
  HEAD,
  hairBack,
  tee,
  neck,
  strandL,
  strandR,
  face,
  features,
  bangs,
  bunG,
  band,
  cup,
  fing,
  fingers,
  HANDT,
  straw,
  glass,
  lid,
};

// her kadraj kendi <defs>'iyle basılır: modüller yüklenince alınan temel hâle döner
export const setDefs = (s) => {
  defs = s;
};
