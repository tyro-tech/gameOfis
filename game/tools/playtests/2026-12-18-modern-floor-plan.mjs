// Modern plaza katı: bugünkü kat ile öneri kuşbakışı + sayılar. Oyun kodu ve veri DEĞİŞMEZ; yalnız okur.
// Çalıştırma (repo kökünden):  npx vite-node game/tools/playtests/2026-12-18-modern-floor-plan.mjs
// Çıktı: docs/generated/modern-floor/before-after.png + konsola tablo (docs/design/2026-12-18-modern-plaza-floor.md).
// Plan motorun kendi biçimiyle (RawVariant: rooms, items, doors) yazıldı: `expandVariant` aynen kullanılır,
// yani aşağıdaki varyantlar office-rooms.json'a olduğu gibi taşınabilir. Tarayıcı: kendi PID, --mute-audio, ses yok.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { FLOOR, blockX0, expandVariant, planBlock, roomX0 } from '../../src/systems/floor-plan.ts';

const SEED = 7;
const SIZES = { ...FLOOR.sizes, column: [14, 14], sofa: [44, 18], planter: [48, 20] };
const SOLID_PAD = (p) => FLOOR.styles[p.style]?.solid;
const sz = (k) => SIZES[k] ?? [16, 16];

// ---- Öneri varyantları (oda içi koordinat 0..288; 16'lık ızgara; sütun ızgarası 144: 72 ve 216) ----
const COL = (...p) => p.map(([x, y]) => ['column', x, y]);
const ALL4 = COL([72, 72], [216, 72], [72, 216], [216, 216]);
const VARS = {
  // kolon ızgarası yalnız omurgada (atrium); diğer varyantlar kolonsuz, eşya kümelenir → bitişik geniş boşluk
  atrium: { items: [...ALL4, ['planter', 144, 144], ['pouf', 144, 104], ['pouf', 144, 184]] },
  islands: {
    items: [
      ['@island4', 84, 100],
      ['@island4', 84, 214],
      ['pplant', 24, 24],
      ['pcooler', 262, 36],
    ],
    rooms: [
      {
        x: 224,
        y: 208,
        w: 48,
        h: 48,
        wall: 'glass',
        doors: [
          { side: 'w', at: 0.5 },
          { side: 'n', at: 0.5, spawn: false },
        ],
      },
    ],
  },
  meeting: {
    items: [
      ['meeting_table', 144, 80],
      ['pchair', 120, 57],
      ['pchair', 168, 57],
      ['pchair', 120, 103],
      ['pchair', 168, 103],
      ['sofa', 100, 220],
      ['sofa', 188, 220],
      ['pouf', 144, 250],
    ],
    rooms: [
      {
        x: 64,
        y: 32,
        w: 160,
        h: 96,
        wall: 'glass',
        doors: [
          { side: 's', at: 0.5 },
          { side: 'w', at: 0.5, spawn: false },
        ],
      },
    ],
  },
  exec: {
    items: [
      ['exec_desk', 56, 50],
      ['pchair', 56, 76],
      ['exec_desk', 232, 50],
      ['pchair', 232, 76],
      ['@island4', 144, 200],
      ['pplant', 260, 262],
    ],
    rooms: [
      {
        x: 16,
        y: 16,
        w: 96,
        h: 80,
        wall: 'glass',
        doors: [
          { side: 's', at: 0.5 },
          { side: 'e', at: 0.5, spawn: false },
        ],
      },
      {
        x: 176,
        y: 16,
        w: 96,
        h: 80,
        wall: 'glass',
        doors: [
          { side: 's', at: 0.3 },
          { side: 'w', at: 0.5, spawn: false },
        ],
      },
    ],
  },
  lounge: {
    items: [
      ['sofa', 112, 40],
      ['sofa', 176, 40],
      ['pouf', 96, 76],
      ['pouf', 192, 76],
      ['foosball', 210, 210],
      ['planter', 60, 250],
      ['pcoffee', 262, 120],
    ],
  },
  service: {
    items: [
      ['server_rack', 52, 58],
      ['shelf', 88, 54],
      ['copier', 210, 40],
      ['box_stack', 262, 110],
      ['@island4', 200, 214],
    ],
    rooms: [
      {
        x: 16,
        y: 16,
        w: 112,
        h: 96,
        wall: 'wall',
        doors: [
          { side: 's', at: 0.3 },
          { side: 'e', at: 0.8, spawn: false },
        ],
      },
    ],
  },
  nook: {
    items: [
      ['copier', 40, 24],
      ['shelf', 84, 26],
      ['shelf', 122, 26],
      ['pprinter', 160, 24],
      ['pboard', 250, 36],
      ['@island4', 84, 190],
    ],
  },
};
// omurga: bi % 3 == 0 → atrium; kalanı ağırlıklı
const WEIGHTS = [
  ['islands', 34],
  ['meeting', 16],
  ['lounge', 18],
  ['service', 8],
  ['exec', 7],
  ['nook', 7],
];

function afterBlock(bi, bj, id, mirror) {
  if (id === 'lobby') return { ...planBlock(0, 0, SEED), bi, bj, lobby: true };
  const e = expandVariant({ id, ...VARS[id] }, mirror),
    ox = roomX0(bi),
    oy = roomX0(bj);
  const mv = (o) => ({ ...o, x: o.x + ox, y: o.y + oy });
  return {
    bi,
    bj,
    variant: id,
    items: e.items.map(mv),
    pads: [],
    walls: e.walls.map(mv),
    doors: e.doors.map(mv),
    rooms: e.rooms.map(mv),
  };
}
function rng(s) {
  let a = s >>> 0;
  return () => (
    (a = (a + 0x6d2b79f5) >>> 0),
    ((t) => (
      (t = Math.imul(t ^ (t >>> 15), t | 1)),
      (t ^= t + Math.imul(t ^ (t >>> 7), t | 61)),
      ((t ^ (t >>> 14)) >>> 0) / 4294967296
    ))(a)
  );
}
function pickAfter(bi, bj, r, left, up) {
  if (bi === 0 && bj === 0) return 'lobby';
  if (((bi % 3) + 3) % 3 === 0) return 'atrium';
  let tot = 0;
  const w = WEIGHTS.filter(([id]) => id !== left && id !== up);
  for (const [, n] of w) tot += n;
  let x = r() * tot;
  for (const [id, n] of w) if ((x -= n) < 0) return id;
  return w[0][0];
}

// ---- Sayım: 960×960 pencere, 4 birimlik ızgara ----
const G = 4,
  N = 240;
function measure(blocks, x0, y0) {
  const solid = new Uint8Array(N * N),
    wallOnly = new Uint8Array(N * N); // solid: duvar+cam+eşya; wallOnly: duvar+cam
  const fill = (m, r) => {
    for (
      let y = Math.max(0, Math.floor((r.y - y0) / G));
      y < Math.min(N, Math.ceil((r.y + r.h - y0) / G));
      y++
    )
      for (
        let x = Math.max(0, Math.floor((r.x - x0) / G));
        x < Math.min(N, Math.ceil((r.x + r.w - x0) / G));
        x++
      )
        m[y * N + x] = 1;
  };
  const opaque = new Uint8Array(N * N);
  let rooms = 0,
    items = 0;
  for (const b of blocks) {
    rooms += b.rooms.length;
    items += b.items.length;
    for (const w of b.walls)
      if (!w.door) {
        fill(wallOnly, w);
        fill(solid, w);
        if (w.kind === 'wall') fill(opaque, w);
      }
    for (const it of b.items) {
      const [w, h] = sz(it.key);
      const r = { x: it.x - w / 2, y: it.y - h / 2, w, h };
      fill(solid, r);
    }
    for (const p of b.pads ?? []) if (SOLID_PAD(p)) fill(solid, p);
  }
  const clr = (m) => {
    // Chebyshev uzaklığı (hücre), iki geçiş
    const d = new Int16Array(N * N).fill(30000);
    for (let i = 0; i < N * N; i++) if (m[i]) d[i] = 0;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const i = y * N + x;
        let v = d[i];
        if (x > 0) v = Math.min(v, d[i - 1] + 1);
        if (y > 0) {
          v = Math.min(v, d[i - N] + 1);
          if (x > 0) v = Math.min(v, d[i - N - 1] + 1);
          if (x < N - 1) v = Math.min(v, d[i - N + 1] + 1);
        }
        d[i] = v;
      }
    for (let y = N - 1; y >= 0; y--)
      for (let x = N - 1; x >= 0; x--) {
        const i = y * N + x;
        let v = d[i];
        if (x < N - 1) v = Math.min(v, d[i + 1] + 1);
        if (y < N - 1) {
          v = Math.min(v, d[i + N] + 1);
          if (x < N - 1) v = Math.min(v, d[i + N + 1] + 1);
          if (x > 0) v = Math.min(v, d[i + N - 1] + 1);
        }
        d[i] = v;
      }
    return d;
  };
  const d = clr(solid);
  let free = 0,
    wallCells = 0,
    opq = 0,
    solidCells = 0,
    sumW = 0,
    tight = 0;
  for (let i = 0; i < N * N; i++) {
    if (wallOnly[i]) wallCells++;
    if (opaque[i]) opq++;
    if (solid[i]) solidCells++;
    else {
      free++;
      const w = Math.min(d[i], 24) * 2 * G;
      sumW += w;
      if (d[i] * G < 12) tight++;
    }
  }
  const T = N * N;
  return {
    rooms,
    items,
    wallPct: wallCells / T,
    opaquePct: opq / T,
    itemPct: (solidCells - wallCells) / T,
    freePct: free / T,
    meanW: sumW / free,
    tightPct: tight / free,
  };
}
function agg(list) {
  const k = Object.keys(list[0]);
  const o = {};
  for (const f of k) o[f] = list.reduce((s, m) => s + m[f], 0) / list.length;
  return o;
}

// before: gerçek planBlock, 5×5 merkez × 12 tohum
const before = [];
for (let seed = 1; seed <= 12; seed++)
  for (let ci = -2; ci <= 2; ci++)
    for (let cj = -2; cj <= 2; cj++) {
      const bl = [];
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) bl.push(planBlock(ci + i, cj + j, seed));
      before.push(measure(bl, blockX0(ci - 1), blockX0(cj - 1)));
    }
// after: 600 pencere, rastgele ama kurallı
const after = [],
  r = rng(2026);
for (let n = 0; n < 600; n++) {
  const ci = Math.floor(r() * 9) - 4,
    cj = Math.floor(r() * 9) - 4,
    grid = {},
    bl = [];
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const bi = ci + i,
        bj = cj + j,
        id = pickAfter(bi, bj, r, grid[`${i - 1},${j}`], grid[`${i},${j - 1}`]);
      grid[`${i},${j}`] = id;
      bl.push(afterBlock(bi, bj, id, r() < 0.5));
    }
  after.push(measure(bl, blockX0(ci - 1), blockX0(cj - 1)));
}
const B = agg(before),
  A = agg(after),
  pc = (v) => `${(v * 100).toFixed(1)}%`;
const rows = [
  ['Duvar+cam (yürünemez)', pc(B.wallPct), pc(A.wallPct)],
  ['Görüşü kapatan düz duvar', pc(B.opaquePct), pc(A.opaquePct)],
  ['Eşya (engel varsayımı)', pc(B.itemPct), pc(A.itemPct)],
  ['SERBEST alan (duvar + eşya dışı)', pc(B.freePct), pc(A.freePct)],
  ['Oda sayısı / 9 blok', B.rooms.toFixed(1), A.rooms.toFixed(1)],
  ['Eşya sayısı / 9 blok', B.items.toFixed(0), A.items.toFixed(0)],
  ['Ort. serbest genişlik (birim)', B.meanW.toFixed(0), A.meanW.toFixed(0)],
  ['Engele <12 birim yakın serbest alan', pc(B.tightPct), pc(A.tightPct)],
];
console.log(
  '| Ölçüt | Bugün | Öneri |\n| --- | --- | --- |\n' + rows.map((x) => `| ${x.join(' | ')} |`).join('\n'),
);

// ---- Çizim: aynı 3×3 pencere, yan yana ----
const bBefore = [],
  bAfter = [],
  PICK = [
    ['islands', 'atrium', 'meeting'],
    ['lounge', 'lobby', 'exec'],
    ['service', 'atrium', 'islands'],
  ],
  MIR = [
    [0, 0, 1],
    [1, 0, 0],
    [0, 1, 1],
  ];
for (let j = -1; j <= 1; j++)
  for (let i = -1; i <= 1; i++) {
    bBefore.push(planBlock(i, j, SEED));
    bAfter.push(afterBlock(i, j, PICK[j + 1][i + 1], !!MIR[j + 1][i + 1]));
  }
const scene = (blocks) => ({
  walls: blocks.flatMap((b) =>
    b.walls.map((w) => ({ x: w.x, y: w.y, w: w.w, h: w.h, k: w.door ? 'door' : w.kind })),
  ),
  items: blocks.flatMap((b) =>
    b.items.map((it) => {
      const [w, h] = sz(it.key);
      return { x: it.x - w / 2, y: it.y - h / 2, w, h, key: it.key };
    }),
  ),
  pads: blocks.flatMap((b) =>
    (b.pads ?? []).filter(SOLID_PAD).map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h })),
  ),
  rooms: blocks.flatMap((b) => b.rooms),
  labels: blocks.map((b) => ({
    x: b.bi * 320 - 150,
    y: b.bj * 320 - 140,
    t: b.lobby || b.zone === 'lobby' ? 'lobi' : (b.variant ?? b.zone),
  })),
});
mkdirSync('docs/generated/modern-floor', { recursive: true });
const browser = await chromium.launch({ args: ['--mute-audio'] });
try {
  const page = await browser.newPage({ viewport: { width: 3000, height: 1700 } });
  await page.setContent(
    '<body style="margin:0;background:#15171c"><canvas id=c width=3000 height=1700></canvas></body>',
  );
  await page.evaluate(
    ([S, st]) => {
      const c = document.getElementById('c'),
        g = c.getContext('2d'),
        K = 1.5,
        PW = 960 * K,
        OX = [30, 30 + PW + 60],
        OY = 120;
      g.fillStyle = '#15171c';
      g.fillRect(0, 0, c.width, c.height);
      const col = {
        door: '#ffd84a',
        wall: '#8b90a6',
        glass: '#5ec8e8',
        desk: '#b07a46',
        plant: '#4aa564',
        column: '#d8dbe6',
        soft: '#c4607f',
        tech: '#6a8fc4',
        other: '#9a8a6a',
      };
      const kind = (k) =>
        /desk|table|board/.test(k)
          ? 'desk'
          : /plant|planter/.test(k)
            ? 'plant'
            : k === 'column'
              ? 'column'
              : /sofa|pouf|foosball|coffee|cooler/.test(k)
                ? 'soft'
                : /rack|server|printer|copier/.test(k)
                  ? 'tech'
                  : 'other';
      g.font = 'bold 34px monospace';
      g.fillStyle = '#f2f2f2';
      ['BUGUN: ' + st.b, 'ONERI: ' + st.a].forEach((t, p) => g.fillText(t, OX[p], 70));
      [S.before, S.after].forEach((sc, p) => {
        const X = (x) => OX[p] + (x + 480) * K,
          Y = (y) => OY + (y + 480) * K;
        g.fillStyle = '#2b2838';
        g.fillRect(OX[p], OY, PW, PW);
        g.strokeStyle = '#3a3650';
        g.lineWidth = 1;
        g.setLineDash([6, 6]);
        for (let i = 0; i <= 3; i++) {
          g.beginPath();
          g.moveTo(X(-480 + i * 320), Y(-480));
          g.lineTo(X(-480 + i * 320), Y(480));
          g.stroke();
          g.beginPath();
          g.moveTo(X(-480), Y(-480 + i * 320));
          g.lineTo(X(480), Y(-480 + i * 320));
          g.stroke();
        }
        g.setLineDash([]);
        for (const r of sc.rooms) {
          g.fillStyle = 'rgba(94,200,232,0.07)';
          g.fillRect(X(r.x), Y(r.y), r.w * K, r.h * K);
        }
        for (const w of sc.walls) {
          g.fillStyle = w.k === 'door' ? col.door : w.k === 'glass' ? col.glass : col.wall;
          g.globalAlpha = w.k === 'glass' ? 0.65 : 1;
          g.fillRect(X(w.x), Y(w.y), w.w * K, w.h * K);
          g.globalAlpha = 1;
        }
        for (const d of sc.pads) {
          g.fillStyle = '#6a5a4a';
          g.fillRect(X(d.x), Y(d.y), d.w * K, d.h * K);
        }
        for (const it of sc.items) {
          g.fillStyle = col[kind(it.key)];
          g.fillRect(X(it.x), Y(it.y), it.w * K, it.h * K);
          if (it.key === 'column') {
            g.strokeStyle = '#15171c';
            g.strokeRect(X(it.x), Y(it.y), it.w * K, it.h * K);
          }
        }
        g.font = '20px monospace';
        g.fillStyle = '#f2f2f2';
        for (const l of sc.labels) g.fillText(l.t, X(l.x), Y(l.y));
        // oyuncunun telefon görüşü (390×844 birim, z3) merkez bloğun ortasında
        g.strokeStyle = '#ff5a5a';
        g.lineWidth = 3;
        g.strokeRect(X(-195), Y(-422), 390 * K, 844 * K);
      });
      g.font = '24px monospace';
      g.fillStyle = '#cfd2e0';
      const ly = OY + PW + 50;
      let lx = 30;
      [
        ['duvar', col.wall],
        ['cam (geçilmez, görüş açık)', col.glass],
        ['KAPI (16 birim)', col.door],
        ['masa/pano', col.desk],
        ['bitki', col.plant],
        ['kolon', col.column],
        ['lounge', col.soft],
        ['teknik', col.tech],
      ].forEach(([t, cc]) => {
        g.fillStyle = cc;
        g.fillRect(lx, ly - 18, 24, 24);
        g.fillStyle = '#cfd2e0';
        g.fillText(t, lx + 34, ly);
        lx += 34 + t.length * 15 + 40;
      });
      g.fillStyle = '#ff5a5a';
      g.fillText('kirmizi cerceve = iPhone 390x844 gorusu (z3)', 30, ly + 44);
      g.fillStyle = '#cfd2e0';
      g.fillText(
        'Her kare 320 birim blok (oda 288 + koridor). 9 blok = 960x960. Bugun: tohum 7, merkez lobi.',
        30,
        ly + 84,
      );
    },
    [
      { before: scene(bBefore), after: scene(bAfter) },
      {
        b: `serbest ${pc(B.freePct)}, ${B.rooms.toFixed(1)} oda`,
        a: `serbest ${pc(A.freePct)}, ${A.rooms.toFixed(1)} oda`,
      },
    ],
  );
  await page.locator('canvas').screenshot({ path: 'docs/generated/modern-floor/before-after.png' });
} finally {
  await browser.close();
}
console.log('PNG: docs/generated/modern-floor/before-after.png');
