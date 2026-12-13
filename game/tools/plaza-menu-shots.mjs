#!/usr/bin/env node
// T6 plaza ana menüsü kareleri: açılış sekansı biter, park son karede, BAŞLA / AYARLAR / ÇIKIŞ. Telefon 402×874 (DPR 3,
// dokunmatik) ve PC 1280×800 (DPR 1); telefonda AYARLAR paneli ve ÇIKIŞ veda kartı. Önce: npm run game:build. Sessiz
// (?test, --mute-audio, of_mute=1). Kullanım: node game/tools/plaza-menu-shots.mjs [klasör] (varsayılan
// docs/generated/plaza-menu): after-phone.png, after-pc.png, after-settings.png, after-quit.png.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const out = path.resolve(process.argv[2] ?? path.join(gameDir, '../docs/generated/plaza-menu'));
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
const URL = `http://localhost:${PORT}/?test&cover&modes=0`;
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
try {
  for (const dev of [
    { id: 'phone', w: 402, h: 874, dpr: 3, touch: true },
    { id: 'pc', w: 1280, h: 800, dpr: 1, touch: false },
  ]) {
    const ctx = await b.newContext({
      viewport: { width: dev.w, height: dev.h },
      deviceScaleFactor: dev.dpr,
      hasTouch: dev.touch,
      isMobile: dev.touch,
    });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${dev.id} PAGE ${e.message}`));
    pg.on('console', (m) => m.type() === 'error' && errs.push(`${dev.id} ${m.text()}`));
    await pg.goto(URL);
    await pg.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
    });
    await pg.goto(URL);
    const probe = () => pg.evaluate(() => window.__ofis.scene.getScene('Cover').probe());
    await pg.waitForFunction(
      () => window.__ofis?.scene.isActive('Cover') && window.__ofis.scene.getScene('Cover').probe().menu,
      null,
      { timeout: 40000, polling: 100 },
    );
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: path.join(out, `after-${dev.id}.png`) });
    console.log('  ', `after-${dev.id}.png`, JSON.stringify((await probe()).buttons));
    if (dev.id !== 'phone') continue;
    const tap = async (k) => {
      const r = (await probe()).buttons[k];
      await pg.mouse.click(r.x + r.w / 2, r.y + r.h / 2);
    };
    await tap('settings');
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(out, 'after-settings.png') });
    console.log('   after-settings.png', (await probe()).settings);
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(300);
    await tap('quit');
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(out, 'after-quit.png') });
    console.log(
      '   after-quit.png',
      JSON.stringify({ farewell: (await probe()).farewell, quit: (await probe()).quit }),
    );
    await ctx.close();
  }
} finally {
  await b.close();
  server.kill('SIGTERM');
}
console.log('ERR', JSON.stringify(errs));
process.exit(errs.length ? 1 : 0);
