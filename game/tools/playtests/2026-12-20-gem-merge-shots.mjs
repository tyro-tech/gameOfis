#!/usr/bin/env node
// Gem tavanı + taşma gem'i (Cenk 2026-12-20, VS mekaniği; systems/gem-cap.ts, loot.json rules.iv.gemCap) önce/sonra
// kareleri. Telefon 402×874 DPR 3, ?test (ses yok), of_mute=1, --mute-audio; kendi vite dev sunucusu (kendi PID'i
// kapanır). "Önce" = aynı kod, tavan bellekte kapalı (gemCap silinir). Aynı tohum (7), aynı yol, 14:30 kalabalık an.
// Kareler docs/generated/gem-merge/ (gitignore): before-1430.png, after-1430.png (+ ekrandaki gem sayısı konsolda).
// Çalıştırma (repo kökünden): node game/tools/playtests/2026-12-20-gem-merge-shots.mjs [--out <klasör>] [--at HH:MM]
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
const AT = arg('--at') ?? '14:30';
const OUT = path.resolve(arg('--out') ?? path.join(gameDir, '../docs/generated/gem-merge'));
mkdirSync(OUT, { recursive: true });
const port = await new Promise((res) => {
  const s = net.createServer().listen(0, () => {
    const p = s.address().port;
    s.close(() => res(p));
  });
});
const vp = spawn(
  process.execPath,
  [path.join(gameDir, '../node_modules/vite/bin/vite.js'), '--port', String(port), '--strictPort'],
  { cwd: gameDir },
);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite başlamadı')), 30000);
  vp.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(to), res()));
});
const b = await chromium.launch({ args: ['--mute-audio'] });
try {
  for (const phase of ['before', 'after']) {
    const ctx = await b.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
    });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => console.error('PAGE', e.message));
    await pg.goto(`http://localhost:${port}/?test&modes=0&sa=59,34`);
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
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
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 60000 });
    await pg.evaluate(async (phase) => {
      const { LOOT } = await import('/src/systems/loot.ts');
      const { hm } = await import('/src/systems/interview.ts');
      if (phase === 'before') delete LOOT.rules.iv.gemCap;
      window.__hm = hm;
    }, phase);
    await pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
    );
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 60000 });
    const info = await pg.evaluate(async (AT) => {
      const G = window.__ofis.scene.getScene('Game');
      const raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      if (G.iv) G.iv.card = 0;
      const T = window.__hm(AT);
      // kahraman geniş bir kare çizer (aynı yol iki evrede), gem'in bir kısmını kaçırır; ölmez
      const dirs = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ];
      let i = 0;
      while (G.t < T && i < 60 * 1200) {
        const d = dirs[Math.floor(i / 420) % 4];
        G.joy = null;
        G.joyV = { x: d[0], y: d[1] };
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
        if (G.choosing) G.choose(G.options[0]);
        i++;
      }
      G.joyV = { x: 0, y: 0 };
      // açık boss giriş kartı (gerçek saatle kapanır) kapansın; dünya kartta donuk
      const t0 = performance.now();
      const U = window.__ofis.scene.getScene('UI');
      while ((G.revealing || U.intro) && performance.now() - t0 < 20000) {
        await raf();
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
      }
      for (let k = 0; k < 4; k++) await raf();
      const v = G.cameras.main.worldView,
        on = (g) => !g.got && g.x > v.x && g.x < v.right && g.y > v.y && g.y < v.bottom;
      return {
        t: G.t,
        gemsAll: G.gems.filter((g) => !g.got).length,
        gemsScr: G.gems.filter(on).length,
        ovf: G.gems.filter((g) => g.ovf && !g.got).map((g) => +g.v.toFixed(1)),
        lv: G.lv?.sv ?? G.p.lv,
        kills: G.p.kills,
        en: G.en.length,
        card: !!(G.revealing || U.intro),
      };
    }, AT);
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(OUT, `${phase}-${AT.replace(':', '')}.png`) });
    console.log(phase, JSON.stringify(info));
    if (phase === 'after') {
      // taşma gem'i yakın plan: kamera kahramanı izler; kahraman gem'in 40 birim soluna konur, adım yok (toplanmaz)
      const clip = await pg.evaluate(async () => {
        const G = window.__ofis.scene.getScene('Game'),
          ov = G.gems.find((g) => g.ovf && !g.got);
        if (!ov) return null;
        G.p.x = ov.x - 40;
        G.p.y = ov.y;
        for (let k = 0; k < 6; k++) await new Promise((r) => requestAnimationFrame(() => r()));
        const cam = G.cameras.main,
          v = cam.worldView,
          k = window.innerWidth / v.width;
        return {
          x: (ov.x - 70 - v.x) * k,
          y: (ov.y - 45 - v.y) * k,
          width: 140 * k,
          height: 90 * k,
          v: ov.v,
        };
      });
      if (clip) {
        const { v, ...box } = clip;
        await pg.screenshot({ path: path.join(OUT, `after-${AT.replace(':', '')}-ovf.png`), clip: box });
        console.log('ovf', v);
      }
    }
    await ctx.close();
  }
} finally {
  await b.close();
  vp.kill();
}
