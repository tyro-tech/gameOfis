// Boss giriş sahnesi (Cenk 2026-12-22, pilot Mute Bey) kareleri: kart sanal saatle adım adım yürütülür, her adımda kare.
//   DIST=<dist> node game/tools/playtests/2026-12-22-boss-entrance-shots.mjs <klasör> [durum]
//   durum: phone (390×844) · small (320×568) · pc (1280×720) · hd (1920×1080); sonek -short, -calm (hareketi azalt)
//   STEP=40 (ms/kare), AT=300,620,900 (yalnız bu anlar), DSF=3, PERSONA=pinar, BOSS=can (girişi olmayan boss: eski kart),
//   SKIP=450 (o anda Enter: kart kapanıyor mu) → <klasör>/<durum>/<ms>.png, plan konsola.
// Sessiz: ?test, --mute-audio, of_mute=1. Önce `npm run game:build` (ya da DIST).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/boss-entrance-mute/frames'));
const CASES = (process.argv[3] || 'phone').split(',');
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const STEP = Number(process.env.STEP || 40);
const AT = process.env.AT?.split(',').map(Number);
const PERSONA = process.env.PERSONA || 'pinar';
const BOSS = process.env.BOSS || 'mute';
const SKIP = Number(process.env.SKIP || 0);
const SIZE = { phone: [390, 844], small: [320, 568], pc: [1280, 720], hd: [1920, 1080] };
const Q = JSON.parse(readFileSync(path.join(here, 'src/data/bossq.json'), 'utf8')).mute,
  QUOTE = BOSS === 'mute' ? `"${Q.first}" ${Q.tip}` : '';
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };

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
for (const name of CASES) {
  const [dev, ...mods] = name.split('-'),
    [w, h] = SIZE[dev],
    touch = w < h,
    dir = path.join(OUT, name);
  mkdirSync(dir, { recursive: true });
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: Number(process.env.DSF || (touch ? 3 : 1)),
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: mods.includes('calm') ? 'reduce' : 'no-preference',
  });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(60000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  // sanal saat: tween yöneticisi Date.now ile ilerler, adımlarken onu da biz yürütürüz
  await pg.addInitScript(() => {
    const real = Date.now.bind(Date);
    Date.now = () => window.__vt ?? real();
  });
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
  await pg.evaluate(
    (persona) =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona, seed: 7, manual: true, iv: true }),
    PERSONA,
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(400);
  const info = await pg.evaluate(
    ([short, quote, type]) => {
      const g = window.__ofis,
        G = g.scene.getScene('Game'),
        U = g.scene.getScene('UI');
      g.loop.stop();
      window.__vt = Date.now();
      window.__lt = g.loop.time;
      const t0 = performance.now();
      G.events.emit('bossintro', {
        type,
        name: type === 'mute' ? 'Mute Bey' : type,
        time: '11:00',
        quote,
        short,
      });
      const build = performance.now() - t0,
        p = U.intro.getData('plan');
      window.__step = (ms) => {
        window.__vt += ms;
        window.__lt += ms;
        g.step(window.__lt, ms);
      };
      window.__step(0);
      return { build: +build.toFixed(1), plan: p, bubs: U.intro.getData('line') };
    },
    [mods.includes('short'), QUOTE, BOSS],
  );
  const end = info.plan.holdMs + info.plan.outMs + 60,
    step = AT ? 10 : STEP;
  for (let t = step; t <= end; t += step) {
    await pg.evaluate((ms) => window.__step(ms), step);
    if (SKIP && t >= SKIP && t < SKIP + step) {
      await pg.keyboard.press('Enter');
      await pg.evaluate(() => {
        for (let i = 0; i < 40; i++) window.__step(16);
      });
      const open = await pg.evaluate(() => !!window.__ofis.scene.getScene('UI').intro?.active);
      console.log(name, `Enter ${t} ms → kart ${open ? 'AÇIK' : 'kapandı'}`);
      break;
    }
    if (AT && !AT.includes(t)) continue;
    await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await pg.screenshot({ path: path.join(dir, `${String(t).padStart(5, '0')}.png`) });
  }
  console.log(JSON.stringify({ name, ...info }));
  await ctx.close();
}
await b.close();
stop();
console.log('ERR', errs);
process.exit(errs.length ? 1 : 0);
