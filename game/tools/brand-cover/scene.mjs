// "Kapanan asansör" sahnesi (Cenk 2026-12-23: K1). Bir kadraj = bir yerleşim nesnesi (layouts.mjs); aynı parçalar
// yeniden yerleştirilir, resim kırpılmaz. Zombi kümeleri kapı kenarına, düğme paneli Pınar'ın parmağına bağlıdır.
import * as K from './kit.mjs';
import * as Girl from './girl.mjs';
import * as Zo from './zombies.mjs';
import * as It from './items.mjs';

const { part, INK } = K;
export const BASE_DEFS = K.getDefs();
export const TILT = -3;
// küme uzayı: kümeler dik telefon kapağında ölçüldü (sol kapı kenarı 306, sağ 956)
export const [KL, KR] = [306, 956];
const LEFT = { suit: '#b26a34', suitD: '#874a24' };
const RIGHT = { suit: '#96493a', suitD: '#6e3230' };
const MID = { suit: '#d39a3c', suitD: '#ab7424' };

// titrek el çizimi kenar: sapma ve dalga boyu kadraj ölçeğiyle küçülür (küçük kadrajda çizgi tırtıklaşmasın)
const rough = (id, k, freq, scale, seed) =>
  `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="${freq / k}" numOctaves="2" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${scale * k}"/></filter>`;

export const defs = ({ W, H, gap, girl }) => `
${rough('rough', girl.S / 1.18, 0.03, 6, 3)}${rough('rough2', gap.k, 0.022, 7, 11)}
<radialGradient id="hall" gradientUnits="userSpaceOnUse" cx="${gap.cx}" cy="${gap.cy}" r="${gap.r}"><stop offset="0" stop-color="#ffe98f"/><stop offset="0.45" stop-color="#fbd24a"/><stop offset="1" stop-color="#eda92a"/></radialGradient>
<pattern id="dots" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="scale(${gap.k}) rotate(28)"><circle cx="15" cy="15" r="7" fill="#d98f1c"/></pattern>
<pattern id="dotsN" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="scale(${gap.k}) rotate(28)"><circle cx="13" cy="13" r="5" fill="#0f1424"/></pattern>
<linearGradient id="dn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="up" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="mTop" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H * 0.31}" fill="url(#dn)"/></mask>
<mask id="mBot" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect y="${H * 0.66}" width="${W}" height="${H * 0.34}" fill="url(#up)"/></mask>`;

export const silhouette = ([x, y, s, r]) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M -86 20 Q -104 -120 0 -126 L 18 -146 L 26 -122 Q 100 -110 86 20 Q 80 112 0 114 Q -80 112 -86 20 Z M -82 -10 Q -116 -26 -112 8 Q -106 36 -80 26 Z M 82 -10 Q 116 -26 112 8 Q 106 36 80 26 Z M -46 90 H 46 V 130 Q 130 150 160 210 L 180 700 H -180 L -160 210 Q -130 150 -46 130 Z" fill="#d98f1c"/><ellipse cx="-32" cy="-4" rx="22" ry="17" fill="#fff0a4"/><ellipse cx="36" cy="0" rx="17" ry="20" fill="#fff0a4"/><circle cx="-28" cy="2" r="6" fill="#8a4a12"/><circle cx="40" cy="-6" r="5" fill="#8a4a12"/></g>`;

// kapı kenarındaki iki zombi: gövde koridorda (kapı önünü keser), kollar ve kavrayan parmaklar kapının önünde.
// Ceket rengi gövdede ve kolda aynıdır (aynı kişi olduğu buradan okunur).
export const crewL = {
  body: () => Zo.zombie({ id: 'zb', x: 398, y: 1296, r: -12, s: 1.06, hair: 'mess', mouth: 'oh', ...LEFT }),
  reach: () =>
    Zo.reach({
      id: 'a3',
      x1: 338,
      y1: 1530,
      x2: 198,
      y2: 1566,
      item: It.pad('pd'),
      s: 1.04,
      turn: 26,
      r: -9,
      g: [34, -80],
      round: true,
      w: 74,
      ...LEFT,
    }) +
    Zo.reach({
      id: 'a1',
      x1: 352,
      y1: 1446,
      x2: 214,
      y2: 1316,
      item: It.phone('ph'),
      s: 1.12,
      turn: 30,
      r: -13,
      g: [34, -62],
      ...LEFT,
    }),
  grip: () => Zo.grip(KL - 8, 1656, -1, 0.9, -3),
};
export const crewR = {
  body: () =>
    Zo.zombie({
      id: 'zc',
      x: 868,
      y: 1304,
      r: 12,
      s: 1.04,
      hair: 'part',
      mouth: 'side',
      eyes: [
        [-42, -8, 28, 30, -48, 0, 10],
        [48, -8, 30, 32, 36, 4, 12],
      ],
      over: Zo.glasses,
      tie: '#f6c63e',
      ...RIGHT,
    }),
  reach: () =>
    Zo.reach({
      id: 'a4',
      x1: 924,
      y1: 1526,
      x2: 1048,
      y2: 1562,
      item: It.folder('fo'),
      s: 0.9,
      turn: -26,
      flip: -1,
      r: 7,
      g: [-88, -74],
      round: true,
      w: 74,
      ...RIGHT,
    }) +
    Zo.reach({
      id: 'a2',
      x1: 912,
      y1: 1440,
      x2: 1050,
      y2: 1296,
      item: It.calendar('cal'),
      s: 1.02,
      turn: -26,
      flip: -1,
      r: 8,
      g: [-66, -62],
      ...RIGHT,
    }),
  grip: () => Zo.grip(KR + 8, 1652, 1, 0.9, 3),
};
export const extra = (e, i) =>
  Zo.zombie({
    id: `ze${i}x`,
    hair: 'bob',
    mouth: 'yawn',
    eyes: [
      [-40, -10, 32, 34, -34, -20, 12],
      [44, -6, 30, 32, 56, 2, 12],
    ],
    ...MID,
    ...e,
  });

function door(m, { open, L, R, H, gap }) {
  const k = gap.k;
  const x0 = m ? R : open.x0;
  const w = m ? open.x1 - R : L - open.x0;
  const e = m ? R : L;
  const d = m ? 1 : -1;
  const y = open.y - 10;
  const h = H - y + 20;
  const bar = (at, width, fill, o = 1) =>
    `<rect x="${m ? e + at * k : e - (at + width) * k}" y="${y}" width="${width * k}" height="${h}" fill="${fill}" opacity="${o}"/>`;
  return `<g clip-path="url(#gap)"><rect x="${x0}" y="${y}" width="${w}" height="${h}" fill="${m ? '#6b7aa6' : '#7f8fbb'}"/>
  <path d="M ${e + d * w * 0.36} ${y} L ${e + d * w * 0.54} ${y} L ${e + d * w * 0.8} ${y + h} L ${e + d * w * 0.56} ${y + h} Z" fill="#a9b7da" opacity="${m ? 0.45 : 0.75}"/>
  <rect x="${m ? x0 + w - 44 * k : x0}" y="${y}" width="${44 * k}" height="${h}" fill="#4a5780"/>
  <rect x="${x0}" y="${H * 0.66}" width="${w}" height="${H * 0.36}" fill="url(#dotsN)" mask="url(#mBot)" opacity="0.5"/>
  ${bar(0, 78, '#ffeeb0', 0.3)}${bar(0, 48, '#ffeeb0', 0.55)}${bar(0, 30, '#242b45')}${bar(0, 10, '#ffd95a')}
  <path d="M ${e} ${y} V ${y + h} M ${e + d * 30 * k} ${y} V ${y + h}" stroke="${INK}" stroke-width="${8 * k}"/>
  <rect x="${x0}" y="${y}" width="${w}" height="${34 * k}" fill="#1b2138" opacity="0.6"/></g>`;
}

// kat göstergesi: 24 ve aşağı ok; merkez (0,0), 280 × 160
const display = ({ x, y, k }) =>
  `<g transform="translate(${x} ${y}) scale(${k}) translate(-632 -862)">${part('disp', 'M 492 800 Q 492 786 506 786 L 756 782 Q 770 782 770 796 L 772 926 Q 772 940 758 940 L 508 942 Q 494 942 494 928 Z', '#12141c', { sw: 9, off: [5, 7], extra: `<g fill="none" stroke="#ff5a4d" stroke-width="17" stroke-linejoin="round" stroke-linecap="round"><path d="M 578 822 H 630 V 862 H 578 V 904 H 630"/><path d="M 654 822 V 862 H 706 M 706 822 V 904"/></g><path d="M 522 850 L 556 850 L 539 880 Z" fill="#ff5a4d"/><path d="M 494 786 L 600 784 L 540 942 L 494 942 Z" fill="#fff" opacity="0.07"/>` })}</g>`;

// düğme paneli (dik kapak uzayı); basılan düğme (1254, PY)
export const PY = 2300;
const button = (x, y) =>
  `<g transform="translate(${x} ${y}) skewY(9)"><ellipse cx="-7" rx="27" ry="37" fill="#59658f" stroke="${INK}" stroke-width="7"/><ellipse rx="25" ry="35" fill="#e9ecf5" stroke="${INK}" stroke-width="6"/><ellipse cx="-3" cy="-6" rx="11" ry="16" fill="#fff"/></g>`;
export const PLATE = 'M 1186 1690 L 1330 1738 V 2660 L 1186 2490 Z';
export const lamp = `<clipPath id="pnC"><path d="${PLATE}"/></clipPath><g clip-path="url(#pnC)"><g transform="translate(1246 ${PY})"><circle r="120" fill="#ff5a4d" opacity="0.28"/><circle r="84" fill="#ff8d66" opacity="0.4"/></g></g>`;
export const plate = `<path d="${PLATE}" fill="${INK}" transform="translate(-5 8)" stroke="${INK}" stroke-width="10"/><path d="${PLATE}" fill="#c9a24a" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><path d="M 1186 1690 L 1206 1697 V 2512 L 1186 2490 Z" fill="#f2d487"/>
${[0, 1, 2, 3].map((i) => button(1250, 1836 + i * 96)).join('')}`;
/** basılan düğme (kapıyı kapat) */
export const push = `<g transform="translate(1254 ${PY}) skewY(9)"><ellipse cx="-7" rx="44" ry="62" fill="#7a1626" stroke="${INK}" stroke-width="8"/><ellipse rx="41" ry="58" fill="#ff3f45" stroke="${INK}" stroke-width="7"/><g fill="#fff" transform="translate(5 0)"><path d="M -25 -19 L -6 0 L -25 19 Z M 25 -19 L 6 0 L 25 19 Z"/><rect x="-2.8" y="-27" width="5.6" height="54"/></g></g>`;
const panel = `${plate}
${lamp}
${push}`;
export const ticks = `<g stroke="#ffe45c" stroke-width="11" stroke-linecap="round"><path d="M 1190 ${PY - 88} L 1172 ${PY - 126} M 1240 ${PY - 96} L 1236 ${PY - 140} M 1168 ${PY - 46} L 1130 ${PY - 66}"/></g>`;

// yan duvardaki tutunma çubuğu ve levha derzleri (yatay kadrajda boş duvarı böler)
const rail = ({ H, corner, rail: [y0, y1] }) =>
  `<path d="M ${corner.l * 0.5} -40 V ${H + 40}" stroke="#1f2640" stroke-width="5"/><rect x="-40" y="${y0 + 5}" width="${corner.l - 4}" height="${y1 - y0}" rx="14" fill="${INK}"/><rect x="-40" y="${y0}" width="${corner.l - 6}" height="${y1 - y0}" rx="14" fill="#8f9dc4" stroke="${INK}" stroke-width="6"/><rect x="-40" y="${y0 + 6}" width="${corner.l - 24}" height="6" rx="3" fill="#cdd6ee"/>`;

/** Kapı kapanıyor: kapı yüzeyinde hız çizgileri [x, y, uzunluk, yön]. */
const speed = (list, k) =>
  `<g fill="${INK}" opacity="0.85">${list.map(([x, y, w, d]) => `<path d="M ${x} ${y} L ${x + d * w} ${y + 3 * k} L ${x} ${y + 7 * k} Z"/>`).join('')}</g>`;

export function cover(o, logo) {
  K.setDefs(BASE_DEFS + defs(o));
  const { W, H, open, corner, L, R, girl, crew, gap } = o;
  const k = girl.S / 1.18;
  const cl = `translate(${L} ${crew.y}) scale(${crew.k}) translate(${-KL} -1300)`;
  const cr = `translate(${R} ${crew.y + (crew.dy ?? 0)}) scale(${crew.k}) translate(${-KR} -1300)`;
  const pn = `translate(${girl.cx} ${girl.y}) scale(${k}) translate(-630 -1232)`;
  const e = 40; // pürüz süzgeci kenarı kemirmesin diye zemin tuvalden taşar
  const room = `<rect x="${-e}" y="${-e}" width="${W + 2 * e}" height="${H + 2 * e}" fill="#1f2640"/>
  <rect x="${corner.l}" y="${corner.top}" width="${corner.r - corner.l}" height="${open.y - corner.top}" fill="#46547f"/><rect x="${corner.l}" y="${corner.top}" width="${corner.r - corner.l}" height="${26 * gap.k}" fill="#2b3454"/>
  <path d="M ${corner.l} ${corner.top} H ${corner.r}" stroke="${INK}" stroke-width="${7 * gap.k}"/>`;
  const wall = (m) => {
    const [cx, ex, far] = m ? [corner.r, W + e, corner.wr] : [corner.l, -e, corner.wl];
    const shape = `M ${far} ${-e} L ${cx} ${corner.top} V ${H + e} H ${ex} V ${-e} Z`;
    return `<path d="${shape}" fill="${m ? '#323d61' : '#2a3352'}"/><path d="M ${far} ${-e} L ${cx} ${corner.top} V ${H + e}" fill="none" stroke="${INK}" stroke-width="${9 * gap.k}"/>`;
  };
  const hall = `<g clip-path="url(#gap)"><rect x="${open.x0}" y="${open.y}" width="${open.x1 - open.x0}" height="${H - open.y + e}" fill="url(#hall)"/><rect x="${open.x0}" y="${open.y}" width="${open.x1 - open.x0}" height="${H - open.y + e}" fill="url(#dots)" opacity="0.35"/>
  ${o.crowd.map(silhouette).join('')}${o.extras.map(extra).join('')}<g transform="${cl}">${crewL.body()}</g><g transform="${cr}">${crewR.body()}</g></g>`;
  const frame = `<path d="M ${open.x0} ${H + e} V ${open.y} H ${open.x1} V ${H + e}" fill="none" stroke="${INK}" stroke-width="${14 * gap.k}"/>`;
  const figure = `<g transform="translate(${girl.cx - 522 * girl.S} ${girl.y}) scale(${girl.S})">${Girl.hairBackG(TILT)}${Girl.torso()}${Girl.pressArm({ wx: 922, wy: 930, rot: -8 })}${Girl.headGroup(TILT)}${Girl.latteArm()}${Girl.latte}${Girl.latteFingers}</g>`;
  const body = `<clipPath id="gap"><rect x="${open.x0}" y="${open.y}" width="${open.x1 - open.x0}" height="${H - open.y + e}"/></clipPath>
<g filter="url(#rough2)">${room}<rect width="${W}" height="${H * 0.31}" fill="url(#dotsN)" mask="url(#mTop)" opacity="0.35"/>${hall}${door(false, o)}${door(true, o)}${frame}${o.disp ? display(o.disp) : ''}${wall(false)}${wall(true)}${o.rail ? rail(o) : ''}<g transform="${pn}">${panel}</g>${speed(o.speed, gap.k)}<g transform="${cl}">${crewL.reach()}${crewL.grip()}</g><g transform="${cr}">${crewR.reach()}${crewR.grip()}</g></g>
<g filter="url(#rough)">${figure}</g><g transform="${pn}">${ticks}</g>
<g transform="translate(${o.logo.x} ${o.logo.y}) scale(${o.logo.s}) translate(0 22)">${logo}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${K.getDefs()}</defs>${body}<rect width="${W}" height="${H}" filter="url(#grain)" style="mix-blend-mode:multiply" opacity="${Math.min(0.45, 0.2 + 0.25 * gap.k)}"/></svg>`;
}
