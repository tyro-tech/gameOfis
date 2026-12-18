#!/usr/bin/env node
// E6 duvar çarpışması headless testi (systems/walls.ts; `?walls=1` ile, veri bayrağı kapalıyken de). Önce: npm run game:build. Sessiz (?test, --mute-audio,
// of_mute=1). Dünya `manual: true`, tohum 7; süre eşiği yok (adım sayılı, makine yükünden bağımsız).
// Telefon 402×874 DPR 3 dokunmatik ve PC 1920×1080. Senaryo: başlangıca yakın bir odanın kapısı (kat planından)
//   1. kapının 40 px dışından içeri yürü → oda içinde; dışarı yürü → dışarıda (ortadan ve 6 px kaçık: kapı ağzı
//      yönlendirmesi),
//   2. kapının yanındaki duvara çapraz yürü → duvarı geçmez, duvar boyunca kayar,
//   3. tohumlu rastgele joystick 900 adım: ayak kutusu hiçbir adımda katı hücreye girmez; sonunda yine kapıdan
//      girilip çıkılır (sıkışma yok),
//   4. E6b iki yol: yakın bir odanın her kapısından ayrı ayrı çıkılır (oda ortasından kapının iç ağzına yürü, sonra
//      dışarı; ayak odanın dışında, duvar içinde adım yok). Oda tuzak değil.
// Veri bayrağı (office-rooms.json collide.player) açıksa varsayılan URL'le (oyuncunun gördüğü), kapalıysa ?walls=1.
// Mod: Survivor (`?modes=0`, modsuz başlatma; T5'ten beri Hikâye duvarsız, `collide.off`), duvar orada açık.
// Kareler: node game/tests/walls.mjs --shots <klasör> [--tag sonra] [--dist <dist>] → e6-<tag>-<cihaz>-<1|2|3>.png
// (1 duvara yürüyüş/kayma, 2 kapıda, 3 oda içi) + e6b-<tag>-<cihaz>-<1|2|3>.png (iki kapılı oda: 1 oda içi, 2 ikinci
// kapıdan çıkış, 3 dışarıda). Eski build'de (duvarsız) yalnız kare alınır, denetim atlanır.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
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
const FLAG = JSON.parse(readFileSync(path.join(gameDir, 'src/data/office-rooms.json'), 'utf8')).collide
  .player;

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
  /** ayağı (tx, ty)'ye en çok n adımda yürüt (joystick hedefe), duvar içi adım sayısı */
  const seek = (tx, ty, n) => {
    let inWall = 0;
    for (let i = 0; i < n; i++) {
      const f = feet(),
        dx = tx - f.x,
        dy = ty - f.y,
        L = Math.hypot(dx, dy);
      if (L < 2) break;
      inWall += walk(dx / L, dy / L, 1);
    }
    return inWall;
  };
  const put = (fx, fy) => {
    G.p.x = fx;
    G.p.y = fy - foot;
    G.joyV = { x: 0, y: 0 };
  };
  window.__e6 = { G, foot, walk, feet, put, raf, seek };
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
  // veri bayrağı açıksa oyuncunun gördüğü varsayılan; kapalıyken de sistem sınanır (?walls=1)
  await pg.goto(`http://localhost:${port}/?test&modes=0${FLAG ? '' : '&walls=1'}&sa=${dev.sa}`);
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

  // 4 (E6b): iki yol. Yakın bloklarda ≥ 2 kapılı bir oda; her kapısından ayrı ayrı çık.
  let room = null;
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
    room = await pg.evaluate(
      async ([bi, bj]) => {
        const { G, put, walk, raf } = window.__e6;
        put(bi * 320, bj * 320 + 150);
        walk(null, 0, 1);
        for (let i = 0; i < 4; i++) await raf();
        const p = G.office.plans().find((q) => q.bi === bi && q.bj === bj);
        for (const r of p?.rooms ?? []) {
          const on = (d) =>
            (d.x >= r.x && d.x <= r.x + r.w && (d.y === r.y || d.y === r.y + r.h)) ||
            (d.y >= r.y && d.y <= r.y + r.h && (d.x === r.x || d.x === r.x + r.w));
          const ds = p.doors.filter((d) => d.room && on(d));
          if (ds.length >= 2) return { r, doors: ds, variant: p.variant };
        }
        return null;
      },
      [bi, bj],
    );
    if (room) break;
  }
  if (!room && hasWalls) fails.push(`${dev.id}: iki kapılı oda yok (E6b verisi)`);
  if (room) {
    console.log(
      `  oda ${room.variant} (${room.r.x},${room.r.y} ${room.r.w}×${room.r.h}) kapı ${room.doors.length}`,
    );
    const OUT = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
    for (let k = 0; k < room.doors.length; k++) {
      const d = room.doors[k],
        last = k === room.doors.length - 1;
      const r = await pg.evaluate(
        ([R, d, o]) => {
          const { put, walk, seek } = window.__e6;
          put(R.x + R.w / 2, R.y + R.h / 2);
          walk(null, 0, 1);
          const w1 = seek(d.x - o[0] * 20, d.y - o[1] * 20, 400);
          return { w1 };
        },
        [room.r, d, OUT[d.dir]],
      );
      if (last && k > 0) await shotB(pg, dev, 1);
      const out = await pg.evaluate(([o]) => ({ w2: window.__e6.walk(o[0], o[1], 30) }), [OUT[d.dir]]);
      if (last && k > 0) await shotB(pg, dev, 2);
      const fin = await pg.evaluate(
        ([R, d, o]) => {
          const { walk, feet } = window.__e6;
          const w3 = walk(o[0], o[1], 60);
          const f = feet(),
            depth = (f.x - d.x) * o[0] + (f.y - d.y) * o[1],
            inside = f.x > R.x && f.x < R.x + R.w && f.y > R.y && f.y < R.y + R.h;
          return { w3, depth: Math.round(depth), inside };
        },
        [room.r, d, OUT[d.dir]],
      );
      if (last && k > 0) await shotB(pg, dev, 3);
      const inWall = r.w1 + out.w2 + fin.w3;
      if (hasWalls)
        ok(
          fin.depth > 24 && !fin.inside && inWall === 0,
          `iki yol: ${k + 1}. kapıdan (${d.dir} ${d.x},${d.y}, ağız ${d.span * 16}) çıkış: derinlik ${fin.depth}, duvar içi ${inWall}`,
        );
    }
  }
  await ctx.close();
}

async function shotB(pg, dev, k) {
  if (!SHOTS) return;
  await pg.evaluate(() => window.__e6.raf());
  await pg.waitForTimeout(250);
  await pg.screenshot({ path: path.join(SHOTS, `e6b-${TAG}-${dev.id}-${k}.png`) });
}

/**
 * Oda fiziği (Mülakat Günü, `modes.json wallRules.solid`, modern kat): kahraman iki kapılı bir odanın ortasında
 * durur, dünya 2400 adım (40 sn) akar. Sayılır: düşmanın duvar/cam hücresine yeni girişi, odaya kapı dışından
 * girişi (önceki adımda oda dışı, şimdi içi ve en yakın kapıya > 24 px), ayakta kalan mermi yer noktasının
 * duvarda olduğu adım. `iv: false` (bugünkü kat, kural yok) karşılaştırma için koşar, yalnız yazdırılır.
 */
async function roomPhysics(iv) {
  const dev = DEVICES[0],
    ctx = await b.newContext({
      viewport: { width: dev.w, height: dev.h },
      deviceScaleFactor: dev.dsf,
      hasTouch: true,
      isMobile: true,
    });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`oda PAGE ${e.message}`));
  await pg.goto(`http://localhost:${port}/?test&modes=0&sa=${dev.sa}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate(
    (iv) =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv }),
    iv,
  );
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 30000 });
  await pg.evaluate(HELPERS);
  const r = await pg.evaluate(async () => {
    const { G, put, walk, raf } = window.__e6;
    let room = null;
    for (const [bi, bj] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      put(bi * 320, bj * 320 + 150);
      walk(null, 0, 1);
      for (let i = 0; i < 3; i++) await raf();
      const p = G.office.plans().find((q) => q.bi === bi && q.bj === bj);
      for (const q of p?.rooms ?? []) {
        const on = (d) =>
          (d.x >= q.x && d.x <= q.x + q.w && (d.y === q.y || d.y === q.y + q.h)) ||
          (d.y >= q.y && d.y <= q.y + q.h && (d.x === q.x || d.x === q.x + q.w));
        const ds = p.doors.filter((d) => d.room && on(d));
        if (ds.length >= 2 && q.w >= 64 && q.h >= 64) room = { r: q, doors: ds };
        if (room) break;
      }
      if (room) break;
    }
    if (!room) return null;
    const R = room.r,
      inR = (x, y) => x > R.x + 8 && x < R.x + R.w - 8 && y > R.y + 8 && y < R.y + R.h - 8,
      W = G.walls,
      wallBox = (x, y) => {
        for (let gx = Math.floor((x - 4) / 16); gx <= Math.floor((x + 3.99) / 16); gx++)
          for (let gy = Math.floor((y - 3) / 16); gy <= Math.floor((y + 2.99) / 16); gy++)
            if (W.solid(gx, gy)) return true;
        return false;
      };
    put(R.x + R.w / 2, R.y + R.h / 2);
    const was = new Map();
    let entry = 0,
      cross = 0,
      shotIn = 0,
      came = 0,
      hp0 = 0;
    for (let k = 0; k < 2400; k++) {
      walk(null, 0, 1);
      G.p.hp = G.p.maxHp;
      for (const e of G.en) {
        if (e.dead) continue;
        const now = { w: wallBox(e.x, e.y), i: inR(e.x, e.y), x: e.x, y: e.y },
          pr = was.get(e);
        if (pr && !pr.w && now.w) {
          entry++;
        }
        if (pr && !pr.i && now.i) {
          came++;
          if (!room.doors.some((d) => Math.hypot(d.x - e.x, d.y - e.y) < 40)) cross++;
        }
        was.set(e, now);
      }
      for (const sh of G.shots)
        if (
          !sh.dead &&
          !(sh.k === 'latte' && !sh.line) &&
          W.solid(Math.floor(sh.x / 16), Math.floor((sh.y + 10) / 16))
        )
          shotIn++;
      hp0 = Math.max(hp0, G.en.filter((e) => !e.dead && inR(e.x, e.y)).length);
    }
    return {
      entry,
      cross,
      came,
      shotIn,
      maxIn: hp0,
      stat: G.room ? { ...G.room.stat } : null,
      n: room.doors.length,
    };
  });
  await ctx.close();
  return r;
}

try {
  for (const dev of DEVICES) await capture(dev);
  const before = await roomPhysics(false),
    after = await roomPhysics(true);
  console.log(`▶ oda fiziği önce (bugünkü kat): ${JSON.stringify(before)}`);
  console.log(`▶ oda fiziği sonra (Mülakat, modern): ${JSON.stringify(after)}`);
  if (!after) fails.push('oda fiziği: modern katta iki kapılı oda yok');
  else {
    ok(after.stat !== null, "Mülakat run'ında oda fiziği açık (GameScene.room)");
    ok(after.entry === 0, `düşman duvar/cam hücresine girmedi (${after.entry})`);
    ok(after.cross === 0, `odaya yalnız kapıdan girildi (${after.came} giriş, kapı dışı ${after.cross})`);
    ok(after.shotIn === 0, `duvardaki mermi yok (${after.shotIn})`);
  }
  if (before) ok(before.stat === null, 'kural yokken (iv kapalı) oda fiziği kapalı: bugünkü davranış');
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
