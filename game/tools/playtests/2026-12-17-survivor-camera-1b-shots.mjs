// Survivor 1b kamera (survivor-mode §13, docs/ux/2026-12-17-survivor-camera.md) önce/sonra kareleri: iPhone 390×844 ve
// 402×874 (DPR 3, dokunmatik), Survivor Mülakat Günü 09:00 + 11:30 kuşatma + ilk boss sahada; ayrıca Hikâye 09:00
// ("değişmedi" kanıtı: zoom ve görüş probe.json'da). Önce `npm run game:build`; "önce" için eski derlemenin klasörü
// (ör. survivor `camera: "classic"` ile derlenmiş kopya) DIST ile verilir. Sessiz (?test, --mute-audio, of_mute=1).
// Süre bütçesi yok: olay anına kadar sabit adımla simülasyon.
//   node game/tools/playtests/2026-12-17-survivor-camera-1b-shots.mjs <before|after> [klasör]   (DIST=<dist>, SEED=7)
//   → <klasör>/<before|after>-<390|402>-{0900,siege,boss,story}.png, <before|after>-probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TAG = process.argv[2];
if (TAG !== 'before' && TAG !== 'after') throw new Error('kullanım: <before|after> [klasör]');
const OUT = path.resolve(process.argv[3] || path.join(here, '../docs/generated/survivor-camera-1b'));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const SEED = +(process.env.SEED || 7);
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
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const phone = (w, h) => ({
  viewport: { width: w, height: h },
  deviceScaleFactor: 3,
  hasTouch: true,
  isMobile: true,
});
const VIEWS = [
  ['390', phone(390, 844)],
  ['402', phone(402, 874)],
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = { dist: DIST, seed: SEED };
const errs = [];

/** Koşulu sağlanana dek sabit adımla simüle et; kahraman ayakta tutulur, terfi kartı ilk seçenek. */
const stepUntil = (pg, cond) =>
  pg.evaluate((cond) => {
    const G = window.__ofis.scene.getScene('Game'),
      ok = new Function('G', `return (${cond});`);
    for (let f = 0; f < 80000 && !G.over; f++) {
      if (ok(G)) break;
      if (!G.revealing)
        G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
      G.step(1 / 20);
      if (G.p.hp < G.p.maxHp * 0.5) G.p.hp = G.p.maxHp;
      if (G.choosing) G.choose(G.options[0]);
    }
    G.joy = null;
    return { t: +G.t.toFixed(1), rt: +G.rt.toFixed(1), en: G.en.length, over: !!G.over };
  }, cond);
/** kamera: zoom, görüş (dünya birimi), doğuş halkası kipi */
const cam = (pg) =>
  pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      c = G.cameras.main,
      v = G.view();
    return { zoom: c.zoom, viewW: +v.w.toFixed(1), viewH: +v.h.toFixed(1), edge: !!v.edge, cam: G.cfg.mode };
  });

async function open(name, ctxOpt, data) {
  const ctx = await b.newContext(ctxOpt);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(180000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&iv=1`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate((d) => window.__ofis.scene.getScene('Title').scene.start('Game', d), data);
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    null,
    { timeout: 20000 },
  );
  return { ctx, pg };
}

for (const [name, ctxOpt] of VIEWS) {
  const p = (probe[name] = {});
  const shot = async (pg, k) => {
    await pg.waitForTimeout(200);
    await pg.screenshot({ path: path.join(OUT, `${TAG}-${name}-${k}.png`) });
  };
  // Survivor Mülakat Günü
  {
    const { ctx, pg } = await open(name, ctxOpt, { persona: 'pinar', seed: SEED, manual: true, iv: true });
    // manual kipte boss giriş kartı gerçek saatle oynar, dünya adımları anlık. Simülasyon kilidi bıraktıktan sonra
    // kart açık kalırsa (dokunuş bekler) bir dokunuşla kapat: kare sahayı göstersin
    const noCard = async () => {
      const gone = () => pg.evaluate(() => !window.__ofis.scene.getScene('UI').intro?.active);
      for (let k = 0; k < 40 && !(await gone()); k++) {
        await pg.waitForTimeout(250);
        if (k >= 12 && k % 4 === 0)
          await pg.touchscreen.tap(ctxOpt.viewport.width / 2, ctxOpt.viewport.height / 2);
      }
      if (!(await gone())) throw new Error(`${name}: boss giriş kartı kapanmadı`);
    };
    await pg.waitForTimeout(300);
    await pg.evaluate(() => (window.__ofis.scene.getScene('Game').iv.card = 0));
    // 09:00: kart kapandıktan 3 gerçek sn sonra
    p.s0900 = await stepUntil(pg, 'G.rt >= 3');
    p.cam = await cam(pg);
    await shot(pg, '0900');
    // 11:30 kuşatma: olaydan 1 gerçek sn sonra (halka içeri yürür)
    p.siege = await stepUntil(pg, "G.iv.log.some((l) => l.id === 'i2')");
    await stepUntil(pg, `G.rt >= ${p.siege.rt + 1}`);
    await noCard();
    await shot(pg, 'siege');
    // ilk boss ekranda (giriş kartı kapandıktan sonra)
    p.boss = await stepUntil(
      pg,
      'G.bosses.some((e) => !e.dead && !e.seg && !G.revealing && G.onScreen(e, -24))',
    );
    await noCard();
    p.bossType = await pg.evaluate(
      () => window.__ofis.scene.getScene('Game').bosses.find((e) => !e.dead)?.type,
    );
    await shot(pg, 'boss');
    await ctx.close();
  }
  // Hikâye (classic: önce ve sonra aynı kamera)
  {
    const cfg = {
      mode: 'story',
      persona: 'pinar',
      seed: SEED,
      day: 2,
      tea: null,
      daily: null,
      ride: null,
      debug: { manual: true, ultiFull: false, bmod: null, ptlog: false },
    };
    const { ctx, pg } = await open(name, ctxOpt, cfg);
    p.story = await stepUntil(pg, 'G.rt >= 3');
    p.storyCam = await cam(pg);
    await shot(pg, 'story');
    await ctx.close();
  }
}
await b.close();
stop();
writeFileSync(path.join(OUT, `${TAG}-probe.json`), JSON.stringify({ probe, errs }, null, 2));
console.log(JSON.stringify({ probe, errs }, null, 1));
if (errs.length) process.exit(1);
