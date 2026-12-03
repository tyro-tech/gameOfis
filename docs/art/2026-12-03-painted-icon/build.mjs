// OF!İŞ boyalı (pixel olmayan) uygulama ikonu: kaynak. Çıktı icon-1024.png, oyunun ikonlarının ana görseli
// (game/tools/make-icons.mjs → PWA, apple-touch-icon, favicon, iOS AppIcon). Değiştirince: npm run game:icons.
// Çalıştır (repo kökünden): node docs/art/2026-12-03-painted-icon/build.mjs
// Önizlemeler: home-mock.png her koşuda; side-by-side.png (eski pixel ikonla yan yana) yalnız SIDE=1 ile ve
// OLD_ICON=<eski pixel ikon.png> verilirse (oyunun ikonu artık bu çizim); kıyafet denemeleri SHEET=1.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const INK = '#15171c';
const OUT = process.env.OUTFIT || 'b'; // ana sürüm: b (çizgili gömlek, Cenk kararı); a,c,d,e,h: denemeler (h = krem kapüşonlu)
const RIM = '#ff86a0';
let defs = '';

// Tek parça: mürekkep gölgesi (sağ alta kayık = değişken kontur), dolgu, sert gölge şekilleri, kenar ışığı, kontur
function part(id, d, fill, { shade = [], rim, sw = 9, off = [5, 7], extra = '', tf = '' } = {}) {
  defs += `<path id="${id}" d="${d}"/><clipPath id="c-${id}"><use href="#${id}"/></clipPath>`;
  let rimEl = '';
  if (rim) {
    const [dx, dy, col, xmin = -50] = rim;
    defs += `<mask id="m-${id}" maskUnits="userSpaceOnUse" x="-50" y="-50" width="1124" height="1124"><use href="#${id}" fill="#fff"/><use href="#${id}" fill="#000" transform="translate(${-dx},${-dy})"/></mask>`;
    rimEl = `<rect x="${xmin}" y="-50" width="1124" height="1124" fill="${col}" mask="url(#m-${id})"/>`;
  }
  const sh = shade.map(([sd, sf, o = 1]) => `<path d="${sd}" fill="${sf}" opacity="${o}"/>`).join('');
  return `<g ${tf ? `transform="${tf}"` : ''}>
  <use href="#${id}" fill="${INK}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" transform="translate(${off[0]},${off[1]})"/>
  <use href="#${id}" fill="${fill}"/>
  <g clip-path="url(#c-${id})">${sh}${extra}</g>${rimEl}
  <use href="#${id}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/></g>`;
}
const mir = (x) => 1044 - x; // yüz ekseni x=522

// ---------- zemin ----------
defs += `
<radialGradient id="bgG" cx="0.22" cy="0.16" r="1.05"><stop offset="0" stop-color="#ffec96"/><stop offset="0.4" stop-color="#fad24a"/><stop offset="1" stop-color="#f6c63e"/></radialGradient>
<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="11" cy="11" r="5.2" fill="#d98f1c"/></pattern>
<pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><rect width="14" height="3.2" fill="#c97f16"/></pattern>
<linearGradient id="dotFade" x1="0" y1="0.3" x2="0.8" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0.75"/></linearGradient>
<mask id="dotM"><rect width="1024" height="1024" fill="url(#dotFade)"/></mask>
<linearGradient id="dotFade2" x1="1" y1="0" x2="0.4" y2="0.6"><stop offset="0" stop-color="#fff" stop-opacity="0.5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="dotM2"><rect width="1024" height="1024" fill="url(#dotFade2)"/></mask>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.16  0 0 0 0 0.05  0 0 0 0.9 -0.28"/></filter>
<pattern id="hk" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><rect width="11" height="2.4" fill="#5a4630"/></pattern>
<pattern id="hs" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><rect width="9" height="2" fill="#8f4f3c"/></pattern>
<pattern id="stp" width="20" height="20" patternUnits="userSpaceOnUse"><rect x="8" width="5" height="20" fill="#7fa3d1"/></pattern>
<pattern id="knit" width="16" height="14" patternUnits="userSpaceOnUse"><path d="M 0 2 L 8 10 L 16 2" fill="none" stroke="#c9728c" stroke-width="2.6"/></pattern>
<pattern id="hb" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><rect width="11" height="2.4" fill="#3f5f9c"/></pattern>
<filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6"/></filter>`;

const bg = `
<rect width="1024" height="1024" fill="url(#bgG)"/>
<path d="M 0 400 L 470 1024 L 0 1024 Z" fill="#f0b834"/>
<path d="M 0 560 L 330 1024 L 0 1024 Z" fill="#e8a82c"/>

<rect width="1024" height="1024" fill="url(#dots)" mask="url(#dotM)" opacity="0.4"/>
<rect width="1024" height="1024" fill="url(#dots)" mask="url(#dotM2)" opacity="0.2"/>
<path d="M 0 400 L 470 1024 L 380 1024 L 0 520 Z" fill="url(#hatch)" opacity="0.5"/>
<g fill="#fff6c4">
  <path d="M -10 -10 L 130 -10 L 560 300 L 520 318 Z" opacity="0.28"/>
  <path d="M -10 120 L -10 60 L 300 330 L 280 352 Z" opacity="0.22"/>
  <path d="M 62 84 L 128 112 L 122 126 L 58 102 Z"/>
  <path d="M 112 128 L 170 152 L 165 165 L 108 144 Z"/>
  <path d="M 160 170 L 212 192 L 207 204 L 156 185 Z" opacity="0.9"/>
  <path d="M 206 212 L 250 230 L 246 241 L 202 225 Z" opacity="0.75"/>
  <path d="M 250 252 L 284 266 L 281 275 L 247 263 Z" opacity="0.55"/>
</g>`;

// ---------- konuşma balonu ----------
const bubble =
  part(
    'bub',
    'M 664 66 L 958 52 Q 982 52 984 76 L 992 236 Q 992 258 968 260 L 776 268 L 716 322 L 728 270 L 676 272 Q 652 272 650 248 L 642 92 Q 642 68 664 66 Z',
    '#fffdf6',
    {
      sw: 11,
      off: [8, 10],
      shade: [['M 992 150 L 992 280 L 640 280 L 650 236 L 900 226 Q 950 222 956 170 Z', '#d9dce8']],
    },
  ) +
  `<g transform="rotate(-3 818 160)" stroke-linejoin="miter" fill="none">
    <g transform="translate(5,6)" stroke="#7d0f22"><ellipse cx="735" cy="162" rx="33" ry="47" stroke-width="27"/><path d="M 808 222 L 808 114 L 840 114 M 808 164 L 860 164" stroke-width="27"/></g>
    <g transform="translate(5,6)" fill="#7d0f22"><path d="M 904 100 L 942 100 L 932 184 L 914 184 Z"/><circle cx="923" cy="211" r="15"/></g>
    <g stroke="#e3233d"><ellipse cx="735" cy="162" rx="33" ry="47" stroke-width="27"/><path d="M 808 222 L 808 114 L 840 114 M 808 164 L 860 164" stroke-width="27"/></g>
    <g fill="#e3233d"><path d="M 904 100 L 942 100 L 932 184 L 914 184 Z"/><circle cx="923" cy="211" r="15"/></g>
    <g stroke="#ff8d86" stroke-width="5" stroke-linecap="round"><path d="M 714 138 Q 720 122 732 118"/><path d="M 800 118 L 800 150"/></g>
  </g>`;

// ---------- saç (arka) ----------
const HAIR = '#1b1a26';
const HAIR_HI = '#3d3a6b';
const hairBack = part(
  'hback',
  'M 520 292 C 400 288 344 372 340 500 L 326 770 L 716 770 L 704 500 C 698 372 640 288 520 292 Z',
  HAIR,
);

// ---------- tişört, boyun, üst ----------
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
const BE = '#ecdcb6',
  BE_S = '#bd9f74',
  BE_D = '#94775a';
// oversize krem kapüşonlu sweatshirt: yuvarlak yaka bandı, kapüşon boyun yanlarında, pembe uçlu bağcık
const hood = part(
  'hood',
  'M 414 806 Q 392 742 446 716 L 598 716 Q 652 742 630 806 Q 580 772 522 772 Q 464 772 414 806 Z',
  BE_S,
  {
    sw: 8,
    off: [0, 0],
    shade: [['M 560 716 L 598 716 Q 652 742 630 806 Q 600 784 566 776 Z', BE_D]],
  },
);
const NECKL = 'M 438 790 Q 462 852 522 858 Q 582 852 606 790';
const body = part(
  'body',
  'M 430 784 Q 380 800 300 834 Q 228 868 206 1050 L 856 1050 Q 838 880 756 836 Q 670 800 614 784 Q 586 842 522 848 Q 458 842 430 784 Z',
  BE,
  {
    rim: [16, 3, RIM, 610],
    extra: `<path d="${NECKL}" fill="none" stroke="${INK}" stroke-width="38" transform="translate(0,6)"/>
    <path d="${NECKL}" fill="none" stroke="#f7ecd0" stroke-width="24" transform="translate(0,4)"/>
    <path d="M 522 862 Q 582 856 608 796" fill="none" stroke="${BE_S}" stroke-width="24"/>
    <g fill="none" stroke="${BE_D}" stroke-width="4" stroke-linecap="round"><path d="M 336 842 Q 318 930 322 1046"/><path d="M 722 842 Q 742 930 740 1046"/></g>
    <circle cx="490" cy="872" r="6" fill="${INK}"/><circle cx="556" cy="872" r="6" fill="${INK}"/>
    <path d="M 782 900 L 806 968 L 794 970 Z M 812 892 L 838 964 L 826 966 Z M 372 900 L 362 972 L 371 972 Z" fill="${INK}"/>`,
    shade: [
      ['M 640 792 L 624 880 L 640 1050 L 870 1050 L 838 880 L 756 836 Z', BE_S],
      ['M 700 820 L 756 836 L 838 880 L 870 1050 L 740 1050 Z', 'url(#hk)', 0.4],
      ['M 700 830 L 760 1050 L 700 1050 L 676 920 Z', BE_D, 0.45],
      ['M 300 834 L 340 818 L 300 930 L 250 1050 L 200 1050 Z', '#fbf1d6'],
    ],
  },
);
const cord = (
  d,
  tip,
) => `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${INK}" stroke-width="18"/><path d="${d}" stroke="#fffaf0" stroke-width="8"/>
  <path d="${tip}" stroke="${INK}" stroke-width="24"/><path d="${tip}" stroke="#f3719f" stroke-width="13"/></g>`;
const strings =
  cord('M 490 874 Q 480 926 490 984', 'M 488 962 L 491 996') +
  cord('M 556 874 Q 566 920 560 962', 'M 562 942 L 559 974');

// ---------- kıyafet denemeleri (yalnız gövde değişir) ----------
const SIL = 'M 430 784 Q 380 800 300 834 Q 228 868 206 1050 L 856 1050 Q 838 880 756 836 Q 670 800 614 784 ';
const CREW = SIL + 'Q 586 842 522 848 Q 458 842 430 784 Z';
const VEE = SIL + 'L 522 936 L 430 784 Z';
const gshade = [
  ['M 640 792 L 624 880 L 640 1050 L 870 1050 L 838 880 L 756 836 Z', '#3a2030', 0.2],
  ['M 700 820 L 756 836 L 838 880 L 870 1050 L 740 1050 Z', 'url(#hk)', 0.35],
  ['M 300 834 L 340 818 L 300 930 L 250 1050 L 200 1050 Z', '#fff', 0.3],
];
const seams = (c) =>
  `<g fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"><path d="M 336 842 Q 318 930 322 1046"/><path d="M 722 842 Q 742 930 740 1046"/></g>`;
const teeLine = `<path d="M 474 824 Q 522 866 570 824" fill="none" stroke="${INK}" stroke-width="5"/>`;
const panel = (
  l,
  r,
  bl,
  br,
  y,
) => `<path d="M ${l} ${y} L ${r} ${y} L ${br} 1050 L ${bl} 1050 Z" fill="#f6f1e6"/><path d="M ${(l + r) / 2 + 20} ${y} L ${r} ${y} L ${br} 1050 L ${(bl + br) / 2 + 24} 1050 Z" fill="#cfccd6"/>${teeLine}
  <path d="M ${l} ${y} L ${bl} 1050 M ${r} ${y} L ${br} 1050" stroke="${INK}" stroke-width="8" fill="none"/>`;
const rib = (d, c) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="36" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="23" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="23" stroke-dasharray="2.5 9" opacity="0.45"/>`;
const under = `<path d="M 440 776 L 604 776 L 522 950 Z" fill="#f6f1e6"/><path d="M 560 776 L 604 776 L 522 950 Z" fill="#cfccd6"/>`;
function shirtB() {
  const BASE = '#bcd5f1',
    STR = '#f6faff',
    SH = '#4a6aaa';
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  // çizgiler düz paralel değil: aşağı doğru hafif açılır, kırışıkta dalgalanır
  const torsoStripes = seq(18, (i) => {
    const x = 346 + i * 22,
      w = 7 * Math.sin(x * 0.045),
      dr = (x - 522) * 0.07;
    return `<path d="M ${x} 776 C ${x + w} 850 ${x - w * 1.4} 940 ${x + dr} 1052"/>`;
  });
  const sleeveStripes = (m) =>
    seq(7, (k) => {
      const X = (x) => (m ? 1044 - x : x);
      const sx = 728 + k * 21,
        sy = 824 + k * 11,
        ex = 752 + k * 27;
      return `<path d="M ${X(sx)} ${sy} Q ${X(sx + 26)} ${(sy + 1052) / 2} ${X(ex)} 1052"/>`;
    });
  const G = (inner) => `<g fill="none" stroke="${STR}" stroke-width="7">${inner}</g>`;
  const extra =
    G(torsoStripes) +
    // serin mavi sert gölgeler: sağ yan, kırışıklar, kayışın düşen gölgesi
    `<g fill="${SH}">
      <path d="M 640 792 L 624 880 L 640 1052 L 870 1052 L 838 880 L 756 836 Z" opacity="0.3"/>
      <path d="M 712 818 L 736 842 L 482 1070 L 448 1052 Z" opacity="0.55"/>
      <path d="M 600 884 Q 584 944 594 1014 L 608 1012 Q 602 944 616 888 Z" opacity="0.3"/>
      <path d="M 716 902 Q 680 932 662 992 L 678 994 Q 696 944 724 920 Z" opacity="0.32"/>
      <path d="M 418 904 Q 440 962 430 1044 L 446 1044 Q 458 962 436 904 Z" opacity="0.26"/>
      <path d="M 366 866 Q 392 890 398 930 L 386 932 Q 378 900 358 880 Z" opacity="0.24"/>
    </g>
    <path d="M 700 820 L 756 836 L 838 880 L 870 1052 L 760 1052 Z" fill="url(#hb)" opacity="0.28"/>
    <path d="M 340 830 L 372 822 L 352 930 L 332 1044 L 320 1044 Z" fill="#fff" opacity="0.35"/>
    <path d="M 606 896 L 594 968 L 601 968 Z M 672 950 L 656 1010 L 663 1010 Z M 430 916 L 440 980 L 433 980 Z" fill="${INK}"/>` +
    // tişört paneli (açık ön)
    panel(480, 564, 466, 580, 812) +
    // düğme patı (izleyicinin sağı) + ilik tarafı
    `<path d="M 564 812 L 590 818 L 606 1052 L 580 1052 Z" fill="#d3e3f6"/><path d="M 590 818 L 606 1052" stroke="${INK}" stroke-width="4" fill="none"/>
    <path d="M 564 812 L 580 1052" stroke="${INK}" stroke-width="8" fill="none"/>
    <path d="M 456 820 L 442 1052" stroke="#7f9cc8" stroke-width="3" fill="none"/>
    <g fill="#fffdf6" stroke="${INK}" stroke-width="3.5"><circle cx="581" cy="872" r="7.5"/><circle cx="589" cy="962" r="7.5"/><circle cx="594" cy="1036" r="7.5"/></g>
    <g stroke="${INK}" stroke-width="2"><path d="M 578 869 L 584 875 M 586 959 L 592 965"/></g>
    <g stroke="#5f7fb8" stroke-width="4" stroke-linecap="round"><path d="M 460 876 L 462 890"/><path d="M 453 964 L 455 978"/></g>` +
    // göğüs cebi (logosuz): çizgisi gövdeden kaçık
    `<path d="M 636 912 L 704 906 L 708 968 L 674 990 L 640 972 Z" fill="#a9c4e6" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <g stroke="${STR}" stroke-width="6" opacity="0.85"><path d="M 652 914 L 655 976"/><path d="M 674 912 L 676 984"/><path d="M 696 910 L 698 970"/></g>
    <path d="M 636 924 L 706 918" stroke="${INK}" stroke-width="3"/>` +
    // yaka: dik yaka + iki uç, çizgiler yaka kenarına paralel
    `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round">
      <path d="M 430 774 L 500 814 L 474 894 L 410 824 Z" fill="#d9e8f8"/>
      <path d="M 614 774 L 544 814 L 570 894 L 634 824 Z" fill="#9fbbe2"/>
    </g>
    <g fill="none" stroke="${STR}" stroke-width="5" opacity="0.9"><path d="M 424 812 L 476 866"/><path d="M 438 798 L 486 846"/><path d="M 452 788 L 494 826"/>
      <path d="M 620 812 L 568 866" opacity="0.6"/><path d="M 606 798 L 558 846" opacity="0.6"/><path d="M 592 788 L 550 826" opacity="0.6"/></g>
    <path d="M 474 894 L 500 814 M 570 894 L 544 814" stroke="${INK}" stroke-width="4" fill="none"/>
    <path d="M 494 842 Q 522 868 550 842" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M 498 856 Q 522 878 546 856" fill="none" stroke="#b9b6c6" stroke-width="3.5" stroke-linecap="round"/>`;
  const sleeve = (m) =>
    part(
      m ? 'slvL' : 'slvR',
      m
        ? 'M 196 1052 L 206 1052 Q 228 868 300 834 L 338 820 Q 316 930 322 1052 Z'
        : 'M 722 822 L 756 836 Q 838 880 858 1052 L 740 1052 Q 744 930 722 822 Z',
      BASE,
      {
        sw: 6,
        off: m ? [0, 0] : [4, 6],
        rim: m ? undefined : [16, 3, RIM],
        extra:
          G(sleeveStripes(m)) +
          (m
            ? ''
            : `<path d="M 700 800 L 880 800 L 880 1060 L 700 1060 Z" fill="${SH}" opacity="0.34"/><path d="M 700 800 L 880 800 L 880 1060 L 700 1060 Z" fill="url(#hb)" opacity="0.25"/><path d="M 770 900 Q 800 960 796 1040 L 810 1040 Q 816 960 784 896 Z" fill="${SH}" opacity="0.4"/>`),
      },
    );
  return { d: CREW, fill: BASE, shade: [], extra, post: sleeve(true) + sleeve(false) };
}
const ALT = {
  // a: kısa bomber + basic tişört
  a: {
    d: CREW,
    fill: '#e79db1',
    extra:
      seams('#b25f7b') +
      panel(458, 586, 436, 610, 796) +
      rib('M 436 790 Q 444 822 456 852', '#c26b88') +
      rib('M 608 790 Q 600 822 588 852', '#a85574') +
      `<path d="M 598 870 L 620 1050" stroke="#eceaf2" stroke-width="5" stroke-dasharray="5 5" fill="none"/><path d="M 446 870 L 424 1050" stroke="#eceaf2" stroke-width="5" stroke-dasharray="5 5" fill="none"/>`,
  },
  // b: oversize çizgili gömlek + tişört (ana sürüm, detaylı)
  b: shirtB(),
  // c: kolej hırka (V yaka, pembe kol + şerit)
  c: {
    pre: under,
    d: VEE,
    fill: '#f4e9d0',
    extra:
      `<path d="M 196 1050 L 206 1050 Q 228 868 300 834 L 338 820 Q 316 930 322 1050 Z" fill="#f29bb5"/><path d="M 722 824 L 756 836 Q 838 880 858 1050 L 740 1050 Q 742 930 722 824 Z" fill="#d9759a"/>` +
      seams(INK) +
      `<path d="M 432 788 L 522 936 L 612 788" fill="none" stroke="${INK}" stroke-width="40" stroke-linejoin="miter"/><path d="M 432 788 L 522 936 L 612 788" fill="none" stroke="#f29bb5" stroke-width="27"/><path d="M 432 788 L 522 936 L 612 788" fill="none" stroke="#fffaf0" stroke-width="6"/>
      <path d="M 522 958 L 522 1050" stroke="${INK}" stroke-width="5"/><g fill="#f29bb5" stroke="${INK}" stroke-width="4"><circle cx="522" cy="984" r="9"/><circle cx="522" cy="1034" r="9"/></g>`,
  },
  // d: örgü kazak (pudra pembe)
  d: {
    d: CREW,
    fill: '#f6cbd3',
    extra:
      `<rect x="180" y="760" width="700" height="300" fill="url(#knit)" opacity="0.55"/>` +
      seams('#c9728c') +
      `<path d="${'M 438 790 Q 462 852 522 858 Q 582 852 606 790'}" fill="none" stroke="${INK}" stroke-width="42" transform="translate(0,6)"/><path d="M 438 790 Q 462 852 522 858 Q 582 852 606 790" fill="none" stroke="#fbe3e8" stroke-width="28" transform="translate(0,4)"/><path d="M 438 790 Q 462 852 522 858 Q 582 852 606 790" fill="none" stroke="#c9728c" stroke-width="28" stroke-dasharray="3 9" transform="translate(0,4)"/>`,
  },
  // e: yarım fermuarlı polar (dik yaka)
  e: {
    d: CREW,
    fill: '#d6d0e6',
    extra:
      seams('#9087b0') +
      `<path d="M 322 962 Q 522 996 740 950" fill="none" stroke="#9087b0" stroke-width="5"/><path d="M 322 962 Q 522 996 740 950 L 760 1050 L 300 1050 Z" fill="#bfb7d6" opacity="0.6"/>`,
    post:
      part('colE', 'M 446 762 Q 522 790 598 762 L 618 812 Q 522 862 426 812 Z', '#e8e3f3', {
        sw: 8,
        off: [2, 4],
        shade: [['M 540 772 L 598 762 L 618 812 Q 570 840 540 846 Z', '#b9b0d2']],
      }) +
      `<path d="M 522 778 L 522 968" stroke="${INK}" stroke-width="13"/><path d="M 522 778 L 522 968" stroke="#eceaf2" stroke-width="5" stroke-dasharray="4 4"/>
        <path d="M 522 790 L 522 826" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M 522 792 L 522 824" stroke="#f3719f" stroke-width="11" stroke-linecap="round"/>`,
  },
};

// çapraz çanta kayışı: sağ omuzdan sol alta
const strap = part('strap', 'M 668 800 L 712 818 L 448 1050 L 384 1050 Z', '#6b4a33', {
  shade: [['M 690 809 L 712 818 L 448 1050 L 416 1050 Z', '#4a3122']],
  extra: `<path d="M 672 812 L 400 1046" stroke="#a37752" stroke-width="5" stroke-dasharray="16 12" fill="none"/>`,
  sw: 8,
  off: [3, 5],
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

// ---------- ice latte + el ----------
// Sıra: bej kol (alttan) -> kol ağzı -> bilek -> el sırtı -> bardağın önünü saran dört parmak
const sleeve = part('sleeve', 'M 74 1050 L 96 966 Q 150 950 208 970 L 244 1050 Z', BE, {
  sw: 9,
  off: [4, 5],
  shade: [
    ['M 160 958 L 208 970 L 244 1050 L 184 1050 Z', BE_S],
    ['M 96 966 L 118 961 L 100 1050 L 74 1050 Z', '#f6e8c6'],
  ],
  extra: `<path d="M 92 986 Q 150 970 214 990" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <path d="M 94 976 Q 150 960 212 980" fill="none" stroke="${BE_D}" stroke-width="3" opacity="0.7"/>
  <path d="M 132 1004 L 126 1046 M 178 1006 L 190 1046" stroke="${BE_D}" stroke-width="4" stroke-linecap="round"/><path d="M 112 966 L 110 978 M 130 962 L 129 974 M 150 960 L 150 972 M 170 962 L 171 974 M 190 967 L 192 979" stroke="${BE_D}" stroke-width="3" stroke-linecap="round"/>`,
});
const handBack = part(
  'handB',
  'M 188 838 Q 162 828 144 848 Q 128 872 124 912 Q 122 950 126 990 L 184 992 Q 182 968 188 954 Z',
  SK,
  {
    sw: 7,
    off: [3, 4],
    shade: [
      ['M 160 900 Q 172 940 186 954 L 184 992 L 150 992 Q 150 940 160 900 Z', SK_S],
      ['M 140 862 Q 150 846 166 842 L 166 852 Q 154 856 148 870 Z', SK_L, 0.85],
    ],
    extra: `<g fill="none" stroke="${SK_S}" stroke-width="3" stroke-linecap="round"><path d="M 170 852 Q 164 862 168 872"/><path d="M 172 880 Q 166 890 170 900"/><path d="M 174 908 Q 168 916 172 926"/></g>`,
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
const A = ALT[OUT];
const torso = A
  ? (A.pre || '') +
    tee +
    neck +
    part('alt', A.d, A.fill, { rim: [16, 3, RIM, 610], shade: A.shade || gshade, extra: A.extra }) +
    (A.post || '') +
    strap
  : hood + tee + neck + body + strap + strings;
const figure =
  `<g transform="${HEAD}">${hairBack}</g><g transform="translate(0,-36)">${torso}</g>` +
  `<g transform="${HEAD}">${strandL + strandR + face + features + bangs + `<g transform="translate(522 264) scale(1.2 1.28) translate(-522 -264)">${bun}</g>` + band + cup(false) + cup(true)}</g>` +
  `<g transform="translate(270 1012) scale(0.87) translate(-270 -1012)"><g transform="translate(30,-40)">${straw + glass + lid}</g>` +
  `<g transform="${HANDT}">${fingers}</g></g>`;
void sleeve;
void handBack; // 6. tur: el sırtı ve kol ağzı kaldırıldı (Cenk), yalnız parmaklar

// zemin + grain her türevde tam taşar; `body` balon/figür (vb: viewBox, size: px)
const wrap = (
  body,
  vb = '0 0 1024 1024',
  size = 1024,
) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${size}" height="${size}">
<defs>${defs}</defs>
${bg}
${body}
<rect width="1024" height="1024" filter="url(#grain)" style="mix-blend-mode:multiply" opacity="0.5"/>
</svg>`;
const content = `${bubble}
<g filter="url(#rough)">${figure}</g>`;
const svg = wrap(content);
// oyun ikonu türevleri (game/tools/make-icons.mjs okur):
// maskable: zemin tam taşar; figür alt ortaya sabit ×0,8 (gövde alttan taşmaya devam eder), balon aynı ölçekte
// içeri/aşağı kaydırılır: "OF !" güvenli daire (r = %40) içinde kalsın
const MS = 0.8,
  MB = [-56, 34];
const svgMaskable = wrap(
  `<g transform="translate(512 1024) scale(${MS}) translate(-512 -1024)"><g transform="translate(${MB[0] / MS} ${MB[1] / MS})">${bubble}</g>
<g filter="url(#rough)">${figure}</g></g>`,
);
const svgFavicon = wrap(bubble, '627 0 380 380', 380);
if (!process.env.OUTFIT) writeFileSync(join(HERE, 'icon.svg'), svg);
mkdirSync(join(HERE, 'outfits'), { recursive: true });

// ---------- render ----------
const b64 = (p) => 'data:image/png;base64,' + readFileSync(p).toString('base64');
const browser = await chromium.launch({ args: ['--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
await page.setContent(`<body style="margin:0;background:#f5c842">${svg}</body>`);
if (process.env.OUTFIT) {
  await page.screenshot({ path: join(HERE, 'outfits', `outfit-${OUT}.png`) });
  await browser.close();
  process.exit(0);
}
await page.screenshot({ path: join(HERE, 'icon-1024.png'), omitBackground: false });
await page.setContent(`<body style="margin:0;background:#f5c842">${svgMaskable}</body>`);
await page.screenshot({ path: join(HERE, 'icon-maskable-1024.png') });
await page.setViewportSize({ width: 380, height: 380 });
await page.setContent(`<body style="margin:0;background:#f5c842">${svgFavicon}</body>`);
await page.screenshot({ path: join(HERE, 'favicon-380.png') });
const NEW = b64(join(HERE, 'icon-1024.png'));

const ph = (c) =>
  `<div class="app"><div class="ic" style="background:${c}"></div><div class="lb">&nbsp;</div></div>`;
await page.setViewportSize({ width: 900, height: 620 });
await page.setContent(`<style>
body{margin:0;width:900px;height:620px;background:radial-gradient(120% 90% at 30% 10%,#2b3350,#0e1018 70%);font-family:-apple-system,'SF Pro Text','Helvetica Neue',sans-serif;color:#fff;display:flex;gap:70px;align-items:center;justify-content:center}
.grid{display:grid;grid-template-columns:repeat(2,180px);gap:44px 56px}
.app{display:flex;flex-direction:column;align-items:center;gap:12px}
.ic{width:180px;height:180px;border-radius:41px;overflow:hidden;box-shadow:0 10px 24px #0008}
.ic img{width:100%;height:100%;display:block}
.lb{font-size:22px;font-weight:500;text-shadow:0 1px 3px #000a}
.small{display:flex;flex-direction:column;gap:26px;align-items:center}
.row{display:flex;gap:20px}
.s .ic{width:60px;height:60px;border-radius:13.5px;box-shadow:0 3px 8px #0008}
.s .lb{font-size:11px}.s.app{gap:5px}
.cap{font-size:13px;color:#9aa3c0}
</style>
<div class="grid">
  <div class="app"><div class="ic"><img src="${NEW}"></div><div class="lb">OF!İŞ</div></div>
  ${ph('#5b6072')}${ph('#474b5a')}${ph('#6c7182')}
</div>
<div class="small">
  <div class="cap">60 px</div>
  <div class="row">
    <div class="app s"><div class="ic"><img src="${NEW}"></div><div class="lb">OF!İŞ</div></div>
    <div class="app s"><div class="ic" style="background:#5b6072"></div><div class="lb">&nbsp;</div></div>
    <div class="app s"><div class="ic" style="background:#474b5a"></div><div class="lb">&nbsp;</div></div>
  </div>
  <div class="cap">40 px</div>
  <div class="row"><div class="ic" style="width:40px;height:40px;border-radius:9px"><img src="${NEW}"></div><div class="ic" style="width:40px;height:40px;border-radius:9px;background:#5b6072"></div></div>
</div>`);
await page.screenshot({ path: join(HERE, 'home-mock.png') });

// eski pixel ikonla yan yana (karar kaydı): yalnız SIDE=1 OLD_ICON=yol.png ile; varsayılan koşu dokunmaz
if (process.env.SIDE && process.env.OLD_ICON) {
  const OLD = b64(process.env.OLD_ICON);
  await page.setViewportSize({ width: 1120, height: 600 });
  await page.setContent(`<style>body{margin:0;width:1120px;height:600px;background:#1a1c24;display:flex;gap:32px;align-items:center;justify-content:center;font:600 16px -apple-system,sans-serif;color:#c9cbe0}
  figure{margin:0;display:flex;flex-direction:column;gap:12px;align-items:center}img{width:512px;height:512px;display:block}</style>
  <figure><img src="${OLD}" style="image-rendering:pixelated"><figcaption>Mevcut (pixel)</figcaption></figure>
  <figure><img src="${NEW}"><figcaption>Yeni (çizim, önizleme)</figcaption></figure>`);
  await page.screenshot({ path: join(HERE, 'side-by-side.png') });
}
// kıyafet denemeleri + toplu sayfa: yalnız SHEET=1 ile (varsayılan koşu outfits/ klasörüne dokunmaz)
if (!process.env.SHEET) {
  await browser.close();
  console.log('ok');
  process.exit(0);
}
const NAMES = {
  a: 'A · Bomber + tişört',
  h: 'H · Krem kapüşonlu',
  c: 'C · Kolej hırka',
  d: 'D · Örgü kazak',
  e: 'E · Yarım fermuar polar',
};
for (const k of Object.keys(NAMES))
  execFileSync(process.execPath, [fileURLToPath(import.meta.url)], {
    env: { ...process.env, OUTFIT: k },
    stdio: 'inherit',
  });
const cells = [
  ['Ana · Çizgili gömlek (B)', NEW],
  ...Object.entries(NAMES).map(([k, n]) => [n, b64(join(HERE, 'outfits', `outfit-${k}.png`))]),
];
await page.setViewportSize({ width: 1320, height: 940 });
await page.setContent(`<style>body{margin:0;width:1320px;height:940px;background:#1a1c24;display:grid;grid-template-columns:repeat(3,400px);gap:22px 30px;align-content:center;justify-content:center;font:600 17px -apple-system,sans-serif;color:#d5d7ea}
figure{margin:0;display:flex;flex-direction:column;gap:10px;align-items:center}img{width:400px;height:400px;display:block;border-radius:6px}</style>
${cells.map(([n, src]) => `<figure><img src="${src}"><figcaption>${n}</figcaption></figure>`).join('')}`);
await page.screenshot({ path: join(HERE, 'outfits', 'contact-sheet.png') });
await browser.close();
console.log('ok');
