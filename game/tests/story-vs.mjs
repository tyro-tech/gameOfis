#!/usr/bin/env node
// Hikâye modunda boss VS girişi ve saat kuralı (kart F5O). Önce: npm run game:build. Sessiz (?test, --mute-audio,
// of_mute=1). Gerçek akış (manual yok: giriş kartı dünyayı ve saati gerçekten dondurur). Bekleme: koşul + üst sınır,
// sabit süre bütçesi yok; boss'un saati tuttuğu oyun karesi sayısıyla ölçülür.
// - 5 boss'un (Hayro, İK, Bedo, CEO, Kilitçioğlu) her biri Hikâye'de ilk kez: tam VS
//   sırası boss → laf → kahraman → karşı laf → VS (Survivor'da çok kez görülmüş olsa da; sayaç mod başına)
// - kart açıkken saat ve dünya donuk (düşman yerinde, `cutting`)
// - kart kapandıktan sonra boss yaşarken saat ilerlemez ve mesai bitmez; boss ölünce saat yeniden akar
// - T30 (Cenk 2026-12-19): Enter kartı geçer (kilit 0,4 sn): kart süreden önce kapanır, ağır çekim biter (normal hız),
//   boss sahada; ilk boss'ta Esc de geçer ve molayı açmaz
// - sayaç `story:<tür>` anahtarıyla yazılır; aynı boss Hikâye'de 3. kez: kısa sürüm; F6V: kahraman girince cevabını
//   tam metinle söyler ve kart cevap okunana dek açık (eskiden sessiz girip ~1 sn'de kapanıyordu: "sözü gelmeden kesildi")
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
/** READ.min (systems/speech.ts): en kısa cevabın bile okuma süresi (ms) */
const READ_MIN = 2500;
const BOSSES = [
  ['kuyruk', 300, '12:00'],
  ['can', 433.34, '13:20'],
  ['bedo', 566.67, '14:40'],
  ['gm', 700, '16:00'],
  ['m55', 891, '17:55'],
];
const b = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
try {
  const pg = await b.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
  pg.setDefaultNavigationTimeout(T_NAV);
  pg.setDefaultTimeout(T_WAIT);
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  /** kayıtla aç (bayrak: mod menüsünden Hikâye, hub.mjs ile aynı), Hikâye mesaisi başlat */
  const startStory = async (sv, seed) => {
    await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, sv);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
    await pg.evaluate((seed) => {
      window.__flow.story = true;
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed });
    }, seed);
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'));
    await pg.waitForFunction(() => window.__ofis.scene.getScene('Game').rt > 0.5);
    return pg.evaluate(() => window.__ofis.scene.getScene('Game').cfg.mode);
  };
  // Survivor'da ve Fazla Mesai'de her boss 5 kez görülmüş: Hikâye'de yine tam giriş vermeli (sayaç mod başına)
  const met0 = {};
  for (const k of ['kuyruk', 'can', 'bedo', 'gm', 'm55']) met0[`survivor:${k}`] = met0[`overtime:${k}`] = 5;
  const SAVE = { schema: 9, seenTut: true, seenProlog: true, day: 1, runs: 1, wins: 1, bossMet: met0 };
  const mode = await startStory(SAVE, 42);
  ok(mode === 'story', `Hikâye modunda başladı (${mode})`);

  /** n oyun karesi geçsin */
  const frames = async (n) => {
    const f0 = await pg.evaluate(() => window.__ofis.loop.frame);
    await pg.waitForFunction((f) => window.__ofis.loop.frame >= f, f0 + n);
  };
  /** sahadaki boss'ları ödülsüz kaldır, saati olaya al, kahraman ölmesin */
  const setup = (t) =>
    pg.evaluate((t) => {
      const G = window.__ofis.scene.getScene('Game');
      for (const e of G.bosses) if (!e.dead) G.kill(e, true);
      [...G.timeline.due(t + 0.05)]; // aradaki olaylar ve boss'un kendi olayı düşer (üreteç tüketilmeli); eylem elle
      G.t = t + 0.01;
      G.p.maxHp = G.p.hp = 1e6;
    }, t);

  /**
   * Boss'a 60 oyun sn'si kala saati tut: oyun sahne sayfasını kendisi getirir (UIScene.warmBoss, WARM_AHEAD 90). Test
   * saati atladığı için beklemezse kart büstle açılır (sayfa geç kalınca doğru davranış, ama burada tam giriş ölçülür).
   */
  const approach = async (type) => {
    await pg.waitForFunction(
      (type) => {
        const G = window.__ofis.scene.getScene('Game'),
          e = G.timeline.peek(0, 1e4).find((e) => e.do === 'boss' && e.type === type);
        if (e) {
          for (const b of G.bosses) if (!b.dead) G.kill(b, true);
          [...G.timeline.due(e.t - 60)];
          G.t = e.t - 60;
          G.p.maxHp = G.p.hp = 1e6;
        }
        return window.__ofis.textures.exists(`ent_${type}`);
      },
      type,
      { polling: 50 },
    );
  };

  for (const [type, t, time] of BOSSES) {
    await approach(type);
    await setup(t);
    await frames(2);
    // olay: ara sahne olmadan doğrudan eylem (sahneler dialog.mjs'te); kart açılınca saat ve dünya donar
    await pg.evaluate(
      ([type, t, time]) => {
        const G = window.__ofis.scene.getScene('Game');
        G.p.maxHp = G.p.hp = 1e6;
        G.doEvent({ t, do: 'boss', type, time, quote: '' });
      },
      [type, t, time],
    );
    await pg.waitForFunction(() => !!window.__ofis.scene.getScene('UI').intro);
    const before = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      return { t: G.t, en: G.en.slice(0, 8).map((e) => [e.x, e.y]) };
    });
    await pg.waitForFunction(
      () => window.__ofis.scene.getScene('UI').intro?.getData('events')?.includes('vs'),
      null,
      { timeout: T_WAIT },
    );
    const card = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        I = window.__ofis.scene.getScene('UI').intro;
      return {
        ev: I.getData('events').filter((e) => !e.startsWith('fx:')),
        fx: I.getData('events').filter((e) => e.startsWith('fx:')),
        short: I.getData('short'),
        line: I.getData('line'),
        reply: I.getData('reply'),
        t: G.t,
        en: G.en.slice(0, 8).map((e) => [e.x, e.y]),
        cutting: G.cutting,
        world: G.clk.world,
      };
    });
    const still = JSON.stringify(card.en) === JSON.stringify(before.en);
    ok(
      card.ev.join() === 'sign,title,boss,bossLine,hero,heroLine,vs' &&
        !card.short &&
        !!card.line &&
        !!card.reply,
      `${type}: Hikâye'de ilk kez tam VS anime girişi → boss → laf → kahraman → karşı laf → VS (${JSON.stringify({ ev: card.ev, fx: card.fx, line: card.line, reply: card.reply })})`,
    );
    ok(
      card.t === before.t && still && card.cutting && card.world,
      `${type}: kart açıkken saat ve dünya donuk (t ${before.t} → ${card.t}, düşman yerinde ${still})`,
    );
    // T30: kart kapanana dek izle; VS damgasından sonra Enter (ilk boss'ta Esc) kartı geçer
    await pg.evaluate(() => {
      const I = window.__ofis.scene.getScene('UI').intro,
        w = (window.__rd = { at: I.getData('evAt'), hold: I.getData('holdMs'), by: null });
      const tick = () => {
        if (!I.active) return;
        w.by = I.getData('closeBy') ?? w.by;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const key = type === BOSSES[0][0] ? 'Escape' : 'Enter';
    await pg.keyboard.press(key);
    await pg.waitForFunction(
      () => !window.__ofis.scene.getScene('UI').intro && !window.__ofis.scene.getScene('Game').revealing,
      null,
      { timeout: T_WAIT },
    );
    const rd = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      return {
        ...window.__rd,
        slowmo: G.slowmo,
        paused: G.paused,
        boss: G.bosses.some((e) => !e.dead && !e.seg),
      };
    });
    ok(
      rd.by === 'key' && rd.at.close < rd.hold && rd.slowmo <= 0 && !rd.paused && rd.boss,
      `${type}: ${key} kartı geçti, ağır çekim bitti, mola açılmadı, boss sahada (kapandı ${Math.round(rd.at.close)} / ${rd.hold} ms, ${JSON.stringify({ by: rd.by, slowmo: rd.slowmo, paused: rd.paused, boss: rd.boss })})`,
    );
    // kart kapandı, boss sahada: saat bekler (boss kilidi), mesai bitmez
    const h0 = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.p.hp = G.p.maxHp;
      return { t: G.t, rt: G.rt, holders: G.clk.holders() };
    });
    // sabit kare değil: simülasyon en az 1 sn ilerlesin (yükte kare başına adım azalır)
    await pg.waitForFunction((rt) => window.__ofis.scene.getScene('Game').rt > rt + 1, h0.rt, {
      timeout: T_WAIT,
    });
    const h1 = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      return {
        t: G.t,
        rt: G.rt,
        over: G.over,
        alive: G.bosses.some((e) => !e.dead && !e.seg),
        dbg: {
          cut: G.cutting,
          ch: G.choosing,
          pz: G.paused,
          rv: G.revealing,
          act: G.scene.isActive(),
          hold: G.clk.holders(),
          cuts: window.__ofis.scene.isActive('Cut'),
        },
      };
    });
    ok(
      h1.alive && h1.t === h0.t && h1.rt > h0.rt + 1 && !h1.over && h0.holders.includes('boss'),
      `${type}: boss yaşarken saat ilerlemez (t ${h0.t} → ${h1.t}, rt +${(h1.rt - h0.rt).toFixed(2)}, kilit ${h0.holders.join('+')}, ${JSON.stringify(h1.dbg)})`,
    );
    if (type !== 'm55') {
      // boss ölünce saat yeniden akar (m55 son: ölünce mesai biter, aşağıda)
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game');
        for (const e of G.bosses) if (!e.dead) G.kill(e, true);
        G.en.length = 0;
      });
      const t2 = await pg.evaluate(() => window.__ofis.scene.getScene('Game').t);
      await pg.waitForFunction((t) => window.__ofis.scene.getScene('Game').t > t + 0.2, t2, {
        timeout: T_WAIT,
      });
      ok(true, `${type}: boss gidince saat akıyor`);
    }
  }
  // son boss da gidince mesai biter (gün sonuna kadar simüle: saat 18:00'e ulaşır)
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    for (const e of G.bosses) if (!e.dead) G.kill(e, true);
  });
  await pg.waitForFunction(
    () => {
      const G = window.__ofis.scene.getScene('Game');
      return !G?.scene.isActive() || G.over || G.t >= 900;
    },
    null,
    { timeout: T_WAIT },
  );
  ok(true, 'Kilitçioğlu gidince mesai 18:00 oldu');
  // gün sonu kaydı: sayaç mod başına (story:<tür> 1), Survivor/Fazla Mesai sayacı dokunulmadı
  await pg
    .waitForFunction(
      () => JSON.parse(localStorage.getItem('of_save_phaser_v1') || '{}').bossMet?.['story:m55'] === 1,
      null,
      { timeout: T_WAIT },
    )
    .catch(() => {});
  const sv = await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1') || '{}'));
  const met = sv.bossMet ?? {};
  ok(
    ['kuyruk', 'can', 'bedo', 'gm', 'm55'].every(
      (k) => met[`story:${k}`] === 1 && met[`survivor:${k}`] === 5,
    ),
    `sayaç mod başına: story:<tür> 1, Survivor'unki dokunulmadı (${JSON.stringify(met)})`,
  );

  // aynı boss Hikâye'de 3. kez: kısa sürüm, VS damgası yok; F6V: kahraman girer ve cevabını tam metinle söyler, kart
  // cevap okunana dek açık (Cenk canlıda: "pınarın kendisi geliyor ama sözü gelmeden kesilip hemen oyuna geçiyor")
  await startStory({ ...SAVE, bossMet: { ...met0, 'story:can': 2 } }, 7);
  const short = await pg.evaluate(async () => {
    const S = window.__ofis.scene,
      G = S.getScene('Game');
    G.p.maxHp = G.p.hp = 1e6;
    G.doEvent({ t: 433.34, do: 'boss', type: 'can', time: '13:20', quote: '' });
    const U = S.getScene('UI');
    for (let i = 0; i < 200 && !U.intro; i++) await new Promise((r) => setTimeout(r, 20));
    const I = U.intro,
      o = {
        short: I?.getData('short'),
        holdMs: I?.getData('holdMs'),
        reply: I?.getData('reply'),
        read: I?.getData('replyRead'),
        at: I?.getData('evAt'),
      };
    let ev = [];
    for (let i = 0; i < 600 && U.intro; i++) {
      ev = [...(U.intro.getData('events') ?? [])]; // kapanınca kart yok edilir: son hâli
      o.by = U.intro.getData('closeBy') ?? o.by;
      await new Promise((r) => setTimeout(r, 20));
    }
    o.ev = ev.filter((e) => !e.startsWith('fx:'));
    o.closed = !U.intro;
    return o;
  });
  ok(
    short.short &&
      short.ev.join() === 'boss,bossLine,hero,heroLine' &&
      !!short.reply &&
      short.at.replyTyped != null &&
      short.at.close - short.at.replyTyped >= READ_MIN &&
      short.at.close >= short.read - 1 &&
      short.holdMs < 6000 &&
      short.closed,
    `Hikâye'de 3. karşılaşma: kısa VS (damga yok), kahraman cevabını tam metinle ≥ okuma süresi söyler (${JSON.stringify(short)})`,
  );
} catch (e) {
  fails.push('HATA ' + (e?.stack || e));
  console.log('FAIL', e?.stack || e);
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs));
if (fails.length || errs.length) {
  console.log(`\n${fails.length} kontrol başarısız`);
  process.exit(1);
}
// npx'in alt süreci (vite) boruyu açık tutabilir: GitHub'da test bitti ama süreç kapanmadı (2026-12-22)
process.exit(0);
