#!/usr/bin/env node
// Survivor yoğunluk ölçümü (survivor gap §F, docs/engineering/2026-12-18-survivor-density-perf.md).
// Derlenmiş sürüm (önce: npm run game:build), headless Chromium 402×874 DPR 3 (iPhone dikey), GPU (Metal) açık.
// Oyun `manual: true` ile hızlı sarılır (step 1/20, kahraman çember yürür, can %60 altında dolar, kart ilk seçenek);
// her durakta gerçek döngüye bırakılır (`manual = false`) ve CDP CPU kısma (1×/4×/6×) altında rAF kare süresi ölçülür.
// Durak: 10:00, 12:00, 14:00, 16:00, boss (16:00 sonrası ilk boss sahada), 17:00, 17:30. Ölçü: fps ort, p5 fps
// (= kare süresi p95), kare süresi p50/p95, adım işi (prestep→postrender ms), simülasyon hızı (Δrt / gerçek sn; < 1 =
// MAX_STEPS kesiyor), düşman (toplam canlı / görüşte), mermi (kahraman shots+beams+posts, boss ebul), parçacık
// (kıvılcım + ölüm pikseli + efekt), zemin lekesi, çizim çağrısı (WebGL draw* sayacı, kare başına).
// Sessiz: ?test, of_mute=1, --mute-audio. Oyun kaynağına dokunmaz.
//
// Kullanım (kökten):
//   node game/tools/perf/density-bench.mjs                      iv + hikâye, 1×/4×/6×, 5 sn
//   MODES=iv RATES=4 SECS=8 node game/tools/perf/density-bench.mjs
//   OUT=docs/generated/survivor-density SHOTS=1 node game/tools/perf/density-bench.mjs   (iv kareleri: 14:00 sonrası)
//   DIST=game/dist-b TAG=b node …                               başka derleme (A/B)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '../..');
const DIST = path.resolve(process.env.DIST ?? path.join(gameDir, 'dist'));
const OUT = path.resolve(process.env.OUT ?? path.join(gameDir, '../docs/generated/survivor-density'));
const SECS = +(process.env.SECS ?? 5);
const RATES = (process.env.RATES ?? '1,4,6').split(',').map(Number);
const MODES = (process.env.MODES ?? 'iv,story').split(',');
const SEED = +(process.env.SEED ?? 7);
const SHOTS = process.env.SHOTS === '1';
const TAG = process.env.TAG ?? 'a';
const DPR = +(process.env.DPR ?? 3);
// sarma botu boss'u kendi devirmekte zayıf; gerçek oyuncu gibi boss en çok bu kadar gerçek sn sahada kalır (yığılmasın)
const BOSS_LIFE = +(process.env.BOSS_LIFE ?? 45);
// PROFILE=17:00 → o durakta ilk kısma penceresinde CDP CPU profili (en çok öz süre alan işlevler; adlar için
// küçültmesiz derleme: npx vite build --minify false --outDir dist-prof, DIST=game/dist-prof)
const PROFILE = process.env.PROFILE ?? '';
const STOPS = ['10:00', '12:00', '14:00', '16:00', 'boss', '17:00', '17:30'];
mkdirSync(OUT, { recursive: true });

/** kare süreleri (ms) → özet; saf. p5 fps = 1000 / kare süresi p95 */
export function summarize(ft) {
  const s = [...ft].sort((a, b) => a - b),
    q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0,
    sum = ft.reduce((a, b) => a + b, 0) || 1;
  return {
    frames: ft.length,
    fps: +((1000 * ft.length) / sum).toFixed(1),
    p5fps: +(1000 / (q(0.95) || 1)).toFixed(1),
    ftP50: +q(0.5).toFixed(1),
    ftP95: +q(0.95).toFixed(1),
    over20: ft.filter((x) => x > 20).length,
  };
}

/** CPU profili → öz süreye göre ilk n işlev (ad · dosya:satır · ms · %); saf */
export function topSelf(profile, n) {
  const dt = new Map(),
    { samples, timeDeltas, nodes } = profile,
    byId = new Map(nodes.map((x) => [x.id, x]));
  for (let i = 0; i < samples.length; i++)
    dt.set(samples[i], (dt.get(samples[i]) ?? 0) + (timeDeltas[i] ?? 0));
  const agg = new Map();
  let total = 0;
  for (const [id, us] of dt) {
    const cf = byId.get(id).callFrame,
      key = `${cf.functionName || '(anon)'} · ${path.basename(cf.url || '-')}:${cf.lineNumber + 1}`;
    agg.set(key, (agg.get(key) ?? 0) + us);
    total += us;
  }
  return [...agg]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(
      ([k, us]) =>
        `${(us / 1000).toFixed(0).padStart(6)} ms ${((100 * us) / total).toFixed(1).padStart(5)}%  ${k}`,
    )
    .join('\n');
}

const freePort = () =>
  new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  });
const PORT = await freePort();
const server = spawn('npx', ['vite', 'preview', '--outDir', DIST, '--port', String(PORT), '--strictPort'], {
  cwd: gameDir,
  detached: true,
});
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {
    /* kapalı */
  }
};
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});

// GPU (Metal) ile: varsayılan headless SwiftShader (yazılım GL) DPR 3 tuvalde ölçüyü anlamsızlaştırır (p4-bench.mjs)
const b = await chromium.launch({
  args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const errs = [];
const all = [];
let gpu = '';

/** WebGL draw* sayacı (her bağlamda, kare başına sıfırlanır) */
const DRAW_HOOK = () => {
  window.__dc = 0;
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const f = C.prototype[k];
      if (!f) continue;
      C.prototype[k] = function (...a) {
        window.__dc++;
        return f.apply(this, a);
      };
    }
  }
};

async function runMode(mode) {
  const iv = mode === 'iv';
  const ctx = await b.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: DPR,
    hasTouch: true,
    isMobile: true,
  });
  await ctx.addInitScript(DRAW_HOOK);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(180000);
  pg.on('pageerror', (e) => errs.push(`${mode} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${mode} CONSOLE ${m.text()}`));
  const cdp = await ctx.newCDPSession(pg);
  const url = `http://localhost:${PORT}/?test&modes=0&iv=${iv ? 1 : 0}`;
  await pg.goto(url);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  if (!gpu)
    gpu = await pg.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl');
      const ext = gl?.getExtension('WEBGL_debug_renderer_info');
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'bilinmiyor';
    });
  await pg.evaluate(
    ([seed, iv]) =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed, manual: true, iv }),
    [SEED, iv],
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  // sahne yardımcıları: saat, sarma, sayım, gerçek döngü bekçisi
  await pg.evaluate((BOSS_LIFE) => {
    const G = window.__ofis.scene.getScene('Game');
    if (G.iv) G.iv.card = 0;
    const end = G.timeline.q.find((e) => e.do === 'end');
    const T_END = end?.t ?? 900;
    const W = (window.__pf = { f: 0, T_END });
    W.clock = () => {
      const m = Math.round((G.t / T_END) * 540) + 540;
      return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    };
    W.tOf = (hm) => {
      const [h, m] = hm.split(':').map(Number);
      return ((h * 60 + m - 540) / 540) * T_END;
    };
    W.keep = () => {
      if (G.p.hp < G.p.maxHp * 0.6 && !G.over) G.p.hp = G.p.maxHp;
      if (G.choosing) G.choose(G.options[0]);
      for (const e of G.bosses) if (!e.dead && !e.seg && G.rt - (e.born ?? G.rt) > BOSS_LIFE) G.kill(e);
    };
    W.boss = () => G.bosses.some((e) => !e.dead && !e.seg);
    /** hedefe dek sar (1/20 adım); en çok `lim` adım; ulaşınca true */
    W.ff = (until, lim) => {
      for (let i = 0; i < lim && !G.over; i++, W.f++) {
        if (until()) return true;
        const f = W.f;
        G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
        G.step(1 / 20);
        W.keep();
      }
      return until();
    };
    W.count = () => {
      const wv = G.cameras.main.worldView,
        live = G.en.filter((e) => !e.dead);
      return {
        clock: W.clock(),
        t: +G.t.toFixed(1),
        en: live.length,
        enView: live.filter((e) => wv.contains(e.x, e.y)).length,
        boss: G.bosses.filter((e) => !e.dead).map((e) => e.type),
        shots: G.shots.length + G.beams.length + G.posts.length + G.puddles.length,
        ebul: G.ebul.length,
        parts: G.sparks.used + (G.shatter.bits?.length ?? 0) + G.fx.length,
        debris: G.debris.bits?.length ?? 0,
        floats: G.floats.length,
        gems: G.gems.length,
        objs: G.children.list.length,
        zoom: G.cameras.main.zoom,
        office: G.office ? `${G.office.stats().blocks}b/${G.office.stats().cmds}` : '-',
        gfxSum: ['Game', 'UI']
          .flatMap((k) => window.__ofis.scene.getScene(k).children.list)
          .filter((o) => o.type === 'Graphics' && o.visible)
          .reduce((a, o) => a + o.commandBuffer.length, 0),
        // Graphics komut tamponu (kare başına yeniden kurulur): en büyük 4 katman (derinlik:komut)
        gfx: ['Game', 'UI']
          .flatMap((k) => window.__ofis.scene.getScene(k).children.list.map((o) => [k, o]))
          .filter(([, o]) => o.type === 'Graphics' && o.visible)
          .map(([k, o]) => [`${k}@${Math.round(o.depth)}`, o.commandBuffer.length])
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([k, n]) => `${k}:${n}`)
          .join(' '),
      };
    };
  }, BOSS_LIFE);
  const out = [];
  let taken = 0;
  for (const stop of STOPS) {
    // sar: saat durağı ya da (boss) 16:00 sonrası ilk boss
    const until =
      stop === 'boss'
        ? `() => window.__pf.boss() && window.__ofis.scene.getScene('Game').t >= window.__pf.tOf('16:00')`
        : `() => window.__ofis.scene.getScene('Game').t >= window.__pf.tOf('${stop}')`;
    let hit = false;
    for (let k = 0; k < 200 && !hit; k++) {
      hit = await pg.evaluate(`window.__pf.ff(${until}, 400)`);
      if (await pg.evaluate(() => window.__ofis.scene.getScene('Game').over)) break;
    }
    if (!hit) {
      out.push({ stop, skipped: true });
      console.log(`${mode} ${stop}: ulaşılamadı`);
      continue;
    }
    // gerçek döngüye bırak: joystick + can + kart bekçisi (50 ms)
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.manual = false;
      G.loop.reset();
      let f = 0;
      window.__pfTick = setInterval(() => {
        f++;
        G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 9) * 50, y: 400 + Math.sin(f / 7) * 50 };
        window.__pf.keep();
        if (G.cutting) G.finishCut?.();
      }, 50);
    });
    // ısınma 4 sn (1,5 sn azdı: 1× penceresi sarmanın çöpünü ölçüyordu); boss giriş kartı (revealing) kapanır,
    // dünya akana dek en çok 6 sn
    await pg.waitForTimeout(4000);
    await pg
      .waitForFunction(
        () => {
          const G = window.__ofis.scene.getScene('Game');
          return !G.revealing && !G.choosing && !G.cutting && G.hitStop <= 0;
        },
        null,
        { timeout: 6000 },
      )
      .catch(() => {});
    const row = { stop, rates: {} };
    let prof = PROFILE === stop;
    for (const rate of RATES) {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate });
      await pg.waitForTimeout(800); // kısma oturur
      if (prof) {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
        await cdp.send('Profiler.start');
      }
      const r = await pg.evaluate(
        (secs) =>
          new Promise((res) => {
            const game = window.__ofis,
              G = game.scene.getScene('Game'),
              ft = [],
              work = [],
              dc = [],
              held = [];
            let t0 = 0,
              last = performance.now();
            const pre = () => (t0 = performance.now()),
              post = () => t0 && work.push(performance.now() - t0);
            game.events.on('prestep', pre);
            game.events.on('postrender', post);
            const c0 = window.__pf.count(),
              rt0 = G.rt,
              w0 = performance.now(),
              end = w0 + secs * 1000;
            const loop = (t) => {
              ft.push(t - last);
              dc.push(window.__dc);
              held.push(G.choosing || G.cutting || G.paused || G.revealing || G.hitStop > 0 ? 1 : 0);
              window.__dc = 0;
              last = t;
              if (t < end && !G.over) requestAnimationFrame(loop);
              else {
                game.events.off('prestep', pre);
                game.events.off('postrender', post);
                const c1 = window.__pf.count(),
                  ws = [...work].sort((a, b) => a - b),
                  ds = [...dc].sort((a, b) => a - b);
                res({
                  ft,
                  c0,
                  c1,
                  simSpeed: +((G.rt - rt0) / ((performance.now() - w0) / 1000)).toFixed(2),
                  workAvg: +(work.reduce((a, b) => a + b, 0) / Math.max(1, work.length)).toFixed(2),
                  workP95: +(ws[Math.floor(0.95 * ws.length)] ?? 0).toFixed(2),
                  draws: ds[Math.floor(ds.length / 2)] ?? 0,
                  drawsMax: ds[ds.length - 1] ?? 0,
                  held: +(held.reduce((a, b) => a + b, 0) / Math.max(1, held.length)).toFixed(2),
                  over: !!G.over,
                });
              }
            };
            requestAnimationFrame((t) => {
              last = t;
              window.__dc = 0;
              requestAnimationFrame(loop);
            });
          }),
        SECS,
      );
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      if (prof) {
        prof = false;
        const { profile } = await cdp.send('Profiler.stop');
        writeFileSync(
          path.join(OUT, `${TAG}-${mode}-${stop.replace(':', '')}-${rate}x.cpuprofile`),
          JSON.stringify(profile),
        );
        console.log(topSelf(profile, 30));
      }
      const s = summarize(r.ft.slice(1));
      row.rates[rate] = {
        ...s,
        workAvg: r.workAvg,
        workP95: r.workP95,
        simSpeed: r.simSpeed,
        draws: r.draws,
        drawsMax: r.drawsMax,
        held: r.held,
        c0: r.c0,
        c1: r.c1,
      };
      console.log(
        `${mode} ${stop} ${rate}×: fps ${s.fps} p5 ${s.p5fps} ft50 ${s.ftP50} ft95 ${s.ftP95} iş ${r.workAvg}/${r.workP95} sim ${r.simSpeed} draw ${r.draws}/${r.drawsMax} held ${r.held} | ${r.c0.clock}→${r.c1.clock} en ${r.c0.en}/${r.c1.en} görüş ${r.c0.enView}/${r.c1.enView} shots ${r.c1.shots} ebul ${r.c1.ebul} parts ${r.c1.parts} debris ${r.c1.debris} obj ${r.c1.objs} boss ${r.c1.boss.join('+')} gfx Σ${r.c1.gfxSum} ofis ${r.c1.office} ${r.c1.gfx}`,
      );
      if (r.over) break;
    }
    if (SHOTS && iv && ['14:00', '16:00', 'boss', '17:00', '17:30'].includes(stop)) {
      await pg.screenshot({
        path: path.join(OUT, `${TAG}-${String(++taken).padStart(2, '0')}-${stop.replace(':', '')}.png`),
      });
    }
    await pg.evaluate(() => {
      clearInterval(window.__pfTick);
      const G = window.__ofis.scene.getScene('Game');
      G.manual = true;
    });
    out.push(row);
    if (await pg.evaluate(() => window.__ofis.scene.getScene('Game').over)) break;
  }
  await ctx.close();
  return out;
}

try {
  for (const mode of MODES) all.push({ mode, stops: await runMode(mode) });
} finally {
  await b.close();
  stop();
}
console.log('GPU:', gpu);
// tablo (Markdown): durak × kısma
const lines = [
  '| mod | durak | saat | kısma | fps ort | p5 fps | kare p95 ms | iş ort/p95 ms | sim hızı | düşman (görüş) | mermi | parçacık | draw |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|',
];
for (const m of all)
  for (const s of m.stops) {
    if (s.skipped) continue;
    for (const [rate, v] of Object.entries(s.rates))
      lines.push(
        `| ${m.mode} | ${s.stop} | ${v.c0.clock}–${v.c1.clock} | ${rate}× | ${v.fps} | ${v.p5fps} | ${v.ftP95} | ${v.workAvg}/${v.workP95} | ${v.simSpeed} | ${v.c1.en} (${v.c1.enView}) | ${v.c1.shots}+${v.c1.ebul} | ${v.c1.parts} | ${v.draws} |`,
      );
  }
console.log(lines.join('\n'));
writeFileSync(
  path.join(OUT, `perf-${TAG}.json`),
  JSON.stringify({ gpu, secs: SECS, rates: RATES, seed: SEED, dist: path.basename(DIST), all }, null, 1),
);
console.log('ERR', JSON.stringify(errs));
process.exit(errs.length ? 1 : 0);
