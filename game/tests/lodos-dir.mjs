#!/usr/bin/env node
// T25/T26 Lodos/Poyraz yön testi (headless). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1). Dünya
// `manual: true`, tohum 7; süre eşiği yok (adım sayılı, makine yükünden bağımsız). PC 1920×1080.
// Kural (T26, Cenk 2026-12-17 "Baktığı yönde koni"): rüzgâr Erhan'ın baktığı yöndeki konide (`wd.json coneDeg`) en
// yakın düşmana eser; konide düşman yoksa baktığı yöne düz (etrafta hiç kimse yoksa bekler), kaçarken arkaya esmez (weapons.ts `lodos`,
// `systems/aim.ts`). Hasar hattı, çizilen şerit ve isabet efektleri aynı tarafta olmalı. Hata (T9b): şerit sol çapalı (ax 8 / 136) ve Phaser 4 flipX görüntüyü çapa etrafında değil kendi
// kutusunda aynalar → sola esen rüzgâr kahramanın SAĞINDA, geriye doğru çiziliyordu (hasar doğru tarafta).
// Senaryolar (Erhan, Lodos 3 ve Poyraz 1): klavyeyle sağa yürü (düşman önde), sola yürü (düşman önde), dur (son yön
// korunur), joystick'le (fare) sağa sürükle + bırak (son yön korunur); T26 koni: sağa kaçarken düşman arkada
// (rüzgâr önde, hasar yok), sola dönüp dur + düşman arkada, konide düşman yok (yanda: yine eser; hiç yok: esmez). Her
// rüzgârda ölçülür: kurdelenin yönü, ÇİZİLEN satırların ucu / başı / eni (fırça efekti, 2026-12-24; eskiden sprite kutusu),
// katmanı, hasar alan düşmanın tarafı, kahramanın face/flipX'i. Tur 2 (CEO 2026-12-18): nişan son hareket vektörü
// (`p.dx/dy`, 8 yön / analog): yukarı / aşağı / çapraz yürü, üstte/altta/çaprazda düşman, yukarı yürürken yandaki
// düşmana esmez.
// T26d (Cenk 2026-12-18 "alan saldırılar lodos belki yöne doğru olabilir"): koni YALNIZ Survivor'da (`modes.json aims`
// `skill.lodos/poyraz: { by: 'cone' }`, Mülakat Günü `iv`). Koni vakaları Survivor run'ında; Hikâye run'ında eski kural:
// en yakın düşmana (kaçarken arkaya da) eser, düşman yoksa esmez.
// Kullanım: node game/tests/lodos-dir.mjs [--dist <dist>]
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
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
const WDJ = JSON.parse(readFileSync(new URL('../src/data/wd.json', import.meta.url), 'utf8'));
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
      if (G.iv) G.iv.card = 0; // Mülakat kartı atlanır (bot kalıbı)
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
    /** canlı rüzgâr efekti (fırça kurdelesi, art/brush-line.ts `gale`) */
    gale: () => [...G.fx].reverse().find((x) => x.k === 'brush' && x.br?.kind === 'gale') ?? null,
    /**
     * son rüzgârın ölçümü: ÇİZİLEN satırlardan (`br.runs`: [renk, adet, x, y, en, …], dünya px) hat boyu ve hattan
     * sapma, çizildiği katman, hasar alanların tarafı. (ux, uy) beklenen yön; konumlar ateş anındaki el hizasına göre.
     */
    gust(ux, uy) {
      const p = G.p,
        f = window.__t25.gale();
      if (!f) return null;
      let near = Infinity,
        tip = -Infinity,
        side = 0,
        n = 0;
      for (const r of f.br.runs?.values() ?? [])
        for (let i = 0; i < r.length;) {
          i++;
          for (let c = r[i++]; c > 0; c--, i += 3)
            for (const x of [r[i], r[i] + r[i + 2]]) {
              const dx = x - f.x,
                dy = r[i + 1] + 0.5 - (f.y - 8),
                u = dx * ux + dy * uy;
              near = Math.min(near, u);
              tip = Math.max(tip, u);
              side = Math.max(side, Math.abs(dy * ux - dx * uy));
              n++;
            }
        }
      const [top, back] = G.brush.ink,
        hit = [...mine]
          .filter((e) => e.hp < e.maxhp)
          .map((e) => {
            const dx = e.x - p.x,
              dy = e.y - p.y,
              L = Math.hypot(dx, dy) || 1;
            return [dx / L, dy / L];
          });
      return {
        dir: f.br.dir,
        n,
        near,
        tip,
        side,
        // yukarı esen kahramanın arkasındaki katmanda, diğerleri üstte
        behind: !!back?.visible && back.depth < G.ps.depth && !top?.visible,
        above: !!top?.visible && top.depth > G.ps.depth,
        from: [f.x - p.x, f.y - p.y],
        area: p.areaMul,
        hit,
        face: p.face,
        heroFlip: G.ps.flipX,
        aim: [p.dx, p.dy],
      };
    },
  };
};

async function scenario(pg, name, w, opts) {
  // opts: { foe: [dx, dy]|null, walk: tuş ya da tuş dizisi (çapraz: ['ArrowRight', 'ArrowUp'])|null, joy: [dx]|null,
  //         release: bool, want: sign (yatay) ya da dir: [ux, uy] (rüzgâr yönü, tur 2: son hareket / hedef),
  //         noHit: bool (T26: rüzgâr baktığı yöne boşa eser, düşman hasar almaz), face: beklenen sprite yönü }
  const keys = opts.walk ? [opts.walk].flat() : [];
  await pg.evaluate((w) => window.__t25.arm(w), w);
  await pg.evaluate(() => window.__t25.clear());
  if (keys.length) {
    for (const k of keys) await pg.keyboard.down(k);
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
    for (const k of keys) await pg.keyboard.up(k);
    if (opts.joy) await pg.mouse.up();
    await pg.evaluate(() => window.__t25.raf());
    await pg.evaluate(() => window.__t25.steps(30)); // joystick yumuşatması sönsün: kahraman durdu
  }
  await pg.evaluate((d) => {
    // T26: rüzgâr konide hedef yokken de eser; yürürken esmiş eski şerit ölçülen şeridin yerine sayılmasın
    const G = window.__t25.G;
    G.fx = G.fx.filter((x) => !(x.k === 'brush' && x.br?.kind === 'gale'));
    if (d) window.__t25.foe(d[0], d[1]);
    window.__t25.ready();
    window.__t25.steps(2);
  }, opts.foe);
  const L0 = opts.dir ? Math.hypot(opts.dir[0], opts.dir[1]) : 1,
    [ux, uy] = opts.dir ? [opts.dir[0] / L0, opts.dir[1] / L0] : [opts.want ?? 1, 0];
  // kurdele iki karede tam boya açılır: her kare çizilsin (`br.runs` kare kare birikir), sonra ölç
  const m = await pg.evaluate(
    async ([ux, uy]) => {
      const T = window.__t25;
      await T.raf();
      if (T.gale())
        for (let i = 0; i < 3; i++) {
          T.steps(1);
          await T.raf();
        }
      return T.gust(ux, uy);
    },
    [ux, uy],
  );
  if (!opts.release) {
    for (const k of keys) await pg.keyboard.up(k);
    if (opts.joy) await pg.mouse.up();
  }
  console.log(`▶ ${name}`, JSON.stringify(m));
  if (opts.none) return ok(!m, `${name}: hedef yok, rüzgâr esmedi`);
  if (!m) return ok(false, `${name}: rüzgâr esmedi`);
  const dot = (v) => v[0] * ux + v[1] * uy,
    tag = `(${ux.toFixed(2)}, ${uy.toFixed(2)})`;
  if (opts.noHit) ok(m.hit.length === 0, `${name}: rüzgâr arkaya/yana esmedi, hasar yok (${m.hit})`);
  else ok(m.hit.length > 0 && m.hit.every((h) => dot(h) > 0.9), `${name}: hasar ${tag} yönünde (${m.hit})`);
  ok(
    Math.abs(Math.cos(m.dir) - ux) < (opts.tol ?? 1e-3) &&
      Math.abs(Math.sin(m.dir) - uy) < (opts.tol ?? 1e-3),
    `${name}: kurdele yönü ${tag} (${m.dir.toFixed(3)} rad)`,
  );
  // çizilen satırlar: ucu hasar alanında biter (wd.json len × alan çarpanı), eni hasar şeridi kadar, 18 px önden başlar
  // (GUST_HAND: yüzü örtmez) ve hattan kaymaz. Arkaya ya da yana çizilen tek piksel `near`/`side` ile yakalanır.
  const [id, lv] = Object.entries(w)[0],
    at = (a) => a[Math.min(lv, a.length) - 1] * m.area,
    L = at(WDJ[id].len),
    H = at(WDJ[id].w) / 2,
    over = m.tip - L;
  ok(
    m.n > 40 && over <= 1.5 && over >= -6,
    `${name}: kurdelenin ucu hasar alanında (alan ${L}, fark ${over.toFixed(1)} px, ${m.n} satır)`,
  );
  ok(
    m.near >= 16 && m.near <= 26 && m.side <= H + 1.5 && Math.hypot(m.from[0], m.from[1]) < 20,
    `${name}: kahramanın önünden başlar, hatta kalır (baş ${m.near.toFixed(1)}, yan ${m.side.toFixed(1)}/${H})`,
  );
  const up = uy < -0.38;
  ok(
    up ? m.behind : m.above && !m.behind,
    `${name}: derinlik (yukarı esen kahramanın arkasında) ${m.behind}`,
  );
  if (opts.face)
    ok(m.face === opts.face && m.heroFlip === opts.face < 0, `${name}: yön korunur face=${m.face}`);
  if (opts.aim)
    ok(
      Math.abs(m.aim[0] - opts.aim[0]) < 0.02 && Math.abs(m.aim[1] - opts.aim[1]) < 0.02,
      `${name}: son hareket vektörü ${JSON.stringify(m.aim.map((v) => +v.toFixed(3)))}`,
    );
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
  /** Game'i başlat (veri: eski sahne verisi ya da RunConfig) ve modu doğrula */
  const start = async (data, want) => {
    for (let k = 0; k < 4; k++) {
      await pg.evaluate((d) => {
        const sm = window.__ofis.scene;
        const from = sm.isActive('Game') ? sm.getScene('Game') : sm.getScene('Title');
        if (sm.isActive('Game')) sm.stop('UI');
        from.scene.start('Game', d);
      }, data);
      const up = await pg
        .waitForFunction(
          (m) =>
            window.__ofis?.scene.isActive('Game') && window.__ofis.scene.getScene('Game').cfg?.mode === m,
          want.mode,
          { timeout: 6000 },
        )
        .then(() => true)
        .catch(() => false);
      if (up) break;
    }
    await active('UI');
    await pg.waitForTimeout(600);
    await pg.evaluate(HELPERS);
    const cfg = await pg.evaluate(() => {
      const c = window.__t25.G.cfg;
      return { mode: c.mode, iv: !!c.iv };
    });
    ok(cfg.mode === want.mode && cfg.iv === want.iv, `run modu ${JSON.stringify(cfg)}`);
  };
  // Survivor (Mülakat Günü): koni
  await start({ persona: 'erhan', seed: 7, manual: true, iv: true }, { mode: 'survivor', iv: true });
  // kısa kademeler (3. kademe ve Poyraz aşağıda, bütün yönlerde)
  for (const lv of [1, 2])
    await scenario(
      pg,
      `lodos kademe ${lv} sağa yürü`,
      { lodos: lv },
      {
        walk: 'ArrowRight',
        foe: [60, 0],
        want: 1,
        face: 1,
      },
    );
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
    // T26 koni: sağa kaçarken düşman arkada → rüzgâr arkaya esmez, baktığı yöne (sağa) boşa eser; şerit sağda
    await scenario(pg, `${tag} sağa kaç, düşman arkada`, w, {
      walk: 'ArrowRight',
      foe: [-60, 0],
      want: 1,
      face: 1,
      noHit: true,
    });
    await scenario(pg, `${tag} sola dön, dur, düşman arkada`, w, {
      walk: 'ArrowLeft',
      release: true,
      foe: [60, 0],
      want: -1,
      face: -1,
      noHit: true,
    });
    // konide düşman yok ama yanda biri var (koni dışı, şerit genişliği dışı) → baktığı yöne düz eser; etrafta hiç
    // kimse yok → esmez, bekler (systems/weapon-hold.ts, Cenk 2026-12-23)
    await scenario(pg, `${tag} sağa yürü, düşman yanda`, w, {
      walk: 'ArrowRight',
      foe: [0, 70],
      want: 1,
      face: 1,
      noHit: true,
    });
    await scenario(pg, `${tag} sola yürü, düşman yok: esmez`, w, {
      walk: 'ArrowLeft',
      foe: null,
      none: true,
    });
    // konide çapraz düşman (±45° içinde): ona eser, hasar o tarafta
    await scenario(pg, `${tag} sağa bak, düşman konide çapraz`, w, {
      walk: 'ArrowRight',
      release: true,
      foe: [50, 30],
      dir: [50, 30],
      face: 1,
    });
    // T26 tur 2 (CEO 2026-12-18): rüzgâr son HAREKET yönüne (8 yön / analog); tam üstteki/alttaki boss vurulur
    await scenario(pg, `${tag} yukarı yürü, düşman üstte`, w, {
      walk: 'ArrowUp',
      foe: [0, -70],
      dir: [0, -1],
      aim: [0, -1],
    });
    await scenario(pg, `${tag} aşağı yürü, dur, düşman altta`, w, {
      walk: 'ArrowDown',
      release: true,
      foe: [8, 70],
      dir: [8, 70],
      aim: [0, 1],
    });
    await scenario(pg, `${tag} yukarı yürü, düşman yanda (konide değil)`, w, {
      walk: 'ArrowUp',
      foe: [70, 0],
      dir: [0, -1],
      noHit: true,
    });
    await scenario(pg, `${tag} sağ-yukarı çapraz yürü, düşman çaprazda`, w, {
      walk: ['ArrowRight', 'ArrowUp'],
      foe: [50, -50],
      dir: [1, -1],
      face: 1,
      aim: [Math.SQRT1_2, -Math.SQRT1_2],
    });
    await scenario(pg, `${tag} sol-aşağı çapraz yürü, dur, düşman uzakta arkada`, w, {
      walk: ['ArrowLeft', 'ArrowDown'],
      release: true,
      foe: [110, -110],
      dir: [-1, 1],
      face: -1,
      noHit: true,
      aim: [-Math.SQRT1_2, Math.SQRT1_2],
    });
  }
  // Hikâye: eski kural (en yakın düşmana; kaçarken arkaya da; hedef yoksa esmez; şerit en yakın ana yöne)
  const storyCfg = await pg.evaluate(() => ({ ...window.__t25.G.cfg, mode: 'story', iv: false }));
  await start(storyCfg, { mode: 'story', iv: false });
  for (const [w, tag] of [
    [{ lodos: 3 }, 'Hikâye lodos'],
    [{ poyraz: 1 }, 'Hikâye poyraz'],
  ]) {
    await scenario(pg, `${tag} sağa kaç, düşman arkada: en yakına (arkaya) eser`, w, {
      walk: 'ArrowRight',
      foe: [-60, 0],
      want: -1,
      face: 1,
    });
    await scenario(pg, `${tag} sağa yürü, düşman önde`, w, {
      walk: 'ArrowRight',
      foe: [60, 0],
      want: 1,
      face: 1,
    });
    await scenario(pg, `${tag} sağa yürü, düşman yanda (altta): en yakına eser`, w, {
      tol: 0.03, // en yakına tam açıyla eser; kahraman bir adım yürüdüğü için ~1° kayar
      walk: 'ArrowRight',
      foe: [0, 70],
      dir: [0, 1],
      face: 1,
    });
    await scenario(pg, `${tag} sola yürü, düşman yok: esmez`, w, {
      walk: 'ArrowLeft',
      foe: null,
      none: true,
    });
  }
  await ctx.close();
} finally {
  vp.kill('SIGTERM');
  await b.close();
}
if (errs.length) fails.push(...errs);
if (fails.length) {
  console.error('T25/T26 Lodos yön testi KIRMIZI:', fails);
  process.exit(1);
}
console.log('T25/T26 Lodos yön testi YEŞİL');
// npx'in alt süreci (vite) boruyu açık tutabilir: GitHub'da test bitti ama süreç kapanmadı (2026-12-22)
process.exit(0);
