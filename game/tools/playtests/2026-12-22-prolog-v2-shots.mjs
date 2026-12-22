// Prolog v2 (Cenk 2026-12-22; art/prolog-scenes.ts): yeni sahneler gerçek ekranda, eski kareleriyle yan yana.
//   DIST=<dist> node game/tools/playtests/2026-12-22-prolog-v2-shots.mjs [klasör]   (varsayılan docs/generated/prolog-v2)
//   ONLY=tel,kare,pc,kadro,eski,olcum  PERSONA=pinar   (olcum: açılış ve kare süresi, 4× yavaş işlemci)
// Çıktı: tel/ (390 kareleri, gif için), telefon-<g>.png, pc-*.png, kadro ve önce/sonra kareleri (1×).
// Tek tarayıcı, sanal saat. Sessiz: ?test, --mute-audio, of_mute=1. Önce `npm run game:build`.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/prolog-v2')),
  DIST = path.resolve(process.env.DIST || path.join(here, 'dist')),
  ONLY = process.env.ONLY?.split(','),
  PERSONA = process.env.PERSONA || 'pinar',
  SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
mkdirSync(path.join(OUT, 'tel'), { recursive: true });
const want = (n) => !ONLY || ONLY.includes(n);

const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn(
  process.execPath,
  [
    path.join(here, '../node_modules/vite/bin/vite.js'),
    'preview',
    '--port',
    String(PORT),
    '--strictPort',
    '--outDir',
    DIST,
  ],
  { cwd: here },
);
const stop = () => server.exitCode === null && server.kill();
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 60000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];

async function open(w, h, dpr) {
  const touch = w < h,
    ctx = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: dpr,
      hasTouch: touch,
      isMobile: touch,
    }),
    pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${w} PAGE ${e.message}`));
  await pg.addInitScript((s) => {
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&ocak=0&seed=7`);
  await pg.waitForFunction(() => ['Title', 'Modes'].some((k) => window.__ofis?.scene.isActive(k)));
  await pg.waitForTimeout(400);
  return { ctx, pg };
}
/** ara sahneyi aç, oyunun saatini durdur; `run(ms)` ile yürüt */
const cut = (pg, persona, scs, ev = false) =>
  pg.evaluate(
    async ([persona, scs, ev]) => {
      const g = window.__ofis,
        { MORNING, EVENING } = window.__ofisData,
        list = scs.map((s) => (ev ? EVENING : MORNING).find((c) => c.sc === s));
      g.scene.getScenes(true)[0].scene.start('Cut', { list, persona, ev, onDone: () => {} });
      await new Promise((r) => setTimeout(r, 60));
      g.loop.stop();
      let lt = g.loop.time;
      window.__run = (ms, step = 40) => {
        for (let t = 0; t < ms; t += step) g.step((lt += step), step);
      };
    },
    [persona, scs, ev],
  );
const run = (pg, ms, step) => pg.evaluate(([m, s]) => window.__run(m, s), [ms, step]);
const next = (pg) =>
  pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut');
    if (C.typing) C.next();
    C.next();
  });
const snap = (pg, f) => pg.screenshot({ path: path.join(OUT, f) });
const SC = ['home', 'metro', 'turnike'];

if (want('tel')) {
  const { ctx, pg } = await open(390, 844, 3);
  await cut(pg, PERSONA, SC);
  let n = 0;
  for (const [i, ms] of [8200, 5200, 4600].entries()) {
    if (i) await next(pg);
    for (let t = 0; t < ms; t += 80) {
      await run(pg, 80, 40);
      await snap(pg, `tel/${String(n++).padStart(3, '0')}.png`);
    }
  }
  console.log('tel', n, 'kare');
  await ctx.close();
}
for (const [w, h, d] of [
  [390, 844, 3],
  [320, 568, 2],
  [375, 812, 3],
  [402, 874, 3],
  [1440, 900, 1],
  [1920, 1080, 1],
  [1440, 900, 2],
]) {
  if (!want(w < h ? 'kare' : 'pc')) continue;
  const { ctx, pg } = await open(w, h, d);
  await cut(pg, PERSONA, ['home', 'metro', 'levent', 'turnike']);
  for (const [i, ms] of [6200, 2400, 1200, 3200].entries()) {
    if (i) await next(pg);
    await run(pg, ms);
    await snap(pg, `${w < h ? 'telefon' : 'pc'}-${w}${d === 2 && w > h ? '-2x' : ''}-${i}.png`);
  }
  console.log(w, h, d);
  await ctx.close();
}
if (want('eski') || want('kadro')) {
  const { ctx, pg } = await open(390, 844, 3);
  // önce: eski sahne fonksiyonları (160×90) · sonra: yeni sahneler (288×162)
  const grab = (persona, sc, t, old, ev = false) =>
    pg.evaluate(
      ([persona, sc, t, old, ev]) => {
        const g = window.__ofis,
          { MORNING } = window.__ofisData;
        if (window.__p !== persona + ev) {
          if (g.scene.isActive('Cut')) g.scene.stop('Cut');
          g.scene.start('Cut', { list: MORNING, persona, ev, onDone: () => {} });
          g.step((window.__lt = (window.__lt ?? g.loop.time) + 16), 16);
          g.step((window.__lt += 16), 16);
          window.__p = persona + ev;
        }
        const C = g.scene.getScene('Cut'),
          c = MORNING.find((q) => q.sc === sc);
        if (!old) return g.textures.get(C.drawPanel(c, t)).getSourceImage().toDataURL();
        const cv = document.createElement('canvas');
        cv.width = 160;
        cv.height = 90;
        C.SC[sc](cv.getContext('2d'), t, { ev });
        return cv.toDataURL();
      },
      [persona, sc, t, old, ev],
    );
  const put = (f, url) => writeFileSync(path.join(OUT, f), Buffer.from(url.split(',')[1], 'base64'));
  await pg.evaluate(() => window.__ofis.loop.stop());
  mkdirSync(path.join(OUT, 'kare'), { recursive: true });
  if (want('eski'))
    for (const p of ['pinar', 'mahmut'])
      for (const [sc, ts] of Object.entries({
        home: [0.6, 2.6, 4.9, 6.2],
        metro: [0.4, 2.4],
        turnike: [1.3, 3.2],
      }))
        for (const t of ts)
          for (const old of [true, false])
            put(`kare/${p}-${sc}-${t}-${old ? 'once' : 'sonra'}.png`, await grab(p, sc, t, old));
  if (want('kadro')) {
    const ids = await pg.evaluate(() => Object.keys(window.__ofisData.PERSONA));
    for (const p of ids)
      for (const t of [0.4, 2.4]) put(`kare/kadro-${p}-${t}.png`, await grab(p, 'metro', t, false));
    console.log('kadro', ids.join());
  }
  await ctx.close();
}
if (want('olcum')) {
  const { ctx, pg } = await open(390, 844, 3),
    cdp = await ctx.newCDPSession(pg);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const r = await pg.evaluate(async () => {
    const g = window.__ofis,
      { MORNING, EVENING, EVENING_FRI, MID, PERSONA } = window.__ofisData,
      res = {},
      // gerçek kare temposu: beklemeden sürülürse GPU kuyruğu tıkanır, sahte 300 ms'lik kareler çıkar
      paced = async (n) => {
        const out = [];
        for (let i = 0; i < n; i++) {
          out.push(step());
          await new Promise((r) => requestAnimationFrame(r));
        }
        return out;
      };
    let lt = (g.loop.stop(), g.loop.time);
    const step = () => {
      const a = performance.now();
      g.step((lt += 16), 16);
      return performance.now() - a;
    };
    for (const [ad, persona, scs] of [
      ['eski sahne', 'pinar', ['levent', 'street']],
      ['yeni pinar', 'pinar', ['home', 'metro', 'turnike']],
      ['yeni mahmut', 'mahmut', ['home', 'metro', 'turnike']],
    ]) {
      const list = scs.map((s) => MORNING.find((c) => c.sc === s)).filter(Boolean);
      g.scene.start('Cut', { list, persona, onDone: () => {} });
      const first = [step(), step()].map(Math.round),
        C = g.scene.getScene('Cut'),
        ms = await paced(160);
      const nexts = [];
      for (let k = 1; k < list.length; k++) {
        if (C.typing) C.next();
        C.next();
        nexts.push(Math.round(Math.max(...(await paced(3)))));
      }
      const late = (await paced(120)).sort((x, y) => x - y);
      res[ad] = {
        acilis: first,
        isinmaEnUzun: Math.round(Math.max(...ms)),
        panelGecisi: nexts,
        kareOrta: +late[60].toFixed(1),
        kareP95: +late[114].toFixed(1),
      };
      g.scene.stop('Cut');
      step();
    }
    // her sahne × 11 persona: hata ve boş kare yok (day.mjs ile aynı denetim)
    const all = [...MORNING, ...EVENING, ...EVENING_FRI, ...Object.values(MID).flat()],
      bad = [];
    for (const persona of Object.keys(PERSONA)) {
      g.scene.start('Cut', { list: all, persona, onDone: () => {} });
      step();
      step();
      const C = g.scene.getScene('Cut');
      for (const c of all)
        for (const t of [0, 1.3, 3.1])
          try {
            const T = g.textures.get(C.drawPanel(c, t)),
              d = T.getContext().getImageData(0, 0, T.width, T.height).data,
              cols = new Set();
            for (let i = 0; i < d.length; i += 4 * 37) cols.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
            if (cols.size < 4 && c.sc !== 'black') bad.push(`${persona}:${c.sc}@${t}`);
          } catch (e) {
            bad.push(`${persona}:${c.sc}: ${e.message}`);
          }
      g.scene.stop('Cut');
      step();
    }
    return { res, panel: all.length, bad: bad.slice(0, 6) };
  });
  console.log(JSON.stringify(r, null, 1));
  if (r.bad.length) errs.push(...r.bad);
  await ctx.close();
}
await b.close();
stop();
console.log(errs.length ? `HATA ${JSON.stringify(errs.slice(0, 5))}` : 'hata yok');
process.exit(errs.length ? 1 : 0);
