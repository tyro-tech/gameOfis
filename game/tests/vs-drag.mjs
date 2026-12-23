#!/usr/bin/env node
// Boss VS kartı oyuncu parmağı/faresi basılıyken yarıda kesilmesin (Cenk 2026-12-09, canlı: "boss çıkışı yarıda
// kesiliyor, bossun lafı geliyor sonra kesilip oyuna devam ediyor"). Önce: npm run game:build. Sessiz (?test,
// --mute-audio, of_mute=1). Gerçek akış (manual yok). Bekleme: koşul + üst sınır, sabit süre bütçesi yok.
// Senaryolar (fare ve dokunmatik, `hasTouch` + CDP dokunuş olayları):
//   1) sürekli basılı sürüklerken boss gelir: tam sıra boss → laf → kahraman → karşı laf → VS bitmeden kart kapanmaz
//   2) kart açılmadan basılan parmak kart açıkken kalkar ve yeniden basar: kartı yalnız geçiş açıldıktan (T30:
//      `VS.skipLock` 0,4 sn) SONRA başlayan dokunuş kapatır, önceden basılı parmağın kalkışı değil (D1)
//   3) geçiş açıldıktan sonra yeni dokunuş kartı hemen kapatır (T30, Cenk 2026-12-19: "telefonda geç diyebilmeliyim")
// F6V: basılı/sürükleyen parmak kartı hiç kapatmaz (süre kapatır); süre kapatırken kahramanın balonu tam metinle en az
// okuma süresi kadar ekranda kalır.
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
// anime girişi (imza → ad, 2026-12-22) tam kartın başında
const FULL = 'sign,title,boss,bossLine,hero,heroLine,vs';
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

    /** sürükleme döngüsünün üst sınırı: kart ilerlemezse sonsuz beklemek yerine son durumla düşer */
    let t0 = 0;
    const alive = async (i) => {
      if (!i) t0 = Date.now();
      if (Date.now() - t0 > 2 * T_WAIT)
        throw new Error(`${tag}: kart ilerlemedi ${JSON.stringify(await pg.evaluate(() => window.__vsw))}`);
    };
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
    const boss = async (type, t, time) => {
      // test saati atlar: sahne sayfası önce gelsin (oyunda boss'tan 90 oyun sn'si önce kendiliğinden)
      await pg.waitForFunction((type) => {
        window.__ofis.scene.getScene('UI').warmBoss([type]);
        return window.__ofis.textures.exists(`ent_${type}`);
      }, type);
      await pg.evaluate(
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
    };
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
      await alive(i);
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
      await alive(i);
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

    // 2) kart açılmadan basılı parmak, kart açılınca kalkar ve yeniden basar: geçiş açılmadan (0,4 sn) başlayan basış
    // ya da önceden basılı parmağın kalkışı kapatmaz; kapatan dokunuş oyunun gördüğü anda geçiş açıktı (D1, T30)
    await down(201, 600);
    await frames(3);
    await watch();
    await boss('can', 433.34, '13:20');
    await pg.waitForFunction(() => window.__vsw.seen);
    for (let i = 0; i < 80 && !(await pg.evaluate(() => window.__vsw.closed)); i++) {
      await up();
      await frames(2);
      if (await pg.evaluate(() => window.__vsw.closed)) break;
      await down(190 + (i % 8) * 6, 610);
      await frames(2);
    }
    await up().catch(() => {});
    await pg.waitForFunction(() => window.__vsw.closed);
    w = await pg.evaluate(() => window.__vsw);
    const lastDown = w.downs.at(-1);
    ok(
      (w.by === 'tap' && lastDown?.armed === true && w.at.close >= 400) || (w.by === 'timer' && readOk(w)),
      `${tag} 2: geçişi yalnız kilitten (0,4 sn) sonra kartta başlayan dokunuş yapar (${JSON.stringify({ by: w.by, close: w.at.close, downs: w.downs })})`,
    );
    await closeAll();

    // 3) T30: geçiş açılınca (0,4 sn) yeni dokunuş kartı hemen kapatır; boss ağır çekimi biter, boss sahada
    await watch();
    await boss('gm', 700, '16:00');
    await pg.waitForFunction(() => window.__vsw.armed || window.__vsw.closed);
    await down(201, 650);
    await frames(2);
    await up();
    await pg.waitForFunction(() => window.__vsw.closed, null, { timeout: 15000 }).catch(() => {});
    w = await pg.evaluate(() => window.__vsw);
    const g3 = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      return { slowmo: G.slowmo, boss: G.bosses.some((e) => !e.dead && !e.seg) };
    });
    ok(
      w.closed && w.by === 'tap' && w.at.close < w.hold && g3.slowmo <= 0 && g3.boss,
      `${tag} 3: kilitten sonra dokunuş kartı geçer, ağır çekim biter, boss sahada (${JSON.stringify({ by: w.by, close: w.at?.close, hold: w.hold, ...g3 })})`,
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
