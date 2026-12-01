#!/usr/bin/env node
// Açılış testi (2026-12-02): #boot → kapak (vitrin, yaka kartı) → okut → maske düşer → Personel Dosyası → mesai.
// Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1). Koşul + üst sınır; sabit süre bütçesi yok.
// Kabul: ilk açılış → oyun ≤ 30 sn, tekrar açılış → oyun ≤ 8 sn (huni `of_funnel`, sayfa açılışından ms).
// - erken bırakılan kart yaylanıp döner, deneme sayılır; %70 yaklaşınca aynı karede okunur (LED yeşil)
// - tekrar açılış kısa: kart kendiliğinden okunur
// - hareketsiz bırakılan kart 8. sn'de kendisi okunur; 3. sn'den sonra boşluğa dokunmak atlar
// Geçme şartı: tüm kontroller OK ve "ERR []".
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const PORT =
  +process.env.OFIS_PORT ||
  (await new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  }));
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
const URL = `http://localhost:${PORT}/?test&cover`;
const b = await chromium.launch({ args: ['--mute-audio'] });
try {
  const pg = await b.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  const probe = () => pg.evaluate(() => window.__ofis.scene.getScene('Cover').probe());
  const waitState = (st, timeout = 20000) =>
    pg.waitForFunction(
      (st) =>
        window.__ofis?.scene.isActive('Cover') && window.__ofis.scene.getScene('Cover').probe().st === st,
      st,
      { timeout },
    );
  const funnel = () => pg.evaluate(() => window.__funnel());
  /** Title → MESAİYE BAŞLA → (prolog/eğitim panelleri "Geç") → mesai */
  const toGame = async () => {
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
    await pg.evaluate(() => window.__ofis.scene.getScene('Title').start());
    await pg.waitForFunction(
      () => {
        const g = window.__ofis;
        if (g.scene.isActive('Cut')) g.scene.getScene('Cut').end();
        return g.scene.isActive('Game');
      },
      null,
      { timeout: 20000, polling: 100 },
    );
  };
  const clean = async () => {
    await pg.goto(URL);
    await pg.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
    });
    await pg.goto(URL);
  };

  // --- 1) ilk açılış: #boot → vitrin → erken bırak → sürükleyip okut → Title → mesai ---
  await clean();
  ok(await pg.evaluate(() => !!document.getElementById('boot')), '#boot görünür (kahraman + dolgu)');
  await waitState('wait');
  ok(await pg.evaluate(() => !document.getElementById('boot')), '#boot kapakla birlikte kalkar');
  await pg.waitForTimeout(450); // dokunuş kalkanı (400 ms)
  let P = await probe();
  ok(P.short === false, 'ilk açılış tam sekans');
  ok(
    P.reader.y < P.home.y - 60,
    `okuyucu kartın yukarısında (${Math.round(P.home.y - P.reader.y)} px sürükleme)`,
  );
  const lerp = (f) => [P.home.x + (P.reader.x - P.home.x) * f, P.home.y + (P.reader.y - P.home.y) * f];
  await pg.mouse.move(P.home.x, P.home.y);
  await pg.mouse.down();
  for (const f of [0.15, 0.3, 0.45]) await pg.mouse.move(...lerp(f));
  await pg.mouse.up();
  await pg.waitForFunction(
    () => {
      const p = window.__ofis.scene.getScene('Cover').probe();
      return Math.hypot(p.card.x - p.home.x, p.card.y - p.home.y) < 1;
    },
    null,
    { timeout: 5000 },
  );
  P = await probe();
  ok(P.st === 'wait', 'erken bırakılan kart yaylanıp yerine döndü, okunmadı');
  ok((await funnel()).run.tries === 1, 'erken bırakma deneme sayıldı');
  await pg.mouse.move(P.home.x, P.home.y);
  await pg.mouse.down();
  for (const f of [0.2, 0.4, 0.6]) await pg.mouse.move(...lerp(f));
  ok((await probe()).st === 'wait', '%60 yaklaşınca henüz okunmaz');
  await pg.mouse.move(...lerp(0.75));
  P = await probe();
  ok(P.st === 'mask' && P.led === 'op_reader_green', '%70 geçince aynı karede okundu: LED yeşil');
  await pg.mouse.up();
  let F = await funnel();
  ok(F.run.mode === 'drag' && F.run.tries === 2, `okutma: sürükle, 2 deneme (${F.run.mode}, ${F.run.tries})`);
  ok(
    await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')).seenOpening === true),
    '"gördüm" bayrağı kayıtta',
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 15000 });
  await toGame();
  F = await funnel();
  ok(F.run.title > F.run.scan, 'huni: kapak → dokunuş → okutma → Personel Dosyası');
  ok(F.run.game != null && F.run.game <= 30000, `ilk açılış → oyun ${F.run.game} ms (≤ 30 sn)`);
  console.log('     huni', JSON.stringify(F.run));

  // --- 2) tekrar açılış: kısa, kart kendiliğinden okunur ---
  await pg.goto(URL);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Cover'), null, { timeout: 15000 });
  ok((await probe()).short === true, 'tekrar açılış kısa');
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 15000 });
  F = await funnel();
  ok(F.run.mode === 'auto', 'kısa açılışta kart kendiliğinden okundu');
  ok(
    F.run.title - F.run.cover <= 1500 + 500,
    `kapak → Personel Dosyası ${F.run.title - F.run.cover} ms (hedef ≤ 1,5 sn)`,
  );
  await toGame();
  F = await funnel();
  ok(F.run.game != null && F.run.game <= 8000, `tekrar açılış → oyun ${F.run.game} ms (≤ 8 sn)`);
  ok(F.opens === 2, `açılış sayısı ${F.opens}`);

  // --- 3) hareketsizlik: 4 sn ipucu, 8 sn'de kendisi okunur ---
  await clean();
  await waitState('wait');
  await waitState('mask', 25000);
  F = await funnel();
  ok(
    F.run.mode === 'auto' && F.run.scan - F.run.cover >= 8000,
    `hareketsiz: ${F.run.scan - F.run.cover} ms'de kendisi okundu`,
  );

  // --- 4) 3. sn'den sonra boşluğa dokunmak atlar; önce yok sayılır ---
  await clean();
  await waitState('wait');
  await pg.mouse.click(30, 120);
  await pg.waitForTimeout(150);
  ok((await probe()).st === 'wait', '3. sn öncesi boşluğa dokunuş yok sayıldı');
  await pg.waitForFunction(
    () => window.__ofis.scene.getScene('Cover').time.now - window.__ofis.scene.getScene('Cover').t0 > 3100,
    null,
    { timeout: 10000 },
  );
  await pg.mouse.click(30, 120);
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 10000 });
  F = await funnel();
  ok(F.run.mode === 'skip' && F.run.skip === true, 'atlandı (huni: skip)');
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs));
if (fails.length || errs.length) {
  console.log(`\n${fails.length} başarısız kontrol`);
  process.exit(1);
}
