// Survivor aşama 1 (Mülakat Günü, ADR 0022) kareleri: telefon 390×844 ve PC 1920×1080'de mülakat kartı, 11:30 kuşatma
// (yer işareti + uyarı rozeti), 12:00 imza olayı (akın), 18:00 Sizi Ararız (VS kartı + saha), Aday Değerlendirme Formu.
// Önce `npm run game:build`; sessiz (?test, --mute-audio, of_mute=1). Süre bütçesi yok: olay saatine kadar simülasyon.
//   node game/tools/playtests/2026-12-17-survivor-s1-shots.mjs [klasör]   (ONLY=phone|pc, SEED=7)
//   → <klasör>/<phone|pc>-{card,siege,1200-event,1800-vs,1800-arrow,1800-sizi,tutanak}.png, probe.json
//   JUMP=1800: kart, kuşatma ve 12:00 adımları atlanır; olay kuyruğunda yalnız 18:00 ('end') kalır, saat 17:59'a
//   kurulur (yalnız 1800-* kareleri ve tutanak). probe.json'a Sizi'nin ekran boyu (`siziPx`) yazılır.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/survivor-s1'));
mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const SEED = +(process.env.SEED || 7);
const JUMP = process.env.JUMP === '1800';
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: here,
  detached: true,
});
// hata ile çıkılsa da önizleme süreci kalmasın: npx → vite, süreç grubunu kapat
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {
    /* zaten kapalı */
  }
};
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const VIEWS = [
  ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }],
  ['pc', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }],
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = {};
const errs = [];

/** Koşulu (sayfa içi ifade) sağlanana dek sabit adımla simüle et; kahraman 18:00'e kadar ayakta, kart ilk seçenek. */
const stepUntil = (pg, cond, opt = {}) =>
  pg.evaluate(
    ([cond, opt]) => {
      const G = window.__ofis.scene.getScene('Game'),
        ok = new Function('G', `return (${cond});`);
      for (let f = 0; f < 80000 && !G.over; f++) {
        if (ok(G)) break;
        if (!G.revealing)
          G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
        G.step(1 / 20);
        if (!opt.die && G.p.hp < G.p.maxHp * 0.5) G.p.hp = G.p.maxHp;
        if (G.choosing) G.choose(G.options[0]);
      }
      return { t: +G.t.toFixed(1), rt: +G.rt.toFixed(1), en: G.en.length, over: !!G.over };
    },
    [cond, opt],
  );

for (const [name, ctxOpt] of VIEWS) {
  if (ONLY && !ONLY.includes(name)) continue;
  const ctx = await b.newContext(ctxOpt);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(180000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&iv=1`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate(
    (seed) =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed, manual: true, iv: true }),
    SEED,
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    null,
    { timeout: 20000 },
  );
  // manual kipte boss giriş kartı gerçek saatle oynar, dünya adımları anlık: sahne karesinden önce kartın kapanmasını bekle
  const noCard = () =>
    pg.waitForFunction(() => !window.__ofis.scene.getScene('UI').intro?.active, null, { timeout: 30000 });
  const shot = async (k) => {
    await pg.waitForTimeout(150);
    await pg.screenshot({ path: path.join(OUT, `${name}-${k}.png`) });
  };
  const p = (probe[name] = {});
  // 1) mülakat kartı (dünya donuk)
  await pg.waitForTimeout(300);
  if (!JUMP) await shot('card');
  await pg.evaluate(() => (window.__ofis.scene.getScene('Game').iv.card = 0));
  if (JUMP)
    // 17:59'a atla: 18:00 öncesi olaylar (boss, imza olay, elit) kuyruktan düşer, 'end' kalır
    p.jump = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        tl = G.timeline,
        end = tl.q.find((e) => e.do === 'end');
      tl.q = tl.q.filter((e) => e === end);
      G.t = end.t - end.t / 540; // 09:00–18:00 = 540 oyun dakikası
      return { t: +G.t.toFixed(2), end: end.t };
    });
  if (!JUMP) {
    // 2) 11:30 kuşatma: olay ateşlendikten 1 gerçek sn sonra (yer işareti + rozet + halka içeri yürür)
    p.siege = await stepUntil(pg, "G.iv.log.some((l) => l.id === 'i2')");
    p.siege2 = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        r0 = G.rt;
      for (let f = 0; f < 400 && G.rt - r0 < 1; f++) G.step(1 / 20);
      return { marks: G.iv.marks.length, warns: G.iv.warns.length, ring: G.en.filter((e) => e.form).length };
    });
    await noCard();
    await shot('siege');
    // 3) 12:00 imza olayı (akın): rozetten sonra dökülürken
    p.ev1200 = await stepUntil(pg, "G.iv.log.some((l) => l.id === 'i3')");
    await stepUntil(pg, `G.rt >= ${p.ev1200.rt + 2.2}`);
    await noCard();
    await shot('1200-event');
  }
  // 4) 18:00 Sizi Ararız. manual kipte VS kartı gerçek saatle oynar (kısa kart ~1,5 sn), dünya adımları anlık: kareyi
  // kart açılır açılmaz al (eskiden Sizi doğana dek adımlayıp 1,6 sn bekliyordu; kart o arada kapanmış oluyordu)
  p.vs = await stepUntil(pg, '!!G.iv.finale');
  await pg.waitForFunction(
    () => (window.__ofis.scene.getScene('UI').intro?.getData('events') ?? []).includes('hero'),
    null,
    { timeout: 10000 },
  );
  await shot('1800-vs');
  // kart dokunuşla geçer (yüklü makinede gerçek saatli kart uzayabiliyor)
  for (let i = 0; i < 6; i++) {
    await pg.mouse.click(Math.round(ctxOpt.viewport.width / 2), Math.round(ctxOpt.viewport.height * 0.7));
    await pg.waitForTimeout(300);
  }
  await noCard();
  // Sizi doğar: çoğu zaman ekran dışında → kenarda boss renginde ok + mesafe, HUD'da "Sizi Ararız" çubuğu
  p.sizi = await stepUntil(pg, 'G.en.some((e) => e.sizi && e.hp > 0)');
  await shot('1800-arrow');
  // kovalar, ekrana girer ve yaklaşır (HUD çubuğunun altında kalmasın; temastan önce dur, temas run'ı bitirir)
  p.field = await stepUntil(
    pg,
    'G.en.some((e) => e.sizi && e.hp > 0 && G.onScreen(e, -40) && Math.hypot(e.x - G.p.x, e.y - G.p.y) < 130)',
  );
  await shot('1800-sizi');
  // Sizi'nin ekran boyu (CSS px): sprite yüksekliği × kamera zoom
  p.siziPx = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      e = G.en.find((x) => x.sizi && x.hp > 0),
      z = G.cameras.main.zoom;
    return {
      zoom: z,
      scale: +e.spr.scaleX.toFixed(3),
      frameH: e.spr.frame.height,
      css: +(e.spr.displayHeight * z).toFixed(1),
    };
  });
  // 5) tutanak: temas run'ı bitirir
  p.end = await stepUntil(pg, 'G.over', { die: true });
  await pg.waitForTimeout(900);
  await shot('tutanak');
  await ctx.close();
}
await b.close();
stop();
writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify({ probe, errs }, null, 2));
console.log(JSON.stringify({ probe, errs }, null, 1));
if (errs.length) process.exit(1);
