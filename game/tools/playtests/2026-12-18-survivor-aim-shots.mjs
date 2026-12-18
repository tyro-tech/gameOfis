// Survivor "A — Nişan" (modes.json aims, systems/aim-modes.ts) kare dizileri: Mülakat Günü'nde Ataş baktığı yöne seri,
// Kartvizit gidiş-dönüş (bumerang), Ice Latte yay + buz. Telefon 402×874 (DPR 3, dokunmatik) ve PC 1920×1080. Her
// silah için kahraman sağ üste yürür, durur (bakış korunur), silah atınca 4–5 kare; ayrıca kareleri yan yana şerit.
// Bumerangda (`first`) yalnız ilk yelpaze: sonraki atış bekletilir, dönüş ve yakalanma anı ölçülür.
// Önce `npm run game:build`. Sessiz (?test, --mute-audio, of_mute=1). Süre bütçesi yok: sabit adımla simülasyon.
//   node game/tools/playtests/2026-12-18-survivor-aim-shots.mjs [klasör]   (DIST=<dist>, SEED=7, TAG=after)
//   → <klasör>/<TAG>-<402|pc>-<silah>-<1..4>.png, <TAG>-<402|pc>-<silah>-strip.png, <TAG>-probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/survivor-aim'));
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
const VIEWS = [
  ['402', { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }],
  ['pc', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }],
];
/** silah, persona, kareler arası sim sn (atıştan sonra), bakış yönü (joystick) */
const WEAPONS = [
  { id: 'atas', persona: 'pinar', at: [0.05, 0.2, 0.4, 0.6], dir: [1, -0.6] },
  // bumerang: yalnız ilk yelpaze (`first`: sonraki atış bekletilir), dönüş ve yakalanma ölçülür
  { id: 'kartvizit', persona: 'serkan', at: [0.2, 0.8, 1.4, 2.0, 2.6], dir: [1, -0.4], first: true },
  { id: 'latte', persona: 'pinar', at: [0.1, 0.35, 0.6, 0.9], dir: [1, -0.4] },
  { id: 'altinkv', persona: 'serkan', at: [0.2, 0.8, 1.4, 2.0, 2.6], dir: [1, -0.4], first: true },
  { id: 'venti', persona: 'pinar', at: [0.1, 0.4, 0.7, 1.0], dir: [1, -0.4] },
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = { dist: DIST, seed: SEED, tag: TAG };
const errs = [];

async function open(name, ctxOpt, data) {
  const ctx = await b.newContext(ctxOpt);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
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
  await pg.evaluate((d) => window.__ofis.scene.getScene('Title').scene.start('Game', d), data);
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    null,
    { timeout: 20000 },
  );
  return { ctx, pg };
}

for (const [name, ctxOpt] of VIEWS)
  for (const W of WEAPONS) {
    const { ctx, pg } = await open(name, ctxOpt, { persona: W.persona, seed: SEED, manual: true, iv: true });
    await pg.waitForTimeout(300);
    // kart kapalı, yalnız bu silah (sv 3), 25 oyun sn düşman birikir; sonra baktığı yöne 1 sn yürü, dur
    const p0 = await pg.evaluate(
      ({ id, dir, first }) => {
        const G = window.__ofis.scene.getScene('Game');
        G.iv.card = 0;
        // terfi kartı: profil yolu görünsün diye seçimden sonra yalnız bu silah, değiştiricisiz (Tadil/imza kendi
        // nişanını getirebilir: Hedefli Network, Dönüş Yaparız)
        window.__pick = () => {
          if (G.choosing) G.choose(G.options[0]);
          G.w = { [id]: 3 };
          G.f2.mod = {};
          G.f2.kmod = {};
        };
        G.w = { [id]: 3 };
        G.wt = {};
        const run = (sec, joy) => {
          for (let k = 0; k < sec * 20 && !G.over; k++) {
            G.joy = joy && joy(k);
            G.step(1 / 20);
            G.p.hp = G.p.maxHp;
            window.__pick();
          }
        };
        window.__pick();
        run(25, (k) => ({
          ox: 200,
          oy: 400,
          x: 200 + Math.cos(k / 30) * 40,
          y: 400 + Math.sin(k / 30) * 40,
        }));
        run(1, () => ({ ox: 200, oy: 400, x: 200 + dir[0] * 40, y: 400 + dir[1] * 40 }));
        G.joy = null;
        // atışı bekle: yeni mermi doğana dek
        const n0 = G.shots.length;
        G.shots.forEach((s) => (s.__old = true));
        for (let k = 0; k < 200 && !G.shots.some((s) => !s.__old && s.w === id); k++) {
          G.step(1 / 60);
          G.p.hp = G.p.maxHp;
          window.__pick();
        }
        G.__fireT = G.rt;
        // ilk yelpaze: kimlikleri tut, dönüş (ilk `back`) ve son kartın kalkış anı (yakalandı mı, ömür mü)
        const vol = G.shots.filter((s) => !s.__old && s.w === id);
        G.__vol = { set: new Set(vol), backAt: null, goneAt: null, caught: 0, expired: 0, maxD: 0 };
        window.__tick = () => {
          G.step(1 / 60);
          G.p.hp = G.p.maxHp;
          window.__pick();
          if (first) G.wt[id] = 99;
          const V = G.__vol,
            t = +(G.rt - G.__fireT).toFixed(3);
          for (const s of V.set) {
            const live = G.shots.includes(s) && !s.dead;
            if (live) {
              V.maxD = Math.max(V.maxD, Math.hypot(s.x - G.p.x, s.y - G.p.y));
              if (s.back && V.backAt === null) V.backAt = t;
            } else {
              V.set.delete(s);
              if (s.bo && s.bo.age < s.bo.maxLife - 1e-6) V.caught++;
              else V.expired++;
              if (!V.set.size) V.goneAt = t;
            }
          }
        };
        return {
          n0,
          fired: G.shots.filter((s) => !s.__old).length,
          dx: +G.p.dx.toFixed(2),
          dy: +G.p.dy.toFixed(2),
          en: G.en.length,
          aim: G.cfg.mode,
        };
      },
      { id: W.id, dir: W.dir, first: !!W.first },
    );
    const seq = [];
    for (const [i, at] of W.at.entries()) {
      seq.push(
        await pg.evaluate(
          ({ at, id }) => {
            const G = window.__ofis.scene.getScene('Game');
            while (G.rt - G.__fireT < at) window.__tick();
            const mine = G.shots.filter((s) => s.w === id && !s.__old);
            return {
              t: +(G.rt - G.__fireT).toFixed(2),
              shots: mine.map((s) =>
                s.T
                  ? [Math.round(s.tx - G.p.x), Math.round(s.ty - G.p.y), +(s.t / s.T).toFixed(2)]
                  : [Math.round(s.x - G.p.x), Math.round(s.y - G.p.y), !!s.back],
              ),
              puddles: G.puddles.filter((q) => q.ice).length,
              vol: { ...G.__vol, set: G.__vol.set.size, maxD: Math.round(G.__vol.maxD) },
            };
          },
          { at, id: W.id },
        ),
      );
      await pg.waitForTimeout(250);
      await pg.screenshot({ path: path.join(OUT, `${TAG}-${name}-${W.id}-${i + 1}.png`) });
    }
    probe[`${name}-${W.id}`] = { ...p0, seq };
    const v = seq[seq.length - 1].vol;
    if (W.first)
      console.log(
        `${name} ${W.id}: ateş ${p0.fired}, dönüş ${v.backAt ?? '-'} sn, son kart ${v.goneAt ?? 'havada'} sn,` +
          ` yakalanan ${v.caught}, ömürden ${v.expired}, en uzak ${v.maxD} px`,
      );
    await ctx.close();
    // şerit: kareler yan yana (kahramanın çevresi, kare başına alt yazı t)
    const imgs = W.at.map((_, i) =>
      readFileSync(path.join(OUT, `${TAG}-${name}-${W.id}-${i + 1}.png`)).toString('base64'),
    );
    const pc = name === 'pc',
      cw = pc ? 640 : 402,
      ch = pc ? 420 : 520;
    const sctx = await b.newContext({
      viewport: { width: cw * W.at.length + 10 * (W.at.length - 1), height: ch + 28 },
      deviceScaleFactor: 1,
    });
    const sp = await sctx.newPage();
    const fullW = pc ? 1920 : 402,
      fullH = pc ? 1080 : 874;
    await sp.setContent(
      `<body style="margin:0;background:#15171c;display:flex;gap:10px;font:14px monospace;color:#eee">${imgs
        .map(
          (d, i) =>
            `<div><div style="width:${cw}px;height:${ch}px;overflow:hidden;position:relative"><img src="data:image/png;base64,${d}" style="position:absolute;width:${fullW}px;height:${fullH}px;left:${-(fullW - cw) / 2}px;top:${-(fullH - ch) / 2}px;image-rendering:pixelated"></div><div style="padding:4px">${W.id} t=${seq[i].t}s</div></div>`,
        )
        .join('')}</body>`,
    );
    await sp.waitForTimeout(200);
    await sp.screenshot({ path: path.join(OUT, `${TAG}-${name}-${W.id}-strip.png`) });
    await sctx.close();
  }
probe.errs = errs;
writeFileSync(path.join(OUT, `${TAG}-probe.json`), JSON.stringify(probe, null, 1));
await b.close();
stop();
console.log(`kareler: ${OUT} · hata ${errs.length}`);
if (errs.length) {
  console.error(errs.join('\n'));
  process.exit(1);
}
