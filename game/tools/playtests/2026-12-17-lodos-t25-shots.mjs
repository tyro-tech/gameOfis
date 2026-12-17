#!/usr/bin/env node
// T25 Lodos yön hatası, önce/sonra kareleri + GIF. Erhan (Lodos 3) gerçek GameScene'de, PC 1920×1080 (dsf 1, zoom 2).
// Sessiz: ?test + of_mute=1 + --mute-audio; dünya `manual: true` (kare başına 3 × 1/60 sn), tohum 7. Sıra: sola yürü
// (düşman solda) → sağa dön (düşman sağda) → dur (düşman sağda; son yön korunur). Her evrenin başında silah hazır
// (rüzgâr evrenin ilk adımında eser). Yalnız görsel kanıt: mekanik ve RNG'ye dokunmaz.
// Kullanım (önce iki build: eski ve yeni `dist`):
//   node game/tools/playtests/2026-12-17-lodos-t25-shots.mjs before=<eski dist> after=<yeni dist> [OUT=<klasör>]
// Çıktı: OUT/{before,after}-{left,right}.png (kahraman merkezli kırpım), OUT/{before,after}.gif, OUT/raw-*/ kareleri
// (gitignore'da değil: raw klasörü iş bitince silinir, `--keep` tutar).
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '../..');
const kv = Object.fromEntries(
  process.argv
    .slice(2)
    .filter((a) => a.includes('='))
    .map((a) => a.split(/=(.*)/s).slice(0, 2)),
);
const OUT = path.resolve(kv.OUT ?? process.env.OUT ?? 'docs/generated/lodos-t25');
const KEEP = process.argv.includes('--keep');
const builds = ['before', 'after'].filter((k) => kv[k]).map((k) => [k, path.resolve(kv[k])]);
if (!builds.length) {
  console.error('before=<dist> ve/veya after=<dist> ver');
  process.exit(2);
}
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, gold: 640, runs: 4, wins: 2 };
const CROP = { w: 560, h: 300 }; // dünya 280×150 (zoom 2)
const PHASE = 16; // kare (× 3 adım = 0,8 sn: rüzgâr 10 kare / 24 fps sığar)
const STILL = 4; // evrenin bu karesi tek kare olarak (rüzgâr şeridi tam açık)

const freePort = () =>
  new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  });

mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const meta = {};
for (const [tag, dist] of builds) {
  const port = await freePort();
  const vp = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort'], {
    cwd: gameDir,
  });
  await new Promise((res, rej) => {
    const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
    vp.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(to), res()));
  });
  const raw = path.join(OUT, `raw-${tag}`);
  mkdirSync(raw, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${tag} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${tag} CONSOLE ${m.text()}`));
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 30000 });
  try {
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
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'erhan', seed: 7, manual: true }),
    );
    await active('UI');
    await pg.waitForTimeout(600);
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.t = 150;
      G.spawnT = 1e9;
      for (let i = 0; i < 10; i++) G.step(1 / 60);
      for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
      G.w = { lodos: 3 };
      G.recompute?.();
      G.wt = {};
      const mine = new Set();
      window.__t25s = {
        G,
        foe(dx) {
          for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
          mine.clear();
          for (const dy of [-12, 12]) {
            const e = G.spawn('zombie', G.p.x + dx, G.p.y + dy);
            e.maxhp *= 50;
            e.hp = e.maxhp;
            e.spd = 0;
            mine.add(e);
          }
          for (const k in G.w) G.wt[k] = 0;
        },
        steps(n) {
          for (let i = 0; i < n; i++) {
            G.spawnT = 1e9;
            for (const e of G.en) if (!e.dead && !mine.has(e)) G.kill(e, true);
            for (const e of mine) e.hp = e.maxhp;
            G.p.hp = G.p.maxHp;
            G.step(1 / 60);
          }
          const f = [...G.fx].reverse().find((x) => x.k === 'px' && /_gust$/.test(x.px));
          return { face: G.p.face, flip: f ? !!f.flip : null, x: Math.round(G.p.x) };
        },
      };
    });
    const phases = [
      ['left', 'ArrowLeft', -60],
      ['right', 'ArrowRight', 60],
      ['stop', null, 60],
    ];
    let k = 0;
    meta[tag] = [];
    for (const [name, key, dx] of phases) {
      if (key) await pg.keyboard.down(key);
      await pg.evaluate(() => window.__t25s.steps(6)); // yön kurulsun
      await pg.evaluate((dx) => window.__t25s.foe(dx), dx);
      for (let f = 0; f < PHASE; f++) {
        const st = await pg.evaluate(() => window.__t25s.steps(3));
        await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const file = path.join(raw, `${String(k++).padStart(3, '0')}-${name}.png`);
        await pg.screenshot({
          path: file,
          clip: { x: 960 - CROP.w / 2, y: 540 - CROP.h / 2 - 16, width: CROP.w, height: CROP.h },
        });
        if (f === STILL) meta[tag].push({ name, ...st, file });
      }
      if (key) await pg.keyboard.up(key);
    }
  } finally {
    await ctx.close();
    vp.kill('SIGTERM');
  }
}
await b.close();
writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
// Kareler: tek kareler + GIF (PIL, kullanıcı site-packages'ında olabilir: -I kullanılmaz)
const py = `
import json, os, sys, glob
from PIL import Image
out = sys.argv[1]
meta = json.load(open(os.path.join(out, 'meta.json')))
for tag, rows in meta.items():
    for r in rows:
        if r['name'] in ('left', 'right'):
            Image.open(r['file']).save(os.path.join(out, f"{tag}-{r['name']}.png"))
    fr = [Image.open(f).convert('RGB') for f in sorted(glob.glob(os.path.join(out, f'raw-{tag}', '*.png')))]
    pal = [f.quantize(colors=128, method=Image.Quantize.MEDIANCUT) for f in fr]
    pal[0].save(os.path.join(out, f'{tag}.gif'), save_all=True, append_images=pal[1:], duration=50, loop=0)
`;
const r = spawnSync('python3', ['-c', py, OUT], { stdio: 'inherit', cwd: gameDir });
if (r.status !== 0) errs.push('PIL birleştirme hatası');
// meta'da yerel yol kalmasın (kare adı yeter)
for (const rows of Object.values(meta)) for (const row of rows) row.file = path.basename(row.file);
writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
if (!KEEP) for (const [tag] of builds) rmSync(path.join(OUT, `raw-${tag}`), { recursive: true, force: true });
console.log(JSON.stringify(meta, null, 1));
console.log(errs.length ? errs.join('\n') : 'hata yok');
process.exit(errs.length ? 1 : 0);
