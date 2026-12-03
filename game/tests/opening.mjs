#!/usr/bin/env node
// Açılış testi v3 (kart FO2 → FO5 rev 2 → FO6, Cenk 2026-12-03): #boot (boyalı kapak) → park güneşli broşür hâliyle
// açılır (kart okutma yok) → bulutlar, yağmur → ilk yıldırım makineye → makine çalışır + gökte büyük 09:00 + Pınar kameraya koşar → kendiliğinden Personel
// Dosyası → mesai. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Koşul + üst sınır; sabit süre bütçesi yok. Süre eşikleri yük payıyla ölçeklenir (game/tests/load-scale.mjs, T19):
// makinenin aşırı yükü (yük ortalaması / çekirdek) [1, 5] çarpan olur; boş makinede 1. Kasıtlı gerileme kanıtı:
// OFIS_INJECT=delay:<ms> | spin:<ms> | cpu:<N> node game/tests/opening.mjs → KIRMIZI beklenir.
// Kabul: ilk açılış → oyun ≤ 30 sn, tekrar açılış → oyun ≤ 8 sn (huni `of_funnel`).
// - ilk açılışta #boot en az 5 sn kalır, sonra dokunuşsuz parka geçer (FO4); tekrar açılışta #boot "Devam için dokun"
// - park dokunuşsuz oynar: makine yıldırımla çalışır, koşan Pınar ara kareli büyür (figür pikseli başına tam sayı
//   cihaz pikseli, en az 5 ayrı boy), sekans sonunda (5,85 sn) kendiliğinden Personel Dosyası
// - ilk açılış güneşli parkla başlar (probe().storm 0)
// - test kipinde açılış sesi hiç kurulmaz
// - tekrar açılış kısa (~2,95 sn, bulut geçişinin ortasından); ilk 0,5 sn'de dokunuş atlamaz, "Geç ›" henüz yok
// - sonra "Geç ›" görünür; ona dokunuş / Enter sekansı atlar: tek tetik (sonraki girdiler yok sayılır), huni `skip`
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
  const END = 5850; // art/opening-v3.ts V3_T.end (FO6: güneşli park 2,5 sn → bulutlar → yıldırım makineye → koşu)
  const SHORT_END = 2950; // systems/opening-flow.ts parkEndMs(true): bulut geçişinin ortasından (2900) başlar
  /** koşan Pınar'ın ekrandaki boyları (probe().m), sahne bitene kadar kare kare toplanır */
  const watchRun = () =>
    pg.evaluate(() => {
      window.__runM = [];
      window.__machineOn = false;
      const w = () => {
        const g = window.__ofis;
        if (!g.scene.isActive('Cover')) return;
        const p = g.scene.getScene('Cover').probe();
        if (p.m && !window.__runM.includes(p.m)) window.__runM.push(p.m);
        if (p.on) window.__machineOn = true;
        requestAnimationFrame(w);
      };
      requestAnimationFrame(w);
    });

  // --- 1) ilk açılış: #boot → park (fırtına) → dokunuşsuz sekans → kendiliğinden Title → mesai ---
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
  await waitState('play');
  await watchTitle();
  await watchRun();
  // BootScene #boot'u 250 ms sönümden sonra kaldırır (setTimeout); 'play' hemen gelir, yük altında yarış olmasın
  ok(
    await pg
      .waitForFunction(() => !document.getElementById('boot'), null, { timeout: 3000, polling: 50 })
      .then(() => true)
      .catch(() => false),
    '#boot kapakla birlikte kalkar',
  );
  let P = await probe();
  ok(P.short === false, 'ilk açılış tam sekans');
  ok(P.audio === false, 'test kipinde açılış sesi kurulmadı');
  ok(
    Number.isInteger(P.fit.k) && P.fit.w * P.fit.k >= 804 && P.fit.h * P.fit.k >= 1748,
    `park ekranı kaplar, tam sayı ölçek (k ${P.fit.k}, ${P.fit.w}×${P.fit.h})`,
  );
  let F = await funnel();
  {
    const at = await titleAt();
    F = await funnel();
    const k = load.sample().scale('sekans → seçim');
    const lim = scaled(END + 1500, END + 420, k);
    ok(
      at - F.run.cover >= END && at - F.run.cover <= lim,
      `park → Personel Dosyası dokunuşsuz ${Math.round(at - F.run.cover)} ms (≥ ${END}, ≤ ${lim})`,
    );
    const run = await pg.evaluate(() => ({ m: window.__runM, on: window.__machineOn }));
    ok(run.on, 'yıldırım makineyi çalıştırdı (probe.on)');
    ok(
      run.m.length >= 5 && run.m.every((m) => Number.isInteger(m) && m >= P.fit.k && m <= 3 * P.fit.k),
      `koşu ara kareli: ${run.m.length} boy, figür pikseli başına cihaz pikseli [${run.m.join(', ')}] (tam sayı, ${P.fit.k}..${3 * P.fit.k})`,
    );
  }
  ok(!F.run.skip, 'dokunuşsuz: atlama yok');
  ok(
    await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')).seenOpening === true),
    '"gördüm" bayrağı kayıtta',
  );
  await toGame();
  F = await funnel();
  ok(F.run.title > F.run.cover, 'huni: kapak → Personel Dosyası → oyun');
  {
    const k = load.sample().scale('ilk açılış');
    // sabit pay: #boot (ilk açılış en az 5 sn) + sekans (5,85 sn) + perde
    const lim = scaled(30000, 12500, k);
    ok(
      F.run.game != null && F.run.game <= lim,
      `ilk açılış → oyun ${F.run.game} ms (≤ ${lim} ms; 30 sn × yük payı)`,
    );
  }
  console.log('     huni', JSON.stringify(F.run));

  // --- 2) tekrar açılış: kısa; ilk 0,5 sn'de Enter atlamaz; kısa sekanstan sonra kendiliğinden geçer ---
  load.reset();
  await pg.goto(URL);
  // erken basış: sayfa içinde kare kare beklenir, park açılır açılmaz Enter (Playwright gidiş-dönüşü yok)
  await pg.evaluate(() => {
    window.__early = null;
    const w = () => {
      const g = window.__ofis;
      if (!g?.scene.isActive('Cover')) return requestAnimationFrame(w);
      const c = g.scene.getScene('Cover'),
        ms0 = c.probe().ms;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13 }));
      window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13 }));
      requestAnimationFrame(() =>
        requestAnimationFrame(() => (window.__early = { ms0, ms1: c.probe().ms, p: c.probe() })),
      );
    };
    requestAnimationFrame(w);
  });
  await bootTap();
  await waitState('play');
  ok((await probe()).short === true, 'tekrar açılış kısa');
  await watchTitle();
  {
    await pg.waitForFunction(() => window.__early != null, null, { timeout: 10000, polling: 20 });
    const r = await pg.evaluate(() => window.__early);
    if (r.ms1 < 500)
      ok(
        r.p.st === 'play' && r.p.ignored >= 1 && r.p.skips === 0 && !r.p.hint,
        `ilk 0,5 sn'de Enter atlamadı, "Geç ›" henüz yok (${Math.round(r.ms0)} ms'de basıldı, yok sayılan ${r.p.ignored})`,
      );
    else
      console.log(
        `     (erken basış denetimi atlandı: kare ${Math.round(r.ms1)} ms'de işlendi, makine yavaş)`,
      );
  }
  {
    const at = await titleAt();
    F = await funnel();
    const k = load.sample().scale('kısa kapak');
    // kısa sekans ~2,95 sn + 260 ms karartma
    const lim = scaled(SHORT_END + 1500, SHORT_END + 300, k);
    ok(
      at - F.run.cover >= SHORT_END && at - F.run.cover <= lim,
      `kısa açılış: park → Personel Dosyası ${Math.round(at - F.run.cover)} ms (≥ ${SHORT_END}, ≤ ${lim} ms)`,
    );
  }
  await toGame();
  F = await funnel();
  {
    const k = load.sample().scale('tekrar açılış');
    // sabit pay: #boot (~1,25 sn) + kısa sekans
    const lim = scaled(8000, 4800, k);
    ok(
      F.run.game != null && F.run.game <= lim,
      `tekrar açılış → oyun ${F.run.game} ms (≤ ${lim} ms; 8 sn × yük payı)`,
    );
  }
  ok(F.opens === 2, `açılış sayısı ${F.opens}`);

  // --- 3) atlama: ilk açılışta sekans oynarken "Geç ›" belirir; ona dokunuş atlar, sonraki dokunuş + Enter yok
  // sayılır (tek tetik) ---
  load.reset();
  await clean();
  await bootAuto(); // ilk açılış (kayıt temiz): #boot kendiliğinden geçer
  await waitState('play');
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Cover').probe().ms > 800, null, {
    polling: 50,
    timeout: 15000,
  });
  {
    const p = await probe();
    ok(p.hint === true, '"Geç ›" ipucu atlama açılınca görünür');
    if (p.ms < 2500)
      ok(
        p.storm === 0,
        `ilk açılış güneşli broşür parkıyla başlar (${Math.round(p.ms)} ms'de gök ${p.storm})`,
      );
    else console.log(`     (güneş denetimi atlandı: probe ${Math.round(p.ms)} ms'de, makine yavaş)`);
  }
  await watchTitle();
  const tapAt = await pg.evaluate(() => performance.now());
  await pg.mouse.click(402 - 30, 874 - 22); // sağ alttaki "Geç ›"
  await pg.mouse.click(201, 600);
  await pg.mouse.click(60, 200);
  await pg.keyboard.press('Enter');
  {
    const at = await titleAt();
    P = await probe();
    F = await funnel();
    const k = load.sample().scale('atlama');
    const lim = scaled(1500, 420, k);
    ok(
      at - tapAt <= lim,
      `dokunuş sekansı atladı: ${Math.round(at - tapAt)} ms'de Personel Dosyası (≤ ${lim})`,
    );
    ok(at - F.run.cover < END, 'atlama sekansın sonunu beklemedi');
    ok(P.skips === 1 && P.ignored >= 2, `tek tetik: atlama ${P.skips}, yok sayılan ${P.ignored}`);
    ok(F.run.skip === true, 'huni: atlandı');
    ok(
      await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')).seenOpening === true),
      'atlayınca da "gördüm" bayrağı kayıtta',
    );
  }
  await pg.waitForTimeout(600);
  ok(
    await pg.evaluate(() => window.__ofis.scene.isActive('Title') && !window.__ofis.scene.isActive('Cover')),
    'tek geçiş: Title açık, kapak kapandı',
  );
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs));
if (fails.length || errs.length) {
  console.log(`\n${fails.length} başarısız kontrol`);
  process.exit(1);
}
