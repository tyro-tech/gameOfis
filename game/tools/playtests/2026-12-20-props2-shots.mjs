#!/usr/bin/env node
// Mülakat eşyaları tur 2 (Cenk 2026-12-20: 'vurup düşürebileceğim küçük eşyalar; engeller azaltılmalı; VS yoğunluğu')
// önce/sonra kareleri. Telefon 402×874 DPR 3, ?test (ses yok), of_mute=1, --mute-audio; kendi vite dev sunucusu
// (kendi PID'i kapanır). "Önce" = aynı kod, veri bellekte tur 1 değerine döner (kinds sebil, edge yok, eski solid
// listesi, kanepe/yönetici masası engel, 3 masa adası daha). Aynı tohum (7), aynı an (10:30), aynı yer. Ayrıca yeni
// kırılabilirin (Çöp Kovası) ve yedeğin (sebil) oyun ölçeğinde yakın planı, iki nabız evresinde (sönük/parlak).
// Kareler docs/generated/props-preview/ (gitignore): before2-1030.png, after2-1030.png, candidate2-<tür>-<evre>.png.
// Çalıştırma (repo kökünden): node game/tools/playtests/2026-12-20-props2-shots.mjs [--out <klasör>] [--persona <id>]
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
const PERSONA = arg('--persona') ?? 'pinar';
const OUT = path.resolve(arg('--out') ?? path.join(gameDir, '../docs/generated/props-preview'));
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
const OLD_SOLID = ['pdesk', 'meeting_table', 'exec_desk', 'column', 'sofa'];
const b = await chromium.launch({ args: ['--mute-audio'] });
try {
  for (const phase of ['once', 'sonra']) {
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
    await pg.evaluate(
      async ({ phase, OLD_SOLID }) => {
        const { LOOT } = await import('/src/systems/loot.ts');
        const { mapOf } = await import('/src/systems/floor-plan.ts');
        const { hm } = await import('/src/systems/interview.ts');
        if (phase === 'once') {
          const r = LOOT.rules.iv;
          r.kinds = ['sebil'];
          delete r.block.edge;
          const m = mapOf('modern');
          m.solid = OLD_SOLID;
          m.decor.keys = m.decor.keys.filter((k) => !OLD_SOLID.includes(k));
          const add = { 'open-m': [84, 214], 'storage-m': [200, 214], 'print-m': [84, 190] };
          for (const z of Object.values(m.zones))
            for (const v of z.variants) if (add[v.id]) v.items.push(['@island4', ...add[v.id]]);
        }
        window.__hm = hm;
        window.__LOOT = LOOT;
      },
      { phase, OLD_SOLID },
    );
    await pg.evaluate(
      (P) =>
        window.__ofis.scene
          .getScene('Title')
          .scene.start('Game', { persona: P, seed: 7, manual: true, iv: true }),
      PERSONA,
    );
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 60000 });
    const info = await pg.evaluate(async () => {
      const G = window.__ofis.scene.getScene('Game');
      const raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      window.__raf = raf;
      if (G.iv) G.iv.card = 0;
      const T = window.__hm('10:30');
      // kahraman yavaşça bir kare çizer (aynı yol iki evrede); 10:30'a kadar
      const path = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ];
      let i = 0;
      while (G.t < T && i < 60 * 600) {
        const d = path[Math.floor(i / 600) % 4];
        G.joy = null;
        G.joyV = { x: d[0], y: d[1] };
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
        if (G.choosing) G.choose(G.options[0]);
        i++;
      }
      G.joyV = { x: 0, y: 0 };
      // aynı yer: (480, 400) açık ofis kenarı; birkaç adım (yakın bloklar kurulsun)
      G.p.x = 480;
      G.p.y = 400;
      for (let k = 0; k < 30; k++) {
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
        if (G.choosing) G.choose(G.options[0]);
      }
      for (let k = 0; k < 4; k++) await raf();
      const cam = G.cameras.main,
        v = cam.worldView;
      const props = [...(G.loot?.props.values() ?? [])].filter(
        (p) => p.broke === null && p.x > v.x && p.x < v.right && p.y > v.y && p.y < v.bottom,
      );
      return { t: G.t, steps: i, inView: props.length, kinds: [...new Set(props.map((p) => p.k))] };
    });
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(OUT, `${phase === 'once' ? 'before2' : 'after2'}-1030.png`) });
    console.log(phase, JSON.stringify(info));
    if (phase === 'sonra') {
      // yeni kırılabilir + yedek yakın plan: kahramana en yakın kırılabiliri türüne çevir, sönük ve parlak nabız evresi
      for (const k of ['cop', 'sebil']) {
        for (const [ph, rt] of [
          ['dim', -Math.PI / 2],
          ['glow', Math.PI / 2],
        ]) {
          const clip = await pg.evaluate(
            async ({ k, rt }) => {
              const G = window.__ofis.scene.getScene('Game'),
                cam = G.cameras.main,
                v = cam.worldView;
              const ps = [...G.loot.props.values()].filter(
                (p) =>
                  p.broke === null &&
                  p.x > v.x + 30 &&
                  p.x < v.right - 30 &&
                  p.y > v.y + 50 &&
                  p.y < v.bottom - 20,
              );
              // yakın planda düşman örtmesin: çevresi (40 birim) boş olan kırılabilir önce, sonra kahramana yakın
              const crowd = (p) => G.en.some((e) => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 40);
              ps.sort(
                (a, b) =>
                  crowd(a) - crowd(b) ||
                  Math.hypot(a.x - G.p.x, a.y - G.p.y) - Math.hypot(b.x - G.p.x, b.y - G.p.y),
              );
              const p = ps[0];
              if (!p) return null;
              for (const q of G.loot.props.values()) {
                q.k = k;
                q.spr?.destroy();
                q.glow?.destroy();
                q.ring?.destroy();
                q.spr = q.glow = q.ring = undefined;
              }
              // nabız evresi: k = sin(rt·4 + x) → hedef evre
              G.rt = (rt - p.x) / 4;
              while (G.rt < 0) G.rt += (2 * Math.PI) / 4;
              G.render?.();
              for (let i = 0; i < 3; i++) await window.__raf();
              const z = cam.zoom / window.devicePixelRatio; // dünya → CSS px
              return {
                x: Math.round((p.x - v.x) * z - 30),
                y: Math.round((p.y - v.y) * z - 50),
                width: 60,
                height: 64,
              };
            },
            { k, rt },
          );
          if (!clip) {
            console.log('  yakın plan için ekranda kırılabilir yok');
            continue;
          }
          await pg.screenshot({ path: path.join(OUT, `candidate2-${k}-${ph}.png`), clip });
          console.log('  kare', `candidate2-${k}-${ph}`, JSON.stringify(clip));
        }
      }
    }
    await ctx.close();
  }
} finally {
  await b.close();
  vp.kill();
}
