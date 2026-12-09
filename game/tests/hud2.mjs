#!/usr/bin/env node
// F5D HUD v2 headless testi. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// - Bayrak KAPALI (`?test&hud2=0`; F5F'den beri veride açık): HUD bugünkü (telefon ve 960×540 şerit), boss çubuğu yok.
// - Bayrak AÇIK (varsayılan `?test`): boss'lu bir an (Hayro Şef, %60 can): üst orta boss çubuğu görünür ve düzendeki yerinde,
//   HUD alt %30'a (başparmak bölgesi) girmez, ulti sol alt köşede (F5L), çapı sınırda (F5P); boss devrilince çubuk gizlenir.
// Kareler: node game/tests/hud2.mjs --shots <klasör> → f5d-{once,sonra}-{phone,pc}-boss.png
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const si = process.argv.indexOf('--shots');
const SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const PORT =
  +process.env.OFIS_PORT ||
  (await new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  }));
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
  server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
});

const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const errs = [];
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const b = await chromium.launch({ args: ['--mute-audio'] });
const VIEWS = [
  ['phone', { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }],
  ['pc', { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }],
];

try {
  for (const [name, vp] of VIEWS)
    for (const on of [false, true]) {
      const tag = `${name} ${on ? 'hud2' : 'kapalı'}`;
      const ctx = await b.newContext(vp);
      const pg = await ctx.newPage();
      pg.setDefaultTimeout(60000);
      pg.setDefaultNavigationTimeout(120000);
      pg.on('pageerror', (e) => errs.push(`${tag} PAGE ${e.message}`));
      pg.on('console', (m) => m.type() === 'error' && errs.push(`${tag} CONSOLE ${m.text()}`));
      // F5F: HUD v2 veride açık (açık = varsayılan); mod menüsü atlanır, Personel Dosyası'ndan girilir
      await pg.goto(`http://localhost:${PORT}/?test&modes=0${on ? '' : '&hud2=0'}`);
      await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, {
        timeout: 30000,
      });
      await pg.evaluate((sv) => {
        localStorage.clear();
        localStorage.setItem('of_mute', '1');
        localStorage.setItem('of_ride', '0');
        localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
      }, SAVE);
      await pg.reload();
      await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
      await pg.evaluate(() =>
        window.__ofis.scene
          .getScene('Title')
          .scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
      );
      await pg.waitForFunction(
        () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
        null,
        { timeout: 20000 },
      );
      // boss'lu an: Hayro Şef oyuncunun sağ üstünde, %60 can; giriş kartı kapalı, kalabalık yok
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game'),
          U = window.__ofis.scene.getScene('UI'),
          p = G.p,
          dt = 1 / 60;
        G.t = 120;
        G.spawnT = 1e9;
        for (const e of G.en) G.kill(e, true);
        G.step(dt);
        G.runEvent({ t: G.t, do: 'boss', type: 'kuyruk', time: '00:00', quote: '' });
        U.intro?.destroy();
        U.intro = undefined;
        G.holdForReveal(false);
        G.slowmo = 0;
        const bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
        for (let i = 0; i < 40; i++) {
          bo.x = p.x + 70;
          bo.y = p.y - 50;
          G.step(dt);
          p.hp = p.maxHp;
        }
        bo.hp = Math.round(bo.maxhp * 0.6);
        if (G.ultiBar) G.ultiBar.v = 100;
        G.step(dt);
      });
      await pg.waitForTimeout(500);
      const pr = await pg.evaluate(() => {
        const L = window.__layout.current,
          U = window.__ofis.scene.getScene('UI'),
          G = window.__ofis.scene.getScene('Game'),
          bb = U.bossBar,
          ub = U.ubtn;
        return {
          W: L.W,
          H: L.H,
          kind: L.hud.kind,
          v2: L.hud.v2 ?? null,
          bar: bb ? { visible: bb.visible, rect: bb.rect } : null,
          ulti: ub ? { x: ub.x, y: ub.y, half: ub.half, vis: ub.c.visible, d: L.hud.ulti.d } : null,
          touch: L.input === 'touch',
          bosses: G.bosses.filter((e) => !e.dead && !e.seg).length,
          // F5F: baş üstü ad/can plakası (UIScene.drawBossUi); v2'de büyük çubukla çift olmasın diye çizilmez
          plate: [...U.bossUi.values()].some((u) => u.name.visible),
        };
      });
      ok(pr.bosses === 1, `${tag}: boss ayakta`);
      if (!on) {
        ok(pr.kind === 'strip' && !pr.v2, `${tag}: HUD bugünkü şerit (${pr.kind})`);
        ok(!pr.bar, `${tag}: boss çubuğu yok`);
        ok(pr.plate, `${tag}: baş üstü ad/can plakası görünür`);
      } else {
        const v = pr.v2;
        ok(pr.kind === 'corners' && !!v, `${tag}: HUD v2 köşe düzeni`);
        ok(!!pr.bar?.visible, `${tag}: boss çubuğu görünür`);
        ok(!pr.plate, `${tag}: baş üstü ad/can plakası yok (çubukla çift olmaz)`);
        ok(
          !!pr.bar && JSON.stringify(pr.bar.rect) === JSON.stringify(v.boss),
          `${tag}: boss çubuğu düzendeki yerinde (${JSON.stringify(v?.boss)})`,
        );
        ok(
          !!v && v.boss.x < pr.W / 2 && v.boss.x + v.boss.w > pr.W / 2 && v.boss.y < pr.H * 0.3,
          `${tag}: boss çubuğu üst ortada`,
        );
        ok(
          !!pr.ulti && pr.ulti.y > v.thumb.y && pr.ulti.y + pr.ulti.half <= pr.H && pr.ulti.x < pr.W / 4,
          `${tag}: ulti sol alt köşe (F5L; alt ${pr.ulti && pr.ulti.y + pr.ulti.half} ≤ ${pr.H})`,
        );
        // F5P (Cenk 2026-12-09 "ulti solda kocaman olmamalı"): PC farede Ø52–60, telefon Ø60–64; dokunma ≥ 48
        const [lo, hi] = pr.touch ? [60, 64] : [52, 60];
        ok(
          !!pr.ulti && pr.ulti.d >= lo && pr.ulti.d <= hi && 2 * pr.ulti.half >= 48,
          `${tag}: ulti Ø${pr.ulti?.d} (${lo}–${hi}), dokunma ${pr.ulti && 2 * pr.ulti.half}`,
        );
      }
      if (SHOTS)
        await pg.screenshot({ path: path.join(SHOTS, `f5d-${on ? 'sonra' : 'once'}-${name}-boss.png`) });
      if (on) {
        // boss devrilince çubuk gizlenir
        await pg.evaluate(() => {
          const G = window.__ofis.scene.getScene('Game');
          for (const e of G.bosses) if (!e.dead) G.kill(e, true);
          G.step(1 / 60);
        });
        await pg.waitForTimeout(300);
        const vis = await pg.evaluate(() => window.__ofis.scene.getScene('UI').bossBar?.visible);
        ok(vis === false, `${tag}: boss devrilince çubuk gizli`);
      }
      await ctx.close();
    }
} finally {
  await b.close();
  server.kill();
}
ok(errs.length === 0, `sayfa hatası yok ${errs.length ? JSON.stringify(errs.slice(0, 5)) : ''}`);
console.log(fails.length ? `\nHUD2 FAIL (${fails.length})` : '\nHUD2 OK');
process.exit(fails.length ? 1 : 0);
