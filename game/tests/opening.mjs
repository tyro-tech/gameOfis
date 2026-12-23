#!/usr/bin/env node
// Açılış testi v3 (kart FO2 → FO5 rev 2 → FO6 → FO8, Cenk 2026-12-03): #boot (asansör, Y2) → park güneşli broşür hâliyle
// açılır (kart okutma yok) → bulutlar, yağmur → ilk yıldırım makineye → makine çalışır + gökte büyük 09:00 + Pınar kameraya koşar → kendiliğinden Personel
// Dosyası → mesai. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Koşul + üst sınır; sabit süre bütçesi yok. #boot ve toplam bütçe yük payıyla ölçeklenir (game/tests/load-scale.mjs, T19):
// makinenin aşırı yükü (yük ortalaması / çekirdek) [1, 5] çarpan olur; boş makinede 1. Sekans üst sınırları (park →
// Personel Dosyası, atlama) yük ortalamasına değil sayfanın kendi karelerine bakar: duvar süresi = sekans saati + yavaş
// kare fazlası (kare > 100 ms olanların fazlası, sekans saati kare başına en çok 100 ms ilerler); sınır = taban + fazla.
// Yük ortalaması 1 dk gecikmeli: ani yükte çarpan düşük kalır, sınır haksız kırılırdı. Kasıtlı gerileme kanıtı:
// OFIS_INJECT=delay:<ms> | spin:<ms> node game/tests/opening.mjs → KIRMIZI beklenir (cpu:<N> yavaş kare sayılır:
// sekans sınırlarını kırmaz, yalnız toplam bütçeyi zorlar).
// Kabul: her açılış → oyun ≤ 30 sn × yük payı (huni `of_funnel`).
// - FO8 ("ya atlamasın kardeşim önbellekte var ise"): her açılış aynı. #boot en az 5 sn kalır, sonra dokunuşsuz
//   parka geçer (FO4), kayıt / önbellek / tekrar açılış fark etmez
// - asansör (Cenk 2026-12-23, Y2): kat 1'den başlar, geri gitmez, 24'te kapı açılır (≥ 4 sn), kapı ≥ 0,9 sn açık kalır;
//   ilk karede eksik parça yok; altı ekranda üst üste binme yok; hareketi azaltta kayma/sallanma yok; kaynak eş
//   (sync-boot --check)
// - park dokunuşsuz oynar: makine yıldırımla çalışır, koşan Pınar ara kareli büyür (figür pikseli başına tam sayı
//   cihaz pikseli, en az 5 ayrı boy), sekans sonunda (5,85 sn) kendiliğinden Personel Dosyası
// - ilk açılış güneşli parkla başlar (probe().storm 0)
// - test kipinde açılış sesi hiç kurulmaz
// - tekrar açılış (kayıtta seenOpening) da tam sekans: çizelge 0'dan, bulut anına (2,5 sn) kadar gök güneşli
//   (kare kare örnek + tests/opening-repeat-sunny.png), park → Personel Dosyası ≥ 5,85 sn; ilk 0,5 sn'de dokunuş
//   atlamaz, "Geç ›" henüz yok
// - H4 (Cenk: "güneşli park -> yıldırım -> koşma sekansı yok mu"): tekrar açılışta park açılır açılmaz ana iş parçacığı
//   900 ms takılır (yavaş cihazda kapak açılışı; WebKit soğuk açılışta 750 ms ölçüldü). Sekans saati takılmayı yutmaz:
//   güneşli gök ekranda yine ≥ 2 sn (duvar saatiyle ~1,5 sn kalırdı), yıldırım çizilir, koşu gelir
// - sonra "Geç ›" görünür; ona dokunuş / Enter sekansı atlar: tek tetik (sonraki girdiler yok sayılır), huni `skip`
// Geçme şartı: tüm kontroller OK ve "ERR []".
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';
import { bootOverlaps, BOOT_VIEWS } from './boot-layout.mjs';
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
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 60000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(PORT))) {
      clearTimeout(to);
      res();
    }
  });
  server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
});

// yalnız takılma tavanı (durum yoklaması: koşul gelince hemen döner); hız denetimi değil, onlar yük payıyla/kare fazlasıyla
// ayrıca ölçülür. Ağır yükte (kare 1 sn+) 20 sn'lik tavan sekansı bile kesiyordu.
const HANG = 150000;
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
  pg.setDefaultTimeout(HANG);
  pg.setDefaultNavigationTimeout(HANG);
  const injected = await applyInject(ctx, pg);
  if (injected)
    console.log(`     ENJEKSİYON: ${injected} (kasıtlı gerileme; bu koşunun KIRMIZI çıkması beklenir)`);
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  // kare gecikmesi kaydı: sekans saati kare başına en çok STEP_MAX (opening-flow PARK.stepMaxMs) ilerler, geri kalan duvar
  // süresi yavaş kareden gelir. Duvar eşiği bunu da sayar: yükü sayfanın kendi kareleri söyler (yük ortalaması 1 dk gecikmeli
  // ve ani yükü kaçırır; T19'daki yük payı yalnız #boot ve toplam bütçede kalır). Her sayfa yüklemesinde yeniden kurulur.
  await pg.addInitScript(() => {
    window.__lag = []; // [kare anı, kare süresi] yalnız süre > 100 ms olanlar
    let last = null;
    const f = () => {
      const t = performance.now();
      if (last != null && t - last > 100) window.__lag.push([t, t - last]);
      last = t;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
    // asansör kaydı: her kat değişimi, kapının açıldığı ve figürün belirdiği an (DOM değişince hemen, kareden bağımsız)
    const L = (window.__liftLog = {
      floors: [],
      openAt: null,
      openFloor: null,
      inAt: null,
      partsReady: null,
    });
    new MutationObserver(() => {
      const el = document.getElementById('boot');
      if (!el) return;
      const n = +el.dataset.floor;
      if (n && L.floors.at(-1) !== n) L.floors.push(n);
      if (L.openAt === null && el.classList.contains('lift-open')) {
        L.openAt = performance.now();
        L.openFloor = n;
      }
      if (L.inAt === null && el.classList.contains('in')) {
        L.inAt = performance.now();
        L.partsReady = [...el.querySelectorAll('img')].every((i) => i.complete && i.naturalWidth > 0);
      }
    }).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-floor', 'class'],
    });
  });
  /** asansör: kat ilerler ve geri gitmez, kapı 24'te açılır, espri okunacak kadar kalır (`coverAt`: parkın açıldığı an) */
  const checkLift = async (label, coverAt) => {
    const L = await pg.evaluate(() => window.__liftLog);
    ok(
      L.floors[0] <= 7 && L.floors.length >= 5 && L.floors.every((n, i) => !i || n > L.floors[i - 1]),
      `${label}: kat ilerler, geri gitmez (${L.floors.join(' ')})`,
    );
    ok(
      L.openFloor === 24 && L.openAt >= 4000,
      `${label}: kapı 24. katta açılır (kat ${L.openFloor}, ${Math.round(L.openAt)} ms ≥ 4000)`,
    );
    ok(
      coverAt - L.openAt >= 900,
      `${label}: kapı açıkken ${Math.round(coverAt - L.openAt)} ms görünür (≥ 900)`,
    );
    ok(
      L.partsReady === true && L.inAt < L.openAt,
      `${label}: asansör bütün parçaları hazırken belirir (${Math.round(L.inAt)} ms)`,
    );
  };
  const probe = () => pg.evaluate(() => window.__ofis.scene.getScene('Cover').probe());
  const waitState = (st, timeout = HANG) =>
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
    await pg.waitForFunction(() => window.__coverAt != null, null, { timeout: HANG, polling: 50 });
    return pg.evaluate(() => window.__coverAt);
  };
  /** Title → MESAİYE BAŞLA → (prolog/eğitim panelleri "Geç") → mesai */
  const toGame = async () => {
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: HANG });
    await pg.evaluate(() => window.__ofis.scene.getScene('Title').start());
    await pg.waitForFunction(
      () => {
        const g = window.__ofis;
        if (g.scene.isActive('Cut')) g.scene.getScene('Cut').end();
        return g.scene.isActive('Game');
      },
      null,
      { timeout: HANG, polling: 100 },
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
    await pg.waitForFunction(() => window.__titleAt != null, null, { timeout: HANG });
    return pg.evaluate(() => window.__titleAt);
  };
  const STEP_MAX = 100; // systems/opening-flow.ts PARK.stepMaxMs: sekans saatinin kare başına en çok ilerleyişi (ms)
  /** (t0, t1] arasındaki yavaş kare fazlası: duvar süresi = sekans süresi + bu (takılma STALL dahil) */
  const lagOver = (t0, t1) =>
    pg.evaluate(
      ([a, b, m]) => window.__lag.filter(([t]) => t > a && t <= b).reduce((s, [, d]) => s + d - m, 0),
      [t0, t1, STEP_MAX],
    );
  const STALL = 900; // H4: park açılınca ana iş parçacığı takılması (ms)
  const SUN_MIN = 2000; // H4: takılmaya rağmen güneşli gök en az bu kadar görünür (bulut 2,5 sn; adım en çok 100 ms)
  const END = 5850; // art/opening-v3.ts V3_T.end (FO6: güneşli park 2,5 sn → bulutlar → yıldırım makineye → koşu)
  const CLOUD = 2500; // art/opening-v3.ts V3_T.cloud: güneşli broşür parkı bu ana kadar
  /**
   * Koşan Pınar'ın ekrandaki boyları: park dokusunda pembe kulaklığın eni (sanat pikseli), sahne bitene kadar kare
   * kare. Koşu planları ayrı çizilir (2026-12-22), piksel büyütülmez: probe().m hep 0.
   */
  const watchRun = () =>
    pg.evaluate(() => {
      window.__runM = [];
      window.__runScaled = false;
      window.__machineOn = false;
      window.__bolts = 0;
      const w = () => {
        const g = window.__ofis;
        if (!g.scene.isActive('Cover')) return;
        const p = g.scene.getScene('Cover').probe();
        if (p.m) window.__runScaled = true;
        const tex = p.on && g.textures.exists('v3_park') ? g.textures.get('v3_park') : null;
        if (tex) {
          const cv = tex.getSourceImage(),
            [W, H] = [cv.width, cv.height],
            d = tex.getContext().getImageData(0, 0, W, H).data;
          let [x0, x1] = [W, 0];
          for (let i = 0; i < d.length; i += 4) {
            const x = (i / 4) % W;
            if (Math.abs(x - W / 2) > 62 || i / 4 / W > H - 70) continue;
            if (d[i] > 175 && d[i + 2] > 120 && d[i] - d[i + 1] > 62 && d[i + 2] - d[i + 1] > 20) {
              x0 = Math.min(x0, x);
              x1 = Math.max(x1, x);
            }
          }
          if (x1 > x0 && !window.__runM.includes(x1 - x0 + 1)) window.__runM.push(x1 - x0 + 1);
        }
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
      () => !!(document.querySelector('#boot img.nod') && document.querySelector('#boot .floor path.on')),
    ),
    '#boot görünür (asansör + kat göstergesi)',
  );
  {
    const at = await bootAuto(true);
    const k = load.sample().scale('ilk #boot');
    const lim = scaled(BOOT_MIN + 3000, BOOT_MIN + 400, k);
    ok(
      at >= BOOT_MIN && at <= lim,
      `ilk açılış: #boot ${Math.round(at)} ms sonra dokunuşsuz parka geçti (≥ ${BOOT_MIN}, ≤ ${lim})`,
    );
    await checkLift('ilk açılış', at);
  }
  await waitState('play');
  await watchTitle();
  await watchRun();
  // BootScene #boot'u 350 ms sönümden sonra kaldırır (setTimeout); 'play' hemen gelir, yük altında yarış olmasın
  ok(
    await pg
      .waitForFunction(() => !document.getElementById('boot'), null, { timeout: HANG, polling: 50 })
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
    const at = await titleAt();
    F = await funnel();
    // üst sınır: sekans (END) + sabit pay + yavaş karelerin fazlası (duvar = sekans saati + fazla)
    const lag = Math.round(await lagOver(F.run.cover, at));
    const lim = END + 1500 + lag;
    ok(
      at - F.run.cover >= END && at - F.run.cover <= lim,
      `park → Personel Dosyası dokunuşsuz ${Math.round(at - F.run.cover)} ms (≥ ${END}, ≤ ${lim}; yavaş kare fazlası ${lag})`,
    );
    const run = await pg.evaluate(() => ({
      m: window.__runM,
      scaled: window.__runScaled,
      on: window.__machineOn,
      bolts: window.__bolts,
    }));
    ok(run.on, 'yıldırım makineyi çalıştırdı (probe.on)');
    ok(run.bolts >= 1, `yıldırım ekrana çizildi (${run.bolts} kare)`);
    ok(
      !run.scaled && run.m.length >= 4 && Math.max(...run.m) >= 2 * Math.min(...run.m),
      `koşu ayrı çizilmiş planlarla yaklaşır: kulaklık eni [${run.m.join(', ')}] sanat pikseli (≥ 4 boy, ≥ 2 kat; büyütme yok)`,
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
    await checkLift('tekrar açılış', at);
  }
  await waitState('play');
  await watchTitle();
  await watchRun();
  {
    await pg.waitForFunction(() => window.__early != null, null, { timeout: HANG, polling: 20 });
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
    timeout: HANG,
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
    const at = await titleAt();
    F = await funnel();
    const k = load.sample().scale('tekrar sekans'); // yalnız aşağıdaki gök örneği eşiği için
    // takılma (STALL) sekansı yemez, geciktirir: kare fazlasına zaten girer (900 ms'lik tek kare), ayrıca eklenmez
    const lag = Math.round(await lagOver(F.run.cover, at));
    const lim = END + 1500 + lag;
    ok(
      at - F.run.cover >= END && at - F.run.cover <= lim,
      `tekrar açılış: park → Personel Dosyası ${Math.round(at - F.run.cover)} ms (≥ ${END}, ≤ ${lim}; yavaş kare fazlası ${lag}, ${STALL} ms takılma dahil)`,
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
      scaled: window.__runScaled,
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
    ok(
      !run.scaled && run.m.length >= 4 && Math.max(...run.m) >= 2 * Math.min(...run.m),
      `tekrar açılışta koşu planları çizildi (kulaklık eni [${run.m.join(', ')}])`,
    );
  }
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
    timeout: HANG,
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
  // dört girdi (atlama + 3 fazla) tek karede işlensin: oyun döngüsü uyutulur, girdiler sıraya girer, uyandırınca aynı
  // karede sırayla işlenir. Yoksa yükte CDP gidiş-dönüşü Personel Dosyası açıldıktan sonra geç gelen dokunuşu oraya
  // düşürür (Title dokunuşu "başla" sayar; o başka bir davranış, tek tetik sınaması değil).
  await pg.evaluate(() => window.__ofis.loop.sleep());
  await pg.mouse.click(402 - 30, 874 - 22); // sağ alttaki "Geç ›"
  await pg.mouse.click(201, 600);
  await pg.mouse.click(60, 200);
  await pg.keyboard.press('Enter');
  const tapAt = await pg.evaluate(() => {
    window.__ofis.loop.wake();
    return performance.now();
  });
  {
    const at = await titleAt();
    P = await probe();
    F = await funnel();
    const lag = Math.round(await lagOver(tapAt, at));
    const lim = 1500 + lag;
    ok(
      at - tapAt <= lim,
      `dokunuş sekansı atladı: ${Math.round(at - tapAt)} ms'de Personel Dosyası (≤ ${lim}; yavaş kare fazlası ${lag})`,
    );
    // sekans saati (ekranda gösterilen süre) atlama anında bitişe varmamış; duvar saati değil, yavaş makinede duvar END'i aşar
    ok(P.ms < END, `atlama sekansın sonunu beklemedi (sekans saati ${Math.round(P.ms)} ms < ${END})`);
    ok(P.skips === 1 && P.ignored >= 2, `tek tetik: atlama ${P.skips}, yok sayılan ${P.ignored}`);
    ok(F.run.skip === true, 'huni: atlandı');
    ok(
      await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')).seenOpening === true),
      'atlayınca da "gördüm" bayrağı kayıtta',
    );
  }
  // "tek geçiş": Title'a geçtikten sonra kapak geri gelmez; sabit 600 ms yerine 36 kare (rAF sayacı, yükte uzar)
  await pg.evaluate(
    (n) =>
      new Promise((res) => {
        let i = 0;
        const f = () => (++i >= n ? res() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      }),
    36,
  );
  const act = await pg.evaluate(() => window.__ofis.scene.getScenes(true).map((x) => x.sys.settings.key));
  ok(
    act.includes('Title') && !act.includes('Cover'),
    `tek geçiş: Title açık, kapak kapandı (açık sahneler: ${act.join(', ')})`,
  );

  // --- 4) yükleme ekranı tek başına (oyun modülü yok): yerleşim, hareketi azalt, kaynakla eşlik ---
  const still = await b.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' });
  const sp = await still.newPage();
  sp.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  await sp.route('**/assets/index-*.js', (r) => r.abort());
  await sp.goto(URL);
  await sp.waitForSelector('#boot.in', { timeout: HANG });
  await sp.evaluate(() => {
    window.__lift.took = true;
    document.querySelector('#boot small').textContent = 'Toplantı, toplantıya erteleniyor…'; // en uzun satır
    window.__lift.show(1);
  });
  for (const [w, h, sat] of BOOT_VIEWS) {
    await sp.setViewportSize({ width: w, height: h });
    await sp.evaluate((v) => document.documentElement.style.setProperty('--sat', `${v}px`), sat);
    const hit = await bootOverlaps(sp);
    ok(!hit.length, `yükleme ekranı ${w}×${h}: üst üste binme ve taşma yok ${hit.join(', ')}`);
  }
  const calm = await sp.evaluate(() => {
    const css = (q) => getComputedStyle(document.querySelector(q));
    return {
      still: ['.open i', '.nod', '.press', '.floor'].every((q) => css(`#boot ${q}`).animationName === 'none'),
      door: css('#boot .dl').transform === 'none' && css('#boot .dl').transitionProperty === 'opacity',
    };
  });
  ok(calm.still && calm.door, 'hareketi azalt: kayma ve sallanma yok, kapı yumuşak geçişle açılır');
  await still.close();
  const sync = spawnSync('node', [path.join(gameDir, 'tools/sync-boot.mjs'), '--check'], {
    encoding: 'utf8',
  });
  ok(sync.status === 0, `sync-boot --check: ${(sync.stdout || sync.stderr).trim()}`);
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
