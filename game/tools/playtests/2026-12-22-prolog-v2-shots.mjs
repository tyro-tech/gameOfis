// Prolog v2 (Cenk 2026-12-22; art/prolog-scenes.ts): yeni sahneler gerçek ekranda, uzun kadrajla.
//   DIST=<dist> node game/tools/playtests/2026-12-22-prolog-v2-shots.mjs [klasör]   (varsayılan docs/generated/prolog-v2)
//   ONLY=tel,kare,pc,sigma,olcum  SCENES=home,bus,…  PERSONA=pinar  EV=1 (akşam)   (sigma: PC'de her panelin yazısı satıra sığar mı; olcum: açılış ve kare süresi, 4× yavaş işlemci)
// Çıktı: tel/ (390 kareleri, gif için), kare/<en>-<sahne>-<persona>.png, pc-<en>-<sahne>.png.
// Tek tarayıcı, sanal saat. Sessiz: ?test, --mute-audio, of_mute=1. Önce `npm run game:build`.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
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
const read = (f) => JSON.parse(readFileSync(path.join(here, `src/data/${f}.json`), 'utf8')),
  ride = read('commute').ride,
  FACT = {
    bus: ['pinar', 'yagmur'],
    dolmus: ['mahmut', 'kalabalik'],
    servis: ['ibo', 'koltuk'],
    traffic: ['huseyin', 'trafik'],
  };
/** Sahnenin gerçek paneli: sabah/akşam listesinden ya da yol metninden (`data/commute.json`). */
const panelOf = (sc, persona) => {
  if (FACT[sc]) {
    const r = ride[persona]?.sc === sc ? ride[persona] : ride[FACT[sc][0]],
      f = read('commute').factors.find((q) => q.id === FACT[sc][1]),
      up = (w) => w[0].toLocaleUpperCase('tr') + w.slice(1),
      t = f.t.replace(/\{(ARAC|ICINDE)\}/g, (_, k, at) => {
        const w = k === 'ARAC' ? r.arac : r.icinde;
        return at === 0 || f.t[at - 2] === '.' ? up(w) : w;
      });
    return { sc, meta: r.meta, t, q: f.q, wx: f.wx };
  }
  if (sc === 'black')
    return { sc, meta: '', t: '', q: read('evening_fri').find((c) => c.sc === sc).q, alarm: 1 };
  if (sc === 'street')
    return (
      read('twists')
        .flat()
        .find((c) => c.sc === sc && c.id === 'sekerfab') ?? { sc, meta: '', t: '' }
    );
  return [...read('morning'), ...read('evening'), ...Object.values(read('mid')).flat()].find(
    (c) => c.sc === sc,
  );
};
/** ara sahneyi aç, oyunun saatini durdur; `run(ms)` ile yürüt (kapak kapalıyken geçen kareler sayılmaz) */
const cut = (pg, persona, scs, ev = false) =>
  pg.evaluate(
    async ([persona, list, ev]) => {
      const g = window.__ofis;
      g.scene.getScenes(true)[0].scene.start('Cut', { list, persona, ev, onDone: () => {} });
      await new Promise((r) => setTimeout(r, 60));
      g.loop.stop();
      let lt = g.loop.time;
      window.__run = (ms, step = 40) => {
        const C = g.scene.getScene('Cut');
        for (let n = 0; C.wait && n < 900; n++) g.step((lt += 16), 16);
        for (let t = 0; t < ms; t += step) g.step((lt += step), step);
      };
    },
    [persona, scs.map((sc) => panelOf(sc, persona)), ev],
  );
const run = (pg, ms, step) => pg.evaluate(([m, s]) => window.__run(m, s), [ms, step]);
const next = (pg) =>
  pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut');
    if (C.typing) C.next();
    C.next();
  });
const snap = (pg, f) => pg.screenshot({ path: path.join(OUT, f) });
/** sahne → kare anı (ms) */
const WHEN = {
  home: 4900,
  metro: 2400,
  turnike: 3200,
  street: 900,
  escal: 1400,
  levent: 1200,
  bus: 2000,
  dolmus: 1800,
  servis: 3500,
  traffic: 2600,
  black: 2800,
  cay: 1800,
  office: 1200,
  inbox: 5000,
  yemek: 4200,
  yemek2: 2600,
  bedoMail: 1000,
  bedoArr: 3600,
  gmElev: 3000,
  gmRev: 4200,
  perf: 4400,
};
const SC = process.env.SCENES?.split(',') ?? Object.keys(WHEN);
mkdirSync(path.join(OUT, 'kare'), { recursive: true });

if (want('tel')) {
  const { ctx, pg } = await open(390, 844, 3);
  await cut(pg, PERSONA, SC, !!process.env.EV);
  let n = 0;
  for (const i of SC.keys()) {
    if (i) await next(pg);
    for (let t = 0; t < 5200; t += 100) {
      await run(pg, 100, 50);
      await snap(pg, `tel/${String(n++).padStart(3, '0')}.png`);
    }
  }
  console.log('tel', n, 'kare');
  await ctx.close();
}
for (const [w, h, d] of [
  [390, 844, 3],
  [320, 568, 2],
  [375, 667, 2],
  [430, 932, 3],
  [360, 800, 3],
  [1440, 900, 1],
  [1920, 1080, 1],
]) {
  if (!want(w < h ? 'kare' : 'pc') || (process.env.W && !process.env.W.split(',').includes(String(w))))
    continue;
  const { ctx, pg } = await open(w, h, d);
  await cut(pg, PERSONA, SC, !!process.env.EV);
  for (const [i, sc] of SC.entries()) {
    if (i) await next(pg);
    await run(pg, WHEN[sc]);
    // yazı tamamlanmış hâli de sığmalı
    await pg.evaluate(() => {
      const C = window.__ofis.scene.getScene('Cut');
      if (C.typing) C.next();
      window.__run(40);
    });
    await snap(pg, w < h ? `kare/${w}-${sc}-${PERSONA}.png` : `pc-${w}-${sc}.png`);
  }
  console.log(w, h, d);
  await ctx.close();
}
// twist ve final panelleri (`__ofisData`'da yok)
const EXTRA = [...read('twists').flat(), ...Object.values(read('final')).flat()].filter(
  (c) => c?.sc && c.meta && c.t,
);
if (want('sigma'))
  for (const [w, h, d] of [
    [1440, 900, 1],
    [1440, 900, 2],
    [1920, 1080, 1],
    [1366, 768, 1],
    [1280, 720, 1],
    [1024, 768, 1],
    [844, 390, 3],
  ]) {
    const { ctx, pg } = await open(w, h, d);
    const r = await pg.evaluate(async (extra) => {
      const g = window.__ofis,
        { MORNING, EVENING, EVENING_FRI, MID, PERSONA } = window.__ofisData,
        list = [...MORNING, ...EVENING, ...EVENING_FRI, ...Object.values(MID).flat(), ...extra],
        size = {},
        over = [];
      let pic;
      for (const persona of Object.keys(PERSONA)) {
        g.scene.getScenes(true)[0].scene.start('Cut', { list, persona, onDone: () => {} });
        await new Promise((q) => setTimeout(q, 80));
        const C = g.scene.getScene('Cut');
        pic = +((C.wide.img.displayWidth * C.cameras.main.zoom) / g.scale.width).toFixed(2);
        for (let i = 0; i < list.length; i++) {
          C.i = i;
          C.showPanel();
          const B = C.rb ?? C.body,
            Q = C.rq ?? C.quote;
          if (!C.rb) C.body.setText(C.full);
          if (!C.rq) C.quote.setText(C.fullQ);
          const end = Math.max(C.full ? B.y + B.height : 0, C.fullQ ? Q.y + Q.height : 0),
            px = C.body.style.fontSize;
          size[px] = (size[px] ?? 0) + 1;
          if (end > C.textEnd + 0.5) over.push(`${persona} ${list[i].meta} +${Math.round(end - C.textEnd)}`);
        }
      }
      return {
        resim: pic,
        k: g.scene.getScene('Cut').cameras.main.zoom,
        size,
        tasan: over.length,
        over: over.slice(0, 4),
      };
    }, EXTRA);
    console.log(w, h, d, JSON.stringify(r));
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
      ['ofis', 'pinar', ['cay', 'office', 'inbox', 'bedoMail']],
      ['boss öncesi', 'serkan', ['yemek2', 'bedoArr', 'gmElev', 'gmRev']],
      ['yeni pinar', 'pinar', ['home', 'bus', 'levent', 'turnike']],
      ['pinar akşam yolu', 'pinar', ['escal', 'metro', 'street', 'servis', 'traffic']],
      ['yeni mahmut', 'mahmut', ['home', 'dolmus', 'levent', 'turnike']],
    ]) {
      const list = scs.map((s) => MORNING.find((c) => c.sc === s) ?? { sc: s, meta: '', t: '.' });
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
