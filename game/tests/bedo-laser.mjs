#!/usr/bin/env node
// T27 BEDO AI göz lazeri (headless). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1). Dünya
// `manual: true`, tohum 7; süre eşiği yok (adım sayılı, makine yükünden bağımsız). Telefon 393×852 + PC 1920×1080.
// Kural (boss-attacks.json bedo.laser): hat ayaktan oyuncunun o anki yerine kilitlenir, `tele` boyunca yalnız uyarı
// (hasar yok), sonra `beam` sn ışın; içinde kalan bir kez vurulur, hattın dışına çıkan hiç vurulmaz. Uyarı ve ışın
// ekranda isabet hattının üstünde görünür (piksel yoklaması: hattın bandında camgöbeği piksel, öncesine göre).
// Diğer saldırı sayaçları ileri itilir, maiyet her adım temizlenir: yalnız lazer ölçülür (`damagePlayer` sarılır).
// T31 (Cenk 2026-12-19): aynı dosyada kısa Survivor Mute Bey kontrolü (Mülakat run'ı, `iv: true`): doğar (`boss_mute`
// dokusu), saldırır (davet/sessize alanı ya da paylaş bandı + `invite` maiyeti), ölür. Uzun koşu yok.
// Kullanım: node game/tests/bedo-laser.mjs [--dist <dist>]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const arg = (k) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : null;
};
const DIST = path.resolve(arg('--dist') ?? path.join(gameDir, 'dist'));

const freePort = () =>
  new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  });
const port = await freePort();
const vp = spawn('npx', ['vite', 'preview', '--outDir', DIST, '--port', String(port), '--strictPort'], {
  cwd: gameDir,
});
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  vp.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(to), res()));
});

const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, gold: 640, runs: 4, wins: 2 };
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? '  ✓' : '  ✗'} ${msg}`);
  if (!cond) fails.push(msg);
};

/** Sayfa içi yardımcılar (window.__t27). Lazer dışındaki saldırılar susturulur; RNG'ye dokunulmaz. */
const HELPERS = () => {
  const G = window.__ofis.scene.getScene('Game'),
    U = window.__ofis.scene.getScene('UI'),
    p = G.p;
  const raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  const log = [];
  const orig = G.damagePlayer.bind(G);
  G.damagePlayer = (d, src, atk) => {
    const bo = G.bosses.find((e) => e.type === 'bedo' && !e.dead);
    log.push({ src, atk, bt: bo?.atk?.beam?.laser?.t ?? null });
    return orig(d, src, atk);
  };
  G.t = 120;
  G.spawnT = 1e9;
  for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
  G.step(1 / 60);
  G.runEvent({ t: G.t, do: 'boss', type: 'bedo', time: '00:00', quote: '' });
  U.intro?.destroy();
  U.intro = undefined;
  G.holdForReveal(false);
  G.slowmo = 0;
  const boss = () => G.bosses.find((e) => e.type === 'bedo' && !e.dead && !e.seg);
  const T27 = {
    G,
    raf,
    log,
    boss,
    off: { x: -80, y: 0 },
    /** boss oyuncuya göre sabit, maiyet/mermi yok, can dolu */
    pin() {
      const bo = boss();
      if (!bo) return null;
      bo.x = p.x + T27.off.x;
      bo.y = p.y + T27.off.y;
      bo.kbx = bo.kby = 0;
      p.hp = p.maxHp;
      for (const e of [...G.en]) if (!e.dead && !e.boss) G.kill(e, true);
      for (const q of G.ebul) q.t = 1e9;
      return bo;
    },
    step(n) {
      for (let i = 0; i < n; i++) {
        T27.pin();
        G.step(1 / 60);
      }
    },
    /** lazeri hemen başlat: diğer sayaçlar ileri, lazer sayacı ~0 */
    arm() {
      const bo = T27.pin(),
        st = bo.atk;
      if (st.beam) delete st.beam.laser;
      st.busy = undefined;
      bo.wind = 0;
      for (const k of Object.keys(st.t)) st.t[k] = 99;
      st.t.laser = 0.001;
      log.length = 0;
      for (let i = 0; i < 10 && !st.beam?.laser; i++) T27.step(1);
      return !!st.beam?.laser;
    },
    state() {
      const bo = boss(),
        b = bo?.atk?.beam?.laser;
      return { has: !!b, t: b?.t ?? null, a: b?.a ?? null, busy: bo?.atk?.busy ?? null, wind: bo?.wind ?? 0 };
    },
    hits: () => log.filter((h) => h.src === 'bedo' && h.atk === 'laser'),
    /** hattın bandı (ekran px): başlangıçtan 30..150 px, ±10 px; yalnız yatay hat (a ≈ 0) */
    band() {
      const cam = G.cameras.main,
        r = G.game.canvas.getBoundingClientRect(),
        k = r.width / G.scale.width,
        bo = boss(),
        sx = (x) => r.left + (x - cam.worldView.x) * cam.zoom * k,
        sy = (y) => r.top + (y - cam.worldView.y) * cam.zoom * k;
      return {
        x0: Math.round(sx(bo.x + 30)),
        x1: Math.round(sx(bo.x + 150)),
        y0: Math.round(sy(bo.y - 10)),
        y1: Math.round(sy(bo.y + 10)),
      };
    },
    /** ekran görüntüsündeki camgöbeği piksel sayısı (bant içinde) */
    async cyan(b64, box) {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      const w = box.x1 - box.x0,
        h = box.y1 - box.y0,
        d = x.getImageData(box.x0, box.y0, w, h).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 215 && d[i + 1] > 170 && d[i] < 215) n++;
      return n;
    },
  };
  window.__t27 = T27;
  T27.step(30);
};

async function cyanNow(pg) {
  await pg.evaluate(() => window.__t27.raf());
  const box = await pg.evaluate(() => window.__t27.band());
  const shot = (await pg.screenshot()).toString('base64');
  return pg.evaluate(([s, bx]) => window.__t27.cyan(s, bx), [shot, box]);
}

async function run(pg, tag) {
  await pg.evaluate(HELPERS);
  const T = 0.9,
    BEAM = 0.7;
  // 1) içeride: oyuncu hattın ortasında (boss 80 px solda, aynı ayak hizası)
  const base0 = await cyanNow(pg);
  ok(await pg.evaluate(() => window.__t27.arm()), `${tag}: lazer başladı (uyarı)`);
  await pg.evaluate(() => window.__t27.step(27)); // u ≈ 0,5
  let s = await pg.evaluate(() => window.__t27.state());
  ok(
    s.busy === 'laser' && s.wind > 0 && s.t < T,
    `${tag}: uyarıda boss duruyor, saldırı meşgul (t ${s.t?.toFixed(2)})`,
  );
  ok(Math.abs(s.a) < 1e-6, `${tag}: hat oyuncuya kilitli (a ${s.a?.toFixed(3)})`);
  const tell = await cyanNow(pg);
  ok(tell > base0 + 25, `${tag}: uyarı hattı ekranda (camgöbeği ${base0} → ${tell})`);
  ok((await pg.evaluate(() => window.__t27.hits().length)) === 0, `${tag}: uyarı sırasında hasar yok`);
  await pg.evaluate(() => window.__t27.step(30)); // ışın içinde (t ≈ 0,95)
  s = await pg.evaluate(() => window.__t27.state());
  const beam = await cyanNow(pg);
  ok(s.t > T && s.t < T + BEAM, `${tag}: ışın evresi (t ${s.t?.toFixed(2)})`);
  ok(beam > tell, `${tag}: ışın uyarıdan dolu (camgöbeği ${tell} → ${beam})`);
  await pg.evaluate(() => window.__t27.step(54));
  let h = await pg.evaluate(() => window.__t27.hits());
  ok(h.length === 1, `${tag}: hattın içindeki oyuncu bir kez vuruldu (${h.length})`);
  ok(
    h.every((x) => x.bt >= T - 1e-6),
    `${tag}: vuruş uyarı bittikten sonra (t ${h.map((x) => x.bt?.toFixed(2))})`,
  );
  s = await pg.evaluate(() => window.__t27.state());
  ok(!s.has && !s.busy, `${tag}: lazer bitti, boss serbest`);

  // 2) dışarıda: uyarı sırasında 30 px yana çıkan oyuncu
  ok(await pg.evaluate(() => window.__t27.arm()), `${tag}: ikinci lazer başladı`);
  await pg.evaluate(() => {
    const t = window.__t27;
    t.step(12);
    t.off.y -= 30; // oyuncu boss'a göre 30 px aşağı (boss yukarı kaydı)
    t.step(80);
  });
  h = await pg.evaluate(() => window.__t27.hits());
  ok(h.length === 0, `${tag}: hattın dışına çıkan oyuncu vurulmadı (${h.length})`);
  // 3) uyarıdan sonra ışının içine giren oyuncu vurulur (hasar hattı = görsel)
  await pg.evaluate(() => (window.__t27.off.y = 0));
  ok(await pg.evaluate(() => window.__t27.arm()), `${tag}: üçüncü lazer başladı`);
  await pg.evaluate(() => {
    const t = window.__t27;
    t.off.y = -30;
    t.step(56); // uyarı dışarıda
    t.off.y = 0;
    t.step(40);
  });
  h = await pg.evaluate(() => window.__t27.hits());
  ok(h.length === 1 && h[0].bt >= T, `${tag}: ışına giren oyuncu vuruldu (${h.length})`);
}

/** T31: Survivor'da Mute Bey doğar, saldırır, ölür (telefon, Mülakat run'ı). */
async function muteCheck() {
  const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  await pg.goto(`http://localhost:${port}/?test&modes=0&ocak=0&seed=7`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.waitForTimeout(800);
  for (let k = 0; k < 4; k++) {
    await pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
    );
    const up = await pg
      .waitForFunction(() => window.__ofis?.scene.isActive('Game'), null, { timeout: 6000 })
      .then(() => true)
      .catch(() => false);
    if (up) break;
  }
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 30000 });
  await pg.waitForTimeout(600);
  console.log('▶ Survivor Mute Bey (telefon)');
  const r = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI'),
      p = G.p;
    const hits = [];
    const orig = G.damagePlayer.bind(G);
    G.damagePlayer = (d, src, atk) => (hits.push({ src, atk }), orig(d, src, atk));
    G.spawnT = 1e9;
    for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
    G.step(1 / 60);
    G.runEvent({ t: G.t, do: 'boss', type: 'mute', time: '00:00', quote: '' });
    U.intro?.destroy();
    U.intro = undefined;
    G.holdForReveal(false);
    G.slowmo = 0;
    const boss = () => G.bosses.find((e) => e.type === 'mute' && !e.dead && !e.seg);
    const bo = boss();
    const out = {
      iv: !!G.cfg?.iv,
      spawned: !!bo,
      tex: bo?.spr?.texture?.key ?? null,
      name: null,
      zone: 0,
      band: 0,
      minions: 0,
      dead: false,
    };
    const seen = new Set();
    for (let i = 0; i < 60 * 14 && boss(); i++) {
      const b0 = boss();
      b0.x = p.x - 70;
      b0.y = p.y;
      b0.kbx = b0.kby = 0;
      p.hp = p.maxHp;
      if (Object.keys(b0.atk?.zone ?? {}).length) out.zone++;
      if (G.bands.some((x) => x.src === 'mute')) out.band++;
      for (const e of G.en) if (!e.dead && e.minion === 'mute' && e.type === 'invite') seen.add(e);
      G.step(1 / 60);
    }
    out.minions = seen.size;
    out.atkHits = [...new Set(hits.filter((h) => h.src === 'mute').map((h) => h.atk))];
    const b1 = boss();
    if (b1) G.kill(b1);
    for (let i = 0; i < 30; i++) G.step(1 / 60);
    out.dead = !boss() && !G.bosses.some((e) => e.type === 'mute' && !e.dead);
    return out;
  });
  ok(r.iv, "Mute: Mülakat run'ı (iv)");
  ok(r.spawned && r.tex === 'boss_mute', `Mute: doğdu, doku ${r.tex}`);
  ok(r.zone > 0, `Mute: davet/sessize alanı kuruldu (${r.zone} adım)`);
  ok(r.band > 0, `Mute: paylaş bandı kuruldu (${r.band} adım)`);
  ok(r.minions > 0, `Mute: invite maiyeti doğdu (${r.minions})`);
  ok(r.dead, 'Mute: öldü');
  // Boss sahada kendi çizimiyle doğar: `spr` adı bir zombiyle çakışabilir (`ik`: İK boss'u ve İK çalışanı)
  const tex = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    return ['kuyruk', 'can', 'bedo', 'gm', 'm55', 'mute'].map((t) => {
      const e = G.spawn(t, G.p.x + 90, G.p.y);
      return [t, e.spr.texture.key];
    });
  });
  for (const [t, k] of tex) ok(k.startsWith('boss_'), `${t}: sahada kendi çizimi (${k})`);
  console.log(`  · Mute isabet eden saldırılar: ${r.atkHits.join(', ') || '-'}`);
  await ctx.close();
}

try {
  await muteCheck();
  for (const [tag, vw, vh] of [
    ['telefon', 393, 852],
    ['PC', 1920, 1080],
  ]) {
    const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
    pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
    const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 30000 });
    await pg.goto(`http://localhost:${port}/?test&modes=0&ocak=0&seed=7`);
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    await active('Title');
    await pg.waitForTimeout(800);
    for (let k = 0; k < 4; k++) {
      await pg.evaluate(() =>
        window.__ofis.scene
          .getScene('Title')
          .scene.start('Game', { persona: 'serkan', seed: 7, manual: true }),
      );
      const up = await pg
        .waitForFunction(() => window.__ofis?.scene.isActive('Game'), null, { timeout: 6000 })
        .then(() => true)
        .catch(() => false);
      if (up) break;
    }
    await active('UI');
    await pg.waitForTimeout(600);
    console.log(`▶ ${tag} ${vw}×${vh}`);
    await run(pg, tag);
    await ctx.close();
  }
} finally {
  vp.kill('SIGTERM');
  await b.close();
}
if (errs.length) fails.push(...errs);
if (fails.length) {
  console.error('T27 BEDO lazer testi KIRMIZI:', fails);
  process.exit(1);
}
console.log('T27 BEDO lazer + T31 Mute Bey testi YEŞİL');
// npx'in alt süreci (vite) boruyu açık tutabilir: GitHub'da test bitti ama süreç kapanmadı (2026-12-22)
process.exit(0);
