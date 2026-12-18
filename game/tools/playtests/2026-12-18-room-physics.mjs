#!/usr/bin/env node
// Oda fiziği + modern kat kareleri (Mülakat Günü, modes.json wallRules.solid; Cenk 2026-12-18). Önce: npm run game:build.
// Telefon 402×874 DPR 3 (z3), ?test (ses yok), of_mute=1, --mute-audio; kendi vite preview'u (kendi PID'i kapanır).
// Kareler docs/generated/room-physics/: 1-lobi (koyu meşe lobi, grafit koridor), 2-acik-ofis (grafit halı, 40 sn
// kalabalık + mermi), 3-kapidan (ilk düşman kapıdan girerken), 4-odada (kahraman cam odada, düşman dışarıda).
// Çalıştırma (repo kökünden): node game/tools/playtests/2026-12-18-room-physics.mjs [--dist <dist>] [--out <klasör>] [--persona <id>]
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '../..');
const arg = (k) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : null;
};
const DIST = path.resolve(arg('--dist') ?? path.join(gameDir, 'dist'));
const PERSONA = arg('--persona') ?? 'serkan'; // Kartvizit: ekranda mermi görünür
const OUT = path.resolve(arg('--out') ?? path.join(gameDir, '../docs/generated/room-physics'));
mkdirSync(OUT, { recursive: true });
const port = await new Promise((res) => {
  const s = net.createServer().listen(0, () => {
    const p = s.address().port;
    s.close(() => res(p));
  });
});
const vp = spawn(
  process.execPath,
  [
    path.join(gameDir, '../node_modules/vite/bin/vite.js'),
    'preview',
    '--outDir',
    DIST,
    '--port',
    String(port),
    '--strictPort',
  ],
  {
    cwd: gameDir,
  },
);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  vp.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(to), res()));
});
const b = await chromium.launch({ args: ['--mute-audio'] });
try {
  const ctx = await b.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => console.error('PAGE', e.message));
  await pg.goto(`http://localhost:${port}/?test&modes=0&sa=47,34`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem(
      'of_save_phaser_v1',
      JSON.stringify({ seenTut: true, seenProlog: true, day: 2, gold: 640, runs: 3, wins: 3 }),
    );
  });
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate(
    (P) =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: P, seed: 7, manual: true, iv: true }),
    PERSONA,
  );
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 30000 });
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    const raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    const steps = (n, until) => {
      for (let i = 0; i < n; i++) {
        G.joy = null;
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
        if (G.choosing) G.choose(G.options[0]);
        if (until?.()) return true;
      }
      return false;
    };
    const put = (x, y) => {
      G.p.x = x;
      G.p.y = y;
      G.joyV = { x: 0, y: 0 };
    };
    window.__rp = { G, raf, steps, put };
  });
  const shot = async (name) => {
    await pg.evaluate(() => window.__rp.raf());
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
    console.log('  kare', name);
  };
  // 1: lobi genel (koyu meşe parke, grafit koridor), ilk 2 sn
  await pg.evaluate(() => {
    const { G, steps } = window.__rp;
    if (G.iv) G.iv.card = 0; // run öncesi mülakat kartı (dokunuşla geçilir)
    steps(120);
  });
  await shot('1-lobi');
  // 2: açık ofis (grafit halı): kahraman bir açık ofis bloğunun ortasında, 40 sn akış (kalabalık + mermi)
  const open = await pg.evaluate(async () => {
    const { G, put, steps, raf } = window.__rp;
    for (const [bi, bj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ]) {
      put(bi * 320, bj * 320);
      steps(1);
      for (let i = 0; i < 3; i++) await raf();
      const p = G.office.plans().find((q) => q.bi === bi && q.bj === bj);
      if (p && (p.zone === 'open' || p.zone === 'atrium')) return { bi, bj, zone: p.zone };
    }
    return null;
  });
  if (!open) throw new Error('açık ofis bloğu yok');
  // 40 sn akış, sonra en çok 20 sn içinde ekranda mermi yoğun bir an (oyuncu + düşman mermisi ≥ 14)
  const busy = await pg.evaluate(() => {
    const { G, steps } = window.__rp,
      n = () => G.shots.length + G.ebul.length;
    steps(2400);
    steps(1200, () => n() >= 14);
    return { en: G.en.filter((e) => !e.dead).length, shots: G.shots.length, ebul: G.ebul.length };
  });
  await shot('2-acik-ofis');
  console.log(`açık ofis ${JSON.stringify(open)} ${JSON.stringify(busy)}`);
  // 2–3: iki kapılı cam/duvar oda, kahraman ortada; ilk kapıdan giriş anı, sonra kalabalık dışarıda
  const room = await pg.evaluate(async () => {
    const { G, put, steps, raf } = window.__rp;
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
      steps(1);
      for (let i = 0; i < 3; i++) await raf();
      const p = G.office.plans().find((q) => q.bi === bi && q.bj === bj);
      for (const r of p?.rooms ?? []) {
        const on = (d) =>
          (d.x >= r.x && d.x <= r.x + r.w && (d.y === r.y || d.y === r.y + r.h)) ||
          (d.y >= r.y && d.y <= r.y + r.h && (d.x === r.x || d.x === r.x + r.w));
        if (r.w >= 64 && r.h >= 64 && p.doors.filter((d) => d.room && on(d)).length >= 2) {
          put(r.x + r.w / 2, r.y + r.h / 2);
          return r;
        }
      }
    }
    return null;
  });
  if (!room) throw new Error('iki kapılı oda yok');
  const came = await pg.evaluate((R) => {
    const { G, steps } = window.__rp,
      inR = (e) => e.x > R.x + 8 && e.x < R.x + R.w - 8 && e.y > R.y + 8 && e.y < R.y + R.h - 8;
    for (const e of G.en) if (!e.dead && inR(e)) e.x = R.x - 200; // başlangıçta odada kalan yok
    return steps(3000, () => G.en.some((e) => !e.dead && inR(e)));
  }, room);
  await shot('3-kapidan');
  await pg.evaluate((R) => {
    const { G, steps } = window.__rp;
    for (const e of G.en)
      if (!e.dead && e.x > R.x && e.x < R.x + R.w && e.y > R.y && e.y < R.y + R.h) e.dead = true;
    steps(240);
  }, room);
  await shot('4-odada');
  const st = await pg.evaluate(() => ({
    ...window.__rp.G.room.stat,
    en: window.__rp.G.en.filter((e) => !e.dead).length,
  }));
  console.log(
    `oda ${room.x},${room.y} ${room.w}×${room.h}; kapıdan giriş ${came ? 'var' : 'yok'}; stat ${JSON.stringify(st)}`,
  );
  await ctx.close();
} finally {
  await b.close();
  vp.kill('SIGTERM');
}
