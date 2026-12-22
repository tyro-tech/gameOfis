// Düşman v2 oyuna bağlı (Cenk 2026-12-22): derlenmiş iki sürümü (önce/sonra) aynı tohumla karşılaştırır ve kare alır.
//   node game/tools/playtests/2026-12-22-enemies-v2-wire.mjs <dist-önce> <dist-sonra> [klasör]   (ONLY=shots yalnız kareler)
// 1) aynı tohum aynı koşu: elle adımlı 60 sn'nin özeti (konum, can, devirme, RNG) iki sürümde eşit mi
// 2) 220 düşmanla gerçek döngüde kare işi (prestep→postrender), CPU ×4 kısma, ikişer tur; açılış süresi, doku belleği
// 3) kareler: crowd-390.png (oyun sahnesi, cesetler görünürken), death-strip.png (bir zombinin ölümü, ×4)
// Sessiz: ?test, of_mute=1, --mute-audio.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const gameDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  [A, B] = process.argv.slice(2, 4).map((d) => path.resolve(d)),
  OUT = path.resolve(process.argv[4] ?? path.join(gameDir, '../docs/generated/enemies-v2-wire'));
const SHOTS = process.env.ONLY === 'shots';
mkdirSync(OUT, { recursive: true });
const port = () =>
  new Promise((res) => {
    const s = net.createServer().listen(0, () => {
      const p = s.address().port;
      s.close(() => res(p));
    });
  });
const servers = [];
const serve = async (dir) => {
  const p = await port(),
    s = spawn('npx', ['vite', 'preview', '--outDir', dir, '--port', String(p), '--strictPort'], {
      cwd: gameDir,
      detached: true,
    });
  servers.push(s);
  await new Promise((res) => s.stdout.on('data', (d) => String(d).includes(String(p)) && res()));
  return p;
};
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 },
  errs = [];
const b = await chromium.launch({
  args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});

/** Oyunu aç, açılış süresini ve doku belleğini ölç, tohumlu mesaiyi elle adımlı başlat. */
async function open(p, tag, iv = true) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }),
    pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${tag} ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${tag} ${m.text()}`));
  const url = `http://localhost:${p}/?test&modes=0&iv=${iv ? 1 : 0}`,
    title = () => pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.goto(url);
  await title();
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  const boots = [];
  for (let i = 0; i < 5; i++) {
    await pg.reload();
    await title();
    boots.push(await pg.evaluate(() => performance.now()));
  }
  const mb = await pg.evaluate(() => {
    const T = window.__ofis.textures;
    return (
      T.getTextureKeys().reduce(
        (a, k) => a + T.get(k).source.reduce((s, x) => s + x.width * x.height * 4, 0),
        0,
      ) / 1048576
    );
  });
  await pg.evaluate(
    (iv) =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv }),
    iv,
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    if (G.iv) G.iv.card = 0;
  });
  return { pg, ctx, boot: boots.sort((a, b) => a - b)[2], mb };
}

/** Aynı tohum: 60 sn elle adım, 10 sn'de bir özet. */
const trace = (pg) =>
  pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      out = [];
    for (let i = 0; i < 1200 && !G.over; i++) {
      G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(i / 90) * 50, y: 400 + Math.sin(i / 70) * 50 };
      G.step(1 / 20);
      if (G.p.hp < G.p.maxHp * 0.6) G.p.hp = G.p.maxHp;
      if (G.choosing) G.choose(G.options[0]);
      if (i % 200 === 199)
        out.push(
          [
            G.en.length,
            G.p.kills,
            G.gems.length,
            G.en.reduce((a, e) => a + e.x * 3 + e.y * 7 + e.hp, 0).toFixed(3),
            JSON.stringify(G.rng).slice(0, 60),
          ].join('|'),
        );
    }
    return out;
  });

/** Sahneyi 220 düşmanda tutan bekçi (gerçek döngü). */
const crowd = (pg, n) =>
  pg.evaluate((n) => {
    const G = window.__ofis.scene.getScene('Game'),
      TYPES = ['zombie', 'zombie', 'zombie', 'mail', 'bot', 'yalaka', 'dakika', 'kidemli', 'kseg', 'dasher'];
    let k = 0;
    const fill = () => {
      G.p.hp = G.p.maxHp;
      if (G.choosing) G.choose(G.options[0]);
      for (let g = 0; g < 400 && G.en.filter((e) => !e.dead).length < n; g++, k++) {
        const a = k * 2.399,
          r = 60 + ((k * 37) % 190);
        G.spawn(TYPES[k % TYPES.length], G.p.x + Math.cos(a) * r * 0.7, G.p.y + Math.sin(a) * r * 1.2);
      }
    };
    fill();
    window.__fill = setInterval(fill, 50);
    G.manual = false;
    G.loop.reset();
  }, n);

async function measure(pg, ctx) {
  const cdp = await ctx.newCDPSession(pg);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await pg.waitForTimeout(2500);
  const r = await pg.evaluate(
    () =>
      new Promise((res) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game'),
          w = [],
          ft = [];
        let t0 = 0,
          last = performance.now(),
          live = 0,
          corpses = 0,
          hitPose = 0;
        const pre = () => (t0 = performance.now()),
          post = () => {
            if (t0) w.push(performance.now() - t0);
          };
        g.events.on('prestep', pre);
        g.events.on('postrender', post);
        const k0 = G.p.kills,
          end = last + 6000;
        const loop = (t) => {
          ft.push(t - last);
          last = t;
          live += G.en.filter((e) => !e.dead).length;
          hitPose += G.en.filter((e) => !e.dead && /_hit_/.test(e.spr.frame.name) && e.flash <= 0).length;
          corpses = Math.max(corpses, G.corpseImg?.used ?? 0);
          if (t < end) return requestAnimationFrame(loop);
          g.events.off('prestep', pre);
          g.events.off('postrender', post);
          const q = (a, p) => +[...a].sort((x, y) => x - y)[Math.floor(p * a.length)].toFixed(2);
          res({
            isP50: q(w, 0.5),
            isP95: q(w, 0.95),
            kareP50: q(ft, 0.5),
            kareP95: q(ft, 0.95),
            dusman: Math.round(live / ft.length),
            devirme: G.p.kills - k0,
            ceset: corpses,
            vurulmaKaresi: +(hitPose / ft.length).toFixed(2), // kare başına, parlama dışında görünen
          });
        };
        requestAnimationFrame(loop);
      }),
  );
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  return r;
}

try {
  const pa = await serve(A),
    pb = await serve(B),
    tr = {};
  for (const iv of SHOTS ? [] : [true, false]) {
    for (const [tag, p] of [
      ['önce', pa],
      ['sonra', pb],
    ]) {
      const s = await open(p, tag, iv);
      tr[tag] = await trace(s.pg);
      await s.ctx.close();
    }
    const same = JSON.stringify(tr['önce']) === JSON.stringify(tr.sonra);
    console.log(
      `${same ? 'OK  ' : 'FAIL'} aynı tohum aynı koşu (${iv ? 'Survivor' : 'Hikâye'}): ${tr.sonra.at(-1)}`,
    );
    if (!same) console.log(tr);
  }
  for (let tur = 1; tur <= (SHOTS ? 0 : 2); tur++)
    for (const [tag, p] of [
      ['önce', pa],
      ['sonra', pb],
    ]) {
      const s = await open(p, tag);
      await crowd(s.pg, 220);
      console.log(
        `tur ${tur} ${tag}: açılış ${s.boot.toFixed(0)} ms · doku ${s.mb.toFixed(2)} MB ·`,
        JSON.stringify(await measure(s.pg, s.ctx)),
      );
      await s.ctx.close();
    }

  // kareler
  const s = await open(pb, 'kare');
  await crowd(s.pg, 130);
  await s.pg.waitForTimeout(2500);
  const laid = await s.pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    clearInterval(window.__fill);
    G.manual = true; // dünya donar, kare sabit
    for (let i = 0; i < 60; i++) G.step(1 / 60); // eski cesetler gider
    G.bubbles.length = 0;
    // oyuncudan uzakta dokuz devirme, iki dalga: ilki yerde, ikincisi düşerken
    const dP = (e) => Math.hypot(e.x - G.p.x, e.y - G.p.y),
      far = G.en
        .filter((e) => !e.dead && dP(e) > 45 && G.onScreen(e, -30))
        .sort((a, b) => dP(b) - dP(a))
        .slice(0, 11);
    far.slice(0, 7).forEach((e) => G.hit(e, 1e5, 0, 0, 'latte'));
    for (let i = 0; i < 14; i++) G.step(1 / 60);
    far.slice(7).forEach((e) => G.hit(e, 1e5, 0, 0, 'latte'));
    for (let i = 0; i < 8; i++) G.step(1 / 60);
    G.bubbles.length = G.floats.length = 0;
    return G.corpses.list.length;
  });
  if (laid < 5) errs.push(`ceset az: ${laid}`);
  await s.pg.waitForTimeout(100);
  await s.pg.screenshot({ path: path.join(OUT, 'crowd-390.png') });
  await s.ctx.close();

  const d = await open(pb, 'şerit', false);
  const clip = await d.pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    for (const e of [...G.en]) G.kill(e, true);
    G.en.length = 0;
    G.w = {}; // silahsız: yalnız bizim zombi
    G.p.x += 0;
    window.__z = G.spawn('zombie', G.p.x + 40, G.p.y + 24);
    window.__z.spd = 0;
    G.step(1 / 60);
    const cam = G.cameras.main,
      wv = cam.worldView;
    return { x: (window.__z.x - wv.x) * cam.zoom, y: (window.__z.y - wv.y) * cam.zoom, z: cam.zoom };
  });
  const shots = [];
  const dpr = 2,
    k = await d.pg.evaluate(() => document.querySelector('canvas').width / innerWidth);
  const box = {
    x: Math.round(clip.x / k - (26 * clip.z) / k),
    y: Math.round(clip.y / k - (36 * clip.z) / k),
    width: Math.round((52 * clip.z) / k),
    height: Math.round((58 * clip.z) / k),
  };
  for (let i = 0; i < 9; i++) {
    await d.pg.evaluate((i) => {
      const G = window.__ofis.scene.getScene('Game'),
        z = window.__z;
      if (i === 1) G.hit(z, 1, 0, 0, 'latte');
      if (i === 2) G.hit(z, 1e6, 0, 0, 'latte');
      if (i > 2) for (let n = 0; n < 8; n++) G.step(1 / 60); // 0,133 sn
      G.floats.length = 0;
    }, i);
    await d.pg.waitForTimeout(80);
    shots.push((await d.pg.screenshot({ clip: box })).toString('base64'));
  }
  await d.pg.setContent(
    `<body style="margin:0;background:#15171c"><div id="s" style="display:inline-flex;gap:4px;padding:4px">${shots
      .map(
        (x) =>
          `<img src="data:image/png;base64,${x}" style="width:${box.width}px;image-rendering:pixelated">`,
      )
      .join('')}</div>`,
  );
  await d.pg.setViewportSize({ width: (box.width + 4) * shots.length + 8, height: box.height + 8 });
  await d.pg.locator('#s').screenshot({ path: path.join(OUT, 'death-strip.png') });
  console.log('kare', box, dpr);
} finally {
  await b.close();
  for (const s of servers) {
    try {
      process.kill(-s.pid);
    } catch {
      /* kapalı */
    }
  }
}
console.log('ERR', errs);
process.exit(errs.length ? 1 : 0);
