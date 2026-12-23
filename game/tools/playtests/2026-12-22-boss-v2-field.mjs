// Boss v2 (Cenk 2026-12-22) saha denetimi: İK, CEO, Kilitçioğlu, Hayro, BEDO AI, Mute ve Yönetim Kurulu gerçek oyunda koşar.
// Her adımdan sonra çizim yapılır; saldırı ateşlendiği anda sprite'ın karesi vuruş karesiyle karşılaştırılır, uyarı
// yokken 1,5 sn'den uzun süren poz "takılı" sayılır. Ayrıca istenen anların ekran görüntüsü (390 genişlik, DPR 3).
//   node game/tools/playtests/2026-12-22-boss-v2-field.mjs [klasör]   (DIST=<dist>, ONLY=can,gm, SHOTS=0, SEC=60)
// Sessiz (?test, --mute-audio, of_mute=1). Önce `npm run game:build`.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/boss-v2-field'));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const SEC = Number(process.env.SEC || 60);
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
/** saldırı → vuruş karesi (art/*-art.ts çizelgeleri) */
const HIT = {
  can: { lead: 'ikM_4', grades: 'ikN_4', band: 'ikB_7', minions: 'ikM_4' },
  gm: { lead: 'gmL_4', mail: 'gmM_4', ring: 'gmR_3', dash: 'gmD_4', minions: 'gmY_5' },
  m55: { lead: 'kilitL_5', minions: 'kilitC_6', rush: 'kilitR_8' },
  kuyruk: { lead: 'kuyrukC_3', tray: 'kuyrukT_5', portion: 'kuyrukP_5', ladle: 'kuyrukA_5' },
  bedo: { lead: 'bedoK_3', laser: 'bedoL_6', prompts: 'bedoP_5', ring: 'bedoR_4', minions: 'bedoC_5' },
  mute: { davet: 'muteD_5', paylas: 'muteP_6', sessize: 'muteS_5' },
};
/** ekran görüntüsü: [ad, boss, saldırı, uyarı başından ms (yoksa yürüyüş), yan (1 sağda)] */
const SHOTS = [
  ['can-walk', 'can', null, 400, 1],
  ['can-grades-tell', 'can', 'grades', 480, 1],
  ['can-grades', 'can', 'grades', 640, 1],
  ['can-band', 'can', 'band', 1540, 1],
  ['can-minions', 'can', 'minions', 840, -1],
  ['gm-walk', 'gm', null, 400, 1],
  ['gm-mail-tell', 'gm', 'mail', 480, 1],
  ['gm-mail', 'gm', 'mail', 640, 1],
  ['gm-ring', 'gm', 'ring', 640, 1],
  ['gm-dash-tell', 'gm', 'dash', 700, 1],
  ['gm-dash', 'gm', 'dash', 1050, 1],
  ['gm-lead', 'gm', 'lead', 640, -1],
  ['m55-walk', 'm55', null, 400, 1],
  ['m55-rush-tell', 'm55', 'rush', 700, 1],
  ['m55-rush', 'm55', 'rush', 940, 1],
  ['m55-minions', 'm55', 'minions', 840, -1],
  ['m55-lead', 'm55', 'lead', 640, 1],
  ['kuyruk-walk', 'kuyruk', null, 400, 1],
  ['kuyruk-lead-tell', 'kuyruk', 'lead', 400, 1],
  ['kuyruk-lead', 'kuyruk', 'lead', 640, 1],
  ['kuyruk-ladle', 'kuyruk', 'ladle', 640, 1],
  ['mute-walk', 'mute', null, 400, 1],
  ['bedo-laser', 'bedo', 'laser', 1050, 1],
  ['bedo-walk', 'bedo', null, 400, 1],
  ['bedo-laser-angry', 'bedo', 'laser', 1050, 1],
  ['bedo-learn', 'bedo', 'minions', 840, 1],
  ['board', 'board', null, 400, 1],
  ['sizi-walk', 'sizi', null, 400, 1],
  // ayak kayması: boss kendi hızıyla yürür (sabitlenmez)
  ...[50, 400, 900, 1350].map((t) => [`slide-m55-${t}`, 'm55', 'rush', t, 1, true]),
  ...[50, 400, 700, 1000].map((t) => [`slide-can-${t}`, 'can', 'grades', t, 1, true]),
  ['can-arrow', 'can', 'far', 400, 1],
  ['m55-arrow', 'm55', 'far', 400, 1],
];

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
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 30000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];

/** Sahayı boşaltıp boss'u (ya da kurulu) çağırır; `window.__B` boss listesi. */
async function open(type) {
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(90000);
  pg.on('pageerror', (e) => errs.push(`${type} PAGE ${e.message}`));
  await pg.addInitScript((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&ocak=0&seed=7`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(300);
  // kurul ve Sizi sayfası kendi modu başlarken arka planda gelir (art/boss-look.ts)
  if (type === 'board') {
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').startOvertime('title'));
    await pg.waitForFunction(() => window.__ofis.textures.exists('boss_gmk3'));
  } else if (type === 'sizi') await pg.waitForFunction(() => window.__ofis.textures.exists('boss_sizi'));
  await pg.evaluate((type) => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI');
    G.spawnT = 1e9;
    G.w = {};
    for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
    G.step(1 / 60);
    if (type === 'board') {
      // overtime-fx.ts boardIn ile aynı: üç CEO, üç kıyafet
      G.pendingLv = G.bonusLv = 0;
      G.choosing = false;
      G.t = 60;
      for (const [i, skin] of ['gmk1', 'gmk2', 'gmk3'].entries()) {
        const e = G.spawn('gm', G.p.x + (i - 1) * 62, G.p.y - 60 + (i % 2) * 14);
        e.spr.play(skin).setScale(1);
        e.sc0 = undefined;
      }
    } else if (type === 'sizi') G.spawn('sizi', G.p.x + 46, G.p.y - 30);
    else G.runEvent({ t: G.t, do: 'boss', type, time: '00:00', quote: '' });
    U.intro?.destroy();
    U.intro = undefined;
    G.holdForReveal(false);
    G.slowmo = 0;
    window.__B = (type === 'sizi' ? G.en.filter((e) => e.type === type) : G.bosses).filter(
      (e) => !e.dead && !e.seg,
    );
  }, type);
  return { ctx, pg };
}

const only = (t) => !process.env.ONLY || process.env.ONLY.split(',').includes(t);
let bad = 0;
if (SEC > 0)
  for (const type of ['can', 'gm', 'm55', 'kuyruk', 'bedo', 'mute', 'board'].filter(only)) {
    const { ctx, pg } = await open(type);
    const r = await pg.evaluate(
      ({ HIT, SEC }) => {
        const G = window.__ofis.scene.getScene('Game'),
          p = G.p,
          out = { fires: {}, miss: [], stuck: 0, foot: {} },
          st = new Map(
            window.__B.map((e) => [e, { t: {}, zone: {}, band: false, dash: 0, wind: 0, pose: 0 }]),
          );
        for (let i = 0; i < SEC * 60; i++) {
          p.hp = p.maxHp;
          G.t = Math.min(G.t, 400);
          for (const e of window.__B) {
            e.hp = i < SEC * 30 ? e.maxhp : e.maxhp * 0.4;
            e.left = false;
            e.born = G.rt;
          }
          for (const e of [...G.en]) if (!e.boss && !e.seg && G.en.length > 60) G.kill(e, true);
          G.step(1 / 60);
          G.render();
          for (const e of window.__B) {
            if (e.dead || !e.atk) continue;
            const s = st.get(e),
              H = HIT[e.type],
              fr = e.spr.frame.name.replace(/^gmk\d/, 'gm').replace(/^(bedo[A-Z])A_/, '$1_'),
              fired = [];
            for (const id in e.atk.t)
              if (s.t[id] > 0 && s.t[id] < 0.1 && e.atk.t[id] > s.t[id] + 0.2) fired.push(id);
            for (const id in s.beam)
              if (s.beam[id] < 0.9 && !(e.atk.beam?.[id]?.t < 0.9)) fired.push(`z:${id}`);
            for (const id in s.zone) if (!e.atk.zone[id]) fired.push(`z:${id}`);
            if (s.wind > 0 && !(e.wind > 0)) fired.push(`z:${s.busy}`);
            const band = G.bands.some((x) => x.src === e.type && !x.hit);
            if (s.band && !band) fired.push(`z:${e.type === 'can' ? 'band' : 'paylas'}`);
            for (let id of fired) {
              const z = id.startsWith('z:');
              if (z) id = id.slice(2);
              // alan, bant, kepçe, atılma: sayaç bitince uyarı BAŞLAR; vuruş `z:` olayında
              if (
                !z &&
                ['band', 'paylas', 'davet', 'sessize', 'rush', 'portion', 'ladle', 'dash', 'laser'].includes(
                  id,
                )
              )
                continue;
              if (!H[id]) continue;
              const k = `${e.type}.${id}`;
              out.fires[k] ??= [0, 0];
              out.fires[k][0]++;
              if (fr === H[id]) out.fires[k][1]++;
              else out.miss.push(`${k} ${fr} @${(i / 60).toFixed(1)}`);
            }
            const tell =
              Object.keys(e.atk.zone).length ||
              Object.keys(e.atk.beam ?? {}).length ||
              band ||
              (e.wind ?? 0) > 0 ||
              (e.dash ?? 0) > 0 ||
              Object.values(e.atk.t).some((t) => t > 0 && t < 0.8);
            s.pose = e.spr.anims.isPlaying || tell ? 0 : s.pose + 1 / 60;
            if (s.pose > 1.5) out.stuck++;
            s.t = { ...e.atk.t };
            s.zone = { ...e.atk.zone };
            s.beam = Object.fromEntries(Object.entries(e.atk.beam ?? {}).map(([k, b]) => [k, b.t]));
            s.wind = e.wind ?? 0;
            s.busy = e.atk.busy;
            s.band = band;
          }
        }
        out.crash = window.__crash ?? null;
        return out;
      },
      { HIT, SEC },
    );
    const n = Object.values(r.fires).reduce((a, x) => a + x[0], 0);
    bad += r.miss.length + r.stuck + (n ? 0 : 1);
    console.log(
      `${type}: ${JSON.stringify(r.fires)} takılı ${r.stuck} kaçan ${r.miss.length}`,
      r.miss.slice(0, 8),
    );
    await ctx.close();
  }

if (process.env.SHOTS !== '0')
  for (const [name, type, atk, at, side, free] of SHOTS.filter(
    (s) => only(s[1]) && (!process.env.SHOT || process.env.SHOT.split(',').includes(s[0])),
  )) {
    const { ctx, pg } = await open(type);
    const r = await pg.evaluate(
      async ({ name, type, atk, at, side, free }) => {
        const G = window.__ofis.scene.getScene('Game'),
          p = G.p,
          B = window.__B;
        const pin = () => {
          p.hp = p.maxHp;
          if (type === 'board') return;
          for (const bo of B) {
            const far = atk === 'far';
            bo.x = p.x + side * (far ? 260 : free ? 90 : 46);
            bo.y = p.y - (far ? 40 : 30);
            bo.face = -side;
            bo.kbx = bo.kby = 0;
          }
        };
        const hold = (keep) => {
          for (const bo of B)
            for (const id of [
              'lead',
              'portion',
              'ladle',
              'tray',
              'minions',
              'grades',
              'band',
              'ring',
              'mail',
              'dash',
              'rush',
              'davet',
              'paylas',
              'sessize',
              'laser',
              'prompts',
            ])
              if (id !== keep && bo.atk) bo.atk.t[id] = 99;
        };
        const tick = async (n, keep, free) => {
          for (let i = 0; i < n; i++) {
            if (!free) pin();
            hold(keep);
            G.step(1 / 60);
            G.render();
          }
        };
        hold();
        await tick(100);
        for (const e of [...G.en]) if (!e.dead && !B.includes(e) && !e.seg) G.kill(e, true);
        G.bubbles = [];
        await tick(50);
        if (atk && atk !== 'far') {
          const T = { lead: 0.6, minions: 0.8, grades: 0.6, mail: 0.6, ring: 0.6, tray: 0.6 }[atk];
          if (name.endsWith('-angry'))
            for (const bo of B) Object.assign(bo, { angry: true, hp: bo.maxhp * 0.45 });
          if (atk === 'ring' || atk === 'portion') for (const bo of B) bo.hp = bo.maxhp * 0.45;
          if (name.endsWith('-learn')) for (const bo of B) bo.immHit = G.rt + 5;
          for (const bo of B) bo.atk.t[atk] = T ?? 0;
          // sayaç uyarı başında; ateşlenince yeniden kurulmasın diye ilk adım serbest
          const n = Math.round((at / 1000) * 60);
          for (let i = 0; i < n; i++) {
            if (!free && !(atk === 'dash' && B[0].dash > 0)) pin();
            hold(atk);
            G.step(1 / 60);
            G.render();
          }
        } else await tick(Math.round((at / 1000) * 60));
        return B.map((e) => `${e.spr.frame.name} dx ${Math.round(e.x - p.x)}`);
      },
      { name, type, atk, at, side, free },
    );
    await pg.waitForTimeout(500);
    await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
    console.log(`${name}: ${r}`);
    await ctx.close();
  }
await b.close();
stop();
console.log(`kareler: ${OUT} · hata ${errs.length}`, errs.slice(0, 3));
process.exit(errs.length || bad ? 1 : 0);
