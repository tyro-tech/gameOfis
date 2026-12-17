// Survivor 2. aşama (survivor-mode.md §7.1–7.4) kareleri: Teklif Paketi (boş, kısmen dolu, tam dolu, iade onayı),
// şema 12 göç bandı, karne başarım bandı (1 ve 3+), Sicil Başarımlar sekmesi, El Kitabı kilitli öğe (Mekânlar +
// Personel). Telefon 402×874 (DPR 3, dokunmatik) ve PC 1280×720. Önce `npm run game:build`. Sessiz (?test,
// --mute-audio, of_mute=1). Süre bütçesi yok: karne için run sabit adımla simüle edilir.
//   node game/tools/playtests/2026-12-18-survivor-perks-shots.mjs [klasör]   → <klasör>/<phone|pc>-*.png, probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/survivor-perks'));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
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

const OFFER = JSON.parse(readFileSync(path.join(here, 'src/data/offer.json'), 'utf8'));
const base = { schema: 12, seenTut: true, seenProlog: true, seenOpening: true, day: 1, runs: 3, wins: 1 };
const prefs = { mode: 'survivor', persona: 'pinar' };
const ach = (done) => ({ keep: [], done, seen: done, open: [], c: {} });
const SAVES = {
  empty: { ...base, gold: 260, up: {}, prefs, offer: { paid: 0, off: [] }, ach: ach([]) },
  partial: {
    ...base,
    gold: 340,
    up: { sigorta: 2, yemek: 1, prim: 1 },
    prefs,
    offer: { paid: 296, off: [] },
    ach: ach(['a01', 'a04']),
  },
  full: {
    ...base,
    gold: 120,
    up: Object.fromEntries(Object.entries(OFFER.items).map(([id, it]) => [id, it.max])),
    prefs,
    offer: { paid: 9999, off: ['yol'] },
    ach: ach(['a01', 'a04', 'a14']),
  },
  migrate: JSON.parse(readFileSync(path.join(here, 'tests/fixtures/saves/v11-upg-owned.json'), 'utf8')),
  record: {
    ...base,
    gold: 80,
    up: {},
    prefs,
    offer: { paid: 0, off: [] },
    ach: {
      keep: [],
      done: ['a01', 'a02', 'a03'],
      seen: ['a01'],
      open: [],
      c: { noon: 2, boss: 1, kills1: 640 },
    },
    iv: { runs: 3, done: 0, sizi: 0, best: 0 },
  },
};

const PHONE = { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };
const PC = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 };
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const probe = {};

async function open(name, ctxOpt, sv, q) {
  const ctx = await b.newContext(ctxOpt);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(180000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
  await pg.goto(`http://localhost:${PORT}/?test&iv=1&seed=7${q}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, sv);
  await pg.reload();
  return { ctx, pg };
}
const tap = async (pg, touch, box, s) => {
  const x = (box.x + box.w / 2) * s,
    y = (box.y + box.h / 2) * s;
  if (touch) await pg.touchscreen.tap(x, y);
  else await pg.mouse.click(x, y);
};
const modes = (pg) =>
  pg.evaluate(() => ({ ...window.__ofis.scene.getScene('Modes').probe, s: window.__layout.current.s }));
const deskIs = (pg, o) =>
  pg.waitForFunction((o) => window.__ofis.scene.getScene('Modes')?.probe?.desk.open === o, o, {
    timeout: 60000,
  });
async function lobby(pg) {
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Modes'), null, { timeout: 30000 });
  await pg.waitForTimeout(600);
}
async function deskItem(pg, touch, id) {
  await pg.keyboard.press('h');
  await deskIs(pg, 'desk');
  await pg.waitForTimeout(300);
  const q = await modes(pg);
  const it = q.desk.items.find((i) => i.id === id);
  if (!it) throw new Error(`danışmada ${id} yok (${q.desk.items.map((i) => i.id)})`);
  await tap(pg, touch, it, q.s);
  return q;
}
const shot = async (pg, k) => {
  await pg.waitForTimeout(350);
  await pg.screenshot({ path: path.join(OUT, `${k}.png`) });
};

for (const [name, ctxOpt] of [
  ['phone', PHONE],
  ['pc', PC],
]) {
  const touch = !!ctxOpt.hasTouch,
    P = (probe[name] = {});
  // Teklif Paketi: boş, kısmen dolu (+ iade onayı), tam dolu, göç bandı
  for (const k of ['empty', 'partial', 'full', 'migrate']) {
    const { ctx, pg } = await open(name, ctxOpt, SAVES[k], '&modes');
    await lobby(pg);
    const q0 = await deskItem(pg, touch, 'offer');
    await deskIs(pg, 'offer');
    const q = await modes(pg);
    P[k] = { desk: q0.desk.items.map((i) => ({ id: i.id, w: i.w, h: i.h })), offer: q.desk.offer };
    await shot(pg, `${name}-offer-${k}`);
    if (k === 'partial') {
      await tap(pg, touch, q.desk.offer.refund, q.s);
      await pg.waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.desk.offer?.confirm, null, {
        timeout: 20000,
      });
      await shot(pg, `${name}-offer-confirm`);
    }
    await ctx.close();
  }
  // El Kitabı: Mekânlar sekmesi (kilitli "?" + ipucu) ve Personel (rejimde başarım ipucu)
  {
    const { ctx, pg } = await open(name, ctxOpt, SAVES.record, '&modes');
    await lobby(pg);
    await deskItem(pg, touch, 'handbook');
    await deskIs(pg, 'handbook');
    let q = await modes(pg);
    P.handbookTabs = q.desk.tabs;
    await shot(pg, `${name}-handbook-staff`);
    await tap(
      pg,
      touch,
      q.desk.tabs.find((t) => t.id === 'stages'),
      q.s,
    );
    await pg.waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.desk.tab === 'stages', null, {
      timeout: 20000,
    });
    q = await modes(pg);
    P.stages = q.desk.rows;
    await shot(pg, `${name}-handbook-stages`);
    await ctx.close();
  }
  // Sicil Başarımlar sekmesi (danışmadan)
  {
    const { ctx, pg } = await open(name, ctxOpt, SAVES.record, '&modes');
    await lobby(pg);
    await deskItem(pg, touch, 'ach');
    await pg.waitForFunction(() => window.__ofis.scene.isActive('Sicil'), null, { timeout: 60000 });
    await pg.waitForTimeout(500);
    await shot(pg, `${name}-sicil-ach`);
    await ctx.close();
  }
  // karne bandı: 1 (09:xx'te devrilme → a01) ve 3+ (12:00, boss devrildi → a01 a02 a03 …)
  for (const [k, cheat] of [
    ['karne-1', false],
    ['karne-3', true],
  ]) {
    const { ctx, pg } = await open(name, ctxOpt, { ...SAVES.empty, ach: ach([]), runs: 0 }, '&modes=0');
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
    await pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
      null,
      { timeout: 20000 },
    );
    await pg.waitForTimeout(300);
    const r = await pg.evaluate((cheat) => {
      const G = window.__ofis.scene.getScene('Game');
      if (G.iv) G.iv.card = 0;
      let killed = 0;
      for (let f = 0; f < 80000 && !G.over; f++) {
        if (!G.revealing)
          G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
        G.step(1 / 20);
        if (G.choosing) G.choose(G.options[0]);
        if (!cheat) {
          if (G.rt > 4 && !G.dying) G.damagePlayer(99999);
          continue;
        }
        // iki boss devrilir (11:00, 13:00 → öğlen de görülür), sonra devrilme: a01 a02 a03 (+ a11) → 3 + "+N"
        if (G.p.hp < G.p.maxHp * 0.5 && killed < 2) G.p.hp = G.p.maxHp;
        const boss = G.bosses.find((e) => !e.dead && !e.seg && !G.revealing);
        if (boss && killed < 2) {
          G.kill(boss);
          killed++;
        }
        if (killed >= 2 && G.bosses.every((e) => e.dead) && !G.dying) G.damagePlayer(99999);
      }
      G.joy = null;
      return { t: Math.round(G.t), over: !!G.over, bossLog: G.bossLog.map((x) => x.type) };
    }, cheat);
    // ölüm sekansı (manual: süreli) ve tutanak
    await pg.waitForFunction(
      () => {
        const U = window.__ofis.scene.getScene('UI');
        let hit = false;
        const walk = (o) => {
          if (o.name === 'achBand') hit = true;
          if (o.list) o.list.forEach(walk);
        };
        U.children.list.forEach(walk);
        return hit;
      },
      null,
      { timeout: 120000 },
    );
    // boss giriş kartı (gerçek saatle oynar) açık kaldıysa dokunuşla kapat: kare tutanağı göstersin
    const vw = ctxOpt.viewport;
    for (let n = 0; n < 40; n++) {
      if (!(await pg.evaluate(() => !!window.__ofis.scene.getScene('UI').intro?.active))) break;
      await pg.waitForTimeout(300);
      if (n >= 6 && n % 3 === 0) {
        if (touch) await pg.touchscreen.tap(vw.width / 2, vw.height / 4);
        else await pg.mouse.click(vw.width / 2, vw.height / 4);
      }
    }
    await pg.waitForTimeout(700);
    P[k] = { ...r, save: await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')).ach) };
    await shot(pg, `${name}-${k}`);
    // band kaydırılan kâğıdın altındaysa: aşağı kaydır, ikinci kare
    await pg.mouse.move(vw.width / 2, vw.height / 2);
    await pg.mouse.wheel(0, 600);
    await shot(pg, `${name}-${k}-scrolled`);
    await ctx.close();
  }
}
await b.close();
stop();
writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify({ probe, errs }, null, 2));
console.log(JSON.stringify({ errs }, null, 1));
if (errs.length) process.exit(1);
