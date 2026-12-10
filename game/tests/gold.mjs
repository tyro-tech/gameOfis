#!/usr/bin/env node
// F6W gram altın headless testi. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Akış (manual step): ödüllü boss devrilir → yerde kesin 3 parça altın sprite'ı (mıknatıs dışında); kahraman yaklaşır,
// çekilir ve toplanır → "GRAM ALTIN +₺N" yazısı, tek espri (yazının q'su ya da kahramanın lafı); kalanlar toplanır; gün
// sonu (Fesih) tutanağında "Gram altın: N" satırı ve kasaya eklenen ₺. Kapalı kipler: ?gold=0, eğitim (metrobüs) ve Fazla Mesai'de durum yok.
// Görünümler: telefon 402×874, PC 960×540.
// Kareler: node game/tests/gold.mjs --shots <klasör> → f6w-{phone,pc}-{drop,pickup,report}.png
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const si = process.argv.indexOf('--shots');
const SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const GOLD = JSON.parse(readFileSync(path.join(gameDir, 'src/data/gold.json'), 'utf8'));
const QUIP = JSON.parse(readFileSync(path.join(gameDir, 'src/data/quip.json'), 'utf8'));
const PICK = Object.values(QUIP).flatMap((p) => p.pick_gold ?? []);
const BOSS = 'can';
const pieces = (b) => b.gram + b.ceyrek + b.tam;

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
const errs = [];
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2, gold: 100 };
const b = await chromium.launch({ args: ['--mute-audio'] });
const VIEWS = [
  ['phone', { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }],
  ['pc', { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }],
];

async function open(ctx, name, q, data) {
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(60000);
  pg.setDefaultNavigationTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
  await pg.goto(`http://localhost:${PORT}/?test&modes=0${q}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate((d) => window.__ofis.scene.getScene('Title').scene.start('Game', d), data);
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    null,
    { timeout: 20000 },
  );
  return pg;
}
const frames = (pg, n = 3) =>
  pg.evaluate(
    (k) =>
      new Promise((r) => {
        let i = 0;
        const f = () => (++i >= k ? r() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      }),
    n,
  );

try {
  for (const [name, vp] of VIEWS) {
    const ctx = await b.newContext(vp);
    const pg = await open(ctx, name, '', { persona: 'pinar', seed: 11, manual: true });
    // sahne sakin: doğuş yok, ilk bantlar geçsin, kahramanın lafı olmasın (toplama anı okunsun)
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI');
      G.t = 120;
      G.spawnT = 1e9;
      G.firstKill = G.firstQ = true; // "İLK TICKET" yazısı karede olmasın
      G.p.xpNext = 1e9; // terfi kartı açılmasın (kareler dünyayı göstersin)
      for (const e of G.en) e.dead = true;
      for (let i = 0; i < 30; i++) G.step(1 / 60);
      for (const e of G.en) G.kill(e, true);
      G.en = G.en.filter((e) => !e.dead);
      U.clearNotices?.();
    });
    // 1) ödüllü boss devrilir: kesin GOLD.boss.n parça, mıknatıs alanının dışında (yerde kalır)
    const drop = await pg.evaluate((type) => {
      const G = window.__ofis.scene.getScene('Game'),
        st = G.bullion,
        p = G.p;
      if (!st) return { on: false };
      const e = G.spawn(type, p.x + p.magnet + 60, p.y - 10);
      G.kill(e);
      for (let i = 0; i < 50; i++) G.step(1 / 60); // devrilme parçacıkları dağılsın (altın mıknatıs dışında kalır)
      const it = st.items[0],
        spr = it && st.spr.get(it);
      return {
        on: true,
        n: st.items.reduce((a, i) => a + i.bag.gram + i.bag.ceyrek + i.bag.tam, 0),
        spr: st.items.every((i) => {
          const s = st.spr.get(i);
          return !!s && s.active && s.visible && s.texture.key === 'gold';
        }),
        frame: spr?.frame.name,
        w: spr?.width,
        h: spr?.height,
      };
    }, BOSS);
    ok(drop.on, `${name}: Survivor gününde altın açık`);
    ok(drop.n === GOLD.boss.n, `${name}: ödüllü boss kesin ${GOLD.boss.n} parça düşürdü (${drop.n})`);
    ok(
      drop.spr && /^gold_(gram|ceyrek|tam)_\d$/.test(drop.frame),
      `${name}: yerde altın sprite'ı (${drop.frame} ${drop.w}×${drop.h})`,
    );
    await frames(pg, 4);
    if (SHOTS) {
      await pg.screenshot({ path: path.join(SHOTS, `f6w-${name}-drop.png`) });
      // yakın plan: yerdeki altın (ekran koordinatı)
      const c = await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game'),
          cam = G.cameras.main,
          it = G.bullion.items[0],
          cv = G.game.canvas,
          k = cam.zoom * (cv.getBoundingClientRect().width / cv.width),
          sx = (x) => (x - cam.worldView.x) * k,
          sy = (y) => (y - cam.worldView.y) * k;
        return { x: sx(it.x), y: sy(it.y), k };
      });
      const w = 48 * c.k,
        h = 32 * c.k;
      await pg.screenshot({
        path: path.join(SHOTS, `f6w-${name}-drop-zoom.png`),
        clip: { x: Math.max(0, c.x - w / 2), y: Math.max(0, c.y - h / 2), width: w, height: h },
      });
    }
    // 2) kahraman yaklaşır → çekim → toplama; yazı ve run toplamı
    const pick = await pg.evaluate(
      (Q) => {
        const G = window.__ofis.scene.getScene('Game'),
          st = G.bullion,
          it = st.items[0];
        // boss'un devrilme lafı (bossdown) bitsin: kahraman konuşurken toplama esprisi hiç çıkmaz (aynı anda iki espri yok)
        const talks = () => G.speech.busy() || G.bubbles.some((b) => b.e === G.p);
        for (let i = 0; i < 1200 && talks(); i++) G.step(1 / 60);
        G.p.x = it.x - G.p.magnet + 10;
        G.p.y = it.y + 8;
        let steps = 0;
        const n0 = st.items.length;
        let talked = false;
        while (st.items.length === n0 && steps < 240) {
          talked = talks(); // toplama adımından hemen önce kahraman konuşuyor muydu
          G.step(1 / 60);
          steps++;
        }
        const hero = [G.speech.pend?.txt, ...G.bubbles.filter((b) => b.e === G.p).map((b) => b.text)];
        const t = st.total,
          floats = G.floats.map((f) => f.v);
        return {
          steps,
          left: st.items.length,
          total: { ...t },
          body: floats.find((v) => /ALTIN \+₺\d+$/.test(v)) ?? null,
          q: floats.filter((v) => Q.q.includes(v)),
          quip: hero.find((x) => Q.pick.includes(x)) ?? null,
          talked,
          glints: st.glints.length,
        };
      },
      { q: Object.values(GOLD.kinds).flatMap((k) => k.q), pick: PICK },
    );
    const got = pieces(pick.total);
    ok(
      got >= 1 && pick.left < drop.n,
      `${name}: çekildi ve toplandı (${pick.steps} adım, toplam ${JSON.stringify(pick.total)})`,
    );
    ok(
      !!pick.body && /^(GRAM|ÇEYREK|TAM) ALTIN \+₺\d+$/.test(pick.body),
      `${name}: toplama yazısı "${pick.body}"`,
    );
    ok(
      pick.q.length + (pick.quip ? 1 : 0) === (pick.talked ? 0 : 1),
      `${name}: tek espri: ya yazının q'su ya kahramanın lafı; kahraman konuşuyorsa hiçbiri (konuşuyordu ${pick.talked}, yazı ${JSON.stringify(pick.q)}, laf "${pick.quip ?? '-'}")`,
    );
    ok(pick.glints > 0, `${name}: toplama parıltısı`);
    // kahramanın lafı (varsa) balona çıksın; yazılar hâlâ ekranda
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      for (let i = 0; i < 24; i++) G.step(1 / 60);
    });
    await frames(pg, 3);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f6w-${name}-pickup.png`) });
    // 3) kalan parçalar çekilip toplanır; art arda toplamada ekranda en çok bir espri
    const rest = await pg.evaluate(
      (Q) => {
        const G = window.__ofis.scene.getScene('Game'),
          st = G.bullion;
        for (const it of st.items) it.mag = true;
        let most = 0;
        for (let i = 0; i < 600 && st.items.length; i++) {
          G.step(1 / 60);
          most = Math.max(most, G.floats.filter((f) => Q.includes(f.v)).length);
        }
        return { left: st.items.length, total: { ...st.total }, most };
      },
      Object.values(GOLD.kinds).flatMap((k) => k.q),
    );
    ok(
      rest.left === 0 && pieces(rest.total) >= GOLD.boss.n, // bekleme sırasında silah devirdiklerinden de düşebilir
      `${name}: boss altınlarının hepsi toplandı (${JSON.stringify(rest.total)})`,
    );
    ok(rest.most <= 1, `${name}: art arda toplamada ekranda en çok 1 espri yazısı (${rest.most})`);
    // 4) gün sonu (Fesih: tutanak hemen): "Gram altın: N" satırı + kasaya eklendi
    const rep = await pg.evaluate(
      async (L) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game'),
          wait = (ms) => new Promise((r) => setTimeout(r, ms)),
          t = G.bullion.total,
          lira = (t.gram + t.ceyrek * L.c + t.tam * L.t) * L.v;
        let over = null;
        G.events.on('over', (m) => (over = m));
        G.end(false);
        for (let i = 0; i < 40 && !over; i++) await wait(50);
        await wait(2500); // tutanak girişi + prim sayacı (countUp 650 ms) dolsun
        const U = g.scene.getScene('UI'),
          all = [];
        const walk = (o) => {
          all.push(o);
          if (o.list) o.list.forEach(walk);
        };
        U.children.list.forEach(walk);
        const line = all.find((o) => o.type === 'Text' && o.visible && /^Gram altın: \d+/.test(o.text));
        const sv = JSON.parse(localStorage.getItem('of_save_phaser_v1') ?? '{}');
        return {
          line: line?.text ?? null,
          log: over?.pay?.log ?? [],
          total: over?.pay?.total,
          gold: sv.gold,
          lira,
          gram: t.gram,
        };
      },
      { v: GOLD.lira, c: GOLD.kinds.ceyrek.mul, t: GOLD.kinds.tam.mul },
    );
    ok(
      !!rep.line && rep.line.startsWith(`Gram altın: ${rep.gram}`) && rep.line.includes(`+₺${rep.lira})`),
      `${name}: tutanakta satır "${rep.line}"`,
    );
    ok(
      rep.gold === SAVE.gold + rep.total && rep.total >= rep.lira,
      `${name}: kasaya eklendi (prim ₺${rep.total}, altın ₺${rep.lira}, kasa ₺${rep.gold})`,
    );
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f6w-${name}-report.png`) });
    await ctx.close();
  }
  // kapalı kipler: ?gold=0, eğitim (metrobüs), Fazla Mesai
  {
    const ctx = await b.newContext(VIEWS[1][1]);
    for (const [tag, q, data] of [
      ['?gold=0', '&gold=0', { persona: 'pinar', seed: 5, manual: true }],
      ['eğitim', '', { persona: 'pinar', seed: 5, manual: true, tutorial: true }],
      ['Fazla Mesai', '', { persona: 'pinar', seed: 5, manual: true, ot: true }],
    ]) {
      const pg = await open(ctx, tag, q, data);
      const r = await pg.evaluate((type) => {
        const G = window.__ofis.scene.getScene('Game'),
          e = G.spawn(type, G.p.x + 40, G.p.y);
        G.kill(e);
        return { st: G.bullion === null || !!G.ot || !!G.tut, items: G.bullion?.items.length ?? 0 };
      }, BOSS);
      ok(r.st && r.items === 0, `${tag}: altın kapalı (ödüllü boss da düşürmez)`);
      await pg.close();
    }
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
console.log(fails.length || errs.length ? `ERR ${JSON.stringify([...fails, ...errs])}` : 'ERR []');
process.exit(fails.length || errs.length ? 1 : 0);
