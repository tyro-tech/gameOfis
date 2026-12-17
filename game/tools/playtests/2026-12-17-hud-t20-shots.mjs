// T20 (Cenk 2026-12-17 "telefonda butonlarda kayma, üst üste binme; yolu geç, üst HUD; boss canı son sırada"):
// telefon üst HUD kareleri. Önce `npm run game:build`; ses yok (?test, --mute-audio).
//   node game/tools/playtests/2026-12-17-hud-t20-shots.mjs <önek before|after> [klasör]   (ONLY=iphone,se,320)
//   → <klasör>/<önek>-{lobby,mesai,boss,ride,tutorial,overtime,overtime-boss}-{iphone,se,320}.png + <önek>-probe.json
//   ekranlar 390×844 (çentik 47/34), 375×667 (20/0), 320×568 (20/0); DPR 3, dokunmatik, güvenli alan `?sa=`
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const gameDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PRE = process.argv[2] || 'before';
const OUT = path.resolve(process.argv[3] || path.join(gameDir, '../docs/generated/hud-t20'));
mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('preview')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const VIEWS = [
  ['iphone', 390, 844, '47,34'],
  ['se', 375, 667, '20,0'],
  ['320', 320, 568, '20,0'],
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const report = {};
const probe = () => {
  const U = window.__ofis.scene.getScene('UI'),
    L = window.__layout.current,
    h = L.hud,
    out = [];
  const add = (n, r) => r && r.w > 0 && r.h > 0 && out.push({ n, x: r.x, y: r.y, w: r.w, h: r.h });
  const gb = (o) => {
    const q = o.getBounds();
    return { x: q.x, y: q.y, w: q.width, h: q.height };
  };
  add('pause', h.pause);
  add('clock', h.clock);
  add('hp', h.hp);
  add('xp', h.xp);
  add('ticket', h.ticket);
  add('portrait', h.portrait);
  if (U.bossBar?.visible) add('boss', U.bossBar.rect);
  if (U.skipBox) add('skip', U.skipBox);
  if (U.bannerBox?.active && U.bannerBox.visible) add('notice', gb(U.bannerBox));
  if (U.toast?.t.visible) add('toast', gb(U.toast.t));
  if (U.tutHint?.visible && U.tutHint.text) add('hint', gb(U.tutHint));
  for (const c of U.chipObjs ?? [])
    if (c.active && c.visible) add('chip', { x: c.x, y: c.y, w: c.getData('w'), h: c.getData('h') });
  const ov = [];
  for (let i = 0; i < out.length; i++)
    for (let j = i + 1; j < out.length; j++) {
      const a = out[i],
        c = out[j];
      if (a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h) ov.push(`${a.n}×${c.n}`);
    }
  return { W: L.W, H: L.H, safe: L.safe, rects: out, ov };
};
async function newPage(w, h, sa, extra = '') {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(60000);
  pg.on('pageerror', (e) => console.log('PAGE', e.message));
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&sa=${sa}${extra}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  return { ctx, pg };
}
async function startGame(pg, data) {
  await pg.evaluate((d) => window.__ofis.scene.getScene('Title').scene.start('Game', d), data);
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    null,
    { timeout: 20000 },
  );
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    for (let i = 0; i < 30; i++) G.step(1 / 60);
  });
  await pg.waitForTimeout(400);
}
const shot = async (pg, sc, v) => {
  const p = await pg.evaluate(probe);
  report[`${sc}-${v}`] = p;
  console.log(sc, v, 'overlaps:', p.ov.join(' ') || '-');
  await pg.screenshot({ path: path.join(OUT, `${PRE}-${sc}-${v}.png`) });
};
const bossUp = (pg) =>
  pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI'),
      p = G.p;
    G.t = 120;
    G.spawnT = 1e9;
    for (const e of G.en) G.kill(e, true);
    G.runEvent({ t: G.t, do: 'boss', type: 'kuyruk', time: '00:00', quote: '' });
    U.intro?.destroy();
    U.intro = undefined;
    G.holdForReveal(false);
    G.slowmo = 0;
    const bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
    for (let i = 0; i < 30; i++) {
      bo.x = p.x + 70;
      bo.y = p.y - 50;
      G.step(1 / 60);
      p.hp = p.maxHp;
    }
    bo.hp = Math.round(bo.maxhp * 0.6);
    G.step(1 / 60);
  });
const settle = (pg) =>
  pg.waitForFunction(
    () => {
      const U = window.__ofis.scene.getScene('UI'),
        bb = U.bannerBox;
      return !bb?.active || (!U.heroOn && bb.alpha === 1 && U.tweens.getTweensOf(bb).length === 0);
    },
    null,
    { timeout: 15000 },
  );
const banner = (pg, danger) =>
  pg.evaluate((d) => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI');
    U.clearNotices();
    G.banner('REPLY-ALL MAİLLERİ', 'Herkes herkese yanıtla dedi. Gelen kutusu taşıyor, sunucu ağlıyor.', d);
  }, danger);

try {
  for (const [v, w, h, sa] of VIEWS) {
    if (ONLY && !ONLY.includes(v)) continue;
    // lobi (Personel Dosyası)
    {
      const { ctx, pg } = await newPage(w, h, sa);
      await pg.waitForTimeout(800);
      await pg.screenshot({ path: path.join(OUT, `${PRE}-lobby-${v}.png`) });
      // mesai HUD + bildirim
      await startGame(pg, { persona: 'pinar', seed: 7, manual: true });
      await banner(pg, false);
      await settle(pg).catch(() => {});
      await pg.waitForTimeout(200);
      await shot(pg, 'mesai', v);
      // boss + bildirim (tehlike kartı boss'ta da geçer)
      await bossUp(pg);
      await banner(pg, true);
      await settle(pg).catch(() => {});
      await pg.waitForTimeout(300);
      await shot(pg, 'boss', v);
      await ctx.close();
    }
    // yolculuk (Yolu geç)
    {
      const { ctx, pg } = await newPage(w, h, sa);
      await startGame(pg, { persona: 'pinar', seed: 5, manual: true, tutorial: true, ride: 'metro' });
      await pg.evaluate(() =>
        window.__ofis.scene
          .getScene('Game')
          .events.emit('hint', 'Kapıya yürü: kalabalığın arasından geç, metrobüse bin.'),
      );
      await pg.waitForTimeout(300);
      await shot(pg, 'ride', v);
      await ctx.close();
    }
    // eğitim (Eğitimi geç)
    {
      const { ctx, pg } = await newPage(w, h, sa);
      await startGame(pg, { persona: 'pinar', seed: 5, manual: true, tutorial: true });
      await pg.waitForTimeout(300);
      await shot(pg, 'tutorial', v);
      await ctx.close();
    }
    // Fazla Mesai
    {
      const { ctx, pg } = await newPage(w, h, sa);
      await startGame(pg, { persona: 'mahmut', seed: 11, manual: true, ot: 'title' });
      // başta açılan terfi/ikramiye kartlarını kapat (HUD görünsün)
      for (let k = 0; k < 8; k++) {
        const open = await pg.evaluate(() => {
          const G = window.__ofis.scene.getScene('Game');
          if (G.choosing) G.choose(G.options[0]);
          for (let i = 0; i < 20; i++) G.step(1 / 60);
          return G.choosing;
        });
        await pg.waitForTimeout(250);
        if (!open) break;
      }
      await pg.waitForTimeout(500);
      await shot(pg, 'overtime', v);
      await bossUp(pg).catch((e) => console.log('ot boss', e.message));
      await banner(pg, true);
      await settle(pg).catch(() => {});
      await pg.waitForTimeout(300);
      await shot(pg, 'overtime-boss', v);
      await ctx.close();
    }
  }
} finally {
  writeFileSync(path.join(OUT, `${PRE}-probe.json`), JSON.stringify(report, null, 1));
  await b.close();
  server.kill();
}
