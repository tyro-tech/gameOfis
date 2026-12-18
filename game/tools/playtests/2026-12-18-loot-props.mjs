#!/usr/bin/env node
// Mülakat kırılabilir eşya kareleri (Cenk 2026-12-18: "ortada kırılan eşyalar fazla olmamalı"). Önce: npm run game:build.
// Telefon 402×874 DPR 3 (z3), ?test (ses yok), of_mute=1, --mute-audio; kendi vite preview'u (kendi PID'i kapanır).
// Kareler docs/generated/room-physics/<tag>-loot-lobi.png ve <tag>-loot-acik-ofis.png (tag: before | after); konsola
// her karede ekrandaki sağlam kırılabilir sayısı. Dağılım ölçümü saf: systems/loot.test.ts (propsInView).
// Çalıştırma (repo kökünden): node game/tools/playtests/2026-12-18-loot-props.mjs [--dist <dist>] [--tag before|after]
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
const PERSONA = 'pinar';
const TAG = arg('--tag') ?? 'after';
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
    await pg.screenshot({ path: path.join(OUT, `${TAG}-${name}.png`) });
    const n = await pg.evaluate(() => {
      const { G } = window.__rp,
        v = G.cameras.main.worldView;
      return [...(G.loot?.props.values() ?? [])].filter(
        (p) => p.broke === null && p.x > v.x && p.x < v.right && p.y > v.y && p.y < v.bottom,
      ).length;
    });
    console.log(`  kare ${TAG}-${name}: ekranda kırılabilir ${n}`);
  };
  await pg.evaluate(() => {
    const { G, steps } = window.__rp;
    if (G.iv) G.iv.card = 0;
    steps(120);
  });
  // lobi: başlangıç (lobide kırılabilir yok, skip0; çevre bloklar görünür)
  await shot('loot-lobi');
  // açık ofis: kahramana en yakın açık ofis/atrium kırılabilirinin 140 birim altı, 40 sağı (yoksa bloğun ortası)
  const at = await pg.evaluate(async () => {
    const { G, put, steps, raf } = window.__rp;
    for (const [bi, bj] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
      [0, 2],
      [2, 0],
    ]) {
      put(bi * 320, bj * 320);
      steps(1);
      for (let i = 0; i < 3; i++) await raf();
      const p = G.office.plans().find((q) => q.bi === bi && q.bj === bj);
      if (!p || (p.zone !== 'open' && p.zone !== 'atrium')) continue;
      const lp = [...(G.loot?.props.values() ?? [])].find(
        (q) => Math.floor((q.x + 160) / 320) === bi && Math.floor((q.y + 160) / 320) === bj,
      );
      if (lp) {
        put(lp.x + 40, lp.y + 140); // balon kırılabiliri örtmesin
        steps(1);
        return { bi, bj, k: lp.k };
      }
    }
    return null;
  });
  console.log(`açık ofis kırılabilir ${JSON.stringify(at)}`);
  await pg.evaluate(() => {
    const { G } = window.__rp;
    for (const e of G.en) e.dead = true; // dekor ve kırılabilir okunsun diye düşman yok
    window.__rp.steps(2);
  });
  await shot('loot-acik-ofis');
  await ctx.close();
} finally {
  await b.close();
  vp.kill('SIGTERM');
}
