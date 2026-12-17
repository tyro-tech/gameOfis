#!/usr/bin/env node
// T25 Lodos/Poyraz yön testi (headless). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1). Dünya
// `manual: true`, tohum 7; süre eşiği yok (adım sayılı, makine yükünden bağımsız). PC 1920×1080.
// Kural: rüzgâr en yakın düşmana eser (weapons.ts `lodos`); hasar hattı, çizilen şerit ve isabet efektleri aynı
// tarafta olmalı. Hata (T9b): şerit sol çapalı (ax 8 / 136) ve Phaser 4 flipX görüntüyü çapa etrafında değil kendi
// kutusunda aynalar → sola esen rüzgâr kahramanın SAĞINDA, geriye doğru çiziliyordu (hasar doğru tarafta).
// Senaryolar (Erhan, Lodos 3 ve Poyraz 1): klavyeyle sağa yürü (düşman önde), sola yürü (düşman önde), dur (son yön
// korunur), joystick'le (fare) sağa sürükle + bırak (son yön korunur), sağa kaçarken düşman arkada (rüzgâr arkaya,
// şerit de arkada). Her rüzgârda ölçülür: hız vektörü (ux), fx pozu (flip/rot), çizilen görüntünün kutusu ve çapa
// pikselinin ekrandaki yeri, hasar alan düşmanın tarafı, kahramanın face/flipX'i.
// Kullanım: node game/tests/lodos-dir.mjs [--dist <dist>]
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

/** Sayfa içi ölçüm yardımcıları (window.__t25). Hiçbiri RNG'ye ya da kurallara dokunmaz. */
const HELPERS = () => {
  const G = window.__ofis.scene.getScene('Game');
  const raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  const mine = new Set();
  window.__t25 = {
    G,
    raf,
    /** silahı kur, sahneyi boşalt */
    arm(w) {
      G.t = 150;
      G.spawnT = 1e9;
      for (let i = 0; i < 10; i++) G.step(1 / 60);
      for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
      G.w = { ...w };
      G.recompute?.();
      G.wt = {};
    },
    /** kahramana göre (dx, dy) uzağa sabit, dayanıklı bir düşman */
    foe(dx, dy) {
      const p = G.p,
        e = G.spawn('zombie', p.x + dx, p.y + dy);
      e.maxhp *= 50;
      e.hp = e.maxhp;
      e.spd = 0;
      mine.add(e);
      return e;
    },
    clear() {
      for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
      mine.clear();
    },
    /** n adım; araya giren (bizim olmayan) düşmanları sil, kahraman ölmesin */
    steps(n) {
      for (let i = 0; i < n; i++) {
        G.spawnT = 1e9;
        for (const e of G.en) if (!e.dead && !mine.has(e)) G.kill(e, true);
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
      }
    },
    /** yalnız silahın bekleme süresini sıfırla (bir sonraki adımda eser) */
    ready() {
      for (const k in G.w) G.wt[k] = 0;
    },
    /** son rüzgârın ölçümü: fx pozu, çizilen görüntü kutusu, çapa pikseli, hasar alanların tarafı */
    gust() {
      const p = G.p,
        f = [...G.fx].reverse().find((x) => x.k === 'px' && /_gust$/.test(x.px));
      if (!f) return null;
      const img = G.pxTop.imgs.find((m) => m.visible && m.frame.name.startsWith(f.px + '_'));
      let box = null,
        anchor = null;
      if (img) {
        const W = img.width,
          ox = img.originX,
          left = img.x - ox * W;
        box = { l: left - p.x, r: left + W - p.x };
        // Phaser 4.2.1 (TransformerImage): flipX görüntüyü origin kutusunun içinde aynalar; kaynak pikseli c,
        // aynalıyken kutunun (W - c). sütununa düşer. Çapa (kaynak ax, art/pxfx.ts PXFX) ekranda nerede?
        const srcAx = window.__t25.def[f.px],
          col = img.flipX ? W - srcAx : srcAx;
        anchor = left + col - p.x;
      }
      const hit = [...mine].filter((e) => e.hp < e.maxhp).map((e) => Math.sign(Math.round(e.x - p.x)));
      return {
        px: f.px,
        flip: !!f.flip,
        rot: f.rot ?? 0,
        imgFlip: img ? img.flipX : null,
        imgRot: img ? img.rotation : null,
        box,
        anchor,
        hit,
        face: p.face,
        heroFlip: G.ps.flipX,
      };
    },
    def: { lodos_gust: 8, poyraz_gust: 8 },
  };
};

async function scenario(pg, name, w, opts) {
  // opts: { foe: [dx, dy], walk: 'ArrowRight'|'ArrowLeft'|null, joy: [dx]|null, release: bool, want: sign }
  await pg.evaluate((w) => window.__t25.arm(w), w);
  await pg.evaluate(() => window.__t25.clear());
  if (opts.walk) {
    await pg.keyboard.down(opts.walk);
    await pg.evaluate(() => window.__t25.raf());
  }
  if (opts.joy) {
    await pg.mouse.move(960, 700);
    await pg.mouse.down();
    await pg.mouse.move(960 + opts.joy, 700, { steps: 4 });
    await pg.evaluate(() => window.__t25.raf());
  }
  // yürü (yön kurulur), sonra düşman + rüzgâr
  await pg.evaluate(() => window.__t25.steps(20));
  if (opts.release) {
    if (opts.walk) await pg.keyboard.up(opts.walk);
    if (opts.joy) await pg.mouse.up();
    await pg.evaluate(() => window.__t25.raf());
    await pg.evaluate(() => window.__t25.steps(30)); // joystick yumuşatması sönsün: kahraman durdu
  }
  await pg.evaluate((d) => {
    window.__t25.foe(d[0], d[1]);
    window.__t25.ready();
    window.__t25.steps(2);
  }, opts.foe);
  await pg.evaluate(() => window.__t25.raf());
  const m = await pg.evaluate(() => window.__t25.gust());
  if (!opts.release) {
    if (opts.walk) await pg.keyboard.up(opts.walk);
    if (opts.joy) await pg.mouse.up();
  }
  console.log(`▶ ${name}`, JSON.stringify(m));
  if (!m) return ok(false, `${name}: rüzgâr esmedi`);
  const s = opts.want;
  ok(
    m.hit.length > 0 && m.hit.every((h) => h === s),
    `${name}: hasar ${s > 0 ? 'sağda' : 'solda'} (${m.hit})`,
  );
  ok(m.flip === s < 0 && m.rot === 0, `${name}: fx pozu flip=${m.flip} rot=${m.rot}`);
  ok(
    !!m.box && Math.sign(m.box.l + m.box.r) === s,
    `${name}: şerit kutusu rüzgâr tarafında (${JSON.stringify(m.box)})`,
  );
  ok(
    m.anchor !== null && Math.abs(m.anchor) <= 1,
    `${name}: şeridin çapası kahramanda (çapa ${m.anchor} px)`,
  );
  if (opts.face)
    ok(m.face === opts.face && m.heroFlip === opts.face < 0, `${name}: yön korunur face=${m.face}`);
}

try {
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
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
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'erhan', seed: 7, manual: true }),
    );
    const up = await pg
      .waitForFunction(() => window.__ofis?.scene.isActive('Game'), null, { timeout: 6000 })
      .then(() => true)
      .catch(() => false);
    if (up) break;
  }
  await active('UI');
  await pg.waitForTimeout(600);
  await pg.evaluate(HELPERS);
  for (const [w, tag] of [
    [{ lodos: 3 }, 'lodos'],
    [{ poyraz: 1 }, 'poyraz'],
  ]) {
    await scenario(pg, `${tag} sağa yürü, düşman önde`, w, {
      walk: 'ArrowRight',
      foe: [60, 0],
      want: 1,
      face: 1,
    });
    await scenario(pg, `${tag} sola yürü, düşman önde`, w, {
      walk: 'ArrowLeft',
      foe: [-60, 0],
      want: -1,
      face: -1,
    });
    await scenario(pg, `${tag} sola yürü, dur`, w, {
      walk: 'ArrowLeft',
      release: true,
      foe: [-60, 0],
      want: -1,
      face: -1,
    });
    await scenario(pg, `${tag} joystick sağa, bırak`, w, {
      joy: 120,
      release: true,
      foe: [60, 0],
      want: 1,
      face: 1,
    });
    await scenario(pg, `${tag} joystick sola, bırak`, w, {
      joy: -120,
      release: true,
      foe: [-60, 0],
      want: -1,
      face: -1,
    });
    // kaçış: sağa yürürken düşman arkada → rüzgâr hedefe (sola) eser; şerit de solda olmalı (Cenk'in gördüğü hata)
    await scenario(pg, `${tag} sağa kaç, düşman arkada`, w, {
      walk: 'ArrowRight',
      foe: [-60, 0],
      want: -1,
      face: 1,
    });
  }
  await ctx.close();
} finally {
  vp.kill('SIGTERM');
  await b.close();
}
if (errs.length) fails.push(...errs);
if (fails.length) {
  console.error('T25 Lodos yön testi KIRMIZI:', fails);
  process.exit(1);
}
console.log('T25 Lodos yön testi YEŞİL');
