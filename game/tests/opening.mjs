#!/usr/bin/env node
// Açılış testi v3 (kart FO2, Cenk 2026-12-03): #boot (boyalı kapak) → park → tek dokunuşla kart okutma → karanlık +
// şimşek → kendiliğinden Personel Dosyası → mesai. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Koşul + üst sınır; sabit süre bütçesi yok. Süre eşikleri yük payıyla ölçeklenir (game/tests/load-scale.mjs, T19):
// makinenin aşırı yükü (yük ortalaması / çekirdek) [1, 5] çarpan olur; boş makinede 1. Kasıtlı gerileme kanıtı:
// OFIS_INJECT=delay:<ms> | spin:<ms> | cpu:<N> node game/tests/opening.mjs → KIRMIZI beklenir.
// Kabul: simüle dokunuşlarla ilk açılış → oyun ≤ 30 sn, tekrar açılış → oyun ≤ 8 sn (huni `of_funnel`).
// - ilk açılışta #boot en az 5 sn kalır (oyun daha hızlı yüklense de), sonra dokunuşsuz parka geçer (kart FO4,
//   Cenk 2026-12-03: "5 saniye sürsün minimum", "sonra otomatik devam etsin"); tekrar açılışta #boot yükleme bitince
//   "Devam için dokun" ile bekler (kendiliğinden geçmez); dokununca park, #boot kalkar, o dokunuş kartı okutmaz
// - parkta tek dokunuş okutur; sonra girdi yok sayılır (çift tetik yok: deneme 1, mod değişmez); LED onaya geçer
// - okutmadan sonra dokunuşsuz Personel Dosyası'na geçer, çizelgenin sonundan (6,4 sn: fırtına + Pınar kalkıp koşar) önce değil
// - test kipinde açılış sesi hiç kurulmaz
// - tekrar açılış kısa: kart kendisi okunmaz, Enter okutur, ~2 sn'de geçer
// - hareketsiz park ipucu gösterir ama kendisi okunmaz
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
      ok(
        await pg.evaluate(
          () => getComputedStyle(document.getElementById('boot')).getPropertyValue('--p').trim() === '100%',
        ),
        '#boot çubuğu dolu (--p 100%)',
      );
    }
    await pg.mouse.click(201, 437);
  };
  const BOOT_FIRST = 5000; // platform/boot-progress.ts BOOT_FIRST_MS
  /** ilk açılış: #boot en az 5 sn kalır, sonra dokunuşsuz parka geçer (kart FO4). Döner: parkın açıldığı an (sayfa saati) */
  const bootAuto = async (checkWait = false) => {
    await pg.evaluate(() => {
      window.__coverAt = null;
      const w = () =>
        window.__ofis?.scene.isActive('Cover')
          ? (window.__coverAt = performance.now())
          : requestAnimationFrame(w);
      requestAnimationFrame(w);
    });
    if (checkWait) {
      await pg.waitForFunction(() => performance.now() > 3000, null, { polling: 100 });
      ok(
        await pg.evaluate(
          () =>
            !!document.getElementById('boot') &&
            !document.getElementById('boot').classList.contains('ready') &&
            !window.__ofis?.scene.isActive('Cover'),
        ),
        "ilk açılış: #boot 3. sn'de hâlâ yükleniyor (en az 5 sn, dokunuş beklemez)",
      );
    }
    await pg.waitForFunction(() => window.__coverAt != null, null, { timeout: 30000, polling: 50 });
    return pg.evaluate(() => window.__coverAt);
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
  /** Personel Dosyası'nın açıldığı an (sayfa saati, kare kare izlenir: Playwright gidiş-dönüşü ölçüme girmez) */
  const watchTitle = () =>
    pg.evaluate(() => {
      window.__titleAt = null;
      const w = () =>
        window.__ofis.scene.isActive('Title')
          ? (window.__titleAt = performance.now())
          : requestAnimationFrame(w);
      requestAnimationFrame(w);
    });
  const titleAt = async () => {
    await pg.waitForFunction(() => window.__titleAt != null, null, { timeout: 20000 });
    return pg.evaluate(() => window.__titleAt);
  };
  const END = 6400; // art/opening-v3.ts V3_T.end (FO3: Pınar kalkar ve kameraya koşar)

  // --- 1) ilk açılış: #boot → park → tek dokunuş → (girdi yok sayılır) → kendiliğinden Title → mesai ---
  load.reset();
  await clean();
  ok(
    await pg.evaluate(
      () => !!(document.querySelector('#boot img.fig') && document.querySelector('#boot .load i')),
    ),
    '#boot görünür (boyalı kapak + çubuk)',
  );
  {
    const at = await bootAuto(true);
    const k = load.sample().scale('ilk #boot');
    const lim = scaled(BOOT_FIRST + 3000, BOOT_FIRST + 400, k);
    ok(
      at >= BOOT_FIRST && at <= lim,
      `ilk açılış: #boot ${Math.round(at)} ms sonra dokunuşsuz parka geçti (≥ ${BOOT_FIRST}, ≤ ${lim})`,
    );
  }
  await waitState('wait');
  ok(await pg.evaluate(() => !document.getElementById('boot')), '#boot kapakla birlikte kalkar');
  await pg.waitForTimeout(450); // dokunuş kalkanı (400 ms)
  let P = await probe();
  ok(P.short === false, 'ilk açılış tam sekans');
  ok(P.st === 'wait' && P.tl === -1, 'park kendiliğinden açıldı, kart kendisi okunmadı');
  ok(P.audio === false, 'test kipinde açılış sesi kurulmadı');
  ok(
    Number.isInteger(P.fit.k) && P.fit.w * P.fit.k >= 804 && P.fit.h * P.fit.k >= 1748,
    `park ekranı kaplar, tam sayı ölçek (k ${P.fit.k}, ${P.fit.w}×${P.fit.h})`,
  );
  await watchTitle();
  await pg.mouse.click(201, 600);
  await waitState('scan', 5000);
  // okutmadan sonra: iki dokunuş + Enter yok sayılır
  await pg.mouse.click(60, 200);
  await pg.mouse.click(300, 700);
  await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Cover').probe().tl >= 1300, null, {
    timeout: 10000,
    polling: 50,
  });
  P = await probe();
  ok(P.led === 'ok', `kart okundu: LED onayda (${P.led}, ${Math.round(P.tl)} ms)`);
  ok(P.ignored >= 3, `okutmadan sonra girdi yok sayıldı (${P.ignored})`);
  let F = await funnel();
  ok(F.run.mode === 'tap' && F.run.tries === 1, `okutma: dokunuş, 1 deneme (${F.run.mode}, ${F.run.tries})`);
  ok(
    await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')).seenOpening === true),
    '"gördüm" bayrağı kayıtta',
  );
  {
    const at = await titleAt();
    F = await funnel();
    const k = load.sample().scale('fırtına → seçim');
    const lim = scaled(END + 1500, END + 420, k);
    ok(
      at - F.run.scan >= END && at - F.run.scan <= lim,
      `okutma → Personel Dosyası dokunuşsuz ${Math.round(at - F.run.scan)} ms (≥ ${END}, ≤ ${lim})`,
    );
  }
  await toGame();
  F = await funnel();
  ok(F.run.title > F.run.scan, 'huni: kapak → dokunuş → okutma → Personel Dosyası');
  {
    const k = load.sample().scale('ilk açılış');
    // sabit pay: #boot (ilk açılış en az 5 sn) + testin bilinçli beklemesi (450 ms) + fırtına + koşu çizelgesi (6,4 sn)
    const lim = scaled(30000, 12300, k);
    ok(
      F.run.game != null && F.run.game <= lim,
      `ilk açılış → oyun ${F.run.game} ms (≤ ${lim} ms; 30 sn × yük payı)`,
    );
  }
  console.log('     huni', JSON.stringify(F.run));

  // --- 2) tekrar açılış: kısa; kart kendisi okunmaz, Enter okutur, kısa çizelgeden sonra kendiliğinden geçer ---
  load.reset();
  await pg.goto(URL);
  await bootTap();
  await waitState('wait');
  ok((await probe()).short === true, 'tekrar açılış kısa');
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Cover').probe().ms > 1500, null, {
    polling: 100,
  });
  ok((await probe()).st === 'wait', 'kısa açılışta kart kendiliğinden okunmadı (1,5 sn)');
  await watchTitle();
  await pg.keyboard.press('Enter');
  {
    const at = await titleAt();
    F = await funnel();
    ok(F.run.mode === 'key', `kısa açılışta Enter okuttu (${F.run.mode})`);
    const k = load.sample().scale('kısa kapak');
    // kısa çizelge ~1,95 sn + 260 ms karartma
    const lim = scaled(3500, 2200, k);
    ok(
      at - F.run.scan <= lim && at - F.run.scan < END,
      `kısa açılış: okutma → Personel Dosyası ${Math.round(at - F.run.scan)} ms (≤ ${lim} ms)`,
    );
  }
  await toGame();
  F = await funnel();
  {
    const k = load.sample().scale('tekrar açılış');
    // sabit pay: #boot (~1,25 sn) + testin 1,5 sn kendiliğinden okunmama beklemesi + kısa çizelge
    const lim = scaled(8000, 4800, k);
    ok(
      F.run.game != null && F.run.game <= lim,
      `tekrar açılış → oyun ${F.run.game} ms (≤ ${lim} ms; 8 sn × yük payı)`,
    );
  }
  ok(F.opens === 2, `açılış sayısı ${F.opens}`);

  // --- 3) hareketsizlik: 4 sn ipucu; kart kendisi okunmaz; dokunuş okutur ve geçer ---
  await clean();
  await bootAuto(); // ilk açılış (kayıt temiz): #boot kendiliğinden geçer
  await waitState('wait');
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Cover').probe().ms > 5500, null, {
    polling: 200,
    timeout: 25000,
  });
  P = await probe();
  ok(P.st === 'wait' && P.hinted, `hareketsiz: ipucu var, ${Math.round(P.ms)} ms'de kart kendisi okunmadı`);
  await pg.mouse.click(201, 600);
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 15000 });
  ok((await funnel()).run.mode === 'tap', 'hareketsizlikten sonra dokunuş okuttu, seçime geçti');
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs));
if (fails.length || errs.length) {
  console.log(`\n${fails.length} başarısız kontrol`);
  process.exit(1);
}
