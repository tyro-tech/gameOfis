#!/usr/bin/env node
// T21 yeni sürüm bildirimi, headless (önce: npm run game:build). Sessiz (?test, --mute-audio).
// Sahte version.json (Playwright route, gelecekte bir derleme) ile:
// - ?test: kontrol yok (version.json isteği yok, bildirim sahnesi başlamaz)
// - ?test&updtest: başlıkta çıkar; mesai içinde algılanırsa beklemede kalır; molada ve gün sonu tutanağında çıkar
// - × ile kapatılan sürüm yeniden yüklemede sorulmaz; Yenile sayfayı yeniden yükler, kayıt yerinde kalır
// Ekran görüntüsü: `node game/tests/update.mjs --shots <klasör>` (telefon 402×874, PC 1280×800; başlık + mola).
// Koşul + üst sınır beklemeleri; sabit süre bütçesi yok. Geçme şartı: tüm kontroller OK ve "ERR []".
import { isDeepStrictEqual } from 'node:util';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const si = process.argv.indexOf('--shots');
const shots = si > 0 ? path.resolve(process.argv[si + 1]) : null;
if (shots) mkdirSync(shots, { recursive: true });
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
const FAKE = { id: 'fake.2099-01-01T00:00:00.000Z', sha: 'fake', time: '2099-01-01T00:00:00.000Z' };
const BASE = `http://localhost:${PORT}/`;
const b = await chromium.launch({ args: ['--mute-audio'] });
try {
  const open = async (viewport, scale) => {
    const pg = await b.newPage({ viewport, deviceScaleFactor: scale });
    pg.setDefaultNavigationTimeout(120000); // tavan (yük altında 'load' geç gelebilir), bekleme değil
    pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
    pg.on('console', (m) => {
      if (m.type() === 'error') errs.push(m.text());
    });
    const hits = { n: 0 };
    await pg.route('**/version.json*', (r) => {
      hits.n++;
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify(FAKE) });
    });
    return { pg, hits };
  };
  const title = (pg) =>
    pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  const probe = (pg) => pg.evaluate(() => window.__ofis.scene.getScene('Update').probe());
  const waitShown = (pg, ctx, shown = true) =>
    pg.waitForFunction(
      ([ctx, shown]) => {
        const p = window.__ofis.scene.getScene('Update').probe();
        return p.ctx === ctx && p.shown === shown;
      },
      [ctx, shown],
      { timeout: 10000 },
    );
  /** fade-in (160 ms) bitsin: kare tam opak */
  const settle = (pg) =>
    pg.waitForFunction(
      () => {
        const s = window.__ofis.scene.getScene('Update');
        return !s.tweens.getTweens().length;
      },
      null,
      { timeout: 5000 },
    );
  const shot = async (pg, name) => {
    if (!shots) return;
    await settle(pg);
    const f = path.join(shots, name + '.png');
    await pg.screenshot({ path: f });
    console.log('kare:', f);
  };
  const startGame = (pg) =>
    pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
    );
  const step = (pg, n) =>
    pg.evaluate((n) => {
      const G = window.__ofis.scene.getScene('Game');
      for (let i = 0; i < n && !G.over; i++) G.step(1 / 20);
    }, n);

  // 1) test kipi: kontrol yok
  {
    const { pg, hits } = await open({ width: 402, height: 874 }, 2);
    await pg.goto(BASE + '?test&modes=0');
    await title(pg);
    // ilk kontrol (açılıştan 4 sn) yapılmış olurdu: süre geçene kadar bekle (koşul; üst sınır 20 sn)
    await pg.waitForFunction(() => performance.now() > 7000, null, { timeout: 20000, polling: 250 });
    ok(hits.n === 0, `?test: version.json istenmedi (${hits.n})`);
    ok(
      await pg.evaluate(() => !window.__ofisUpdate.enabled && !window.__ofis.scene.isActive('Update')),
      '?test: kontrol kapalı, bildirim sahnesi başlamadı',
    );
    await pg.close();
  }

  // 2) telefon: başlık → mesai (beklemede) → mola → tutanak → kapat → yeniden yükle
  {
    const { pg, hits } = await open({ width: 402, height: 874 }, 2);
    await pg.goto(BASE + '?test&modes=0&updtest');
    await title(pg);
    await pg.evaluate(() => localStorage.clear());
    await pg.reload();
    await title(pg);
    await pg.evaluate(() => window.__ofisUpdate.check());
    ok(hits.n >= 1, `updtest: version.json istendi (${hits.n})`);
    await waitShown(pg, 'title');
    ok(true, 'başlıkta bildirim çıktı');
    const p0 = await probe(pg);
    ok(p0.pending === FAKE.id, 'bekleyen sürüm sahte derleme');
    await shot(pg, 'phone-title');
    // başlıkta modal panel (Ayarlar, uyarı kartı; ui/keys.ts markModal) açıkken üst kenarı örtmez
    await pg.evaluate(() => window.__ofis.scene.getScene('Title').data.set('modal', 1));
    await waitShown(pg, 'busy', false);
    await pg.evaluate(() => window.__ofis.scene.getScene('Title').data.set('modal', 0));
    await waitShown(pg, 'title');
    ok(true, 'başlıkta modal açıkken gizlendi, kapanınca döndü');

    // mesai: bildirim gizlenir; mesai içinde algılanan sürüm beklemede kalır
    await pg.evaluate(() => (window.__ofisUpdate.pending = null));
    await startGame(pg);
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 15000 });
    await step(pg, 40);
    await pg.evaluate(() => window.__ofisUpdate.check());
    await step(pg, 40);
    // en az iki bildirim döngüsü (250 ms) geçsin; koşul: süre (üst sınır var)
    const t0 = await pg.evaluate(() => performance.now());
    await pg.waitForFunction((t0) => performance.now() - t0 > 700, t0, { timeout: 5000, polling: 100 });
    const p1 = await probe(pg);
    ok(
      p1.pending === FAKE.id && p1.ctx === 'busy' && !p1.shown,
      `mesai içinde algılandı, çıkmadı (${JSON.stringify(p1)})`,
    );

    // mola: çıkar, uyarı satırıyla
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').pause());
    await waitShown(pg, 'pause');
    const p2 = await probe(pg);
    ok(/baştan/.test(p2.sub), `molada çıktı, uyarı: "${p2.sub}"`);
    await shot(pg, 'phone-pause');
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').resume());
    await waitShown(pg, 'busy', false);
    ok(true, 'moladan dönünce gizlendi');

    // gün sonu (kayıp: tutanak eşzamanlı)
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').end(false));
    await waitShown(pg, 'over');
    ok(true, 'gün sonu tutanağında çıktı');
    await shot(pg, 'phone-over');

    // × : bu sürüm bir daha sorulmaz
    await settle(pg);
    const p3 = await probe(pg);
    await pg.mouse.click(p3.closeAt.x, p3.closeAt.y);
    await pg.waitForFunction(() => !window.__ofis.scene.getScene('Update').probe().shown, null, {
      timeout: 5000,
    });
    ok(
      (await pg.evaluate(() => localStorage.getItem('of_upd_skip'))) === FAKE.id,
      '× kapattı, sürüm kimliği kayda yazıldı',
    );
    await pg.reload();
    await title(pg);
    await pg.evaluate(() => window.__ofisUpdate.check());
    await pg.waitForFunction(() => window.__ofis.scene.getScene('Update').probe().ctx === 'title', null, {
      timeout: 10000,
    });
    const t1 = await pg.evaluate(() => performance.now());
    await pg.waitForFunction((t1) => performance.now() - t1 > 700, t1, { timeout: 5000, polling: 100 });
    const p4 = await probe(pg);
    ok(p4.pending === FAKE.id && !p4.shown, 'kapatılan sürüm yeniden yüklemede sorulmadı');

    // Yenile: kayıt yerinde, sayfa yeniden yüklenir
    await pg.evaluate(() => localStorage.removeItem('of_upd_skip'));
    await pg.reload();
    await title(pg);
    await pg.evaluate(() => window.__ofisUpdate.check());
    await waitShown(pg, 'title');
    const save0 = await pg.evaluate(() => localStorage.getItem('of_save_phaser_v1'));
    await settle(pg);
    const p5 = await probe(pg);
    const nav = pg.waitForEvent('framenavigated', { timeout: 15000 });
    await pg.mouse.click(p5.refreshAt.x, p5.refreshAt.y);
    await nav;
    await title(pg);
    // içerik karşılaştırılır: yükleme alanları standart sıraya koyar (eskiden açılma töreni kaydı önceden yazıyordu)
    const save1 = await pg.evaluate(() => localStorage.getItem('of_save_phaser_v1'));
    ok(
      !!save0 && !!save1 && isDeepStrictEqual(JSON.parse(save1), JSON.parse(save0)),
      'Yenile sayfayı yeniden yükledi, kayıt aynı',
    );
    await pg.close();
  }

  // 3) PC: başlık + mola (yalnız ekran görüntüsü için de çıkar)
  {
    const { pg } = await open({ width: 1280, height: 800 }, 1);
    await pg.goto(BASE + '?test&modes=0&updtest');
    await title(pg);
    await pg.evaluate(() => window.__ofisUpdate.check());
    await waitShown(pg, 'title');
    ok(true, 'PC: başlıkta çıktı');
    await shot(pg, 'pc-title');
    await startGame(pg);
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 15000 });
    await step(pg, 20);
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').pause());
    await waitShown(pg, 'pause');
    ok(true, 'PC: molada çıktı');
    await shot(pg, 'pc-pause');
    await pg.close();
  }
} catch (e) {
  fails.push(String(e?.stack ?? e));
  console.log('FAIL', e);
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs));
process.exit(fails.length || errs.length ? 1 : 0);
