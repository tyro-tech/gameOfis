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
  const dayBanners = a.banners.filter((x) => !x.title.startsWith('EVRİM: ')).map((x) => x.title);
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
