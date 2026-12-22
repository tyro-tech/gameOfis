// Boss giriş sahnesi (Cenk 2026-12-22, pilot Mute Bey) kareleri: kart sanal saatle adım adım yürütülür, her adımda kare.
//   DIST=<dist> node game/tools/playtests/2026-12-22-boss-entrance-shots.mjs <klasör> [durum]
//   durum: phone (390×844) · small (320×568) · pc (1280×720) · hd (1920×1080); sonek -short, -calm (hareketi azalt)
//   STEP=40 (ms/kare), AT=300,620,vs (yalnız bu anlar, 20'nin katı; `vs` = damgadan sonra), DSF=3, PERSONA=pinar, BOSS=can,gm (liste: her boss kendi klasörüne),
//   SAHA=1 (Sizi Ararız sahada + kart açıkken final sayacı donuk mu),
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
const AT0 = process.env.AT?.split(',');
const PERSONA = process.env.PERSONA || 'pinar';
const BOSSES = (process.env.BOSS || 'mute').split(',');
const SKIP = Number(process.env.SKIP || 0);
const SIZE = { phone: [390, 844], small: [320, 568], pc: [1280, 720], hd: [1920, 1080] };
const data = (f) => JSON.parse(readFileSync(path.join(here, `src/data/${f}.json`), 'utf8')),
  BQ = data('bossq'),
  ED = data('ed'),
  quoteOf = (b) =>
    b === 'sizi' ? data('survivor').text.sizi.intro : b === 'mute' ? `"${BQ.mute.first}" ${BQ.mute.tip}` : '';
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
for (const BOSS of process.env.SAHA === 'only' ? [] : BOSSES)
  for (const name of CASES) {
    const [dev, ...mods] = name.split('-'),
      [w, h] = SIZE[dev],
      touch = w < h,
      dir = path.join(OUT, BOSSES.length > 1 ? BOSS : '', name);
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
        window.__ofis.scene
          .getScene('Title')
          .scene.start('Game', { persona, seed: 7, manual: true, iv: true }),
      PERSONA,
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    );
    await pg.waitForTimeout(400);
    const info = await pg.evaluate(
      ([short, quote, type, label]) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game'),
          U = g.scene.getScene('UI');
        g.loop.stop();
        window.__vt = Date.now();
        window.__lt = g.loop.time;
        const t0 = performance.now();
        G.events.emit('bossintro', {
          type,
          name: label,
          time: '11:00',
          quote,
          short,
          fixed: type === 'sizi',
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
      [mods.includes('short'), quoteOf(BOSS), BOSS, ED[BOSS].name],
    );
    const end = info.plan.holdMs + info.plan.outMs + 60,
      // `vs`: damga çarptıktan sonra oturmuş VS karesi
      AT = AT0?.map((v) => (v === 'vs' ? Math.round((info.plan.stampAt + 500) / 20) * 20 : Number(v))),
      last = AT ? Math.max(...AT) : end,
      step = AT ? 20 : STEP;
    for (let t = step; t <= Math.min(end, last); t += step) {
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
      await pg.screenshot({
        path: path.join(dir, `${AT && AT0[AT.indexOf(t)] === 'vs' ? 'vs' : String(t).padStart(5, '0')}.png`),
      });
    }
    console.log(JSON.stringify({ boss: BOSS, name, build: info.build, holdMs: info.plan.holdMs }));
    await ctx.close();
  }
if (process.env.SAHA) {
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(60000);
  pg.on('pageerror', (e) => errs.push(`saha PAGE ${e.message}`));
  await pg.addInitScript(
    (s) => {
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      if (!localStorage.getItem('of_save_phaser_v1'))
        localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
    },
    { ...SAVE, iv: { runs: 3, done: 2, sizi: 0, best: 0 } },
  );
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&iv=1&seed=7`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
  const made = () =>
    pg.evaluate(() => window.__ofis.textures.getTextureKeys().filter((k) => k.startsWith('ent_')).length);
  console.log('SAHA açılışta üretilen giriş karesi:', await made());
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, iv: true }),
  );
  const ui = () => window.__ofis.scene.isActive('UI') && !!window.__ofis.scene.getScene('Game').iv;
  await pg.waitForFunction(ui, null, { timeout: 30000 }).catch(async (e) => {
    const on = await pg.evaluate(() =>
      window.__ofis.scene.getScenes(true).map((x) => [x.sys.settings.key, !!x.iv]),
    );
    throw new Error(`Mülakat açılmadı: ${JSON.stringify(on)} ${errs.join(' | ')} (${e.message})`);
  });
  // çizelge 17:55'te: kalan olaylar atılır, yalnız gün sonu; kareler ısınır, sonra 18:00
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.iv.card = 0;
    for (const _ of G.timeline.due(899)) void _;
    G.t = 860;
    G.p.maxHp = G.p.hp = 1e9;
  });
  await pg.waitForFunction(
    () => window.__ofis.textures.getTextureKeys().filter((k) => k.startsWith('ent_sizi')).length >= 18,
  );
  console.log('SAHA 18:00 öncesi ısınan kare:', await made());
  await pg.evaluate(() => (window.__ofis.scene.getScene('Game').t = 899.8));
  await pg.waitForFunction(() => window.__ofis.scene.getScene('UI').intro?.active);
  const F = () =>
    pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        c = window.__ofis.scene.getScene('UI').intro;
      return { ...G.iv.finale, rt: G.rt, open: !!c?.active, short: c?.getData('short') };
    });
  const f0 = await F();
  await pg.waitForTimeout(1200);
  const f1 = await F();
  console.log('SAHA kart açıkken', JSON.stringify(f0), JSON.stringify(f1));
  if (f1.open && (f1.T !== f0.T || f1.clear !== f0.clear || f1.sayT !== f0.sayT || f1.rt !== f0.rt))
    errs.push('final sayacı kart açıkken işledi');
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Game').iv.sizi.length > 0);
  // üç poz yan yana: yürüyüş, yakında uzanma, geri itilme
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.manual = true;
    const s = G.iv.sizi[0],
      put = (e, x, y, stun) => {
        Object.assign(e, { x: G.p.x + x, y: G.p.y + y, stun, face: x > 0 ? -1 : 1 });
        e.spr.setVisible(true);
      };
    const a = G.spawn('sizi', 0, 0),
      c = G.spawn('sizi', 0, 0);
    a.sizi = c.sizi = true;
    put(s, 45, 6, 0);
    put(a, -20, -110, 0);
    put(c, -48, 40, 1);
  });
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: path.join(OUT, 'sizi-saha-390.png') });
  await ctx.close();
}
await b.close();
stop();
console.log('ERR', errs);
process.exit(errs.length ? 1 : 0);
