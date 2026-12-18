// İmza silahı ilk dalga (Cenk 2026-12-18 "Önce Timur + Murat"; systems/sig-fire.ts) kareleri: Mülakat Günü'nde Timur'un
// Avuç İçi karşı darbesi (fırlayan düşman beyaz, mermi) ve Murat'ın seken tepsisi (ekran kenarından seker), evrimleri
// Tek Ders ve Çay Ocağı. Telefon 402×874 (DPR 3, dokunmatik). Kahraman 20 oyun sn daire çizerek yürür (düşman birikir),
// sonra çevresine sıradan zombi halkası konur (yalnız kare için) ve kareler; ayrıca yan yana şerit. Önce `npm run game:build`. Sessiz (?test, --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-18-sig-wave1-shots.mjs [klasör]   (DIST=<dist>, SEED=7, TAG=after)
//   → <klasör>/<TAG>-<silah>-<1..4>.png, <TAG>-<silah>-strip.png, <TAG>-probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/sig-wave1'));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const SEED = +(process.env.SEED || 7);
const TAG = process.env.TAG || 'after';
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
const VIEW = { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };
/** silah, persona, seviye, kareler arası oyun sn */
const SHOTS = [
  { id: 'avuc', persona: 'timur', lv: 3, at: [0.1, 0.25, 0.4, 0.6] },
  { id: 'tekders', persona: 'timur', lv: 1, at: [0.1, 0.25, 0.4, 0.6] },
  { id: 'tepsitur', persona: 'murat', lv: 3, at: [0, 0.4, 0.8, 1.2] },
  { id: 'cayocagi', persona: 'murat', lv: 1, at: [0, 0.4, 0.8, 1.2] },
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = { dist: DIST, seed: SEED, tag: TAG };
const errs = [];

for (const W of SHOTS) {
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
        G.w = { [id]: lv };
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
      // kaybolmasın). Karşı darbe yakındakini fırlatır, arkadakiler mermi; tepsi kalabalıkta seker.
      const P = G.p;
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2,
          R = k % 2 ? 70 : 38,
          e = G.spawn('zombie', P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * 1.3);
        e.hp = e.maxhp = 400;
      }
      // karşı darbe: yumruk anına kadar dur (yeni uçuş)
      const fly = () => G.en.filter((e) => !e.dead && !e.boss && e.stun > 0 && e.flash > 0).length;
      if (id === 'avuc' || id === 'tekders') for (let k = 0; k < 240 && !fly(); k++) window.__tick();
      G.__t0 = G.rt;
      return { en: G.en.filter((e) => !e.dead).length, zoom: G.cameras.main.zoom };
    },
    { id: W.id, lv: W.lv },
  );
  const seq = [];
  for (const [i, at] of W.at.entries()) {
    seq.push(
      await pg.evaluate((at) => {
        const G = window.__ofis.scene.getScene('Game');
        while (G.rt - G.__t0 < at) window.__tick();
        const v = G.view();
        return {
          t: +(G.rt - G.__t0).toFixed(2),
          flying: G.en.filter((e) => !e.dead && !e.boss && e.stun > 0 && e.flash > 0).length,
          trays: G.orbit.map((o) => [Math.round(o.x - G.p.x), Math.round(o.y - G.p.y)]),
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
      seq.map((q) => `t${q.t} uçan ${q.flying} tepsi ${q.trays.length}`).join(' · '),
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
writeFileSync(path.join(OUT, `${TAG}-probe.json`), JSON.stringify(probe, null, 1));
await b.close();
stop();
console.log(`kareler: ${OUT} · hata ${errs.length}`);
