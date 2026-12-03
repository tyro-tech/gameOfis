#!/usr/bin/env node
// Açılış testi (2026-12-02): #boot → kapak (vitrin, yaka kartı) → okut → maske düşer → Personel Dosyası → mesai.
// Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1). Koşul + üst sınır; sabit süre bütçesi yok.
// Süre eşikleri yük payıyla ölçeklenir (game/tests/load-scale.mjs, T19): makinenin aşırı yükü (yük ortalaması /
// çekirdek) [1, 5] çarpan olur; boş makinede 1 (eşik aynı). Yük kırmızı vermez, gerçek gerileme verir; kanıt için
// kasıtlı gerileme: OFIS_INJECT=delay:<ms> | spin:<ms> | cpu:<N> node game/tests/opening.mjs → KIRMIZI beklenir.
// Cenk 2026-12-02: açılışta kendiliğinden geçiş yok (data/opening.json autoAdvance: false). Her geçiş oyuncunun
// dokunuşunu bekler; test gerçek akışı oynar, dokunuşları simüle eder (ayar ezilmez).
// Kabul: simüle dokunuşlarla ilk açılış → oyun ≤ 30 sn, tekrar açılış → oyun ≤ 8 sn (huni `of_funnel`, sayfa
// açılışından ms; oyuncu beklemesi dahil, test dokunuşu hazır olur olmaz yapar).
// - #boot yükleme bitince "Devam için dokun" ile bekler; dokununca vitrin
// - erken bırakılan kart yaylanıp döner, deneme sayılır; %70 yaklaşınca aynı karede okunur (LED yeşil)
// - maske satırından sonra "Devam için dokun": dokunmadan Personel Dosyası'na geçmez
// - tekrar açılış kısa: kart kendisi okunmaz, dokunuş okutur
// - hareketsiz kart ipucu gösterir ama kendisi okunmaz; Enter okutur ve geçirir; 3. sn'den sonra boşluğa dokunmak atlar
// Geçme şartı: tüm kontroller OK ve "ERR []".
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';
import { applyInject, createLoadProbe, scaled } from './load-scale.mjs';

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
  const ctx = await b.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 2,
    // enjeksiyonda service worker yok: ağ gecikmesi enjeksiyonu SW önbelleğinden dönen isteğe işlemez
    serviceWorkers: process.env.OFIS_INJECT ? 'block' : 'allow',
  });
  const pg = await ctx.newPage();
  const injected = await applyInject(ctx, pg);
  if (injected)
    console.log(`     ENJEKSİYON: ${injected} (kasıtlı gerileme; bu koşunun KIRMIZI çıkması beklenir)`);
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
  const load = createLoadProbe();
  /** #boot yükleme bitince dokunuş bekler (.ready); bekleme gerçek: bir süre kendiliğinden geçmez, dokununca kapak */
  const bootTap = async (checkWait = false) => {
    await pg.waitForFunction(() => document.getElementById('boot')?.classList.contains('ready'), null, {
      timeout: 20000,
    });
    if (checkWait) {
      const t = await pg.evaluate(() => performance.now());
      await pg.waitForFunction((t) => performance.now() - t > 1500, t, { polling: 100 });
      ok(
        await pg.evaluate(() => !!document.getElementById('boot') && !window.__ofis?.scene.isActive('Cover')),
        '#boot yükleme bitince dokunuş bekler (1,5 sn kendiliğinden geçmedi)',
      );
      ok(
        /dokun|tıkla/i.test(await pg.evaluate(() => document.querySelector('#boot small').textContent)),
        '#boot alt satırı "Devam için" etiketi',
      );
    }
    await pg.mouse.click(201, 437);
  };
  /** maske satırından sonra etiket görünür; kapakta kalır (kendiliğinden geçmez), dokunuş/Enter Personel Dosyası'na */
  const maskWait = async (ms = 0) => {
    await pg.waitForFunction(() => window.__ofis.scene.getScene('Cover').probe().ready, null, {
      timeout: 10000,
    });
    if (ms) {
      const t0 = (await probe()).ms;
      await pg.waitForFunction((t) => window.__ofis.scene.getScene('Cover').probe().ms - t > 0, t0 + ms, {
        polling: 100,
        timeout: ms + 15000,
      });
      const P = await probe();
      ok(
        P.st === 'mask' && (await pg.evaluate(() => window.__ofis.scene.isActive('Cover'))),
        `maske satırından ${ms} ms sonra hâlâ kapakta (dokunuş bekliyor)`,
      );
    }
  };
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
  load.reset();
  await clean();
  ok(await pg.evaluate(() => !!document.getElementById('boot')), '#boot görünür (kahraman + dolgu)');
  await bootTap(true);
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
  await maskWait(3000); // eski kendiliğinden çıkış 2,6 sn'deydi
  await pg.mouse.click(30, 120);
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
  {
    const k = load.sample().scale('ilk açılış');
    // sabit pay: #boot + testin bilinçli beklemeleri (1,5 sn + 450 ms + 3 sn maske + sürükleme adımları)
    const lim = scaled(30000, 8000, k);
    ok(
      F.run.game != null && F.run.game <= lim,
      `ilk açılış → oyun ${F.run.game} ms (≤ ${lim} ms; 30 sn × yük payı)`,
    );
  }
  console.log('     huni', JSON.stringify(F.run));

  // --- 2) tekrar açılış: kısa; kart kendisi okunmaz, dokunuş okutur, satırdan sonra dokunuş geçirir ---
  load.reset();
  await pg.goto(URL);
  await bootTap();
  await waitState('wait');
  ok((await probe()).short === true, 'tekrar açılış kısa');
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Cover').probe().ms > 1500, null, {
    polling: 100,
  });
  ok((await probe()).st === 'wait', 'kısa açılışta kart kendiliğinden okunmadı (1,5 sn)');
  // "Devam" hazır olma anı sayfada kare kare izlenir (Playwright gidiş-dönüş gecikmesi ölçüme girmez)
  await pg.evaluate(() => {
    window.__readyAt = null;
    const w = () =>
      window.__ofis.scene.getScene('Cover').probe().ready
        ? (window.__readyAt = performance.now())
        : requestAnimationFrame(w);
    requestAnimationFrame(w);
  });
  await pg.mouse.click(30, 120);
  await maskWait();
  F = await funnel();
  ok(F.run.mode === 'tap', `kısa açılışta dokunuş okuttu (${F.run.mode})`);
  // kısa çizelge: okutma → etiket hazır (dokunuş beklemesi hariç; tasarım süresi ~0,5 sn)
  {
    await pg.waitForFunction(() => window.__readyAt != null, null, { timeout: 10000 });
    const readyAt = await pg.evaluate(() => window.__readyAt);
    const k = load.sample().scale('kısa kapak');
    const lim = scaled(1500, 0, k);
    ok(
      readyAt - F.run.scan <= lim,
      `kısa açılış: okutma → "Devam" ${Math.round(readyAt - F.run.scan)} ms (≤ ${lim} ms; 1,5 sn × yük payı)`,
    );
  }
  await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 10000 });
  F = await funnel();
  console.log('     kısa: kapak → Personel Dosyası', F.run.title - F.run.cover, 'ms (dokunuşlar dahil)');
  await toGame();
  F = await funnel();
  {
    const k = load.sample().scale('tekrar açılış');
    // sabit pay: #boot (~1,25 sn, yükten bağımsız ölçüldü) + testin 1,5 sn kendiliğinden okunmama beklemesi + maske tasarımı
    const lim = scaled(8000, 3200, k);
    ok(
      F.run.game != null && F.run.game <= lim,
      `tekrar açılış → oyun ${F.run.game} ms (≤ ${lim} ms; 8 sn × yük payı)`,
    );
  }
  ok(F.opens === 2, `açılış sayısı ${F.opens}`);

  // --- 3) hareketsizlik: 4 sn ipucu; kart kendisi okunmaz (eskiden 8. sn); Enter okutur ve geçirir ---
  await clean();
  await bootTap();
  await waitState('wait');
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Cover').probe().ms > 9000, null, {
    polling: 200,
    timeout: 25000,
  });
  P = await probe();
  ok(P.st === 'wait' && P.hinted, `hareketsiz: ipucu var, ${Math.round(P.ms)} ms'de kart kendisi okunmadı`);
  await pg.keyboard.press('Enter');
  await maskWait();
  F = await funnel();
  ok(F.run.mode === 'key', `Enter okuttu (${F.run.mode})`);
  await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 10000 });

  // --- 4) 3. sn'den sonra boşluğa dokunmak atlar; önce yok sayılır ---
  // Yük altında (FQ1, load 40) waitState ile tıklama arası kapak saatinde 3 sn'yi geçebiliyordu → "erken" ölçüm
  // geçersiz kalıp yanlış kırmızı veriyordu. Ölçüm, tıklama ve probe 2,9 sn dolmadan olduysa geçerli; değilse taze
  // açılışla tekrar (en çok 4; kare sayısına/duvar saatine eşik yok).
  let early;
  for (let n = 0; n < 4 && !early; n++) {
    await clean();
    await bootTap();
    await waitState('wait');
    await pg.mouse.click(30, 120);
    await pg.waitForTimeout(150);
    const q = await probe();
    if (q.ms < 2900) early = q;
  }
  ok(early?.st === 'wait', '3. sn öncesi boşluğa dokunuş yok sayıldı');
  await pg.waitForFunction(
    () => window.__ofis.scene.getScene('Cover').time.now - window.__ofis.scene.getScene('Cover').t0 > 3100,
    null,
    { timeout: 10000 },
  );
  await pg.mouse.click(30, 120);
  await maskWait();
  F = await funnel();
  ok(F.run.mode === 'skip' && F.run.skip === true, 'atlandı (huni: skip)');
  ok(
    await pg.evaluate(() => window.__ofis.scene.isActive('Cover')),
    'atlamadan sonra satırda dokunuş bekler',
  );
  await pg.mouse.click(30, 120);
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 10000 });
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs));
if (fails.length || errs.length) {
  console.log(`\n${fails.length} başarısız kontrol`);
  process.exit(1);
}
