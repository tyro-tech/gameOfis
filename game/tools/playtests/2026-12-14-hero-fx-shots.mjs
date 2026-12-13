#!/usr/bin/env node
// T9b kahraman silah efektleri, oyun içi kareler: her kahraman kendi silahı + evrimiyle gerçek GameScene'de, PC
// 1920×1080 (dsf 1, zoom 2: dünya ×2, önizleme GIF'leriyle aynı ölçek). Sessiz: ?test + of_mute=1 + --mute-audio;
// dünya `manual: true` (adım yalnız burada, kare başına 3 × 1/60 sn). Silah/seviye `G.w` ile verilir, mekanik
// değişmez; düşmanlar sabit bir halkada doğar (RNG'siz konum), kahraman ölmesin diye canı tazelenir.
// Kullanım (sunucu açıkken: `npm run game:dev` ya da `vite preview`):
//   BASE=http://localhost:5173 OUT=<klasör> node game/tools/playtests/2026-12-14-hero-fx-shots.mjs [mahmut ibrahim …]
// Çıktı: OUT/<kahraman>/<sahne>-NN.png (kahraman merkezli kırpım, cihaz pikseli) + OUT/meta.json; GIF ve
// scale-check.png ayrıca PIL ile birleştirilir.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = path.resolve(process.env.OUT ?? 'docs/generated/hero-fx-ingame/raw');
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, gold: 640, runs: 4, wins: 2 };
const CROP = { w: 720, h: 440 }; // dünya 360×220 (zoom 2)

// [ad, persona, silahlar {id: seviye}, kare sayısı, düşman halkası yarıçapı, düşman açıları (derece)]
const SC = {
  mahmut: [
    ['faks', 'mahmut', { faks: 3 }, 36, 44, [0, 60, 120, 180, 240, 300]],
    ['telgraf', 'mahmut', { telgraf: 1 }, 36, 60, [0, 60, 120, 180, 240, 300]],
  ],
  ibrahim: [
    ['legacy', 'ibo', { legacy: 3 }, 60, 40, [20, 140, 260]],
    ['monolit', 'ibo', { monolit: 1 }, 60, 40, [20, 140, 260]],
  ],
  serkan: [
    ['kartvizit', 'serkan', { kartvizit: 3 }, 36, 90, [0, 180]],
    ['altinkv', 'serkan', { altinkv: 1 }, 36, 90, [0, 180]],
    ['hallederiz', 'serkan', { hallederiz: 3 }, 40, 70, [30, 150, 270]],
    ['hallettik', 'serkan', { hallettik: 1 }, 40, 70, [30, 150, 270]],
  ],
  murat: [
    ['tepsitur', 'murat', { tepsitur: 3 }, 40, 34, [0, 90, 180, 270]],
    ['cayocagi', 'murat', { cayocagi: 1 }, 40, 50, [0, 90, 180, 270]],
  ],
  erhan: [
    ['lodos-sag', 'erhan', { lodos: 3 }, 24, 70, [0, 10, -10]],
    ['lodos-sol', 'erhan', { lodos: 3 }, 24, 70, [180, 170, 190]],
    ['poyraz-asagi', 'erhan', { poyraz: 1 }, 24, 70, [90, 80, 100]],
    ['poyraz-yukari', 'erhan', { poyraz: 1 }, 24, 70, [270, 260, 280]],
  ],
};
const pick = process.argv.slice(2);
const heroes = Object.keys(SC).filter((k) => !pick.length || pick.includes(k));
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [],
  meta = {};
for (const hero of heroes) {
  const dir = path.join(OUT, hero);
  mkdirSync(dir, { recursive: true });
  meta[hero] = [];
  for (const [name, persona, w, n, R, angs] of SC[hero]) {
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${hero}/${name} PAGE ${e.message}`));
    pg.on('console', (m) => m.type() === 'error' && errs.push(`${hero}/${name} CONSOLE ${m.text()}`));
    const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 60000 });
    await pg.goto(`${BASE}/?test&modes=0&ocak=0&seed=7&murat`);
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    await active('Title');
    await pg.waitForTimeout(800);
    await pg.evaluate(
      (persona) =>
        window.__ofis.scene.getScene('Title').scene.start('Game', { persona, seed: 7, manual: true }),
      persona,
    );
    await active('UI');
    await pg.waitForTimeout(400);
    const info = await pg.evaluate(
      ({ w, R, angs }) => {
        const G = window.__ofis.scene.getScene('Game');
        G.t = 150;
        G.spawnT = 1e9;
        for (let i = 0; i < 10; i++) G.step(1 / 60);
        for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
        G.w = { ...w };
        G.recompute?.();
        window.__t9 = { R, angs, k: 0 };
        return { zoom: G.cameras.main.zoom, fxUp: G.fxUp, w: Object.keys(G.w).join(',') };
      },
      { w, R, angs },
    );
    for (let f = 0; f < n; f++) {
      const stat = await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game'),
          p = G.p,
          s = window.__t9;
        G.spawnT = 1e9;
        // her açıda bir düşman: ölen yerine 0,3 sn'de bir yenisi (sabit konum, RNG yok)
        if (s.k++ % 6 === 0) {
          const live = G.en.filter((e) => !e.dead && !e.boss).length;
          for (let i = live; i < s.angs.length; i++) {
            const a = (s.angs[i] * Math.PI) / 180,
              e = G.spawn('zombie', p.x + Math.cos(a) * s.R, p.y + Math.sin(a) * s.R * 0.8);
            e.maxhp *= 3;
            e.hp = e.maxhp;
            e.spd = 0;
          }
        }
        for (let i = 0; i < 3; i++) {
          p.hp = p.maxHp;
          p.vx = 0;
          p.vy = 0;
          G.step(1 / 60);
        }
        return {
          px: G.fx.filter((x) => x.k === 'px').map((x) => x.px),
          sparks: G.pxSparks.used,
          orbit: G.orbit.map((o) => o.px ?? o.f),
          pud: G.puddles.length,
        };
      });
      await pg.waitForTimeout(40);
      const cx = 960,
        cy = 540;
      await pg.screenshot({
        path: path.join(dir, `${name}-${String(f).padStart(2, '0')}.png`),
        clip: { x: cx - CROP.w / 2, y: cy - CROP.h / 2 - 20, width: CROP.w, height: CROP.h },
      });
      if (f === n >> 1) meta[hero].push({ name, ...info, mid: stat });
    }
    await ctx.close();
  }
}
writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
console.log(JSON.stringify(meta, null, 1));
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
