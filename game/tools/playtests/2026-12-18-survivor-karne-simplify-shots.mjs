// Mülakat karnesi sadeleştirme (docs/ux/survivor-karne-simple.md): önce/sonra kareleri, telefon DPR 3
// (390×844, 402×874, 375×667) + PC 1280×800. Ölüm (Deadline Koşucusu 10:07) + 18:00 kazanç + Ayrıntılar açık (sonra) / kart sonu (önce).
// Önce `npm run game:build` (ya da DIST=<vite çıktısı>); sessiz (?test, --mute-audio, of_mute=1). Süre bütçesi yok.
//   TAG=before|after [DIST=<klasör>] node game/tools/playtests/2026-12-18-survivor-karne-simplify-shots.mjs [klasör]
//   → <klasör>/<tag>-<görünüm>-{death,win,death-details,death-end}.png, <tag>-probe.json
// Ölüm karesi, karne E aracındakiyle aynı sentetik kadroyu kullanır (G.w = venti + ataş 3 + kartvizit 3): kare kıyası için.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/survivor-karne-simplify'));
const TAG = process.env.TAG || 'after';
mkdirSync(OUT, { recursive: true });
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const args = ['vite', 'preview', '--port', String(PORT), '--strictPort'];
if (process.env.DIST) args.push('--outDir', path.resolve(process.env.DIST));
const server = spawn('npx', args, { cwd: here, detached: true });
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {
    /* zaten kapalı */
  }
};
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 30000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 2,
  runs: 4,
  wins: 2,
  gold: 420,
  prefs: { mode: 'survivor', persona: 'pinar' },
};
const M = { deviceScaleFactor: 3, hasTouch: true, isMobile: true };
const VIEWS = [
  ['390x844', { viewport: { width: 390, height: 844 }, ...M }],
  ['402x874', { viewport: { width: 402, height: 874 }, ...M }],
  ['375x667', { viewport: { width: 375, height: 667 }, ...M }],
  ['pc1280x800', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }],
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = {};
const errs = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(vp) {
  const ctx = await b.newContext(vp);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  await pg.goto(`http://localhost:${PORT}/?test&iv=1&modes=0`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 60000 });
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  return { ctx, pg };
}
const play = (pg, win, killer) =>
  pg.evaluate(
    ([win, killer]) => {
      const G = window.__ofis.scene.getScene('Game');
      G.iv.card = 0;
      G.w = { venti: 1, atas: 3, kartvizit: 3 };
      G.recompute?.();
      for (let f = 0; f < 60 * 75; f++) {
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
      }
      G.p.hp = G.p.maxHp;
      // 75 sn'de açılan terfi kartı kapansın (gerçek oyunda kart açıkken ölüm olmaz; arkada kart gölgesi kalmasın)
      for (let k = 0; k < 4 && G.choosing; k++) G.choose(G.options[0]);
      if (win) {
        G.iv.done = true;
        G.t = G.timeline.q.find((e) => e.do === 'end')?.t ?? G.t;
      } else G.killer = killer;
      G.endInterview(win);
      return { t: +G.t.toFixed(1), killer: G.killer };
    },
    [win, killer],
  );
const readCard = (pg) =>
  pg.evaluate(() => {
    const U = window.__ofis.scene.getScene('UI'),
      texts = [];
    const walk = (o) => {
      if (o.type === 'Text' && o.visible && o.alpha > 0) texts.push(o.text);
      if (o.list) o.list.forEach(walk);
    };
    U.children.list.forEach(walk);
    const k = U.children.getByName('karne');
    return { texts, probe: k?.getData('probe') ?? null };
  });
const buttons = (pg) =>
  pg.evaluate(() => {
    const U = window.__ofis.scene.getScene('UI'),
      k = U.children.getByName('karne'),
      out = {};
    const find = (o) => {
      if (o.list) o.list.forEach(find);
    };
    find(k ?? { list: [] });
    const main = U.children.getByName('ivRetry');
    if (main) {
      const b = main.getBounds();
      out.retry = { y: b.y, bottom: b.bottom, h: b.height };
    }
    out.H = window.innerHeight;
    return out;
  });

for (const [view, vp] of VIEWS) {
  const p = (probe[view] = {});
  for (const [name, win, killer] of [
    ['death', false, 'dasher'],
    ['win', true, null],
  ]) {
    const { ctx, pg } = await open(vp);
    p[name] = await play(pg, win, killer);
    await sleep(2800);
    p[name].card = await readCard(pg);
    p[name].btn = await buttons(pg);
    await pg.screenshot({ path: path.join(OUT, `${TAG}-${view}-${name}.png`) });
    if (TAG === 'after') {
      await pg.evaluate(() =>
        window.__ofis.scene.getScene('UI').children.getByName('karne').getData('toggle')(),
      );
      await sleep(500);
      p[name].detailsTexts = (await readCard(pg)).texts;
      await pg.screenshot({ path: path.join(OUT, `${TAG}-${view}-${name}-details.png`) });
    } else {
      await pg.mouse.move(vp.viewport.width / 2, vp.viewport.height / 2);
      for (let i = 0; i < 12; i++) await pg.mouse.wheel(0, 400);
      await sleep(600);
      await pg.screenshot({ path: path.join(OUT, `${TAG}-${view}-${name}-end.png`) });
    }
    await ctx.close();
  }
}
await b.close();
stop();
writeFileSync(path.join(OUT, `${TAG}-probe.json`), JSON.stringify({ probe, errs }, null, 2));
console.log(JSON.stringify({ errs }, null, 1));
process.exit(errs.length ? 1 : 0);
