#!/usr/bin/env node
// Yükleme ekranı (#boot, asansör) kareleri, yerleşim denetimi ve kare hızı (--fps için önce: npm run game:build). Sessiz.
// Kullanım (repo kökünden):
//   node game/tools/boot-shots.mjs [klasör=docs/generated/boot-lift]          → tablo.png + ekran başına üst üste binme
//   node game/tools/boot-shots.mjs --fps [dist klasörü ...=game/dist]         → WebKit ve Chromium kare hızı (390×844 @3x)
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { bootOverlaps, BOOT_VIEWS } from '../tests/boot-layout.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};
/** klasörler sırayla denenir (kareler derlemesiz: game/index.html + game/public) */
const serve = (...dirs) =>
  new Promise((res) => {
    const srv = createServer(async (q, r) => {
      const rel = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html');
      try {
        const body = await Promise.any(dirs.map((d) => readFile(path.join(d, rel))));
        const ext = path.extname(rel);
        r.writeHead(200, { 'content-type': TYPES[ext] ?? (ext ? `image/${ext.slice(1)}` : 'text/plain') });
        r.end(body);
      } catch {
        r.writeHead(404).end();
      }
    }).listen(0, () => res({ url: `http://localhost:${srv.address().port}`, stop: () => srv.close() }));
  });
const newPage = async (b, w, h, dpr, o = {}) => {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: dpr,
    serviceWorkers: 'block',
    ...o,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => console.log('ERR', e.message));
  await pg.addInitScript(() => localStorage.setItem('of_mute', '1'));
  return pg;
};

if (args[0] === '--fps') {
  const dirs = args.slice(1).length ? args.slice(1) : [path.join(root, 'game/dist')];
  for (const [name, type] of [
    ['webkit', webkit],
    ['chromium', chromium],
  ])
    for (const dir of dirs)
      for (const game of [false, true]) {
        const s = await serve(path.resolve(dir));
        const b = await type.launch(name === 'chromium' ? { args: ['--mute-audio'] } : {});
        const pg = await newPage(b, 390, 844, 3);
        // yalnız ekran (oyun modülü yok) ya da oyunla birlikte gerçek açılış
        if (!game) await pg.route('**/assets/index-*.js', (r) => r.abort());
        await pg.goto(`${s.url}/?test&cover`);
        const r = await pg.evaluate(
          (drive) =>
            new Promise((res) => {
              const dt = [];
              let last = performance.now();
              const t0 = last;
              const f = (t) => {
                dt.push(t - last);
                last = t;
                const e = t - t0;
                if (drive && window.__lift) {
                  window.__lift.took = true;
                  window.__lift.show(e / 3000);
                }
                if (e < 4400 && document.getElementById('boot') && !document.querySelector('#boot.out'))
                  return requestAnimationFrame(f);
                const d = dt.slice(2).sort((a, b) => a - b);
                const sum = d.reduce((a, v) => a + v, 0);
                res({
                  fps: +((1000 * d.length) / sum).toFixed(1),
                  p95: +d[Math.floor(d.length * 0.95)].toFixed(1),
                  max: +d.at(-1).toFixed(0),
                });
              };
              requestAnimationFrame(f);
            }),
          !game,
        );
        console.log(
          name.padEnd(8),
          path.basename(dir).padEnd(10),
          game ? 'oyunla  ' : 'tek ekran',
          JSON.stringify(r),
        );
        await b.close();
        s.stop();
      }
  process.exit(0);
}

const out = path.resolve(args[0] ?? path.join(root, 'docs/generated/boot-lift'));
mkdirSync(out, { recursive: true });
const s = await serve(path.join(root, 'game'), path.join(root, 'game/public'));
const b = await chromium.launch({ args: ['--mute-audio'] });
const shots = [];
let bad = 0;
/** kat `f`; `ms`: kapı açılalı geçen süre (kare o anda kilitlenir), yoksa kapalı */
const shoot = async (label, w, h, dpr, f, ms = null, o = {}) => {
  const pg = await newPage(b, w, h, dpr, o);
  await pg.route('**/src/main.ts', (r) => r.abort());
  await pg.goto(s.url);
  if (o.safe) await pg.addStyleTag({ content: `:root{--sat:${o.safe}px!important}` });
  await pg.waitForSelector('#boot.in');
  await pg.evaluate(
    ([f, ms]) => {
      window.__lift.took = true;
      document.querySelector('#boot small').textContent = 'Toplantı, toplantıya erteleniyor…';
      document.getElementById('boot').getBoundingClientRect(); // geçişler başlasın
      window.__lift.show((f - 1) / 23);
      document.getElementById('boot').getBoundingClientRect(); // geçişler başlasın
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = ms ?? 480;
      }
    },
    [f, ms],
  );
  const hit = await bootOverlaps(pg);
  if (hit.length) bad++;
  console.log(`${hit.length ? 'BİNME' : 'OK   '} ${label} ${hit.join(', ')}`);
  shots.push({ label, w, h, data: (await pg.screenshot()).toString('base64') });
  await pg.context().close();
};
await shoot('Telefon 390×844, kat 1', 390, 844, 2, 1, null, { safe: 47 });
await shoot('kat 14', 390, 844, 2, 14, null, { safe: 47 });
await shoot('kat 24, kapı açılırken', 390, 844, 2, 24, 190, { safe: 47 });
await shoot('kapı açık', 390, 844, 2, 24, 900, { safe: 47 });
for (const [w, h, safe] of BOOT_VIEWS.filter(([, h]) => h !== 844))
  for (const f of [w === 1440 || w === 320 ? 14 : 0, 24])
    if (f)
      await shoot(`${w}×${h}, ${f === 24 ? 'kapı açık' : `kat ${f}`}`, w, h, 1.5, f, f === 24 ? 900 : null, {
        safe,
      });
await shoot('hareketi azalt, açılırken', 390, 844, 1.5, 24, 200, { reducedMotion: 'reduce', safe: 47 });
const pg = await b.newPage({ viewport: { width: 2100, height: 100 } });
await pg.setContent(
  `<body style="margin:0;background:#e9e6dc;font:600 15px system-ui;display:flex;flex-wrap:wrap;gap:20px;padding:20px;align-items:flex-end">${shots
    .map(({ label, w, h, data }) => {
      const k = w > h ? Math.min(1, 640 / w) : Math.min(1.2, 640 / h);
      return `<figure style="margin:0"><img width="${w * k}" src="data:image/png;base64,${data}" style="display:block"><figcaption>${label}</figcaption></figure>`;
    })
    .join('')}`,
);
await pg.waitForTimeout(200);
await pg.screenshot({ path: path.join(out, 'tablo.png'), fullPage: true });
await b.close();
s.stop();
console.log(path.join(out, 'tablo.png'));
process.exit(bad ? 1 : 0);
