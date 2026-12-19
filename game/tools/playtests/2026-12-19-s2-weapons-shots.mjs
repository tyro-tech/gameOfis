// S2 silahlar (Mülakat Günü; docs/design/research/2026-12-18-vs-function-map.md S2) sahada telefon kareleri: Latte (menzil
// tavanı yok), Zımba Teli (delen hat), Post-it Panosu (iki halka + savurma), Zincir Kaşe (zincir damga), Gül (dönüştürme,
// kalp) ve Buket. Telefon 402×874 (DPR 3, dokunmatik), silah başına tek kare. Kahraman 20 oyun sn daire çizerek yürür,
// sonra çevresine sıradan zombi halkası konur (yalnız kare için). Önce `npm run game:build`. Sessiz (?test, --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-19-s2-weapons-shots.mjs [klasör]   (DIST=<dist>, SEED=7, TAG=after)
//   → <klasör>/<TAG>-<silah>.png, <TAG>-probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/s2'));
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
  { id: 'latte', persona: 'pinar', lv: 3, at: 0.9, ring: [120, 200] },
  { id: 'zimba', persona: 'pinar', lv: 1, at: 0.35 },
  { id: 'pano', persona: 'pinar', lv: 1, at: 0.4 },
  { id: 'zincirkase', persona: 'pinar', lv: 1, at: 0.25, kase: true },
  { id: 'gul', persona: 'nuri', lv: 3, at: 1.2 },
  { id: 'buket', persona: 'nuri', lv: 1, at: 1.6 },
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
    ({ id, lv, ring }) => {
      const W = { ring };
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
          R = k % 2 ? (W.ring?.[1] ?? 70) : (W.ring?.[0] ?? 38),
          e = G.spawn('zombie', P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * 1.3);
        e.hp = e.maxhp = 400;
      }
      // kaşe: damga anına kadar dur (zincir çizgisi karede görünsün)
      if (id === 'zincirkase') {
        const n0 = G.fx.length;
        for (let k = 0; k < 240 && !G.fx.some((f) => f.k === 'chain'); k++) window.__tick();
        void n0;
      }
      G.__t0 = G.rt;
      return { en: G.en.filter((e) => !e.dead).length, zoom: G.cameras.main.zoom };
    },
    { id: W.id, lv: W.lv, ring: W.ring },
  );
  const q = await pg.evaluate((at) => {
    const G = window.__ofis.scene.getScene('Game');
    while (G.rt - G.__t0 < at) window.__tick();
    return {
      t: +(G.rt - G.__t0).toFixed(2),
      allies: G.en.filter((e) => !e.dead && e.ally).length,
      shots: G.shots.filter((s) => !s.dead).map((s) => s.k),
      orbit: G.orbit.map((o) => o.f ?? o.px),
      chain: G.fx.filter((f) => f.k === 'chain').map((f) => f.pts.length),
      far: Math.round(
        Math.max(0, ...G.shots.filter((s) => !s.dead).map((s) => Math.hypot(s.x - G.p.x, s.y - G.p.y))),
      ),
      dmg: Object.fromEntries(Object.entries(G.stats).map(([k, d]) => [k, Math.round(d)])),
    };
  }, W.at);
  await pg.waitForTimeout(250);
  await pg.screenshot({ path: path.join(OUT, `${TAG}-${W.id}.png`) });
  probe[W.id] = { ...p0, ...q };
  console.log(`${W.id}: ${JSON.stringify(probe[W.id])}`);
  await ctx.close();
}
probe.errs = errs;
writeFileSync(path.join(OUT, `${TAG}-probe.json`), JSON.stringify(probe, null, 1));
await b.close();
stop();
console.log(`kareler: ${OUT} · hata ${errs.length}`);
