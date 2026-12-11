#!/usr/bin/env node
// E6 duvar çarpışması headless testi (systems/walls.ts; `?walls=1` ile, veri bayrağı kapalıyken de). Önce: npm run game:build. Sessiz (?test, --mute-audio,
// of_mute=1). Dünya `manual: true`, tohum 7; süre eşiği yok (adım sayılı, makine yükünden bağımsız).
// Telefon 402×874 DPR 3 dokunmatik ve PC 1920×1080. Senaryo: başlangıca yakın bir odanın kapısı (kat planından)
//   1. kapının 40 px dışından içeri yürü → oda içinde; dışarı yürü → dışarıda (ortadan ve 6 px kaçık: kapı ağzı
//      yönlendirmesi),
//   2. kapının yanındaki duvara çapraz yürü → duvarı geçmez, duvar boyunca kayar,
//   3. tohumlu rastgele joystick 900 adım: ayak kutusu hiçbir adımda katı hücreye girmez; sonunda yine kapıdan
//      girilip çıkılır (sıkışma yok).
// Kareler: node game/tests/walls.mjs --shots <klasör> [--tag sonra] [--dist <dist>] → e6-<tag>-<cihaz>-<1|2|3>.png
// (1 duvara yürüyüş/kayma, 2 kapıda, 3 oda içi). Eski build'de (duvarsız) yalnız kare alınır, denetim atlanır.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const arg = (k) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : null;
};
const SHOTS = arg('--shots') && path.resolve(arg('--shots'));
const TAG = arg('--tag') ?? 'sonra';
const DIST = path.resolve(arg('--dist') ?? path.join(gameDir, 'dist'));
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const freePort = () =>
  new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  });
const port = await freePort();
const vp = spawn('npx', ['vite', 'preview', '--outDir', DIST, '--port', String(port), '--strictPort'], {
  cwd: gameDir,
});
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  vp.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(to), res()));
});

const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 2,
  gold: 640,
  earned: 900,
  runs: 3,
  wins: 3,
  kills: 420,
};
const DEVICES = [
  { id: 'phone', w: 402, h: 874, dsf: 3, touch: true, sa: '47,34' },
  { id: 'pc', w: 1920, h: 1080, dsf: 1, touch: false, sa: '0,0' },
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? '  ✓' : '  ✗'} ${msg}`);
  if (!cond) fails.push(msg);
};

/** sayfa içi yardımcılar (window.__e6) */
const HELPERS = () => {
  const G = window.__ofis.scene.getScene('Game');
  const foot = G.walls?.cfg.foot ?? 0;
  const box = G.walls?.cfg ?? { hw: 5, hh: 4 };
  const raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  /** n adım, joystick (jx, jy) birim yön (null = dur); her adımda ayak kutusu katı mı denetlenir */
  const walk = (jx, jy, n) => {
    let inWall = 0;
    for (let i = 0; i < n; i++) {
      G.joy = jx === null ? null : { ox: 200, oy: 400, x: 200 + jx * 44, y: 400 + jy * 44 };
      G.p.hp = G.p.maxHp;
      G.p.freeze = 0;
      G.step(1 / 60);
      if (G.choosing) G.choose(G.options[0]);
      if (G.walls?.hit(G.p.x, G.p.y + foot, box.hw, box.hh)) inWall++;
    }
    G.joy = null;
    return inWall;
  };
  const feet = () => ({ x: G.p.x, y: G.p.y + foot });
  const put = (fx, fy) => {
    G.p.x = fx;
    G.p.y = fy - foot;
    G.joyV = { x: 0, y: 0 };
  };
  window.__e6 = { G, foot, walk, feet, put, raf };
};

async function capture(dev) {
  const ctx = await b.newContext({
    viewport: { width: dev.w, height: dev.h },
    deviceScaleFactor: dev.dsf,
    hasTouch: dev.touch,
    isMobile: dev.touch,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${dev.id} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${dev.id} CONSOLE ${m.text()}`));
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 30000 });
  // veri bayrağı kapalıyken de sistem sınanır (E6: collide.player 0, ölçüm walls.ts başı)
  await pg.goto(`http://localhost:${port}/?test&modes=0&walls=1&sa=${dev.sa}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await active('Title');
  await pg.waitForTimeout(800);
  for (let k = 0; k < 4; k++) {
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
    );
    const up = await pg
      .waitForFunction(() => window.__ofis?.scene.isActive('Game'), null, { timeout: 6000 })
      .then(() => true)
      .catch(() => false);
    if (up) break;
  }
  await active('UI');
  await pg.waitForTimeout(600);
  await pg.evaluate(HELPERS);
  const hasWalls = await pg.evaluate(() => !!window.__e6.G.walls);
  console.log(`▶ ${dev.id} (${hasWalls ? 'duvarlı' : 'duvarsız build'})`);
  if (!hasWalls && !SHOTS) {
    fails.push(`${dev.id}: GameScene.walls yok`);
    await ctx.close();
    return;
  }
  // boss/olay kartı kareyi kapatmasın (yalnız yürüyüş)
  await pg.evaluate(() => (window.__e6.G.timeline.q = []));

  // başlangıca yakın, yatay duvarda (n/s) bir oda kapısı: blokları sırayla görüşe getir, kurulan planlardan seç
  let door = null;
  for (const [bi, bj] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
    [0, 2],
    [2, 0],
  ]) {
    door = await pg.evaluate(
      async ([bi, bj]) => {
        const { G, put, walk, raf } = window.__e6;
        put(bi * 320, bj * 320 + 150);
        walk(null, 0, 1);
        for (let i = 0; i < 4; i++) await raf();
        const p = G.office.plans().find((q) => q.bi === bi && q.bj === bj);
        const d =
          p?.doors.find((d) => d.room && d.dir === 's') ?? p?.doors.find((d) => d.room && d.dir === 'n');
        return d ? { ...d, zone: p.zone, variant: p.variant } : null;
      },
      [bi, bj],
    );
    if (door) break;
  }
  ok(!!door, `kapı bulundu ${door ? `${door.variant} (${door.x},${door.y}) yön ${door.dir}` : ''}`);
  if (!door) {
    await ctx.close();
    return;
  }
  const n = door.dir === 's' ? 1 : -1; // dışarı normali (y)
  const shot = async (k) => {
    if (!SHOTS) return;
    await pg.evaluate(() => window.__e6.raf());
    await pg.waitForTimeout(250);
    await pg.screenshot({ path: path.join(SHOTS, `e6-${TAG}-${dev.id}-${k}.png`) });
  };
  /** kapıdan içeri ve dışarı (yanal kaçıklık off): ayağın kapı çizgisine göre işaretli derinliği */
  const roundTrip = (off) =>
    pg.evaluate(
      ([d, n, off]) => {
        const { put, walk, feet } = window.__e6;
        put(d.x + off, d.y + 40 * n);
        const w1 = walk(0, -n, 75);
        const inn = (feet().y - d.y) * n;
        const w2 = walk(0, n, 75);
        const out = (feet().y - d.y) * n;
        return { inn: Math.round(inn), out: Math.round(out), inWall: w1 + w2 };
      },
      [door, n, off],
    );
  if (hasWalls)
    for (const off of [0, 6, -6]) {
      const r = await roundTrip(off);
      ok(r.inn < -24 && r.out > 24 && r.inWall === 0, `kapıdan gir/çık (kaçık ${off}): ${JSON.stringify(r)}`);
    }

  // 1: kapının 40 px yanındaki duvara çapraz yürü (kapıdan uzağa): duvarı geçmez, kayar
  const side = await pg.evaluate(
    ([d, n]) => {
      const { G, put, walk, feet } = window.__e6;
      // kapıdan uzak yan: oda duvarı boyunca iç tarafta daha çok yer olan yön
      const bk = (v) => Math.floor((v + 160) / 320),
        rm = G.office.plans().find((p) => p.bi === bk(d.x) && p.bj === bk(d.y)).room,
        lat = d.x - rm.x < rm.w / 2 ? 1 : -1;
      put(d.x + lat * 40, d.y + 28 * n);
      walk(0.45 * lat, -0.9 * n, 30);
      const a = feet();
      return { lat, x: a.x, y: a.y };
    },
    [door, n],
  );
  await shot(1);
  const slid = await pg.evaluate(
    ([d, n, s]) => {
      const { walk, feet } = window.__e6;
      const inWall = walk(0.45 * s.lat, -0.9 * n, 30);
      const a = feet();
      return { depth: Math.round((a.y - d.y) * n), lateral: Math.round((a.x - s.x) * s.lat), inWall };
    },
    [door, n, side],
  );
  if (hasWalls)
    ok(
      slid.depth >= 0 && slid.lateral > 10 && slid.inWall === 0,
      `duvarı geçmez, boyunca kayar: ${JSON.stringify(slid)}`,
    );

  // 2–3: kapıda ve oda içinde kare
  await pg.evaluate(
    ([d, n]) => {
      const { put, walk } = window.__e6;
      put(d.x, d.y + 40 * n);
      walk(0, -n, 26);
    },
    [door, n],
  );
  await shot(2);
  await pg.evaluate(([n]) => window.__e6.walk(0, -n, 40), [n]);
  await shot(3);

  // sıkışma yok: tohumlu rastgele joystick, sonra yine kapıdan gir/çık
  if (hasWalls) {
    const rnd = await pg.evaluate(
      ([d, n]) => {
        const { put, walk } = window.__e6;
        put(d.x, d.y - 40 * n); // oda içinden başla
        let s = 12345,
          inWall = 0;
        const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
        for (let k = 0; k < 30; k++) {
          const a = Math.atan2(r(), r());
          inWall += walk(Math.cos(a), Math.sin(a), 30);
        }
        return { inWall };
      },
      [door, n],
    );
    ok(rnd.inWall === 0, `rastgele 900 adım: duvar içinde adım yok (${rnd.inWall})`);
    const back = await roundTrip(0);
    ok(
      back.inn < -24 && back.out > 24,
      `rastgele yürüyüşten sonra kapı yine geçilir: ${JSON.stringify(back)}`,
    );
  }
  await ctx.close();
}

try {
  for (const dev of DEVICES) await capture(dev);
} finally {
  vp.kill('SIGTERM');
  await b.close();
}
if (errs.length) fails.push(...errs);
if (fails.length) {
  console.error('E6 duvar testi KIRMIZI:', fails);
  process.exit(1);
}
console.log('E6 duvar testi YEŞİL');
process.exit(0);
