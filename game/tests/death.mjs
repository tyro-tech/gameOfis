#!/usr/bin/env node
// T24 kahraman ölüm anı headless testi. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Can bitince tutanaktan önce `<spr>_death_*` kareleri oynar (≈ 0,6 sn + son karede 0,4 sn); bu sürede dünya (düşman
// konumu, saat), oyuncu hasarı ve girdi donuk; halka/can çubuğu/persona dış çizgisi gizli; süre dolunca mevcut mesai
// sonu akışı (Survivor ve Hikâye 'over' → tutanak, Fazla Mesai 'otOver'). Atlasta ölüm karesi olmayan persona (Murat
// Bey) idle'a düşmez: animasyon atlanır, tutanak hemen. İkinci şans (`p.revive`) varken ölüm anı başlamaz.
// T25c kovulma: ölüm anı bitince kovulma kartı (slam 1,2 sn → asansör 2,5 sn, `FiredScene`), sonra aynı mesai sonu; kart
// seçimi kayda yazılır (son 6), dokunuş geçer (ilk 0,4 sn yok sayılır). Murat Bey'de ölüm animasyonu yok ama kart oynar.
// Kareler: node game/tests/death.mjs --shots <klasör> → t24-death-{1,2,3}.png, t24-tutanak.png, t24-anim-*.png (gif için)
// ve t25c-{phone,pc}-{slam,elevator,tutanak}.png, t25c-flow-*.png (gif için)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const si = process.argv.indexOf('--shots');
const SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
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
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
  server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
});

const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const errs = [];
// eğitim/prolog görülmüş, Salı: gün akışı doğrudan
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 1, runs: 3, wins: 1 };
const b = await chromium.launch({ args: ['--mute-audio'] });
try {
  /** sayfa (görsel kanıtta PC görünümü için yeniden açılır) */
  const page = async (viewport, deviceScaleFactor) => {
    const p = await b.newPage({ viewport, deviceScaleFactor });
    p.setDefaultNavigationTimeout(90000);
    p.on('pageerror', (e) => errs.push('PAGE ' + e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errs.push(m.text());
    });
    return p;
  };
  let pg = await page({ width: 390, height: 844 }, 2);

  /** temiz kayıt → Title → Game (elle adım); story: Hikâye oturumu (`Flow.story`) */
  const start = async (data, story = false) => {
    await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
    await pg.evaluate((save) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(save));
    }, SAVE);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
    await pg.evaluate(
      ([data, story]) => {
        if (story) window.__flow.story = true;
        window.__ofis.scene.getScene('Title').scene.start('Game', { ...data, manual: true });
      },
      [data, story],
    );
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 20000 });
  };

  /**
   * Sayfada: dünya ısınır (can dolu), sonra can biter; ölüm anı adım adım izlenir. Döner: kare dizisi, donma ölçüleri,
   * süre, sonuç olayı. `hold` → ölüm anı başlayınca döner (kare çekimi için), bitirmez.
   */
  const dieRun = (opt) =>
    pg.evaluate(async (opt) => {
      const G = window.__ofis.scene.getScene('Game'),
        dt = 1 / 20,
        r = { mode: G.cfg.mode, spr: null, frames: [], over: 0, otOver: null };
      G.events.on('over', () => r.over++);
      G.events.on('otOver', (m) => (r.otOver = m.how ?? m.result?.how ?? 'x'));
      // ısınma: kart/kilit açılırsa geç, can dolu
      for (let i = 0; i < opt.warm; i++) {
        if (G.choosing) G.choose(G.options[0]);
        G.p.hp = G.p.maxHp;
        G.step(dt);
      }
      for (let i = 0; i < 400 && (G.choosing || G.ot?.run.hold || G.revealing || G.cutting); i++) {
        if (G.choosing) G.choose(G.options[0]);
        G.revealing = false;
        G.cutting = false;
        G.step(dt);
      }
      r.spr = G.ps.frame.name.replace(/_[a-z]+_\d+$/, '');
      // ikinci şans varsa ölüm anı yok (revive önce)
      if (opt.revive) {
        G.p.revive = 1;
        G.p.hp = -1;
        G.step(dt);
        r.reviveOk = !G.dying && !G.over && G.p.hp > 0 && G.p.revive === 0;
      }
      G.p.revive = 0;
      G.p.hp = -1;
      G.step(dt); // ölümü bulan adım (dünya bu adımda son kez akar)
      r.started = !!G.dying && !G.over;
      r.joyAfter = G.joy;
      // bundan sonra donuk: saat, düşman konumu, can
      const live = (G.en ?? []).filter((e) => !e.dead);
      r.enemies = live.length;
      const pos0 = live.map((e) => [e.x, e.y]),
        t0 = G.t,
        hp0 = G.p.hp;
      r.pauseBlocked = (G.pause(), !G.paused);
      r.ultiBlocked = !G.canPressUlti();
      if (opt.hold) {
        window.__ofis.loop.sleep(); // kare çekimi: sayaç gerçek zamanla ilerlemesin
        return r;
      }
      let n = 0;
      // ölüm anı: simülasyon adımlarıyla (rAF araya girmesin diye senkron)
      for (; n < 200 && G.dying && !G.dying.done; n++) {
        G.render();
        r.frames.push(G.ps.frame.name);
        r.olHidden = r.olHidden !== false && !(G.psOl?.visible ?? false);
        if (n === 3) {
          r.hpMid = G.p.hp === hp0;
          r.overMid = G.over;
        }
        G.step(dt);
      }
      r.secs = n * dt;
      r.tSame = G.t === t0;
      r.posSame = live.every((e, i) => e.x === pos0[i][0] && e.y === pos0[i][1]);
      r.hpSame = r.hpMid && G.p.hp === hp0;
      r.overNow = G.over;
      r.firingNow = !!G.firing && !G.firing.done; // T25c: ölüm anından sonra kovulma kartı başladı
      G.render();
      r.lastFrame = G.ps.frame.name; // tutanak altında son kare kalır (idle'a kalkmaz)
      window.__dieRun = r; // olay sayaçları firedRun'da da sayar
      return r;
    }, opt);

  /**
   * T25c kovulma sahnesi: erken dokunuş yok sayılır; slam ortası ve asansör ortası çizilir (sıra kaydı), sonra
   * `skip` ise gerçek fare tıklamasıyla geçilir, değilse adımlarla süre dolar; tutanak (ya da FM sonucu) gelir.
   */
  const firedRun = async (skip) => {
    const r = await pg.evaluate(async () => {
      const g = window.__ofis,
        G = g.scene.getScene('Game'),
        d = window.__dieRun,
        r = { order: ['death'], pool: G.firing?.pool, id: G.firing?.id, who: G.firing?.card.w };
      const frame = () => new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q)));
      // ilk 0,4 sn dokunuş yok sayılır
      const t0 = G.firing?.t ?? 99;
      G.tapFired();
      r.earlyTap = t0 < 0.4 && !!G.firing && !G.firing.done && !G.over;
      for (let i = 0; i < 60 && !g.scene.isActive('Fired'); i++) await frame();
      const F = g.scene.getScene('Fired');
      r.active = g.scene.isActive('Fired');
      const to = async (t) => {
        while (G.firing && !G.firing.done && G.firing.t < t) G.step(1 / 60);
        await frame();
        return F.slamImg?.visible ? 'slam' : F.elevImg?.visible ? 'elevator' : '?';
      };
      for (const [t, want] of [
        [0.75, 'slam'],
        [1.2 + 1.25, 'elevator'],
      ]) {
        const s = await to(t);
        if (s === want && !d.over && !d.otOver) r.order.push(s);
      }
      r.overDuring = d.over + (d.otOver ? 1 : 0);
      return r;
    });
    if (skip) {
      // gerçek dokunuş: sahnenin ortasına tıkla
      const vp = pg.viewportSize();
      await pg.mouse.click(vp.width / 2, vp.height / 2);
    }
    return pg.evaluate(
      async ([r, skip]) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game'),
          d = window.__dieRun;
        // tıklama asansörün ortasında (t ≈ 2,45): 1,25 sn kalmıştı; 300 ms içinde bittiyse dokunuş geçti
        if (skip)
          for (let i = 0; i < 6 && G.firing && !G.firing.done; i++)
            await new Promise((q) => setTimeout(q, 50));
        else for (let i = 0; i < 400 && G.firing && !G.firing.done; i++) G.step(1 / 20);
        r.doneBy = G.firing?.done ? (skip ? 'early' : 'end') : 'none';
        // tutanak (UIScene) kurulsun
        for (let i = 0; i < 60 && !d.over && !d.otOver; i++) await new Promise((q) => setTimeout(q, 50));
        if (d.over || d.otOver) r.order.push(d.otOver ? 'otOver' : 'over');
        for (let i = 0; i < 20 && g.scene.isActive('Fired'); i++) await new Promise((q) => setTimeout(q, 50));
        r.firedClosed = !g.scene.isActive('Fired');
        const U = g.scene.getScene('UI'),
          texts = [];
        const walk = (o) => (o.list ? o.list.forEach(walk) : o.type === 'Text' && texts.push(o.text));
        U.children.list.forEach(walk);
        r.tutanak = texts.some((t) => t === 'AYNI GÜN TEKRAR' || t === 'ÇAY OCAĞI' || t === 'Ana menü');
        r.over = d.over;
        r.otOver = d.otOver;
        r.hist =
          JSON.parse(localStorage.getItem('of_save_phaser_v1') ?? '{}').hist?.[`fired:${G.persona}`] ?? null;
        return r;
      },
      [r, skip],
    );
  };
  const expectFired = (f, name, end = 'over') => {
    ok(f.active && f.earlyTap, `${name}: kovulma sahnesi açıldı, ilk 0,4 sn dokunuş yok sayıldı`);
    ok(
      JSON.stringify(f.order) === JSON.stringify(['death', 'slam', 'elevator', end]),
      `${name}: sıra ölüm → slam → asansör → ${end} (${f.order.join(' → ')}, kart ${f.id} "${f.who}")`,
    );
    ok(f.overDuring === 0 && f.firedClosed, `${name}: sonuç kovulmadan önce gelmedi, sahne kapandı`);
  };

  const seq = (r) => r.frames.filter((f, i, a) => i === 0 || f !== a[i - 1]);
  const expectAnim = (r, name) => {
    const want = [0, 1, 2, 3, 4, 5, 6].map((i) => `${r.spr}_death_${i}`);
    ok(r.started, `${name}: can bitince ölüm anı başladı, tutanak beklemede`);
    ok(
      JSON.stringify(seq(r)) === JSON.stringify(want),
      `${name}: death kareleri sırayla oynadı (${seq(r).join(',')})`,
    );
    ok(r.secs >= 0.9 && r.secs <= 1.1, `${name}: ölüm anı ≈ 1 sn (${r.secs.toFixed(2)} sn)`);
    ok(r.tSame && r.posSame && r.hpSame, `${name}: saat, düşmanlar (${r.enemies}) ve oyuncu hasarı donuk`);
    ok(
      !r.overMid && !r.overNow && r.firingNow,
      `${name}: animasyon bitince kovulma kartı başladı (mesai sonu sonra)`,
    );
    ok(r.olHidden, `${name}: persona dış çizgisi ölüm anında gizli`);
    ok(r.lastFrame === want[6], `${name}: tutanakta son kare kalır (${r.lastFrame})`);
    ok(r.pauseBlocked && r.ultiBlocked && !r.joyAfter, `${name}: girdi donuk (mola/ulti/joystick kapalı)`);
  };

  // --- Survivor (Pınar) + ikinci şans ---
  await start({ persona: 'pinar', seed: 7 });
  const sv = await dieRun({ warm: 200, revive: true });
  console.log('survivor', JSON.stringify({ ...sv, frames: seq(sv) }));
  ok(sv.mode === 'survivor', 'Survivor modu');
  ok(sv.reviveOk, 'ikinci şans varken ölüm anı başlamadı (revive önce)');
  expectAnim(sv, 'Survivor');
  const svF = await firedRun(false);
  console.log('survivor fired', JSON.stringify(svF));
  expectFired(svF, 'Survivor');
  ok(svF.doneBy === 'end' && svF.over === 1 && svF.tutanak, 'Survivor: süre dolunca fesih tutanağı açıldı');
  ok(svF.hist?.[0] === svF.id, `Survivor: kart geçmişe yazıldı (${JSON.stringify(svF.hist)})`);

  // --- Hikâye (Pınar) ---
  await start({ persona: 'pinar', seed: 8 }, true);
  const st = await dieRun({ warm: 200 });
  console.log('story', JSON.stringify({ ...st, frames: seq(st) }));
  ok(st.mode === 'story', 'Hikâye modu');
  expectAnim(st, 'Hikâye');
  const stF = await firedRun(true);
  console.log('story fired', JSON.stringify(stF));
  expectFired(stF, 'Hikâye');
  ok(stF.doneBy === 'early', 'Hikâye: dokunuşla geçildi (süre dolmadan)');
  ok(stF.over === 1 && stF.tutanak, 'Hikâye: tutanak açıldı (gün tekrarı akışı aynı)');

  // --- Fazla Mesai (Mahmut, başlıktan) ---
  await start({ persona: 'mahmut', seed: 11, ot: 'title' });
  const ot = await dieRun({ warm: 100 });
  console.log('overtime', JSON.stringify({ ...ot, frames: seq(ot) }));
  ok(ot.mode === 'overtime', 'Fazla Mesai modu');
  expectAnim(ot, 'Fazla Mesai');
  const otF = await firedRun(false);
  console.log('overtime fired', JSON.stringify(otF));
  expectFired(otF, 'Fazla Mesai', 'otOver');
  ok(otF.otOver === 'dead', `Fazla Mesai: kovulmadan sonra sonuç kartı ölümle (${otF.otOver})`);

  // --- ölüm karesi olmayan persona: animasyon atlanır, kovulma kartı yine oynar ---
  await start({ persona: 'murat', seed: 9 });
  const mu = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      r = { over: 0, otOver: null };
    G.events.on('over', () => r.over++);
    window.__dieRun = r;
    G.p.revive = 0;
    G.p.hp = -1;
    G.step(1 / 20);
    return { animDone: !!G.dying?.done, firing: !!G.firing, over: G.over, frame: G.ps.frame.name };
  });
  console.log('murat', JSON.stringify(mu));
  // Murat Bey'in `murat_death` takma adı yürüyüş kareleri (ui/frame-alias.ts): gerçek kare değil, oynatılmaz
  ok(
    mu.animDone && mu.firing && !mu.over && !/_death_/.test(mu.frame),
    'gerçek ölüm karesi yoksa (Murat Bey) animasyon atlandı, kovulma kartı hemen başladı',
  );
  const muF = await firedRun(true);
  console.log('murat fired', JSON.stringify(muF));
  expectFired(muF, 'Murat Bey');
  ok(muF.doneBy === 'early' && muF.over === 1 && muF.tutanak, 'Murat Bey: dokunuşla geçildi, tutanak açıldı');

  // --- görsel kanıt: 3 kare + tutanak (+ gif kareleri) ---
  if (SHOTS) {
    await start({ persona: 'pinar', seed: 7 });
    await dieRun({ warm: 200, hold: true });
    const clip = { x: 195 - 90, y: 422 - 110, width: 180, height: 180 };
    // döngüyü uyut: kare yalnız istenince çizilir (sayaç rAF ile ilerlemesin)
    const at = (t) =>
      pg.evaluate(async (t) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game');
        g.loop.sleep();
        while (G.dying && !G.dying.done && G.dying.t < t - 1e-6) G.step(Math.min(1 / 60, t - G.dying.t));
        g.step(performance.now(), 0);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return G.ps.frame.name;
      }, t);
    const pick = { 1: 0.02, 2: 0.3, 3: 0.75 };
    for (const [i, t] of Object.entries(pick)) {
      const f = await at(t);
      await pg.screenshot({ path: path.join(SHOTS, `t24-death-${i}.png`) });
      console.log(`kare ${i}: ${f}`);
    }
    // gif kareleri: baştan (yeni ölüm), 1/24 sn aralıkla
    await start({ persona: 'pinar', seed: 7 });
    await dieRun({ warm: 200, hold: true });
    for (let k = 0; k <= 26; k++) {
      await at(k / 24);
      await pg.screenshot({ path: path.join(SHOTS, `t24-anim-${String(k).padStart(2, '0')}.png`), clip });
    }
    await pg.evaluate(() => {
      const g = window.__ofis,
        G = g.scene.getScene('Game');
      for (let i = 0; i < 100 && G.dying && !G.dying.done; i++) G.step(1 / 20);
      g.loop.wake();
    });
    // tutanak düğmeleri 450 ms soluk başlar
    await pg.waitForTimeout(1500);
    await pg.screenshot({ path: path.join(SHOTS, 't24-tutanak.png') });

    // T25c kovulma: telefon dikey (390×844) ve PC (1280×720); slam ortası, asansör ortası, tutanak. Telefonda ayrıca
    // gif kareleri (ölüm 12 fps → kovulma 12 fps → tutanak), t25c-flow-NN.png
    /** kovulma saatini t'ye kadar adımla (ölüm anı önce biter), bir kare çiz */
    const atFired = (t) =>
      pg.evaluate(async (t) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game');
        g.loop.sleep();
        for (let i = 0; i < 200 && G.dying && !G.dying.done; i++) G.step(1 / 60);
        while (G.firing && !G.firing.done && G.firing.t < t - 1e-6) G.step(Math.min(1 / 60, t - G.firing.t));
        g.step(performance.now(), 0); // bekleyen sahne açılışı
        g.step(performance.now(), 0);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return G.firing?.t;
      }, t);
    const firedShots = async (tag, gif) => {
      await start({ persona: 'pinar', seed: 7 });
      await dieRun({ warm: 200, hold: true });
      let n = 0;
      const frame = () =>
        pg.screenshot({ path: path.join(SHOTS, `t25c-flow-${String(n++).padStart(2, '0')}.png`) });
      if (gif)
        for (let k = 0; k <= 12; k++) {
          await at(k / 12);
          await frame();
        }
      const named = { 0.95: 'slam', 2.45: 'elevator' },
        times = gif
          ? [...Array.from({ length: 45 }, (_, k) => +(k / 12).toFixed(3)), 0.95, 2.45]
          : [0.95, 2.45];
      for (const t of [...new Set(times)].sort((x, y) => x - y)) {
        await atFired(t);
        if (named[t]) await pg.screenshot({ path: path.join(SHOTS, `t25c-${tag}-${named[t]}.png`) });
        if (gif) await frame();
      }
      await pg.evaluate(() => {
        const g = window.__ofis,
          G = g.scene.getScene('Game');
        for (let i = 0; i < 200 && G.firing && !G.firing.done; i++) G.step(1 / 20);
        g.loop.wake();
      });
      await pg.waitForTimeout(1500);
      await pg.screenshot({ path: path.join(SHOTS, `t25c-${tag}-tutanak.png`) });
      if (gif) await frame();
    };
    await firedShots('phone', true);
    await pg.close();
    pg = await page({ width: 1280, height: 720 }, 1);
    await firedShots('pc', false);
  }
  ok(errs.length === 0, `konsol hatası yok (${errs.slice(0, 3).join(' | ')})`);
} finally {
  await b.close();
  stop();
}
console.log(fails.length ? `\nFAIL ${fails.length}` : '\nHEPSİ OK');
console.log('ERR', JSON.stringify(errs));
process.exit(fails.length ? 1 : 0);
