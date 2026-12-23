#!/usr/bin/env node
// Ara konuşma testi (T17, QA docs/qa/2026-12-02-dialog-bugs.md B1–B7). Önce: npm run game:build. Sessiz (?test,
// --mute-audio, of_mute=1). Gerçek akış (manual yok: ara sahneler ve diyalog seçimi açık); ara sahne kendi saatiyle
// (`CutScene.update(0, ms)`, sanal `clk`) tek evaluate içinde sürülür, duvar saatine ve fps'e güvenilmez. Murat'ın
// yürüyüşü ve balonları `manual: true` + `step(1/30)` ile. Bekleme: koşul + üst sınır, sabit süre bütçesi yok.
// - B1: Lafı kes anlatıcı panelinde görünmez ve basılamaz; açılış panelinde satır yazılırken çalışır
// - B2: ara sahneden önce basılı kalan parmak kalkınca yazı atlamaz, A/B seçilmez; düğmede başlayan dokunuş çalışır
// - B3: Murat'ın hitabı okuma süresi kadar kalır, fısıltı sonra gelir
// - B4: Murat kaçan kahramana da IN_MAX içinde varır; 10:30 sahnesi Murat ekrana girmeden açılmaz; Lafı kes bu ziyareti
//   çaysız yapar, sonraki ziyareti iptal eder
// - B5: olay + bekleyen terfi aynı adımda: terfi kartı ara sahnenin ve boss giriş kartının arkasında açılmaz, sonra açılır
// - B6: boss giriş kartı okuma normu kadar açık kalır (eski 3,8 sn)
// - D1: ara sahne ekranın her yerine dokununca ilerler, çift dokunuş tek ilerleme; boss kartını önceden basılı parmak
//   kapatmaz, kartta başlayan dokunuş kapatır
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
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 30000);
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
// yük altında (paralel check) sayfa ve sahne geçişleri yavaşlayabilir: tavanlar cömert, bekleme koşullu
// T29: sabit 90 sn tavan load 40-53'te yetmedi; tavanlar yük çarpanıyla ölçeklenir (load-scale.mjs). Boş makinede
// çarpan 1 → ara sahne beklemesi 30 sn (gerçekte <1 sn), kasıtlı gecikme kırmızı verir; yükte ×5'e kadar gevşer.
const loadProbe = createLoadProbe(() => {}).sample();
const T_NAV = 120000,
  T_WAIT = 90000,
  CUT_BASE = 30000,
  CUT_FIXED = 2000;
/** ara sahne açılana kadar koşul beklemesi; tavan her çağrıda güncel yüke göre */
const cutTimeout = () => scaled(CUT_BASE, CUT_FIXED, loadProbe.sample().scale('ara sahne'));
const b = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
try {
  const pg = await b.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
  await applyInject(pg.context(), pg); // OFIS_INJECT=cpu:10 → yük benzetimi (kanıt: yükte kırmızı olan test)
  pg.setDefaultNavigationTimeout(T_NAV);
  pg.setDefaultTimeout(T_WAIT);
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });

  const fresh = async () => {
    await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
    await pg.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
    });
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
  };
  /** gerçek mesai (ara sahneler açık) ya da headless (manual) */
  const start = async (manual = false) => {
    await pg.evaluate(
      (manual) =>
        window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 42, manual }),
      manual,
    );
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'));
    if (!manual) await pg.waitForFunction(() => window.__ofis.scene.getScene('Game').rt > 0.5);
  };
  /** saati olayın hemen öncesine al; aradaki olaylar çalışmadan düşer (bir adımda hepsi birden açılmasın) */
  const jump = (t) =>
    pg.evaluate((t) => {
      const G = window.__ofis.scene.getScene('Game');
      [...G.timeline.due(t - 0.05)]; // üreteç: tüketilmezse olaylar düşmez (H3)
      G.t = t;
    }, t);
  const cutOpen = () =>
    pg.waitForFunction(() => window.__ofis.scene.isActive('Cut'), null, { timeout: cutTimeout() });
  /** n oyun karesi geçsin (girdi işlendi; yükte sabit bekleme yetmez) */
  const frames = async (n) => {
    const f0 = await pg.evaluate(() => window.__ofis.loop.frame);
    await pg.waitForFunction((f) => window.__ofis.loop.frame >= f, f0 + n);
  };
  /**
   * Ara sahnenin saatini (`Cut.clk`) gerçek karelerden ayır: sahne saati yalnız testin `C.update(0, ms)` adımlarıyla
   * ilerler. Yoksa yükte gerçek kareler (ve her CDP gidiş-dönüşü) cevap penceresini (3,5 sn + coyote) test araya girmeden
   * tüketir: "B üstünde başlayan dokunuş B seçti" yerine süre dolar (Dinle/none). Girdi olayları (pointerdown/up) kare
   * döngüsünden bağımsız işlenir, korumalar (`TapGuard`) aynı sanal saati okur.
   */
  const freezeCut = () =>
    pg.evaluate(() => {
      window.__ofis.scene.getScene('Cut').sys.sceneUpdate = () => {};
    });
  const save = () => pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1') || '{}'));

  // --- 1) B1 + B4 sırası: Murat önce görünür, sonra sahne; Lafı kes anlatıcı panelinde yok ---
  await fresh();
  await start();
  await jump(149.9);
  await cutOpen();
  let r = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    // dünya ara sahne açılırken dondu: sahne açıldığı andaki durum
    return { npcs: G.npcs.length, onScr: G.npcs.some((n) => G.onScreen(n)), cue: G.npcs.some((n) => n.cue) };
  });
  ok(r.npcs === 1 && r.onScr && r.cue, `10:30 sahnesi Murat ekrana girince açıldı (${JSON.stringify(r)})`);
  r = await pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut'),
      step = (n, ms = 16) => {
        for (let k = 0; k < n; k++) C.update(0, ms);
      };
    const o = { at: C.chc?.at, i0: C.i };
    step(40); // 640 ms: eski 300 ms eşiği geçti, anlatıcı paneli yazılıyor
    o.typing0 = C.typing;
    o.cutVis0 = !!C.chc.ui.cut.getData('on');
    C.choose('cut'); // düğmenin ve K tuşunun yaptığı çağrı
    o.hold0 = C.chc.hold != null;
    // açılış paneline ilerle: her anlatıcı panelinde yazarken bak, yazıyı tamamla, Devam
    const look = () => {
      if (C.chc.ui.cut.getData('on')) o.cutOnNarr = true;
    };
    let g = 0;
    while (C.i < C.chc.at && g++ < 20) {
      for (let k = 0; k < 30 && C.typing; k++) (step(1), look());
      if (C.typing) C.next();
      step(1);
      look();
      C.next();
    }
    o.iOpen = C.i;
    step(22); // 352 ms: açılış satırı yazılıyor, Lafı kes açık
    o.typingOpen = C.typing;
    o.cutVisOpen = !!C.chc.ui.cut.getData('on');
    C.choose('cut');
    o.holdOpen = C.chc.hold != null;
    step(20); // cutHoldMs 200 → sonuç
    o.done = C.chc.clock.done;
    return o;
  });
  ok(
    r.typing0 && !r.cutVis0 && !r.hold0,
    `B1: anlatıcı panelinde Lafı kes görünmez ve basılamaz (${JSON.stringify({ i: r.i0, at: r.at, vis: r.cutVis0, hold: r.hold0 })})`,
  );
  ok(!r.cutOnNarr, 'B1: açılıştan önceki hiçbir panelde Lafı kes belirmedi');
  ok(
    r.iOpen === r.at && r.typingOpen && r.cutVisOpen && r.holdOpen && r.done === 'cut',
    `B1: açılış panelinde satır yazılırken Lafı kes çalışır (${JSON.stringify(r)})`,
  );
  let sv = await save();
  ok(
    sv.secim?.murat === 'cut' && sv.secim?.muratAt === 0,
    `B4: Lafı kes ziyaret öncesi sayıyla kaydedildi (${JSON.stringify(sv.secim)})`,
  );
  r = await pg.evaluate(() =>
    window.__ofis.scene.getScene('Game').npcs.map((n) => ({ dry: !!n.dry, st: n.st })),
  );
  ok(r.length === 1 && r[0].dry, `B4: yoldaki Murat bu ziyarette çaysız (${JSON.stringify(r)})`);
  // sahneyi bitir: tepki paneli → Mesaiye dön
  await pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut');
    for (let g = 0; g < 10 && window.__ofis.scene.isActive('Cut'); g++) {
      for (let k = 0; k < 200 && C.typing; k++) C.update(0, 16);
      C.next();
    }
  });
  await pg.waitForFunction(() => !window.__ofis.scene.getScene('Game').cutting);
  r = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    return { cue: G.npcs.some((n) => n.cue), visits: G.muratVisits };
  });
  ok(!r.cue && r.visits === 1, `sahne kapandı, olay tamamlandı (${JSON.stringify(r)})`);

  // --- 2) B2: dokunuş geçişi (parmak ara sahneden önce oyun alanında basılı; kalkınca atlama/seçim yok) ---
  // 402×874, alt pay 0: Devam merkezi y 804 (H − 70). B'nin alt kenarı sabit y 840 (Faz E: H − 20 − 14; T14: yükseklik
  // metne göre, ≥ 56), parmak y 830'da: B'nin içinde; sahne açılınca doğrulanır
  const hookNext = () =>
    pg.evaluate(() => {
      const C = window.__ofis.scene.getScene('Cut');
      window.__nexts = 0;
      const next = C.next.bind(C);
      C.next = () => {
        window.__nexts++;
        next();
      };
    });
  await fresh();
  await start();
  await pg.mouse.move(201, 804);
  await pg.mouse.down(); // joystick parmağı, Devam'ın çıkacağı yerde
  await jump(149.9);
  await cutOpen();
  await freezeCut();
  await hookNext();
  r = await pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut');
    for (let k = 0; k < 40; k++) C.update(0, 16); // açılış kilidi (500 ms) geçti
    return { x: C.nextBtn.x, y: C.nextBtn.y, vis: C.nextBtn.visible };
  });
  ok(r.y === 804 && r.vis, `Devam beklenen yerde (${JSON.stringify(r)})`);
  await pg.mouse.up();
  await frames(3); // kalkış girdisi işlendi (sabit bekleme yok)
  ok(
    (await pg.evaluate(() => window.__nexts)) === 0,
    'B2: önceden basılı parmak Devam üstünde kalkınca atlamadı',
  );
  await pg.mouse.click(r.x, r.y); // düğmede başlayan dokunuş çalışır (kontrol)
  await pg.waitForFunction(() => window.__nexts > 0, null, { timeout: 15000 }).catch(() => {});
  ok((await pg.evaluate(() => window.__nexts)) === 1, 'B2: Devam üstünde başlayan dokunuş ilerletti');

  await fresh();
  await start();
  await pg.mouse.move(201, 830);
  await pg.mouse.down(); // parmak B'nin çıkacağı yerde basılı
  await jump(149.9);
  await cutOpen();
  await freezeCut();
  r = await pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut');
    const o = {
      bx: C.chc.ui.b.x,
      by: C.chc.ui.b.getData('y0'),
      bh: C.chc.ui.b.getData('h'),
      abBefore: !!C.chc.ui.b.getData('on'),
    };
    let g = 0;
    while (C.i < C.chc.at && g++ < 20) {
      for (let k = 0; k < 300 && C.typing; k++) C.update(0, 16);
      C.next();
    }
    for (let k = 0; k < 300 && C.typing; k++) C.update(0, 16);
    for (let k = 0; k < 25; k++) C.update(0, 16); // 400 ms: kilit (250) geçti, süre içinde
    return {
      ...o,
      open: C.i === C.chc.at,
      ab: !!C.chc.ui.b.getData('on'),
      canPick: C.chc.clock.canPick(C.clk),
    };
  });
  await pg.mouse.up();
  await frames(3); // kalkış girdisi işlendi (sabit bekleme yok)
  const doneAfterLift = await pg.evaluate(() => window.__ofis.scene.getScene('Cut').chc.clock.done);
  ok(
    Math.round(r.by + r.bh / 2) === 840 &&
      Math.abs(830 - r.by) < r.bh / 2 &&
      !r.abBefore &&
      r.open &&
      r.ab &&
      r.canPick &&
      doneAfterLift == null,
    `B2: önceden basılı parmak B üstünde kalkınca seçmedi (${JSON.stringify({ ...r, done: doneAfterLift })})`,
  );
  // B üstünde başlayan dokunuş seçer (süre penceresi testin yavaşlığından bağımsız olsun diye yeniden açılır)
  await pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut');
    C.chc.clock.doneAt = C.clk - 300;
  });
  // Kök neden (T14 sonrası): B giriş tween'i gerçek saatle (delay 200 + 380 ms) çalışır, sahne güncellemesi donuk olsa da;
  // alpha 0 iken Phaser düğmeyi hit-test'e almaz, tık tüm ekran Devam alanına düşer. Koşul bekle: B tam göründü + yerinde.
  await pg
    .waitForFunction(
      () => {
        const b = window.__ofis.scene.getScene('Cut').chc.ui.b;
        return b.alpha === 1 && b.y === b.getData('y0');
      },
      null,
      { timeout: T_WAIT },
    )
    .catch(() => {});
  await pg.mouse.click(r.bx, r.by);
  await pg
    .waitForFunction(() => window.__ofis.scene.getScene('Cut').chc.clock.done != null, null, {
      timeout: 15000,
    })
    .catch(() => {});
  ok(
    (await pg.evaluate(() => window.__ofis.scene.getScene('Cut').chc.clock.done)) === 'b',
    'B2: B üstünde başlayan dokunuş B seçti',
  );

  // --- D1: konuşma ekranın her yerine dokununca ilerler; tek dokunuş = tek ilerleme; boss kartı yalnız kendi dokunuşuyla ---
  await fresh();
  await start();
  await jump(149.9);
  await cutOpen();
  await hookNext();
  r = await pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut');
    for (let k = 0; k < 40; k++) C.update(0, 16); // açılış kilidi (500 ms) geçti
    // sahne saati dondurulur (girdi yine işlenir): iki dokunuş aynı sahne anında
    // Phaser sahne güncellemesini sys.sceneUpdate ile çağırır (C.update ezilse de); onu dondur
    window.__cutUpd = C.sys.sceneUpdate;
    C.sys.sceneUpdate = () => {};
    return {
      x: Math.round(C.body.x + 40),
      y: Math.round(C.body.y + 12),
      i: C.i,
      typing: C.typing,
      clk: C.clk,
    };
  });
  await pg.mouse.click(r.x, r.y); // yazı alanı (düğme değil)
  await pg.waitForFunction(() => window.__nexts > 0, null, { timeout: 15000 }).catch(() => {});
  await pg.mouse.click(r.x, r.y); // hemen ikinci dokunuş: TAP_GAP içinde
  await frames(4); // ikinci dokunuş işlendi (yükte duvar saatine güvenilmez)
  const d1 = await pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut');
    const o = { nexts: window.__nexts, i: C.i, typing: C.typing, clk: C.clk };
    C.sys.sceneUpdate = window.__cutUpd;
    for (let k = 0; k < 15; k++) C.update(0, 16); // 240 ms: TAP_GAP geçti
    return o;
  });
  ok(
    d1.nexts === 1 && d1.i === r.i,
    `D1: yazı alanına dokunuş ilerletti, çift dokunuş tek ilerleme (${JSON.stringify({ r, d1 })})`,
  );
  await pg.mouse.click(r.x, r.y);
  await pg.waitForFunction(() => window.__nexts > 1, null, { timeout: 15000 }).catch(() => {});
  ok((await pg.evaluate(() => window.__nexts)) === 2, 'D1: aradan sonraki dokunuş yine ilerletti');
  await pg.evaluate(() => window.__ofis.scene.getScene('Cut').end());
  await pg.waitForFunction(() => !window.__ofis.scene.getScene('Game').cutting);
  // boss giriş kartı: önceden basılı (joystick) parmak kalkınca kapanmaz; kartta başlayan dokunuş kapatır
  await pg.mouse.move(201, 600);
  await pg.mouse.down();
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.events.emit('bossintro', {
      type: 'm55',
      name: 'Test',
      time: '09:00',
      quote: 'Bir dakikanızı alacağım.',
      fixed: true, // cevapsız kart: dokunuş geçişi süreden önce açılır (cevaplıda cevap okununca, F6V)
    });
  });
  // açılış kilidi (900 ms, kartın kendi saatiyle: yükte duvar saati uzar) geçti
  await pg.waitForFunction(() => window.__ofis.scene.getScene('UI').intro?.getData('armed'));
  await pg.mouse.up();
  await frames(4);
  const introState = () =>
    pg.evaluate(() => {
      const U = window.__ofis.scene.getScene('UI'),
        G = window.__ofis.scene.getScene('Game'),
        // kartın süre zamanlayıcısı (kart yok edilse de saatte kalır): süre mi doldu, dokunuş mu kapattı
        ev = (window.__holdEv ??= U.intro?.getData('holdEv'));
      return { open: !!U.intro?.active && G.revealing, timer: ev ? +ev.getProgress().toFixed(2) : null };
    });
  r = await introState();
  ok(r.open && r.timer < 1, `D1: boss kartı önceden basılı parmak kalkınca kapanmadı (${JSON.stringify(r)})`);
  await pg.mouse.click(201, 600);
  await pg
    .waitForFunction(() => !window.__ofis.scene.getScene('Game').revealing, null, { timeout: T_WAIT })
    .catch(() => {});
  r = await introState();
  // kapanış başladı (dünya bırakıldı), kartın süresi dolmadan
  ok(
    !r.open && r.timer != null && r.timer < 1,
    `D1: kartta başlayan dokunuş kartı kapattı (${JSON.stringify(r)})`,
  );
  // F2A/F5M: VS girişi yerleşimi (boss sağ üst, kahraman sol alt) ve kısa sürüm (boss girişi + tek laf, damga yok);
  // F6V: kısa sürümde de kahraman cevabını söyler, kart cevap okunana dek açık
  r = await pg.evaluate(async () => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI');
    G.events.emit('bossintro', {
      type: 'kuyruk',
      name: 'Hayro Şef',
      time: '12:00',
      quote: '"Bugün kuru fasulye var!" Kuyruğu kes.',
      reply: 'Cevap.',
      short: true,
    });
    const I = U.intro,
      L = I?.getData('layout'),
      W = U.scale.width / U.cameras.main.zoom,
      H = U.scale.height / U.cameras.main.zoom,
      o = {
        short: I?.getData('short'),
        holdMs: I?.getData('holdMs'),
        outMs: I?.getData('outMs'),
        src: I?.getData('src'),
        reply: I?.getData('reply'),
        bossTR: !!L && L.boss.x + L.bw / 2 > W / 2 && L.boss.y + L.bh / 2 < H / 2,
        heroBL: !!L && L.hero.x + L.bw / 2 < W / 2 && L.hero.y + L.bh / 2 > H / 2,
        intK: !!L && Number.isInteger(L.kDev),
      };
    for (let i = 0; i < 300 && U.intro; i++) await new Promise((res) => setTimeout(res, 50));
    o.closed = !U.intro && !G.revealing;
    return o;
  });
  ok(
    r.short &&
      r.holdMs < 6000 &&
      r.reply === 'Okdir. Yarım porsiyon, yarım mesai.' &&
      r.src === 'pair' &&
      r.bossTR &&
      r.heroBL &&
      r.intK &&
      r.closed,
    `F5M: kısa VS, laflar vs-lines çiftinden (F6V: kahraman cevaplı); boss sağ üst, kahraman sol alt, tam sayı ölçek; kapandı (${JSON.stringify(r)})`,
  );
  // F5M: tam sürüm sırası anime girişi (imza → ad, 2026-12-22) → boss → laf → kahraman → karşı laf → VS; laflar vs-lines çiftinden; Enter geçer
  // sahne sayfası önce gelsin (oyunda boss'tan 90 oyun sn'si önce kendiliğinden)
  await pg.waitForFunction(() => {
    window.__ofis.scene.getScene('UI').warmBoss(['kuyruk']);
    return window.__ofis.textures.exists('ent_kuyruk');
  });
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Game').events.emit('bossintro', {
      type: 'kuyruk',
      name: 'Hayro Şef',
      time: '12:00',
      quote: '"Bugün kuru fasulye var!" Kuyruğu kes.',
      reply: 'Yedek cevap.',
    }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.getScene('UI').intro?.getData('events')?.includes('vs'),
    null,
    {
      timeout: T_WAIT,
    },
  );
  r = await pg.evaluate(() => {
    const I = window.__ofis.scene.getScene('UI').intro;
    return {
      ev: I.getData('events').filter((e) => !e.startsWith('fx:')), // F5O: imza efekti izleri ayrı (fx:<tür>)
      src: I.getData('src'),
      line: I.getData('line'),
      reply: I.getData('reply'),
    };
  });
  await pg.keyboard.press('Enter');
  await pg
    .waitForFunction(() => !window.__ofis.scene.getScene('UI').intro, null, { timeout: T_WAIT })
    .catch(() => {});
  r.closed = await pg.evaluate(() => !window.__ofis.scene.getScene('UI').intro);
  ok(
    r.ev.join() === 'sign,title,boss,bossLine,hero,heroLine,vs' &&
      r.src === 'pair' &&
      r.line === 'Çaylak! Deneme süresi. Yarım porsiyon.' &&
      r.reply === 'Okdir. Yarım porsiyon, yarım mesai.' &&
      r.closed,
    `F5M: tam VS sırası anime girişi (imza → ad) → boss → laf → kahraman → karşı laf → VS, Hayro × Pınar çifti; kapandı (Enter cevap okununca) (${JSON.stringify(r)})`,
  );

  // --- Faz E: Dinle düğme, düğmede etki satırı + ilişki; süre dolunca nötr (otomatik seçim yok, ilişki yok) ---
  await fresh();
  await start();
  await jump(149.9);
  await cutOpen();
  r = await pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut'),
      txt = (c) => c.list.filter((o) => typeof o.text === 'string').map((o) => o.text);
    let g = 0;
    while (C.i < C.chc.at && g++ < 20) {
      for (let k = 0; k < 300 && C.typing; k++) C.update(0, 16);
      C.next();
    }
    for (let k = 0; k < 300 && C.typing; k++) C.update(0, 16);
    // T14 açılış: aynı karede pat diye değil; üçü de görünmez + aşağıda başlar, tween'leri kademeli (gecikme artan)
    C.update(0, 16);
    const ui = C.chc.ui,
      three = [ui.listen, ui.a, ui.b],
      tw = (c) => C.tweens.getTweensOf(c)[0],
      delay = (c) => tw(c)?.data?.[0]?.delay ?? tw(c)?.delay ?? -1;
    const open0 = three.map((c) => ({ a: c.alpha, dy: Math.round(c.y - c.getData('y0')), d: delay(c) }));
    // metin: her yazı ≥ 14 px, düğme genişliğine sığar (sarma, kesme yok), düğme ≥ 44 px
    const fit = [ui.listen, ui.a, ui.b, ui.cut].map((c) => {
      const bw = c.list[0].width,
        ts = c.list.filter((o) => typeof o.text === 'string' && o.text.length > 1);
      return {
        h: c.getData('h'),
        min: Math.min(...ts.map((o) => parseInt(o.style.fontSize, 10))),
        over: ts.filter((o) => o.width > bw - 8).map((o) => o.text),
      };
    });
    for (let k = 0; k < 25; k++) C.update(0, 16);
    const o = {
      open0,
      fit,
      lead: C.chc.clock.lead,
      listen: !!C.chc.ui.listen?.getData('on'),
      a: txt(C.chc.ui.a),
      l: txt(C.chc.ui.listen),
      top: C.chc.ui.top,
    };
    // T14: cevap 10 sn, açılış (openMs) bitince başlar; koşul beklemesi, tavan 24 sn sanal saat
    for (let k = 0; k < 1500 && !C.chc.clock.done; k++) C.update(0, 16);
    o.waited = C.clk - C.chc.clock.doneAt; // satır bitişinden süre dolumuna
    o.done = C.chc.clock.done;
    o.panel = C.d.list[C.i]?.t;
    return o;
  });
  {
    const sv = await save();
    ok(
      r.listen && r.a.some((t) => t.includes('×1,3')) && r.l.some((t) => t === 'Murat Bey +1'),
      `Faz E: Dinle düğme, düğmede etki satırı + ilişki (${JSON.stringify(r)})`,
    );
    ok(
      r.done === 'none' &&
        r.panel === 'Cevap vermedin.' &&
        sv.secim?.quiet?.includes('murat') &&
        !sv.secim?.murat,
      `Faz E: süre dolunca nötr, otomatik seçim yok (${JSON.stringify({ done: r.done, secim: sv.secim })})`,
    );
    const [l0, a0, b0] = r.open0;
    ok(
      r.open0.every((x) => x.a === 0 && x.dy > 0) && l0.d >= 0 && l0.d < a0.d && a0.d < b0.d && b0.d <= 400,
      `T14: seçenekler kademeli açılır (görünmez + aşağıdan, gecikme artan ≤ 400 ms) (${JSON.stringify(r.open0)})`,
    );
    ok(
      r.waited > 10000 + r.lead && r.waited < 10000 + r.lead + 600,
      `T14: cevap süresi 2× (10 sn), açılış bitince başlar (bekleme ${r.waited} ms, lead ${r.lead})`,
    );
    ok(
      r.fit.every((f) => f.min >= 14 && f.h >= 44 && !f.over.length),
      `T14: seçenek metni ≥ 14 px, düğmeye sığar, düğme ≥ 44 px (${JSON.stringify(r.fit)})`,
    );
  }

  // --- 3) B5 + B6: bekleyen terfi + boss öncesi sahne aynı adımda; boss kartı; terfi sonra ---
  await fresh();
  await start();
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI'),
      log = (window.__ov = { both: false, introAt: -1, introEnd: -1, cardsAt: -1 });
    // giriş kartı: belirdiği an → kapanışı (dünya açılır, holdForReveal(false)); kart 280 ms'de söner
    const tick = () => {
      if (G.choosing && (G.cutting || G.revealing)) log.both = true;
      if (log.introAt < 0 && U.intro?.active && G.revealing) {
        log.introAt = U.time.now;
        log.holdMs = U.intro.getData('holdMs');
        log.reply = U.intro.getData('reply'); // F2: kahramanın cevabı kartta
        log.replyAt = U.intro.getData('replyAt');
      }
      // F2: kartta söylenen cevap sahada ikinci kez balon olmaz
      if (log.reply && G.bubbles.some((b) => b.style === 'hero' && b.text === log.reply)) log.dup = true;
      if (log.introAt >= 0 && log.introEnd < 0 && !G.revealing) {
        log.introEnd = U.time.now;
        // T40: terfi girişten bossCalm (5) sn sonra açılır; bekleyen cevap kart kapanınca okunur
        log.armed = G.introReply?.text ?? null;
      }
      if (log.cardsAt < 0 && G.choosing) log.cardsAt = U.time.now;
      if (!G.over) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    G.pendingLv = 1;
    G.lvlReady = 0;
    [...G.timeline.due(566.66)]; // F5O: bedo 14:40 (t 566,67; eski 16:30 = 750)
    G.t = 566.6699;
  });
  await cutOpen();
  r = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    return { cutting: G.cutting, choosing: G.choosing };
  });
  ok(r.cutting && !r.choosing, `B5: ara sahne açıkken terfi kartı açılmadı (${JSON.stringify(r)})`);
  await pg.evaluate(() => window.__ofis.scene.getScene('Cut').end()); // Geç
  await pg.waitForFunction(() => window.__ov.introAt >= 0);
  // kart kendi saatiyle (≤ INTRO_MAX) kapanır; yükte (2-4 kare/sn) duvar saati katlanır: tavan yükle ölçeklenir
  await pg.waitForFunction(() => window.__ov.cardsAt >= 0, null, {
    timeout: scaled(T_WAIT, 0, loadProbe.sample().scale('boss kartı')),
  });
  r = await pg.evaluate(() => window.__ov);
  // F2: terfi kartını seç, dünya aksın; bekleyen boss repliği (kartta söylendi) tükenene dek sahada balon aranır
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    window.__ov.armed ??= G.introReply?.text ?? null;
  });
  await pg
    .waitForFunction(
      () => {
        const G = window.__ofis.scene.getScene('Game');
        if (G.choosing && G.options?.length) G.choose(G.options[0]); // her terfi kartında ilk seçenek
        return !G.introReply;
      },
      null,
      { timeout: scaled(T_WAIT, 0, loadProbe.sample().scale('boss cevabı')), polling: 100 },
    )
    .catch(() => {});
  r = await pg.evaluate(() => ({
    ...window.__ov,
    left: window.__ofis.scene.getScene('Game').introReply?.text ?? null,
  }));
  ok(!r.both, 'B5: terfi kartı ara sahne ya da boss giriş kartıyla aynı anda açık olmadı');
  ok(
    r.introEnd >= 0 && r.cardsAt >= r.introEnd,
    `B5: terfi kartı boss kartı kapanınca açıldı (${JSON.stringify(r)})`,
  );
  // kartın kendi zamanlayıcısıyla (yük altında duvar saati uzar: Phaser zamanlayıcısı kare süresini kırpar)
  ok(
    // tavan INTRO_MAX 7400 (iki kısa laf); kahramanın cevabı sığmazsa READ normuyla uzar (systems/encounter.ts
    // INTRO_REPLY_MAX 9620)
    r.holdMs >= 4800 && r.holdMs <= (r.reply ? 9620 : 7400),
    `B6: boss giriş kartı ${r.holdMs} ms açık kalır (replik + ipucu + cevap; eski 3800)`,
  );
  ok(
    // F5M: kartın cevabı vs-lines çiftinden (yoksa seçilen replik); seçilen saha repliği kartla tükenir, sahada açılmaz
    !!r.reply && !!r.armed && r.replyAt > 0 && r.replyAt < r.holdMs && !r.dup && !r.left,
    `F2: kahramanın boss cevabı kartta, sahada tekrar yok (${JSON.stringify({ reply: r.reply, armed: r.armed, replyAt: r.replyAt, dup: !!r.dup, left: r.left })})`,
  );
  ok(
    r.introEnd - r.introAt >= r.holdMs - 50,
    `B6: kart süresinden önce kapanmadı (${Math.round(r.introEnd - r.introAt)} ms)`,
  );

  // --- 4) B3 + B4: Murat yürüyüşü ve balonları (headless adım) ---
  for (const mode of ['still', 'away']) {
    await fresh();
    await start(true);
    r = await pg.evaluate((mode) => {
      const G = window.__ofis.scene.getScene('Game');
      [...G.timeline.due(149.85)];
      G.t = 149.9;
      const dt = 1 / 30,
        out = { mode, arriveT: null, first: null, firstShown: 0, firstRead: 0, next: null };
      let n = null,
        sim = 0,
        cur = null;
      for (let f = 0; f < 30 * 25 && !G.over; f++) {
        if (mode === 'away' && n && n.st === 'in') {
          const dx = G.p.x - n.x,
            dy = G.p.y - n.y,
            d = Math.hypot(dx, dy) || 1;
          G.joy = { ox: 200, oy: 400, x: 200 + (dx / d) * 50, y: 400 + (dy / d) * 50 };
        } else G.joy = null;
        G.p.hp = G.p.maxHp;
        G.step(dt);
        sim += dt;
        if (!n && G.npcs.length) {
          n = G.npcs[0];
          sim = 0;
        }
        if (!n) continue;
        if (out.arriveT == null && n.st !== 'in') out.arriveT = +sim.toFixed(2);
        const bub = G.bubbles.find((q) => q.e === n);
        if (!out.first && bub) {
          out.first = bub.text;
          out.firstRead = +bub.t.toFixed(2);
          cur = bub;
        }
        if (cur) {
          if (bub === cur) out.firstShown += dt;
          else {
            out.next = bub ? bub.text : null;
            cur = null;
          }
        }
        if (n.gone || (out.first && !cur && out.arriveT != null && sim > out.arriveT + 6)) break;
      }
      out.firstShown = +out.firstShown.toFixed(2);
      out.stuck = !!n && n.st === 'in';
      return out;
    }, mode);
    ok(
      r.arriveT != null && r.arriveT <= 7.1 && !r.stuck,
      `B4 (${mode}): Murat ${r.arriveT} sn'de vardı (≤ 7 sn; eskiden kaçana hiç)`,
    );
    ok(
      !!r.first && r.firstShown >= r.firstRead - 0.07,
      `B3 (${mode}): hitap ${r.firstShown}/${r.firstRead} sn göründü, sonra: ${JSON.stringify(r.next)}`,
    );
  }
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
