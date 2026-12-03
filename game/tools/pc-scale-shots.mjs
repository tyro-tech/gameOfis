// FB4 önce/sonra kareleri: BASE=... OUT=... TAG=before node shots.mjs [cihaz…]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const BASE = process.env.BASE ?? 'http://localhost:5191';
const OUT = process.env.OUT;
const TAG = process.env.TAG ?? 'shot';
const ONLY = (process.env.SCREENS ?? 'cover,title,shop,sicil,game,cards,cards3,pause').split(',');
mkdirSync(OUT, { recursive: true });
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 2,
  gold: 640,
  earned: 900,
  runs: 2,
  wins: 2,
  kills: 420,
};
const ALL = [
  // Cenk'in cihazı en üstte: MacBook Retina 14" (1512×982@2) ve 1440×900@2; tam ekran ve pencereli (sekme+adres ~90)
  ['mac1512', 1512, 982, 2, false, '0,0'],
  ['mac1512w', 1512, 892, 2, false, '0,0'],
  ['mac1440w', 1440, 810, 2, false, '0,0'],
  ['pc1920', 1920, 1080, 1, false, '0,0'],
  ['pc2560', 2560, 1440, 1, false, '0,0'],
  ['mac1440', 1440, 900, 2, false, '0,0'],
  ['pc1366', 1366, 768, 1, false, '0,0'],
  ['pc1280', 1280, 720, 1, false, '0,0'],
  ['win125', 1536, 864, 1.25, false, '0,0'],
  ['win150', 1280, 720, 1.5, false, '0,0'],
  ['zoom110', 1745, 982, 1.1, false, '0,0'],
  ['chrome1920', 1920, 960, 1, false, '0,0'],
  ['chrome1920b', 1920, 865, 1, false, '0,0'], // yer imi çubuğu + bilgi bandı (Cenk 3.webp)
  ['mba1470', 1470, 830, 2, false, '0,0'],
  ['phone402', 402, 874, 3, true, '47,34'],
];
const pick = process.argv.slice(2);
const SHOTS = pick.length ? ALL.filter((s) => pick.includes(s[0])) : ALL;
// metin çakışması: sahnedeki görünür Text nesnelerinin sınır kutuları kesişiyor mu (kapta da)
// minDepth: yalnız bu derinlikteki ve üstündeki üst düzey nesneler (UI'de karartmanın altı sayılmaz); kutu payı
// (satır boşluğu, kontur) için 6 px'e kadar dikey kesişme sayılmaz
const overlaps = (pg, scene, minDepth = -1e9) =>
  pg.evaluate(
    ([scene, minDepth]) => {
      const sc = window.__ofis.scene.getScene(scene),
        out = [];
      const walk = (list, vis, al) => {
        for (const o of list) {
          const v = vis && o.visible !== false,
            a = al * (o.alpha ?? 1);
          if (o.list) walk(o.list, v, a);
          else if (o.type === 'Text' && v && a > 0.3 && o.text.trim()) out.push(o);
        }
      };
      walk(
        sc.children.list.filter((o) => (o.depth ?? 0) >= minDepth),
        true,
        1,
      );
      const bs = out.map((t) => ({
        t: t.text.slice(0, 24).replace(/\n/g, ' '),
        b: t.getBounds(),
        d: t.depth,
      }));
      const hits = [];
      for (let i = 0; i < bs.length; i++)
        for (let j = i + 1; j < bs.length; j++) {
          const A = bs[i].b,
            B = bs[j].b,
            w = Math.min(A.right, B.right) - Math.max(A.left, B.left),
            h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
          if (w > 2 && h > 6) hits.push(`"${bs[i].t}" × "${bs[j].t}" (${Math.round(w)}×${Math.round(h)})`);
        }
      return hits;
    },
    [scene, minDepth],
  );
const overlapLog = {};
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [],
  info = {};
for (const [name, w, h, dsf, touch, sa] of SHOTS) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: dsf,
    hasTouch: touch,
    isMobile: touch,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 30000 });
  const shot = (s, clip) => pg.screenshot({ path: path.join(OUT, `${TAG}-${name}-${s}.png`), clip });
  await pg.goto(`${BASE}/?test&sa=${sa}`);
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  if (ONLY.includes('cover')) {
    await pg.addInitScript(() => (window.__coverHold = 'end'));
    await pg.goto(`${BASE}/?test&cover&sa=${sa}`);
    await pg.waitForFunction(
      () =>
        document.getElementById('boot')?.classList.contains('ready') ||
        window.__ofis?.scene.isActive('Cover'),
      null,
      { timeout: 30000 },
    );
    await pg.waitForTimeout(300);
    // tekrar açılışta #boot dokunuş bekler; park açıksa dokunuş sekansı atlar (kart FO5), o yüzden yalnız #boot'a
    if (await pg.evaluate(() => !!document.getElementById('boot'))) await pg.mouse.click(w / 2, h / 2);
    await pg
      .waitForFunction(() => window.__ofis?.scene.isPaused('Cover'), null, { timeout: 15000 })
      .catch(() => errs.push(name + ' cover hold yok'));
    await pg.waitForTimeout(200);
    await shot('cover');
    await pg.evaluate(() => (window.__coverHold = null));
  }
  await pg.goto(`${BASE}/?test&sa=${sa}`);
  await active('Title');
  await pg.waitForTimeout(1500);
  const L = await pg.evaluate(() => {
    const l = window.__layout.current;
    return { profile: l.profile, s: l.s, dpr: l.dpr, W: l.W, H: l.H, world: l.world };
  });
  info[name] = L;
  if (ONLY.includes('title')) {
    await shot('title');
    overlapLog[`${name}-title`] = await overlaps(pg, 'Title');
  }
  for (const [k, scene, data] of [
    ['shop', 'Shop', { weekend: false, persona: 'pinar' }],
    ['sicil', 'Sicil', {}],
  ]) {
    if (!ONLY.includes(k)) continue;
    await pg.evaluate(([sc, d]) => window.__ofis.scene.getScene('Title').scene.start(sc, d), [scene, data]);
    await active(scene);
    await pg.waitForTimeout(1200);
    await shot(k);
    overlapLog[`${name}-${k}`] = await overlaps(pg, scene);
    await pg.evaluate((sc) => window.__ofis.scene.getScene(sc).scene.start('Title'), scene);
    await active('Title');
    await pg.waitForTimeout(600);
  }
  if (!ONLY.some((s) => ['game', 'cards', 'cards3', 'pause', 'notice', 'resize'].includes(s))) {
    await ctx.close();
    continue;
  }
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
  );
  await active('UI');
  await pg.waitForTimeout(500);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.t = 150;
    for (let i = 0; i < 120; i++) G.step(1 / 60);
  });
  await pg.waitForTimeout(2500);
  if (ONLY.includes('game')) {
    await shot('game');
    if (!touch) await shot('game-hudzoom', { x: 0, y: 0, width: Math.min(w, 640), height: Math.min(h, 200) });
    overlapLog[`${name}-hud`] = await overlaps(pg, 'UI');
    const g = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      const c = G.cameras.main;
      return { zoom: c.zoom, vw: c.width / c.zoom, vh: c.height / c.zoom, viewR: G.viewR(), en: G.en.length };
    });
    info[name].game = g;
  }
  if (ONLY.includes('notice')) {
    // FB4 Ek 4: bildirim + etki çipleri + ilk-kez toast açıkken; kutular oyun alanı güvenli bölgesine giriyor mu
    // aynı oyun anı (canlı sürümde de çalışır, içe aktarma yok): kalabalık + 4 etki çipi + bildirim
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI');
      for (let i = 0; i < 36; i++) G.spawnRing('zombie');
      for (let i = 0; i < 90; i++) G.step(1 / 60);
      Object.assign(G, { curse: 'kamera', agenda: 'denetim', mod: 'mudur', morn: 'yagmur' });
      G.events.emit('chips');
      G.banner('20:00 · FAZLA MESAİ', 'Bedo kahve yapmayı öğrendi. Sana koymadı.');
      U.offerHint?.('curse');
    });
    await pg.waitForTimeout(900);
    await shot('notice');
    info[name].notice = await pg.evaluate(() => {
      const U = window.__ofis.scene.getScene('UI'),
        sp = window.__layout.current.hud.safePlay;
      const r = (o) => {
        const b = o.getBounds();
        return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
      };
      const boxes = {
        banner: U.bannerBox?.active ? r(U.bannerBox) : null,
        toast: U.toast?.t.visible ? r(U.toast.t) : null,
      };
      (U.chipObjs ?? []).forEach((c, i) => (boxes['chip' + i] = r(c)));
      const hit = (a) =>
        sp && a && a.x < sp.x + sp.w && sp.x < a.x + a.w && a.y < sp.y + sp.h && sp.y < a.y + a.h;
      return { safePlay: sp, boxes, inSafe: Object.keys(boxes).filter((k) => hit(boxes[k])) };
    });
    if (info[name].notice.inSafe.length)
      errs.push(`${name} güvenli bölgede: ${info[name].notice.inSafe.join(',')}`);
  }
  if (ONLY.includes('resize') && !touch) {
    // FB4 Ek 4 (3.webp): pencere kısalınca (tarayıcı bandı) HUD yeniden hizalanıyor mu
    await pg.setViewportSize({ width: w, height: h - 95 });
    await pg.waitForTimeout(1500);
    await shot('resize');
    info[name].resize = await pg.evaluate(() => {
      const U = window.__ofis.scene.getScene('UI'),
        l = window.__layout.current,
        c = U.cameras.main;
      return {
        W: l.W,
        H: l.H,
        cam: [c.width, c.height, c.zoom],
        canvas: [U.game.canvas.width, U.game.canvas.height],
        id: l.hud.identity,
      };
    });
    await pg.setViewportSize({ width: w, height: h });
    await pg.waitForTimeout(800);
  }
  if (ONLY.includes('pause')) {
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').pause());
    await pg.waitForTimeout(800);
    await shot('pause');
    overlapLog[`${name}-pause`] = await overlaps(pg, 'UI', 30);
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').resume());
    await pg.waitForTimeout(300);
  }
  if (ONLY.includes('cards')) {
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.w = { latte: 3, cay: 2 };
      G.pendingLv = 1;
      G.openLevelUp();
    });
    await pg.waitForTimeout(1500);
    await shot('cards');
    overlapLog[`${name}-cards`] = await overlaps(pg, 'UI', 20);
    if (!touch) {
      await shot('cards-zoom', {
        x: Math.round(w / 2 - 420),
        y: Math.round(h * 0.15),
        width: 840,
        height: Math.round(h * 0.55),
      });
      // ayrıntı yüzü (I)
      await pg.keyboard.press('i');
      await pg.waitForTimeout(700);
      await shot('cards-detail');
      overlapLog[`${name}-detail`] = await overlaps(pg, 'UI', 20);
      await pg.keyboard.press('i');
      await pg.waitForTimeout(400);
    }
  }
  if (ONLY.includes('cards3')) {
    // toplu terfi ×3 (sayaç "1/3" + kaynak etiketi)
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      const U = window.__ofis.scene.getScene('UI');
      U.cards?.destroy();
      U.cards = undefined;
      G.pendingLv = 3;
      G.openLevelUp();
    });
    await pg.waitForTimeout(1500);
    await shot('cards3');
    overlapLog[`${name}-cards3`] = await overlaps(pg, 'UI', 20);
  }
  await ctx.close();
}
writeFileSync(path.join(OUT, `${TAG}-layout.json`), JSON.stringify(info, null, 1));
writeFileSync(path.join(OUT, `${TAG}-overlaps.json`), JSON.stringify(overlapLog, null, 1));
for (const [k, v] of Object.entries(overlapLog)) if (v.length) console.log('ÇAKIŞMA', k, v.join(' | '));
console.log(JSON.stringify(info));
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
