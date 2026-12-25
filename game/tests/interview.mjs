#!/usr/bin/env node
// Survivor Mülakat Günü headless testi (ADR 0022). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// 1) Aday etiketleri: Survivor + mülakat açıkken "ADAY DOSYASI", "ADAY: <ad>", İÇ İLAN; mülakat kapalıyken (?iv=0)
//    bugünkü "PERSONEL DOSYASI" ve düz lakap.
//    Mekân seçimi: yalnız Survivor'da kat düğmesi; sayfa, kayıt, kademe, "Tekrar başvur" ve Günün Vakası'nın katı.
// 2) Tam run (gün bitene kadar simülasyon, süre bütçesi yok): mülakat kartı (dünya donuk, dokununca geçer) → 09:00–18:00
//    saat senaryosu (imza olaylar, elitler, 4 boss + mülakatçı; saat boss için durmaz, m55 ≤ 20 gerçek sn) → 18:00
//    ekran temizlenir + Sizi Ararız (VS girişi) → temas run'ı bitirir → "Aday Değerlendirme Formu".
// 3) Gizli son: Sizi Ararız devrilir → panel + balon, Sicil sayacı.
// Kareler: node game/tests/interview.mjs --shots <klasör>
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';
import { applyInject, createLoadProbe, scaled } from './load-scale.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const si = process.argv.indexOf('--shots');
const SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const data = (f) => JSON.parse(readFileSync(path.join(gameDir, 'src/data', f), 'utf8'));
const SV = data('survivor.json'),
  OPENING = data('opening.json'),
  T = SV.text;

const PORT =
  +process.env.OFIS_PORT ||
  (await new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  }));
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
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
// Bekleme koşulla (durum yoklaması); yük payı yalnız KIRMIZI tavanı (load-scale.mjs çarpanı), sabit süre uyumak yok.
const LP = createLoadProbe(() => {});
const CEIL = (ms) => scaled(ms, 0, LP.sample().scale('mülakat'));
/** Sabit bekleme yerine: `n` çizilen kare geçene dek (rAF yoklaması; yavaş makinede de aynı kare sayısı). */
const frames = async (pg, n = 3) => {
  const f0 = await pg.evaluate(() => window.__ofis.getFrame());
  await pg.waitForFunction(([f, k]) => window.__ofis.getFrame() >= f + k, [f0, n], {
    polling: 'raf',
    timeout: CEIL(60000),
  });
};
const errs = [];
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const b = await chromium.launch({ args: ['--mute-audio'] });
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };

async function open(q, sv = SAVE) {
  const ctx = await b.newContext(PHONE);
  const pg = await ctx.newPage();
  await applyInject(ctx, pg); // OFIS_INJECT=cpu:10 → yük benzetimi
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  await pg.goto(`http://localhost:${PORT}/?test${q.includes('&modes') ? '' : '&modes=0'}${q}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, {
    timeout: CEIL(60000),
  });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, sv);
  await pg.reload();
  const menu = q.includes('&modes');
  await pg.waitForFunction((m) => window.__ofis?.scene.isActive(m ? 'Modes' : 'Title'), menu, {
    timeout: CEIL(60000),
  });
  return { ctx, pg };
}

/** Title'daki başlık sayacı + lakap + İÇ İLAN damgası */
const titleProbe = () => {
  const S = window.__ofis.scene.getScene('Title'),
    texts = [];
  const walk = (o) => {
    if (o.type === 'Text' && o.visible) texts.push(o.text);
    if (o.list) o.list.forEach(walk);
  };
  S.children.list.forEach(walk);
  const stamp = [];
  const find = (o) => {
    if (o.name === 'adayStamp') stamp.push(o);
    if (o.list) o.list.forEach(find);
  };
  S.children.list.forEach(find);
  return { texts, stamp: stamp.length };
};

try {
  // --- 1) Aday etiketleri ---
  {
    const { ctx, pg } = await open('&iv=1');
    const p = await pg.evaluate(titleProbe);
    const head = T.aday.title.toLocaleUpperCase('tr');
    ok(
      p.texts.some((t) => t.startsWith(head)),
      `Survivor+mülakat: başlık "${head}"`,
    );
    ok(
      p.texts.some((t) => t.startsWith('ADAY: ')),
      `Survivor+mülakat: persona kartı "ADAY: …" (${p.texts.find((t) => t.startsWith('ADAY'))})`,
    );
    ok(p.stamp === 1, `Survivor+mülakat: İÇ İLAN damgası (${p.stamp})`);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'aday-title.png') });
    // T32: gerçek zamanlı (manual değil) Survivor run'ı ?test'te 09:00 açılış müziğini hiç kurmaz (ses düğümü yok)
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, iv: true }),
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    );
    await frames(pg, 10);
    const bell = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      return { mode: G.cfg.mode, iv: !!G.iv, manual: G.manual, bell: G.bell };
    });
    ok(
      bell.mode === 'survivor' && bell.iv && !bell.manual && bell.bell === null,
      `T32: ?test Survivor run'ında açılış müziği kurulmaz (${JSON.stringify(bell)})`,
    );
    await ctx.close();
  }
  // mülakat kapalı (?iv=0): bugünkü başlık ve düz lakap (2026-12-18: Fazla Mesai mod değil, menü satırı kalktı)
  for (const [tag, q, mode] of [
    ['mülakat kapalı', '&iv=0', null],
    ['Survivor (menü)', '&iv=1&modes', 'survivor'],
  ]) {
    const { ctx, pg } = await open(q, { ...SAVE, friWins: 1, ot: { open: true } });
    if (mode) {
      await pg.evaluate((m) => window.__ofis.scene.getScene('Modes').scene.start('Title', { mode: m }), mode);
      await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'));
      await frames(pg, 3);
    }
    const p = await pg.evaluate(titleProbe);
    const aday = mode === 'survivor',
      head = aday ? T.aday.title.toLocaleUpperCase('tr') : OPENING.selectHead;
    ok(
      p.texts.some((t) => t.startsWith(head)),
      `${tag}: başlık "${head}"`,
    );
    ok(
      aday
        ? p.texts.some((t) => t.startsWith('ADAY: ')) && p.stamp === 1
        : !p.texts.some((t) => t.startsWith('ADAY: ')) && p.stamp === 0,
      `${tag}: aday etiketi ${aday ? 'var' : 'yok'}`,
    );
    await ctx.close();
  }

  // --- 1b) mekân seçimi: kat düğmesi → sayfa → Otopark → run, tekrar başvur, Günün Vakası ---
  {
    const { ctx, pg } = await open('&iv=1&modes', {
      ...SAVE,
      form: { pick: { otopark: 2 }, open: { otopark: 3 }, first: {} },
    });
    const state = () =>
        pg.evaluate(() => {
          const S = window.__ofis.scene.getScene('Title');
          return {
            btn: S.venueBtn && { box: S.venueBtn.box, text: S.venueBtn.text() },
            start: S.probe.start,
            v: structuredClone(S.venueProbe),
            saved: JSON.parse(localStorage.getItem('of_save_phaser_v1')).venue ?? null,
          };
        }),
      savedVenue = () =>
        pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')).venue ?? null),
      tap = (r) => pg.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2),
      isOpen = (on) =>
        pg.waitForFunction((v) => window.__ofis.scene.getScene('Title').venueProbe.open === v, on, {
          timeout: CEIL(30000),
        });
    await pg.evaluate(() => window.__ofis.scene.getScene('Modes').scene.start('Title', { mode: 'survivor' }));
    await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'));
    await frames(pg, 3);
    const a = await state();
    ok(a.btn?.text.join(' · ') === 'KAT 24 · Açık Ofis', `kat düğmesi seçili katı söyler (${a.btn?.text})`);
    ok(
      Math.min(a.btn.box.w, a.btn.box.h) >= 44 && a.btn.box.x >= a.start.x + a.start.w,
      `kat düğmesi ≥ 44 pt, BAŞLA'ya binmez (${JSON.stringify(a.btn.box)})`,
    );
    await tap(a.btn.box);
    await isOpen(true);
    await frames(pg, 2);
    const { v } = await state(),
      live = Object.keys(SV.venues).filter((id) => SV.venues[id].open);
    ok(
      v.cards.map((c) => c.id).join() === live.join() && v.cards.filter((c) => c.on).length === 1,
      `sayfada yalnız seçilebilir mekânlar (${v.cards.map((c) => `${c.floor} ${c.name}`)})`,
    );
    ok(
      v.panel.x >= 0 && v.panel.x + v.panel.w <= 390 && v.panel.y >= 0 && v.close.h >= 44,
      `sayfa ekranda, Kapat ≥ 44 pt (${JSON.stringify(v.panel)})`,
    );
    await pg.keyboard.press('Escape');
    await isOpen(false);
    ok(
      (await pg.evaluate(() => window.__ofis.scene.isActive('Title'))) && !(await state()).saved,
      'Esc yalnız sayfayı kapatır, seçim değişmez',
    );
    await tap(a.btn.box);
    await isOpen(true);
    const o = await state().then((x) => x.v),
      c = o.cards.find((x) => x.id === 'otopark');
    await tap({ ...c.box, y: o.top + 2 + c.box.y - o.scroll });
    await isOpen(false);
    const z = await state();
    ok(
      z.saved === 'otopark' && z.btn.text.join(' · ') === 'KAT -3 · Otopark',
      `Otopark seçildi: düğme ve kayıt (${z.btn.text}, ${z.saved})`,
    );
    const k = await pg.evaluate(() => {
      const S = window.__ofis.scene.getScene('Title');
      S.openForm();
      return S.formProbe.sel;
    });
    ok(k === 2, `Aday Beyan Formu seçili katın kademesiyle açılır (${k})`);
    // Günün Vakası → run → karnede gerçek "TEKRAR BAŞVUR"
    const running = async (daily) => {
        await pg.waitForFunction(
          (d) => {
            const G = window.__ofis.scene.getScene('Game');
            return window.__ofis.scene.isActive('UI') && G.p && !G.over && !!G.daily === d;
          },
          daily,
          { timeout: CEIL(60000) },
        );
        await frames(pg, 3);
        return pg.evaluate(() => {
          const G = window.__ofis.scene.getScene('Game');
          return {
            venue: G.venue,
            iv: G.iv?.venue ?? null,
            tag: window.__ofis.scene.getScene('UI').dayTag(),
          };
        });
      },
      there = (r) => r.venue === 'otopark' && r.iv === 'otopark' && r.tag.endsWith(' · -3. KAT');
    await pg.evaluate(() => window.__ofis.scene.getScene('Title').startDaily());
    const d = await running(true);
    ok(
      d.venue === 'acik' && d.tag.endsWith(' · 24. KAT') && (await savedVenue()) === 'otopark',
      `Günün Vakası Açık Ofis'te, seçim yerinde (${JSON.stringify(d)})`,
    );
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.scene.stop('UI');
      G.scene.start('Game', { persona: 'pinar', seed: 7, iv: true });
    });
    const r1 = await running(false);
    ok(there(r1), `run Otopark'ta, HUD kat etiketi doğru (${JSON.stringify(r1)})`);
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').end(false));
    // düğme karne kurulduktan ~0,5 sn sonra dokunuş kabul eder: yeni run başlayana dek bas
    await pg.waitForFunction(
      () => {
        const G = window.__ofis.scene.getScene('Game');
        if (!G.over) return true;
        let b = null;
        const walk = (o) => (o.name === 'ivRetry' ? (b = o) : o.list?.forEach(walk));
        window.__ofis.scene.getScene('UI').children.list.forEach(walk);
        b?.list[0].emit('pointerup', {});
        return false;
      },
      null,
      { timeout: CEIL(60000), polling: 200 },
    );
    const r2 = await running(false);
    ok(there(r2), `"Tekrar başvur" aynı katta (${JSON.stringify(r2)})`);
    await ctx.close();
  }

  // --- 2) tam run ---
  const { ctx, pg } = await open('&iv=1');
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    null,
    {
      timeout: CEIL(60000),
    },
  );
  const card = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI'),
      c = U.children.getByName('ivCard'),
      texts = [];
    const walk = (o) => {
      if (o.type === 'Text') texts.push(o.text);
      if (o.list) o.list.forEach(walk);
    };
    if (c) walk(c);
    const t0 = G.t;
    for (let i = 0; i < 10; i++) G.step(1 / 20);
    return {
      on: !!G.iv,
      card: G.iv?.card ?? 0,
      first: G.iv?.first,
      texts,
      frozen: G.t === t0,
      stamp: !!c?.getByName?.('ivStamp'),
    };
  });
  ok(card.on, 'mülakat run açık (GameScene.iv)');
  ok(card.texts.includes(SV.venues.acik.top), `kart: POZİSYON · KAT · MÜLAKATÇI (${card.texts[0]})`);
  ok(card.texts.includes(SV.venues.acik.q), 'kart: mülakatçının sorusu');
  ok(card.texts.includes(T.inner), 'kart: ilk girişte "İç ilan…" satırı');
  ok(card.stamp, 'kart: İÇ İLAN damgası');
  ok(
    card.frozen && Math.abs(card.card - (SV.card.first - 0.5)) < 1e-6,
    `kart açıkken saat durur, süre ${SV.card.first} sn`,
  );
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'run-card.png') });
  // dokununca geçer
  await pg.mouse.click(195, 700);
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Game').iv.card === 0, null, {
    timeout: CEIL(30000),
  });
  ok(true, 'kart dokununca geçer');

  // Run tek döngü, üç durakta gerçek kareye bırakılır (UIScene dünya üstü katmanı GameScene postupdate'te çizer):
  // 18:00 VS kartı, Sizi Ararız doğuşu (ekran dışı ok), Sizi ekranda; sonra 18:00 sonrasına dek.
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    const R = (window.__ivR = {
      evs: [],
      intros: [],
      bosses: [],
      maxHeld: 0,
      held: 0,
      elites: 0,
      forms: 0,
      minN: Infinity,
      rt900: null,
      clearAt: null,
      finN: 0,
      sizi: 0,
      over: null,
      f: 0,
      lastT: G.t,
      lastRt: G.rt,
      m55: 0,
      maxM55: 0,
    });
    G.events.on('bossintro', (m) => R.intros.push({ type: m.type, t: Math.round(G.t) }));
    G.events.on('over', (m) => (R.over = m));
    // VS kartı gerçek saatle oynar (~1 sn): sim bitince sabit süre bekleyip bakmak yükte kartı kaçırır (kart süresi
    // dolar). Mandal: kart AÇIK görüldüğü ilk an kaydedilir; ya oluştuğu an (olay eşzamanlı, kare gerekmez) ya da
    // UI sahnesinin çizilen ilk karesi. Test kaydı yoklar (waitForFunction), sabit bekleme yok.
    const UI = window.__ofis.scene.getScene('UI');
    window.__vsSeen = null;
    window.__vsLog = [];
    const latch = (how) => {
      const c = UI.intro;
      window.__vsLog.push({
        how,
        c: !!c,
        active: c?.active,
        vis: c?.visible,
        a: c?.alpha,
        last: R.intros.at(-1)?.type,
      });
      if (!window.__vsSeen && c?.active && c.visible && c.alpha > 0 && R.intros.at(-1)?.type === 'sizi')
        window.__vsSeen = { open: true, short: c.getData('short'), last: 'sizi', how };
    };
    G.events.on('bossintro', () => latch('event'));
    UI.events.on('postupdate', () => window.__vsSeen || latch('frame'));
    const dt = 1 / 20;
    /** `stop(G)` doğruysa o adımdan sonra durur (true döner); run biterse false */
    // Cenk 2026-12-20: Survivor'da Fazla Mesai yok: 18:00'de "Kal?" kartı (otAsk) çıkmaz, doğrudan Sizi Ararız
    window.__ivAsked = 0;
    G.events.on('otAsk', () => window.__ivAsked++);
    window.__ivStep = (stop) => {
      for (; R.f < 60000 && !G.over; R.f++) {
        const f = R.f;
        G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
        G.step(dt);
        if (G.iv.finale && R.finT == null) R.finT = { t: G.t, over: G.over, ot: !!G.ot };
        // akış testi, hayatta kalma değil: geç saat zorluğunda (survivor.json diff) tek adımda 40'tan fazla temas gelebilir
        if (G.p.hp < G.p.maxHp * 0.6 && !G.iv.finale) G.p.hp = G.p.maxHp;
        if (G.choosing) G.choose(G.options[0]);
        for (const e of G.en) {
          if (e.elite && !e._seen) ((e._seen = 1), R.elites++);
          if (e.form && !e._seenF) ((e._seenF = 1), R.forms++);
          if (e.boss && !e._seenB) ((e._seenB = 1), R.bosses.push({ type: e.type, t: Math.round(G.t) }));
        }
        // saat kilidi (gerçek sn): Kilitçioğlu kilidi ayrı (≤ m55Cap), başka kaynak saati tutmaz (intro kartı hariç)
        const dr = G.rt - R.lastRt;
        R.lastRt = G.rt;
        R.m55 = G.clk.has('m55') ? R.m55 + dr : 0;
        R.maxM55 = Math.max(R.maxM55, R.m55);
        R.held = G.t === R.lastT && !G.iv.finale && !G.clk.has('m55') && !G.revealing ? R.held + dr : 0;
        R.maxHeld = Math.max(R.maxHeld, R.held);
        R.lastT = G.t;
        if (G.iv.finale && R.rt900 == null) {
          R.rt900 = G.rt;
          R.clearAt = G.en.filter((e) => e.hp > 0 && !e.sizi).length;
        }
        if (G.iv.finale) R.sizi = Math.max(R.sizi, G.en.filter((e) => e.sizi && e.hp > 0).length);
        // temizlikten sonra sahaya sıradan düşman girmez (dalga, grup, T7 geri dönüş dalgası kapalı)
        if (G.iv.finale && G.iv.finale.clear <= 0)
          R.finN = Math.max(R.finN, G.en.filter((e) => e.hp > 0 && !e.sizi).length);
        if (G.t >= 300 && G.t < 900) R.minN = Math.min(R.minN, G.en.length);
        for (const ev of G.timeline?.fired ?? []) R.evs.push(ev);
        if (stop(G)) {
          R.f++;
          return true;
        }
      }
      return false;
    };
  });
  // 0) Sahada iki boss: HUD boss çubuğu son vurulanı izler, kısa sürede zıplamaz (systems/boss-target.ts).
  // İsabet `markBossHit` ile işaretlenir (RNG yok, simülasyon aynı kalır); çubuk çizilen karede okunur.
  const two = await pg.evaluate(() =>
    window.__ivStep(
      (G) => !!G.iv.finale || G.bosses.filter((e) => !e.dead && e.hp > 0 && !e.seg).length >= 2,
    ),
  );
  const pair = two
    ? await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game'),
          [a, b] = G.bosses.filter((e) => !e.dead && e.hp > 0 && !e.seg);
        if (!b) return null;
        window.__ivPair = [a, b];
        G.markBossHit(a);
        return { a: a.type, b: b.type };
      })
    : null;
  if (pair) {
    const barOf = () =>
      pg.evaluate(() => {
        const U = window.__ofis.scene.getScene('UI'),
          [a, b] = window.__ivPair;
        return {
          who: U.barBoss === a ? 'a' : U.barBoss === b ? 'b' : null,
          name: U.bossBar?.name?.text ?? null,
          vis: !!U.bossBar?.visible,
        };
      });
    await frames(pg, 4);
    const s1 = await barOf();
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').markBossHit(window.__ivPair[1]));
    await frames(pg, 4);
    const s2 = await barOf();
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      window.__ivPair[0].hitAt = G.rt - 5; // a artık vurulmuyor: zıplama payı doldu
    });
    await frames(pg, 4);
    const s3 = await barOf();
    ok(
      s1.vis &&
        s1.who === 'a' &&
        s2.who === 'a' &&
        s3.who === 'b' &&
        (pair.a === pair.b || s1.name !== s3.name),
      `iki boss: çubuk son vurulanı izler, aynı anda vurulunca zıplamaz, ad değişir (${JSON.stringify({ pair, s1, s2, s3 })})`,
    );
  } else console.log('NOT: 18:00 öncesi sahada iki boss birlikte olmadı; çubuk hedefi denetimi koşulmadı');
  // 1) 18:00: VS kartı UIScene'de açık (manual kipte kart gerçek saatle oynar, ~1 sn)
  const atFin = await pg.evaluate(() => window.__ivStep((G) => !!G.iv.finale));
  ok(atFin, '18:00 finaline ulaşıldı');
  // yoklama (sabit bekleme yok): kart çizilen bir karede açık görülene dek; kart hiç açılmazsa zaman aşımı → FAIL
  const vs = await pg
    .waitForFunction(() => window.__vsSeen, null, { timeout: CEIL(60000) })
    .then((h) => h.jsonValue())
    .catch(async (e) => ({
      open: false,
      err: String(e).slice(0, 160),
      log: await pg.evaluate(() => ({
        seen: window.__vsSeen,
        frame: window.__ofis.getFrame(),
        log: window.__vsLog.slice(-6),
        n: window.__vsLog.length,
      })),
    }));
  ok(vs.open === true && vs.last === 'sizi', `18:00: Sizi Ararız VS kartı ekranda (${JSON.stringify(vs)})`);
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'run-1800-vs.png') });
  // 2) ve 3) Sizi Ararız her an fark edilir: kamerada (sprite görünür) ya da ekran kenarında ok + mesafe; HUD çubuğu
  const seen = async (tag) => {
    await frames(pg, 4);
    return pg.evaluate((tag) => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        s = G.en.find((e) => e.sizi && e.hp > 0);
      if (!s) return { tag, none: true };
      const ui = U.bossUi.get(s),
        on = G.onScreen(s),
        spr = !!s.spr?.visible && s.spr.alpha > 0;
      return {
        tag,
        on,
        spr,
        arrow: !!ui?.icon.visible && !!ui?.dist.visible && / m/.test(ui.dist.text),
        dist: ui?.dist.text,
        bar: U.bossBar ? U.bossBar.visible : null,
      };
    }, tag);
  };
  const vis = (v) => (v.on ? v.spr : v.arrow) && v.bar !== false;
  await pg.evaluate(() => window.__ivStep((G) => G.en.some((e) => e.sizi && e.hp > 0)));
  const v1 = await seen('doğuş');
  ok(
    !v1.none && vis(v1),
    `Sizi doğunca fark edilir: ekranda ya da ok + mesafe, HUD çubuğu (${JSON.stringify(v1)})`,
  );
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'run-1800-arrow.png') });
  const onCam = await pg.evaluate(() =>
    window.__ivStep((G) => {
      const s = G.en.find((e) => e.sizi && e.hp > 0);
      return !!s && G.onScreen(s, -24);
    }),
  );
  if (onCam) {
    const v2 = await seen('ekranda');
    ok(v2.on && vis(v2), `Sizi ekranda: sprite görünür, HUD çubuğu (${JSON.stringify(v2)})`);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'run-1800-sizi.png') });
  } else ok(false, 'Sizi Ararız ekrana hiç girmedi');
  const run = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      R = window.__ivR;
    window.__ivStep(() => false);
    const over = R.over;
    return {
      over: G.over,
      t: Math.round(G.t),
      rt900: R.rt900 && Math.round(R.rt900),
      rt: Math.round(G.rt),
      finale: !!G.iv.finale,
      asked: window.__ivAsked ?? 0,
      finT: R.finT ?? null,
      done: G.iv.done,
      met: G.iv.met,
      clearAt: R.clearAt,
      finN: R.finN,
      sizi: R.sizi,
      maxHeld: +R.maxHeld.toFixed(1),
      maxM55: +R.maxM55.toFixed(2),
      elites: R.elites,
      forms: R.forms,
      intros: R.intros,
      bosses: R.bosses,
      msg: over && { iv: over.iv, text: over.text, win: over.win, total: over.total },
    };
  });
  console.log(JSON.stringify({ ...run, intros: run.intros.length, bosses: run.bosses }));
  ok(run.done && run.t >= 900, `18:00'e ulaşıldı (mülakat tamamlandı, t ${run.t})`);
  ok(
    run.asked === 0 && run.finT?.t >= 900 && run.finT.t < 901 && !run.finT.over && !run.finT.ot,
    `18:00: "Kal?" kartı yok, Sizi Ararız doğrudan 18:00'de (${run.asked}, ${JSON.stringify(run.finT)})`,
  );
  ok(
    run.rt900 >= 420 && run.rt900 <= 500,
    `7,5 dk run: 18:00 gerçek ${run.rt900} sn (§2.1 hedef 450–510; ölçüm, kapı balance:gate)`,
  );
  ok(run.clearAt === 0, `18:00'de ekran temizlenir (kalan ${run.clearAt})`);
  ok(run.finN === 0, `18:00 sonrası sahaya sıradan düşman girmez (en çok ${run.finN})`);
  ok(
    run.intros.some((i) => i.type === 'sizi'),
    'Sizi Ararız VS girişiyle gelir',
  );
  ok(run.sizi >= 1, `Sizi Ararız sahada (en çok ${run.sizi})`);
  ok(
    run.maxM55 > 0 && run.maxM55 <= SV.m55Cap + 0.1,
    `Kilitçioğlu saati en çok ${SV.m55Cap} gerçek sn tutar (${run.maxM55})`,
  );
  ok(run.maxHeld <= 1, `saat boss için durmaz; başka kilit yok (en uzun ${run.maxHeld} sn)`);
  const bt = run.bosses.map((x) => x.type);
  ok(run.bosses.length >= 5, `4 boss + mülakatçı sahaya çıktı (${bt.join(',')})`);
  ok(run.elites >= 1, `elit düşman çıktı (${run.elites})`);
  ok(run.forms >= 1, `formasyon (süpürme/kuşatma) çıktı (${run.forms})`);
  ok(!!run.msg?.iv && run.msg.iv.done, 'tutanak: mülakat tutanağı (msg.iv)');
  ok(run.msg?.text === T.sizi.end, 'tutanak: onaylı run sonu paneli');
  // tutanak çizilene dek yokla (sabit bekleme yok); gelmezse aşağıdaki ok() kırmızı olur
  await pg
    .waitForFunction(
      (t) => {
        const found = [];
        const walk = (o) => {
          if (o.type === 'Text' && o.visible) found.push(o.text);
          if (o.list) o.list.forEach(walk);
        };
        window.__ofis.scene.getScene('UI').children.list.forEach(walk);
        return found.includes(t);
      },
      T.aday.form,
      { polling: 'raf', timeout: CEIL(60000) },
    )
    .catch(() => {});
  const form = await pg.evaluate(() => {
    const U = window.__ofis.scene.getScene('UI'),
      texts = [];
    const walk = (o) => {
      if (o.type === 'Text' && o.visible) texts.push(o.text);
      if (o.list) o.list.forEach(walk);
    };
    U.children.list.forEach(walk);
    return texts;
  });
  ok(form.includes(T.aday.form), `tutanak başlığı "${T.aday.form}"`);
  ok(form.includes(T.sys.done), `tutanak: "${T.sys.done}"`);
  ok(
    form.some((t) => t === T.sys.retry.toLocaleUpperCase('tr')),
    'tutanak: TEKRAR BAŞVUR düğmesi',
  );
  const sv = await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')));
  ok(sv.iv?.runs === 1 && sv.iv?.done === 1, `kayıt: iv.runs 1, done 1 (${JSON.stringify(sv.iv)})`);
  ok(sv.day === SAVE.day, `takvim ilerlemez (gün ${sv.day})`);
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'run-tutanak.png') });
  await ctx.close();

  // --- 3) gizli son ---
  {
    const { ctx, pg } = await open('&iv=1', { ...SAVE, iv: { runs: 3, done: 2, sizi: 0, best: 0 } });
    await pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 9, manual: true, iv: true }),
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    );
    const r = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        first = G.iv.first,
        card = G.iv.card;
      G.iv.card = 0;
      // 18:00 olayına kadar simüle et (ölüm yok), sonra ilk Sizi Ararız'ı devir
      for (let f = 0; f < 60000 && !G.iv.finale && !G.over; f++) {
        G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
        G.step(1 / 20);
        G.p.hp = G.p.maxHp;
        if (G.choosing) G.choose(G.options[0]);
      }
      let s = null;
      for (let f = 0; f < 4000 && !s && !G.over; f++) {
        G.step(1 / 20);
        G.p.hp = G.p.maxHp;
        s = G.en.find((e) => e.sizi && e.hp > 0);
      }
      if (s) G.kill(s);
      for (let f = 0; f < 200 && !G.over; f++) G.step(1 / 20);
      return { first, card, hidden: G.iv.hidden, over: G.over };
    });
    ok(!r.first && Math.abs(r.card - SV.card.next) < 1e-6, `sonraki girişte kart ${SV.card.next} sn`);
    ok(r.hidden && r.over, 'Sizi Ararız devrildi → gizli son, run biter');
    await pg
      .waitForFunction(
        (t) => {
          const c = window.__ofis.scene.getScene('UI').children.getByName('ivHidden'),
            found = [];
          const walk = (o) => {
            if (o.type === 'Text') found.push(o.text);
            if (o.list) o.list.forEach(walk);
          };
          if (c) walk(c);
          return found.includes(t);
        },
        T.hidden.panel,
        { polling: 'raf', timeout: CEIL(60000) },
      )
      .catch(() => {});
    const h = await pg.evaluate(() => {
      const U = window.__ofis.scene.getScene('UI'),
        c = U.children.getByName('ivHidden'),
        texts = [];
      const walk = (o) => {
        if (o.type === 'Text') texts.push(o.text);
        if (o.list) o.list.forEach(walk);
      };
      if (c) walk(c);
      return texts;
    });
    ok(h.includes(T.hidden.panel) && h.includes(T.hidden.say), 'gizli son: telefon paneli + balon');
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'run-hidden.png') });
    const sv2 = await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')));
    ok(sv2.iv?.sizi === 1, `Sicil: Sizi Ararız rozeti sayacı (${sv2.iv?.sizi})`);
    await ctx.close();
  }

  // --- 4) evrim kapısı: 12:00 öncesi zarf evrim vermez (karnede erken VENTİ görünmesin), sonrası verir ---
  {
    const { ctx, pg } = await open('&iv=1');
    await pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    );
    const e = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        end = G.timeline.q.find((x) => x.do === 'end'),
        noon = end.t / 3;
      G.iv.card = 0;
      G.timeline.q = G.timeline.q.filter((x) => x === end);
      G.en.length = 0;
      const top = G.tier?.evoLv ?? 3; // S3: Mülakat'ta evrim 5. kademede
      G.w = { latte: top };
      G.pas = { espresso: 1 }; // hazır tarif: Ice Latte son kademe + Espresso → Venti
      G.recompute?.();
      const zarf = (src) => {
        // 1. zar 3'lü (0,99: tek öğe), 2. zar evrim olasılığı (`evoP`, 0: tutar); sonrası 0,99
        const q = [0.99, 0];
        G.zarfRng = { next: () => q.shift() ?? 0.99, seed: 0 };
        G.dropPick('zarf', G.p.x, G.p.y, src);
        for (let f = 0; f < 30 && G.picks.some((p) => p.k === 'zarf' && !p.got); f++) G.step(1 / 60);
      };
      G.t = noon - 30; // ~11:50
      zarf('boss');
      zarf('elite');
      const early = { w: { ...G.w }, evos: G.evoLog.length, clock: G.t / noon, top };
      G.t = noon + 2;
      zarf('elite');
      return { early, late: { w: { ...G.w }, evoLog: G.evoLog.slice() }, noon, rule: G.evoRule?.after };
    });
    ok(e.rule === '12:00', `evrim kuralı: zarftan, ${e.rule} sonrası`);
    ok(
      e.early.w.latte === e.early.top && !e.early.w.venti && e.early.evos === 0,
      `12:00 öncesi boss/elit zarfı evrim vermez (${JSON.stringify(e.early.w)})`,
    );
    ok(
      e.late.w.venti === 1 &&
        !e.late.w.latte &&
        e.late.evoLog.every((x) => x.src === 'zarf' && x.t >= e.noon),
      `12:00 sonrası zarf evrimi verir (${JSON.stringify(e.late.w)})`,
    );
    await ctx.close();
  }
} catch (e) {
  fails.push(String(e?.stack ?? e));
  console.log('FAIL', e);
} finally {
  await b.close();
  server.kill();
}
for (const e of errs) console.log('ERR', e);
const bad = fails.length || errs.length;
console.log(bad ? `INTERVIEW FAIL ${fails.length} ${errs.length}` : 'INTERVIEW OK');
process.exit(bad ? 1 : 0);
