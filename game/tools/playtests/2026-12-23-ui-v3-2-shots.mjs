#!/usr/bin/env node
// Arayüz v3, ikinci tur kareleri: mola, danışma, El Kitabı, karne, Survivor sonucu, Özlük, Sicil, küçük kartlar.
// Sessiz: ?test + of_mute=1 + --mute-audio. Veri sabit: önce/sonra karşılaştırılır.
// Kullanım: DIST=game/dist OUT=/tmp/kare node game/tools/playtests/2026-12-23-ui-v3-2-shots.mjs [390|320|pc …] [ad …]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import net from 'node:net';

const gameDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.resolve(process.env.DIST ?? path.join(gameDir, 'dist'));
const OUT = path.resolve(process.env.OUT ?? path.join(gameDir, 'tests/shots-ui-v3-2'));
mkdirSync(OUT, { recursive: true });
const data = (f) => JSON.parse(readFileSync(path.join(gameDir, 'src/data', f), 'utf8'));
const args = process.argv.slice(2),
  sizes = args.filter((a) => ['390', '320', 'pc'].includes(a)),
  names = args.filter((a) => !['390', '320', 'pc'].includes(a)),
  want = (n) => !names.length || names.some((x) => n.startsWith(x));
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
].filter((v) => !sizes.length || sizes.includes(v[0]));
const KT = data('modes.json').karneRules.iv,
  REP = (layout) => ({
    layout,
    text: KT.text,
    rows: [
      { id: 'latte', icon: '', name: 'Ice Latte', dmg: 18420, share: 0.61 },
      { id: 'faks', icon: '', name: 'Faks Makinesi', dmg: 7210, share: 0.24 },
      { id: 'kartvizit', icon: '', name: 'Kartvizit', dmg: 4490, share: 0.15 },
    ],
    total: 30120,
    cause: { name: 'Hayro Şef', clock: '15:40' },
    quip: null,
  });
const PAY = { total: 96, base: 96, mult: 1.2, why: ['Terfi yok'], log: [] },
  GOALS = data('goals.json')
    .goals.slice(0, 1)
    .map((g) => g.id),
  ACH = data('goals.json').survivor.goals.slice(0, 1),
  FIRED = data('fired.json').by;
process.on('exit', () => server.kill());
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
for (const [name, vp, sa] of VIEWS) {
  const ctx = await b.newContext(vp);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(90000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
  const active = (k) => pg.waitForFunction((q) => window.__ofis?.scene.isActive(q), k);
  const shot = (s) => pg.screenshot({ path: path.join(OUT, `${name}-${s}.png`) });
  const open = async (q = '') => {
    const url = `http://localhost:${PORT}/?test&sa=${sa}${q}`;
    await pg.goto(url);
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0);
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    await active(q.includes('modes=0') ? 'Title' : 'Modes');
    await pg.waitForTimeout(700);
  };
  const boxes = (key, pick) =>
    pg.evaluate(
      ([key, pick]) => {
        const S = window.__ofis.scene.getScene(key),
          z = S.cameras.main.zoom / window.devicePixelRatio,
          d = S.probe.desk,
          o = pick === 'close' ? d.close : (d.items.concat(d.tabs).find((i) => i.id === pick) ?? null);
        return o && { x: (o.x + o.w / 2) * z, y: (o.y + o.h / 2) * z };
      },
      [key, pick],
    );
  const opened = (k) =>
    pg.waitForFunction((k) => window.__ofis.scene.getScene('Modes').probe.desk.open === k, k);
  const tap = async (key, pick, wait = 1000) => {
    const q = await boxes(key, pick);
    if (!q) return errs.push(`${name} ${pick} kutusu yok`);
    await pg.mouse.click(q.x, q.y);
    await pg.waitForTimeout(wait);
  };
  if (['danisma', 'elkitabi', 'hakkimizda', 'teklif'].some(want)) {
    await open('&iv=1');
    const desk = () => pg.keyboard.press('h');
    await desk();
    await pg.waitForTimeout(500);
    await shot('danisma');
    if (want('elkitabi')) {
      await tap('Modes', 'handbook', 300);
      await opened('handbook');
      await pg.waitForTimeout(300);
      await shot('elkitabi');
      await tap('Modes', 'weapons', 400);
      await shot('elkitabi-silah');
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(500);
    }
    if (want('teklif')) {
      await opened('desk');
      await tap('Modes', 'offer', 300);
      await opened('offer');
      await pg.waitForTimeout(300);
      await shot('teklif');
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(500);
    }
    if (want('hakkimizda')) {
      await opened('desk');
      await tap('Modes', 'about', 300);
      await opened('about');
      await pg.waitForTimeout(300);
      await shot('hakkimizda');
    }
  }
  if (['ozluk', 'sicil', 'form', 'guncelle', 'veda', 'gunluk', 'mesai', 'sozlesme'].some(want)) {
    await open('&modes=0&faz3&card');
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
    if (want('guncelle')) {
      await pg.evaluate(() => window.__ofis.scene.run('Update'));
      await active('Update');
      await pg.evaluate(() => {
        const U = window.__ofis.scene.getScene('Update');
        U.tick = () => {};
        U.build(U.cameras.main.width / U.cameras.main.zoom);
        U.scene.bringToTop();
        U.box.setVisible(true).setAlpha(1);
      });
      await pg.waitForTimeout(300);
      await shot('guncelle');
      await pg.evaluate(() => window.__ofis.scene.getScene('Update').box.setVisible(false));
    }
    if (want('form')) {
      await pg.evaluate(() => window.__ofis.scene.getScene('Title').openForm());
      await pg.waitForTimeout(500);
      await shot('form');
      await pg.keyboard.press('Enter');
      await pg.waitForTimeout(120);
      await shot('form-kase');
      await pg.waitForTimeout(900);
    }
    if (want('ozluk')) {
      await go('Shop', { persona: 'pinar' });
      await active('Shop');
      await pg.waitForTimeout(500);
      await shot('ozluk');
    }
    if (want('sozlesme')) {
      await go('Shop', { persona: 'pinar' });
      await active('Shop');
      await pg.waitForTimeout(400);
      await pg.evaluate(() => {
        const S = window.__ofis.scene.getScene('Shop'),
          r = S.children.list.find((o) => o.name === 'contractRow');
        r?.list[0].emit('pointerup');
      });
      await pg.waitForTimeout(400);
      await shot('sozlesme');
    }
    if (want('sicil')) {
      await go('Sicil', {});
      await active('Sicil');
      await pg.waitForTimeout(500);
      await shot('sicil');
      await go('Sicil', { tab: 'goals', open: 'persona' });
      await pg.waitForTimeout(600);
      await shot('sicil-hedef');
    }
    if (want('mesai')) {
      await go('Agenda', { persona: 'pinar', next: { scene: 'Title' } });
      await active('Agenda');
      await pg.waitForTimeout(500);
      await shot('mesai');
    }
  }
  if (
    [
      'mola',
      'karne',
      'survivor',
      'kovuldun',
      'nefes',
      'kal',
      'ulti',
      'ayrinti',
      'vaka',
      'mulakat',
      'fazlamesai',
    ].some(want)
  ) {
    const game = async (q = '', d = {}) => {
      await open(`&modes=0${q}`);
      await pg.evaluate(
        (d) =>
          window.__ofis.scene.getScene('Title').scene.start('Game', {
            persona: 'pinar',
            seed: 7,
            manual: true,
            agenda: 'kopru',
            curse: 'kamera',
            ...d,
          }),
        d,
      );
      await pg.waitForFunction(
        () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
      );
      await pg.waitForTimeout(400);
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game');
        G.t = 120;
        G.spawnT = 1e9;
        G.w = { latte: 4, faks: 2, kartvizit: 1 };
        G.pas = { espresso: 2 };
        G.recompute();
        G.p.level = 7;
        G.p.kills = 184;
        if (G.ultiBar) G.ultiBar.v = 70;
        G.step(1 / 60);
        window.__ofis.scene.getScene('UI').clearNotices?.();
      });
    };
    const ui = (fn, a) =>
      pg.evaluate(
        ([fn, a]) => {
          const U = window.__ofis.scene.getScene('UI');
          U.children.list.filter((o) => o.depth >= 30 && o.type === 'Container').forEach((o) => o.destroy());
          U[fn](...a);
        },
        [fn, a],
      );
    await game();
    if (want('ulti')) {
      await shot('ulti');
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game');
        G.ultiBar.v = G.ultiBar.max ?? 100;
        for (let i = 0; i < 20; i++) G.step(1 / 60);
      });
      await pg.waitForTimeout(500);
      await shot('ulti-hazir');
    }
    if (want('ayrinti')) {
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game');
        G.pickN = 1;
        G.pickI = 1;
        G.pickTag = '';
        G.choosing = true;
        G.options = [
          { kind: 'w', id: 'latte', lv: 2 },
          { kind: 'w', id: 'faks', lv: 0 },
          { kind: 'p', id: 'espresso', lv: 2 },
        ];
        G.events.emit('levelup', G.options);
      });
      await pg.waitForTimeout(900);
      await pg.evaluate(() => {
        const U = window.__ofis.scene.getScene('UI');
        const c = U.cards;
        if (innerWidth < 700) c.getData('openSheet')(0);
        else c.getData('detail')(0);
      });
      await pg.waitForTimeout(400);
      await shot('ayrinti');
      await pg.evaluate(() => {
        const U = window.__ofis.scene.getScene('UI');
        U.cards.destroy();
        U.cards = undefined;
        window.__ofis.scene.getScene('Game').choosing = false;
      });
    }
    if (want('mola')) {
      await pg.evaluate(() => window.__ofis.scene.getScene('Game').pause());
      await pg.waitForTimeout(500);
      await shot('mola');
      await pg.evaluate(() => {
        window.__ofis.scene.getScene('UI').pauseBox?.destroy();
      });
    }
    const M = (o) => ({
      win: false,
      total: 96,
      pay: PAY,
      twist: null,
      weekEnd: false,
      killer: 'kuyruk',
      best: 700,
      text: 'Şifren açıldı, yetkilerin kapandı. Kartın turnikede bir kez daha denendi.',
      goals: GOALS,
      report: null,
      ...o,
    });
    if (want('karne')) {
      await ui('showOver', [M({})]);
      await pg.waitForTimeout(1300);
      await shot('karne');
      await ui('showOver', [M({ win: true, goals: [] })]);
      await pg.waitForTimeout(1300);
      await shot('karne-iyi');
    }
    if (want('survivor')) {
      const iv = {
        done: false,
        hidden: false,
        badgeNew: false,
        endure: 0,
        idle: 0,
        hint: null,
        form: { k: 2, mult: 1.2, first: 40, opened: null },
      };
      await ui('showOver', [M({ report: REP('compact'), iv, ach: { shown: ACH, more: 1 } })]);
      await pg.waitForTimeout(1400);
      await shot('survivor');
      await pg.evaluate(() => {
        const c = window.__ofis.scene.getScene('UI').children.list.find((o) => o.name === 'karne');
        c.getData('toggle')();
      });
      await pg.waitForTimeout(300);
      await shot('survivor-ayrinti');
      await ui('showOver', [
        M({ win: true, report: { ...REP('compact'), cause: null }, iv: { ...iv, done: true } }),
      ]);
      await pg.waitForTimeout(1400);
      await shot('survivor-iyi');
    }
    if (want('vaka')) {
      await ui('showOver', [
        M({
          daily: {
            score: 12840,
            kills: 184,
            best: 12840,
            newBest: true,
            streak: 3,
            prim: 24,
            plan: { key: '2026-12-23', persona: 'pinar', dayIdx: 2 },
          },
        }),
      ]);
      await pg.waitForTimeout(900);
      await shot('vaka');
    }
    if (want('fazlamesai')) {
      const ot = async (ad, olay, veri) => {
        await pg.evaluate(
          ([olay, veri]) => {
            const G = window.__ofis.scene.getScene('Game'),
              U = window.__ofis.scene.getScene('UI');
            U.children.list
              .filter((o) => o.depth >= 30 && o.type === 'Container')
              .forEach((o) => o.destroy());
            G.events.emit(olay, veri);
          },
          [olay, veri],
        );
        await pg.waitForTimeout(900);
        await shot(ad);
      };
      await ot('fm-nefes', 'otBreather', {
        clock: '19:00',
        lock: 0.2,
        tea: true,
        offers: [
          { id: 'kamera', t: 'Açık Kamera Politikası', risk: 'Düşmanlar %20 hızlı.' },
          { id: 'caysiz', t: 'Çaysız Gün', risk: 'Çay yok, can yenilenmesi yok.' },
        ],
      });
      await ot('fm-sonuc', 'otOver', {
        how: 'home',
        clock: '21:00',
        newBest: true,
        hours: 3,
        kills: 612,
        score: 2140,
        pay: 180,
        entry: 'title',
      });
    }
    if (want('kovuldun')) {
      const card = Object.values(FIRED)[0],
        one = Array.isArray(card) ? card[0] : card;
      await pg.evaluate((card) => {
        const U = window.__ofis.scene.getScene('UI');
        U.children.list.filter((o) => o.depth >= 30 && o.type === 'Container').forEach((o) => o.destroy());
        const f = { scene: 'elevator', t: 2.4, all: 4, done: false };
        window.__ofis.scene.getScene('UI').scene.launch('Fired', {
          persona: 'pinar',
          fig: { boss: 'kuyruk' },
          card,
          hour: 15,
          clock: () => f,
          tap: () => {},
        });
      }, one);
      await active('Fired');
      await pg.waitForTimeout(700);
      await shot('kovuldun');
      await pg.evaluate(() => window.__ofis.scene.stop('Fired'));
    }
  }
  if (want('mulakat')) {
    await open('&modes=0&iv=1');
    await pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
    );
    await pg.waitForFunction(() => window.__ofis.scene.getScene('UI')?.children?.getByName('ivCard'));
    await pg.waitForTimeout(500);
    await shot('mulakat');
  }
  await ctx.close();
}
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
server.kill();
process.exit(0);
