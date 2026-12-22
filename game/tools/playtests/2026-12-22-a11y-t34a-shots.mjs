#!/usr/bin/env node
// T34A okunurluk kareleri (yazı tabanı 12 px, HUD Büyük yazı, Balon süresi ayarı). Ses yok: ?test, of_mute=1,
// --mute-audio; kendi vite dev sunucusu (kendi PID'i kapanır). Sahne: Hikâye, tohum 7, 10:30 civarı, kahraman + boss
// (Hayro Şef) + iki düşman, dört balon (repoda var olan deneme satırları, 2026-12-03-boss-label-shots.mjs).
// Kareler: <out>/<ad>.png (varsayılan docs/generated/a11y-t34a/, gitignore).
// Çalıştırma (repo kökünden):
//   node game/tools/playtests/2026-12-22-a11y-t34a-shots.mjs            # after-* kareleri
//   node game/tools/playtests/2026-12-22-a11y-t34a-shots.mjs --game <eski game/> --tag before --only 390-hud
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : null;
};
const gameDir = path.resolve(arg('--game') ?? path.resolve(here, '../..'));
const repoRoot = path.resolve(here, '../../..');
const TAG = arg('--tag') ?? 'after';
const ONLY = arg('--only');
const OUT = path.resolve(arg('--out') ?? path.join(repoRoot, 'docs/generated/a11y-t34a'));
mkdirSync(OUT, { recursive: true });

const SHOTS = [
  { name: '390-hud', w: 390, h: 844, dpr: 3, touch: true, big: false },
  { name: '390-hud-big', w: 390, h: 844, dpr: 3, touch: true, big: true },
  { name: '320-hud', w: 320, h: 568, dpr: 2, touch: true, big: false },
  { name: '320-hud-big', w: 320, h: 568, dpr: 2, touch: true, big: true },
  { name: 'ipad-hud', w: 820, h: 1180, dpr: 2, touch: true, big: false },
  { name: 'ipad-hud-big', w: 820, h: 1180, dpr: 2, touch: true, big: true },
  { name: 'pc-hud', w: 1440, h: 900, dpr: 1, touch: false, big: false },
  { name: 'pc-hud-big', w: 1440, h: 900, dpr: 1, touch: false, big: true },
  { name: '390-settings', w: 390, h: 844, dpr: 3, touch: true, big: false, settings: true },
  { name: '320-settings-big', w: 320, h: 568, dpr: 2, touch: true, big: true, settings: true },
].filter((s) => !ONLY || ONLY.split(',').includes(s.name));

const port = await new Promise((res) => {
  const s = net.createServer().listen(0, () => {
    const p = s.address().port;
    s.close(() => res(p));
  });
});
const vp = spawn(
  process.execPath,
  [path.join(repoRoot, 'node_modules/vite/bin/vite.js'), '--port', String(port), '--strictPort'],
  { cwd: gameDir },
);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite başlamadı')), 30000);
  vp.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(to), res()));
});

const b = await chromium.launch({ args: ['--mute-audio'] });
const report = {};
try {
  for (const S of SHOTS) {
    const ctx = await b.newContext({
      viewport: { width: S.w, height: S.h },
      deviceScaleFactor: S.dpr,
      hasTouch: S.touch,
      isMobile: S.touch && S.w < 600,
    });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => console.error('PAGE', S.name, e.message));
    await pg.goto(`http://localhost:${port}/?test&modes=0`);
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
    await pg.evaluate((big) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      localStorage.setItem('of_bigtext', big ? '1' : '0');
      localStorage.setItem(
        'of_save_phaser_v1',
        JSON.stringify({ seenTut: true, seenProlog: true, day: 2, gold: 640, runs: 5, wins: 3 }),
      );
    }, S.big);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 60000 });
    await pg.waitForTimeout(800);
    if (S.settings) {
      // Başlık Ayarlar paneli, Erişim sekmesi
      await pg.evaluate(async () => {
        const T = window.__ofis.scene.getScene('Title');
        const { titleSettings } = await import('/src/ui/title-settings.ts');
        const cam = T.cameras.main;
        titleSettings(T, cam.width / cam.zoom, cam.height / cam.zoom, () => 'pinar');
      });
      await pg.waitForTimeout(300);
      const at = await pg.evaluate(() => {
        const T = window.__ofis.scene.getScene('Title'),
          cam = T.cameras.main,
          k = cam.zoom / window.devicePixelRatio;
        const all = [];
        const walk = (o) => {
          all.push(o);
          if (o.list) o.list.forEach(walk);
        };
        T.children.list.forEach(walk);
        const t = all.find((o) => o.type === 'Text' && o.text === 'Erişim');
        if (!t) return null;
        const r = t.getBounds();
        return { x: (r.centerX - cam.scrollX) * k, y: (r.centerY - cam.scrollY) * k };
      });
      if (at) {
        await pg.mouse.click(at.x, at.y);
        await pg.waitForTimeout(300);
      }
    } else {
      await pg.evaluate(() =>
        window.__ofis.scene
          .getScene('Title')
          .scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
      );
      await pg.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 60000 });
      await pg.waitForTimeout(500);
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game');
        G.t = 150;
        for (let i = 0; i < 60; i++) G.step(1 / 60);
        const p = G.p;
        const e = G.spawn('kuyruk', p.x + 60, p.y - 10);
        const z1 = G.spawn('zombie', p.x + 110, p.y + 40),
          z2 = G.spawn('zombie', p.x - 80, p.y + 50);
        for (let i = 0; i < 4; i++) G.step(1 / 60);
        e.x = p.x + 60;
        e.y = p.y - 10;
        G.say(p, 'Bu toplantı mail olabilirdi.', 4, 'hero');
        G.say(e, 'Aslında bu benim fikrimdi.', 4, 'boss');
        G.say(z1, 'Görev tamamlandı. Sizinki de.', 4, 'enemy');
        G.say(z2, 'Ben sadece biraz parlattım.', 4, 'enemy');
        for (let i = 0; i < 90; i++) G.step(1 / 60);
      });
      await pg.waitForTimeout(1500);
    }
    // ölçüm: görünür yazıların en küçük boyu (CSS px) ve üst üste binen HUD yazıları
    report[S.name] = await pg.evaluate(
      (sceneKey) => {
        const U = window.__ofis.scene.getScene(sceneKey);
        const k = U.cameras.main.zoom / window.devicePixelRatio; // mantıksal → CSS
        const all = [];
        const walk = (o, vis) => {
          const v = vis && o.visible !== false && (o.alpha ?? 1) > 0.05;
          if (o.type === 'Text' && v && o.text.trim()) all.push(o);
          if (o.list) o.list.forEach((c) => walk(c, v));
        };
        U.children.list.forEach((o) => walk(o, true));
        const rows = all.map((t) => {
          const r = t.getBounds();
          return { s: t.text.slice(0, 24), px: parseFloat(t.style.fontSize) * k * (t.scaleY ?? 1), r };
        });
        const min = rows.reduce((m, r) => Math.min(m, r.px), 99);
        const small = rows.filter((r) => r.px < 11.95).map((r) => `${r.s}:${r.px.toFixed(1)}`);
        const W = U.cameras.main.width / U.cameras.main.zoom;
        const off = rows.filter((r) => r.r.x < -1 || r.r.right > W + 1).map((r) => r.s);
        const ov = [];
        for (let i = 0; i < rows.length; i++)
          for (let j = i + 1; j < rows.length; j++) {
            const a = rows[i].r,
              c = rows[j].r,
              ix = Math.min(a.right, c.right) - Math.max(a.x, c.x),
              iy = Math.min(a.bottom, c.bottom) - Math.max(a.y, c.y);
            if (ix > 2 && iy > 2) ov.push(`${rows[i].s} × ${rows[j].s}`);
          }
        return { n: rows.length, min: +min.toFixed(1), small, off, overlap: ov.slice(0, 12) };
      },
      S.settings ? 'Title' : 'UI',
    );
    await pg.screenshot({ path: path.join(OUT, `${TAG}-${S.name}.png`) });
    console.log(S.name, JSON.stringify(report[S.name]));
    await ctx.close();
  }
} finally {
  await b.close();
  vp.kill();
}
