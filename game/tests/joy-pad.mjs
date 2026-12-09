#!/usr/bin/env node
// F5S görünür joystick (Cenk 2026-12-10: "sağ altta parmakla joystick gibi… premium yuvarlak"). Önce: npm run
// game:build. Sessiz (?test, --mute-audio, of_mute=1). Gerçek akış (manual yok), gerçek dokunuş (CDP touch olayları,
// `hasTouch` + mobil viewport). Bekleme: koşul + üst sınır, sabit süre bütçesi yok.
// Senaryolar:
//   1) telefon: taban sağ alt köşede görünür; tabana basıp sağa sürükle → karakter sağa yürür, topuz parmağı izler,
//      halka parlar; bırak → topuz merkeze döner, karakter durur
//   2) telefon: ekranın ortasından sola sürükleme de yürütür, taban parmağın altına gelir; bırakınca dinlenme yerine
//      süzülür
//   3) mola açıkken taban gizli ve dokunuşu tutmaz
//   4) PC (fare): taban hiç görünmez
// Kareler: node game/tests/joy-pad.mjs --shots <klasör> → f5s-joy-basili.png, f5s-joy-birakildi.png, f5s-joy.png (ikisi
// yan yana)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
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
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 30000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
  server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
});

const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const errs = [];
const b = await chromium.launch({ args: ['--mute-audio'] });

/** sayfada: taban (UIScene `pad`), joystick, oyuncu; mantıksal px ve CSS ölçeği */
const probe = () => {
  const U = window.__ofis.scene.getScene('UI'),
    G = window.__ofis.scene.getScene('Game'),
    P = U.pad,
    L = window.__layout.current;
  return {
    vis: !!P?.c.visible,
    bx: P?.c.x,
    by: P?.c.y,
    kx: P?.knob.x,
    ky: P?.knob.y,
    lit: P?.lit.alpha ?? 0,
    zone: G.padZone ? { cx: G.padZone.cx, cy: G.padZone.cy, zone: G.padZone.zone } : null,
    joy: G.joy ? { ox: G.joy.ox, oy: G.joy.oy, R: G.joy.R ?? null } : null,
    px: G.p.x,
    py: G.p.y,
    s: L.s,
    input: L.input,
  };
};

async function boot(pg) {
  await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 60000 });
  await pg.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem(
      'of_save_phaser_v1',
      JSON.stringify({ schema: 8, seenTut: true, seenProlog: true, day: 1, runs: 1, wins: 1 }),
    );
  });
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 60000 });
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7 }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Game').rt > 0.5, null, { timeout: 60000 });
  // kalabalık ve terfi kartı ölçümü bozmasın; ölüm yok
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.spawnT = 1e9;
    G.p.xpNext = 1e9;
    G.p.maxHp = G.p.hp = 1e6;
    for (const e of G.enemies ?? []) e.dead = true;
  });
}
const frames = async (pg, n) => {
  const f0 = await pg.evaluate(() => window.__ofis.loop.frame);
  await pg.waitForFunction((f) => window.__ofis.loop.frame >= f, f0 + n, { timeout: 30000 });
};
/** kart/olay katmanı açıksa kapanmasını bekle (taban o sırada gizli) */
const calm = (pg) =>
  pg.waitForFunction(
    () => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI');
      return !(G.choosing || G.paused || G.cutting || G.revealing || G.over || U.intro);
    },
    null,
    { timeout: 60000 },
  );

try {
  // ---- telefon (dokunmatik) ----
  {
    const ctx = await b.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
    });
    const pg = await ctx.newPage();
    pg.setDefaultTimeout(60000);
    pg.setDefaultNavigationTimeout(120000);
    pg.on('pageerror', (e) => errs.push(`telefon PAGE ${e.message}`));
    pg.on('console', (m) => m.type() === 'error' && errs.push(`telefon CONSOLE ${m.text()}`));
    const cdp = await ctx.newCDPSession(pg);
    const touch = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
      });
    await boot(pg);
    await calm(pg);
    await frames(pg, 3);
    const p0 = await pg.evaluate(probe);
    ok(p0.input === 'touch', `telefon: dokunmatik girdi (${p0.input})`);
    ok(p0.vis && !!p0.zone, 'telefon: taban görünür');
    const s = p0.s,
      cx = p0.zone.cx * s,
      cy = p0.zone.cy * s;
    ok(cx > 402 / 2 && cy > 874 * 0.7, `telefon: taban sağ alt (${Math.round(cx)}, ${Math.round(cy)} CSS)`);
    ok(p0.bx === p0.zone.cx && p0.by === p0.zone.cy && p0.kx === 0 && p0.ky === 0, 'telefon: topuz merkezde');

    // 1) tabana bas, sağa sürükle
    await touch('touchStart', cx + 6, cy);
    await frames(pg, 2);
    await touch('touchMove', cx + 20, cy + 2);
    await frames(pg, 2);
    await touch('touchMove', cx + 34, cy);
    await frames(pg, 2);
    const a0 = await pg.evaluate(probe);
    await frames(pg, 20);
    const a1 = await pg.evaluate(probe);
    ok(
      !!a1.joy && Math.abs(a1.joy.ox - cx) < 1 && Math.abs(a1.joy.oy - cy) < 1,
      `taban: joystick tabanın merkezine bağlı (${a1.joy && [Math.round(a1.joy.ox), Math.round(a1.joy.oy)]})`,
    );
    ok(a1.px - a0.px > 8, `taban: karakter sağa yürür (${(a1.px - a0.px).toFixed(1)} px)`);
    ok(Math.abs(a1.py - a0.py) < 4, `taban: dikey kayma yok (${(a1.py - a0.py).toFixed(1)})`);
    ok(a1.kx > 20 && Math.abs(a1.ky) <= 2, `taban: topuz parmağı izler (${a1.kx}, ${a1.ky})`);
    ok(a1.bx === p0.zone.cx && a1.by === p0.zone.cy, 'taban: taban yerinde kalır');
    ok(a1.lit > 0.8, `taban: basılıyken parlar (${a1.lit.toFixed(2)})`);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'f5s-joy-basili.png') });
    await touch('touchEnd');
    await pg.waitForFunction(
      () => {
        const P = window.__ofis.scene.getScene('UI').pad;
        return P.knob.x === 0 && P.knob.y === 0 && P.lit.alpha === 0;
      },
      null,
      { timeout: 5000 },
    );
    const a2 = await pg.evaluate(probe);
    await frames(pg, 10);
    const a3 = await pg.evaluate(probe);
    ok(!a2.joy, 'bırak: joystick biter');
    ok(a2.kx === 0 && a2.ky === 0, 'bırak: topuz merkeze döner');
    ok(Math.abs(a3.px - a2.px) < 0.5, `bırak: karakter durur (${(a3.px - a2.px).toFixed(2)})`);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'f5s-joy-birakildi.png') });

    // 2) ekranın ortasından sola sürükleme
    const sx = 402 / 2,
      sy = 874 * 0.55;
    await touch('touchStart', sx, sy);
    await frames(pg, 2);
    await touch('touchMove', sx - 15, sy);
    await frames(pg, 2);
    await touch('touchMove', sx - 40, sy);
    await frames(pg, 2);
    const b0 = await pg.evaluate(probe);
    await frames(pg, 20);
    const b1 = await pg.evaluate(probe);
    ok(b1.joy && b1.joy.R === null, 'orta: parmağın altında başlayan joystick (eski davranış)');
    ok(b0.px - b1.px > 8, `orta: karakter sola yürür (${(b0.px - b1.px).toFixed(1)} px)`);
    ok(
      Math.abs(b1.bx * s - (sx - 40 + 22)) <= 2 && Math.abs(b1.by * s - sy) <= 2,
      `orta: taban parmağın altında (${Math.round(b1.bx * s)}, ${Math.round(b1.by * s)} CSS)`,
    );
    ok(b1.kx < -20, `orta: topuz sola (${b1.kx})`);
    await touch('touchEnd');
    await pg.waitForFunction(
      (z) => {
        const P = window.__ofis.scene.getScene('UI').pad;
        return P.c.x === z.cx && P.c.y === z.cy && P.knob.x === 0;
      },
      p0.zone,
      { timeout: 5000 },
    );
    ok(true, 'orta: bırakınca taban dinlenme yerine süzülür, topuz merkezde');

    // 3) mola: taban gizli, dokunuş tabana bağlanmaz
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').pause());
    await frames(pg, 3);
    const c0 = await pg.evaluate(probe);
    ok(!c0.vis && !c0.zone, 'mola: taban gizli');
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').resume());
    await calm(pg);
    await frames(pg, 3);
    ok((await pg.evaluate(probe)).vis, 'mola sonrası: taban görünür');
    await ctx.close();
  }

  // ---- PC (fare) ----
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    pg.setDefaultTimeout(60000);
    pg.setDefaultNavigationTimeout(120000);
    pg.on('pageerror', (e) => errs.push(`pc PAGE ${e.message}`));
    pg.on('console', (m) => m.type() === 'error' && errs.push(`pc CONSOLE ${m.text()}`));
    await boot(pg);
    await calm(pg);
    await pg.mouse.click(480, 300);
    await frames(pg, 5);
    const q = await pg.evaluate(probe);
    ok(q.input === 'mouse' && !q.vis && !q.zone, `pc: taban görünmez (${q.input})`);
    await ctx.close();
  }

  if (SHOTS) {
    // iki kare yan yana (rapor için tek dosya)
    const ctx = await b.newContext({ viewport: { width: 402 * 2 + 24, height: 874 }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    const img = (f) => 'data:image/png;base64,' + readFileSync(path.join(SHOTS, f)).toString('base64');
    await pg.setContent(
      `<body style="margin:0;background:#111;display:flex;gap:24px">` +
        `<img src="${img('f5s-joy-basili.png')}" style="width:402px;height:874px">` +
        `<img src="${img('f5s-joy-birakildi.png')}" style="width:402px;height:874px"></body>`,
    );
    await pg.screenshot({ path: path.join(SHOTS, 'f5s-joy.png') });
    await ctx.close();
  }
  ok(errs.length === 0, `sayfa hatası yok ${errs.join(' | ')}`);
} finally {
  await b.close();
  server.kill();
}
if (fails.length) {
  console.log(`\nJOY FAIL (${fails.length})`);
  process.exit(1);
}
console.log('\nJOY OK');
process.exit(0); // vite preview torunu (Linux/CI) tutamağı açık bırakır; çıkış açık olmazsa süreç asılı kalır
