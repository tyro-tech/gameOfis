#!/usr/bin/env node
// Açılış testi v3 (kart FO2 → FO5 rev 2 → FO6 → FO8, Cenk 2026-12-03): #boot (boyalı kapak) → park güneşli broşür hâliyle
// açılır (kart okutma yok) → bulutlar, yağmur → ilk yıldırım makineye → makine çalışır + gökte büyük 09:00 + Pınar kameraya koşar → park
// son karede kalır, plaza ana menüsü (T6: BAŞLA / AYARLAR / ÇIKIŞ; kendiliğinden geçiş yok) → BAŞLA → Personel Dosyası → mesai. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Koşul + üst sınır; sabit süre bütçesi yok. Süre eşikleri yük payıyla ölçeklenir (game/tests/load-scale.mjs, T19):
// makinenin aşırı yükü (yük ortalaması / çekirdek) [1, 5] çarpan olur; boş makinede 1. Kasıtlı gerileme kanıtı:
// OFIS_INJECT=delay:<ms> | spin:<ms> | cpu:<N> node game/tests/opening.mjs → KIRMIZI beklenir.
// Kabul: her açılış → oyun ≤ 30 sn × yük payı (huni `of_funnel`).
// - FO8 ("ya atlamasın kardeşim önbellekte var ise"): her açılış aynı. #boot en az 5 sn kalır, sonra dokunuşsuz
//   parka geçer (FO4), kayıt / önbellek / tekrar açılış fark etmez
// - park dokunuşsuz oynar: makine yıldırımla çalışır, koşan Pınar ara kareli büyür (figür pikseli başına tam sayı
//   cihaz pikseli, en az 5 ayrı boy), sekans sonunda (5,85 sn) menü belirir, Personel Dosyası'na kendiliğinden geçmez
// - ilk açılış güneşli parkla başlar (probe().storm 0)
// - test kipinde açılış sesi hiç kurulmaz
// - tekrar açılış (kayıtta seenOpening) da tam sekans: çizelge 0'dan, bulut anına (2,5 sn) kadar gök güneşli
//   (kare kare örnek + tests/opening-repeat-sunny.png), park → Personel Dosyası ≥ 5,85 sn; ilk 0,5 sn'de dokunuş
//   atlamaz, "Geç ›" henüz yok
// - H4 (Cenk: "güneşli park -> yıldırım -> koşma sekansı yok mu"): tekrar açılışta park açılır açılmaz ana iş parçacığı
//   900 ms takılır (yavaş cihazda kapak açılışı; WebKit soğuk açılışta 750 ms ölçüldü). Sekans saati takılmayı yutmaz:
//   güneşli gök ekranda yine ≥ 2 sn (duvar saatiyle ~1,5 sn kalırdı), yıldırım çizilir, koşu gelir
// - sonra "Geç ›" görünür; ona dokunuş / Enter sekansı atlar (menüye): tek tetik (sonraki girdiler yok sayılır), huni `skip`
// - T6 menü: "Geç ›" kalkar, düğmeler safe-area içinde ≥ 44; AYARLAR paneli açar, Esc kapatır; ÇIKIŞ tarayıcıda
//   (pencere kapanmaz) veda kartı, kayıt yazılır, dokunuş menüye döndürür; BAŞLA (dokunuş ya da Enter) → Personel Dosyası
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
// F5F: mod menüsü veride açık; açılış testi Personel Dosyası yolunu ölçer (mod ekranı: modes.mjs)
const URL = `http://localhost:${PORT}/?test&cover&modes=0`;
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
  const BOOT_MIN = 5000; // platform/boot-progress.ts BOOT_MIN_MS
  /** her açılış: #boot en az 5 sn kalır, sonra dokunuşsuz parka geçer (kart FO4, FO8). Döner: parkın açıldığı an (sayfa saati) */
  const bootAuto = async (checkWait = false, label = 'ilk açılış') => {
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
        await pg.evaluate(() => !!document.getElementById('boot') && !window.__ofis?.scene.isActive('Cover')),
        `${label}: #boot 3. sn'de hâlâ yükleniyor (en az 5 sn, dokunuş beklemez)`,
      );
    }
    await pg.waitForFunction(() => window.__coverAt != null, null, { timeout: 30000, polling: 50 });
    return pg.evaluate(() => window.__coverAt);
  };
  /** T6: plaza menüsünün belirdiği an (sayfa saati, kare kare) */
  const watchMenu = () =>
    pg.evaluate(() => {
      window.__menuAt = null;
      const w = () => {
        const g = window.__ofis;
        if (g.scene.isActive('Cover') && g.scene.getScene('Cover').probe().menu)
          window.__menuAt = performance.now();
        else requestAnimationFrame(w);
      };
      requestAnimationFrame(w);
    });
  const menuAt = async () => {
    await pg.waitForFunction(() => window.__menuAt != null, null, { timeout: 20000 });
    return pg.evaluate(() => window.__menuAt);
  };
  /** menü düğmesine gerçek dokunuş (probe'daki CSS kutusunun ortası); açılış kilidi (300 ms) geçince */
  const tapMenu = async (k) => {
    await pg.waitForTimeout(450);
    const r = (await probe()).buttons[k];
    await pg.mouse.click(r.x + r.w / 2, r.y + r.h / 2);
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
  const STALL = 900; // H4: park açılınca ana iş parçacığı takılması (ms)
  const SUN_MIN = 2000; // H4: takılmaya rağmen güneşli gök en az bu kadar görünür (bulut 2,5 sn; adım en çok 100 ms)
  const END = 5850; // art/opening-v3.ts V3_T.end (FO6: güneşli park 2,5 sn → bulutlar → yıldırım makineye → koşu)
  const CLOUD = 2500; // art/opening-v3.ts V3_T.cloud: güneşli broşür parkı bu ana kadar
  /** koşan Pınar'ın ekrandaki boyları (probe().m), sahne bitene kadar kare kare toplanır */
  const watchRun = () =>
    pg.evaluate(() => {
      window.__runM = [];
      window.__machineOn = false;
      window.__bolts = 0;
      const w = () => {
        const g = window.__ofis;
        if (!g.scene.isActive('Cover')) return;
        const p = g.scene.getScene('Cover').probe();
        if (p.m && !window.__runM.includes(p.m)) window.__runM.push(p.m);
        if (p.on) window.__machineOn = true;
        window.__bolts = p.bolts;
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
    const lim = scaled(BOOT_MIN + 3000, BOOT_MIN + 400, k);
    ok(
      at >= BOOT_MIN && at <= lim,
      `ilk açılış: #boot ${Math.round(at)} ms sonra dokunuşsuz parka geçti (≥ ${BOOT_MIN}, ≤ ${lim})`,
    );
  }
  await waitState('play');
  await watchMenu();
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
  ok(P.audio === false, 'test kipinde açılış sesi kurulmadı');
  ok(
    Number.isInteger(P.fit.k) && P.fit.w * P.fit.k >= 804 && P.fit.h * P.fit.k >= 1748,
    `park ekranı kaplar, tam sayı ölçek (k ${P.fit.k}, ${P.fit.w}×${P.fit.h})`,
  );
  let F = await funnel();
  {
    const at = await menuAt();
    F = await funnel();
    const k = load.sample().scale('sekans → menü');
    const lim = scaled(END + 1500, END + 420, k);
    ok(
      at - F.run.cover >= END && at - F.run.cover <= lim,
      `park → plaza menüsü dokunuşsuz ${Math.round(at - F.run.cover)} ms (≥ ${END}, ≤ ${lim})`,
    );
    const run = await pg.evaluate(() => ({
      m: window.__runM,
      on: window.__machineOn,
      bolts: window.__bolts,
    }));
    ok(run.on, 'yıldırım makineyi çalıştırdı (probe.on)');
    ok(run.bolts >= 1, `yıldırım ekrana çizildi (${run.bolts} kare)`);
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
  {
    // T6: kendiliğinden geçiş yok; menü görünür, "Geç ›" kalktı, park son karede (yağmur sürer)
    await pg.waitForTimeout(1500);
    const p = await probe();
    const onCover = await pg.evaluate(
      () => window.__ofis.scene.isActive('Cover') && !window.__ofis.scene.isActive('Title'),
    );
    ok(onCover && p.st === 'menu' && p.menu, `sekans bitti, 1,5 sn sonra hâlâ plaza menüsü (st ${p.st})`);
    ok(!p.hint && !p.sndHint, '"Geç ›" ve "Dokun: ses" menüde yok');
    const B = p.buttons,
      keys = ['start', 'settings', 'quit'];
    ok(
      B && keys.every((id) => B[id].h >= 44 && B[id].y >= 0 && B[id].y + B[id].h <= 874 && B[id].x >= 0),
      `üç düğme ekranda, dokunma ≥ 44 (${keys.map((id) => B?.[id] && Math.round(B[id].h)).join('/')})`,
    );
    ok(
      B && B.start.y < B.settings.y && B.settings.y < B.quit.y && B.start.y >= 874 * 0.6,
      `dikey yığın, alt kısımda: BAŞLA ${Math.round(B?.start.y)} < AYARLAR < ÇIKIŞ`,
    );
  }
  await watchTitle();
  await tapMenu('start');
  await titleAt();
  ok(true, 'BAŞLA (dokunuş) → Personel Dosyası');
  await toGame();
  F = await funnel();
  ok(F.run.title > F.run.cover, 'huni: kapak → Personel Dosyası → oyun');
  {
    // akış yönetmeni (ADR 0016 §1): sahne sırası tek yerden, bugünkü akışla aynı (ilk gün: prolog/eğitim → mesai)
    const tr = await pg.evaluate(() => window.__flow?.trace ?? []);
    const want = [
      'boot:bootDone>cover',
      'start:Cover',
      'cover:coverDone>menu',
      'start:Title',
      'menu:pickMode>prep',
    ];
    ok(
      want.every((x, i) => tr.indexOf(x) >= 0 && (i === 0 || tr.indexOf(x) > tr.indexOf(want[i - 1]))) &&
        tr.includes('start:Game') &&
        !tr.some((x) => x.includes('!')),
      `akış izi: Boot → Kapak → Title → sabah → mesai, geçersiz olay yok (${tr.join(' · ')})`,
    );
  }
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

  // --- 2) tekrar açılış (kart FO8): kayıtta "gördüm" var ama sekans birebir aynı: #boot ≥ 5 sn kendiliğinden, park
  // 0'dan güneşli, bulut, yıldırım, 09:00, koşu; ilk 0,5 sn'de Enter atlamaz ---
  load.reset();
  await pg.goto(URL);
  // erken basış + gök örnekleri: sayfa içinde kare kare (Playwright gidiş-dönüşü yok). Park açılır açılmaz Enter;
  // sonra her karede çizelge (tl) ve gök (storm) kaydı; ~1,4 sn'de (güneşli broşür) ekran görüntüsü için işaret
  await pg.evaluate((STALL) => {
    window.__early = null;
    window.__sky = [];
    const w = () => {
      const g = window.__ofis;
      if (!g?.scene.isActive('Cover')) return requestAnimationFrame(w);
      const c = g.scene.getScene('Cover'),
        ms0 = c.probe().ms;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13 }));
      window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13 }));
      // H4: park açılır açılmaz ana iş parçacığı takılır (yavaş cihazda ilk kareler)
      for (const end = performance.now() + STALL; performance.now() < end;);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => (window.__early = { ms0, ms1: c.probe().ms, p: c.probe() })),
      );
      const sky = () => {
        if (!g.scene.isActive('Cover')) return;
        const p = c.probe();
        window.__sky.push([Math.round(p.tl), p.storm, performance.now()]);
        requestAnimationFrame(sky);
      };
      requestAnimationFrame(sky);
    };
    requestAnimationFrame(w);
  }, STALL);
  {
    const at = await bootAuto(true, 'tekrar açılış');
    const k = load.sample().scale('tekrar #boot');
    const lim = scaled(BOOT_MIN + 3000, BOOT_MIN + 400, k);
    ok(
      at >= BOOT_MIN && at <= lim,
      `tekrar açılış: #boot ${Math.round(at)} ms sonra dokunuşsuz parka geçti (≥ ${BOOT_MIN}, ≤ ${lim}; ilk açılışla aynı)`,
    );
  }
  await waitState('play');
  await watchMenu();
  await watchRun();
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
  // güneşli broşür karesi: çizelge 1,4 sn'yi geçince ekran görüntüsü (bulut 2,5 sn'de; yavaş makinede geç kalırsa atlanır)
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Cover').probe().tl >= 1400, null, {
    polling: 20,
    timeout: 15000,
  });
  {
    const p = await probe();
    if (p.tl < CLOUD) {
      await pg.screenshot({ path: path.join(here, 'opening-repeat-sunny.png') });
      console.log(
        `     ikinci açılış güneşli kare: tests/opening-repeat-sunny.png (çizelge ${Math.round(p.tl)} ms, gök ${p.storm})`,
      );
    }
  }
  {
    const at = await menuAt();
    F = await funnel();
    const k = load.sample().scale('tekrar sekans');
    // takılma (STALL) sekansı yemez, geciktirir: üst sınıra eklenir
    const lim = scaled(END + 1500, END + 420, k) + STALL;
    ok(
      at - F.run.cover >= END && at - F.run.cover <= lim,
      `tekrar açılış: park → plaza menüsü ${Math.round(at - F.run.cover)} ms (≥ ${END}, ≤ ${lim}; ${STALL} ms takılma dahil)`,
    );
    const sky = await pg.evaluate(() => window.__sky);
    const sunny = sky.filter(([tl]) => tl < CLOUD);
    // ilk örnek ilk rAF'ta: yüklü makinede geç gelir (yük 4,6 → 650–1250 ms). Eşik yükle ölçeklenir, 2900'ün (eski kısa
    // açılış) altında kalır: gerilemeyi yine yakalar
    const skyLim = Math.min(2000, scaled(500, 0, k));
    ok(
      sky.length > 0 && sky[0][0] < skyLim,
      `tekrar açılış çizelgesi baştan başlar (ilk kare ${sky[0]?.[0]} ms < ${skyLim}; kısa açılış 2900'den başlardı)`,
    );
    ok(
      sunny.length >= 3 && sunny.every(([, st]) => st === 0) && sunny.at(-1)[0] >= 2000,
      `tekrar açılışta güneşli park görünür: ${sunny.length} kare, çizelge ${sunny[0]?.[0]}..${sunny.at(-1)?.[0]} ms, gök hep 0`,
    );
    ok(
      sky.some(([tl, st]) => tl >= CLOUD && st > 0),
      'tekrar açılışta bulutlar ve fırtına da geldi',
    );
    const run = await pg.evaluate(() => ({
      m: window.__runM,
      on: window.__machineOn,
      bolts: window.__bolts,
    }));
    ok(run.on, 'tekrar açılışta yıldırım makineyi çalıştırdı');
    // H4: takılmadan sonra güneşli gök ekranda kalma süresi (sayfa saati, kare kare)
    const firstStorm = sky.find(([, st]) => st > 0);
    const sunWall = firstStorm && sky.length ? Math.round(firstStorm[2] - sky[0][2]) : 0;
    ok(
      sunWall >= SUN_MIN,
      `tekrar açılış, ${STALL} ms takılmaya rağmen güneşli park ekranda ${sunWall} ms (≥ ${SUN_MIN}; duvar saatiyle ~${2500 - STALL})`,
    );
    ok(run.bolts >= 1, `tekrar açılışta takılmaya rağmen yıldırım çizildi (${run.bolts} kare)`);
    ok(run.m.length >= 5, `tekrar açılışta koşu ara kareli (${run.m.length} boy)`);
  }
  // T6: klavye: Enter = BAŞLA (birincil düğme)
  await watchTitle();
  await pg.waitForTimeout(450);
  await pg.keyboard.press('Enter');
  await titleAt();
  ok(true, 'BAŞLA (Enter) → Personel Dosyası');
  await toGame();
  F = await funnel();
  {
    const k = load.sample().scale('tekrar açılış');
    // sabit pay ilk açılışla aynı: #boot (en az 5 sn) + tam sekans (5,85 sn) + perde
    const lim = scaled(30000, 12500, k);
    ok(
      F.run.game != null && F.run.game <= lim,
      `tekrar açılış → oyun ${F.run.game} ms (≤ ${lim} ms; ilk açılışla aynı pay)`,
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
  await watchMenu();
  const tapAt = await pg.evaluate(() => performance.now());
  await pg.mouse.click(402 - 30, 874 - 22); // sağ alttaki "Geç ›"
  // sonraki dokunuşlar düğmelerin dışında (yığın alt kısımda, x 85–317): yok sayılır
  await pg.mouse.click(201, 600);
  await pg.mouse.click(60, 200);
  {
    const at = await menuAt();
    await pg.waitForTimeout(200);
    P = await probe();
    F = await funnel();
    const k = load.sample().scale('atlama');
    const lim = scaled(1500, 420, k);
    ok(at - tapAt <= lim, `dokunuş sekansı atladı: ${Math.round(at - tapAt)} ms'de plaza menüsü (≤ ${lim})`);
    ok(at - F.run.cover < END, 'atlama sekansın sonunu beklemedi');
    ok(P.skips === 1 && P.ignored >= 2, `tek tetik: atlama ${P.skips}, yok sayılan ${P.ignored}`);
    ok(!P.hint && P.tl >= END, `atlanınca "Geç ›" kalktı, çizelge son karede (${Math.round(P.tl)} ms)`);
    ok(F.run.skip === true, 'huni: atlandı');
    ok(
      await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')).seenOpening === true),
      'atlayınca da "gördüm" bayrağı kayıtta',
    );
    ok(
      await pg.evaluate(
        () => window.__ofis.scene.isActive('Cover') && !window.__ofis.scene.isActive('Title'),
      ),
      "atlama Personel Dosyası'na geçirmedi",
    );
  }
  // T6 AYARLAR: panel açılır, Esc kapatır, menü yerinde
  await tapMenu('settings');
  await pg.waitForTimeout(300);
  ok((await probe()).settings === true, 'AYARLAR → ayarlar paneli açık');
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(300);
  {
    const p = await probe();
    ok(!p.settings && p.menu, 'Esc paneli kapattı, menü yerinde');
  }
  // T6 ÇIKIŞ: tarayıcı (Playwright sekmesi betikle açılmadı) pencereyi kapatmaz → veda kartı; kayıt yazılır
  await pg.evaluate(() => localStorage.removeItem('of_save_phaser_v1'));
  await tapMenu('quit');
  await pg.waitForTimeout(300);
  {
    const p = await probe();
    ok(p.farewell === true && p.quit === 'farewell', `ÇIKIŞ → veda kartı (quit ${p.quit})`);
    ok(
      await pg.evaluate(
        () => JSON.parse(localStorage.getItem('of_save_phaser_v1') ?? 'null')?.seenOpening === true,
      ),
      'ÇIKIŞ öncesi kayıt yazıldı',
    );
  }
  await pg.waitForTimeout(400);
  await pg.mouse.click(201, 300);
  await pg.waitForTimeout(300);
  {
    const p = await probe();
    ok(!p.farewell && p.menu && p.st === 'menu', 'veda kartına dokunuş menüye döndürdü');
  }
  await watchTitle();
  await tapMenu('start');
  await titleAt();
  await pg.waitForTimeout(600);
  ok(
    await pg.evaluate(() => window.__ofis.scene.isActive('Title') && !window.__ofis.scene.isActive('Cover')),
    'BAŞLA → tek geçiş: Title açık, kapak kapandı',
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
process.exit(0); // vite preview torunu (Linux/CI) tutamağı açık bırakır; çıkış açık olmazsa süreç asılı kalır
