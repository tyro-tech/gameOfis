#!/usr/bin/env node
// Phaser 4 geçişi (P4b) önce/sonra kareleri: Title (maske: PC iki sütun), HeroIntro (maske: büst), HUD,
// kalabalık + silah efektleri, boss VS kartı (maske), boss dövüşü, terfi kartları, mola, Dükkân ve Sicil (maske:
// kaydırma alanı, kaydırılmış hâli dahil), yavaş yürüyüş şeridi (10 ardışık kare, kahraman titremesi).
// Telefon 402×874 DPR 3 dokunmatik ve PC 1920×1080 DPR 1. Dünya `manual: true`, tohum 7: iki sürümde aynı sahne.
// Sessiz: ?test, of_mute=1, --mute-audio.
// Kullanım: node game/tools/p4-shots.mjs <çıktı> ad=dist-klasörü [ad=dist-klasörü…]
//   → <çıktı>/<ad>-<cihaz>-<kare>.png ; iki ad verilirse <çıktı>/compare/ altında yan yana karşılaştırma
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const [outArg, ...distArgs] = process.argv.slice(2);
const OUT = path.resolve(outArg ?? path.join(gameDir, 'tests/shots-p4'));
mkdirSync(OUT, { recursive: true });
const DISTS = (distArgs.length ? distArgs : [`after=${path.join(gameDir, 'dist')}`]).map((a) => {
  const [name, dir] = a.split('=');
  return { name, dir: path.resolve(dir) };
});
const freePort = () =>
  new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  });
async function serve(dir) {
  const port = await freePort();
  const p = spawn('npx', ['vite', 'preview', '--outDir', dir, '--port', String(port), '--strictPort'], {
    cwd: gameDir,
  });
  await new Promise((res, rej) => {
    const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
    p.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(to), res()));
  });
  return { port, stop: () => p.kill('SIGTERM') };
}
const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 2,
  gold: 640,
  earned: 900,
  runs: 3,
  wins: 3,
  kills: 420,
  fesih: 0,
};
const DEVICES = [
  { id: 'phone', w: 402, h: 874, dsf: 3, touch: true, sa: '47,34' },
  { id: 'pc', w: 1920, h: 1080, dsf: 1, touch: false, sa: '0,0' },
];
// GM giriş satırı (events.json t 850; onaylı veri, yeni metin yok)
const GM_QUOTE = '"Cuma 17:30\'da kısa bir toplantı yapalım." Hafta sonu mailleri seni takip eder.';

const b = await chromium.launch({
  args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const errs = [];
const warns = [];
const shots = [];

async function capture(dist, port, dev) {
  const ctx = await b.newContext({
    viewport: { width: dev.w, height: dev.h },
    deviceScaleFactor: dev.dsf,
    hasTouch: dev.touch,
    isMobile: dev.touch,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${dist.name} ${dev.id} PAGE ${e.message}`));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(`${dist.name} ${dev.id} CONSOLE ${m.text()}`);
    else if (m.type() === 'warning') warns.push(`${dist.name} ${dev.id} ${m.text()}`);
  });
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 30000 });
  // sahne geçişi: başlangıçtaki düzen yeniden kurulumu (150 ms sessizlik) ilk isteği yutabiliyor; görünene dek yinele
  const go = async (from, to, data) => {
    for (let k = 0; k < 4; k++) {
      await pg.evaluate(([f, t, d]) => window.__ofis.scene.getScene(f).scene.start(t, d), [from, to, data]);
      const ok = await pg
        .waitForFunction((t) => window.__ofis?.scene.isActive(t), to, { timeout: 6000 })
        .then(() => true)
        .catch(() => false);
      if (ok) return;
    }
    const st = await pg.evaluate(
      () =>
        window.__ofis.scene
          .getScenes(false)
          .map((x) => `${x.sys.settings.key}:${x.sys.settings.status}`)
          .join(' ') + ` kare ${window.__ofis.loop.frame}`,
    );
    throw new Error(`sahne açılmadı: ${to} (${st}) hatalar: ${JSON.stringify(errs)}`);
  };
  const shot = async (name, clip) => {
    const file = path.join(OUT, `${dist.name}-${dev.id}-${name}.png`);
    await pg.screenshot({ path: file, clip });
    shots.push({ dist: dist.name, dev: dev.id, name });
  };
  const toTitle = async (from) => {
    await go(from, 'Title');
    await pg.waitForTimeout(500);
  };
  await pg.goto(`http://localhost:${port}/?test&sa=${dev.sa}`);
  await active('Title');
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await active('Title');
  await pg.waitForTimeout(1800);
  await shot('title');

  // HeroIntro: büst eğik şeridin alt kenarıyla kırpılır (maske)
  await go('Title', 'HeroIntro', { persona: 'pinar' });
  // sabah sahnesine geçiş zamanlayıcısı dursun (yük altında 2,6 sn kaçıyordu); büstün kayma tween'i sürer
  await pg.evaluate(() => (window.__ofis.scene.getScene('HeroIntro').time.paused = true));
  // HeroIntro 2,6 sn sonra kendiliğinden sabah sahnesine geçer: büst yerine oturduktan hemen sonra çek
  await pg.waitForTimeout(1500);
  await shot('herointro');
  // sabah sahnesi (Cut) açık kalmasın: temiz sayfa
  await pg.reload();
  await active('Title');
  await pg.waitForTimeout(800);
  // Dükkân ve Sicil: kaydırma alanı (maske); Dükkân kaydırılmış hâli de
  for (const [k, scene, data] of [
    ['shop', 'Shop', { weekend: false, persona: 'pinar' }],
    ['sicil', 'Sicil', {}],
  ]) {
    await go('Title', scene, data);
    await pg.waitForTimeout(1200);
    await shot(k);
    const scrolled = await pg.evaluate((sc) => {
      const S = window.__ofis.scene.getScene(sc);
      const a = S.area;
      if (!a || !a.scrollable) return false;
      a.set(140);
      return true;
    }, scene);
    if (scrolled) {
      await pg.waitForTimeout(400);
      await shot(`${k}-scrolled`);
    }
    await toTitle(scene);
  }
  // oyun: HUD
  await go('Title', 'Game', { persona: 'pinar', seed: 7, manual: true });
  await active('UI');
  await pg.waitForTimeout(500);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.t = 150;
    for (let i = 0; i < 120; i++) G.step(1 / 60);
  });
  await pg.waitForTimeout(1500);
  await shot('hud');
  // yavaş yürüyüş şeridi: kahraman ekranın ortasında; 10 ardışık adım, her birinde orta kesit
  for (let i = 0; i < 10; i++) {
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.joy = { ox: 200, oy: 400, x: 206, y: 401 }; // ölü bölgenin hemen üstü: yavaş yürüyüş
      G.step(1 / 60);
    });
    await pg.waitForTimeout(80);
    // kahramanın ekran konumu (CSS px): dünya → kamera → tuval / DPR
    const hp = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        cam = G.cameras.main,
        k = window.devicePixelRatio;
      return {
        x: ((G.ps.x - cam.worldView.x) * cam.zoom) / k,
        y: ((G.ps.y - cam.worldView.y) * cam.zoom) / k,
      };
    });
    await shot(`walk${i}`, { x: Math.round(hp.x - 40), y: Math.round(hp.y - 56), width: 80, height: 80 });
  }
  // kalabalık + 6 silahın efektleri (16:30, olay çizelgesi boş)
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.timeline.q = [];
    G.t = 740;
    for (const id of ['latte', 'faks', 'legacy', 'kase', 'excel', 'lazer']) G.w[id] = 3; // son kademe (T30g)
    G.recompute();
    for (let f = 0; f < 900; f++) {
      G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 50) * 40, y: 400 + Math.sin(f / 40) * 40 };
      G.p.hp = G.p.maxHp;
      G.step(1 / 60);
      if (G.choosing) G.choose(G.options[0]);
      G.t = 740;
    }
    G.joy = null;
  });
  await pg.waitForTimeout(800);
  await shot('crowd');
  // boss: GM yakında, vuruş parlaması dahil
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    const e = G.spawnRing('gm');
    e.x = G.p.x + 60;
    e.y = G.p.y - 40;
    for (let f = 0; f < 40; f++) {
      G.p.hp = G.p.maxHp;
      G.step(1 / 60);
      if (G.choosing) G.choose(G.options[0]);
    }
    e.flash = 0.1;
  });
  await pg.waitForTimeout(500);
  await shot('boss');
  // boss VS giriş kartı (eğik şerit + büst maskesi)
  await pg.evaluate((quote) => {
    const G = window.__ofis.scene.getScene('Game');
    G.events.emit('bossintro', {
      type: 'gm',
      name: window.__ofisData.ED.gm.name,
      time: '17:30',
      quote,
      mod: '',
    });
  }, GM_QUOTE);
  await pg.waitForTimeout(1400);
  await shot('vs');
  await ctx.close();
  // terfi kartı ve mola: temiz oyun (VS kartı açık kalmasın)
  const ctx2 = await b.newContext({
    viewport: { width: dev.w, height: dev.h },
    deviceScaleFactor: dev.dsf,
    hasTouch: dev.touch,
    isMobile: dev.touch,
  });
  const pg2 = await ctx2.newPage();
  pg2.on('pageerror', (e) => errs.push(`${dist.name} ${dev.id} PAGE ${e.message}`));
  await pg2.goto(`http://localhost:${port}/?test&sa=${dev.sa}`);
  await pg2.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg2.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
  );
  await pg2.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 30000 });
  await pg2.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.t = 150;
    for (let i = 0; i < 120; i++) G.step(1 / 60);
    G.w = { latte: 3, cay: 2 };
    G.pendingLv = 1;
    G.openLevelUp();
  });
  await pg2.waitForTimeout(1500);
  await pg2.screenshot({ path: path.join(OUT, `${dist.name}-${dev.id}-cards.png`) });
  shots.push({ dist: dist.name, dev: dev.id, name: 'cards' });
  await pg2.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.choose(G.options[0]);
  });
  await pg2.waitForTimeout(600);
  await pg2.evaluate(() => window.__ofis.scene.getScene('Game').pause());
  await pg2.waitForTimeout(900);
  await pg2.screenshot({ path: path.join(OUT, `${dist.name}-${dev.id}-pause.png`) });
  shots.push({ dist: dist.name, dev: dev.id, name: 'pause' });
  await ctx2.close();
}

const servers = await Promise.all(DISTS.map((d) => serve(d.dir)));
for (let i = 0; i < DISTS.length; i++)
  for (const dev of DEVICES) await capture(DISTS[i], servers[i].port, dev);
for (const s of servers) s.stop();

// yan yana karşılaştırma (iki sürüm verildiyse): tam ekran JPEG (yarı boy), yürüyüş şeridi PNG (1:1, büyütmesiz)
if (DISTS.length === 2) {
  const [A, B] = DISTS.map((d) => d.name);
  const cmp = path.join(OUT, 'compare');
  mkdirSync(cmp, { recursive: true });
  const pg = await b.newPage({ deviceScaleFactor: 1 });
  const names = [
    ...new Set(shots.filter((s) => !s.name.startsWith('walk')).map((s) => `${s.dev}|${s.name}`)),
  ];
  for (const key of names) {
    const [dev, name] = key.split('|');
    const d = DEVICES.find((x) => x.id === dev);
    const w = Math.round((d.w * d.dsf) / 2),
      h = Math.round((d.h * d.dsf) / 2);
    const img = (t) => `file://${path.join(OUT, `${t}-${dev}-${name}.png`)}`;
    const html = `<html><body style="margin:0;background:#111;color:#ddd;font:14px sans-serif">
      <div style="display:flex;gap:8px;padding:8px">
      <figure style="margin:0"><figcaption>${A} (Phaser 3.90)</figcaption><img src="${img(A)}" width="${w}" height="${h}"></figure>
      <figure style="margin:0"><figcaption>${B} (Phaser 4.2.1)</figcaption><img src="${img(B)}" width="${w}" height="${h}"></figure>
      </div></body></html>`;
    const f = path.join(cmp, `${dev}-${name}.html`);
    writeFileSync(f, html);
    await pg.setViewportSize({ width: w * 2 + 24, height: h + 40 });
    await pg.goto(`file://${f}`);
    await pg.waitForTimeout(150);
    await pg.screenshot({
      path: path.join(cmp, `${dev}-${name}.jpg`),
      type: 'jpeg',
      quality: 88,
      fullPage: true,
    });
  }
  for (const d of DEVICES) {
    const cw = 80 * d.dsf;
    const row = (t) =>
      Array.from(
        { length: 10 },
        (_, i) =>
          `<img src="file://${path.join(OUT, `${t}-${d.id}-walk${i}.png`)}" width="${cw}" height="${cw}" style="image-rendering:pixelated">`,
      ).join('');
    const html = `<html><body style="margin:0;background:#111;color:#ddd;font:14px sans-serif;padding:8px">
      <div>${A}</div><div style="display:flex;gap:2px">${row(A)}</div>
      <div>${B}</div><div style="display:flex;gap:2px">${row(B)}</div></body></html>`;
    const f = path.join(cmp, `${d.id}-walk.html`);
    writeFileSync(f, html);
    await pg.setViewportSize({ width: cw * 10 + 40, height: cw * 2 + 70 });
    await pg.goto(`file://${f}`);
    await pg.waitForTimeout(150);
    await pg.screenshot({ path: path.join(cmp, `${d.id}-walk.png`), fullPage: true });
  }
}
await b.close();
const maskWarn = warns.filter((w) => /mask/i.test(w));
console.log('kare:', shots.length, 'maske uyarısı:', maskWarn.length);
for (const w of maskWarn.slice(0, 5)) console.log('  ', w);
console.log('ERR', JSON.stringify(errs));
process.exit(errs.length ? 1 : 0);
