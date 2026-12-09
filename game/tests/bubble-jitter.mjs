#!/usr/bin/env node
// Balon titremesi testi (kart H2, Cenk 2026-12-08: "yürürken konuşma baloncukları titremesin"). Önce: npm run
// game:build. Sessiz (?test, --mute-audio, of_mute=1). `manual: true`: her Phaser karesinde tam bir step(1/60),
// oyundaki gibi GameScene'in kendi güncellemesinde (`preupdate`; Phaser sahneleri ters sırayla günceller, UI önce);
// "120 Hz" bölümünde iki karede bir adım. Çizimden sonra (`postrender`) balon yazısının ekran konumu ile sahibinin
// sprite'ının ekran konumu arasındaki fark kaydedilir. Kahraman yürür (hızlı + yavaş, iki yön), bir düşman kameraya
// göre salınır. Ölçü "titreme" = farkın kareden kareye değişimi (cihaz pikseli); balon sahibine kilitliyse 0. Kare
// sayısına bağlı, duvar saatine değil (yavaş makinede yalnız daha uzun sürer).
// OFIS_FRAMES=<klasör>: kahramanın çevresinden kare kare PNG (klip için; OFIS_FRAMES_N kare), OFIS_VIEW: tek görünüm,
// OFIS_JSON=<dosya>: ham ölçüm.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const PORT =
  +process.env.OFIS_PORT ||
  (await new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  }));
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
const stop = () => server.kill('SIGTERM');
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 30000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(PORT))) {
      clearTimeout(to);
      res();
    }
  });
  server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
});

const FRAMES = process.env.OFIS_FRAMES || '';
const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const errs = [];
const HERO = 'Bu toplantı mail olabilirdi aslında',
  ENEMY = 'Dakikan var mı abi',
  // kare planı: [kare, sağ/sol, aşağı/yukarı, hız çarpanı, kaç karede bir adım] (yavaş yürüyüş: alt-piksel adım en
  // çok titretir; 2 = 120 Hz ekran, adımsız kareler)
  PLAN = [
    [90, 1, 1, 1, 1],
    [90, -1, 0, 0.37, 1],
    [90, 0, -1, 0.6, 1],
    [90, 1, -1, 1, 2],
  ],
  SKIP = 12; // balonun açılış zıplaması (popOffset 0,1 sn) ölçüme girmesin
const VIEWS = [
  // ad, en, boy, DPR, dokunmatik
  ['phone402', 402, 874, 3, true],
  ['pc1920', 1920, 1080, 1, false],
].filter((v) => !process.env.OFIS_VIEW || v[0] === process.env.OFIS_VIEW);
const b = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const out = {};
try {
  for (const [name, w, h, dsf, touch] of VIEWS) {
    const ctx = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: dsf,
      hasTouch: touch,
      isMobile: touch,
    });
    const pg = await ctx.newPage();
    pg.setDefaultTimeout(120000);
    pg.setDefaultNavigationTimeout(120000);
    pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
    pg.on('console', (m) => {
      if (m.type() === 'error') errs.push(`${name} ${m.text()}`);
    });
    const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 2, wins: 2 };
    await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 11, manual: true }),
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    );
    // kurulum: sahne boş, kahraman ve düşman konuşuyor; kareyi test sürer
    await pg.evaluate(
      ({ HERO, ENEMY, PLAN, frames }) => {
        const game = window.__ofis,
          G = game.scene.getScene('Game'),
          U = game.scene.getScene('UI'),
          p = G.p;
        G.t = 20;
        for (const e of G.en) e.dead = true;
        G.step(1 / 60);
        const z = G.spawn('zombie', p.x, p.y + 100);
        G.bubbles.length = 0;
        G.say(p, HERO, 999, 'hero');
        G.say(z, ENEMY, 999, 'enemy');
        // yalnız bu iki balon (oyunun kendi lafları/kahraman tepkileri ölçümü bozmasın)
        const mine = G.bubbles.filter((b) => b.text === HERO || b.text === ENEMY);
        const plan = PLAN.flatMap(([n, dx, dy, k, ev]) =>
          Array.from({ length: n }, (_, i) => [dx, dy, k, i % ev === 0]),
        );
        const spd0 = p.spd,
          K = G.keys,
          st = { f: 0, rec: [], plan, budget: frames ? 0 : Infinity, done: false };
        window.__jit = st;
        const box = (txt, spr) => {
          const t = U.bubbleTexts.find(
            (o) => o.visible && o.text && txt.startsWith(o.text.replace(/\n/g, ' ')),
          );
          if (!t || !spr?.active) return null;
          const cam = G.cameras.main,
            wv = cam.worldView,
            zd = cam.zoom,
            k = U.cameras.main.zoom,
            r3 = (v) => Math.round(v * 1000) / 1000;
          // balon yazısı (cihaz px) − sahibinin sprite'ı (cihaz px, köşe yuvarlaması gibi)
          return {
            dx: r3(t.x * k - Math.round((spr.x - wv.x) * zd)),
            dy: r3(t.y * k - Math.round((spr.y - wv.y) * zd)),
          };
        };
        G.events.on('preupdate', () => {
          if (st.done || st.budget <= 0) return;
          const s = st.plan[st.f];
          if (!s) {
            st.done = true;
            K.RIGHT.isDown = K.LEFT.isDown = K.UP.isDown = K.DOWN.isDown = false;
            return;
          }
          const [dx, dy, k, go] = s;
          K.RIGHT.isDown = dx > 0;
          K.LEFT.isDown = dx < 0;
          K.DOWN.isDown = dy > 0;
          K.UP.isDown = dy < 0;
          p.spd = spd0 * k;
          p.hp = p.maxHp;
          G.spawnT = 1e9;
          G.bubbleT = 1e9;
          if (go) G.step(1 / 60);
          // düşman kameraya göre salınır (kahramanla yürür, üstüne yatay gidip gelir): ekranda alt-piksel kayma
          z.hp = z.maxhp = 1e9;
          if (go) z.x = p.x + 14 * Math.sin(st.f / 17);
          if (go) z.y = p.y + 100;
          G.bubbles = [...mine];
          st.f++;
          st.budget--;
          st.stepped = true;
        });
        game.events.on('postrender', () => {
          if (!st.stepped) return;
          st.stepped = false;
          st.rec.push({ f: st.f, hero: box(HERO, G.ps), enemy: box(ENEMY, z.spr) });
        });
      },
      { HERO, ENEMY, PLAN, frames: !!FRAMES },
    );
    if (FRAMES) {
      // klip: kare kare (her kare tam bir step), kahramanın çevresi
      const dir = path.join(FRAMES, name);
      mkdirSync(dir, { recursive: true });
      const cap = +process.env.OFIS_FRAMES_N || Infinity;
      for (let i = 0; i < cap; i++) {
        const done = await pg.evaluate(() => window.__jit.done);
        if (done) break;
        await pg.evaluate(() => (window.__jit.budget = 1));
        await pg.waitForFunction(() => window.__jit.budget === 0 || window.__jit.done);
        await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const cw = Math.min(w, 240),
          ch = Math.min(h, 300);
        await pg.screenshot({
          path: path.join(dir, `f${String(i).padStart(4, '0')}.png`),
          clip: { x: Math.round((w - cw) / 2), y: Math.round(h / 2 - ch * 0.45), width: cw, height: ch },
        });
      }
    } else await pg.waitForFunction(() => window.__jit.done);
    const rec = await pg.evaluate(() => window.__jit.rec);
    const jit = (key) => {
      let max = 0,
        n = 0,
        seen = 0,
        prev = null;
      for (const r of rec.slice(SKIP)) {
        const v = r[key];
        if (!v) {
          prev = null;
          continue;
        }
        seen++;
        if (prev) {
          const d = Math.max(Math.abs(v.dx - prev.dx), Math.abs(v.dy - prev.dy));
          if (d > 0) n++;
          max = Math.max(max, d);
        }
        prev = v;
      }
      return { max, moves: n, seen };
    };
    const H = jit('hero'),
      E = jit('enemy');
    out[name] = { hero: H, enemy: E, rec };
    console.log(`     ${name}: kahraman ${JSON.stringify(H)} · düşman ${JSON.stringify(E)}`);
    ok(H.seen > 200, `${name}: kahraman balonu yürürken görünür kaldı (${H.seen} kare)`);
    ok(
      H.max === 0,
      `${name}: kahraman balonu sahibine kilitli (titreme en çok ${H.max} cihaz px, ${H.moves} kare)`,
    );
    ok(E.seen > 200, `${name}: düşman balonu görünür kaldı (${E.seen} kare)`);
    ok(
      E.max === 0,
      `${name}: düşman balonu sahibine kilitli (titreme en çok ${E.max} cihaz px, ${E.moves} kare)`,
    );
    await ctx.close();
  }
} finally {
  await b.close();
  stop();
}
if (process.env.OFIS_JSON) writeFileSync(process.env.OFIS_JSON, JSON.stringify(out));
console.log('ERR', JSON.stringify(errs));
process.exit(fails.length || errs.length ? 1 : 0);
