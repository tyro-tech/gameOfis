// İmza silahı ikinci dalga (Cenk 2026-12-25; systems/sig-place.ts) kareleri: Mülakat Günü'nde Serkan'ın gecikmeli sözü ve
// Hale'nin dikilen levhası, evrimleriyle. Telefon 402×874 (DPR 3, dokunmatik). Kahraman yürür, çevresine sıradan zombi
// halkası konur (yalnız kare için); silah başına 6 kare + yan yana şerit. Önce `npm run game:build`. Sessiz (?test,
// --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-25-sig-place-shots.mjs [klasör]   (DIST=<dist>, SEED=7, TAG=after, ONLY=<silah>)
//   → <klasör>/<TAG>-<silah>-<1..6>.png, <TAG>-<silah>-strip.png, <TAG>-probe.json
//   GIF=1: aynı sahne gerçek hızda (4 sn, 20 kare/sn) → <TAG>-<silah>.gif; şerit alınmaz.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { gif } from '../gif.mjs';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/sig2'));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const SEED = +(process.env.SEED || 7);
const TAG = process.env.TAG || 'after';
const GIF = !!process.env.GIF;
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
const VIEW = {
  viewport: { width: 402, height: 874 },
  deviceScaleFactor: GIF ? 2 : 3,
  hasTouch: true,
  isMobile: true,
};
/** silah, persona, seviye, kareler arası oyun sn */
const SHOTS = [
  { id: 'hallederiz', persona: 'serkan', lv: 3, at: [0.05, 0.5, 1, 1.4, 1.6, 1.8] },
  { id: 'hallettik', persona: 'serkan', lv: 1, at: [0.05, 0.8, 1.4, 1.6, 2.4, 3.2] },
  { id: 'sessiz', persona: 'hale', lv: 3, at: [0.05, 0.3, 1.5, 3, 4.5, 6] },
  { id: 'dnd', persona: 'hale', lv: 1, at: [0.05, 0.3, 2.7, 4, 5.6, 7] },
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = { dist: DIST, seed: SEED, tag: TAG };
const errs = [];

for (const W of SHOTS.filter((w) => !process.env.ONLY || w.id === process.env.ONLY)) {
  const ctx = await b.newContext(VIEW);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${W.id} PAGE ${e.message}`));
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
  await pg.evaluate((d) => window.__ofis.scene.getScene('Title').scene.start('Game', d), {
    persona: W.persona,
    seed: SEED,
    manual: true,
    iv: true,
  });
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    null,
    {
      timeout: 20000,
    },
  );
  await pg.waitForTimeout(300);
  const p0 = await pg.evaluate(
    ({ id, lv }) => {
      const G = window.__ofis.scene.getScene('Game');
      G.iv.card = 0;
      // yalnız bu silah: kare deseni okunsun (terfi kartı seçilir, sonra silah geri kurulur)
      window.__pick = () => {
        if (G.choosing) G.choose(G.options[0]);
        G.w = window.__arm ? { [id]: lv } : {}; // yürürken silahsız: yerde eski levha/söz kalmasın
        G.f2.mod = {};
        G.f2.kmod = {};
      };
      window.__pick();
      G.wt = {};
      window.__tick = (joy) => {
        G.joy = joy ?? null;
        G.step(1 / 60);
        G.p.hp = G.p.maxHp;
        window.__pick();
      };
      for (let k = 0; k < 20 * 60 && !G.over; k++)
        window.__tick({ ox: 200, oy: 400, x: 200 + Math.cos(k / 90) * 40, y: 400 + Math.sin(k / 90) * 40 });
      G.joy = null;
      // sahne: kare okunsun diye kahramanın çevresine iki halka sıradan zombi (yalnız kare aracı; can yüksek, ölüp
      // kaybolmasın)
      const P = G.p;
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2,
          R = k % 2 ? 70 : 38,
          e = G.spawn('zombie', P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * 1.3);
        e.hp = e.maxhp = 400;
      }
      window.__arm = true;
      window.__pick();
      G.__t0 = G.rt;
      return { en: G.en.filter((e) => !e.dead).length, zoom: G.cameras.main.zoom };
    },
    { id: W.id, lv: W.lv },
  );
  await pg.waitForTimeout(3500); // mesai bandı kapansın
  if (GIF) {
    // hedef: kahraman ortada, 402×400 px kesit; oyun saati kare başına 0,05 sn
    const clip = { x: 0, y: 236, width: 402, height: 400 },
      frames = [],
      hp = await ctx.newPage(); // ekran görüntüsü RGB: pikseller tuvalden okunur
    let size;
    for (let i = 0; i < 80; i++) {
      await pg.evaluate((at) => {
        const G = window.__ofis.scene.getScene('Game');
        while (G.rt - G.__t0 < at) window.__tick({ ox: 200, oy: 780, x: 222, y: 795 });
      }, i * 0.05);
      await pg.waitForTimeout(60);
      const shot = (await pg.screenshot({ clip })).toString('base64');
      size = await hp.evaluate(async (d) => {
        const im = await createImageBitmap(await (await fetch(`data:image/png;base64,${d}`)).blob()),
          c = new OffscreenCanvas(im.width, im.height),
          g = c.getContext('2d');
        g.drawImage(im, 0, 0);
        const px = g.getImageData(0, 0, im.width, im.height).data;
        let o = '';
        for (let k = 0; k < px.length; k += 32768) o += String.fromCharCode(...px.subarray(k, k + 32768));
        return { w: im.width, h: im.height, px: btoa(o) };
      }, shot);
      frames.push(new Uint8ClampedArray(Buffer.from(size.px, 'base64')));
    }
    gif(path.join(OUT, `${TAG}-${W.id}.gif`), frames, size.w, size.h, 5);
    console.log(`${W.id}: gif ${frames.length} kare, ${size.w}×${size.h}, zoom ${p0.zoom}`);
    await ctx.close();
    continue;
  }
  const seq = [];
  for (const [i, at] of W.at.entries()) {
    seq.push(
      await pg.evaluate((at) => {
        const G = window.__ofis.scene.getScene('Game');
        // ağır yürüyüş (sağ alta): sözler ve levhalar geride kalır
        while (G.rt - G.__t0 < at) window.__tick({ ox: 200, oy: 780, x: 222, y: 795 });
        const v = G.view();
        return {
          t: +(G.rt - G.__t0).toFixed(2),
          view: [Math.round(v.w), Math.round(v.h)],
          dmg: Object.fromEntries(Object.entries(G.stats).map(([k, d]) => [k, Math.round(d)])),
        };
      }, at),
    );
    await pg.waitForTimeout(250);
    await pg.screenshot({ path: path.join(OUT, `${TAG}-${W.id}-${i + 1}.png`) });
  }
  probe[W.id] = { ...p0, seq };
  console.log(
    `${W.id}: düşman ${p0.en}, zoom ${p0.zoom}, ` +
      seq.map((q) => `t${q.t} hasar ${q.dmg[W.id] ?? 0}`).join(' · '),
  );
  await ctx.close();
  const imgs = W.at.map((_, i) =>
    readFileSync(path.join(OUT, `${TAG}-${W.id}-${i + 1}.png`)).toString('base64'),
  );
  const sctx = await b.newContext({
    viewport: { width: 402 * W.at.length + 10 * (W.at.length - 1), height: 874 + 28 },
    deviceScaleFactor: 1,
  });
  const sp = await sctx.newPage();
  await sp.setContent(
    `<body style="margin:0;background:#15171c;display:flex;gap:10px;font:14px monospace;color:#eee">${imgs
      .map(
        (d, i) =>
          `<div><img src="data:image/png;base64,${d}" style="width:402px;height:874px;image-rendering:pixelated"><div style="padding:4px">${W.id} t=${seq[i].t}s</div></div>`,
      )
      .join('')}</body>`,
  );
  await sp.waitForTimeout(200);
  await sp.screenshot({ path: path.join(OUT, `${TAG}-${W.id}-strip.png`) });
  await sctx.close();
}
probe.errs = errs;
if (!GIF) writeFileSync(path.join(OUT, `${TAG}-probe.json`), JSON.stringify(probe, null, 1));
await b.close();
stop();
console.log(`kareler: ${OUT} · hata ${errs.length}`);
