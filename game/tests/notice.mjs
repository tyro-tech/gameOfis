#!/usr/bin/env node
// F5G bildirim şeridi headless testi. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Oyun akarken çıkan kartlar (gün içi olay bildirimi, gündem/lanet kartı, ilk-kez ipucu, boss ayaktayken tehlike
// bildirimi) HUD'un hemen altında tek şeritte: HUD ile çakışmaz, ekranın üst ~%25'inde başlar, oyuncunun ekrandaki
// merkezine ≥ 80 px kalır. F5L yığın: ikinci kart öndekinin üstüne biner (aynı yuvada), eskisi arkada yığında; süresi
// biten ön kart yığına düşer.
// Görünümler: telefon 402×874 (HUD v2), PC 960×540 (HUD v2), telefon eski HUD (?hud2=0).
// Kareler: node game/tests/notice.mjs --shots <klasör> → f5g-sonra-{phone,pc,phone-hud1}{,-boss,-ipucu}.png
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
// metin veriden (yeni metin yok): bir gün içi olay bildirimi + gündem kartı (çipe dokununca açılan) + gündem ipucu
const data = (f) => JSON.parse(readFileSync(path.join(gameDir, 'src/data', f), 'utf8'));
const EV = data('events.json').find((e) => e.title === 'REPLY-ALL MAİLLERİ');
const KOPRU = data('agenda.json').agenda.find((a) => a.id === 'kopru');
const TIP = data('hints.json').text.agenda;
if (!EV || !KOPRU || !TIP) throw new Error('test verisi bulunamadı (events/agenda/hints)');
const NOTE = { title: EV.title, sub: EV.sub ?? '' },
  CARD = { title: KOPRU.t.toLocaleUpperCase('tr'), sub: KOPRU.eff };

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
const errs = [];
// Bekleme koşulla (durum yoklaması), yük payı yalnız KIRMIZI tavanı: sabit süre uyumak yok. Kart/tween süreleri Phaser
// saatinde ilerler, yavaş makinede aynı kare sayısı daha uzun duvar süresi alır; tavan load-scale.mjs çarpanıyla genişler.
const LP = createLoadProbe(() => {});
const CEIL = (ms) => scaled(ms, 0, LP.sample().scale('bildirim'));
/** n oyun karesi geçsin (UI/Game güncellemesi işlendi; yükte sabit bekleme yetmez) */
const frames = async (pg, n = 3) => {
  const f0 = await pg.evaluate(() => window.__ofis.getFrame());
  await pg.waitForFunction(([f, k]) => window.__ofis.getFrame() >= f + k, [f0, n], {
    polling: 'raf',
    timeout: CEIL(60000),
  });
};
/** görünen kart/toast ölçüsü art arda `n` karede değişmedi (giriş animasyonu bitti) */
const steady = async (pg, n = 8) => {
  await pg.evaluate(() => (window.__stab = null));
  await pg.waitForFunction(
    (k) => {
      const U = window.__ofis.scene.getScene('UI'),
        o = U.bannerBox?.active && U.bannerBox.visible ? U.bannerBox : U.toast?.t.visible ? U.toast.t : null,
        q = o?.getBounds(),
        key = q ? [q.x, q.y, q.width, q.height, o.alpha].join() : 'yok',
        f = window.__ofis.getFrame(),
        S = (window.__stab ??= { key: '', f0: f });
      if (S.key !== key) {
        S.key = key;
        S.f0 = f;
        return false;
      }
      return key !== 'yok' && f - S.f0 >= k;
    },
    n,
    { polling: 'raf', timeout: CEIL(60000) },
  );
};
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const b = await chromium.launch({ args: ['--mute-audio'] });
const VIEWS = [
  [
    'phone',
    '',
    { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
  ],
  ['pc', '', { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }],
  [
    'phone-hud1',
    '&hud2=0',
    { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
  ],
];

/** sayfada: görünen şerit kartının ölçüsü + HUD dikdörtgenleri + oyuncunun ekrandaki y'si (mantıksal px) */
const probe = () => {
  const U = window.__ofis.scene.getScene('UI'),
    G = window.__ofis.scene.getScene('Game'),
    L = window.__layout.current,
    h = L.hud,
    cam = G.cameras.main,
    k = U.cameras.main.zoom,
    r = (o) => {
      const q = o.getBounds();
      return { x: q.x, y: q.y, w: q.width, h: q.height };
    };
  const banners = U.children.list.filter(
    (o) => o.type === 'Container' && o.depth === 10 && o.visible && o.active,
  );
  const box = U.bannerBox?.active && U.bannerBox.visible ? U.bannerBox : null,
    toast = U.toast?.t.visible ? U.toast.t : null,
    el = box ?? toast;
  const rects = [h.identity, h.clock, h.pause, h.ticket, h.esc].filter(Boolean);
  // T10: boss çubuğu HUD'da (üstte); örtüşmesi aşağıda ayrı denetlenir
  if (h.kind === 'strip') rects.push({ x: 0, y: 0, w: L.W, h: U.hudBottom - 4 });
  return {
    W: L.W,
    H: L.H,
    el: el ? r(el) : null,
    title: box ? box.list[3].text : toast ? toast.text : null,
    banners: banners.length,
    queued: U.noticeQ.size,
    stack: (U.noticeStack ?? []).filter((c) => c.active && c.visible).length,
    rects,
    span: { x: h.identity.x, r: h.pause.x + h.pause.w },
    py: ((G.p.y - cam.worldView.y) * cam.zoom) / k,
    // F5J: çipin kutusu (dokunma alanı kutudan taşar)
    chips: (U.chipObjs ?? [])
      .filter((c) => c.active)
      .map((c) => ({ x: c.x, y: c.y, w: c.getData('w'), h: c.getData('h'), vis: c.visible })),
  };
};
const settle = (pg) =>
  pg.waitForFunction(
    () => {
      const U = window.__ofis.scene.getScene('UI'),
        bb = U.bannerBox;
      // F6I: kart önce ortada (ilk konum), sonra yuvaya kayar; ölçüm yuvada
      return !bb?.active || (!U.heroOn && bb.alpha === 1 && U.tweens.getTweensOf(bb).length === 0);
    },
    null,
    { timeout: CEIL(30000) },
  );
function check(tag, p) {
  ok(!!p.el, `${tag}: kart görünür (${p.title})`);
  if (!p.el) return;
  const e = p.el,
    over = p.rects.filter((r) => r.x < e.x + e.w && e.x < r.x + r.w && r.y < e.y + e.h && e.y < r.y + r.h);
  ok(over.length === 0, `${tag}: HUD ile çakışmaz ${over.length ? JSON.stringify(over) : ''}`);
  ok(e.y < p.H * 0.25, `${tag}: üst %25'te başlar (y ${Math.round(e.y)} < ${Math.round(p.H * 0.25)})`);
  ok(
    e.y + e.h <= p.py - 80,
    `${tag}: oyuncuya ≥ 80 px (alt ${Math.round(e.y + e.h)} ≤ ${Math.round(p.py - 80)})`,
  );
  ok(
    e.x >= p.span.x - 4 && e.x + e.w <= p.span.r + 4 && e.w <= 522,
    `${tag}: HUD genişliğinde (${Math.round(e.x)}–${Math.round(e.x + e.w)})`,
  );
}

try {
  for (const [name, q, vp] of VIEWS) {
    const ctx = await b.newContext(vp);
    const pg = await ctx.newPage();
    await applyInject(ctx, pg); // OFIS_INJECT=cpu:10 → yük benzetimi
    pg.setDefaultTimeout(CEIL(90000));
    pg.setDefaultNavigationTimeout(120000);
    pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
    pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
    await pg.goto(`http://localhost:${PORT}/?test&modes=0${q}`);
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
    // gündem Köprü Günü (çipi HUD altında), sahne verisiyle; kalabalık yok, ilk bant ("MESAİ BAŞLADI") temizlenir
    await pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, agenda: 'kopru', curse: 'none' }),
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
      null,
      { timeout: 20000 },
    );
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI');
      G.t = 120;
      G.spawnT = 1e9;
      for (let i = 0; i < 30; i++) G.step(1 / 60);
      U.clearNotices();
    });
    // 1) gün içi olay bildirimi; hemen ardından gündem kartı (çipe dokunuş) → kuyrukta, üst üste yığılmaz
    await pg.evaluate((n) => window.__ofis.scene.getScene('Game').banner(n.title, n.sub), NOTE);
    await settle(pg);
    const p1 = await pg.evaluate(probe);
    check(`${name} bildirim`, p1);
    ok(p1.title === NOTE.title, `${name}: ilk kart olay bildirimi (${p1.title})`);
    // etki çipi (Köprü Günü) şeridin altında kalıyorsa o sürede gizli (yarı saydam zeminden yazı karışmaz), değilse görünür
    {
      const e = p1.el,
        bad = p1.chips.filter(
          (c) => c.vis === (c.y < e.y + e.h && e.y < c.y + c.h && c.x < e.x + e.w && e.x < c.x + c.w),
        );
      ok(
        p1.chips.length > 0 && bad.length === 0,
        `${name}: etki çipi yalnız şeridin altında kalırsa gizli (${p1.chips.length} çip)`,
      );
    }
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5g-sonra-${name}.png`) });
    await pg.evaluate((c) => window.__ofis.scene.getScene('Game').banner(c.title, c.sub), CARD);
    await settle(pg);
    // F5L yığın: ikinci kart öndekinin üstüne biner (aynı yuvada), ilki arkasında yığında; sırada bekleyen yok
    const p3 = await pg.evaluate(probe);
    check(`${name} gündem kartı`, p3);
    ok(p3.title === CARD.title, `${name}: yeni kart önde (${p3.title})`);
    ok(
      p3.banners === 1 && p3.queued === 0 && p3.stack === 1,
      `${name}: önde tek kart, eski kart yığında (ekranda ${p3.banners}, yığın ${p3.stack}, bekleyen ${p3.queued})`,
    );
    ok(
      Math.abs(p3.el.y - p1.el.y) < 1,
      `${name}: aynı yuvada (${Math.round(p1.el.y)} / ${Math.round(p3.el.y)})`,
    );
    // ön kartın süresi biter → yığına düşer (önde kart kalmaz, yığında 2)
    await pg.evaluate(() => window.__ofis.scene.getScene('UI').bannerTimer.remove(true));
    await frames(pg, 4);
    const p3b = await pg.evaluate(probe);
    ok(p3b.banners === 0 && p3b.stack === 2, `${name}: süresi biten kart yığına düştü (yığın ${p3b.stack})`);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5g-sonra-${name}-gundem.png`) });
    // 2) ilk-kez ipucu toast'ı (gündem ipucu): bant yokken aynı şeritte
    await pg.evaluate((tip) => {
      const U = window.__ofis.scene.getScene('UI');
      U.clearNotices();
      U.hq.push('agenda', tip);
    }, TIP);
    await pg.waitForFunction(() => window.__ofis.scene.getScene('UI').toast?.t.visible, null, {
      timeout: CEIL(30000),
    });
    await steady(pg); // toast yerine oturdu (sabit 400 ms bekleme yok)
    const p4 = await pg.evaluate(probe);
    check(`${name} ipucu`, p4);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5g-sonra-${name}-ipucu.png`) });
    // 3) T21 (Cenk 2026-12-17 "savaş sırasında bildirim gelmemeli"): boss ayaktayken hiçbir kart yok (olay, tehlike,
    // boss akışı, gün olayı) ve ertelenen gün olayı başlamaz; tutulan yalnız en yenisi. Boss çubuğu yığının en altında.
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        p = G.p;
      U.hq.drop('agenda');
      // ekranda bir kart varken boss gelir: o kare kalkar
      G.banner('DEPARTMAN GRUBU', 'boss gelmeden önceki kart');
      const before = !!U.bannerBox?.active;
      // T21: boss saldırı ipucu (Hayro kepçe) dövüşte toast değil, ilk karşılaşmada giriş kartının plakasında
      const SV = window.__ofisChoices?.Save;
      if (SV) SV.data.tips = (SV.data.tips ?? []).filter((x) => x !== 'kepce');
      U.introTipsForce = true;
      G.runEvent({
        t: G.t,
        do: 'boss',
        type: 'kuyruk',
        time: '12:00',
        quote: '"Bugün kuru fasulye var!" Kuyruğu kes, şefi vur.',
      });
      U.introTipsForce = false;
      const introTips = U.intro?.getData('tips') ?? null,
        introPlate = !!U.intro?.getData('tipsShown'),
        tipSeen = !SV || SV.data.tips.includes('kepce');
      U.intro?.destroy();
      U.intro = undefined;
      G.holdForReveal(false);
      G.slowmo = 0;
      const bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
      for (let i = 0; i < 30; i++) {
        bo.x = p.x + 70;
        bo.y = p.y - 50;
        G.step(1 / 60);
        p.hp = p.maxHp;
      }
      window.__t21 = { before, introTips, introPlate, tipSeen };
    });
    // UI karesi: boss'u görünce (hushForBoss) ekrandaki kartı kaldırır; balon sınırı ve toast da UI karesinde
    await frames(pg, 4); // UI karesi işlendi (sabit bekleme yok)
    await pg.evaluate((n) => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        p = G.p,
        bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
      window.__t21.cleared = !U.bannerBox?.active && U.noticeStack.filter((c) => c.active).length === 0;
      let rings = 0,
        gifts = 0;
      const ring0 = G.ring,
        spawn0 = G.spawnRing;
      G.ring = (...a) => {
        rings++;
        return ring0.apply(G, a);
      };
      G.spawnRing = (ty, ...a) => {
        if (ty === 'hediye') gifts++;
        return spawn0.call(G, ty, ...a);
      };
      G.banner(n.title, n.sub, true); // tehlike: tutulur
      G.banner('', 'Toplantı bitti. Boss ödülsüz kalktı.', false, true); // boss akışı: düşer
      // kalıcı (düşmez, sıraya): kodla eklenen FISILTI kartı ve hediye parası (ekonomi)
      G.timeline.add({ t: G.t, do: 'banner', keep: true, title: 'FISILTI', sub: 'T21 kalıcı kart' });
      G.timeline.add({ t: G.t, do: 'ring', type: 'yalaka', n: 10, R: 130 }); // oyun etkili anlık olay: başlamaz
      G.timeline.add({ t: G.t, do: 'hediye', n: 1 }); // kalıcı: boss sırasında başlamaz, sonra çalışır
      G.timeline.add({
        t: G.t,
        do: 'banner',
        title: 'REPLY-ALL MAİLLERİ',
        sub: 'Herkes herkese yanıtla dedi.',
      });
      for (let i = 0; i < 10; i++) {
        bo.x = p.x + 70;
        bo.y = p.y - 50;
        G.step(1 / 60);
        p.hp = p.maxHp;
      }
      window.__t21ring = () => rings;
      window.__t21gift = () => gifts;
    }, NOTE);
    await frames(pg, 4); // UI karesi işlendi (sabit bekleme yok)
    const hush = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        bar = U.bossBar?.visible ? U.bossBar.rect : null;
      return {
        ...window.__t21,
        card: !!U.bannerBox?.active,
        queued: U.noticeQ.size,
        toast: !!U.toast?.t.visible,
        rings: window.__t21ring(),
        held: G.hush.held ? (G.hush.held.v.title ?? G.hush.held.v.do) : null,
        pending: G.hush.pending.map((h) => h.v.title ?? h.v.do),
        gifts: window.__t21gift(),
        dropped: G.hush.dropped,
        bar,
        bandNow: U.bandNow(),
      };
    });
    ok(
      JSON.stringify(hush.introTips) === '["kepce"]' && hush.introPlate && hush.tipSeen,
      `${name}: boss ipucu giriş kartında, görüldü sayılır (${JSON.stringify([hush.introTips, hush.introPlate, hush.tipSeen])})`,
    );
    ok(
      hush.before && hush.cleared,
      `${name}: boss gelince ekrandaki kart o kare kalkar (${JSON.stringify(hush)})`,
    );
    ok(
      !hush.card && hush.queued === 0 && !hush.toast,
      `${name}: boss ayaktayken kart, sıra, toast yok (${JSON.stringify(hush)})`,
    );
    ok(
      hush.rings === 0 && hush.gifts === 0,
      `${name}: boss ayaktayken olay (halka, hediye) başlamaz (+${hush.rings}, +${hush.gifts})`,
    );
    ok(
      hush.held === 'REPLY-ALL MAİLLERİ',
      `${name}: anlıklardan yalnız en yenisi bekler (${hush.held}, düşen ${hush.dropped})`,
    );
    ok(
      JSON.stringify(hush.pending) === JSON.stringify(['FISILTI', 'hediye', 'REPLY-ALL MAİLLERİ']),
      `${name}: kalıcılar düşmez, varış sırasıyla bekler (${JSON.stringify(hush.pending)})`,
    );
    // eski HUD'da (`?hud2=0`) boss çubuğu yok (baş üstü plaka)
    if (!q)
      ok(
        !!hush.bar && hush.bandNow >= hush.bar.y + hush.bar.h,
        `${name}: balon sınırı boss çubuğunun altında (${hush.bandNow} ≥ ${hush.bar && hush.bar.y + hush.bar.h})`,
      );
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5g-sonra-${name}-boss.png`) });
    // 4) boss düşer → sakin pay (pace.card.bossCalm, 5 gerçek sn) içinde kart yok → sonra bekleyenler varış sırasıyla,
    // her seferinde bir tane (aralarında HUSH_GAP): FISILTI, hediye (kartsız), REPLY-ALL
    const post = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI');
      G.banner = () => {}; // boss ödül kartı (KAZANDIN) ölçümü karıştırmasın: yalnız ertelenen kart
      for (const e of G.bosses) if (!e.dead) G.kill(e, true);
      delete G.banner;
      const calm = [];
      for (let i = 0; i < 60 * 4; i++) {
        G.step(1 / 60);
        G.p.hp = G.p.maxHp;
        if (G.choosing && G.options?.[0]) G.choose(G.options[0]);
        if (U.bannerBox?.active) calm.push(G.rt - G.bossEndAt);
      }
      const seq = [];
      let last = null,
        gift = -1;
      for (let i = 0; i < 60 * 12 && G.hush.size + (U.bannerBox?.active ? 1 : 0) > 0; i++) {
        G.step(1 / 60);
        G.p.hp = G.p.maxHp;
        if (G.choosing && G.options?.[0]) G.choose(G.options[0]);
        const t = U.bannerBox?.active ? U.bannerMsg.title : null;
        if (t && t !== last) seq.push({ t, at: +(G.rt - G.bossEndAt).toFixed(2) });
        last = t;
        if (gift < 0 && window.__t21gift() > 0) gift = +(G.rt - G.bossEndAt).toFixed(2);
        if (t === 'REPLY-ALL MAİLLERİ') break; // sonrası günün kendi olayları (Murat, halka): ölçüme girmez
      }
      return {
        ring: window.__t21ring(), // anlık olay en yenisi değildi: boss sonrası da başlamaz (düştü)
        calm: calm.length,
        seq,
        gift,
        left: G.hush.size,
      };
    });
    ok(post.calm === 0, `${name}: boss düştükten sonraki sakin payda kart yok (${post.calm} kare)`);
    const titles = post.seq.map((x) => x.t),
      fis = post.seq.find((x) => x.t === 'FISILTI'),
      rep = post.seq.find((x) => x.t === 'REPLY-ALL MAİLLERİ');
    ok(
      // günün kendi olayları araya girebilir; bizimkiler sırayla
      JSON.stringify(titles.filter((x) => x === 'FISILTI' || x === 'REPLY-ALL MAİLLERİ')) ===
        JSON.stringify(['FISILTI', 'REPLY-ALL MAİLLERİ']) &&
        fis.at >= 5 &&
        post.gift >= fis.at + 2.3 &&
        rep.at >= post.gift + 2.3 &&
        post.ring === 0,
      `${name}: sakin pay bitince bekleyenler sırayla, birer birer (FISILTI → hediye → REPLY-ALL; ${JSON.stringify(post)})`,
    );
    await settle(pg);
    const p6 = await pg.evaluate(probe);
    check(`${name} boss sonrası`, p6);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5g-sonra-${name}-postboss.png`) });
    await ctx.close();
  }
} finally {
  await b.close();
  server.kill();
}
ok(errs.length === 0, `sayfa hatası yok ${errs.length ? JSON.stringify(errs.slice(0, 5)) : ''}`);
console.log(fails.length ? `\nNOTICE FAIL (${fails.length})` : '\nNOTICE OK');
process.exit(fails.length ? 1 : 0);
