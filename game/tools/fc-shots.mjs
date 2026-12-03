#!/usr/bin/env node
// Faz C kanıt kareleri: 5 silahın vuruş kimliği (kaşe, Excel, faks, Legacy, lazer) + kritik sayı, ulti dolum/hazır
// (telefon 402×874 DPR 2 ve PC 1920×1080). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Kullanım: node game/tools/fc-shots.mjs [çıktı klasörü] [vfx|ulti|all]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const out = path.resolve(process.argv[2] ?? path.join(gameDir, '../docs/ux/playtests/2026-12-03-fc'));
const which = process.argv[3] ?? 'all';
mkdirSync(out, { recursive: true });
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 1,
  gold: 0,
  earned: 0,
  up: {},
  runs: 3,
  wins: 3,
  fesih: 0,
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
let fail = 0;
const ok = (c, m) => (console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`), c || fail++);

async function open(vp, touch) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  await pg.goto(`http://localhost:${PORT}/?test`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
  await pg.evaluate((S) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(S));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
  return { ctx, pg };
}
async function startGame(pg, persona) {
  await pg.evaluate((persona) => {
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona, seed: 7, manual: true });
  }, persona);
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 15000 });
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    for (let i = 0; i < 60 * 40 && G.t < 40; i++) G.step(1 / 60); // gün başı yazıları geçsin
    for (const e of G.en) G.kill(e, true);
    G.en = G.en.filter((e) => !e.dead);
    const U = window.__ofis.scene.getScene('UI');
    U.intro?.destroy();
    U.intro = undefined;
    G.holdForReveal?.(false);
  });
}
const frames = (pg, n = 3) =>
  pg.evaluate(
    (n) =>
      new Promise((r) => {
        let k = 0;
        const f = () => (++k >= n ? r() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      }),
    n,
  );

/** Silah vuruşu karesi: yalnız `id` silahı, karşıda 6 düşman, `steps` adım (1/60) sonra. */
async function weaponShot(pg, name, id, steps, opts = {}) {
  const r = await pg.evaluate(
    ([id, steps, opts]) => {
      const G = window.__ofis.scene.getScene('Game');
      for (const e of G.en) G.kill(e, true);
      G.en = G.en.filter((e) => !e.dead);
      G.fx.length = 0;
      G.beams.length = 0;
      G.puddles.length = 0;
      G.sparks.clear();
      G.floats.length = 0;
      for (const k of Object.keys(G.w)) delete G.w[k];
      G.w[id] = 4;
      if (opts.crit) G.perks.hotfix = 3;
      G.recompute();
      for (const k of Object.keys(G.wt)) G.wt[k] = 0;
      G.wt[id] = 0;
      const p = G.p;
      p.hp = p.maxHp;
      const pts = opts.pts ?? [
        [26, 0],
        [-26, 4],
        [10, 22],
        [-12, -20],
        [34, 18],
        [-30, -14],
      ];
      for (const [dx, dy] of pts) {
        const e = G.spawn(opts.type ?? 'zombie', p.x + dx, p.y + dy);
        e.hp = e.maxhp = 9999;
        e.spd = 0;
      }
      G.joy = null;
      let crit = 0;
      for (let i = 0; i < steps; i++) {
        G.step(1 / 60);
        for (const e of G.en) {
          e.hp = Math.max(e.hp, 100);
          e.spd = 0;
        }
      }
      if (opts.shift) G.p.x += opts.shift; // birikinti kahramanın altında kalmasın
      for (const f of G.floats) if (f.k === 'crit') crit++;
      return {
        puddles: G.puddles.length,
        sparks: G.sparks.used,
        fx: G.fx.map((f) => f.k + ':' + (f.spr ?? '')),
        crit,
        nums: G.floats.length,
      };
    },
    [id, steps, opts],
  );
  await frames(pg, 3);
  // kahraman ekranın ortasında: 240×240 css px kesit (kıvılcımlar okunur boyda)
  const vp = pg.viewportSize();
  const clip = { x: vp.width / 2 - 120, y: vp.height / 2 - 150, width: 240, height: 240 };
  await pg.screenshot({ path: path.join(out, name + '.png'), clip });
  return r;
}

try {
  if (which !== 'ulti') {
    const { ctx, pg } = await open({ width: 402, height: 874 }, true);
    await startGame(pg, 'ibo');
    // ilk adımda tetiklenip 4–8 adım sonra (kıvılcım ortada) kare
    const kase = await weaponShot(pg, 'vfx-kase', 'kase', 6);
    ok(
      kase.sparks > 0 && kase.fx.some((f) => f.startsWith('stamp')),
      `kaşe: kıvılcım ${kase.sparks}, ${kase.fx}`,
    );
    const excel = await weaponShot(pg, 'vfx-excel', 'excel', 4);
    ok(excel.fx.includes('chain:excel'), `excel: kıvılcım ${excel.sparks}, ${excel.fx}`);
    const faks = await weaponShot(pg, 'vfx-faks', 'faks', 8);
    ok(faks.fx.includes('fring:faks'), `faks: kıvılcım ${faks.sparks}, ${faks.fx}`);
    const legacy = await weaponShot(pg, 'vfx-legacy', 'legacy', 50, {
      shift: 36,
      pts: [
        [6, 2],
        [-6, 2],
        [0, -4],
        [4, 6],
      ],
    });
    ok(legacy.puddles > 0, `legacy: birikinti ${legacy.puddles}, kıvılcım ${legacy.sparks}`);
    const lazer = await weaponShot(pg, 'vfx-lazer', 'lazer', 5);
    ok(lazer.sparks > 0, `lazer: kıvılcım ${lazer.sparks}`);
    // kritik: İbrahim Hotfix 3 (%25): birkaç kaşe vuruşu, kritik sayı + yıldız
    let crit = { crit: 0 };
    for (let k = 0; k < 6 && !crit.crit; k++)
      crit = await weaponShot(pg, 'vfx-crit', 'faks', 5, { crit: true });
    ok(crit.crit > 0, `kritik sayı: ${crit.crit}`);
    await ctx.close();
  }
  if (which !== 'vfx') {
    for (const [tag, vp, touch] of [
      ['ph', { width: 402, height: 874 }, true],
      ['pc', { width: 1920, height: 1080 }, false],
    ]) {
      const { ctx, pg } = await open(vp, touch);
      await startGame(pg, 'pinar');
      // hazır sayacı simülasyon saatiyle (G.rt) işler: her 1/60 adımdan sonra bir kare çizilsin
      const st = async (name, v, simSec = 0, readyT = null) => {
        await pg.evaluate(
          ([v, readyT]) => {
            const G = window.__ofis.scene.getScene('Game');
            G.ultiBar.v = v;
            G.step(1 / 60);
            const U = window.__ofis.scene.getScene('UI');
            if (readyT !== null) U.ultiRd.readyT = readyT;
          },
          [v, readyT],
        );
        await frames(pg, 2);
        for (let k = 0; k < simSec * 10; k++) {
          await pg.evaluate((v) => {
            const G = window.__ofis.scene.getScene('Game');
            G.ultiBar.v = v;
            G.p.hp = G.p.maxHp;
            for (let i = 0; i < 6; i++) G.step(1 / 60);
          }, v);
          await frames(pg, 1);
        }
        await frames(pg, 3);
        await pg.screenshot({ path: path.join(out, `ulti-${tag}-${name}.png`) });
        return pg.evaluate(() => window.__ofis.scene.getScene('UI').ultiRd.visual);
      };
      ok((await st('fill', 45)) === 'fill', `ulti ${tag} doluyor`);
      ok((await st('near', 85)) === 'near', `ulti ${tag} yaklaşıyor (kor)`);
      ok((await st('ready', 100, 0.2)) === 'ready', `ulti ${tag} hazır (nabız)`);
      {
        const v = await st('calm', 100, 3.3);
        const rt = await pg.evaluate(() => window.__ofis.scene.getScene('UI').ultiRd.readyT);
        ok(v === 'calm', `ulti ${tag} sakin hazır (${v}, readyT ${rt})`);
      }
      ok((await st('remind', 100, 0.3, 19.9)) === 'remind', `ulti ${tag} hatırlatma (alev ×3)`);
      await ctx.close();
    }
  }
} finally {
  await b.close();
  server.kill('SIGTERM');
}
ok(!errs.length, 'ERR ' + JSON.stringify(errs));
process.exit(fail ? 1 : 0);
