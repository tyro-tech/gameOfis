#!/usr/bin/env node
// game/ headless "tam gün" testi (prototipteki v4t mantığı). Önce: npm run game:build
// - Pınar: sabit seed, doğal kart seçimi; 10:30'da tüm silahlar sv5 + evrim pasifleri verilir, 6 evrim sırayla seçilir.
//   Her silahın (evrimler dahil) hasar verdiği, banner sırasının EVENTS ile aynı olduğu, günün kazanılarak bittiği doğrulanır.
// - Mahmut: doğal oyun, tam gün.
// Geçme şartı: tüm kontroller OK ve "ERR []".
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const PORT = 4318;

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
const stop = () => server.kill('SIGTERM');
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(PORT))) {
      clearTimeout(to);
      res();
    }
  });
  server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
});

const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const errs = [];
const b = await chromium.launch();
try {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  // Her run temiz kayıtla (Pazartesi, 0 hak) ve taze sayfayla başlar → aynı seed aynı run.
  const freshTitle = async () => {
    await pg.goto(`http://localhost:${PORT}/?test`);
    await pg.evaluate(() => localStorage.clear());
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
  };

  const runDay = async (persona, seed, forceAll) => {
    await freshTitle();
    await pg.evaluate(
      ([persona, seed]) =>
        window.__ofis.scene.getScene('Title').scene.start('Game', { persona, seed, manual: true }),
      [persona, seed],
    );
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
    return pg.evaluate(
      ([forceAll]) => {
        const G = window.__ofis.scene.getScene('Game');
        const banners = [],
          evoSeen = [];
        G.events.on('banner', (m) => banners.push({ t: Math.round(G.t), title: m.title }));
        const startW = Object.keys(G.w);
        const seenTypes = new Set();
        const BASE = [
          'latte',
          'faks',
          'legacy',
          'atas',
          'cay',
          'postit',
          'kase',
          'kart',
          'kartvizit',
          'excel',
          'lazer',
          'post',
        ];
        const EVO_PAS = ['tepsi', 'terfi', 'ayakkabi', 'espresso', 'monitor', 'linkedin'];
        let forced = false,
          probe = null;
        const dropped = new Set();
        const dt = 1 / 20;
        for (let f = 0; f < 40000 && !G.over; f++) {
          G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
          G.step(dt);
          if (f % 20 === 0) for (const e of G.en) seenTypes.add(e.type);
          for (const n of G.npcs) if (n.st !== 'in') dropped.add(n);
          // Pickup etkileri: oyuncunun dibine her eşyadan bırak, bir adım ilerlet, etkiyi ölç (09:30'da)
          if (!probe && G.t >= 50) {
            const p = G.p;
            probe = {};
            p.hp = 20;
            G.dropPick('cay', p.x, p.y);
            G.step(dt);
            probe.cay = Math.round(p.hp - 20);
            p.hp = 20;
            G.dropPick('simit', p.x, p.y);
            G.step(dt);
            probe.simit = Math.round(p.hp - 20);
            G.dropPick('mailpick', p.x, p.y);
            G.step(dt);
            probe.mail = G.gems.length > 0 && G.gems.every((g) => g.mag);
            const lv = G.pendingLv;
            G.dropPick('zarf', p.x, p.y);
            G.step(dt);
            probe.zarf = G.choosing || G.pendingLv > lv;
          }
          if (G.p.hp < 40) G.p.hp = G.p.maxHp;
          if (forceAll && !forced && G.t >= 150) {
            forced = true;
            for (const id of BASE) G.w[id] = 5;
            for (const id of EVO_PAS) G.pas[id] = 1;
            G.recompute();
            G.pendingLv += 6;
          }
          if (G.choosing) {
            const o = G.options[0];
            if (o.kind === 'evo') evoSeen.push(o.id);
            G.choose(o);
          }
        }
        return {
          over: G.over,
          win: G.over && G.t >= 900,
          t: Math.round(G.t),
          level: G.p.level,
          kills: G.p.kills,
          weapons: Object.keys(G.w),
          stats: Object.fromEntries(Object.entries(G.stats).map(([k, v]) => [k, Math.round(v)])),
          banners,
          evoSeen,
          murat: G.muratVisits,
          said: G.speech.said,
          start: startW,
          muratDropped: dropped.size,
          picked: G.picked,
          probe,
          types: [...seenTypes],
        };
      },
      [forceAll],
    );
  };

  const events = (await import('../src/data/events.json', { with: { type: 'json' } })).default;
  const expectedTitles = events.filter((e) => e.title).map((e) => e.title);

  // --- Pınar: tüm silahlar + 6 evrim ---
  const a = await runDay('pinar', 42, true);
  console.log(`pinar  t=${a.t} sv=${a.level} ☠${a.kills} silahlar=${a.weapons.join(',')}`);
  ok(a.over && a.win, "Pınar günü 18:00'de kazanarak bitirdi");
  const EVOS = ['semaver', 'vipkart', 'altinkv', 'pivot', 'projeksiyon', 'viral'];
  ok(
    EVOS.every((id) => a.evoSeen.includes(id)),
    `6 evrim kartı geldi ve seçildi (${a.evoSeen.join(',')})`,
  );
  const ALL = ['latte', 'faks', 'legacy', 'atas', 'postit', 'kase', ...EVOS];
  const silent = ALL.filter((id) => !(a.stats[id] > 0));
  ok(
    !silent.length,
    `tüm silah/evrimler hasar verdi${silent.length ? ' — sessiz: ' + silent.join(',') : ''}`,
  );
  const dayBanners = a.banners
    .filter((x) => !x.title.startsWith('EVRİM: ') && x.title !== 'ONAYLANDI')
    .map((x) => x.title);
  ok(
    JSON.stringify(dayBanners) === JSON.stringify(expectedTitles),
    `olay banner'ları EVENTS sırasıyla (${dayBanners.length}/${expectedTitles.length})`,
  );
  ok(a.banners.filter((x) => x.title.startsWith('EVRİM: ')).length === 6, "6 EVRİM banner'ı");
  ok(
    a.murat === 2 && a.muratDropped === 2,
    `Murat Bey 2 kez geldi ve çay bıraktı (${a.muratDropped}/${a.murat})`,
  );
  const pr = a.probe ?? {};
  ok(pr.cay >= 30 && pr.cay < 32, `çay +30 can (${pr.cay})`);
  ok(pr.simit >= 60 && pr.simit < 62, `simit +60 can (${pr.simit})`);
  ok(pr.mail === true, 'toplu mail tüm puanları çeker');
  ok(pr.zarf === true, 'zarf ikramiye seviyesi verir');
  console.log('toplanan:', JSON.stringify(a.picked));

  const NEED = ['dakika', 'bot', 'fikir', 'torpilli', 'kidemli', 'hediye', 'onay'];
  const missing = NEED.filter((t) => !a.types.includes(t));
  ok(
    !missing.length,
    `gün içinde tüm özel düşmanlar geldi${missing.length ? ' — eksik: ' + missing.join(',') : ''}`,
  );

  // --- Dilim 3 probları: her özel davranışın sayıları ---
  await freshTitle();
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 99, manual: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  const pr3 = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      p = G.p,
      dt = 1 / 20,
      r = {};
    G.w = {};
    G.spawnT = 1e9;
    G.step(dt);
    const clear = () => {
      for (const e of G.en) G.kill(e, true);
      G.step(dt);
    };
    // dakika: değince 0,5 sn donma
    const dk = G.spawn('dakika', p.x + 2, p.y);
    G.step(dt);
    r.freeze = p.freeze;
    G.kill(dk, true);
    for (let i = 0; i < 20; i++) G.step(dt);
    // kıdemli alanı: hareket ×0,7
    const move = () => {
      const x0 = p.x;
      for (let i = 0; i < 4; i++) {
        G.joy = { ox: 0, oy: 0, x: 60, y: 0 };
        G.step(dt);
      }
      G.joy = null;
      return p.x - x0;
    };
    const free = move();
    const kd = G.spawn('kidemli', p.x + 20, p.y);
    kd.spd = 0;
    kd.dmg = 0;
    G.step(dt); // alan bilgisi bir önceki adımın düşman güncellemesinden gelir (prototip de böyle)
    const slowed = move();
    r.auraRatio = slowed / free;
    clear();
    // hediye: puanın dörtte birini alır, öldürünce 5 gemle iade
    p.xp = 100;
    p.xpNext = 1e9; // seviye atlayıp puanı dönüştürmesin
    const hd = G.spawn('hediye', p.x + 1, p.y);
    hd.hst = 'in';
    G.step(dt);
    r.xpAfter = Math.round(p.xp);
    r.hst = hd.hst;
    r.took = hd.took;
    const g0 = G.gems.length;
    G.kill(hd);
    r.refundGems = G.gems.length - g0 - 1;
    clear();
    // fikir hırsızı: yerdeki puanı çalar, öldürünce ×1,5 geri
    for (const g of G.gems) g.o.destroy();
    G.gems = [];
    const fk = G.spawn('fikir', p.x + 80, p.y);
    G.addGem(fk.x + 2, fk.y, 6);
    for (let i = 0; i < 3; i++) G.step(dt);
    r.stolen = fk.stolen;
    r.gemsLeft = G.gems.filter((g) => !g.got).length;
    clear();
    // onay zinciri: hepsi bitince zarf + ONAYLANDI
    let onaylandi = false;
    G.events.on('banner', (m) => {
      if (m.title === 'ONAYLANDI') onaylandi = true;
    });
    G.onayZinciri(3);
    const chain = G.en.filter((e) => e.chain);
    r.chainFollow = chain.slice(1).every((e, i) => e.follow === chain[i]);
    const z0 = G.picks.filter((k) => k.k === 'zarf').length;
    for (const e of chain) G.kill(e);
    r.zarf = G.picks.filter((k) => k.k === 'zarf').length - z0;
    r.onaylandi = onaylandi;
    clear();
    // torpilli: sersem değilken hasarın %40'ını alır
    const tp = G.spawn('torpilli', p.x + 200, p.y);
    tp.hp = tp.maxhp = 1e6;
    let a = 0,
      b = 0;
    for (let i = 0; i < 40; i++) {
      const h = tp.hp;
      G.hit(tp, 10, 0, 0, 'test', true);
      a += h - tp.hp;
    }
    tp.stun = 5;
    for (let i = 0; i < 40; i++) {
      const h = tp.hp;
      G.hit(tp, 10, 0, 0, 'test', true);
      b += h - tp.hp;
    }
    r.armor = a / b;
    return r;
  });
  console.log('dilim3', JSON.stringify(pr3));
  ok(
    pr3.freeze > 0.4 && pr3.freeze <= 0.5,
    `"Bir dakikan var mı?" yarım saniye donduruyor (${pr3.freeze?.toFixed(2)})`,
  );
  ok(Math.abs(pr3.auraRatio - 0.7) < 0.02, `kıdemli alanında hız ×0,7 (${pr3.auraRatio?.toFixed(2)})`);
  ok(
    pr3.xpAfter === 75 && pr3.hst === 'out' && pr3.took === 29,
    `hediye puanın 1/4'ünü aldı ve kaçtı (xp ${pr3.xpAfter}, aldı ${pr3.took})`,
  );
  ok(pr3.refundGems === 5, `hediye yakalanınca 5 gemle iade (${pr3.refundGems})`);
  ok(pr3.stolen === 6 && pr3.gemsLeft === 0, `fikir hırsızı yerdeki puanı çaldı (${pr3.stolen})`);
  ok(
    pr3.chainFollow && pr3.zarf === 1 && pr3.onaylandi,
    'onay zinciri sırayla takip ediyor; bitince zarf + ONAYLANDI',
  );
  ok(
    Math.abs(pr3.armor - 0.4) < 0.03,
    `torpilli sersem değilken hasarın %40'ını alıyor (${pr3.armor?.toFixed(2)})`,
  );

  // --- Mahmut: doğal oyun ---
  const m = await runDay('mahmut', 7, false);
  console.log(`mahmut t=${m.t} sv=${m.level} ☠${m.kills} silahlar=${m.weapons.join(',')}`);
  ok(m.over && m.win, 'Mahmut günü kazanarak bitirdi');
  ok(m.stats.faks > 0, `Mahmut'un Faks Makinesi hasar verdi (${m.stats.faks})`);
  ok(m.said >= 20, `kahraman konuştu (${m.said} replik)`);

  // --- Gedikli İbo ve Hallederiz Serkan ---
  const ibo = await runDay('ibo', 11, false);
  console.log(
    `ibo    t=${ibo.t} sv=${ibo.level} ☠${ibo.kills} silahlar=${ibo.weapons.join(',')} replik=${ibo.said}`,
  );
  ok(ibo.over && ibo.win, 'İbo günü kazanarak bitirdi');
  ok(ibo.stats.legacy > 0, `Legacy Kod hasar verdi (${ibo.stats.legacy})`);
  const ser = await runDay('serkan', 13, false);
  console.log(
    `serkan t=${ser.t} sv=${ser.level} ☠${ser.kills} silahlar=${ser.weapons.join(',')} replik=${ser.said}`,
  );
  ok(ser.over && ser.win, 'Serkan günü kazanarak bitirdi');
  ok(
    ser.start.join(',') === 'kartvizit,hallederiz',
    `Serkan Kartvizit + Hallederiz ile başladı (${ser.start})`,
  );
  ok(ser.stats.hallederiz > 0 && ser.stats.kartvizit > 0, `Hallederiz ve Kartvizit hasar verdi`);
  ok(
    !a.weapons.includes('hallederiz') && !m.weapons.includes('hallederiz'),
    'Hallederiz başka personaya gelmedi',
  );

  // Determinizm: aynı seed aynı sonucu vermeli
  const m2 = await runDay('mahmut', 7, false);
  ok(
    m2.kills === m.kills && m2.level === m.level,
    `aynı seed aynı run (☠${m.kills}=${m2.kills}, sv${m.level}=${m2.level})`,
  );

  await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(here, 'day_end.png') });
} catch (e) {
  fails.push(String(e));
  console.error(e);
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs.slice(0, 8)));
process.exit(fails.length || errs.length ? 1 : 0);
