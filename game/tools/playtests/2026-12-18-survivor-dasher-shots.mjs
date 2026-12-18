// Atılan düşman (Survivor gap §2.B, "Deadline Koşucusu", iç id dasher) kareleri: telefon 402×874 ve PC 1920×1080'de
// uyarı başı → uyarı sonu → atılma → yorgunluk dizisi ve ~12:45 kalabalığında uyarı hattı. Mülakat Günü (?iv=1).
// Önce `npm run game:build`; sessiz (?test, --mute-audio, of_mute=1). Süre bütçesi yok: koşul sağlanana dek simülasyon.
//   node game/tools/playtests/2026-12-18-survivor-dasher-shots.mjs [klasör]   (ONLY=phone|pc, SEED=7)
//   → <klasör>/<phone|pc>-{1-tele,2-tele-end,3-dash,4-tired,crowd}.png, *-art.png (yalnız izlenen düşman), probe.json (anim: evre ↔ dasher_<evre>)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/survivor-dasher'));
mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const SEED = +(process.env.SEED || 7);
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
  ['phone', { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }],
  ['pc', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }],
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = {};
const errs = [];

/**
 * Koşulu (sayfa içi ifade, `G` ve `D` = izlenen atılan düşman) sağlanana dek 1/60 adımla simüle et. Kahraman ayakta
 * tutulur, kart ilk seçenek. `walk`: kahraman yavaş daire çizer (yoksa durur: uyarı karesi için).
 */
const stepUntil = (pg, cond, opt = {}) =>
  pg.evaluate(
    ([cond, opt]) => {
      const G = window.__ofis.scene.getScene('Game'),
        ok = new Function('G', 'D', `return (${cond});`);
      let f = 0;
      for (; f < 200000 && !G.over; f++) {
        if (ok(G, window.__dash)) break;
        if (opt.walk !== false && !G.revealing)
          G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 140) * 40, y: 400 + Math.sin(f / 110) * 40 };
        else G.joy = null;
        G.step(1 / 60);
        if (G.p.hp < G.p.maxHp * 0.6) G.p.hp = G.p.maxHp;
        if (G.choosing) G.choose(G.options[0]);
      }
      const D = window.__dash;
      return {
        f,
        t: +G.t.toFixed(1),
        rt: +G.rt.toFixed(1),
        en: G.en.length,
        dashers: G.en.filter((e) => e.dsh).length,
        st: D?.dsh?.st ?? null,
        d: D ? +Math.hypot(D.x - G.p.x, D.y - G.p.y).toFixed(1) : null,
        stat: { ...G.dashStat },
        over: !!G.over,
      };
    },
    [cond, opt],
  );

for (const [name, ctxOpt] of VIEWS) {
  if (ONLY && !ONLY.includes(name)) continue;
  const ctx = await b.newContext(ctxOpt);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(240000);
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
  // boss giriş kartı gerçek saatle oynar (manual kipte dünya adımları anlık): dokunuşla geçilir
  const noCard = async () => {
    for (let i = 0; i < 40; i++) {
      if (!(await pg.evaluate(() => !!window.__ofis.scene.getScene('UI').intro?.active))) return;
      await pg.mouse.click(Math.round(ctxOpt.viewport.width / 2), Math.round(ctxOpt.viewport.height * 0.7));
      await pg.waitForTimeout(400);
    }
  };
  const shot = async (k) => {
    await noCard();
    await pg.waitForTimeout(150);
    await pg.screenshot({ path: path.join(OUT, `${name}-${k}.png`) });
    // izlenen düşmanın evresi ve oynayan animasyon (art/dasher-art.ts dasher_<evre>)
    (probe[name].anim ??= {})[k] = await pg.evaluate(() => {
      const D = window.__dash,
        cam = window.__ofis.scene.getScene('Game').cameras.main; // ekran px = (dünya − görüş) × zoom
      return D
        ? {
            st: D.dsh.st,
            anim: D.spr.anims?.currentAnim?.key ?? null,
            frame: D.spr.frame?.name,
            px: [
              Math.round((D.x - cam.worldView.x) * cam.zoom),
              Math.round((D.y - cam.worldView.y) * cam.zoom),
            ],
          }
        : null;
    });
    // `-art` karesi: zemin + izlenen düşman; geri kalan çizim bir an gizli (yalnız görünürlük, simülasyon ve RNG
    // değişmez; render() görünürlüğe dokunmaz); kalabalıkta evre karesi okunsun. Sonra geri açılır.
    if (!probe[name].anim[k]) return;
    const hid = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        off = [];
      // ofis (≤ −9e5), yer işareti ve atılma şeridi kalır; kırıntı katmanı (−8e5) ve üstü (düşman, kahraman, efekt) + UI gizli
      for (const o of G.children.list)
        if (o !== window.__dash.spr && o !== G.dashG && o !== G.ivG && o.visible && o.depth > -8.5e5) {
          o.setVisible(false);
          off.push(o);
        }
      if (U.scene.isVisible()) {
        U.scene.setVisible(false);
        off.push(U.scene);
      }
      window.__hid = off;
      return off.length;
    });
    await pg.waitForTimeout(120);
    await pg.screenshot({ path: path.join(OUT, `${name}-${k}-art.png`) });
    await pg.evaluate(() => {
      for (const o of window.__hid) if (o.active ?? true) o.setVisible(true);
      window.__hid = null;
    });
    probe[name].anim[k].hid = hid;
  };
  const p = (probe[name] = {});
  await pg.waitForTimeout(300);
  await pg.evaluate(() => (window.__ofis.scene.getScene('Game').iv.card = 0));
  // 1) ilk atılan düşman ekranda uyarıya girene dek (12:00 sonrası damla doğuş); izlenen düşman window.__dash.
  // Boss sahada olabilir (2026-12-18 eğrisinde ilk uyarılar boss varken geliyor; boss'suz şart hiç tutmuyordu)
  const pick =
    "(window.__dash = G.en.find((e) => e.dsh && !e.dead && e.dsh.st === 'tele' && e.dsh.t < 0.06 && G.onScreen(e, -30)))";
  p.tele = await stepUntil(pg, pick);
  await shot('1-tele');
  // 2) uyarı sonu (parlama hızlı, hat dolu); kahraman durur ki hat kahramana dönük kalsın
  p.teleEnd = await stepUntil(pg, "D.dsh.st !== 'tele' || D.dsh.t > 0.6", { walk: false });
  await shot('2-tele-end');
  // 3) atılma ortası
  p.dash = await stepUntil(pg, "D.dead || D.dsh.st !== 'tele' && (D.dsh.st !== 'dash' || D.dsh.went > 70)", {
    walk: false,
  });
  await shot('3-dash');
  // 4) yorgunluk
  p.tired = await stepUntil(pg, "D.dead || D.dsh.st === 'tired' && D.dsh.t > 0.25 || D.dsh.st === 'walk'", {
    walk: false,
  });
  await shot('4-tired');
  // 5) kalabalık (12:40 sonrası, yoğun satır) içinde uyarı
  p.crowd = await stepUntil(
    pg,
    `G.t >= ${(12 * 60 + 40 - 540) * (900 / 540)} && G.en.length >= 60 && ${pick} && window.__dash.dsh.t > 0.02`,
  );
  p.crowd2 = await stepUntil(pg, "D.dsh.st !== 'tele' || D.dsh.t > 0.45", { walk: false });
  await shot('crowd');
  p.zoom = await pg.evaluate(() => window.__ofis.scene.getScene('Game').cameras.main.zoom);
  await ctx.close();
}
await b.close();
stop();
writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify({ probe, errs }, null, 2));
console.log(JSON.stringify({ probe, errs }, null, 1));
if (errs.length) process.exit(1);
