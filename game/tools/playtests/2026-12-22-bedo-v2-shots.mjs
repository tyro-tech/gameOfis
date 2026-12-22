// BEDO AI v2 (Cenk 2026-12-22) sahada: aynı tohum, aynı an, 390 genişlik (DPR 3, dokunmatik), Survivor kamerası.
// Boss kahramanın sağ üstünde durur; istenen saldırı kurulur, `at` ms'ye kadar simüle edilir, kare alınır.
// `buildBedo` / `poseBedo` oyuna bağlandıktan sonra çalışır (art/bedo-art.ts).
//   node game/tools/playtests/2026-12-22-bedo-v2-shots.mjs [klasör]   (DIST=<dist>, TAG=after, ONLY=laser)
//   → <klasör>/<TAG>-<ad>.png, ölçüm konsola. Sessiz (?test, --mute-audio, of_mute=1). Önce `npm run game:build`.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/bedo-v2'));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const TAG = process.env.TAG || 'after';
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
/** ad, saldırı (yoksa yürüyüş), saldırı kurulunca geçen ms */
const SHOTS = [
  { id: 'walk', at: 400 },
  { id: 'lead', atk: 'lead', at: 650 },
  { id: 'prompts', atk: 'prompts', at: 350 },
  { id: 'minions', atk: 'minions', at: 600 },
  { id: 'laser-tell', atk: 'laser', at: 600 },
  { id: 'laser', atk: 'laser', at: 1000 },
  { id: 'ring', atk: 'ring', at: 640, rage: true },
  { id: 'rage-walk', at: 400, rage: true },
].filter((s) => !process.env.ONLY || process.env.ONLY.split(',').includes(s.id));

const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--outDir', DIST], {
  cwd: here,
});
const stop = () => server.exitCode === null && server.kill();
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
for (const S of SHOTS) {
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(60000);
  pg.on('pageerror', (e) => errs.push(`${S.id} PAGE ${e.message}`));
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&ocak=0&seed=7`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0);
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
  await pg.waitForTimeout(500);
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(400);
  const r = await pg.evaluate(async ({ atk, at, rage }) => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI'),
      p = G.p;
    G.spawnT = 1e9;
    G.w = {};
    for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
    G.step(1 / 60);
    G.runEvent({ t: G.t, do: 'boss', type: 'bedo', time: '00:00', quote: '' });
    U.intro?.destroy();
    U.intro = undefined;
    G.holdForReveal(false);
    G.slowmo = 0;
    const bo = G.bosses.find((e) => e.type === 'bedo' && !e.dead);
    // her adımdan sonra bir çizim karesi: poz çizimde seçilir, saldırı bitince toparlanma da oradan sürer
    let armed = false;
    const tick = async (n) => {
      for (let i = 0; i < n; i++) {
        bo.x = p.x + 62;
        bo.y = p.y - 34;
        bo.face = -1;
        bo.kbx = bo.kby = 0;
        p.hp = p.maxHp;
        for (const k of Object.keys(bo.atk.t)) if (k !== atk || !armed) bo.atk.t[k] = 99;
        G.step(1 / 60);
        await new Promise((res) => requestAnimationFrame(res));
      }
    };
    for (const d of ['lead', 'laser', 'prompts', 'ring', 'minions']) bo.atk.t[d] = 99;
    if (rage) bo.angry = bo.rageOn = true;
    await tick(120);
    for (const e of [...G.en]) if (!e.dead && e !== bo) G.kill(e, true);
    G.bubbles = [];
    await tick(40);
    if (atk) {
      // sayaçlı saldırı: uyarı süresinden başlat; lazer: hemen
      armed = true;
      const T = { lead: 0.6, prompts: 0.6, ring: 0.6, minions: 0.8 }[atk];
      bo.atk.t[atk] = T ?? 0;
    }
    await tick(Math.round((at / 1000) * 60));
    return {
      frame: bo.spr.frame.name,
      anim: bo.spr.anims.currentAnim?.key,
      zoom: G.cameras.main.zoom,
      up: G.fxUp,
    };
  }, S);
  await pg.waitForTimeout(900); // kamera yerleşsin (dünya donuk: elle adımlı kip)
  await pg.screenshot({ path: path.join(OUT, `${TAG}-${S.id}.png`) });
  console.log(`${S.id}: ${JSON.stringify(r)}`);
  await ctx.close();
}
await b.close();
stop();
console.log(`kareler: ${OUT} · hata ${errs.length}`, errs.slice(0, 3));
