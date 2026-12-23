// Yükleme ekranının (#boot) katmanları: kapağın ("Kapanan asansör") kendi parçaları, telefon kapağının uzayında (Cenk
// 2026-12-23, kapak için: "bunu loadingede uyarlayamazmıyız"). Kapı kapalıyken Pınar müziğine sallanır; 24. katta kanatlar
// kapaktaki yerine (306 / 956) çekilir, zombiler uzanır, düğme yanar: son kare kapağın kendisi. Basan: ../sync-boot.mjs.
import * as K from './kit.mjs';
import * as Girl from './girl.mjs';
import * as S from './scene.mjs';
import { LAYOUTS } from './layouts.mjs';

const { INK } = K;
const o = LAYOUTS['cover-phone-1320x2868'];
const { corner, open, girl } = o;
/** sahne kutusu (kapak birimi): gösterge üstünden çantanın altına; yazı bunun üstünde (yatayda yanında) durur */
export const FIG = [0, 780, 1320, 2640];
/** kapı boşluğu; kapalıyken kanatlar ortada buluşur */
export const OPEN = [open.x0, open.y, open.x1, FIG[3]];
const MIDX = (S.KL + S.KR) / 2;
/** kanat kayması (boşluk birimi) */
export const SLIDE = MIDX - S.KL;
const LOW = FIG[3] + 30;

// asansör kanadı: kenarı koridor ışığını alır, zombinin parmakları kenarı kavrar (kapalıyken Pınar'ın başının arkasında)
function leaf(m) {
  const d = m ? 1 : -1,
    y = open.y - 12,
    h = LOW - y,
    far = m ? open.x1 + 20 : open.x0 - 20,
    x0 = Math.min(MIDX, far),
    w = Math.abs(far - MIDX);
  const bar = (at, width, fill, op = 1) =>
    `<rect x="${m ? MIDX + at : MIDX - at - width}" y="${y}" width="${width}" height="${h}" fill="${fill}" opacity="${op}"/>`;
  const shine = (a, b, c, e, op) =>
    `<path d="M ${MIDX + d * a} ${y} L ${MIDX + d * b} ${y} L ${MIDX + d * c} ${LOW} L ${MIDX + d * e} ${LOW} Z" fill="#a9b7da" opacity="${op}"/>`;
  const k = m ? 0.45 : 0.75;
  return `<rect x="${x0}" y="${y}" width="${w}" height="${h}" fill="${m ? '#6b7aa6' : '#7f8fbb'}"/>
  ${shine(70, 106, 157, 110, k)}${shine(250, 330, 452, 372, k * 0.8)}${shine(352, 372, 494, 474, k * 0.6)}
  <path d="M ${MIDX + d * 214} ${y} V ${LOW}" stroke="#4a5780" stroke-width="9"/><path d="M ${MIDX + d * 222} ${y} V ${LOW}" stroke="#a9b7da" stroke-width="5" opacity="0.7"/>
  <rect x="${x0}" y="1893" width="${w}" height="${LOW - 1893}" fill="url(#dotsN)" mask="url(#mBot)" opacity="0.5"/>
  ${bar(0, 78, '#ffeeb0', 0.3)}${bar(0, 48, '#ffeeb0', 0.55)}${bar(0, 30, '#242b45')}${bar(0, 10, '#ffd95a')}
  <path d="M ${MIDX} ${y} V ${LOW} M ${MIDX + d * 30} ${y} V ${LOW}" stroke="${INK}" stroke-width="8"/>
  <rect x="${x0}" y="${y}" width="${w}" height="36" fill="#1b2138" opacity="0.6"/>
  <g transform="translate(${d * -SLIDE} 0)">${m ? S.crewR.grip() : S.crewL.grip()}</g>`;
}
const crowd = () =>
  `<rect x="${open.x0}" y="${open.y}" width="${open.x1 - open.x0}" height="${LOW - open.y}" fill="url(#hall)"/><rect x="${open.x0}" y="${open.y}" width="${open.x1 - open.x0}" height="${LOW - open.y}" fill="url(#dots)" opacity="0.3"/>
  ${o.crowd.map(S.silhouette).join('')}${o.extras.map(S.extra).join('')}${S.crewL.body()}${S.crewR.body()}`;
/** gösterge kutusu (rakamlar satır içi SVG) */
const SIGN = 'translate(632 878) scale(0.94) translate(-632 -862)';
const sign = () =>
  `<g transform="${SIGN}">${K.part('disp', 'M 492 800 Q 492 786 506 786 L 756 782 Q 770 782 770 796 L 772 926 Q 772 940 758 940 L 508 942 Q 494 942 494 928 Z', '#12141c', { sw: 9, off: [5, 7], extra: '<path d="M 494 786 L 600 784 L 540 942 L 494 942 Z" fill="#fff" opacity="0.07"/>' })}</g>`;
const her = (inner) =>
  `<g transform="translate(${girl.cx - 522 * girl.S} ${girl.y}) scale(${girl.S})">${inner}</g>`;

// kutu = [sol, üst, sağ, alt] kapak birimi; rough: kapakta parçanın pürüz süzgeci; sıra = arkadan öne
const PARTS = {
  crowd: { box: OPEN, rough: 'rough2', q: 0.6, art: crowd },
  'leaf-l': { box: [MIDX - 521, open.y, MIDX + 6, FIG[3]], rough: 'rough2', q: 0.55, art: () => leaf(false) },
  'leaf-r': { box: [MIDX - 6, open.y, MIDX + 519, FIG[3]], rough: 'rough2', q: 0.55, art: () => leaf(true) },
  sign: { box: [484, 790, 784, 972], rough: 'rough2', q: 0.8, art: sign },
  plate: { box: [1160, 1670, 1350, FIG[3] + 20], rough: 'rough2', q: 0.78, art: () => S.plate },
  'arm-l': { box: [0, 1040, 420, 1720], rough: 'rough2', q: 0.76, art: () => S.crewL.reach() },
  'arm-r': { box: [840, 1040, 1320, 1720], rough: 'rough2', q: 0.76, art: () => S.crewR.reach() },
  hair: { box: [300, 1400, 960, 2260], rough: 'rough', q: 0.7, art: () => her(Girl.hairBackG(S.TILT)) },
  torso: { box: [130, 1960, 1130, FIG[3]], rough: 'rough', q: 0.64, art: () => her(Girl.torso()) },
  press: {
    box: [780, 2060, 1290, FIG[3]],
    rough: 'rough',
    q: 0.78,
    art: () => her(Girl.pressArm({ wx: 922, wy: 930, rot: -8 })),
  },
  head: { box: [290, 1380, 960, 2350], rough: 'rough', q: 0.78, art: () => her(Girl.headGroup(S.TILT)) },
  latte: {
    box: [130, 1960, 560, FIG[3]],
    rough: 'rough',
    q: 0.8,
    art: () => her(Girl.latteArm() + Girl.latte + Girl.latteFingers),
  },
};
/** { ad: { box, q, svg } }: her parça tek başına, kapağın tanımları ve pürüzüyle */
export function bootLayers() {
  const out = {};
  for (const [name, { box, q, rough, art }] of Object.entries(PARTS)) {
    K.setDefs(S.BASE_DEFS + S.defs(o));
    const body = art();
    out[name] = {
      box,
      q,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box[0]} ${box[1]} ${box[2] - box[0]} ${box[3] - box[1]}"><defs>${K.getDefs()}</defs><g filter="url(#${rough})">${body}</g></svg>`,
    };
  }
  return out;
}

// --- satır içi parçalar (süzgeçsiz) ---
/** elle çizilmiş gibi hafif titrek doğru (kapaktaki pürüzün yerine; her derlemede aynı) */
const wob = (x0, y0, x1, y1, seed = 1) => {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 90)),
    len = Math.hypot(x1 - x0, y1 - y0),
    [nx, ny] = [-(y1 - y0) / len, (x1 - x0) / len];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      j = i && i < n ? 2.6 * Math.sin(seed * 7.3 + i * 2.1) : 0;
    return `${i ? 'L' : 'M'}${(x0 + (x1 - x0) * t + nx * j).toFixed(1)} ${(y0 + (y1 - y0) * t + ny * j).toFixed(1)}`;
  }).join('');
};
// oda ekranın her boyuna uzar: tavan yukarı, yan duvarlar dışarı (yatayda levha derzleri ve tutunma çubuğu görünür)
const FAR = 3400,
  UP = -1500,
  DOWN = FIG[3] + 60;
const lean = (x, far) => x + ((far - x) * (corner.top - UP)) / (corner.top + 40);
const topL = lean(corner.l, corner.wl).toFixed(0),
  topR = lean(corner.r, corner.wr).toFixed(0);
const seams = [-250, -640, -1030, -1420, -1810, 1530, 1920, 2310, 2700, 3090];
const rail = (x0, x1) =>
  `<rect x="${x0}" y="2262" width="${x1 - x0}" height="58" rx="26" fill="${INK}"/><rect x="${x0}" y="2254" width="${x1 - x0}" height="54" rx="26" fill="#8494bf" stroke="${INK}" stroke-width="8"/><rect x="${x0 + 18}" y="2264" width="${x1 - x0 - 36}" height="11" rx="5" fill="#c3cde6"/>`;
export const room = `<rect x="${-FAR}" y="${UP}" width="${FAR + corner.l}" height="${DOWN - UP}" fill="#2a3352"/><rect x="${corner.r}" y="${UP}" width="${FAR}" height="${DOWN - UP}" fill="#323d61"/><path d="M${topL} ${UP}L${corner.l} ${corner.top}H${corner.r}L${topR} ${UP}Z" fill="#1f2640"/><rect x="${corner.l}" y="${corner.top}" width="${corner.r - corner.l}" height="${open.y - corner.top}" fill="#46547f"/><rect x="${corner.l}" y="${corner.top}" width="${corner.r - corner.l}" height="26" fill="#2b3454"/><g fill="none" stroke="#1f2640" stroke-width="7">${seams.map((x, i) => `<path d="${wob(x, UP, x, DOWN, i + 2)}"/>`).join('')}</g>${rail(-FAR, -40)}${rail(1420, FAR)}<g fill="none" stroke="${INK}" stroke-width="9"><path d="${wob(corner.l, corner.top, corner.r, corner.top, 3)}"/><path d="${wob(corner.l, corner.top, +topL, UP, 4)}"/><path d="${wob(corner.r, corner.top, +topR, UP, 5)}"/><path d="M${corner.l} ${corner.top}V${open.y}M${corner.r} ${corner.top}V${open.y}"/></g>`;
/** kapı kasası ve yan köşeler: kanatların önünde */
export const frame = `<path d="M${open.x0} ${DOWN}V${open.y}H${open.x1}V${DOWN}" fill="none" stroke="${INK}" stroke-width="14"/>`;
/** düğmenin ışığı ve basış çizgileri (yalnız kapı açıkken) */
export const push = S.push;
export const lamp = S.lamp;
export const ticks = S.ticks;

// yedi parçalı kat göstergesi: parça sırası index.html kat betiğindeki bitlerle aynı (a b c d e f g)
const seven = (x) => {
  const [a, b, y0, y1, y2] = [x, x + 52, 822, 862, 904];
  return [
    `M${a} ${y0}H${b}`,
    `M${b} ${y0}V${y1}`,
    `M${b} ${y1}V${y2}`,
    `M${a} ${y2}H${b}`,
    `M${a} ${y1}V${y2}`,
    `M${a} ${y0}V${y1}`,
    `M${a} ${y1}H${b}`,
  ].map((d) => `<path d="${d}"/>`);
};
export const digits = `<g transform="${SIGN}">${[...seven(578), ...seven(654)].join('')}</g>`;
/** yukarı oklar (çıkarken sırayla yanar) ve kapaktaki aşağı ok (24'te) */
export const arrows = [896, 868, 840].map(
  (y) => `<g transform="${SIGN}"><path d="M524 ${y}L539 ${y - 16}L554 ${y}"/></g>`,
);
export const down = `<g transform="${SIGN}"><path d="M522 850L556 850L539 880Z"/></g>`;
