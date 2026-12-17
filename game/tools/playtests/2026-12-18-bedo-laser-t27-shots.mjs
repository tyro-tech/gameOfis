#!/usr/bin/env node
// T27 BEDO AI göz lazeri, önce/sonra kareleri + GIF. Gerçek GameScene, PC 1920×1080 (dsf 1, zoom 2), Serkan.
// Sessiz: ?test + of_mute=1 + --mute-audio; dünya `manual: true`, tohum 7. Maiyet ve sıradan düşman her adım
// temizlenir (yalnız boss'un kendi saldırıları görünür). Yalnız görsel kanıt: mekanik ve RNG'ye dokunmaz.
//  - before: eski build, BEDO'nun saldırı döngüsü (prompt mermileri), oyuncu yerinde, 4 sn (kare 0,1 sn).
//  - after: yeni build, lazer: boss oyuncunun 80 px solunda durur, hat oyuncuya kilitlenir (uyarı), oyuncu uyarı
//    sırasında aşağı yürüyüp hattan çıkar, ışın yanından geçer (kare 0,05 sn). Tek kareler: after-tell, after-beam.
// Kullanım (önce iki build):
//   node game/tools/playtests/2026-12-18-bedo-laser-t27-shots.mjs before=<eski dist> after=<yeni dist> [OUT=<klasör>]
// Çıktı: OUT/before.gif, OUT/after.gif, OUT/after-tell.png, OUT/after-beam.png, OUT/meta.json (raw kareler silinir,
// `--keep` tutar).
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
const OUT = path.resolve(kv.OUT ?? process.env.OUT ?? 'docs/generated/bedo-laser-t27');
const KEEP = process.argv.includes('--keep');
const builds = ['before', 'after'].filter((k) => kv[k]).map((k) => [k, path.resolve(kv[k])]);
if (!builds.length) {
  console.error('before=<dist> ve/veya after=<dist> ver');
  process.exit(2);
}
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, gold: 640, runs: 4, wins: 2 };
const CROP = { w: 640, h: 400 }; // dünya 320×200 (zoom 2), oyuncu ortada

const freePort = () =>
  new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  });

/** Sayfa içi: Bedo'yu çıkar, girişi kapat; adım yardımcıları (window.__t27s). */
const SETUP = () => {
  const G = window.__ofis.scene.getScene('Game'),
    U = window.__ofis.scene.getScene('UI'),
    p = G.p;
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
  const S = {
    hold: null,
    clean() {
      for (const e of [...G.en]) if (!e.dead && !e.boss) G.kill(e, true);
      p.hp = p.maxHp;
      const bo = boss();
      if (bo && S.hold) {
        bo.x = S.hold.x;
        bo.y = S.hold.y;
        bo.kbx = bo.kby = 0;
      }
    },
    steps(n) {
      for (let i = 0; i < n; i++) {
        S.clean();
        G.step(1 / 60);
      }
      const bo = boss(),
        b = bo?.atk?.beam?.laser;
      return { t: b?.t ?? null, a: b?.a ?? null, wind: bo?.wind ?? 0, hp: p.hp, px: p.x, py: p.y };
    },
    /** boss oyuncunun (dx, dy) uzağında */
    place(dx, dy, fix) {
      const bo = boss();
      bo.x = p.x + dx;
      bo.y = p.y + dy;
      S.hold = fix ? { x: bo.x, y: bo.y } : null;
    },
    /** lazeri hemen başlat (diğer sayaçlar ileri; yalnız yeni build) */
    arm() {
      const st = boss().atk;
      for (const k of Object.keys(st.t)) st.t[k] = 99;
      st.t.laser = 0.001;
    },
  };
  window.__t27s = S;
  S.steps(30);
};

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
  try {
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${tag} PAGE ${e.message}`));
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
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'serkan', seed: 7, manual: true }),
    );
    await active('UI');
    await pg.waitForTimeout(600);
    await pg.evaluate(SETUP);
    let k = 0;
    const shot = async (name) => {
      await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const file = path.join(raw, `${String(k++).padStart(3, '0')}-${name}.png`);
      await pg.screenshot({
        path: file,
        clip: { x: 960 - CROP.w / 2, y: 540 - CROP.h / 2 - 16, width: CROP.w, height: CROP.h },
      });
      return file;
    };
    meta[tag] = [];
    if (tag === 'before') {
      // eski döngü: boss 80 px solda başlar, kendi yürür ve prompt atar; oyuncu yerinde
      await pg.evaluate(() => window.__t27s.place(-80, 0, false));
      for (let f = 0; f < 40; f++) {
        await pg.evaluate(() => window.__t27s.steps(6));
        await shot('cycle');
      }
    } else {
      await pg.evaluate(() => window.__t27s.place(-80, 0, true));
      await pg.evaluate(() => window.__t27s.arm());
      for (let f = 0; f < 8; f++) {
        const st = await pg.evaluate(() => window.__t27s.steps(3));
        await shot('start');
        if (st.t !== null) break;
      }
      // uyarı: önce bekle, sonra aşağı yürüyüp hattan çık; ışın yanından geçsin
      let walking = false;
      for (let f = 0; f < 48; f++) {
        const st0 = await pg.evaluate(() => window.__t27s.steps(0));
        if (!walking && st0.t !== null && st0.t > 0.3) {
          await pg.keyboard.down('ArrowDown');
          walking = true;
        }
        if (walking && st0.t !== null && st0.t > 0.8) {
          await pg.keyboard.up('ArrowDown');
          walking = 'done';
        }
        const st = await pg.evaluate(() => window.__t27s.steps(3));
        const ph = st.t === null ? 'after' : st.t < 0.9 ? 'tell' : 'beam';
        const file = await shot(ph);
        meta[tag].push({ ph, ...st, file });
      }
      if (walking === true) await pg.keyboard.up('ArrowDown');
    }
  } finally {
    await ctx.close();
    vp.kill('SIGTERM');
  }
}
await b.close();
writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
// Tek kareler (uyarının ~%60'ı, ışının ortası) + GIF (PIL; kullanıcı site-packages'ında olabilir: -I kullanılmaz)
const py = `
import json, os, sys, glob
from PIL import Image
out = sys.argv[1]
meta = json.load(open(os.path.join(out, 'meta.json')))
rows = meta.get('after', [])
tell = [r for r in rows if r['ph'] == 'tell' and r['t'] is not None and r['t'] >= 0.5]
beam = [r for r in rows if r['ph'] == 'beam']
if tell: Image.open(tell[0]['file']).save(os.path.join(out, 'after-tell.png'))
if beam: Image.open(beam[len(beam) // 2]['file']).save(os.path.join(out, 'after-beam.png'))
for tag, dur in (('before', 100), ('after', 50)):
    files = sorted(glob.glob(os.path.join(out, f'raw-{tag}', '*.png')))
    if not files: continue
    fr = [Image.open(f).convert('RGB') for f in files]
    pal = [f.quantize(colors=128, method=Image.Quantize.MEDIANCUT) for f in fr]
    pal[0].save(os.path.join(out, f'{tag}.gif'), save_all=True, append_images=pal[1:], duration=dur, loop=0)
`;
const r = spawnSync('python3', ['-c', py, OUT], { stdio: 'inherit', cwd: gameDir });
if (r.status !== 0) errs.push('PIL birleştirme hatası');
for (const rows of Object.values(meta)) for (const row of rows) row.file = path.basename(row.file);
writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
if (!KEEP) for (const [tag] of builds) rmSync(path.join(OUT, `raw-${tag}`), { recursive: true, force: true });
console.log(JSON.stringify(meta.after?.map((m) => [m.ph, m.t, m.hp, Math.round(m.py)]) ?? [], null, 0));
console.log(errs.length ? errs.join('\n') : 'hata yok');
process.exit(errs.length ? 1 : 0);
