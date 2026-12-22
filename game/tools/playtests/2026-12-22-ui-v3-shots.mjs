#!/usr/bin/env node
// Arayüz v3 (mürekkep dili) kareleri: HUD (boss'lu), terfi (normal + seçim kareleri), Personel Dosyası, Ayarlar.
// Sessiz: ?test + of_mute=1 + --mute-audio. Kartlar ve sahne sabit: önce/sonra karşılaştırılır.
// Kullanım: DIST=game/dist OUT=/tmp/kare node game/tools/playtests/2026-12-22-ui-v3-shots.mjs [390|320|pc …] [--gif]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import net from 'node:net';

const gameDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.resolve(process.env.DIST ?? path.join(gameDir, 'dist'));
const OUT = path.resolve(process.env.OUT ?? path.join(gameDir, 'tests/shots-ui-v3'));
mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2),
  GIF = args.includes('--gif'),
  only = args.filter((a) => !a.startsWith('--'));
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--outDir', DIST], {
  cwd: gameDir,
});
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 7,
  runs: 9,
  wins: 3,
  gold: 420,
  schema: 12,
  up: { reroll: 2, atla: 1, kapsam: 1 },
  tips: ['terfi', 'evoCandidate', 'tadil', 'dept', 'trade', 'kapsam', 'ulti', 'evoZarf'],
};
const VIEWS = [
  [
    '390',
    { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
    '47,34',
  ],
  [
    '320',
    { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
    '0,0',
  ],
  ['pc', { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 }, '0,0'],
].filter((v) => !only.length || only.includes(v[0]));
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const NORMAL = [
  { kind: 'w', id: 'latte', lv: 3 },
  { kind: 'w', id: 'faks', lv: 0 },
  { kind: 'p', id: 'espresso', lv: 0 },
];
const EVO = [
  { kind: 'evo', id: 'venti', from: 'latte' },
  { kind: 'w', id: 'kartvizit', lv: 0 },
  { kind: 'perk', id: 'story', lv: 0 },
];
for (const [name, vp, sa] of VIEWS) {
  const ctx = await b.newContext(vp);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(60000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
  const active = (k) => pg.waitForFunction((q) => window.__ofis?.scene.isActive(q), k);
  const shot = (s) => pg.screenshot({ path: path.join(OUT, `${name}-${s}.png`) });
  const url = `http://localhost:${PORT}/?test&modes=0&sa=${sa}`;
  await pg.goto(url);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0);
  await pg.evaluate(
    ([sv, big]) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      if (big) localStorage.setItem('of_bigtext', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    },
    [SAVE, process.env.BIG === '1'],
  );
  await pg.reload();
  await active('Title');
  await pg.waitForTimeout(1600);
  await shot('karakter');
  await pg.evaluate(() => window.__ofis.scene.getScene('Title').openSettings?.());
  // Ayarlar düğmesi: yazısından bul, ekran yerine dokun
  const at = await pg.evaluate(() => {
    const T = window.__ofis.scene.getScene('Title');
    const walk = (o) => {
      if (o.type === 'Text' && o.text === 'Ayarlar') return o;
      for (const k of o.list ?? []) {
        const r = walk(k);
        if (r) return r;
      }
      return null;
    };
    for (const o of T.children.list) {
      const r = walk(o);
      if (r) {
        const q = r.getBounds(),
          k = T.cameras.main.zoom,
          d = window.devicePixelRatio;
        return { x: ((q.x + q.width / 2) * k) / d, y: ((q.y + q.height / 2) * k) / d };
      }
    }
    return null;
  });
  if (at) await pg.mouse.click(at.x, at.y);
  await pg.waitForTimeout(400);
  await shot('ayarlar');
  const tab = async (n) => {
    const q = await pg.evaluate((n) => {
      const T = window.__ofis.scene.getScene('Title');
      let hit = null;
      const walk = (o) => {
        if (o.type === 'Text' && o.text === n && o.parentContainer?.depth >= 60) hit = o;
        for (const k of o.list ?? []) walk(k);
      };
      T.children.list.forEach(walk);
      if (!hit) return null;
      const q = hit.getBounds(),
        k = T.cameras.main.zoom,
        d = window.devicePixelRatio;
      return { x: ((q.x + q.width / 2) * k) / d, y: ((q.y + q.height / 2) * k) / d };
    }, n);
    if (q) await pg.mouse.click(q.x, q.y);
    await pg.waitForTimeout(250);
  };
  await tab('Kontrol');
  await shot('ayarlar-kontrol');
  await tab('Ses');
  await shot('ayarlar-ses');
  await tab('Kayıt');
  await shot('ayarlar-kayit');
  // --- oyun ---
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, agenda: 'kopru', curse: 'kamera' }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(400);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI');
    G.t = 120;
    G.spawnT = 1e9;
    G.p.hp = Math.round(G.p.maxHp * 0.62);
    G.p.level = 7;
    G.p.xp = Math.round(G.p.xpNext * 0.55);
    U.clearNotices?.();
    U.showBanner({ title: 'REPLY-ALL MAİLLERİ', sub: 'Herkes herkese cevap yazıyor.' });
  });
  await pg.waitForTimeout(2600);
  await shot('hud-bildirim');
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI'),
      p = G.p,
      dt = 1 / 60;
    G.t = 120;
    G.spawnT = 1e9;
    for (const e of G.en) G.kill(e, true);
    G.step(dt);
    G.runEvent({ t: G.t, do: 'boss', type: 'kuyruk', time: '00:00', quote: '' });
    U.intro?.destroy();
    U.intro = undefined;
    G.holdForReveal(false);
    G.slowmo = 0;
    const bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
    for (let i = 0; i < 40; i++) {
      bo.x = p.x + 70;
      bo.y = p.y - 50;
      G.step(dt);
      p.hp = p.maxHp;
    }
    bo.hp = Math.round(bo.maxhp * 0.6);
    p.hp = Math.round(p.maxHp * 0.62);
    p.level = 7;
    p.xp = Math.round(p.xpNext * 0.55);
    p.kills = 184;
    if (G.ultiBar) G.ultiBar.v = 70;
    G.step(dt);
  });
  await pg.waitForTimeout(700);
  await shot('hud-boss');
  const terfi = async (opts, w) => {
    await pg.evaluate(
      ([opts, w]) => {
        const G = window.__ofis.scene.getScene('Game'),
          U = window.__ofis.scene.getScene('UI');
        U.cards?.destroy();
        U.cards = undefined;
        G.choosing = false;
        G.w = w;
        G.recompute();
        G.pickN = 1;
        G.pickI = 1;
        G.pickTag = '';
        G.choosing = true;
        G.options = opts;
        const t0 = performance.now();
        G.events.emit('levelup', opts);
        window.__openMs = performance.now() - t0;
      },
      [opts, w],
    );
  };
  // açılış süresi: aynı üç kart 12 kez (ilk = soğuk)
  const ms = [];
  for (let i = 0; i < 12; i++) {
    await terfi(NORMAL, { latte: 3, cay: 0 });
    ms.push(await pg.evaluate(() => window.__openMs));
    await pg.waitForTimeout(60);
  }
  const s = [...ms.slice(1)].sort((p, q) => p - q);
  const mem = await pg.evaluate(() => {
    const T = window.__ofis.textures.list;
    let ui = 0,
      all = 0,
      n = 0;
    for (const k of Object.keys(T)) {
      const by = T[k].source.reduce((q, r) => q + r.width * r.height * 4, 0);
      all += by;
      if (/^(fr_|kit_)/.test(k)) {
        ui += by;
        n++;
      }
    }
    return { ui, n, all };
  });
  console.log(
    `${name} terfi açılış ms: ilk ${ms[0].toFixed(1)} ortanca ${s[5].toFixed(1)} en çok ${s[10].toFixed(1)} | arayüz dokusu ${(mem.ui / 1024).toFixed(1)} KB (${mem.n}) toplam ${(mem.all / 1048576).toFixed(1)} MB`,
  );
  await pg.waitForTimeout(700);
  await shot('terfi');
  await terfi(EVO, { latte: 4, cay: 0 });
  await pg.waitForTimeout(900);
  await shot('terfi-evrim');
  if (GIF && name === '390') {
    await pg.evaluate(() => {
      const U = window.__ofis.scene.getScene('UI');
      U.cards?.destroy();
      U.cards = undefined;
    });
    await terfi(NORMAL, { latte: 3, cay: 0 });
    // kareler oyun saatini yavaşlatarak alınır: ekran görüntüsü ~60 ms sürer
    await pg.evaluate(() => {
      const U = window.__ofis.scene.getScene('UI');
      U.tweens.timeScale = 0.025;
      U.time.timeScale = 0.025;
    });
    await terfi(NORMAL, { latte: 3, cay: 0 });
    for (let i = 0; i < 14; i++) await shot(`gif-a${String(i).padStart(2, '0')}`);
    const speed = (v) =>
      pg.evaluate((v) => {
        const U = window.__ofis.scene.getScene('UI');
        U.tweens.timeScale = v;
        U.time.timeScale = v;
      }, v);
    await speed(1);
    await pg.waitForTimeout(900);
    await speed(0.05);
    await pg.keyboard.press('2');
    for (let i = 0; i < 40; i++) await shot(`gif-b${String(i).padStart(2, '0')}`);
  }
  await ctx.close();
}
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
server.kill();
process.exit(0);
