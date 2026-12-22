// Pınar v2 (Cenk 2026-12-22) sahada, ÖNİZLEME: oyun kodu değişmez; atlas isteği yolda yakalanır, `pinar_*` kareleri
// `art/pinar-art.ts` çizimiyle değiştirilir. 390 genişlik (DPR 3, dokunmatik), Survivor kamerası, aynı tohum, aynı an.
//   node game/tools/playtests/2026-12-22-pinar-v2-shots.mjs [klasör]   (ONLY=old,new,big SCENES=crowd,boss,throw)
//   → <klasör>/field-<set>-<sahne>.png. Sessiz (?test, --mute-audio, of_mute=1). Önce `npm run game:build`.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/pinar-v2'));
mkdirSync(OUT, { recursive: true });
const SETS = (process.env.ONLY || 'old,new,big').split(','),
  SCENES = (process.env.SCENES || 'crowd,boss,throw').split(',');
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };

// --- yeni kareler: modülü paketle, RGBA'yı al ---
const js = await build({
  entryPoints: [path.join(here, 'src/art/pinar-art.ts')],
  bundle: true,
  write: false,
  format: 'esm',
});
const art = await import(
  `data:text/javascript;base64,${Buffer.from(js.outputFiles[0].text).toString('base64')}`
);
const raw = (f) => {
  const c = f();
  return { w: c.w, h: c.h, d: Buffer.from(c.pixels()).toString('base64') };
};
const NEW = Object.fromEntries(Object.entries(art.PINAR_FRAMES).map(([n, f]) => [n, raw(f)]));
const BIG = {
  ...NEW,
  ...Object.fromEntries(
    Object.entries(art.PINAR_BIG_FRAMES).map(([n, f]) => [n.replace('pinarb_', 'pinar_'), raw(f)]),
  ),
};
const ATLAS = {
  png: readFileSync(path.join(here, 'public/assets/sprites.png')).toString('base64'),
  json: JSON.parse(readFileSync(path.join(here, 'public/assets/sprites.json'), 'utf8')),
};

const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: here });
const stop = () => server.exitCode === null && server.kill();
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const b = await chromium.launch({ args: ['--mute-audio'] });

/** Atlasın altına yeni kareleri dizer (boş sayfada tuvalle). */
async function patch(frames) {
  const pg = await b.newPage();
  const out = await pg.evaluate(
    async ({ frames, atlas }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${atlas.png}`;
      await img.decode();
      const names = Object.keys(frames),
        { w, h } = frames[names[0]],
        cols = Math.floor(img.width / (w + 2)),
        cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = img.height + Math.ceil(names.length / cols) * (h + 2);
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0);
      const json = atlas.json;
      names.forEach((n, i) => {
        const x = (i % cols) * (w + 2) + 1,
          y = img.height + Math.floor(i / cols) * (h + 2) + 1,
          d = Uint8ClampedArray.from(atob(frames[n].d), (c) => c.charCodeAt(0));
        g.putImageData(new ImageData(d, w, h), x, y);
        json.frames[n] = {
          frame: { x, y, w, h },
          rotated: false,
          trimmed: false,
          spriteSourceSize: { x: 0, y: 0, w, h },
          sourceSize: { w, h },
          anchor: atlas.anchor,
        };
      });
      json.meta.size = { w: cv.width, h: cv.height };
      return { json, png: cv.toDataURL('image/png').split(',')[1] };
    },
    { frames, atlas: { ...ATLAS, anchor: art.PINAR_ANCHOR } },
  );
  await pg.close();
  return out;
}
const errs = [];
for (const set of SETS) {
  const at = set === 'old' ? null : await patch(set === 'big' ? BIG : NEW);
  for (const scene of SCENES) {
    if (set === 'big' && scene === 'throw') continue;
    const ctx = await b.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
    });
    const pg = await ctx.newPage();
    pg.setDefaultTimeout(60000);
    pg.on('pageerror', (e) => errs.push(`${set}/${scene} ${e.message}`));
    if (at) {
      await pg.route('**/assets/sprites.png*', (r) =>
        r.fulfill({ contentType: 'image/png', body: Buffer.from(at.png, 'base64') }),
      );
      await pg.route('**/assets/sprites.json*', (r) => r.fulfill({ json: at.json }));
    }
    await pg.goto(`http://localhost:${PORT}/?test&modes=0&ocak=0&seed=7`);
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0);
    await pg.evaluate((s) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
    }, SAVE);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
    await pg.waitForTimeout(500);
    await pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    );
    await pg.waitForTimeout(400);
    const r = await pg.evaluate(async (scene) => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        p = G.p,
        raf = () => new Promise((res) => requestAnimationFrame(res));
      G.w = {};
      let bo;
      if (scene === 'boss') {
        G.spawnT = 1e9;
        for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
        G.step(1 / 60);
        G.runEvent({ t: G.t, do: 'boss', type: 'mute', time: '00:00', quote: '' });
        U.intro?.destroy();
        U.intro = undefined;
        G.holdForReveal(false);
        G.slowmo = 0;
        bo = G.bosses.find((e) => e.type === 'mute' && !e.dead);
      }
      const n = scene === 'boss' ? 160 : 2600;
      for (let i = 0; i < n; i++) {
        p.hp = p.maxHp;
        p.hurt = 0;
        if (bo) {
          bo.x = p.x + 58;
          bo.y = p.y - 22;
          bo.face = -1;
          bo.kbx = bo.kby = 0;
          for (const k of Object.keys(bo.atk.t)) bo.atk.t[k] = 99;
        }
        // kalabalık birikirken Pınar geniş bir daire çizer
        if (!bo) G.joyV = { x: Math.cos(i / 190), y: Math.sin(i / 190) };
        G.step(1 / 60);
        if (i % 40 === 0 || i > n - 20) await raf();
      }
      // silahsız koşuda kalabalık üstüne yığılır: silahlı oyundaki gibi halka boşluk aç (yerleşim elle, sabit)
      if (!bo) {
        const near = G.en
          .filter((e) => !e.dead)
          .sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y));
        near.slice(0, 34).forEach((e, i) => {
          const a = i * 2.399 + 0.4,
            q = 34 + 13 * Math.sqrt(i * 1.6);
          e.x = p.x + Math.cos(a) * q;
          e.y = p.y + Math.sin(a) * q * 0.95;
          e.face = e.x > p.x ? -1 : 1;
        });
      }
      p.face = 1;
      p.hurt = 0;
      p.moving = scene === 'crowd';
      G.bubbles = [];
      for (let i = 0; i < 6; i++) await raf();
      const spr = G.ps;
      spr.anims.stop();
      const f = scene === 'crowd' ? 'pinar_walk_1' : scene === 'throw' ? 'pinar_attack_2' : 'pinar_idle_0';
      // çizim sırası animasyonu geri açmasın: kare elle tutulur
      spr.play = () => spr;
      spr.setFrame(f);
      for (let i = 0; i < 3; i++) await raf();
      return { frame: spr.frame.name, zoom: G.cameras.main.zoom, en: G.en.filter((e) => !e.dead).length };
    }, scene);
    await pg.waitForTimeout(700);
    await pg.screenshot({ path: path.join(OUT, `field-${set}-${scene}.png`) });
    console.log(`${set}/${scene}: ${JSON.stringify(r)}`);
    await ctx.close();
  }
}
await b.close();
stop();
console.log(`kareler: ${OUT} · hata ${errs.length}`, errs.slice(0, 3));
