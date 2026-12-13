#!/usr/bin/env node
// T14 lobi (ModeScene, asansör holü) kareleri: sağ üst küme ₺ · ÇIKIŞ · dişli; dişli paneli, ÇIKIŞ veda kartı ve
// açılışın menüde beklemeden lobiye geçişi (gif). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Kullanım: node game/tools/lobby-quit-shots.mjs [klasör] [--before]
//   varsayılan klasör docs/generated/lobby-quit
//   --before: yalnız lobi kareleri before-phone.png, before-pc.png (değişiklik öncesi build ile)
//   yoksa: after-phone.png (402×874), after-se.png (375×667), after-pc.png (1280×800), after-settings-phone.png,
//   after-quit-phone.png, after-opening.gif (telefon, açılış → lobi, menüde bekleme yok)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';
import { gif } from './opening-v3-preview.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const args = process.argv.slice(2);
const before = args.includes('--before');
const out = path.resolve(
  args.find((a) => !a.startsWith('--')) ?? path.join(gameDir, '../docs/generated/lobby-quit'),
);
mkdirSync(out, { recursive: true });
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
// ilerlemesi olan oyuncu: lobi doğrudan açılır (eğitim/prolog görülmüş)
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 1,
  gold: 420,
  runs: 1,
  wins: 1,
  prefs: { mode: 'story', persona: 'pinar' },
};
const DEV = {
  phone: { w: 402, h: 874, dpr: 3, touch: true },
  se: { w: 375, h: 667, dpr: 2, touch: true },
  pc: { w: 1280, h: 800, dpr: 1, touch: false },
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const page = async (id, q = '') => {
  const d = DEV[id];
  const ctx = await b.newContext({
    viewport: { width: d.w, height: d.h },
    deviceScaleFactor: d.dpr,
    hasTouch: d.touch,
    isMobile: d.touch,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${id} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${id} ${m.text()}`));
  const url = `http://localhost:${PORT}/?test&modes${q}`;
  await pg.goto(url);
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.goto(url);
  return { ctx, pg };
};
const lobby = (pg, timeout = 40000) =>
  pg.waitForFunction(
    () => window.__ofis?.scene.isActive('Modes') && window.__ofis.scene.getScene('Modes').probe,
    null,
    {
      timeout,
      polling: 100,
    },
  );
const probe = (pg) =>
  pg.evaluate(() => ({ ...window.__ofis.scene.getScene('Modes').probe, s: window.__layout.current.s }));
const tapBox = async (pg, k) => {
  const p = await probe(pg),
    r = p[k];
  await pg.mouse.click((r.x + r.w / 2) * p.s, (r.y + r.h / 2) * p.s);
};

try {
  for (const id of before ? ['phone', 'pc'] : ['phone', 'se', 'pc']) {
    const { ctx, pg } = await page(id);
    await lobby(pg);
    await pg.waitForTimeout(800);
    const file = `${before ? 'before' : 'after'}-${id}.png`;
    await pg.screenshot({ path: path.join(out, file) });
    const p = await probe(pg);
    console.log('  ', file, JSON.stringify({ gear: p.gear, quit: p.quit, badge: p.badge }));
    if (!before && id === 'phone') {
      await tapBox(pg, 'gear');
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(out, 'after-settings-phone.png') });
      console.log('   after-settings-phone.png');
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(300);
      await tapBox(pg, 'quit');
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(out, 'after-quit-phone.png') });
      const q = await probe(pg);
      console.log(
        '   after-quit-phone.png',
        JSON.stringify({ farewell: q.farewell, quitResult: q.quitResult }),
      );
    }
    await ctx.close();
  }
  if (!before) {
    // açılış → lobi: kapak sekansı biter, menüde beklemeden lobiye geçer (CSS 201×437 kare; kare süresi gerçek
    // çekim aralığı, GIF gerçek hızda oynar)
    const { ctx, pg } = await page('phone', '&cover');
    const frames = [];
    const t0 = Date.now();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Cover'), null, {
      timeout: 40000,
      polling: 50,
    });
    const dec = await ctx.newPage();
    let lobbyAt = 0;
    const c0 = Date.now();
    while (Date.now() - t0 < 30000) {
      const buf = await pg.screenshot({ scale: 'css' });
      frames.push(buf);
      const on = await pg.evaluate(() => window.__ofis.scene.isActive('Modes'));
      if (on && !lobbyAt) lobbyAt = frames.length;
      if (lobbyAt && frames.length - lobbyAt > 12) break;
      await pg.waitForTimeout(60);
    }
    const realMs = Date.now() - c0;
    const W = 201,
      H = 437;
    const rgba = [];
    for (const f of frames) {
      const px = await dec.evaluate(
        async ([b64, W, H]) => {
          const bm = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
          const c = new OffscreenCanvas(W, H),
            g = c.getContext('2d');
          g.imageSmoothingEnabled = false;
          g.drawImage(bm, 0, 0, W, H);
          return Array.from(g.getImageData(0, 0, W, H).data);
        },
        [f.toString('base64'), W, H],
      );
      rgba.push(Uint8Array.from(px));
    }
    const cs = Math.max(2, Math.round(realMs / frames.length / 10));
    gif(path.join(out, 'after-opening.gif'), rgba, W, H, cs);
    console.log('   after-opening.gif', frames.length, 'kare;', cs * 10, 'ms/kare; lobi karesi', lobbyAt);
    await ctx.close();
  }
} finally {
  await b.close();
  server.kill('SIGTERM');
}
console.log('ERR', JSON.stringify(errs));
process.exit(errs.length ? 1 : 0);
