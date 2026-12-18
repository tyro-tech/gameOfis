#!/usr/bin/env node
// Yarıda bırak / devam et (survivor-mode.md §9.7) uçtan uca. Önce: npm run game:build. Sessiz (?test, --mute-audio,
// of_mute=1). Telefon 402×874.
// 1) Mülakat run'ı başlar → 10:30'a kadar simülasyon → saat başı checkpoint kayıtta (10:00) → mola: "Son kayıt: 10:00"
//    + "Yarıda bırak" → bırak (can = min).
// 2) Sayfa yeniden yüklenir → başlıkta "Yarım kalan mülakat" paneli → Devam et → aynı saat / persona / build, can ≤.
// 3) Mülakat kapalı (?iv=0) run'ı kayda görüntü yazmaz.
// 4) Fazla Mesai uzantısı: 18:00 "Kal" → FM ortasında Yarıda bırak → yeniden yükle → panel "Saat 18:00" → Devam et →
//    günün primi korunmuş (checkpoint primi = Kal anı primi), 18:00 "Kal?" kartı yeniden, aynı SV.
// Kareler: node game/tests/resume.mjs --shots docs/generated/survivor-resume
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';
import { createLoadProbe, scaled } from './load-scale.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const si = process.argv.indexOf('--shots');
const SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const PORT =
  +process.env.OFIS_PORT ||
  (await new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  }));
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
  server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
});

const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const LP = createLoadProbe(() => {});
const CEIL = (ms) => scaled(ms, 0, LP.sample().scale('resume'));
const frames = async (pg, n = 3) => {
  const f0 = await pg.evaluate(() => window.__ofis.getFrame());
  await pg.waitForFunction(([f, k]) => window.__ofis.getFrame() >= f + k, [f0, n], {
    polling: 'raf',
    timeout: CEIL(60000),
  });
};
const errs = [];
const KEY = 'of_save_phaser_v1';
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 2,
  runs: 4,
  wins: 2,
  gold: 0,
  earned: 0,
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const PHONE = { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };

async function open(q) {
  const ctx = await b.newContext(PHONE);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  const url = `http://localhost:${PORT}/?test&modes=0${q}`;
  await pg.goto(url);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, {
    timeout: CEIL(60000),
  });
  await pg.evaluate(
    ([k, s]) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      localStorage.setItem(k, JSON.stringify(s));
    },
    [KEY, SAVE],
  );
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: CEIL(60000) });
  return { ctx, pg };
}
const saved = (pg) => pg.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), KEY);

/** Game'i başlat (manual), kartı geç, `untilT` oyun sn'ye kadar yürü (can tutulur, kart seçilir: akış testi). */
async function runTo(pg, iv, untilT) {
  await pg.evaluate(
    (iv) =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'serkan', seed: 11, manual: true, iv }),
    iv,
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    null,
    {
      timeout: CEIL(60000),
    },
  );
  return pg.evaluate((T) => {
    const G = window.__ofis.scene.getScene('Game');
    for (let f = 0; f < 60000 && !G.over && G.t < T; f++) {
      G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
      G.step(1 / 20);
      if (G.p.hp < G.p.maxHp * 0.6) G.p.hp = G.p.maxHp * 0.7;
      if (G.choosing) G.choose(G.options[0]);
    }
    G.joy = null;
    return { t: G.t, over: G.over };
  }, untilT);
}

try {
  // --- 1) run → 10:30 → checkpoint → mola → yarıda bırak ---
  const { ctx, pg } = await open('&iv=1');
  const r = await runTo(pg, true, 150);
  ok(!r.over && r.t >= 150, `run 10:30'a ulaştı (t ${r.t.toFixed(1)})`);
  const s1 = (await saved(pg)).run;
  ok(!!s1 && s1.t >= 100 && s1.t < 150, `saat başı checkpoint kayıtta: 10:00 (t ${s1?.t?.toFixed(1)})`);
  const before = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.p.hp = Math.max(1, Math.round(G.p.hp * 0.5)); // bırakılan an canı checkpoint'ten düşük
    G.pause();
    return { hp: G.p.hp, w: { ...G.w }, pas: { ...G.pas }, persona: G.persona, level: G.p.level };
  });
  await frames(pg, 4);
  const pause = await pg.evaluate(() => {
    const U = window.__ofis.scene.getScene('UI'),
      texts = [];
    const walk = (o) => {
      if (o.type === 'Text' && o.visible) texts.push(o.text);
      if (o.list) o.list.forEach(walk);
    };
    if (U.pauseBox) walk(U.pauseBox);
    return texts;
  });
  ok(pause.includes('Son kayıt: 10:00'), 'mola: "Son kayıt: 10:00"');
  ok(pause.includes('Yarıda bırak') && !pause.includes('Ana menü'), 'mola: "Ana menü" yerine "Yarıda bırak"');
  // gerçek dokunuş yolu (touch: fare girdisi düzeni değiştirip UI'yi yeniden kurar): "Yarıda bırak" → onay → Bırak (leaveRun + Ana menü)
  const btnAt = (label) =>
    pg.evaluate((l) => {
      const U = window.__ofis.scene.getScene('UI');
      let hit = null;
      const walk = (o) => {
        if (!hit && o.type === 'Text' && o.visible && o.text === l) hit = o.parentContainer;
        if (o.list) o.list.forEach(walk);
      };
      U.children.list.forEach(walk);
      if (!hit) return null;
      const b = hit.getBounds();
      return { x: b.centerX, y: b.centerY };
    }, label);
  const pb = await btnAt('Yarıda bırak');
  ok(!!pb, 'mola: "Yarıda bırak" düğmesi bulundu');
  await pg.touchscreen.tap(pb.x, pb.y);
  await frames(pg, 4);
  const ask = await pg.evaluate(() => window.__ofis.scene.getScene('UI').resumeProbe);
  ok(ask.kind === 'ask' && /^Mülakat 10:00'a ertelendi\./.test(ask.lines[0]), `onay: "${ask.lines[0]}"`);
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'birak-onay.png') });
  await pg.touchscreen.tap(ask.go.x + ask.go.w / 2, ask.go.y + ask.go.h / 2);
  await pg.waitForFunction(() => !window.__ofis.scene.isActive('Game'), null, { timeout: CEIL(60000) });
  ok(true, 'Bırak → run kapandı');
  const s2 = (await saved(pg)).run;
  ok(
    s2 && s2.hp <= before.hp && s2.hp >= 1,
    `bırakınca can = min(checkpoint, şimdi) (${s2?.hp} ≤ ${before.hp})`,
  );

  // --- 2) yeniden yükle → panel → Devam et ---
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: CEIL(60000) });
  await frames(pg, 4);
  const panel = await pg.evaluate(() => window.__ofis.scene.getScene('Title').data.get('resumeProbe'));
  ok(panel.kind === 'ok', 'başlık: "Yarım kalan mülakat" paneli açık');
  ok(panel.lines[0] === 'Yarım kalan mülakat', `panel başlığı (${panel.lines[0]})`);
  ok(
    panel.lines.includes("Dosyanız açık. Saat 10:00'da durdu.") &&
      / · 10:00 · Kademe \d+$/.test(panel.lines[1]),
    `panel satırları (${panel.lines.slice(1).join(' | ')})`,
  );
  ok(!!panel.go && panel.go.h >= 44 && !!panel.no && panel.no.h >= 44, 'Devam et / Vazgeç ≥ 44 pt');
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'devam-panel.png') });
  await pg.touchscreen.tap(panel.go.x + panel.go.w / 2, panel.go.y + panel.go.h / 2);
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game')?.p,
    null,
    { timeout: CEIL(60000) },
  );
  const after = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    return {
      t: G.t,
      hp: G.p.hp,
      w: { ...G.w },
      pas: { ...G.pas },
      persona: G.persona,
      level: G.p.level,
      resume: G.cfg.resume,
      card: G.iv?.card,
      seed: G.rng.seed,
    };
  });
  ok(after.resume === true && after.card === 0, 'devam edilen run (cfg.resume, mülakat kartı yok)');
  ok(after.t >= s2.t && 9 + Math.floor(after.t / 100) === 10, `aynı saat: 10:xx (t ${after.t.toFixed(1)})`);
  ok(after.persona === before.persona && after.seed === s2.seed, `aynı persona + tohum (${after.persona})`);
  ok(JSON.stringify(after.w) === JSON.stringify(s2.g.w), `aynı silahlar ${JSON.stringify(after.w)}`);
  ok(JSON.stringify(after.pas) === JSON.stringify(s2.g.pas), `aynı pasifler ${JSON.stringify(after.pas)}`);
  ok(after.level === s2.pl.level, `aynı SV (${after.level})`);
  ok(after.hp <= before.hp, `can ≤ bırakılan an (${after.hp} ≤ ${before.hp})`);
  if (SHOTS) {
    await frames(pg, 30);
    await pg.screenshot({ path: path.join(SHOTS, 'devam-run.png') });
  }
  await ctx.close();

  // --- 3) mülakat kapalı: görüntü yazılmaz ---
  {
    const { ctx, pg } = await open('&iv=0');
    await runTo(pg, false, 120);
    ok(!('run' in (await saved(pg))), 'mülakat kapalı run: kayıtta görüntü yok');
    await ctx.close();
  }

  // --- 4) 18:00 Kal → FM ortasında çık → gir: günün primi korunur ---
  {
    const { ctx, pg } = await open('&iv=1');
    const r = await runTo(pg, true, 2000);
    const kal = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      const ask = G.over && !G.ot && !!G.dayDone;
      const pay = G.pendingPay(),
        level = G.p.level;
      G.otStay();
      for (let f = 0; f < 400 && G.ot && !G.ot.run.over; f++) {
        G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
        G.step(1 / 20);
        if (G.p.hp < G.p.maxHp * 0.6) G.p.hp = G.p.maxHp * 0.7;
        if (G.choosing) G.choose(G.options[0]);
      }
      G.joy = null;
      return { ask, pay, level, ot: !!G.ot && !G.ot.run.over, hour: G.leaveRun() };
    });
    ok(r.over && kal.ask, `18:00 "Kal?" kartı (t ${r.t.toFixed(1)})`);
    ok(kal.ot, 'Kal → fazla mesai sürüyor');
    ok(kal.hour === 18, `FM ortasında yarıda bırak: checkpoint 18:00 (${kal.hour})`);
    const s4 = (await saved(pg)).run;
    ok(!!s4 && s4.t < 900 && s4.t >= 899, `kayıtta 18:00 checkpoint'i (t ${s4?.t})`);
    ok(
      !!s4 && s4.pay === kal.pay && s4.pay > 0,
      `checkpoint primi = Kal anı günün primi (₺${s4?.pay} / ₺${kal.pay})`,
    );
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: CEIL(60000) });
    await frames(pg, 4);
    const panel = await pg.evaluate(() => window.__ofis.scene.getScene('Title').data.get('resumeProbe'));
    ok(
      panel.kind === 'ok' && panel.lines.includes("Dosyanız açık. Saat 18:00'da durdu."),
      `başlık paneli 18:00 (${panel.lines?.slice(1).join(' | ')})`,
    );
    await pg.touchscreen.tap(panel.go.x + panel.go.w / 2, panel.go.y + panel.go.h / 2);
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game')?.p,
      null,
      { timeout: CEIL(60000) },
    );
    const back = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      for (let f = 0; f < 200 && !G.over; f++) G.step(1 / 20);
      return { ask: G.over && !G.ot && !!G.dayDone, pay: G.pendingPay(), level: G.p.level, t: G.t };
    });
    ok(back.ask, `devam: 18:00 "Kal?" kartı yeniden (t ${back.t.toFixed(1)})`);
    ok(back.pay >= kal.pay, `devam: günün primi korunmuş (₺${back.pay} ≥ ₺${kal.pay})`);
    ok(back.level === kal.level, `devam: aynı SV (${back.level})`);
    await ctx.close();
  }
} catch (e) {
  fails.push(String(e?.stack ?? e));
  console.log('FAIL', e);
} finally {
  await b.close();
  server.kill();
}
for (const e of errs) console.log('ERR', e);
const bad = fails.length || errs.length;
console.log(bad ? `RESUME FAIL ${fails.length} ${errs.length}` : 'RESUME OK');
process.exit(bad ? 1 : 0);
