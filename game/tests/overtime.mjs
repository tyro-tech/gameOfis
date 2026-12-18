#!/usr/bin/env node
// Fazla Mesai headless testi (docs/design/overtime-mode.md §10). Önce: npm run game:build. Sessiz (?test, --mute-audio).
// - Cenk 2026-12-18 (docs/design/2026-12-18-overtime-extension.md): Fazla Mesai ayrı mod değil, 18:00 "Kal?" uzantısı.
//   Başlıkta FM girişi yok; eski `prefs.mode` 'overtime' göçer; 12+ uyarısı ilk "Kal?" kartında.
// - "Kal" girişiyle tam koşu: 18:00 → 24:00 → Sabahla → 09:00 (dayanıklı + güçlü bot; koşul + üst sınır, sabit süre
//   bütçesi yok): boss sırası, lanet birikimi, nefes kartında dünya donuk, saat iş yüküne bağlı, §8 tavanları, rekor.
// - Kal? kartı (Cenk 2026-12-02): temiz kayıtta da her kazanılan gün sonrası çıkar; eğitim gününde çıkmaz.
// - "Kal": gün kazanılmış ve primi ödenmişken fazla mesai; ölüm günü geri almaz, prim yarı.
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
const b = await chromium.launch({ args: ['--mute-audio'] });
try {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  /** temiz kayıt (isteğe bağlı başlangıç kaydı) → Title */
  const fresh = async (save) => {
    await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
    await pg.evaluate((save) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      if (save) localStorage.setItem('of_save_phaser_v1', JSON.stringify(save));
    }, save ?? null);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
  };
  const titleHasOt = () =>
    pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .children.list.some((c) => c.list?.some?.((t) => t.text === 'Fazla Mesai')),
    );
  /** Başlıkta: segmente dokun (etiket metniyle) ya da düğmeye bas; görünür başlat düğmelerini döner */
  const titleTap = (what) =>
    pg.evaluate((what) => {
      const T = window.__ofis.scene.getScene('Title'),
        conts = [],
        walk = (l) =>
          l.forEach((o) => {
            if (o.list) {
              conts.push(o);
              walk(o.list);
            }
          });
      walk(T.children.list);
      const find = (txt) => {
        for (const c of conts) {
          const i = c.list.findIndex((o) => o.text === txt);
          if (i >= 0) return { c, i };
        }
        return null;
      };
      if (what.seg) {
        const f = find(what.seg);
        f?.c.list[f.i - 1].emit('pointerup'); // segment zemini metnin hemen önünde
      }
      if (what.btn) find(what.btn)?.c.list[0].emit('pointerup');
      const vis = (txt) => {
        const f = find(txt);
        return !!f && f.c.visible;
      };
      const prefs = JSON.parse(localStorage.getItem('of_save_phaser_v1') ?? '{}').prefs;
      return {
        start: vis('MESAİYE BAŞLA'),
        ot: vis('FAZLA MESAİYE BAŞLA'),
        segs: conts.reduce((n, c) => n + c.list.filter((o) => /^\d.*dk$/.test(o.text ?? '')).length, 0),
        // tercihler kayıtta (schema 5: mod `prefs.mode` survivor | overtime; F6B: tempo alanı yok)
        mode: prefs?.mode === 'overtime' ? 'ot' : prefs?.mode ? 'quick' : null,
        pace: prefs ? 'pace' in prefs : null,
      };
    }, what);

  // --- Cenk 2026-12-18: Fazla Mesai ayrı mod değil (18:00 "Kal?" uzantısı): başlıkta FM girişi yok; eski tercih göçer ---
  await fresh({ prefs: { mode: 'overtime', persona: 'mahmut' }, ot: { warned: true, runs: 2 } });
  const m0 = await titleTap({});
  ok(
    !(await titleHasOt()) && m0.segs === 0 && m0.start && !m0.ot,
    `başlıkta Fazla Mesai segmenti/düğmesi yok, tek MESAİYE BAŞLA (${JSON.stringify(m0)})`,
  );
  const mig = await pg.evaluate(() => {
    window.__ofis.scene.getScene('Title'); // kayıt açılışta normalize edildi; yazınca göç kalıcı
    const S = JSON.parse(localStorage.getItem('of_save_phaser_v1') ?? '{}');
    return { mode: S.prefs?.mode ?? null, runs: S.ot?.runs ?? null };
  });
  ok(
    mig.mode !== 'overtime' && mig.runs === 2,
    `eski overtime tercihi kalmadı, FM kaydı korundu (${JSON.stringify(mig)})`,
  );

  // --- Kal? kartı: openForAll iken temiz kayıtta da çıkar (Cuma beklemez); eğitim gününde çıkmaz ---
  const askOn = async (data) => {
    await fresh();
    await pg.evaluate((data) => window.__ofis.scene.getScene('Title').scene.start('Game', data), data);
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
    return pg.evaluate(async () => {
      const G = window.__ofis.scene.getScene('Game');
      let ask = 0,
        over = 0;
      G.events.on('otAsk', () => ask++);
      G.events.on('over', () => over++);
      G.end(true);
      // kart ya da akşam akışı: biri gelene dek (yükte oyun saati yavaş akar; koşul + üst sınır)
      for (let i = 0; i < 400 && !ask && !over; i++) {
        const g = window.__ofis;
        if (g.scene.isActive('Cut')) g.scene.getScene('Cut').end();
        await new Promise((r) => setTimeout(r, 50));
      }
      await new Promise((r) => setTimeout(r, 100));
      const U = window.__ofis.scene.getScene('UI'),
        texts = [],
        walk = (l) => l.forEach((o) => (o.list ? walk(o.list) : o.text && texts.push(String(o.text))));
      walk(U.children.list);
      return {
        ask,
        over,
        open: JSON.parse(localStorage.getItem('of_save_phaser_v1')).ot?.open ?? false,
        warn: texts.some((t) => t.startsWith('12+')),
      };
    });
  };
  const lk = await askOn({ persona: 'pinar', seed: 5, manual: true });
  ok(
    lk.ask === 1 && lk.over === 0 && !lk.open,
    `Cuma kazanılmadan da "Kal?" kartı çıktı (${JSON.stringify(lk)})`,
  );
  ok(lk.warn, 'ilk "Kal?" kartında 12+ uyarısı var (eskiden başlık girişindeydi)');
  const tu = await askOn({ persona: 'pinar', seed: 5, manual: true, tutorial: true });
  ok(
    tu.ask === 0 && tu.over === 1,
    `eğitim gününde "Kal?" kartı yok, akşam akışı sürer (${JSON.stringify(tu)})`,
  );

  // --- "Kal" (ölçüt 9, 10): Cuma kazancı kilidi açar, kart çıkar; fazla mesaide ölüm günü geri almaz ---
  await fresh({ seenTut: true, seenProlog: true, day: 4, runs: 4, wins: 4, earned: 400, gold: 50 });
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 6, manual: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  const st = await pg.evaluate(async () => {
    const G = window.__ofis.scene.getScene('Game'),
      S = () => JSON.parse(localStorage.getItem('of_save_phaser_v1'));
    let ask = 0,
      res = null,
      over = 0;
    G.events.on('otAsk', () => ask++);
    G.events.on('otOver', (m) => (res = m));
    G.events.on('over', () => over++);
    G.w.latte = 5; // build (fazla mesaide alınır, kayda geçmemeli)
    G.end(true);
    for (let i = 0; i < 40 && !ask; i++) await new Promise((r) => setTimeout(r, 50));
    const after = S(),
      r = { ask, open: after.ot?.open, day: after.day, goldDay: after.gold, up: JSON.stringify(after.up) };
    // kartın "Kalıyorum" düğmesi (kilit kalkınca): ilk Kal 12+ onayını kayda yazar
    const U = window.__ofis.scene.getScene('UI'),
      kal = () => {
        let hit = null;
        const walk = (l) =>
          l.forEach((o) => {
            if (o.list) {
              if (o.list.some((t) => t.text === 'Kalıyorum')) hit = o;
              walk(o.list);
            }
          });
        walk(U.children.list);
        return hit;
      };
    for (let i = 0; i < 200 && !(kal()?.alpha === 1); i++) await new Promise((r) => setTimeout(r, 50));
    kal()?.list[0].emit('pointerup');
    r.warned = S().ot?.warned === true;
    r.started = !!G.ot && !G.over && G.ot.entry === 'stay' && G.w.latte === 5;
    G.p.hp = -100;
    G.p.revive = 0;
    G.step(1 / 20);
    for (let i = 0; i < 100 && G.dying && !G.dying.done; i++) G.step(1 / 20); // T24 ölüm anı (≈ 1 sn)
    for (let i = 0; i < 200 && G.firing && !G.firing.done; i++) G.step(1 / 20); // T25c kovulma (≈ 3,7 sn)
    for (let i = 0; i < 40 && !res; i++) await new Promise((r) => setTimeout(r, 50));
    const fin = S();
    r.how = res?.how;
    r.dayAfter = fin.day;
    r.upAfter = JSON.stringify(fin.up);
    r.otRuns = fin.ot?.runs;
    r.overBefore = over;
    G.dayDone(); // sonuç kartındaki "Devam" → akşam → tutanak
    for (let i = 0; i < 40 && over < 1; i++) await new Promise((r) => setTimeout(r, 50));
    r.overAfter = over;
    return r;
  });
  ok(
    st.ask === 1 && st.open === true,
    `Cuma kazancı kilidi yazdı, "Kal?" kartı çıktı (${JSON.stringify(st)})`,
  );
  ok(st.started, '"Kal": aynı build ile fazla mesai başladı');
  ok(st.warned, 'ilk "Kal" 12+ onayını kayda yazdı (ot.warned)');
  ok(st.how === 'dead' && st.dayAfter === 5 && st.day === 5, 'fazla mesaide ölüm günü geri almadı (gün 5)');
  ok(st.up === st.upAfter && st.otRuns === 1, 'ana oyuna güç taşınmadı (Özlük aynı), koşu kayda yazıldı');
  ok(st.overBefore === 0 && st.overAfter === 1, 'fazla mesai bitince günün tutanağı geldi');

  // --- "Kal" girişiyle tam koşu (ölçüt 2, 5, 6, 7, 8, 11, 12; 2026-12-18: başlık girişi kalktı) ---
  // ?test: Mülakat kapalı, Survivor gün motoru → "Kal" profili 'day' (6 saat + Sabahla; gerçek Survivor 3 saat + Sizi)
  await fresh({
    seenTut: true,
    seenProlog: true,
    day: 4,
    runs: 4,
    wins: 4,
    earned: 400,
    gold: 0,
    ot: { warned: true },
  });
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'mahmut', seed: 11, manual: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  // boss giriş balonu (UX 2026-12-02 P2-9): daktilo süreye bağlı, kart kapanmadan (3,8 sn) söz tam görünür
  const intro = await pg.evaluate(async () => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI'),
      q = 'Siz uyurken çalıştım. Uyumadınız mı? Gece vardiyası benim. Sizi ne tutuyor, maaş mı, umut mu?';
    G.events.emit('bossintro', { type: 'bedo', name: 'BEDO AI', time: '20:50', quote: q });
    await new Promise((r) => setTimeout(r, 2600));
    const texts = [];
    const walk = (o) => (o.list ? o.list.forEach(walk) : o.type === 'Text' && texts.push(o.text));
    if (U.intro) walk(U.intro);
    // F5M: vs-lines çifti varsa söz onun (bedo × mahmut); yoksa gelen quote
    const line = U.intro?.getData('line') || q;
    const full = texts.includes(line);
    // kart oyun saatiyle kapanır; yükte (load 35) 6 sn yetmedi → koşul + 30 sn üst sınır
    for (let i = 0; i < 300 && U.intro; i++) await new Promise((r) => setTimeout(r, 100));
    return { full, closed: !U.intro };
  });
  ok(intro.full && intro.closed, `boss giriş balonu 2,6 sn'de dolu, kart kapandı (${JSON.stringify(intro)})`);
  const run = await pg.evaluate(async () => {
    const G0 = window.__ofis.scene.getScene('Game');
    let asked = 0;
    G0.events.on('otAsk', () => asked++);
    const tEnd = G0.t;
    G0.end(true);
    for (let i = 0; i < 100 && !asked; i++) await new Promise((x) => setTimeout(x, 50));
    G0.otStay();
    const G = G0,
      dt = 1 / 20,
      R = G.ot.run,
      r = { intros: [], clocks: [], maxEn: 0, maxBul: 0, maxGem: 0, frozen: true, clock25: null, banners: 0 };
    let res = null;
    G.events.on('bossintro', (m) => r.intros.push(m.type + (R.bossType === 'board' ? ':board' : '')));
    G.events.on('otOver', (m) => (res = m));
    // bant damgası HUD saatiyle aynı (UX 2026-12-02 P1: sabit "17:00" yazıyordu); UIScene dinleyicisi önce çalışır
    const U = window.__ofis.scene.getScene('UI'),
      pad = (n) => String(n).padStart(2, '0'),
      clk = () => {
        const v = Math.max(0, Math.floor(R.clockMin())),
          late = R.night || v > 360,
          m = 18 * 60 + (late ? v : Math.min(360, v));
        return `${pad(late ? Math.floor(m / 60) % 24 : Math.floor(m / 60))}:${pad(m % 60)}`;
      };
    r.stampBad = [];
    r.stamps = 0;
    G.events.on('banner', (m) => {
      r.banners++;
      if (m.title.startsWith('05:40')) r.metro = R.hour;
      const bb = U.bannerBox;
      if (!bb?.active || bb.list[3]?.text !== m.title) return; // boss ayaktayken bant çıkmaz
      r.stamps++;
      if (bb.list[2].text !== clk()) r.stampBad.push(`${m.title}: ${bb.list[2].text} ≠ ${clk()}`);
      // F5G: şerit kartları sıraya alır; adımlar gerçek zamandan hızlı aktığından sıra boşalmaz. Bir sonraki bant
      // hemen görünsün (damgası çıktığı anın saatiyle ölçülsün) diye şerit boşaltılır; sıra tests/notice.mjs'te.
      U.clearNotices();
    });
    r.entry = G.ot.entry;
    r.dark = G.dark;
    r.t0 = G.t;
    r.tEnd = tEnd;
    r.asked = asked;
    const orig = G.recompute.bind(G);
    G.recompute = () => {
      orig();
      G.p.dtk = 0; // dayanıklı bot: akış testi (denge botu ayrı: MODE=overtime npm run game:balance)
      G.p.dmgMul *= 40;
    };
    G.recompute();
    let f = 0;
    for (; f < 200000 && !G.over; f++) {
      if (G.choosing) {
        G.choose(G.options[0]);
        continue;
      }
      if (R.phase === 'breather') {
        const rt = G.rt;
        G.step(dt);
        G.step(dt);
        if (G.rt !== rt) r.frozen = false;
        r.clocks.push(R.clockMin());
        // 24:00 kararı: Sabahla (00:00'dan devam); 7. saatin nefesinde Eve git
        // 24:00 kararı: Sabahla → 00:00'dan 09:00'a (GM) kadar
        if (R.final) r.midnight = G.ot.offer.length === 0;
        G.otPick(G.ot.offer[0] ?? null);
        continue;
      }
      // ilk %50 anı; aynı adımda birden çok öldürme yükü %50'nin biraz üstüne atlatabilir (rng yoluna bağlı)
      if (R.phase === 'horde' && R.hour === 2 && r.clock25 === null && R.load() >= 0.5) {
        r.clock25 = R.clockMin() - 60;
        r.load50 = R.load();
      }
      // yürü: düşmanlardan uzak, merkeze dön
      G.joy = { ox: 0, oy: 0, x: Math.cos(f / 90) * 44, y: Math.sin(f / 90) * 44 };
      G.step(dt);
      r.maxEn = Math.max(r.maxEn, G.en.length);
      r.maxBul = Math.max(r.maxBul, G.ebul.length);
      r.maxGem = Math.max(r.maxGem, G.gems.length);
    }
    for (let i = 0; i < 40 && !res; i++) await new Promise((x) => setTimeout(x, 50));
    const S = JSON.parse(localStorage.getItem('of_save_phaser_v1'));
    return {
      ...r,
      steps: f,
      res,
      hours: R.hoursDone,
      curses: R.curses,
      t: G.t,
      best: S.ot?.best,
      dawn: S.ot?.dawn,
      per: S.ot?.per?.mahmut,
      day: S.day,
      up: S.up,
      gold: S.gold,
    };
  });
  console.log('tam koşu', JSON.stringify({ ...run, clocks: run.clocks, res: run.res }));
  ok(
    run.asked === 1 && run.entry === 'stay' && run.t0 === 800,
    `"Kal" girişi: kart çıktı, aynı koşuda fazla mesai, 17:00 havuzu (t ${run.tEnd} → ${run.t0})`,
  );
  ok(
    run.res?.how === 'dawn' && run.res?.clock === '09:00' && run.hours === 16 && run.midnight === true,
    `24:00 kararı → Sabahla → 09:00 GM'ye dayandı: Sabahçı (${run.steps} adım)`,
  );
  ok(
    JSON.stringify(run.intros) ===
      JSON.stringify([
        ...['kuyruk', 'can', 'bedo', 'gm', 'm55', 'gm:board'],
        ...['kuyruk', 'can', 'bedo', 'gm', 'm55', 'gm:board'],
        ...['kuyruk', 'can', 'bedo', 'gm'],
      ]),
    `boss sırası §1 + Yönetim Kurulu, Sabahla'da başa sarar, 09:00 GM (${run.intros.join(',')})`,
  );
  ok(
    run.curses.length === 5 && new Set(run.curses).size === 5,
    `lanetler birikti: 5 aktif (${run.curses.join(',')})`,
  );
  ok(run.frozen, 'nefes kartı açıkken dünya donuk');
  ok(
    run.stamps > 10 && run.stampBad.length === 0,
    `bant damgası oyun saati (${run.stamps} bant; ${run.stampBad.slice(0, 3).join(' | ')})`,
  );
  ok(
    JSON.stringify(run.clocks) === JSON.stringify(Array.from({ length: 15 }, (_, i) => (i + 1) * 60)) &&
      run.metro === 12,
    `nefeste saat (XX+1):00, 05:40 duyurusu (${run.clocks})`,
  );
  ok(
    // örnekleme adımı yükü %50'nin biraz üstünde yakalayabilir (yük altında); kural saat = 50 × yük
    run.clock25 === Math.floor(50 * run.load50) && run.clock25 >= 25 && run.clock25 <= 28,
    `iş yükü %50'de saat XX:25 (${run.clock25}; yük ${run.load50?.toFixed(3)})`,
  );
  ok(
    run.maxEn <= 190 && run.maxBul <= 80 && run.maxGem <= 150,
    `tavanlar: düşman ${run.maxEn}/190, mermi ${run.maxBul}/80, kâğıt ${run.maxGem}/150`,
  );
  ok(
    run.best?.min === 900 && run.per?.min === 900 && run.best?.persona === 'mahmut' && run.dawn === 1,
    'rekor: genel ve persona 09:00, Sabahçı kaydı',
  );
  ok(
    run.day === 5 && JSON.stringify(run.up) === '{}' && run.gold > 0,
    `gün primi + FM primi; gün 5 (Cuma kazanıldı, FM günü ilerletmez), Özlük boş, ₺${run.gold}`,
  );
} catch (e) {
  fails.push(String(e));
  console.error(e);
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs.slice(0, 8)));
process.exit(fails.length || errs.length ? 1 : 0);
