#!/usr/bin/env node
// F5D HUD v2 headless testi. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// - Bayrak KAPALI (`?test&hud2=0`; F5F'den beri veride açık): HUD bugünkü (telefon ve 960×540 şerit), boss çubuğu yok.
// - Bayrak AÇIK (varsayılan `?test`): boss'lu bir an (Hayro Şef, %60 can): üst orta boss çubuğu görünür ve düzendeki yerinde,
//   HUD alt %30'a (başparmak bölgesi) girmez, ulti sol alt köşede (F5L), çapı sınırda (F5P); boss devrilince çubuk gizlenir.
// - F5V premium boss çubuğu: isim plakası, %50/%25 çentikleri, hasarda kayıp can izi (iz > dolgu, sonra erir), öfkede
//   nabız (iki kademe), azaltılmış harekette iz/nabız yok; dikey telefonda SV + terfi + bilet tek şerit, can üstte.
// - F6O: dokunmatik telefonda şerit 2. satırda tam genişlik; boss çubuğu üst bandın altında.
// - F6R: PC 1366×768 ve 1920×1080, Hikâye ve Survivor, otomatik ulti boş/0/1: ulti düğmesi görünür ve ekran içinde;
//   otomatikte soluk + "OTO", hazırken E elle patlatır. Kareler: f6r-sonra-pc-{hikaye,survivor}[-oto].png
// Kareler: node game/tests/hud2.mjs --shots <klasör> → f5d-{once,sonra}-{phone,pc}-boss.png, f5v-<görünüm>.png
// (boss hasar almış, iz görünür)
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
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const b = await chromium.launch({ args: ['--mute-audio'] });
const VIEWS = [
  ['phone', { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }],
  [
    'phone-small',
    { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
  ],
  ['pc', { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }],
];

try {
  for (const [name, vp] of VIEWS)
    for (const on of [false, true]) {
      const tag = `${name} ${on ? 'hud2' : 'kapalı'}`;
      const ctx = await b.newContext(vp);
      const pg = await ctx.newPage();
      pg.setDefaultTimeout(60000);
      pg.setDefaultNavigationTimeout(120000);
      pg.on('pageerror', (e) => errs.push(`${tag} PAGE ${e.message}`));
      pg.on('console', (m) => m.type() === 'error' && errs.push(`${tag} CONSOLE ${m.text()}`));
      // F5F: HUD v2 veride açık (açık = varsayılan); mod menüsü atlanır, Personel Dosyası'ndan girilir
      await pg.goto(`http://localhost:${PORT}/?test&modes=0${on ? '' : '&hud2=0'}`);
      await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, {
        timeout: 30000,
      });
      await pg.evaluate((sv) => {
        localStorage.clear();
        localStorage.setItem('of_mute', '1');
        localStorage.setItem('of_ride', '0');
        localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
      }, SAVE);
      await pg.reload();
      await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
      await pg.evaluate(() =>
        window.__ofis.scene
          .getScene('Title')
          .scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
      );
      await pg.waitForFunction(
        () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
        null,
        { timeout: 20000 },
      );
      // boss'lu an: Hayro Şef oyuncunun sağ üstünde, %60 can; giriş kartı kapalı, kalabalık yok
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game'),
          U = window.__ofis.scene.getScene('UI'),
          p = G.p,
          dt = 1 / 60;
        G.t = 120;
        G.spawnT = 1e9;
        for (const e of G.en) G.kill(e, true);
        G.step(dt);
        G.runEvent({ t: G.t, do: 'boss', type: 'kuyruk', time: '00:00', quote: '' });
        U.intro?.destroy();
        U.intro = undefined;
        G.holdForReveal(false);
        G.slowmo = 0;
        const bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
        for (let i = 0; i < 40; i++) {
          bo.x = p.x + 70;
          bo.y = p.y - 50;
          G.step(dt);
          p.hp = p.maxHp;
        }
        bo.hp = Math.round(bo.maxhp * 0.6);
        if (G.ultiBar) G.ultiBar.v = 100;
        G.step(dt);
      });
      await pg.waitForTimeout(500);
      const pr = await pg.evaluate(() => {
        const L = window.__layout.current,
          U = window.__ofis.scene.getScene('UI'),
          G = window.__ofis.scene.getScene('Game'),
          bb = U.bossBar,
          ub = U.ubtn;
        return {
          W: L.W,
          H: L.H,
          kind: L.hud.kind,
          v2: L.hud.v2 ?? null,
          bar: bb ? { visible: bb.visible, rect: bb.rect } : null,
          // F6I: boss sprite'ının ekrandaki kutusu (mantıksal px)
          bossScr: (() => {
            const e = G.bosses.find((b) => !b.dead && !b.seg),
              r = e?.spr?.active ? e.spr.getBounds() : null,
              cam = G.cameras.main,
              k = U.cameras.main.zoom;
            return r
              ? {
                  x: ((r.x - cam.worldView.x) * cam.zoom) / k,
                  y: ((r.y - cam.worldView.y) * cam.zoom) / k,
                  w: (r.width * cam.zoom) / k,
                  h: (r.height * cam.zoom) / k,
                }
              : null;
          })(),
          ulti: ub ? { x: ub.x, y: ub.y, half: ub.half, vis: ub.c.visible, d: L.hud.ulti.d } : null,
          touch: L.input === 'touch',
          bosses: G.bosses.filter((e) => !e.dead && !e.seg).length,
          // F5F: baş üstü ad/can plakası (UIScene.drawBossUi); v2'de büyük çubukla çift olmasın diye çizilmez
          plate: [...U.bossUi.values()].some((u) => u.name.visible),
          // T20: dikey bantta boss çubuğunun beklenen y'si (çip satırları varsa onların altı; `bandStack` eşi)
          bossY: (() => {
            const c = L.hud.chips,
              n = Math.max(1, U.chipLines ?? 1);
            return U.chipCount > 0 ? c.y + n * c.h + (n - 1) * 4 + 4 : c.y;
          })(),
          chips: L.hud.chips,
          chipCount: U.chipCount,
          chipLines: U.chipLines,
          pause: L.hud.pause,
        };
      });
      ok(pr.bosses === 1, `${tag}: boss ayakta`);
      if (!on) {
        ok(pr.kind === 'strip' && !pr.v2, `${tag}: HUD bugünkü şerit (${pr.kind})`);
        ok(!pr.bar, `${tag}: boss çubuğu yok`);
        ok(pr.plate, `${tag}: baş üstü ad/can plakası görünür`);
      } else {
        const v = pr.v2;
        ok(pr.kind === 'corners' && !!v, `${tag}: HUD v2 köşe düzeni`);
        ok(!!pr.bar?.visible, `${tag}: boss çubuğu görünür`);
        ok(!pr.plate, `${tag}: baş üstü ad/can plakası yok (çubukla çift olmaz)`);
        // T10 (Cenk 2026-12-13 "boss oyunlardaki gibi ayrı çubuk olsun yukarda"): çubuk HUD'un boss yuvasında, üstte;
        // boss sprite'ını örtmez (F6I'nin dünyadaki çubuğu kalktı)
        const b = pr.bar?.rect,
          e = pr.bossScr;
        // T20: dikey bantta y yığının en altı (çiplerin altı), x/w/h yuvanınki
        const slot = v.band ? { ...v.boss, y: pr.bossY } : v.boss;
        ok(
          !!b && JSON.stringify(b) === JSON.stringify(slot),
          `${tag}: boss çubuğu HUD yuvasında (${JSON.stringify(b)} = ${JSON.stringify(slot)})`,
        );
        ok(!!b && b.y + b.h <= pr.H * 0.3, `${tag}: boss çubuğu ekranın üstünde (${b?.y})`);
        ok(
          !!b && (!e || !(b.x < e.x + e.w && e.x < b.x + b.w && b.y < e.y + e.h && e.y < b.y + b.h)),
          `${tag}: boss çubuğu boss sprite'ını örtmez`,
        );
        if (pr.touch && pr.W < pr.H) {
          // F6O: telefonda SV + terfi + bilet 2. satırda tam genişlik; T10: boss çubuğu onun altında tam genişlik
          const st = v.stat;
          ok(
            !!st && st.w >= pr.W - 32 && st.h >= 20 && st.h <= 24,
            `${tag}: 2. satır şeridi (${st && st.w}×${st?.h})`,
          );
          // T20 (Cenk 2026-12-17 "boss canı hud kısmında son sırada olmalı"): çubuk yığının en altında, tam
          // genişlik; SV + terfi şeridi ve çipler yerinde kalır (kayma yok), çubuk hepsinin altında
          const chipsB =
            pr.chipCount > 0 ? pr.chips.y + pr.chipLines * pr.chips.h + (pr.chipLines - 1) * 4 : -Infinity;
          ok(
            !!b && !!st && b.y >= st.y + st.h && b.y >= chipsB && b.w === st.w,
            `${tag}: boss çubuğu şeridin ve çiplerin altında, tam genişlik (${b?.y}, şerit alt ${st && st.y + st.h}, çip alt ${chipsB}, ${b?.w})`,
          );
        }
        ok(
          !!pr.ulti && pr.ulti.y > v.thumb.y && pr.ulti.y + pr.ulti.half <= pr.H && pr.ulti.x < pr.W / 4,
          `${tag}: ulti sol alt köşe (F5L; alt ${pr.ulti && pr.ulti.y + pr.ulti.half} ≤ ${pr.H})`,
        );
        // F5P (Cenk 2026-12-09 "ulti solda kocaman olmamalı"): PC farede Ø52–60, telefon Ø60–64; dokunma ≥ 48
        const [lo, hi] = pr.touch ? [60, 64] : [52, 60];
        ok(
          !!pr.ulti && pr.ulti.d >= lo && pr.ulti.d <= hi && 2 * pr.ulti.half >= 48,
          `${tag}: ulti Ø${pr.ulti?.d} (${lo}–${hi}), dokunma ${pr.ulti && 2 * pr.ulti.half}`,
        );
      }
      if (SHOTS)
        await pg.screenshot({ path: path.join(SHOTS, `f5d-${on ? 'sonra' : 'once'}-${name}-boss.png`) });
      if (on) {
        // F5V: plaka, çentikler, süre; hasar → kayıp can izi; öfke nabzı; azaltılmış hareket
        const bar = () => window.__ofis.scene.getScene('UI').bossBar.probe;
        // BL1 lider süresi ("· 1:30") bu sahnede yok: çubuğa sahte etiket (süre okunurluğu ve karede görünsün)
        await pg.evaluate(() => {
          const bb = window.__ofis.scene.getScene('UI').bossBar,
            u = bb.update.bind(bb);
          bb.update = (st) => u(st && { ...st, tag: ' · 1:30' });
        });
        await pg.waitForTimeout(100);
        const p0 = await pg.evaluate(bar);
        ok(p0.tag === '1:30', `${tag}: süre ayrı ve görünür (${p0.tag})`);
        ok(/HAYRO/i.test(p0.name) && p0.plate.w > 20, `${tag}: isim plakası (${p0.name}, ${p0.plate.w} px)`);
        ok(
          p0.notches.length === 2 &&
            p0.notches[0] === p0.well.x + Math.round(p0.well.w / 2) &&
            p0.notches[1] === p0.well.x + Math.round(p0.well.w / 4),
          `${tag}: %50 ve %25 çentikleri (${p0.notches.join(',')})`,
        );
        ok(
          Number.isInteger(p0.well.x) && Number.isInteger(p0.well.w) && Number.isInteger(p0.px.fill),
          `${tag}: çubuk tam sayı pikselde`,
        );
        ok(
          p0.plate.x + p0.plate.w <= p0.well.x || p0.plate.y + p0.plate.h <= p0.well.y,
          `${tag}: plaka çubuğu örtmez`,
        );
        // hasar: %60 → %40
        await pg.evaluate(() => {
          const G = window.__ofis.scene.getScene('Game'),
            bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
          bo.hp = Math.round(bo.maxhp * 0.4);
        });
        await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const p1 = await pg.evaluate(bar);
        ok(p1.flash >= p1.fill && p1.flash <= p1.ghost, `${tag}: parlama dolgu ile iz arasında`);
        await pg.waitForTimeout(200);
        const p2 = await pg.evaluate(bar);
        ok(
          Math.abs(p2.fill - 0.4) < 0.01 && p2.ghost > p2.fill + 0.1 && p2.px.ghost > p2.px.fill,
          `${tag}: kayıp can izi görünür (dolgu ${p2.fill.toFixed(2)}, iz ${p2.ghost.toFixed(2)})`,
        );
        if (SHOTS) {
          // karede iz görünsün: ekran görüntüsü (3x) yavaş; çekim boyunca küçük isabetler sürer (iz dolgunun gerisinde)
          await pg.evaluate(() => {
            const G = window.__ofis.scene.getScene('Game'),
              bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
            bo.hp = Math.round(bo.maxhp * 0.55);
            window.__f5vHit = setInterval(
              () => (bo.hp = Math.max(bo.maxhp * 0.3, bo.hp - bo.maxhp * 0.004)),
              40,
            );
          });
          await pg.waitForTimeout(500);
          await pg.screenshot({ path: path.join(SHOTS, `f5v-${name}.png`) });
          await pg.evaluate(() => clearInterval(window.__f5vHit));
        }
        // İz erimesi oyun saatiyle akar: yük altında 1,6 sn'de bitmiyor (sabit bekleme sonra iddia yanlış kırmızı verirdi).
        // Ölçüt aynı (iz − dolgu < 0,005); koşul tutana dek bekle, tavan 60 sn (dolarsa son ölçüm iddiada kırmızı verir).
        let p3 = await pg.evaluate(bar);
        const tMelt = Date.now();
        while (p3.ghost - p3.fill >= 0.005 && Date.now() - tMelt < 60000) {
          await pg.waitForTimeout(100);
          p3 = await pg.evaluate(bar);
        }
        ok(p3.ghost - p3.fill < 0.005, `${tag}: iz erir (${p3.ghost.toFixed(3)} → ${p3.fill.toFixed(3)})`);
        // öfke: iki kademeli nabız (≈ 1,6/sn)
        const lits = await pg.evaluate(async () => {
          const G = window.__ofis.scene.getScene('Game'),
            bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
          bo.rageOn = true;
          const out = new Set();
          for (let i = 0; i < 20; i++) {
            await new Promise((r) => setTimeout(r, 60));
            out.add(window.__ofis.scene.getScene('UI').bossBar.probe.lit);
          }
          return [...out];
        });
        ok(lits.length === 2, `${tag}: öfkede çubuk nabız atar (${lits.join('/')})`);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5v-${name}-rage.png`) });
        // azaltılmış hareket: iz ve nabız yok
        await pg.emulateMedia({ reducedMotion: 'reduce' });
        await pg.evaluate(() => {
          const G = window.__ofis.scene.getScene('Game'),
            bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
          bo.hp = Math.round(bo.maxhp * 0.3);
        });
        const calm = await pg.evaluate(async () => {
          const out = [];
          for (let i = 0; i < 8; i++) {
            await new Promise((r) => setTimeout(r, 60));
            out.push(window.__ofis.scene.getScene('UI').bossBar.probe);
          }
          return out;
        });
        ok(
          calm.every((q) => q.ghost === q.fill && q.flash === q.fill && !q.lit),
          `${tag}: azaltılmış harekette iz/parlama/nabız yok`,
        );
        await pg.emulateMedia({ reducedMotion: 'no-preference' });
        // boss devrilince çubuk gizlenir
        await pg.evaluate(() => {
          const G = window.__ofis.scene.getScene('Game');
          for (const e of G.bosses) if (!e.dead) G.kill(e, true);
          G.step(1 / 60);
        });
        await pg.waitForTimeout(300);
        const vis = await pg.evaluate(() => window.__ofis.scene.getScene('UI').bossBar?.visible);
        ok(vis === false, `${tag}: boss devrilince çubuk gizli`);
      }
      await ctx.close();
    }
  // F6R (Cenk 2026-12-10 "pc de ulti nere gitti hikayede göremedim"): PC'de çubuk satırı yok, ulti yalnız düğme.
  // Hikâye ve Survivor, Ayarlar "Otomatik ulti" boş/0/1: düğme görünür ve ekran içinde; otomatikte soluk + "OTO",
  // hazırken E elle patlatır (otomatik açıkken düğme gizleniyordu, PC'de ulti hiç görünmüyordu).
  for (const [w, h] of [
    [1366, 768],
    [1920, 1080],
  ])
    for (const story of [true, false])
      for (const ua of [null, '0', '1']) {
        const tag = `f6r pc ${w}×${h} ${story ? 'hikâye' : 'survivor'} oto=${ua ?? 'boş'}`;
        const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        const pg = await ctx.newPage();
        pg.setDefaultTimeout(60000);
        pg.setDefaultNavigationTimeout(120000);
        pg.on('pageerror', (e) => errs.push(`${tag} PAGE ${e.message}`));
        pg.on('console', (m) => m.type() === 'error' && errs.push(`${tag} CONSOLE ${m.text()}`));
        await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
        await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, {
          timeout: 30000,
        });
        await pg.evaluate(
          ([sv, ua]) => {
            localStorage.clear();
            localStorage.setItem('of_mute', '1');
            localStorage.setItem('of_ride', '0');
            if (ua !== null) localStorage.setItem('of_ultiauto', ua);
            localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
          },
          [SAVE, ua],
        );
        await pg.reload();
        await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
        await pg.evaluate((story) => {
          window.__flow.story = story;
          window.__ofis.scene
            .getScene('Title')
            .scene.start('Game', { persona: 'pinar', seed: 7, manual: true });
        }, story);
        await pg.waitForFunction(
          () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
          null,
          { timeout: 20000 },
        );
        await pg.evaluate(() => {
          const G = window.__ofis.scene.getScene('Game');
          G.spawnT = 1e9;
          for (let i = 0; i < 5; i++) G.step(1 / 60);
        });
        await pg.waitForTimeout(300);
        const probe = () =>
          pg.evaluate(() => {
            const L = window.__layout.current,
              G = window.__ofis.scene.getScene('Game'),
              u = window.__ofis.scene.getScene('UI').ubtn;
            return {
              W: L.W,
              H: L.H,
              mode: G.cfg.mode,
              auto: G.autoUlti(),
              name: G.ulti()?.name,
              used: G.ultiBar?.used ?? -1,
              active: G.ultiBar?.active ?? -1,
              u: u
                ? {
                    x: u.x,
                    y: u.y,
                    half: u.half,
                    vis: u.c.visible,
                    alpha: u.c.alpha,
                    lbl: u.name?.text ?? null,
                  }
                : null,
            };
          });
        const p = await probe();
        const auto = ua === '1';
        ok(p.mode === (story ? 'story' : 'survivor'), `${tag}: mod ${p.mode}`);
        ok(p.auto === auto, `${tag}: otomatik ulti ${p.auto}`);
        ok(!!p.u?.vis, `${tag}: ulti düğmesi görünür`);
        ok(
          !!p.u &&
            p.u.x - p.u.half >= 0 &&
            p.u.x + p.u.half <= p.W &&
            p.u.y - p.u.half >= 0 &&
            p.u.y + p.u.half <= p.H,
          `${tag}: düğme ekran içinde (${p.u && [p.u.x, p.u.y, p.u.half]} / ${p.W}×${p.H})`,
        );
        ok(
          auto
            ? p.u?.alpha > 0.3 && p.u?.alpha < 1 && p.u?.lbl === 'OTO'
            : p.u?.alpha === 1 && p.u?.lbl === p.name,
          `${tag}: ${auto ? 'soluk + "OTO"' : 'tam opak + ulti adı'} (alfa ${p.u?.alpha}, "${p.u?.lbl}")`,
        );
        if (SHOTS && w === 1366 && ua === '1')
          await pg.screenshot({
            path: path.join(SHOTS, `f6r-sonra-pc-${story ? 'hikaye' : 'survivor'}-oto.png`),
          });
        if (SHOTS && w === 1366 && ua === null)
          await pg.screenshot({
            path: path.join(SHOTS, `f6r-sonra-pc-${story ? 'hikaye' : 'survivor'}.png`),
          });
        if (auto) {
          // otomatikte de hazırken E elle patlatır (düğme soluk ama çalışır)
          await pg.evaluate(() => {
            const G = window.__ofis.scene.getScene('Game');
            G.ultiBar.v = 100;
          });
          await pg.waitForTimeout(200);
          await pg.keyboard.press('KeyE');
          await pg.waitForTimeout(200);
          const q = await probe();
          ok(q.used >= 1 || q.active > 0, `${tag}: E ultiyi elle patlattı (kullanım ${q.used})`);
        }
        await ctx.close();
      }
} finally {
  await b.close();
  server.kill();
}
ok(errs.length === 0, `sayfa hatası yok ${errs.length ? JSON.stringify(errs.slice(0, 5)) : ''}`);
console.log(fails.length ? `\nHUD2 FAIL (${fails.length})` : '\nHUD2 OK');
process.exit(fails.length ? 1 : 0);
