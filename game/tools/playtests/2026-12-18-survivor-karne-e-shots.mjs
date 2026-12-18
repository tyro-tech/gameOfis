// E karne rapor satırları (survivor gap §E): Mülakat Günü "Aday Değerlendirme Formu"nda En verimli kalem + hasar
// dökümü + Çıkış sebebi. Telefon 402×874 DPR 3 ve PC 1920×1080; kazanç (18:00, Çıkış sebebi yok) ve ölüm kartı.
// Önce `npm run game:build`; sessiz (?test, --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-18-survivor-karne-e-shots.mjs [klasör]   (ONLY=phone|pc)
//   → <klasör>/<view>-{win,death}.png, <view>-death-end.png (kart sonuna kaydırılmış), probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/survivor-karne-e'));
mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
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
  runs: 4,
  wins: 2,
  gold: 420,
  prefs: { mode: 'survivor', persona: 'pinar' },
};
const VIEWS = [
  ['phone', { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }],
  ['pc', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }],
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = {};
const errs = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(vp) {
  const ctx = await b.newContext(vp);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  await pg.goto(`http://localhost:${PORT}/?test&iv=1&modes=0`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 60000 });
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  return { ctx, pg };
}

/** Gerçek hasar birikimi: üç silahla ~75 gerçek sn oyna (kahraman ölmesin), sonra kartı aç. */
const play = (pg, win, killer) =>
  pg.evaluate(
    ([win, killer]) => {
      const G = window.__ofis.scene.getScene('Game');
      G.iv.card = 0;
      G.w = { venti: 1, atas: 3, kartvizit: 3 }; // venti: evrim (taban Latte'nin hasarı onun satırına)
      G.recompute?.();
      for (let f = 0; f < 60 * 75; f++) {
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
      }
      G.p.hp = G.p.maxHp;
      if (win) {
        G.iv.done = true;
        G.t = G.timeline.q.find((e) => e.do === 'end')?.t ?? G.t; // 18:00
      } else G.killer = killer;
      G.endInterview(win);
      return { t: +G.t.toFixed(1), stats: { ...G.stats }, killer: G.killer };
    },
    [win, killer],
  );

/** Karttaki yazılar + rapor bloğunun ve birincil düğmenin ekrandaki kutusu */
const readCard = (pg) =>
  pg.evaluate(() => {
    const U = window.__ofis.scene.getScene('UI'),
      texts = [];
    const walk = (o) => {
      if (o.type === 'Text' && o.visible) texts.push(o.text);
      if (o.list) o.list.forEach(walk);
    };
    U.children.list.forEach(walk);
    return {
      texts,
      best: texts.some((t) => t === 'EN VERİMLİ KALEM'),
      cause: texts.some((t) => t === 'Çıkış sebebi'),
    };
  });

for (const [view, vp] of VIEWS) {
  if (ONLY && !ONLY.includes(view)) continue;
  const p = (probe[view] = {});
  for (const [name, win, killer] of [
    ['win', true, null],
    ['death', false, 'dasher'],
  ]) {
    const { ctx, pg } = await open(vp);
    p[name] = await play(pg, win, killer);
    await sleep(2600); // sayaçlar + giriş tween'i
    p[name].card = await readCard(pg);
    await pg.screenshot({ path: path.join(OUT, `${view}-${name}.png`) });
    if (name === 'death') {
      // kart kayar: sonuna in (birincil düğme hep görünür kalmalı)
      await pg.mouse.move(vp.viewport.width / 2, vp.viewport.height / 2);
      for (let i = 0; i < 12; i++) await pg.mouse.wheel(0, 400);
      await sleep(600);
      await pg.screenshot({ path: path.join(OUT, `${view}-${name}-end.png`) });
    }
    await ctx.close();
  }
}
await b.close();
stop();
writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify({ probe, errs }, null, 2));
console.log(
  JSON.stringify(
    {
      probe: Object.fromEntries(
        Object.entries(probe).map(([k, v]) => [k, { win: v.win?.card, death: v.death?.card }]),
      ),
      errs,
    },
    null,
    1,
  ).slice(0, 5000),
);
process.exit(errs.length ? 1 : 0);
