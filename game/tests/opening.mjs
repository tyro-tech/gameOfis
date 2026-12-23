#!/usr/bin/env node
// Açılış testi: #boot (asansör, Y2) → kapı 24'te açılır → plaza lobisindeki mod seçimi (`Modes`); araya sahne girmez
// (açılış parkı `Cover` 2026-12-23'te kalktı, Cenk: "loadingten sonra ofis plaza mod seçim ekranı açılsın").
// Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Koşul + üst sınır; sabit süre bütçesi yok. #boot ve toplam bütçe yük payıyla ölçeklenir (game/tests/load-scale.mjs, T19):
// makinenin aşırı yükü (yük ortalaması / çekirdek) [1, 5] çarpan olur; boş makinede 1. Kasıtlı gerileme kanıtı:
// OFIS_INJECT=delay:<ms> | spin:<ms> node game/tests/opening.mjs → KIRMIZI beklenir.
// Kabul: her açılış → oyun ≤ 30 sn × yük payı (huni `of_funnel`).
// - FO8 ("ya atlamasın kardeşim önbellekte var ise"): her açılış aynı. #boot en az 5 sn kalır, sonra dokunuşsuz mod
//   seçimine geçer (FO4), kayıt / önbellek / tekrar açılış fark etmez
// - asansör (Cenk 2026-12-23, Y2): kat 1'den başlar, geri gitmez, 24'te kapı açılır (≥ 4 sn), kapı ≥ 0,9 sn açık kalır;
//   ilk karede eksik parça yok; altı ekranda üst üste binme yok; hareketi azaltta kayma/sallanma yok; kaynak eş
//   (sync-boot --check)
// - geçiş: #boot sönmeye başladığında lobi çizilmiştir (tuvalden okunur: tek renk / siyah kare yok), sonra #boot kalkar;
//   mod seçimi dokunuş beklemeden açık kalır (kendiliğinden mod başlamaz)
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

// yalnız takılma tavanı (durum yoklaması: koşul gelince hemen döner); hız denetimi değil, onlar yük payıyla
// ayrıca ölçülür. Ağır yükte (kare 1 sn+) 20 sn'lik tavan açılışı bile kesiyordu.
const HANG = 150000;
const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const errs = [];
// `cover`: test kipinde yükleme ekranı atlanmaz (BootScene)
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
  pg.setDefaultTimeout(HANG);
  pg.setDefaultNavigationTimeout(HANG);
  const injected = await applyInject(ctx, pg);
  if (injected)
    console.log(`     ENJEKSİYON: ${injected} (kasıtlı gerileme; bu koşunun KIRMIZI çıkması beklenir)`);
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  await pg.addInitScript(() => {
    // asansör kaydı: her kat değişimi, kapının açıldığı ve figürün belirdiği an (DOM değişince hemen, kareden bağımsız)
    const L = (window.__liftLog = {
      floors: [],
      openAt: null,
      openFloor: null,
      inAt: null,
      outAt: null,
      outScenes: null,
      outColors: null,
      outDark: null,
      partsReady: null,
      menuBuilt: null,
    });
    new MutationObserver(() => {
      const el = document.getElementById('boot');
      if (!el) return;
      const n = +el.dataset.floor;
      if (n && L.floors.at(-1) !== n) L.floors.push(n);
      if (L.openAt === null && el.classList.contains('lift-open')) {
        L.openAt = performance.now();
        L.openFloor = n;
        // plaza asansör çıkarken kurulur, kapı açılırken hazır bekler (BootScene.openMenu)
        const m = window.__ofis?.scene;
        L.menuBuilt = !!m?.isPaused('Modes') && m.getScene('Modes').children.length > 0;
      }
      if (L.outAt === null && el.classList.contains('out')) {
        // geçiş anı: #boot bu karede sönmeye başlar; altındaki tuval lobiyi çizmiş olmalı
        L.outAt = performance.now();
        const g = window.__ofis;
        L.outScenes = g.scene.getScenes(true).map((s) => s.sys.settings.key);
        g.renderer.snapshot((img) => {
          const c = document.createElement('canvas');
          c.width = c.height = 48;
          const x = c.getContext('2d');
          x.drawImage(img, 0, 0, 48, 48);
          const d = x.getImageData(0, 0, 48, 48).data,
            seen = new Set();
          let dark = 0;
          for (let i = 0; i < d.length; i += 4) {
            seen.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4));
            if (d[i] + d[i + 1] + d[i + 2] < 60) dark++;
          }
          L.outColors = seen.size;
          L.outDark = dark / (48 * 48);
        });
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
  /** asansör: kat ilerler ve geri gitmez, kapı 24'te açılır, espri okunacak kadar kalır (`menuAt`: mod seçiminin açıldığı an) */
  const checkLift = async (label, menuAt) => {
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
      menuAt - L.openAt >= 900,
      `${label}: kapı açıkken ${Math.round(menuAt - L.openAt)} ms görünür (≥ 900)`,
    );
    ok(L.menuBuilt === true, `${label}: kapı açılırken plaza kurulu, bekliyor`);
    ok(
      L.partsReady === true && L.inAt < L.openAt,
      `${label}: asansör bütün parçaları hazırken belirir (${Math.round(L.inAt)} ms)`,
    );
  };
  const funnel = () => pg.evaluate(() => window.__funnel());
  const load = createLoadProbe();
  const BOOT_MIN = 5000; // platform/boot-progress.ts BOOT_MIN_MS
  /** her açılış: #boot en az 5 sn kalır, sonra dokunuşsuz mod seçimi (kart FO4, FO8). Döner: açıldığı an (sayfa saati) */
  const bootAuto = async (label) => {
    await pg.evaluate(() => {
      window.__menuAt = null;
      const w = () =>
        window.__ofis?.scene.isActive('Modes')
          ? (window.__menuAt = performance.now())
          : requestAnimationFrame(w);
      requestAnimationFrame(w);
    });
    await pg.waitForFunction(() => performance.now() > 3000, null, { polling: 100 });
    ok(
      await pg.evaluate(() => !!document.getElementById('boot') && !window.__ofis?.scene.isActive('Modes')),
      `${label}: #boot 3. sn'de hâlâ yükleniyor (en az 5 sn, dokunuş beklemez)`,
    );
    // plaza #boot'un altında hazır bekler: yükleme ekranına dokunuş ve Enter (BAŞLA'nın yeri) onu tetiklemez; aşağıda
    // `opening` mod seçiminin açık kaldığını ve akış izini denetler
    await pg.mouse.click(201, 820);
    await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__menuAt != null, null, { timeout: HANG, polling: 50 });
    return pg.evaluate(() => window.__menuAt);
  };
  /** #boot → mod seçimi: süre, asansör, geçiş karesi, akış izi */
  const opening = async (label) => {
    const at = await bootAuto(label);
    const lim = scaled(BOOT_MIN + 3000, BOOT_MIN + 400, load.sample().scale(`${label} #boot`));
    ok(
      at >= BOOT_MIN && at <= lim,
      `${label}: #boot ${Math.round(at)} ms sonra dokunuşsuz mod seçimine geçti (≥ ${BOOT_MIN}, ≤ ${lim})`,
    );
    await checkLift(label, at);
    // #boot 350 ms sönümden sonra kalkar (setTimeout)
    ok(
      await pg
        .waitForFunction(
          () => !document.getElementById('boot') && window.__liftLog.outColors !== null,
          null,
          { timeout: HANG, polling: 50 },
        )
        .then(() => true)
        .catch(() => false),
      `${label}: #boot sönüp kalkar`,
    );
    const L = await pg.evaluate(() => window.__liftLog);
    ok(
      L.outScenes.includes('Modes') && L.outColors >= 24 && L.outDark < 0.5,
      `${label}: #boot sönerken altında lobi çizili, boş/siyah kare yok (${L.outScenes.join(', ')}; ${L.outColors} renk, koyu %${Math.round(L.outDark * 100)})`,
    );
    // mod seçimi kendiliğinden bir yere geçmez: 36 kare (rAF sayacı, yükte uzar)
    await pg.evaluate(
      (n) =>
        new Promise((res) => {
          let i = 0;
          const f = () => (++i >= n ? res() : requestAnimationFrame(f));
          requestAnimationFrame(f);
        }),
      36,
    );
    const r = await pg.evaluate(() => ({
      act: window.__ofis.scene.getScenes(true).map((x) => x.sys.settings.key),
      cover: !!window.__ofis.scene.getScene('Cover'),
      trace: window.__flow.trace,
    }));
    ok(
      r.act.includes('Modes') && !r.act.includes('Boot') && !r.cover,
      `${label}: mod seçimi açık kalır, Cover sahnesi yok (açık sahneler: ${r.act.join(', ')})`,
    );
    ok(
      r.trace.join(' · ') === 'boot:bootDone>menu · start:Modes',
      `${label}: akış izi Boot → Modes, arada sahne yok (${r.trace.join(' · ')})`,
    );
  };
  /** mod seçimi → Survivor → Personel Dosyası → MESAİYE BAŞLA → (varsa ara sahne "Geç") → mesai */
  const toGame = async () => {
    await pg.evaluate(() =>
      window.__flow.send(window.__ofis.scene.getScene('Modes'), { type: 'menu', mode: 'survivor' }),
    );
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
  /** açılış → oyun süresi ve huni adımları */
  const reach = async (label) => {
    const F = await funnel();
    // sabit pay: #boot (her açılış en az 5 sn) + geçiş
    const lim = scaled(30000, 6500, load.sample().scale(label));
    ok(
      F.run.game != null && F.run.game <= lim,
      `${label} → oyun ${F.run.game} ms (≤ ${lim} ms; 30 sn × yük payı)`,
    );
    ok(
      F.run.menu >= BOOT_MIN && F.run.title >= F.run.menu && F.run.game >= F.run.title && !F.run.cover,
      `${label} hunisi: mod seçimi → Personel Dosyası → oyun (${JSON.stringify(F.run)})`,
    );
    return F;
  };

  // --- 1) ilk açılış: #boot → mod seçimi → mesai ---
  load.reset();
  await clean();
  ok(
    await pg.evaluate(
      () => !!(document.querySelector('#boot img.nod') && document.querySelector('#boot .floor path.on')),
    ),
    '#boot görünür (asansör + kat göstergesi)',
  );
  await opening('ilk açılış');
  await toGame();
  await reach('ilk açılış');
  ok(
    await pg.evaluate(() => {
      const tr = window.__flow.trace;
      return tr.includes('start:Game') && !tr.some((x) => x.includes('!'));
    }),
    'akış izinde geçersiz olay yok, mesai açıldı',
  );

  // --- 2) tekrar açılış (kart FO8): kayıt ve önbellek dolu, süre ve sıra birebir aynı ---
  load.reset();
  await pg.goto(URL);
  await opening('tekrar açılış');
  await toGame();
  const F = await reach('tekrar açılış');
  ok(F.opens === 2, `açılış sayısı ${F.opens}`);

  // --- 3) eski kayıt: açılış parkı döneminden kalan alanlar (seenOpening, huni cover/skip) açılışı bozmaz ---
  load.reset();
  await pg.evaluate(() => {
    const sv = JSON.parse(localStorage.getItem('of_save_phaser_v1'));
    sv.seenOpening = true;
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    localStorage.setItem(
      'of_funnel',
      JSON.stringify({ opens: 7, runs: [{ cover: 5100, touch: 5600, skip: true, title: 6400, game: 9000 }] }),
    );
  });
  await pg.goto(URL);
  await opening('eski kayıt');
  ok((await funnel()).opens === 8, 'eski kayıt: huni kaldığı yerden sayar');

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
