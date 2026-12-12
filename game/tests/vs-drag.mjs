#!/usr/bin/env node
// Boss VS kartı oyuncu parmağı/faresi basılıyken yarıda kesilmesin (Cenk 2026-12-09, canlı: "boss çıkışı yarıda
// kesiliyor, bossun lafı geliyor sonra kesilip oyuna devam ediyor"). Önce: npm run game:build. Sessiz (?test,
// --mute-audio, of_mute=1). Gerçek akış (manual yok). Bekleme: koşul + üst sınır, sabit süre bütçesi yok.
// Senaryolar (fare ve dokunmatik, `hasTouch` + CDP dokunuş olayları):
//   1) sürekli basılı sürüklerken boss gelir: tam sıra boss → laf → kahraman → karşı laf → VS bitmeden kart kapanmaz
//   2) kart açılmadan basılan parmak kart açıkken kalkar ve hemen yeniden basar (sürüklemeye devam refleksi):
//      kart kapanmaz
//   3) VS'den ve kahramanın cevabı okunduktan sonra yeni dokunuş kartı kapatır (geç çalışır)
// F6V (Cenk 2026-12-11: "pınarın kendisi geliyor ama sözü gelmeden kesilip hemen oyuna geçiyor"): basılı/sürükleyen
// parmak kartı hiç kapatmaz (süre kapatır); kahramanın balonu tam metinle en az okuma süresi kadar ekranda kalır.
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
const T_NAV = 120000,
  T_WAIT = 90000;
const FULL = 'boss,bossLine,hero,heroLine,vs';
/** READ.min (systems/speech.ts): en kısa cevabın bile okuma süresi (ms) */
const READ_MIN = 2500;
const b = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
try {
  for (const touch of [false, true]) {
    const tag = touch ? 'dokunma' : 'fare';
    const ctx = await b.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 2,
      hasTouch: touch,
      isMobile: touch,
    });
    const pg = await ctx.newPage();
    pg.setDefaultNavigationTimeout(T_NAV);
    pg.setDefaultTimeout(T_WAIT);
    pg.on('pageerror', (e) => errs.push(`${tag} PAGE ${e.message}`));
    pg.on('console', (m) => {
      if (m.type() === 'error') errs.push(`${tag} ${m.text()}`);
    });
    const cdp = touch ? await ctx.newCDPSession(pg) : null;
    /** parmak/fare: bas, sürükle, kaldır */
    const down = async (x, y) => {
      if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      else {
        await pg.mouse.move(x, y);
        await pg.mouse.down();
      }
    };
    const move = async (x, y) => {
      if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
      else await pg.mouse.move(x, y);
    };
    const up = async () => {
      if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      else await pg.mouse.up();
    };
    const frames = async (n) => {
      const f0 = await pg.evaluate(() => window.__ofis.loop.frame);
      await pg.waitForFunction((f) => window.__ofis.loop.frame >= f, f0 + n);
    };
    // temiz kayıt (bossMet boş): Survivor'da her boss ilk karşılaşmada tam giriş
    await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
    await pg.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem(
        'of_save_phaser_v1',
        JSON.stringify({ schema: 8, seenTut: true, seenProlog: true, day: 1, runs: 1, wins: 1, bossMet: {} }),
      );
    });
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7 }),
    );
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'));
    await pg.waitForFunction(() => window.__ofis.scene.getScene('Game').rt > 0.5);

    /** kart açıkken her karede olayları kaydet; kart silinince son durumu yaz */
    const watch = () =>
      pg.evaluate(() => {
        const w = (window.__vsw = {
          seen: false,
          ev: [],
          closed: false,
          el: 0,
          hold: 0,
          timer: null,
          downs: [],
        });
        // her basışı oyunun gördüğü anda kaydet (kartın saati + geçiş açık mıydı): kartı kapatan dokunuşun geçiş
        // açıldıktan sonra başladığını testin kendi zamanlamasından bağımsız doğrulamak için (yük altında yarış)
        const U = window.__ofis.scene.getScene('UI'),
          onDown = () => {
            const I = U.intro;
            if (I?.active) w.downs.push({ el: Math.round(I.getData('el')), armed: !!I.getData('armed') });
          };
        U.input.on('pointerdown', onDown);
        const tick = () => {
          const I = window.__ofis.scene.getScene('UI').intro;
          if (I?.active) {
            w.seen = true;
            w.ev = I.getData('events').filter((e) => !e.startsWith('fx:'));
            w.el = I.getData('el');
            w.hold = I.getData('holdMs');
            w.timer = I.getData('holdEv')?.getProgress?.() ?? null;
            w.short = I.getData('short');
            w.armed = !!I.getData('armed');
            w.replyRead = I.getData('replyRead');
            w.at = { ...I.getData('evAt') };
            w.by = I.getData('closeBy') ?? null;
          } else if (w.seen) {
            w.closed = true;
            U.input.off('pointerdown', onDown);
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    const boss = (type, t, time) =>
      pg.evaluate(
        ([type, t, time]) => {
          const G = window.__ofis.scene.getScene('Game');
          for (const e of G.bosses) if (!e.dead) G.kill(e, true);
          [...G.timeline.due(t + 0.05)];
          G.t = t + 0.01;
          G.p.maxHp = G.p.hp = 1e6;
          G.doEvent({ t, do: 'boss', type, time, quote: '' });
        },
        [type, t, time],
      );
    // F6V: cevaplı kartı tuş cevap okunmadan kapatmaz; süre kapatır (erken Enter arkadaki HUD düğmesine düşmesin)
    const closeAll = async () => {
      await pg.waitForFunction(
        () => !window.__ofis.scene.getScene('UI').intro && !window.__ofis.scene.getScene('Game').revealing,
      );
    };

    // 1) sürekli basılı sürükleme: parmak boss'tan önce basar, kart boyunca dolaşır, kalkmaz
    await down(201, 600);
    await frames(3);
    await watch();
    await boss('kuyruk', 300, '12:00');
    await pg.waitForFunction(() => window.__vsw.seen);
    for (let i = 0; !(await pg.evaluate(() => window.__vsw.closed || window.__vsw.ev.includes('vs'))); i++) {
      await move(150 + (i % 10) * 10, 560 + (i % 7) * 12);
      await frames(1);
    }
    let w = await pg.evaluate(() => window.__vsw);
    ok(
      !w.closed && w.ev.join() === FULL && !w.short,
      `${tag} 1: basılı sürüklerken tam sıra kapanmadan bitti (${JSON.stringify(w)})`,
    );
    await up();
    await frames(3);
    w = await pg.evaluate(() => window.__vsw);
    ok(!w.closed, `${tag} 1: önceden basılı parmağın kalkması kartı kapatmaz`);
    await closeAll();
    /** kahramanın balonu tam metinle ≥ okuma süresi ekranda, kart cevap okunmadan kapanmadı (F6V) */
    const readOk = (w) =>
      w.at.replyTyped != null &&
      w.at.close != null &&
      w.at.close - w.at.replyTyped >= READ_MIN &&
      w.at.close >= w.replyRead - 1;

    // 1b) F6V: basılı joystick kart sonuna dek: sürükleyen parmak kartı kapatmaz, süre kapatır; cevap okunur
    await down(201, 600);
    await frames(3);
    await watch();
    await boss('bedo', 566.67, '14:40');
    await pg.waitForFunction(() => window.__vsw.seen);
    for (let i = 0; !(await pg.evaluate(() => window.__vsw.closed || !!window.__vsw.by)); i++) {
      await move(150 + (i % 10) * 10, 560 + (i % 7) * 12);
      await frames(1);
    }
    await pg.waitForFunction(() => window.__vsw.closed);
    w = await pg.evaluate(() => window.__vsw);
    ok(
      w.by === 'timer' && w.ev.join() === FULL && readOk(w),
      `${tag} 1b: basılı joystick kartı kapatmaz; Pınar'ın balonu tam metinle ≥ okuma süresi (yazıldı ${Math.round(w.at.replyTyped)} → kapandı ${Math.round(w.at.close)} ms, plan ${w.replyRead}; ${w.by})`,
    );
    await up();
    await closeAll();

    // 2) kart açılmadan basılı parmak, kart açılınca kalkar ve hemen yeniden basar (refleks): kart kapanmaz
    await down(201, 600);
    await frames(3);
    await watch();
    await boss('can', 433.34, '13:20');
    await pg.waitForFunction(() => window.__vsw.seen);
    const lifts = [];
    // geçiş açılana dek (VS damgası ve cevap okunduktan sonra) yeni dokunuşlar kartı kapatmamalı; F6V: refleks
    // cevap yazılıp bittikten sonra da sürer (eskiden damga + 0,3 sn'de açılıyor, Pınar'ın sözü okunmadan kesiliyordu)
    for (let i = 0; i < 80 && !(await pg.evaluate(() => window.__vsw.closed || window.__vsw.armed)); i++) {
      // kart açıkken kaldır-bas: sürüklemeye devam refleksi (her biri birkaç kare)
      await up();
      await frames(2);
      // yalnız geçiş kapalıyken yeniden bas (açıldıktan sonra başlayan dokunuş kapatır: senaryo 3)
      if (await pg.evaluate(() => window.__ofis.scene.getScene('UI').intro?.getData('armed'))) break;
      await down(190 + (i % 8) * 6, 610);
      await frames(4);
      await move(200 + (i % 8) * 6, 590);
      lifts.push(await pg.evaluate(() => window.__vsw.el));
    }
    await up().catch(() => {});
    await pg.waitForFunction(() => window.__vsw.closed || window.__vsw.ev.includes('vs'));
    w = await pg.evaluate(() => window.__vsw);
    // cevaplı kartta geçiş cevap okununca açılır, süre de o an dolabilir: kapandıysa yalnız süre, cevap okunduktan sonra.
    // Yük altında (load 40) döngünün "geçiş açık mı" sorusu ile yeniden basış arasında saniyeler geçebiliyor: basış
    // geçiş açıldıktan SONRA başlarsa kartı kapatması doğru (senaryo 3). O yüzden dokunuşla kapanış, kapatan basışı
    // oyun geçiş açıkken gördüyse ve cevap okunduysa kabul; geçiş öncesi başlayan basışın kapatması yine kırmızı.
    const lastDown = w.downs.at(-1);
    ok(
      (!w.closed ||
        (w.by === 'timer' && readOk(w)) ||
        (w.by === 'tap' && lastDown?.armed === true && readOk(w))) &&
        w.ev.join() === FULL &&
        w.at.replyTyped != null,
      `${tag} 2: kart açıkken kaldır-bas refleksi tam sırayı kesmez (dokunuşlar el ${lifts.map(Math.round).join('/')} ms; ${JSON.stringify(w)})`,
    );

    // 3) VS'den sonra (geçiş açıldı) yeni dokunuş kartı kapatır
    await pg.waitForFunction(() => window.__vsw.closed || window.__vsw.armed);
    if (!(await pg.evaluate(() => window.__vsw.closed))) {
      await down(201, 650);
      await frames(2);
      await up();
    }
    await pg.waitForFunction(() => window.__vsw.closed, null, { timeout: 15000 }).catch(() => {});
    w = await pg.evaluate(() => window.__vsw);
    // cevaplı kartta geçiş cevap okununca açılır, süre de çoğu zaman o an dolar: dokunuş ya da süre kapatır
    ok(
      w.closed && (w.by === 'tap' || w.by === 'timer') && readOk(w),
      `${tag} 3: VS ve cevap okunduktan sonra dokunuş kartı kapatır (${JSON.stringify(w)})`,
    );
    await pg.waitForFunction(() => !window.__ofis.scene.getScene('Game').revealing);
    await ctx.close();
  }
} catch (e) {
  fails.push('HATA ' + (e?.stack || e));
  console.log('FAIL', e?.stack || e);
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs));
process.exit(fails.length || errs.length ? 1 : 0);
