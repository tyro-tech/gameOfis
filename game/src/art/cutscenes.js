// OF!İŞ ara sahneleri — canlı kaynak (ADR 0011). Dondurulmuş prototipin kendi kopyası legacy/shared/cutscenes.js'te;
// burada yapılan değişiklik prototipi etkilemez.
// Phaser: game/src/scenes/CutScene.ts doğrudan import eder ve aynı SP/FR biçimini atlas'tan sağlar.
// Sahneler 160×90 tuvale çizilir: SC[ad](g, t, {ev, alarm, clk, walk}). Stil prototipteki yoğun tek satır stilidir.

export function seeded(s) {
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
export const DIG = {
  0: '111101101101111',
  1: '010110010010111',
  2: '111001111100111',
  3: '111001111001111',
  4: '101101111001001',
  5: '111100111001111',
  6: '111100111101111',
  7: '111001001001001',
  8: '111101111101111',
  9: '111101111001111',
  ':': '000010000010000',
};
export function digits(g, str, x, y, c, s = 1) {
  g.fillStyle = c;
  for (const ch of str) {
    const m = DIG[ch];
    if (m)
      for (let i = 0; i < 15; i++)
        if (m[i] === '1') g.fillRect(x + (i % 3) * s, y + Math.floor(i / 3) * s, s, s);
    x += 4 * s;
  }
}
/* 3×5 pixel font (tabela/başlık yazıları: sistem fontu küçük tuvalde bulanıklaşıyordu). Türkçe: İ Ö Ü üstte,
   Ç Ş altta işaret, Ğ'de üst çizgi. ptext(g, metin, x, üst y, renk, ölçek) — büyük harfe çevirir (tr). */
export const PFONT = {
  A: '010101111101101',
  B: '110101110101110',
  C: '011100100100011',
  D: '110101101101110',
  E: '111100110100111',
  F: '111100110100100',
  G: '011100101101011',
  H: '101101111101101',
  I: '111010010010111',
  J: '001001001101010',
  K: '101101110101101',
  L: '100100100100111',
  M: '101111111101101',
  N: '110101101101101',
  O: '010101101101010',
  P: '110101110100100',
  Q: '010101101110011',
  R: '110101110101101',
  S: '011100010001110',
  T: '111010010010010',
  U: '101101101101111',
  V: '101101101101010',
  W: '101101111111101',
  X: '101101010101101',
  Y: '101101010010010',
  Z: '111001010100111',
  ...DIG,
  '!': '100100100000100',
  '.': '000000000000100',
  ',': '000000000100100',
  '%': '101001010100101',
  '·': '000000100000000',
  "'": '100100000000000',
  '-': '000000111000000',
  '?': '110001010000010',
  '/': '001001010100100',
  '(': '010100100100010',
  ')': '010001001001010',
  '#': '101111101111101',
  '+': '000010111010000',
};
const PACC = {
  Ç: ['C', [[1, 5]]],
  Ş: ['S', [[1, 5]]],
  Ğ: [
    'G',
    [
      [0, -1],
      [1, -1],
      [2, -1],
    ],
  ],
  İ: ['I', [[1, -2]]],
  // Ö/Ü noktaları 1 px boşlukla (−2): −1'de harfin üst satırına yapışıyordu (T25b)
  Ö: [
    'O',
    [
      [0, -2],
      [2, -2],
    ],
  ],
  Ü: [
    'U',
    [
      [0, -2],
      [2, -2],
    ],
  ],
};
export function ptext(g, str, x, y, c, s = 1) {
  g.fillStyle = c;
  for (const ch0 of String(str).toLocaleUpperCase('tr')) {
    if (ch0 === ' ') {
      x += 2 * s;
      continue;
    }
    const acc = PACC[ch0],
      ch = acc ? acc[0] : ch0,
      m = PFONT[ch];
    if (m)
      for (let i = 0; i < 15; i++)
        if (m[i] === '1') g.fillRect(x + (i % 3) * s, y + Math.floor(i / 3) * s, s, s);
    if (acc) for (const [dx, dy] of acc[1]) g.fillRect(x + dx * s, y + dy * s, s, s);
    // dar işaretler (pikseli sol sütunda): 2 px ilerler
    x += (ch === '·' || ch === '.' || ch === ',' || ch === "'" || ch === '!' ? 2 : 4) * s;
  }
  return x;
}

/**
 * env.SP[ad] = [{n, k}] karelerin tuval/siluet çifti; env.FR[karakter][anim] = [{n}];
 * env.personaFr(anim, t, dt) = seçili personanın karesi; env.npcFr(ad, anim, t, dt) = sahnedeki başka kahramanınki.
 */
export function makeScenes(env) {
  const { SP, FR, personaFr, npcFr } = env;
  const px = (g, x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const desk = (g, x, y) => {
    px(g, x + 2, y + 12, 30, 6, 'rgba(0,0,0,.25)');
    px(g, x, y, 30, 12, '#c3c9d2');
    px(g, x, y + 11, 30, 3, '#8e96a3');
    px(g, x + 4, y + 1, 9, 6, '#14161b');
    px(g, x + 5, y + 2, 7, 4, '#3e6fe0');
    px(g, x + 17, y + 1, 9, 6, '#14161b');
    px(g, x + 18, y + 2, 7, 4, '#2a3550');
    px(g, x + 12, y + 8, 6, 2, '#e7eaf0');
    px(g, x + 26, y + 2, 2, 2, '#ffd84d');
  };
  // kahraman: v2 karesi (art/hero-look.ts) 40×34'ten büyük; taşma payıyla aynı ayak noktasına oturur
  // (sağ kenarda bardak tuvalden taşmasın: en çok x 123)
  const hero = (g, f, x, y) => g.drawImage(f, (f.ox ? Math.min(x, 123) : x) - (f.ox || 0), y - (f.oy || 0));
  // Karanlık sahnelerde kalabalık simsiyah siluet değil, loş/mavimsi çizilir.
  const dimCache = new Map();
  function dim(img) {
    let c = dimCache.get(img);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = 'rgba(22,26,52,.55)';
    x.fillRect(0, 0, c.width, c.height);
    dimCache.set(img, c);
    return c;
  }
  function crowd(g, t, y, n, seed, dark) {
    const r = seeded(seed);
    for (let i = 0; i < n; i++) {
      const k = r() < 0.6 ? 'zombie' : 'yalaka';
      const fr = FR[k].idle;
      const f = fr[Math.floor(t * 4 + i) % fr.length].n;
      const img = dark ? dim(f) : f;
      g.drawImage(img, Math.round(r() * 150 - 10 + Math.sin(t * 2 + i) * 1), Math.round(y + r() * 14));
    }
  }
  return {
    home(g, t, o) {
      px(g, 0, 0, 160, 90, o.ev ? '#0b0c1c' : '#0f1022');
      px(g, 96, 10, 44, 30, '#1b2347');
      const r = seeded(3);
      for (let i = 0; i < 16; i++) {
        const x = 98 + Math.floor(r() * 40),
          y = 12 + Math.floor(r() * 26);
        px(g, x, y, 1, 1, Math.sin(t * 2 + i) > -0.3 ? '#ffd84d' : '#6a5a2a');
      }
      px(g, 96, 10, 44, 1, '#3a3f66');
      px(g, 117, 10, 1, 30, '#3a3f66');
      px(g, 96, 25, 44, 1, '#3a3f66');
      px(g, 10, 58, 74, 14, '#3b2f55');
      px(g, 10, 50, 20, 10, '#e8e0f0');
      px(g, 28, 52, 56, 12, '#5b4a8a');
      px(g, 34, 50, 10, 4, '#5b4a8a');
      px(g, 10, 72, 4, 10, '#2a2140');
      px(g, 80, 72, 4, 10, '#2a2140');
      px(g, 88, 62, 24, 20, '#4a3a2a');
      const ring = !o.ev && Math.floor(t * 4) % 2 === 0;
      px(g, 89, 55, 22, 7, ring ? '#6fc2ff' : '#5a6a9a');
      digits(g, o.ev ? '23:50' : '05:40', 90, 56, '#0b0c1c', 1);
      if (ring) {
        px(g, 88, 52, 2, 2, '#ffd84d');
        px(g, 108, 52, 2, 2, '#ffd84d');
        px(g, 98, 49, 2, 2, '#ffd84d');
      }
      if (ring) {
        px(g, 30 + Math.sin(t * 30) * 1, 50, 2, 2, '#c4b6e8');
      }
    },
    street(g, t, o) {
      px(g, 0, 0, 160, 90, '#0c0e1d');
      for (let i = 0; i < 6; i++) px(g, i * 28, 20 + ((i * 13) % 20), 24, 70, '#151a30');
      for (let i = 0; i < 30; i++) {
        const r = seeded(i + 9);
        px(g, r() * 160, 20 + r() * 60, 1, 1, r() < 0.5 ? '#ffd84d' : '#30365a');
      }
      px(g, 120, 22, 3, 60, '#2a2f44');
      px(g, 112, 20, 16, 3, '#2a2f44');
      g.fillStyle = 'rgba(255,170,80,.18)';
      g.beginPath();
      g.moveTo(114, 23);
      g.lineTo(100, 82);
      g.lineTo(140, 82);
      g.lineTo(126, 23);
      g.fill();
      px(g, 114, 22, 12, 2, '#ffb35a');
      px(g, 0, 82, 160, 8, '#1c2138');
      for (let i = 0; i < 40; i++) {
        const x = (i * 37 + t * 60) % 160,
          y = (i * 23 + t * 140) % 90;
        px(g, x, y, 1, 3, 'rgba(160,180,255,.5)');
      }
      hero(g, personaFr('idle', t, 0.25), 40, 48);
    },
    metro(g, t, o) {
      px(g, 0, 0, 160, 90, '#20253a');
      px(g, 0, 8, 160, 30, '#0d1022');
      for (let i = 0; i < 8; i++) {
        const x = ((i * 31 - t * (o.ev ? 40 : 70)) % 180) + 180;
        px(g, (x % 180) - 10, 14 + (i % 3) * 6, 8, 2, o.ev ? '#ff9a5a' : '#ffd84d');
      }
      for (let x = 0; x < 160; x += 40) px(g, x, 8, 3, 30, '#3a3f5a');
      px(g, 0, 6, 160, 2, '#9aa6b8');
      px(g, 0, 38, 160, 2, '#9aa6b8');
      for (let x = 8; x < 160; x += 22) px(g, x, 4, 2, 12, '#c3c9d2');
      const sh = Math.round(Math.sin(t * 9) * 1);
      crowd(g, t, 40 + sh, 9, o.ev ? 5 : 2, true);
      hero(g, personaFr(o.ev ? 'idle' : 'walk', t, 0.15), 58, 44 + sh);
      crowd(g, t, 50 + sh, 6, o.ev ? 7 : 4, true);
      px(g, 0, 84, 160, 6, '#14172a');
    },
    escal(g, t, o) {
      px(g, 0, 0, 160, 90, '#1c2033');
      for (let i = 0; i < 9; i++) {
        px(g, 20 + i * 12, 78 - i * 8, 30, 3, '#5b6577');
        px(g, 20 + i * 12, 81 - i * 8, 30, 1, '#2a2f44');
      }
      px(g, 60, 10, 44, 12, '#ffd84d');
      ptext(g, o.ev ? 'ÇALIŞIYOR' : 'ARIZALI', 64, 14, '#1b1724');
      const k = (t * 0.35) % 1;
      hero(g, personaFr('walk', t, 0.12), Math.round(30 + k * 60), Math.round(48 - k * 40));
      crowd(g, t, 56, 4, 11, true);
    },
    levent(g, t, o) {
      const sky = g.createLinearGradient(0, 0, 0, 90);
      sky.addColorStop(0, o.ev ? '#140c22' : '#2b2a55');
      sky.addColorStop(1, o.ev ? '#3a1d2e' : '#ff9a5a');
      g.fillStyle = sky;
      g.fillRect(0, 0, 160, 90);
      if (!o.ev) {
        px(g, 74, 58, 12, 12, '#ffd84d');
      }
      for (const [x, w, h] of [
        [10, 22, 70],
        [36, 18, 82],
        [58, 28, 88],
        [92, 20, 76],
        [116, 30, 84],
        [146, 14, 60],
      ]) {
        px(g, x, 90 - h, w, h, '#12101d');
        for (let y = 90 - h + 4; y < 86; y += 5)
          for (let xx = x + 3; xx < x + w - 2; xx += 4)
            px(g, xx, y, 2, 2, (xx * y) % 7 < 2 ? '#ffd84d' : '#262238');
      }
      px(g, 0, 80, 160, 10, '#0b0a14');
      hero(g, personaFr('walk', t, 0.1), Math.round(10 + ((t * 14) % 130)), 50);
    },
    turnike(g, t, o) {
      px(g, 0, 0, 160, 90, '#2a2f44');
      px(g, 0, 70, 160, 20, '#3a4056');
      for (const x of [40, 80, 120]) {
        px(g, x, 46, 8, 26, '#9aa6b8');
        px(g, x + 1, 48, 6, 3, o.ev || Math.floor(t * 3) % 2 ? (o.ev ? '#5be0a3' : '#ff5d73') : '#3a2a2a');
        px(g, x + 8, 56, 22, 2, '#c3c9d2');
      }
      hero(g, personaFr('idle', t, 0.25), 58, 40);
      g.drawImage(SP.guard[Math.floor(t * 2) % 2].n, 104, 40);
      px(g, 10, 10, 50, 14, '#e9e4d6');
      g.fillStyle = '#1b1724';
      ptext(g, 'PLAZA A.Ş.', 15, 15, '#1b1724');
    },
    cay(g, t, o) {
      px(g, 0, 0, 160, 90, '#3a2a22');
      px(g, 0, 62, 160, 28, '#5a4030');
      px(g, 10, 46, 90, 16, '#8a6a4a');
      px(g, 10, 44, 90, 3, '#a8845e');
      px(g, 22, 34, 12, 12, '#c9c9c9');
      px(g, 24, 30, 8, 4, '#c9c9c9');
      for (let i = 0; i < 4; i++)
        px(g, 26 + Math.sin(t * 3 + i) * 2, 24 - i * 4 - ((t * 10) % 4), 2, 2, 'rgba(255,255,255,.4)');
      for (let i = 0; i < 5; i++) {
        px(g, 42 + i * 8, 38, 4, 6, '#c0392b');
        px(g, 42 + i * 8, 37, 4, 1, '#f0d9c0');
        px(g, 41 + i * 8, 44, 6, 1, '#f7f7f2');
      }
      hero(g, npcFr('murat', o.ev ? 'walk' : 'idle', t, o.ev ? 0.125 : 0.25), 92, 36); // tepsi kahramanın yüzüne binmez
      if (!o.ev) hero(g, personaFr('idle', t, 0.25), 126, 40);
      g.fillStyle = 'rgba(255,180,90,.12)';
      g.fillRect(0, 0, 160, 90);
    },
    inbox(g, t, o) {
      px(g, 0, 0, 160, 90, '#1a1d2c');
      px(g, 14, 8, 132, 74, '#e9edf3');
      px(g, 14, 8, 132, 10, '#2f6bff');
      ptext(g, o.ev ? 'GELEN KUTUSU (1.311)' : 'GELEN KUTUSU (1.248)', 18, 11, '#fff');
      for (let i = 0; i < 6; i++) {
        const y = 22 + i * 10;
        px(g, 18, y, 124, 8, i === 0 ? (Math.floor(t * 3) % 2 ? '#ffd6dc' : '#fff') : '#fff');
        px(g, 20, y + 2, 30, 2, i === 0 ? '#d63a52' : '#9aa6b8');
        px(g, 54, y + 2, 80, 2, '#c3ccd9');
      }
      ptext(g, o.ev ? 'GM: Yarın sabah ilk iş' : 'RE:RE:FW: ACİL!!! Q4', 54, 21, '#d63a52');
    },
    office(g, t, o) {
      px(g, 0, 0, 160, 90, '#29233a');
      for (let x = 0; x < 160; x += 16)
        for (let y = 0; y < 90; y += 16) px(g, x, y, 16, 16, ((x + y) / 16) % 2 ? '#2d2738' : '#29233a');
      if (Math.floor(t * 7) % 9 === 0) px(g, 0, 0, 160, 90, 'rgba(255,255,255,.06)');
      desk(g, 10, 20);
      desk(g, 70, 20);
      desk(g, 10, 56);
      desk(g, 110, 56);
      const zs = [
        [30, 24],
        [90, 24],
        [30, 60],
        [130, 60],
      ];
      zs.forEach(([x, y], i) => g.drawImage(FR.zombie.idle[Math.floor(t * 4 + i) % 4].n, x - 20, y - 28));
      if (!o.ev) hero(g, personaFr('idle', t, 0.25), 62, 52);
      g.fillStyle = o.ev ? 'rgba(10,10,40,.35)' : 'rgba(0,0,0,0)';
      g.fillRect(0, 0, 160, 90);
    },
    yemek(g, t, o) {
      px(g, 0, 0, 160, 90, '#3a3346');
      px(g, 0, 62, 160, 28, '#4a4256');
      for (let x = 0; x < 160; x += 16) px(g, x, 62, 1, 28, '#3f384c');
      px(g, 104, 40, 56, 24, '#9aa6b8');
      px(g, 104, 38, 56, 3, '#c3c9d2');
      px(g, 108, 26, 50, 10, 'rgba(200,230,255,.28)');
      [116, 132, 148].forEach((x, i) => {
        px(g, x - 6, 32, 12, 7, '#5b6577');
        px(g, x - 5, 32, 10, 2, i === 0 ? '#8a3b1f' : i === 1 ? '#f4f1ea' : '#e9c46a');
        for (let k = 0; k < 3; k++)
          px(
            g,
            x - 2 + Math.sin(t * 3 + k + i) * 2,
            26 - k * 4 - ((t * 8 + i * 3) % 4),
            2,
            2,
            'rgba(255,255,255,.45)',
          );
      });
      px(g, 4, 4, 98, 14, '#1b1724');
      ptext(g, 'YEMEKHANE · KURU FASULYE', 7, 9, '#ffd84d');
      px(g, 118, 4, 24, 11, '#111');
      digits(g, o.clk || '12:00', 120, 7, '#ff5d73', 1);
      for (let i = 0; i < 6; i++) {
        const x = -24 + ((t * 14 + i * 22) % 132);
        g.drawImage(SP.kseg[Math.floor(t * 8 + i) % 6].n, Math.round(x), 34);
      }
    },
    yemek2(g, t, o) {
      px(g, 0, 0, 160, 90, '#3a3346');
      px(g, 0, 52, 160, 38, '#9aa6b8');
      px(g, 0, 50, 160, 3, '#c3c9d2');
      px(g, 62, 30, 48, 22, '#5b6577');
      px(g, 64, 30, 44, 6, '#8a3b1f');
      for (let i = 0; i < 14; i++) px(g, 66 + ((i * 7) % 40), 31 + ((i * 3) % 4), 2, 1, '#c0562f');
      for (let k = 0; k < 4; k++) {
        px(
          g,
          68 + k * 11 + Math.sin(t * 3 + k) * 2,
          18 - ((t * 10 + k * 5) % 10),
          2,
          2,
          'rgba(255,255,255,.5)',
        );
      }
      const up = Math.min(1, t / 1.5);
      px(g, 98, 40 - up * 22, 3, 18, '#c3c9d2');
      px(g, 94, 58 - up * 22, 10, 4, '#c3c9d2');
      const k = SP.kuyruk[Math.floor(t * 6) % 6].n;
      g.drawImage(k, 1, -2);
      hero(g, personaFr('idle', t, 0.25), 124, 14);
    },
    bedoMail(g, t, o) {
      px(g, 0, 0, 160, 90, '#1a1d2c');
      px(g, 14, 8, 132, 74, '#e9edf3');
      px(g, 14, 8, 132, 10, '#2f6bff');
      ptext(g, 'GELEN KUTUSU (1.312)', 18, 11, '#fff');
      for (let i = 0; i < 6; i++) {
        const y = 22 + i * 10;
        px(g, 18, y, 124, 8, i === 0 ? (Math.floor(t * 3) % 2 ? '#e4f5ff' : '#fff') : '#fff');
        px(g, 20, y + 2, 30, 2, i === 0 ? '#2f6bff' : '#9aa6b8');
        px(g, 54, y + 2, 80, 2, '#c3ccd9');
      }
      ptext(g, "İK: Bedo'ya hoş geldin!", 54, 21, '#2f6bff');
      const r = seeded(4);
      for (let i = 0; i < 26; i++) {
        const x = r() * 160,
          y = ((r() * 90 + t * 30 * (0.6 + r())) % 96) - 4;
        px(g, x, y, 2, 1, ['#ffd84d', '#ff5d8f', '#5be0a3', '#2fd0ff'][i % 4]);
      }
    },
    bedoArr(g, t, o) {
      px(g, 0, 0, 160, 90, '#29233a');
      for (let x = 0; x < 160; x += 16)
        for (let y = 0; y < 90; y += 16) px(g, x, y, 16, 16, ((x + y) / 16) % 2 ? '#2d2738' : '#29233a');
      desk(g, 6, 52);
      desk(g, 124, 52);
      [
        [22, 56],
        [140, 56],
      ].forEach(([x, y], i) => g.drawImage(FR.zombie.idle[Math.floor(t * 4 + i) % 4].n, x - 20, y - 30));
      g.fillStyle = 'rgba(47,208,255,.14)';
      g.beginPath();
      g.moveTo(70, 0);
      g.lineTo(90, 0);
      g.lineTo(112, 90);
      g.lineTo(48, 90);
      g.fill();
      const img = SP.bedo[Math.floor(t * 6) % 4].n;
      g.drawImage(img, 80 - 28, 21 + Math.round(Math.sin(t * 3) * 2));
      if (t > 1.2) {
        [
          [16, 12],
          [134, 12],
          [60, 4],
        ].forEach(([x, y], i) => {
          if (t > 1.2 + i * 0.35) g.drawImage(SP.cal[Math.floor(t * 4) % 2].n, x, y);
        });
      }
    },
    gmElev(g, t, o) {
      px(g, 0, 0, 160, 90, '#20232f');
      px(g, 0, 70, 160, 20, '#2c2f3d');
      px(g, 46, 14, 68, 62, '#3a3f52');
      px(g, 50, 18, 30, 58, '#9aa6b8');
      px(g, 80, 18, 30, 58, '#8a95a8');
      px(g, 79, 18, 2, 58, '#5b6577');
      px(g, 68, 4, 24, 9, '#111');
      digits(g, '24', 73, 6, '#ff9a3c', 1);
      px(g, 128, 8, 26, 11, '#111');
      digits(g, '15:59', 130, 11, '#ff5d73', 1);
      if (Math.random() < 0.25) px(g, 0, 0, 160, 90, 'rgba(0,0,0,.35)');
      g.drawImage(FR.zombie.idle[0].n, 4, 40);
      g.drawImage(FR.yalaka.idle[Math.floor(t * 6) % 4].n, 118, 40);
    },
    gmRev(g, t, o) {
      px(g, 0, 0, 160, 90, '#20232f');
      px(g, 0, 70, 160, 20, '#2c2f3d');
      px(g, 46, 14, 68, 62, '#3a3f52');
      const gap = Math.min(28, t * 16);
      px(g, 80 - gap, 18, gap * 2, 58, '#fff3c4');
      px(g, 50, 18, 30 - gap, 58, '#9aa6b8');
      px(g, 80 + gap, 18, 30 - gap, 58, '#8a95a8');
      const gm = SP.gm[Math.floor(t * 4) % 6];
      g.drawImage(t > 2.6 ? gm.n : gm.k, 52, -6);
      px(g, 128, 8, 26, 11, '#111');
      digits(g, '16:00', 130, 11, '#ff5d73', 1);
      const yf = FR.yalaka.attack;
      g.drawImage(yf[Math.min(yf.length - 1, Math.floor(t * 6) % yf.length)].n, 2, 40);
      g.drawImage(yf[Math.floor(t * 6 + 3) % yf.length].n, 118, 40);
    },
    perf(g, t, o) {
      px(g, 0, 0, 160, 90, '#24202f');
      px(g, 0, 66, 160, 24, '#33293f');
      px(g, 22, 6, 116, 52, '#e9edf3');
      px(g, 22, 6, 116, 3, '#9aa6b8');
      for (let x = 0; x < 104; x++) {
        const u = (x - 52) / 16,
          h = Math.round(36 * Math.exp(-u * u));
        const c =
          Math.abs(x - 52) < 10
            ? '#ffd84d'
            : x < 52
              ? x < 34
                ? '#ff5d73'
                : '#ff9f6b'
              : x > 70
                ? '#5be0a3'
                : '#9fe0b8';
        if (!o.walk || t < 0.6) px(g, 28 + x, 52 - h, 1, h, c);
      }
      px(g, 28, 52, 104, 1, '#3a3f52');
      ptext(g, '%20', 34, 44, '#3a3f52');
      ptext(g, '%70', 74, 44, '#3a3f52');
      ptext(g, '%10', 118, 44, '#3a3f52');
      px(g, 40, 62, 80, 6, '#5a4030');
      for (let i = 0; i < 4; i++) g.drawImage(FR.zombie.idle[Math.floor(t * 4 + i) % 4].n, 30 + i * 26, 40);
      if (o.walk && t > 0.6) {
        const k = Math.min(1, (t - 0.6) / 1.6),
          fr = SP.can[Math.floor(t * 6) % SP.can.length],
          img = fr.n || fr;
        g.drawImage(img, Math.round(80 - img.width / 2), Math.round(-14 + k * 30), img.width, img.height);
      }
    },
    black(g, t, o) {
      px(g, 0, 0, 160, 90, '#000');
      if (o.alarm && t > 1.2) {
        const ring = Math.floor(t * 4) % 2;
        px(g, 60, 30, 40, 24, '#111');
        px(g, 62, 32, 36, 20, ring ? '#6fc2ff' : '#2a3550');
        digits(g, '05:40', 66, 36, '#0b0c1c', 2);
      }
    },
  };
}
