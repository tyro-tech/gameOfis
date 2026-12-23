#!/usr/bin/env node
// Uygulama ikonu "yarı yarıya" Pınar (Cenk 2026-12-23: "P2, yarı yarıya") → docs/art/2026-12-23-brand/icon/ (PNG'ler ve
// Android maskable; kaynak çizim icon/icon-p2.svg, elle düzenlenir). Sekme ikonu da burada basılır. Eski A ve B (kapakla
// akraba; parçaları brand-cover/), K4 ve P1 yalnız SVG olarak alternatives/ içinde durur.
// Kullanım (repo kökünden): node game/tools/brand-icon-build.mjs [ad parçası]   (ses yok; oyuna dokunmaz)
// Oyuna bağlayan make-icons.mjs'tir (npm run game:icons), bu betik değil.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import * as K from './brand-cover/kit.mjs';
import * as Girl from './brand-cover/girl.mjs';
import * as Zo from './brand-cover/zombies.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const brand = path.join(root, 'docs/art/2026-12-23-brand');
const only = process.argv[2] ?? '';
const { INK } = K;
const BASE_DEFS = K.getDefs();
const N = 1024;
const E = 40; // pürüz süzgeci kenarı kemirmesin diye zemin tuvalden taşar

const defs = ({ cx, cy }) => `
<filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6"/></filter>
<filter id="rough2" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7"/></filter>
<radialGradient id="hall" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="760"><stop offset="0" stop-color="#ffe98f"/><stop offset="0.45" stop-color="#fdd650"/><stop offset="1" stop-color="#f0ae2a"/></radialGradient>
<pattern id="dots" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="15" cy="15" r="6" fill="#d98f1c"/></pattern>`;

// kapı kanadı: e = koridora bakan kenar; açık çelik, saçtan ayrılsın
const door = (e, m) => {
  const d = m ? 1 : -1;
  const [x, w] = m ? [e, N + E - e] : [-E, e + E];
  const bar = (at, bw, fill) =>
    `<rect x="${m ? e + at : e - at - bw}" y="${-E}" width="${bw}" height="${N + 2 * E}" fill="${fill}"/>`;
  return `<rect x="${x}" y="${-E}" width="${w}" height="${N + 2 * E}" fill="${m ? '#7d8cba' : '#92a2ce'}"/>
  ${bar(0, 16, '#ffeeb0')}<path d="M ${e} ${-E} V ${N + E} M ${e + d * 20} ${-E} V ${N + E}" stroke="${INK}" stroke-width="8"/>`;
};

// göz: [x, y, rx, ry, bebek x, bebek y, kapak]
const EYES = {
  gape: [
    [-40, -8, 38, 40, -28, 4, 17],
    [48, -4, 31, 34, 42, 0, 13],
  ],
  stare: [
    [-42, -8, 34, 36, -48, 0, 13],
    [48, -8, 36, 38, 38, 4, 15],
  ],
  // Pınar'a bakar (sola, aşağı)
  her: [
    [-40, -8, 38, 40, -54, 8, 14],
    [48, -4, 31, 34, 36, 8, 11],
  ],
};
// ikonda gövde kenara kadar geniş: kapaktaki daralan gövde burada boş şerit bırakır
const WIDE =
  'M -56 128 Q -150 150 -190 214 Q -214 420 -214 1500 L 214 1500 Q 214 420 190 214 Q 150 150 56 128 Z';
const girlG = ({ S, cx, y, tilt = -3 }) =>
  `<g transform="translate(${cx - 522 * S} ${y}) scale(${S})">${Girl.hairBackG(tilt)}${Girl.torso()}${Girl.headGroup(tilt)}</g>`;

function icon(o) {
  K.setDefs(BASE_DEFS + defs(o.light));
  const fig = girlG(o.girl);
  const back = `<rect x="${-E}" y="${-E}" width="${N + 2 * E}" height="${N + 2 * E}" fill="url(#hall)"/><rect x="${-E}" y="${-E}" width="${N + 2 * E}" height="${N + 2 * E}" fill="url(#dots)" opacity="0.28"/>
  ${o.zombies.map(({ ink = INK, ...z }, i) => Zo.zombie({ id: `iz${i}`, body: WIDE, ...z }).replaceAll(INK, ink)).join('')}
  ${o.doors ? door(o.doors[0], false) + door(o.doors[1], true) : ''}${(o.grips ?? []).map((g) => Zo.grip(...g)).join('')}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="${N}" height="${N}"><defs>${K.getDefs()}</defs><g filter="url(#rough2)">${back}</g><g filter="url(#rough)">${fig}</g><rect width="${N}" height="${N}" filter="url(#grain)" style="mix-blend-mode:multiply" opacity="0.3"/></svg>`;
}

// A: zombiler geri planda; ceket kehribar, kontur kahverengi (koridorun ışığında kalırlar), Pınar mürekkep konturla öne çıkar
const FAR = { suit: '#e2a236', suitD: '#cb8527', tie: '#c9542e', ink: '#54300f' };
const pair = (d, y, s) => [
  { x: 512 - d, y, r: -9, s, hair: 'mess', mouth: 'oh', eyes: EYES.gape, ...FAR },
  { x: 512 + d, y, r: 9, s, hair: 'pony', mouth: 'side', eyes: EYES.stare, ...FAR },
];
// B: kapaktaki sol zombi, tek başına; o bağırır, Pınar duymaz
const solo = { r: -14, hair: 'mess', mouth: 'yawn', eyes: EYES.her, suit: '#b26a34', suitD: '#874a24' };
// maskable: önemli her şey r = %40 dairenin içinde, zemin kenara kadar
const ICONS = {
  'icon-a': {
    light: { cx: 512, cy: 380 },
    girl: { S: 1.28, cx: 512, y: 18 },
    zombies: pair(290, 244, 1),
    doors: [78, 946],
  },
  'icon-b': {
    light: { cx: 420, cy: 360 },
    girl: { S: 1.32, cx: 416, y: 4 },
    zombies: [{ x: 780, y: 300, s: 1.52, ...solo }],
  },
  'icon-b-maskable': {
    light: { cx: 440, cy: 430 },
    girl: { S: 1, cx: 436, y: 146 },
    zombies: [{ x: 712, y: 372, s: 1.14, ...solo }],
  },
};

// sekme ikonu: L1 balonunun "OF!" yarısı, harf ve ünlem yolları logo.svg'den aynen; balon gövdesi kareye göre kısaltıldı,
// kontur 16 px'te kaybolmasın diye kalın. Zemin saydam: açık ve koyu sekmede balon kendi kendini taşır.
function favicon() {
  const src = readFileSync(path.join(brand, 'logo/logo.svg'), 'utf8');
  const paths = [...src.matchAll(/<path d="([^"]+)" fill="(#\w+)" \/>/g)].map((m) => [m[1], m[2]]);
  const left = (d) =>
    d
      .split(/(?=M)/)
      .filter((q) => +q.slice(1).split(/[ ,LC]/)[0] < 505)
      .join('');
  const letters = paths.filter(([, f]) => f === '#8f1027' || f === '#e3233d');
  const bang = paths.find(([, f]) => f === INK)[0];
  const B =
    'M 66 66 C 250 48 480 40 646 48 C 690 50 704 74 707 112 C 712 240 711 370 705 490 C 701 540 680 556 640 559 C 540 567 440 569 402 569 C 372 614 332 646 252 674 C 284 634 296 604 294 571 C 220 570 140 567 82 559 C 40 553 22 532 18 484 C 8 360 8 230 18 120 C 22 84 34 69 66 66 Z';
  const ring = (d, w, c, t = '') =>
    `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${t}/>`;
  const up = 'transform="translate(2 36)"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-34 -42 788 788" width="512" height="512">${ring(B, 76, INK, 'transform="translate(4 6)"')}${ring(bang, 124, INK, up)}${ring(B, 0, '#fffdf6')}${ring(bang, 50, '#fffdf6', up)}<g transform="translate(-4 36)">${letters.map(([d, f]) => `<path d="${left(d)}" fill="${f}"/>`).join('')}</g><path d="${bang}" fill="${INK}" ${up}/></svg>`;
}

const browser = await chromium.launch({ args: ['--mute-audio'] });
const page = await browser.newPage({ viewport: { width: N, height: N } });
const PAGE = '<style>html,body{margin:0;overflow:hidden;background:transparent}svg{display:block}</style>';
for (const [name, o] of Object.entries(ICONS)) {
  if (!name.includes(only)) continue;
  const svg = icon(o);
  writeFileSync(path.join(brand, 'alternatives', `${name}.svg`), svg);
  console.log(name);
}
if ('icon-p2'.includes(only)) {
  const src = readFileSync(path.join(brand, 'icon/icon-p2.svg'), 'utf8');
  // maskable: topuz, kulaklık ve çene r = %40 dairenin içinde; iki zemin ve ayrım çizgisi kenara kadar. Çizgi başın
  // ekseninde kalır (baş 748'de -3° eğik): figür küçülünce çizgi ve iki kırpma yeniden hesaplanır.
  const S = 1.36,
    TX = 514 - 522 * S,
    TY = 116 - 188 * S;
  const ax = (y) => TX + S * (522 + ((y - TY) / S - 748) * Math.sin(Math.PI / 60)) + 2;
  const line = `${ax(-60).toFixed(1)} -60 L ${ax(1084).toFixed(1)} 1084`;
  const old = src.match(/<clipPath id="hL"><path d="M -60 -60 L ([-\d. L]+) L -60 1084 Z"/)?.[1];
  const FIG = /(<g data-figur="1" transform=")[^"]+"/g;
  if (!old || src.match(FIG)?.length !== 2)
    throw new Error('icon-p2.svg: ayrım çizgisi ya da iki figür bulunamadı');
  const mask = src
    .replaceAll(old, line)
    .replace(FIG, `$1translate(${TX.toFixed(1)} ${TY.toFixed(1)}) scale(${S})"`);
  writeFileSync(path.join(brand, 'icon/icon-p2-maskable.svg'), mask);
  for (const [name, svg] of [
    ['icon-p2', src],
    ['icon-p2-maskable', mask],
  ]) {
    await page.setContent(PAGE + svg);
    await page.screenshot({ path: path.join(brand, 'icon', `${name}-1024.png`) }); // RGB, alfasız (App Store şartı)
    console.log(name);
  }
}
if ('favicon'.includes(only)) {
  const svg = favicon();
  writeFileSync(path.join(brand, 'icon/favicon.svg'), svg);
  await page.setContent(PAGE + svg);
  await page.screenshot({
    path: path.join(brand, 'icon/favicon-512.png'),
    omitBackground: true,
    clip: { x: 0, y: 0, width: 512, height: 512 },
  });
  console.log('favicon');
}
await browser.close();
