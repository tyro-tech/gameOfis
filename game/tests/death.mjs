#!/usr/bin/env node
// T24 kahraman ölüm anı headless testi. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Can bitince tutanaktan önce `<spr>_death_*` kareleri oynar (≈ 0,6 sn + son karede 0,4 sn); bu sürede dünya (düşman
// konumu, saat), oyuncu hasarı ve girdi donuk; halka/can çubuğu/persona dış çizgisi gizli; süre dolunca mevcut mesai
// sonu akışı (Survivor ve Hikâye 'over' → tutanak, Fazla Mesai 'otOver'). Atlasta ölüm karesi olmayan persona (Murat
// Bey) idle'a düşmez: animasyon atlanır, tutanak hemen. İkinci şans (`p.revive`) varken ölüm anı başlamaz.
// Kareler: node game/tests/death.mjs --shots <klasör> → t24-death-{1,2,3}.png, t24-tutanak.png, t24-anim-*.png (gif için)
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
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  pg.setDefaultNavigationTimeout(90000);
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });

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
      G.render();
      r.lastFrame = G.ps.frame.name; // tutanak altında son kare kalır (idle'a kalkmaz)
      // tutanak (UIScene) kurulsun
      for (let i = 0; i < 60 && !r.over && !r.otOver; i++) await new Promise((q) => setTimeout(q, 50));
      const U = window.__ofis.scene.getScene('UI'),
        texts = [];
      const walk = (o) => (o.list ? o.list.forEach(walk) : o.type === 'Text' && texts.push(o.text));
      U.children.list.forEach(walk);
      r.tutanak = texts.some((t) => t === 'AYNI GÜN TEKRAR' || t === 'ÇAY OCAĞI' || t === 'Ana menü');
      return r;
    }, opt);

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
    ok(!r.overMid && r.overNow, `${name}: mesai sonu animasyon bitince (önce değil)`);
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
  ok(sv.over === 1 && sv.tutanak, 'Survivor: fesih tutanağı açıldı');

  // --- Hikâye (Pınar) ---
  await start({ persona: 'pinar', seed: 8 }, true);
  const st = await dieRun({ warm: 200 });
  console.log('story', JSON.stringify({ ...st, frames: seq(st) }));
  ok(st.mode === 'story', 'Hikâye modu');
  expectAnim(st, 'Hikâye');
  ok(st.over === 1 && st.tutanak, 'Hikâye: tutanak açıldı (gün tekrarı akışı aynı)');

  // --- Fazla Mesai (Mahmut, başlıktan) ---
  await start({ persona: 'mahmut', seed: 11, ot: 'title' });
  const ot = await dieRun({ warm: 100 });
  console.log('overtime', JSON.stringify({ ...ot, frames: seq(ot) }));
  ok(ot.mode === 'overtime', 'Fazla Mesai modu');
  expectAnim(ot, 'Fazla Mesai');
  ok(ot.otOver === 'dead', `Fazla Mesai: sonuç kartı ölümle (${ot.otOver})`);

  // --- ölüm karesi olmayan persona: animasyon atlanır ---
  await start({ persona: 'murat', seed: 9 });
  const mu = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    let over = 0;
    G.events.on('over', () => over++);
    G.p.revive = 0;
    G.p.hp = -1;
    G.step(1 / 20);
    return { dying: !!G.dying, over: G.over, n: over };
  });
  console.log('murat', JSON.stringify(mu));
  // Murat Bey'in `murat_death` takma adı yürüyüş kareleri (ui/frame-alias.ts): gerçek kare değil, oynatılmaz
  ok(
    !mu.dying && mu.over && mu.n === 1,
    'gerçek ölüm karesi yoksa (Murat Bey) animasyon atlandı, tutanak hemen',
  );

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
  }
  ok(errs.length === 0, `konsol hatası yok (${errs.slice(0, 3).join(' | ')})`);
} finally {
  await b.close();
  stop();
}
console.log(fails.length ? `\nFAIL ${fails.length}` : '\nHEPSİ OK');
console.log('ERR', JSON.stringify(errs));
process.exit(fails.length ? 1 : 0);
