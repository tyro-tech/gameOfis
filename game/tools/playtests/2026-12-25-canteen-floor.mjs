// Yemekhane (kat −1; office-rooms.json maps.yemekhane, art/canteen-art.ts) kareleri: lobi, salon, servis hattı, mutfak,
// kasa, iade, kalabalık an (~180 düşman, XP, düşman mermisi), 3×3 blok kuşbakışı ve "Açık Ofis | Otopark | Yemekhane"
// yan yana (aynı tohum, aynı kalabalık). Telefon 402×874 (DPR 3), PC 1440×900. Sonraki mekân için SPOTS, ROOM_SPOT ve
// YAN'a satır ekle (Sunucu Odası: VENUE=sunucu, Arşiv Bodrumu: VENUE=arsiv, Çatı: VENUE=cati, Metrobüs: VENUE=metrobus).
// Önce derle (`npm run game:build`). Sessiz (?test, --mute-audio, of_mute=1).
//   npx vite-node game/tools/playtests/2026-12-25-canteen-floor.mjs [klasör]   (VENUE=yemekhane|sunucu|toplanti|arsiv|cati|metrobus, DIST=<dist>,
//   SEED=7, ONLY=yer,kalabalik,ozet,kus,kapi,yan,kart)
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { planBlock, roomX0 } from '../../src/systems/floor-plan.ts';

const VENUE = process.env.VENUE || 'yemekhane';
/** kare adı → [varyant, oda içi kahraman noktası]; `lobi` hep doğuş bloğu */
const SPOTS = {
  yemekhane: {
    salon: ['hall-a', 130, 176],
    servis: ['serve-a', 144, 150],
    mutfak: ['kitchen-a', 110, 170],
    kasa: ['till-a', 150, 200],
    iade: ['dish-a', 150, 150],
  },
  sunucu: {
    raf: ['aisle-a', 144, 150],
    bakim: ['service-a', 144, 196],
    izleme: ['noc-a', 110, 170],
    klima: ['cool-b', 150, 160],
    kablo: ['cable-b', 144, 150],
  },
  toplanti: {
    salon: ['salon-a', 96, 172],
    fuaye: ['foyer-a', 144, 150],
    sunum: ['stage-a', 144, 200],
    uzun: ['salon-c', 104, 210],
    kayit: ['checkin-a', 144, 130],
    ayakustu: ['talk-a', 150, 176],
  },
  arsiv: {
    sokak: ['stacks-b', 144, 150],
    kose: ['corner-b', 190, 140],
    imza: ['seal-a', 110, 170],
    okuma: ['read-a', 144, 190],
    kompakt: ['compact-a', 144, 150],
    kabul: ['intake-a', 144, 150],
  },
  cati: {
    klima: ['klima-a', 144, 190],
    mola: ['mola-a', 144, 190],
    teknik: ['teknik-a', 110, 190],
    panel: ['panel-a', 144, 144],
    jenerator: ['gen-a', 144, 190],
    anten: ['mast-a', 170, 200],
  },
  metrobus: {
    arac: ['bus-a', 136, 190],
    arac2: ['bus-b', 120, 150],
    peron: ['platform-a', 144, 150],
    sundurma: ['shelter-a', 144, 190],
    turnike: ['gates-a', 144, 200],
    simit: ['kiosk-a', 144, 170],
  },
}[VENUE];
const CROWD = Object.values(SPOTS)[0];
/** duvarlı odanın karesi (kapı kareleri buradan; burada adı olmayan mekânda, ör. cati, kapı bölümü atlanır) ve yan yana karşılaştırılan mekânlar */
const ROOM_SPOT = {
  yemekhane: 'mutfak',
  sunucu: 'izleme',
  toplanti: 'salon',
  arsiv: 'imza',
  metrobus: 'arac',
}[VENUE];
const YAN = {
  yemekhane: ['acik', 'otopark', VENUE],
  sunucu: ['otopark', 'yemekhane', VENUE],
  toplanti: ['yemekhane', 'sunucu', VENUE],
  arsiv: ['yemekhane', 'sunucu', VENUE],
  cati: ['yemekhane', 'sunucu', VENUE],
  metrobus: ['yemekhane', 'sunucu', VENUE],
}[VENUE];
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, `../docs/generated/mekan-${VENUE}`));
mkdirSync(OUT, { recursive: true });
const DIST = path.resolve(process.env.DIST || path.join(here, 'dist'));
const SEED = +(process.env.SEED || 7);
const ONLY = process.env.ONLY?.split(',');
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
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const VIEWS = {
  telefon: { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
  pc: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  kus: { viewport: { width: 960, height: 960 }, deviceScaleFactor: 2 },
};
const TYPES = ['zombie', 'wa', 'hediye', 'zombie', 'hamam', 'mail', 'torpilli', 'sinek', 'cal', 'salyangoz'];
/** lobiye en yakın bu varyant */
function find(variant) {
  for (let r = 1; r < 9; r++)
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) if (planBlock(i, j, SEED, VENUE).variant === variant) return [i, j];
  return [1, 0];
}
const spot = ([variant, x, y]) => {
  const [i, j] = find(variant),
    p = planBlock(i, j, SEED, VENUE);
  return { bi: i, bj: j, x: roomX0(i) + (p.mirror ? 288 - x : x), y: roomX0(j) + y };
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const info = { venue: VENUE, seed: SEED };

async function open(view, venue) {
  const ctx = await b.newContext(VIEWS[view]);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${view} ${venue} ${e.message}`));
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&iv=1&venue=${venue}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0);
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
  await pg.evaluate(
    (seed) =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed, manual: true, iv: true }),
    SEED,
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(300);
  const got = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.iv.card = 0;
    window.__tick = (joy) => {
      G.joy = joy ?? null;
      G.step(1 / 60);
      G.p.hp = G.p.maxHp;
      if (G.choosing) G.choose(G.options[0]);
    };
    return G.venue;
  });
  if (got !== venue) errs.push(`${view}: mekân ${got}, istenen ${venue}`);
  return { ctx, pg };
}
/** Oyuncuyu taşır, birkaç adım yürütür (kare otursun). */
const go = (pg, x, y, n = 30) =>
  pg.evaluate(
    ({ x, y, n }) => {
      const G = window.__ofis.scene.getScene('Game');
      G.p.x = x;
      G.p.y = y;
      for (let k = 0; k < n; k++) window.__tick();
      G.p.x = x;
      G.p.y = y;
      for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
      window.__tick();
    },
    { x, y, n },
  );
/** Kalabalık: halka halka karışık düşman, araya XP ve düşman mermisi; `n` adım yürür (duvar/eşya kuralı işler). */
const crowd = (pg, x, y, count) =>
  pg.evaluate(
    ({ x, y, count, TYPES }) => {
      const G = window.__ofis.scene.getScene('Game');
      G.p.x = x;
      G.p.y = y;
      for (let k = 0; k < 20; k++) window.__tick();
      G.p.x = x;
      G.p.y = y;
      for (let k = 0; k < count; k++) {
        const a = k * 2.399963,
          R = 60 + Math.sqrt(k) * 19,
          X = x + Math.cos(a) * R,
          Y = y + Math.sin(a) * R * 1.35;
        if (G.walls.hit(X, Y, 8, 6)) continue; // eşya / duvar üstüne konmaz
        const e = G.spawn(TYPES[k % TYPES.length], X, Y);
        e.hp = e.maxhp = 4000;
      }
      for (let k = 0; k < 40; k++) window.__tick();
      for (let k = 0; k < 46; k++) {
        const a = k * 2.1 + 0.4,
          R = 34 + (k % 9) * 17;
        G.addGem(x + Math.cos(a) * R, y + Math.sin(a) * R * 1.3, k % 7 ? 1 : 12, k % 23 === 0);
      }
      for (let k = 0; k < 14; k++) {
        const a = k * 0.45,
          kk = ['bmail', 'tray', 'note'][k % 3],
          has = G.textures.get('sp').has(`${kk}_0`) ? kk : 'mail',
          X = x + Math.cos(a) * (46 + k * 5),
          Y = y + Math.sin(a) * (52 + k * 6);
        G.ebul.push({ x: X, y: Y, vx: 0, vy: 0, r: 5, d: 0, k: has, t: 0, life: 9, spr: G.add.image(X, Y, 'sp', `${has}_0`).setDepth(1e5) }); // prettier-ignore
      }
      return { en: G.en.filter((e) => !e.dead).length, gems: G.gems.length, zoom: G.cameras.main.zoom };
    },
    { x, y, count, TYPES },
  );
/** Açılış bildirim kartı ve konuşma balonu kareyi örtmesin (elle adımda kapanmaz). */
const hush = (pg) =>
  pg.evaluate(() => {
    const g = window.__ofis,
      G = g?.scene.getScene('Game');
    g?.scene.getScene('UI')?.clearNotices?.();
    if (G?.bubbles) G.bubbles = [];
  });
const shot = async (pg, name) => {
  await hush(pg);
  await pg.waitForTimeout(450);
  await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(name);
};

for (const view of ['telefon', 'pc'])
  if (want('yer') || want('kalabalik')) {
    const { ctx, pg } = await open(view, VENUE);
    if (want('yer')) {
      await go(pg, 0, 24);
      await shot(pg, `1-lobi-${view}`);
      if (view === 'telefon')
        for (const [n, s] of Object.entries(SPOTS)) {
          const q = spot(s);
          info[n] = [q.bi, q.bj];
          await go(pg, q.x, q.y);
          await shot(pg, `2-${n}-${view}`);
        }
    }
    if (want('kalabalik')) {
      const q = spot(CROWD);
      info[`kalabalik-${view}`] = await crowd(pg, q.x, q.y, 190);
      await shot(pg, `3-kalabalik-${view}`);
    }
    info.office = await pg.evaluate(() => window.__ofis.scene.getScene('Game').office.stats());
    await ctx.close();
  }

// beş telefon karesi tek görselde: lobi, ilk üç nokta, kalabalık
if (want('ozet')) {
  const names = [
      '1-lobi',
      ...Object.keys(SPOTS)
        .slice(0, 3)
        .map((n) => `2-${n}`),
      '3-kalabalik',
    ],
    ctx = await b.newContext({ viewport: { width: 5 * 603 + 4 * 12, height: 1311 }, deviceScaleFactor: 1 }),
    pg = await ctx.newPage();
  await pg.setContent(
    `<body style="margin:0;background:#15171c;display:flex;gap:12px">${names.map((n) => `<img src="data:image/png;base64,${readFileSync(path.join(OUT, `${n}-telefon.png`)).toString('base64')}" style="width:603px;height:1311px">`).join('')}</body>`,
  );
  await shot(pg, 'ozet-telefon');
  await ctx.close();
}

if (want('kus')) {
  const { ctx, pg } = await open('kus', VENUE);
  for (const [n, cx, cy] of [
    ['4-kusbakisi-3x3', 0, 0],
    ['4b-kusbakisi-3x3', 960, 320],
  ]) {
    await go(pg, cx, cy + 20);
    await pg.evaluate(
      ({ cx, cy }) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game'),
          cam = G.cameras.main;
        g.scene.getScene('UI').cameras.main.setVisible(false);
        cam.stopFollow();
        cam.setZoom(cam.width / 960);
        cam.centerOn(cx, cy);
        for (let k = 0; k < 40; k++) {
          cam.preRender?.();
          G.office.update(0);
        }
      },
      { cx, cy },
    );
    await pg.waitForTimeout(1500);
    await shot(pg, n);
  }
  await ctx.close();
}

// oda yakın kare: kapılar kapalı, sonra açık (grup doğarkenki çizim). Duvarlı, kapılı odası olmayan mekânda atlanır.
const ROOM = ROOM_SPOT && spot(SPOTS[ROOM_SPOT]);
if (want('kapi') && ROOM && planBlock(ROOM.bi, ROOM.bj, SEED, VENUE).doors.some((d) => d.room)) {
  const { bi, bj } = ROOM;
  const { ctx, pg } = await open('pc', VENUE);
  await go(pg, roomX0(bi) + 144, roomX0(bj) + 170);
  for (const open of [false, true]) {
    info[`kapi-${open ? 'acik' : 'kapali'}`] = await pg.evaluate(
      ({ x, y, bi, bj, open }) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game'),
          cam = G.cameras.main,
          b = G.office.blocks.get(`${bi},${bj}`);
        g.scene.getScene('UI').cameras.main.setVisible(false);
        cam.stopFollow();
        cam.setZoom(5);
        cam.centerOn(x, y);
        G.office.openDoors(open ? b.plan.doors : null);
        if (open) G.office.openDoors = () => {}; // sonraki kare kapatmasın
        return [...b.doors.values()].map((m) => m.frame.name);
      },
      { x: roomX0(bi) + 144, y: roomX0(bj) + 90, bi, bj, open },
    );
    await shot(pg, `6-kapi-${open ? 'acik' : 'kapali'}`);
  }
  // kapı kuralının kapalı karesi (`_2`) olan mekân: aynı oda, kapılar kilitli
  const shut = await pg.evaluate((id) => {
    const b = window.__ofis.scene.getScene('Game').office.blocks.get(id);
    return [...b.doors.values()].filter((m) => {
      const k = m.getData('door').replace(/_0$/, '_2');
      return m.texture.has(k) && m.setFrame(k);
    }).length;
  }, `${bi},${bj}`);
  if (shut) await shot(pg, '6-kapi-kilitli');
  await ctx.close();
}

// mekân kartı: gerçek "Mekân seç" sayfası. Mekân veride kapalıysa yalnız bu sekmede, paketlenmiş veride açılır.
if (want('kart')) {
  const ctx = await b.newContext({ ...VIEWS.telefon, serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`kart ${e.message}`));
  await pg.route('**/assets/*.js', async (r) => {
    const res = await r.fetch(),
      body = (await res.text()).replaceAll(`map:"${VENUE}"}`, `map:"${VENUE}",open:!0}`);
    await r.fulfill({ response: res, body });
  });
  await pg.goto(`http://localhost:${PORT}/?test&iv=1&modes`);
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Modes'));
  await pg.evaluate(() => window.__ofis.scene.getScene('Modes').scene.start('Title', { mode: 'survivor' }));
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'));
  await pg.waitForTimeout(1200);
  const box = await pg.evaluate(() => window.__ofis.scene.getScene('Title').venueBtn.box);
  await pg.touchscreen.tap(box.x + box.w / 2, box.y + box.h / 2);
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Title').venueProbe.open === true);
  info.kart = await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').venueProbe.cards.map((c) => `${c.floor} ${c.name}`),
  );
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: path.join(OUT, '7-kart-telefon.png') });
  console.log('7-kart-telefon');
  await ctx.close();
}

if (want('yan'))
  for (const view of ['telefon', 'pc']) {
    const imgs = [];
    for (const venue of YAN) {
      const { ctx, pg } = await open(view, venue);
      info[`yan-${view}-${venue}`] = await crowd(pg, 8, 330, 190);
      await hush(pg);
      await pg.waitForTimeout(450);
      imgs.push((await pg.screenshot()).toString('base64'));
      await ctx.close();
    }
    const v = VIEWS[view],
      w = v.viewport.width * v.deviceScaleFactor,
      h = v.viewport.height * v.deviceScaleFactor,
      sctx = await b.newContext({ viewport: { width: w * 3 + 48, height: h }, deviceScaleFactor: 1 }),
      sp = await sctx.newPage();
    await sp.setContent(
      `<body style="margin:0;background:#15171c;display:flex;gap:24px">${imgs.map((d) => `<img src="data:image/png;base64,${d}" style="width:${w}px;height:${h}px;image-rendering:pixelated">`).join('')}</body>`,
    );
    await shot(sp, `5-${YAN.join('-')}-${view}`);
    await sctx.close();
  }
await b.close();
stop();
const prev = (() => {
  try {
    return JSON.parse(readFileSync(path.join(OUT, 'bilgi.json'), 'utf8'));
  } catch {
    return {};
  }
})();
writeFileSync(path.join(OUT, 'bilgi.json'), JSON.stringify({ ...prev, ...info, errs }, null, 1));
console.log(JSON.stringify(info), errs.length ? `HATA ${errs.join(' | ')}` : 'ERR []');
process.exit(errs.length ? 1 : 0);
