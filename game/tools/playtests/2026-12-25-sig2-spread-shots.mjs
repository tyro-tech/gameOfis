// İmza silahı ikinci dalga, Hüseyin + Mehmet (Cenk 2026-12-25; systems/sig-spread.ts) kareleri: Mülakat Günü'nde Gruba Yaz
// (çatallanan mesaj) ve Kopyalar (iz süren dublör), evrimleri Herkese Yanıtla ve Ajans; 6 karelik şerit (kahraman çevresi, 3 × 2). Telefon 402×874
// (DPR 3, dokunmatik). Kahraman 12 oyun sn daire çizerek yürür, çevresine sıradan zombi konur (yalnız kare için); dublör
// karelerinde köşeli yürür, sonra durur. Önce `npm run game:build`. Sessiz (?test, --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-25-sig2-spread-shots.mjs [klasör]   (DIST=<dist>, SEED=7)
//   → <klasör>/spread-<silah>-strip.png, spread-probe.json (adım süresi: silahın kendi maliyeti dahil)
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/sig2'));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const SEED = +(process.env.SEED || 7);
const TAG = 'spread';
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
/** silah, persona, seviye, kareler (oyun sn), yürüyüş (saniyeye göre joystick yönü; yoksa durur) */
const SHOTS = [
  { id: 'grup', persona: 'huseyin', lv: 3, at: [0.02, 0.12, 0.22, 0.32, 0.42, 0.55] },
  { id: 'herkese', persona: 'huseyin', lv: 1, at: [0.02, 0.1, 0.18, 0.26, 0.34, 0.45] },
  { id: 'kopya', persona: 'mehmet', lv: 3, at: [0.3, 0.9, 1.5, 2.1, 2.7, 4], walk: true },
  { id: 'ajans', persona: 'mehmet', lv: 1, at: [0.3, 0.9, 1.5, 2.1, 2.7, 4], walk: true },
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
    ({ id, lv, walk }) => {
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
      for (let k = 0; k < 12 * 60 && !G.over; k++)
        window.__tick({ ox: 200, oy: 400, x: 200 + Math.cos(k / 90) * 40, y: 400 + Math.sin(k / 90) * 40 });
      G.joy = null;
      // sahne: kare okunsun diye çevreye üç halka sıradan zombi (can yüksek, ölüp kaybolmasın)
      const P = G.p;
      for (let k = 0; k < 42; k++) {
        const a = k * 2.399963,
          R = (walk ? 95 : 45) + k * 3.2,
          e = G.spawn('zombie', P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * 1.2);
        e.hp = e.maxhp = 4000;
      }
      G.wt = {};
      window.__tick(); // yeni atış bu adımda çıkar
      G.wt[id] = Math.max(G.wt[id], id === 'grup' || id === 'herkese' ? 3 : 0); // kareler boyunca tek mesaj
      G.__t0 = G.rt;
      return { en: G.en.filter((e) => !e.dead).length, zoom: G.cameras.main.zoom };
    },
    { id: W.id, lv: W.lv, walk: !!W.walk },
  );
  const seq = [];
  for (const [i, at] of W.at.entries()) {
    seq.push(
      await pg.evaluate(
        ({ at, walk }) => {
          const G = window.__ofis.scene.getScene('Game'),
            ms = [];
          while (G.rt - G.__t0 < at) {
            const t = G.rt - G.__t0,
              // köşeli yol: sağ, yukarı, sola; 2,8 sn'den sonra durur
              d = !walk || t > 2.8 ? null : t < 1 ? [40, 0] : t < 2 ? [0, -40] : [-40, 0],
              a = performance.now();
            window.__tick(d && { ox: 200, oy: 780, x: 200 + d[0], y: 780 + d[1] });
            ms.push(performance.now() - a);
          }
          return {
            t: +(G.rt - G.__t0).toFixed(2),
            en: G.en.filter((e) => !e.dead).length,
            bolts: G.fx.filter((f) => f.br?.kind === 'bolt').length,
            stepMax: +Math.max(0, ...ms).toFixed(2),
            dmg: Object.fromEntries(Object.entries(G.stats).map(([k, d]) => [k, Math.round(d)])),
          };
        },
        { at, walk: !!W.walk },
      ),
    );
    await pg.waitForTimeout(250);
    await pg.screenshot({
      path: path.join(OUT, `${TAG}-${W.id}-${i + 1}.png`),
      clip: { x: 67, y: 262, width: 268, height: 300 },
    });
  }
  probe[W.id] = { ...p0, seq };
  console.log(
    `${W.id}: düşman ${p0.en}, zoom ${p0.zoom}, ` +
      seq.map((q) => `t${q.t} şimşek ${q.bolts} adım ${q.stepMax} ms`).join(' · '),
  );
  await ctx.close();
  const imgs = W.at.map((_, i) =>
    readFileSync(path.join(OUT, `${TAG}-${W.id}-${i + 1}.png`)).toString('base64'),
  );
  const sctx = await b.newContext({
    viewport: { width: 536 * 3 + 20, height: (600 + 28) * 2 + 10 },
    deviceScaleFactor: 1,
  });
  const sp = await sctx.newPage();
  await sp.setContent(
    `<body style="margin:0;background:#15171c;display:flex;flex-wrap:wrap;gap:10px;font:18px monospace;color:#eee">${imgs
      .map(
        (d, i) =>
          `<div><img src="data:image/png;base64,${d}" style="width:536px;height:600px;display:block;image-rendering:pixelated"><div style="padding:4px">${W.id} t=${seq[i].t}s</div></div>`,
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
