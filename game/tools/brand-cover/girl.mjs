import * as K from './kit.mjs';
const { part, INK, RIM, SK, SK_S, SK_D, HEAD } = K;
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const BASE = '#bcd5f1',
  STR = '#f6faff',
  SH = '#4a6aaa';
const G = (inner, w = 7) =>
  `<g fill="none" stroke="${STR}" stroke-width="${w}" stroke-linecap="round">${inner}</g>`;

export const headGroup = (tilt = 0) =>
  `<g transform="rotate(${tilt} 522 748)"><g transform="${HEAD}">${K.strandL + K.strandR + K.face + K.features + K.bangs + K.bunG + K.band + K.cup(false) + K.cup(true)}</g></g>`;
export const hairBackG = (tilt = 0) =>
  `<g transform="rotate(${tilt} 522 748)"><g transform="${HEAD}">${K.hairBack}</g></g>`;

// uzun gövde: açık gömlek + tişört + kot; T uzayı (fig y = T y - 36)
export function torso({ bottom = 1520 } = {}) {
  const jeans = part(
    'jeans',
    `M 306 1240 L 740 1240 L 752 ${bottom + 60} L 292 ${bottom + 60} Z`,
    '#34466e',
    {
      off: [0, 0],
      shade: [[`M 560 1240 L 760 1240 L 760 ${bottom + 60} L 540 ${bottom + 60} Z`, '#263455']],
      extra: `<path d="M 306 1292 L 742 1292" stroke="${INK}" stroke-width="5"/><path d="M 522 1292 L 520 ${bottom + 60}" stroke="${INK}" stroke-width="6"/><path d="M 540 1300 Q 548 1370 526 1404" fill="none" stroke="#d99a4a" stroke-width="4" stroke-dasharray="9 6"/>
      <path d="M 300 1306 L 742 1306 M 306 1280 L 742 1280" stroke="#d99a4a" stroke-width="3" stroke-dasharray="9 6"/><circle cx="522" cy="1272" r="10" fill="#d99a4a" stroke="${INK}" stroke-width="4"/>
      <path d="M 392 1300 Q 398 1370 340 1384 M 652 1300 Q 646 1370 704 1384" fill="none" stroke="${INK}" stroke-width="5"/>
      <path d="M 430 1240 v 60 M 616 1240 v 60" stroke="${INK}" stroke-width="15"/><path d="M 430 1240 v 57 M 616 1240 v 57" stroke="#425892" stroke-width="7"/>`,
    },
  );
  const stripes = seq(26, (i) => {
    const x = 262 + i * 22,
      w = 7 * Math.sin(x * 0.045),
      dr = (x - 522) * 0.13;
    return `<path d="M ${x} 776 C ${x + w} 900 ${x - w * 1.6 + dr * 0.4} 1140 ${x + dr} 1400"/>`;
  });
  const SIL =
    'M 430 784 Q 380 800 318 828 Q 286 846 282 900 L 280 1160 Q 278 1280 262 1366 Q 380 1392 440 1384 L 604 1384 Q 700 1392 786 1366 Q 770 1280 766 1160 L 764 900 Q 760 846 728 830 Q 670 800 614 784 Q 586 842 522 848 Q 458 842 430 784 Z';
  // ortası (tişört + kot) sonradan üstüne gelir
  const shirt = part('alt', SIL, BASE, {
    rim: [14, 3, RIM, 640],
    extra:
      G(stripes) +
      `<g fill="${SH}">
      <path d="M 640 792 L 624 900 L 650 1400 L 800 1400 L 780 860 L 756 836 Z" opacity="0.28"/>
      <path d="M 712 818 L 740 840 L 420 1214 L 372 1190 Z" opacity="0.5"/>
      <path d="M 716 902 Q 680 960 668 1060 L 684 1062 Q 700 970 726 920 Z" opacity="0.34"/>
      <path d="M 700 1120 Q 670 1200 676 1330 L 694 1330 Q 690 1210 716 1130 Z" opacity="0.32"/>
      <path d="M 340 1000 Q 372 1100 362 1240 L 380 1240 Q 390 1090 360 1000 Z" opacity="0.26"/></g>
      <path d="M 700 820 L 756 836 L 790 900 L 800 1400 L 720 1400 Z" fill="url(#hb)" opacity="0.28"/>
      <path d="M 300 900 L 326 890 L 318 1120 L 296 1360 L 270 1360 Z" fill="#fff" opacity="0.35"/>`,
  });
  // açık ön: tişört paneli
  const TEE = 'M 480 812 L 564 812 Q 596 1010 616 1254 Q 522 1276 428 1254 Q 452 1010 480 812 Z';
  const open = `<path d="M 480 812 L 564 812 Q 602 1030 622 1360 L 420 1360 Q 446 1040 480 812 Z" fill="${INK}"/>
  <clipPath id="c-open"><path d="M 480 812 L 564 812 Q 604 1040 628 1420 L 414 1420 Q 446 1040 480 812 Z"/></clipPath>
  <g clip-path="url(#c-open)"><g transform="translate(0,0)">${jeans}</g></g>
  ${part('teeL', TEE, '#f6f1e6', {
    sw: 7,
    off: [0, 0],
    shade: [
      ['M 540 812 L 564 812 Q 596 1010 616 1264 L 572 1264 Q 560 1020 540 812 Z', '#cfccd6'],
      ['M 470 860 Q 480 880 498 1000 L 486 1004 Q 474 920 462 900 Z', '#dcd8dd'],
      ['M 520 1120 Q 540 1180 536 1250 L 546 1250 Q 552 1180 530 1116 Z', '#cfccd6'],
    ],
  })}
  <path d="M 480 812 Q 448 1030 418 1382 M 564 812 Q 602 1030 625 1384" stroke="${INK}" stroke-width="8" fill="none"/>
  <path d="M 564 812 L 588 818 Q 630 1050 654 1386 L 627 1388 Q 604 1040 564 812 Z" fill="#d3e3f6" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M 458 820 Q 424 1040 392 1384" stroke="#7f9cc8" stroke-width="3" fill="none"/>
  <g fill="#fffdf6" stroke="${INK}" stroke-width="3.5"><circle cx="584" cy="884" r="7.5"/><circle cx="602" cy="990" r="7.5"/><circle cx="617" cy="1100" r="7.5"/><circle cx="628" cy="1210" r="7.5"/><circle cx="637" cy="1320" r="7.5"/></g>`;
  const pocket = `<path d="M 648 912 L 716 906 L 722 972 L 688 994 L 654 976 Z" fill="#a9c4e6" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <g stroke="${STR}" stroke-width="6" opacity="0.85"><path d="M 664 914 L 668 980"/><path d="M 686 912 L 689 988"/><path d="M 708 910 L 711 974"/></g><path d="M 648 926 L 718 920" stroke="${INK}" stroke-width="3"/>`;
  const collar = `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M 430 774 L 500 814 L 474 894 L 410 824 Z" fill="#d9e8f8"/><path d="M 614 774 L 544 814 L 570 894 L 634 824 Z" fill="#9fbbe2"/></g>
    <g fill="none" stroke="${STR}" stroke-width="5" opacity="0.9"><path d="M 424 812 L 476 866"/><path d="M 438 798 L 486 846"/><path d="M 452 788 L 494 826"/><path d="M 620 812 L 568 866" opacity="0.6"/><path d="M 606 798 L 558 846" opacity="0.6"/><path d="M 592 788 L 550 826" opacity="0.6"/></g>
    <path d="M 494 842 Q 522 868 550 842" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M 498 856 Q 522 878 546 856" fill="none" stroke="#b9b6c6" stroke-width="3.5" stroke-linecap="round"/>`;
  const strap = part('strap', 'M 668 800 L 712 818 L 390 1196 L 338 1172 Z', '#6b4a33', {
    shade: [['M 692 809 L 712 818 L 390 1196 L 362 1184 Z', '#4a3122']],
    extra: `<path d="M 674 814 L 350 1178" stroke="#a37752" stroke-width="5" stroke-dasharray="16 12" fill="none"/>`,
    sw: 8,
    off: [3, 5],
  });
  const bag = part(
    'bag',
    'M 262 1180 Q 262 1160 284 1158 L 414 1166 Q 436 1168 436 1188 L 432 1290 Q 430 1312 408 1312 L 282 1306 Q 260 1304 260 1284 Z',
    '#7a5438',
    {
      shade: [
        ['M 390 1160 L 440 1160 L 440 1320 L 384 1320 Z', '#4a3122'],
        ['M 260 1280 L 440 1288 L 440 1320 L 260 1320 Z', '#4a3122', 0.8],
      ],
      extra: `<path d="M 262 1236 Q 350 1262 436 1242" fill="none" stroke="${INK}" stroke-width="6"/><path d="M 274 1224 Q 350 1248 424 1230" fill="none" stroke="#a37752" stroke-width="4" stroke-dasharray="12 9"/><rect x="336" y="1236" width="30" height="24" rx="5" fill="#f6c63e" stroke="${INK}" stroke-width="5"/>`,
      off: [4, 6],
    },
  );
  return `<g transform="translate(0,-36)">${`<g>${jeans.replaceAll('id="jeans"', '')}</g>`}${K.tee}${K.neck}${shirt}${open}${pocket}${collar}${strap}${bag}</g>`;
}

// izleyicinin solundaki kol: dirsek dışarıda, bardak omuz önünde (yalnız parmaklar görünür, uzun kol ağzı)
export function latteArm() {
  const slv = part(
    'slvL',
    'M 338 790 Q 284 800 256 862 Q 206 960 140 1052 Q 112 1100 146 1136 Q 186 1168 226 1126 L 262 1064 Q 300 1040 322 980 Q 340 900 338 790 Z',
    BASE,
    {
      sw: 8,
      off: [2, 5],
      extra:
        G(
          seq(
            9,
            (k) =>
              `<path d="M ${330 - k * 19} ${790 + k * 14} Q ${270 - k * 13} ${960 + k * 8} ${196 - k * 12} ${1160 - k * 6}"/>`,
          ),
        ) +
        `<path d="M 330 860 Q 310 980 226 1126 L 200 1160 L 300 1160 L 360 900 Z" fill="${SH}" opacity="0.32"/>`,
    },
  );
  const fore = part(
    'forL',
    'M 118 1078 Q 116 1140 168 1146 Q 214 1144 236 1090 L 244 994 L 146 946 Q 128 1000 118 1078 Z',
    BASE,
    {
      sw: 8,
      off: [2, 5],
      extra:
        G(
          seq(
            6,
            (k) => `<path d="M ${160 + k * 19} ${940 + k * 9} Q ${138 + k * 20} 1040 ${128 + k * 20} 1150"/>`,
          ),
        ) + `<path d="M 214 960 L 260 980 L 240 1100 L 190 1160 Z" fill="${SH}" opacity="0.32"/>`,
    },
  );
  const cuff = part(
    'cufL',
    'M 150 916 L 246 954 Q 254 960 250 970 L 240 1000 Q 234 1008 226 1004 L 136 966 Q 128 962 132 952 L 142 922 Q 144 914 150 916 Z',
    '#d9e8f8',
    { sw: 7, off: [2, 4], shade: [['M 210 930 L 260 950 L 240 1010 L 196 996 Z', '#9fbbe2']] },
  );
  const back = part('hbL', 'M 204 872 Q 172 874 166 902 L 160 930 L 230 958 L 226 880 Z', SK, {
    sw: 6,
    off: [0, 0],
    shade: [['M 160 922 L 240 950 L 240 970 L 150 940 Z', SK_S]],
  });
  return slv + fore + back + cuff;
}
export const latte = `<g transform="translate(270 1012) scale(0.87) translate(-270 -1012)"><g transform="translate(30,-40)">${K.straw + K.glass + K.lid}</g></g>`;
export const latteFingers = `<g transform="translate(270 1012) scale(0.87) translate(-270 -1012)"><g transform="${K.HANDT}">${K.fingers}</g></g>`;

// izleyicinin sağındaki kol: dirsek kırık, işaret parmağı yan duvardaki düğmede
export function pressArm({ wx = 952, wy = 932, rot = -14 } = {}) {
  const slv = part(
    'slvR',
    'M 706 792 Q 756 800 782 860 Q 812 936 846 988 L 892 908 L 956 966 Q 910 1064 868 1112 Q 812 1156 770 1104 Q 722 1030 708 940 Z',
    BASE,
    {
      sw: 8,
      off: [4, 6],
      rim: [10, -8, RIM],
      extra:
        G(
          seq(
            5,
            (k) =>
              `<path d="M ${726 + k * 17} ${800 + k * 16} Q ${734 + k * 16} ${960 + k * 6} ${778 + k * 15} ${1100 - k * 24}"/>`,
          ),
        ) +
        G(
          seq(
            4,
            (k) =>
              `<path d="M ${806 + k * 14} ${1112 - k * 26} Q ${870 + k * 4} ${1064 - k * 20} ${962 - k * 16} ${936 - k * 15}"/>`,
          ),
        ) +
        `<path d="M 700 900 Q 740 1040 790 1080 Q 850 1090 978 930 L 990 960 L 860 1140 L 760 1130 Z" fill="${SH}" opacity="0.36"/><path d="M 846 988 Q 830 1010 806 1016 M 846 988 Q 852 1016 844 1036" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    },
  );
  const cuff = part(
    'cufR',
    'M 902 872 Q 908 866 916 870 L 990 936 Q 996 944 990 950 L 968 976 Q 962 980 956 974 L 882 908 Q 876 902 882 896 Z',
    '#c7daf2',
    { sw: 7, off: [2, 4], shade: [['M 940 900 L 1000 950 L 960 990 L 900 930 Z', '#9fbbe2']] },
  );
  const palm = part('plmR', 'M -16 -20 Q 14 -33 50 -28 L 54 22 Q 26 34 -2 28 Z', SK, {
    sw: 6,
    off: [2, 3],
    shade: [['M -22 8 Q 20 18 60 6 L 60 40 L -22 40 Z', SK_S]],
  });
  const idx = part(
    'idxR',
    'M 40 -28 Q 66 -31 92 -25 Q 109 -22 109 -14.5 Q 109 -7 93 -7 Q 66 -6 40 -7 Z',
    SK,
    {
      sw: 6,
      off: [2, 3],
      shade: [
        ['M 36 -12 L 112 -12 L 112 0 L 36 0 Z', SK_S],
        ['M 98 -26 Q 111 -24 111 -17 L 99 -18 Q 95 -22 98 -26 Z', '#f3719f'],
      ],
      extra: `<path d="M 97 -26 Q 94 -20 99 -17 L 110 -17" fill="none" stroke="#8f2c58" stroke-width="2.4"/><path d="M 72 -26 Q 75 -21 72 -17" fill="none" stroke="${SK_D}" stroke-width="2.5" stroke-linecap="round"/>`,
    },
  );
  const cf = (i, y, x1, h) =>
    part(
      `cf${i}`,
      `M 34 ${y - h} L ${x1 - 9} ${y - h} Q ${x1} ${y - h} ${x1} ${y} Q ${x1} ${y + h} ${x1 - 9} ${y + h} L 34 ${y + h} Z`,
      SK,
      {
        sw: 5.5,
        off: [1, 2],
        shade: [[`M 30 ${y + 2} L 90 ${y + 2} L 90 ${y + 14} L 30 ${y + 14} Z`, SK_S]],
      },
    );
  const thumb = part('thbR', 'M 2 2 Q 24 -8 46 -5 Q 61 -3 60 5 Q 58 13 44 12 Q 30 13 16 24 Z', SK, {
    sw: 5.5,
    off: [1, 2],
    shade: [['M 48 -4 Q 60 -2 59 5 L 48 5 Z', '#f3719f']],
  });
  return (
    slv +
    `<g transform="translate(${wx} ${wy}) rotate(${rot})">${palm}${cf(2, 21, 58, 8)}${cf(1, 6, 70, 9)}${idx}<path d="M 33 -24.5 L 48 -25.5 L 48 -11 L 33 -11 Z" fill="${SK}"/><path d="M 33 -12 H 48 V -9.5 H 33 Z" fill="${SK_S}"/>${thumb}</g><g transform="translate(-19 21)">${cuff}</g>`
  );
}
