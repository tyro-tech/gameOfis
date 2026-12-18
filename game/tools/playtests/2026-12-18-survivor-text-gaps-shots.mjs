// Survivor metin boşlukları (CEO onaylı 2026-12-18, approvals/2026-12-18-survivor-text-gaps.md) kareleri, telefon
// 402×874 DPR 3: Deadline Koşucusu kovulma kartı (fired.json by.dasher) + ölüm metni (lose.json dasher) ve karne sözü
// (modes.json karneRules.iv.quip), ilk kırılabilir ekrana girince "loot" ilk-kez ipucu, El Kitabı Mekânlar "Ofis
// Eşyaları". Mülakat Günü (?iv=1). Önce `npm run game:build`; sessiz (?test, --mute-audio, of_mute=1). Süre bütçesi yok.
//   node game/tools/playtests/2026-12-18-survivor-text-gaps-shots.mjs [klasör]
//   → <klasör>/phone-{1-fired-dasher,1b-fired-dasher-elevator,2-karne-death,3-karne-death-end,4-loot-hint,5-handbook-ofis}.png, probe.json
// Kovulma kartında havuz zarı yalnız kare için öldüren havuzuna zorlanır (persona/genel havuz %25/%30 araya girer).
// İpucu: olay (`tip` = loot) oyunun kendi yolundan gelir; elle adımlı kipte `offerHint` kuyruğa almadığı için gösterim
// anında `manual` bir an kapatılır (yalnız kare).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/survivor-text-gaps'));
mkdirSync(OUT, { recursive: true });
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: here,
  detached: true,
});
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {
    /* zaten kapalı */
  }
};
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 30000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 2,
  runs: 6,
  wins: 2,
  gold: 420,
  prefs: { mode: 'survivor', persona: 'pinar' },
};
const VP = { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = {};
const errs = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (pg, n) => pg.screenshot({ path: path.join(OUT, `phone-${n}.png`) });

async function open(q) {
  const ctx = await b.newContext(VP);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(180000);
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  await pg.goto(`http://localhost:${PORT}/?test${q}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(
    () => window.__ofis?.scene.isActive('Title') || window.__ofis?.scene.isActive('Modes'),
    null,
    { timeout: 60000 },
  );
  return { ctx, pg };
}
async function startRun(pg) {
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
}
const texts = (pg, key) =>
  pg.evaluate((key) => {
    const S = window.__ofis.scene.getScene(key),
      out = [];
    const walk = (o) => {
      if (o.type === 'Text' && o.visible && o.alpha > 0) out.push(o.text);
      if (o.list) o.list.forEach(walk);
    };
    S.children.list.forEach(walk);
    return out;
  }, key);

// --- 1) Kovulma kartı: Deadline Koşucusu ---
{
  const { ctx, pg } = await open('&iv=1&modes=0');
  await startRun(pg);
  probe.fired = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.iv.card = 0;
    for (let f = 0; f < 60 * 20; f++) {
      G.p.hp = G.p.maxHp;
      G.step(1 / 60);
    }
    G.killer = 'dasher';
    const r = G.rng.next.bind(G.rng);
    let n = 0;
    G.rng.next = () => (n++ < 2 ? 0.99 : r()); // persona (%25) ve genel (%30) zarı geçilsin: öldüren havuzu
    G.fire();
    G.rng.next = r;
    const sv = JSON.parse(localStorage.getItem('of_save_phaser_v1') || '{}');
    return { firing: !!G.firing, hist: sv.hist };
  });
  // oyuncu kipi (auto kapalı): sahne son pozda bekler; yerel saati adımla, bir kare çiz (tests/death.mjs atFired)
  const atFired = (scene, t) =>
    pg.evaluate(
      async ([scene, t]) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game');
        g.loop.sleep();
        if (G.firing) G.firing.auto = false;
        if (scene === 'elevator' && G.firing?.scene === 'slam') {
          G.firing.t = Math.max(G.firing.t, 0.6);
          G.tapFired();
        }
        while (G.firing && !G.firing.done && G.firing.t < t - 1e-6) G.step(Math.min(1 / 60, t - G.firing.t));
        g.step(performance.now(), 0);
        g.step(performance.now(), 0);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return {
          t: G.firing?.t,
          scene: G.firing?.scene,
          pool: G.firing?.pool,
          id: G.firing?.id,
          card: G.firing?.card,
        };
      },
      [scene, t],
    );
  probe.fired.slam = await atFired('slam', 1.6);
  probe.fired.texts = await texts(pg, 'Fired');
  await shot(pg, '1-fired-dasher');
  probe.fired.elevator = await atFired('elevator', 3.2);
  probe.fired.texts2 = await texts(pg, 'Fired');
  await shot(pg, '1b-fired-dasher-elevator');
  await ctx.close();
}

// --- 2) Karne: ölüm metni (lose.json dasher) + Çıkış sebebi + karne sözü ---
{
  const { ctx, pg } = await open('&iv=1&modes=0');
  await startRun(pg);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.iv.card = 0;
    for (let f = 0; f < 60 * 40; f++) {
      G.p.hp = G.p.maxHp;
      G.step(1 / 60);
    }
    G.p.hp = G.p.maxHp;
    G.killer = 'dasher';
    G.endInterview(false);
  });
  await sleep(2600);
  probe.karne = await texts(pg, 'UI');
  await shot(pg, '2-karne-death');
  await pg.mouse.move(201, 437);
  for (let i = 0; i < 12; i++) await pg.mouse.wheel(0, 400);
  await sleep(600);
  await shot(pg, '3-karne-death-end');
  await ctx.close();
}

// --- 3) İlk-kez ipucu: ilk kırılabilir ekrana girince ---
{
  const { ctx, pg } = await open('&iv=1&modes=0');
  await startRun(pg);
  probe.loot = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      tips = [];
    G.events.on('tip', (id) => tips.push({ id, t: +G.t.toFixed(1) }));
    G.iv.card = 0;
    let f = 0;
    for (; f < 60 * 600 && !tips.some((x) => x.id === 'loot') && !G.over; f++) {
      if (!G.revealing)
        G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 140) * 40, y: 400 + Math.sin(f / 110) * 40 };
      G.step(1 / 60);
      if (G.p.hp < G.p.maxHp * 0.6) G.p.hp = G.p.maxHp;
      if (G.choosing) G.choose(G.options[0]);
    }
    G.joy = null;
    const L = G.loot,
      seen = [...L.props.values()].filter((p) => p.broke === null && G.onScreen(p, -16)).map((p) => p.k);
    // elle adımlı kipte offerHint kuyruğa almaz: gösterim için bir an kapat (yalnız kare)
    const U = window.__ofis.scene.getScene('UI');
    G.manual = false;
    const pushed = U.offerHint('loot');
    G.manual = true;
    return { f, t: +G.t.toFixed(1), tips, seen, tipped: L.tipped, pushed };
  });
  await sleep(1400);
  probe.loot.texts = (await texts(pg, 'UI')).filter((t) => /Eşya|Tutanak/.test(t));
  await shot(pg, '4-loot-hint');
  await ctx.close();
}

// --- 4) El Kitabı: Mekânlar → Ofis Eşyaları ---
{
  const { ctx, pg } = await open('&iv=1&modes');
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Modes'), null, { timeout: 60000 });
  await sleep(800);
  const q0 = await pg.evaluate(() => ({
    ...window.__ofis.scene.getScene('Modes').probe,
    s: window.__layout.current.s,
  }));
  const tap = async (r) => pg.touchscreen.tap((r.x + r.w / 2) * q0.s, (r.y + r.h / 2) * q0.s);
  await tap(q0.deskTap);
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.desk.open === 'desk');
  const items = await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe.desk.items);
  await tap(items.find((i) => i.id === 'handbook'));
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.desk.open === 'handbook');
  await sleep(300);
  const tabs = await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe.desk.tabs);
  await tap(tabs.find((t) => t.id === 'stages'));
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.desk.tab === 'stages');
  await sleep(400);
  for (let i = 0; i < 80; i++) await pg.keyboard.press('ArrowDown');
  await sleep(500);
  probe.handbook = await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe.desk.rows);
  await shot(pg, '5-handbook-ofis');
  await ctx.close();
}

await b.close();
stop();
writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify({ probe, errs }, null, 2));
console.log(JSON.stringify({ probe, errs }, null, 1).slice(0, 6000));
process.exit(errs.length ? 1 : 0);
