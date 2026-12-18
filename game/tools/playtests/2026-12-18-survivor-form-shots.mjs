// Aday Beyan Formu (survivor-mode §8, Survivor 3. aşama): telefon 402×874 DPR 3 kareleri + ölçü denetimi.
// 1) form (K5 seçili, K7+ kilitli), 2) İmzala → ONAYLANDI damgası, 3) K5 ile 18:00 sade karne (Beyan çarpanı + ilk bitiş primi).
// Önce `npm run game:build`; sessiz (?test, --mute-audio, of_mute=1). Sunucu kendi PID grubuyla kapanır.
//   node game/tools/playtests/2026-12-18-survivor-form-shots.mjs [klasör]   → form.png, stamp.png, karne.png, probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/survivor-form'));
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
  schema: 13,
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 2,
  runs: 6,
  wins: 4,
  gold: 420,
  prefs: { mode: 'survivor', persona: 'pinar' },
  iv: { runs: 6, done: 5, sizi: 0, best: 20 },
  form: { pick: { acik: 5 }, open: { acik: 6 }, first: { pinar: [1, 2, 3, 4] } },
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const ctx = await b.newContext({
  viewport: { width: 402, height: 874 },
  deviceScaleFactor: 3,
  hasTouch: true,
  isMobile: true,
});
const pg = await ctx.newPage();
pg.setDefaultTimeout(120000);
const errs = [];
pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
await sleep(800);
await pg.evaluate(() => window.__ofis.scene.getScene('Title').openForm());
await sleep(700);
const probe = { form: await pg.evaluate(() => window.__ofis.scene.getScene('Title').formProbe) };
await pg.screenshot({ path: path.join(OUT, 'form.png') });
const f = probe.form,
  fails = [];
if (f.sel !== 5) fails.push(`seçili kademe ${f.sel} (5 bekleniyordu)`);
if (f.rows.length !== 11) fails.push(`satır ${f.rows.length}`);
for (const r of f.rows) {
  if (r.box.h < 44) fails.push(`K${r.k} satır ${r.box.h} px < 44`);
  if (r.locked !== r.k > 6) fails.push(`K${r.k} kilit ${r.locked}`);
}
if (!f.sign || f.sign.h < 44) fails.push('İmzala < 44');
if (f.panel.x < 0 || f.panel.x + f.panel.w > 402) fails.push('panel taşıyor');
// kilitli satıra dokunmak seçimi değiştirmez; açık satıra dokunmak değiştirir
const tap = (x, y) => pg.mouse.click(x, y);
const sy = (r) => f.top + r.box.y - f.scroll; // ekran y
const vis = (r) => sy(r) > f.top + 4 && sy(r) + r.box.h < f.sign.y - 40;
const rowTap = (r) => tap(r.box.x + 40, sy(r) + Math.min(24, r.box.h / 2));
const lockRow = f.rows.find((r) => r.locked && vis(r)),
  openRow = f.rows.find((r) => !r.locked && r.k !== 5 && vis(r));
if (lockRow) {
  await rowTap(lockRow);
  await sleep(150);
  const s = await pg.evaluate(() => window.__ofis.scene.getScene('Title').formProbe.sel);
  if (s !== 5) fails.push(`kilitli K${lockRow.k} seçildi`);
}
if (openRow) {
  await rowTap(openRow);
  await sleep(150);
  const s = await pg.evaluate(() => window.__ofis.scene.getScene('Title').formProbe.sel);
  if (s !== openRow.k) fails.push(`açık K${openRow.k} seçilmedi (${s})`);
  await rowTap(f.rows[5]);
  await sleep(150);
}
await tap(f.sign.x + f.sign.w / 2, f.sign.y + f.sign.h / 2);
await sleep(260);
probe.stamp = await pg.evaluate(() => ({
  stamped: window.__ofis.scene.getScene('Title').formProbe.stamped,
  form: JSON.parse(localStorage.getItem('of_save_phaser_v1')).form,
}));
await pg.screenshot({ path: path.join(OUT, 'stamp.png') });
if (!probe.stamp.stamped) fails.push('damga yok');
if (probe.stamp.form?.pick?.acik !== 5) fails.push(`kayıtta seçim ${probe.stamp.form?.pick?.acik}`);

// karne: K5 ile 18:00 (ilk bitiş primi pinar × K5 = ₺150)
await pg.reload();
await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 60000 });
await pg.evaluate(() =>
  window.__ofis.scene
    .getScene('Title')
    .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
);
await pg.waitForFunction(() => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p);
probe.run = await pg.evaluate(() => {
  const G = window.__ofis.scene.getScene('Game');
  G.iv.card = 0;
  for (let i = 0; i < 60 * 60; i++) {
    G.p.hp = G.p.maxHp;
    G.step(1 / 60);
  }
  for (let k = 0; k < 4 && G.choosing; k++) G.choose(G.options[0]);
  G.iv.done = true;
  G.t = G.timeline.q.find((e) => e.do === 'end')?.t ?? G.t;
  G.endInterview(true);
  return { k: G.form.k, mult: G.form.mult };
});
await sleep(2800);
probe.karne = await pg.evaluate(() => {
  const U = window.__ofis.scene.getScene('UI'),
    texts = [];
  const walk = (o) => {
    if (o.type === 'Text' && o.visible && o.alpha > 0) texts.push(o.text);
    if (o.list) o.list.forEach(walk);
  };
  U.children.list.forEach(walk);
  return { texts, form: JSON.parse(localStorage.getItem('of_save_phaser_v1')).form };
});
await pg.screenshot({ path: path.join(OUT, 'karne.png') });
const T = probe.karne.texts;
if (!T.includes('Beyan çarpanı · KADEME 5') || !T.includes('₺ ×1,5')) fails.push('karnede çarpan satırı yok');
if (!T.includes('İlk bitiş primi') || !T.includes('+₺150')) fails.push('karnede ilk bitiş primi yok');
if (probe.karne.form?.open?.acik !== 6) fails.push(`açılan ${probe.karne.form?.open?.acik}`);
if (!probe.karne.form?.first?.pinar?.includes(5)) fails.push('ilk prim kayda yazılmadı');
await b.close();
stop();
writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify({ probe, errs, fails }, null, 2));
console.log(JSON.stringify({ errs, fails }, null, 1));
process.exit(errs.length || fails.length ? 1 : 0);
