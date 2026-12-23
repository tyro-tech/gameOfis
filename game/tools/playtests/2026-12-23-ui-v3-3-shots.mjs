#!/usr/bin/env node
// Arayüz v3, üçüncü tur kareleri: joystick, boss çubuğu ve kartı, çay ocağı, mesai sonu, PC/320 kusurları.
// Sessiz: ?test + of_mute=1 + --mute-audio. Veri sabit: önce/sonra karşılaştırılır.
// Kullanım: DIST=game/dist OUT=/tmp/kare node game/tools/playtests/2026-12-23-ui-v3-3-shots.mjs [390|320|pc|alcak …] [ad …]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import net from 'node:net';

const gameDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.resolve(process.env.DIST ?? path.join(gameDir, 'dist'));
const OUT = path.resolve(process.env.OUT ?? path.join(gameDir, 'tests/shots-ui-v3-3'));
mkdirSync(OUT, { recursive: true });
const phone = (width, height) => ({
  viewport: { width, height },
  deviceScaleFactor: +(process.env.DPR ?? 2),
  hasTouch: true,
  isMobile: true,
});
const VIEWS = {
  390: [phone(390, 844), '47,34'],
  320: [phone(320, 568), '0,0'],
  pc: [{ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 }, '0,0'],
  alcak: [{ viewport: { width: 1280, height: 600 }, deviceScaleFactor: 1 }, '0,0'],
};
const args = process.argv.slice(2),
  sizes = args.filter((a) => VIEWS[a]),
  names = args.filter((a) => !VIEWS[a]),
  want = (n) => !names.length || names.includes(n);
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
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 40000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
process.on('exit', () => server.kill());
const data = (f) => JSON.parse(readFileSync(path.join(gameDir, 'src/data', f), 'utf8'));
const GOALS = data('goals.json')
    .goals.slice(0, 1)
    .map((g) => g.id),
  REPORT = {
    layout: 'full',
    text: data('modes.json').karneRules.iv.text,
    rows: [
      { id: 'latte', icon: '', name: 'Ice Latte', dmg: 18420, share: 0.61 },
      { id: 'faks', icon: '', name: 'Faks Makinesi', dmg: 7210, share: 0.24 },
      { id: 'kartvizit', icon: '', name: 'Kartvizit', dmg: 4490, share: 0.15 },
    ],
    total: 30120,
    cause: { name: 'Hayro Şef', clock: '15:40' },
    quip: null,
  };
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 7,
  runs: 9,
  wins: 3,
  gold: 75,
  schema: 12,
  kills: 2310,
  bestKills: 412,
  earned: 1840,
  agenda: 'kopru',
  up: { reroll: 5, atla: 1, kapsam: 1, kahve: 2 },
  tips: ['terfi', 'evoCandidate', 'tadil', 'dept', 'trade', 'kapsam', 'ulti', 'evoZarf', 'agenda', 'curse'],
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
for (const name of sizes.length ? sizes : ['390', '320', 'pc']) {
  const [vp, sa] = VIEWS[name],
    ctx = await b.newContext(vp),
    pg = await ctx.newPage();
  pg.setDefaultTimeout(90000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
  const cdp = await ctx.newCDPSession(pg);
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const shot = (s) => pg.screenshot({ path: path.join(OUT, `${name}-${s}.png`) });
  const open = async (q = '', keys = {}, save = SAVE) => {
    await pg.goto(`http://localhost:${PORT}/?test&modes=0&sa=${sa}${q}`);
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0);
    await pg.evaluate(
      ([sv, keys]) => {
        localStorage.clear();
        localStorage.setItem('of_mute', '1');
        for (const [k, v] of Object.entries(keys)) localStorage.setItem(k, v);
        localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
      },
      [save, keys],
    );
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
    await pg.waitForTimeout(500);
  };
  const game = async (keys = {}, d = {}) => {
    await open(d.iv ? '&iv=1' : '', keys);
    if (d.iv) {
      // Mülakat Günü modern katta geçer (açık parke): mod Survivor
      await pg.evaluate(() =>
        window.__ofis.scene.getScene('Title').scene.start('Title', { mode: 'survivor' }),
      );
      await pg.waitForTimeout(700);
    }
    await pg.evaluate(
      (d) =>
        window.__ofis.scene
          .getScene('Title')
          .scene.start('Game', { persona: 'pinar', seed: 7, agenda: 'kopru', ...d }),
      d,
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    );
    if (d.iv) {
      await pg.waitForFunction(() => window.__ofis.scene.getScene('UI').children.getByName('ivCard'));
      await pg.waitForTimeout(600);
      await touch('touchStart', 195, 420);
      await touch('touchEnd');
    }
    if (!d.manual) await pg.waitForFunction(() => window.__ofis.scene.getScene('Game').rt > 0.4);
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.spawnT = 1e9;
      G.p.xpNext = 1e9;
      G.p.maxHp = G.p.hp = 1e6;
      if (G.ultiBar) G.ultiBar.v = 70;
    });
  };
  const frames = async (n) => {
    const f0 = await pg.evaluate(() => window.__ofis.loop.frame);
    await pg.waitForFunction((f) => window.__ofis.loop.frame >= f, f0 + n);
  };
  /** karakteri istenen bölgenin (floor-plan zone) odasının ortasına taşı */
  const room = async (zone) => {
    for (let k = 0; k < 60; k++) {
      const hit = await pg.evaluate(
        ([zone, k]) => {
          const G = window.__ofis.scene.getScene('Game'),
            p = [...G.office.blocks.values()].map((q) => q.plan).find((q) => q.zone === zone);
          if (p) {
            G.p.x = p.room.x + p.room.w / 2;
            G.p.y = p.room.y + p.room.h / 2;
            return true;
          }
          G.p.x = ((k % 8) - 4) * 300;
          G.p.y = (Math.floor(k / 8) - 4) * 300;
          return false;
        },
        [zone, k],
      );
      await frames(4);
      if (hit) return;
    }
    errs.push(`${name} ${zone} bulunamadı`);
  };
  /** joystick'in altına ve çevresine birkaç zombi (saydamlık denetimi) */
  const crowd = () =>
    pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        c = G.cameras.main,
        k = c.zoom / U.cameras.main.zoom,
        P = U.pad.c;
      for (const e of G.enemies ?? []) e.dead = true;
      for (const [dx, dy] of [
        [-44, -40],
        [38, 30],
        [-96, 10],
        [10, -96],
      ]) {
        const e = G.spawn('zombie', c.worldView.x + (P.x + dx) / k, c.worldView.y + (P.y + dy) / k);
        if (e) e.sp = 0;
      }
    });
  if (want('joy')) {
    for (const [zemin, zone, d] of [
      ['acik', 'atrium', { iv: true }],
      ['koyu', 'open', {}],
    ]) {
      await game({}, d);
      await room(zone);
      await pg.waitForFunction(() => window.__ofis.scene.getScene('UI').pad.c.visible);
      await crowd();
      await frames(3);
      await shot(`joy-${zemin}-durur`);
      const z = await pg.evaluate(() => {
        const U = window.__ofis.scene.getScene('UI'),
          k = window.__layout.current.s;
        return { x: U.pad.c.x * k, y: U.pad.c.y * k };
      });
      for (const [ad, dx, dy] of [
        ['ust', -26, -27],
        ['sag', 36, 4],
      ]) {
        await touch('touchStart', z.x, z.y);
        await touch('touchMove', z.x + dx / 2, z.y + dy / 2);
        await touch('touchMove', z.x + dx, z.y + dy);
        await frames(8);
        await shot(`joy-${zemin}-${ad}`);
        await touch('touchEnd');
        await pg.waitForTimeout(350);
      }
    }
  }
  if (want('joyayar')) {
    for (const [ad, keys] of [
      ['buyukyazi', { of_bigtext: '1' }],
      ['ultisag', { of_ultiside: 'R' }],
    ]) {
      await game(keys);
      await room('open');
      await crowd();
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game');
        if (G.ultiBar) G.ultiBar.v = 100;
      });
      await frames(12);
      await shot(`joy-${ad}`);
    }
  }
  const reset = () =>
    pg.evaluate(() => {
      const U = window.__ofis.scene.getScene('UI');
      U.tweens.killAll(); // sayaç tween'i yok edilen yazıya yazmasın
      U.children.list.filter((o) => o.depth >= 30 && o.type === 'Container').forEach((o) => o.destroy());
    });
  if (want('boss')) {
    // HUD'daki boss çubuğu: normal, öfke + lider etiketi
    await game({}, { manual: false });
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        e = G.spawnRing('kuyruk');
      e.x = G.p.x + 60;
      e.y = G.p.y - 90;
      e.maxhp = 1e6;
      e.hp = 0.62e6;
      G.slowmo = 0;
    });
    await frames(10);
    await shot('boss-cubuk');
  }
  if (want('kart')) {
    // giriş kartı: gündem maddesi plakasıyla
    await game({}, { manual: false });
    await pg.evaluate(() => {
      window.__ofis.scene.getScene('UI').showBossIntro({
        type: 'kuyruk',
        name: 'Hayro Şef',
        time: '10:30',
        quote: 'Çaylak! Deneme süresi. Yarım porsiyon.',
        reply: 'Okdir. Yarım porsiyon, yarım mesai.',
        mod: { name: 'Açık Kamera Politikası', line: 'Düşmanlar %20 hızlı.' },
      });
    });
    await pg.waitForTimeout(5200);
    await shot('boss-kart');
  }
  if (want('mesaisonu')) {
    await game({}, { manual: true });
    await pg.evaluate(() => {
      const U = window.__ofis.scene.getScene('UI');
      U.showShiftEnd({ kills: 184, level: 12, onDone: () => {} });
      U.time.timeScale = 1;
    });
    await pg.waitForTimeout(260);
    await pg.evaluate(() => {
      // ?test kartı 0,3 sn'de kapatır: kare için son hâli
      const U = window.__ofis.scene.getScene('UI');
      U.time.removeAllEvents();
    });
    await pg.waitForTimeout(1300);
    await shot('mesai-sonu');
    await reset();
  }
  const go = (key, d) =>
    pg.evaluate(
      ([k, d]) => {
        const G = window.__ofis.scene;
        (
          G.getScenes(true).find((s) => !['Update', 'Boot'].includes(s.scene.key)) ?? G.getScene('Title')
        ).scene.start(k, d);
      },
      [key, d],
    );
  if (want('ocak')) {
    // üç hâl: giriş (Murat), dokununca, ziyaretçi + cevap; hafta sonu etiketi
    const day = (n) => ({
      ...SAVE,
      schema: 8,
      day: n,
      runs: n,
      wins: n,
      cal: { of: 'story', day: n, tries: 0, next: null, lastTwist: null },
    });
    const cv = () => window.__ofis.scene.getScene('Hub').probe;
    for (const [ad, d, act] of [
      ['ocak', 2, null],
      ['ocak-ziyaret', 5, 'visit'],
    ]) {
      await open('&ocak', {}, day(d));
      await go('Hub', { persona: 'pinar', weekEnd: d === 5, win: true });
      await pg.waitForFunction(cv);
      await pg.waitForTimeout(900);
      if (act) {
        const o = await pg.evaluate((a) => {
          const H = window.__ofis.scene.getScene('Hub'),
            k = window.__layout.current.s,
            q = H.probe.objects.find((x) => x.act === a) ?? H.probe.objects.find((x) => x.act === 'talk');
          return q && { x: (q.hit.x + q.hit.w / 2) * k, y: (q.hit.y + q.hit.h / 2) * k, act: q.act };
        }, act);
        if (o) await pg.mouse.click(o.x, o.y);
        await pg.waitForTimeout(700);
      }
      await shot(ad);
    }
  }
  if (want('ozluk')) {
    await open('&faz3&card');
    await go('Shop', { persona: 'pinar' });
    await pg.waitForFunction(() => window.__ofis.scene.isActive('Shop'));
    await pg.waitForTimeout(600);
    await shot('ozluk');
  }
  const OVER = {
    win: false,
    total: 96,
    pay: { total: 96, base: 96, mult: 1.2, why: ['Terfi yok'], log: [] },
    twist: null,
    weekEnd: false,
    killer: 'kuyruk',
    best: 700,
    text: 'Şifren açıldı, yetkilerin kapandı. Kartın turnikede bir kez daha denendi.',
    goals: [],
    report: null,
  };
  const over = async (ad, m) => {
    await reset();
    await pg.evaluate((m) => window.__ofis.scene.getScene('UI').showOver(m), { ...OVER, ...m });
    await pg.waitForTimeout(1300);
    await shot(ad);
  };
  if (want('vaka')) {
    await game({}, { manual: true });
    await over('vaka', {
      daily: {
        score: 12840,
        kills: 184,
        best: 12840,
        newBest: true,
        streak: 3,
        prim: 24,
        plan: { key: '2026-12-23', persona: 'pinar', dayIdx: 2 },
      },
    });
  }
  if (want('karne')) {
    await game({}, { manual: true });
    await over('karne-uzun', { goals: GOALS, report: REPORT });
    await over('karne-uzun-iyi', { win: true, goals: GOALS, report: { ...REPORT, cause: null } });
  }
  if (want('secim')) {
    // gün içi ara sahnede seçim (11:00 Murat): satır bitmiş, düğmeler açık
    await game({}, { agenda: undefined });
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      Array.from(G.timeline.due(149.85));
      G.t = 149.9;
    });
    await pg.waitForFunction(() => window.__ofis.scene.isActive('Cut'));
    await pg.waitForTimeout(400);
    await pg.evaluate(() => {
      const C = window.__ofis.scene.getScene('Cut');
      let g = 0;
      while (C.chc && C.i < C.chc.at && g++ < 20) {
        for (let k = 0; k < 300 && C.typing; k++) C.update(0, 16);
        C.next();
      }
      for (let k = 0; k < 300 && C.typing; k++) C.update(0, 16);
      C.update(0, 16);
    });
    await pg.waitForTimeout(900);
    await shot('secim');
  }
  await ctx.close();
}
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
server.kill();
process.exit(0);
