// Oynanış kesitlerini kare kare yakalar (tanıtım videosu, docs/ux/opening-and-character-select.md §8).
// Phaser döngüsü uyutulur; her video karesinde game.step(t, 1000/30) ile simülasyon, tween'ler ve arayüz tam
// 1/30 sn ilerler → kayıt deterministik ve senkron (gerçek zamanlı tween'ler kaymaz). Ses yok (?silent, --mute-audio).
// Bot: düşmandan kaçar, puan toplar (boss kesitinde boss'un etrafında döner); yön yumuşatılır (kamera titremesin).
// Kullanım: önce `npm run game:dev` (ya da OFIS_URL), sonra `npm run capture` (promo/). Çıktı: public/clips/<ad>/0000.jpg…
import { chromium } from 'playwright';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const URL = process.env.OFIS_URL || 'http://localhost:5173';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'clips');
const ONLY = process.env.CLIP?.split(',');

/** to: oyun saati (G.t, 0–900) bu değere gelene kadar hızlı sar; frames: yakalanacak kare; hold: terfi kartı kaç kare açık kalsın */
const CLIPS = [
  { name: 'horde', persona: 'pinar', seed: 11, day: 1, to: 424, frames: 150, hold: 40, tank: 0.25 },
  {
    name: 'cards',
    persona: 'serkan',
    seed: 7,
    day: 2,
    to: 182,
    frames: 120,
    hold: 40,
    tank: 0.3,
    waitCard: true,
  },
  {
    name: 'boss',
    persona: 'mahmut',
    seed: 5,
    day: 4,
    to: 849,
    frames: 320,
    hold: 30,
    tank: 0.2,
    fight: true,
  },
  { name: 'ibo', persona: 'ibo', seed: 3, day: 3, to: 470, frames: 100, hold: 30, tank: 0.25 },
];

const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));

/** Sayfayı açar, kaydı kurar, mesaiyi başlatır ve window.__adv (bir video karesi) tanımlar. */
async function setup(c) {
  await pg.goto(URL + '/?test&silent');
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate((c) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_skip', '1'); // gün içi ara sahneler kapalı
    localStorage.setItem(
      'of_save_phaser_v1',
      JSON.stringify({
        seenTut: true,
        seenProlog: true,
        day: c.day,
        gold: 0,
        earned: 0,
        up: {},
        runs: c.day,
        wins: c.day,
        fesih: 0,
        kills: 0,
        next: null,
        lastTwist: null,
        seenUnlock: ['mahmut', 'ibo'],
        seenBoss: ['kuyruk', 'can', 'bedo', 'gm', 'm55'],
      }),
    );
  }, c);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate((c) => {
    const g = window.__ofis;
    g.scene.getScene('Title').scene.start('Game', { persona: c.persona, seed: c.seed });
    g.loop.sleep(); // döngü bizde
    let T = performance.now();
    let jx = 0,
      jy = 0,
      held = 0;
    const DT = 1000 / 30;
    const bot = (G) => {
      const p = G.p;
      let vx = 0,
        vy = 0;
      for (const e of G.en) {
        if (e.dead) continue;
        const dx = p.x - e.x,
          dy = p.y - e.y,
          d2 = dx * dx + dy * dy,
          near = c.fight && e.boss ? 40 : 95;
        if (d2 < near * near) {
          const w = (e.boss && !c.fight ? 3 : 1) / Math.max(40, d2);
          vx += dx * w;
          vy += dy * w;
        }
      }
      const bo = c.fight && G.bosses.find((q) => !q.dead && !q.seg);
      if (bo) {
        const dx = bo.x - p.x,
          dy = bo.y - p.y,
          d = Math.hypot(dx, dy) || 1;
        if (d > 75) {
          vx += (dx / d) * 0.03;
          vy += (dy / d) * 0.03;
        } else {
          vx += (-dy / d) * 0.007;
          vy += (dx / d) * 0.007;
        }
      }
      if (Math.hypot(vx, vy) < 0.004) {
        let best = null,
          bd = 1e9;
        for (const q of G.gems) {
          if (q.got) continue;
          const d = Math.hypot(q.x - p.x, q.y - p.y);
          if (d < bd) {
            bd = d;
            best = q;
          }
        }
        if (best && bd < 160) {
          vx = best.x - p.x;
          vy = best.y - p.y;
        }
      }
      vx += -p.x * 0.0004;
      vy += -p.y * 0.0004;
      const L = Math.hypot(vx, vy) || 1;
      // yön yumuşatma: kamera ve yürüyüş titremesin
      jx += ((vx / L) * 44 - jx) * 0.25;
      jy += ((vy / L) * 44 - jy) * 0.25;
      G.joy = { ox: 0, oy: 0, x: jx, y: jy };
    };
    let patched = false;
    /** bir video karesi; fast: kartı hemen seç. Döner: true = kart açık (tutuluyor) */
    window.__adv = (fast, dry) => {
      const G = g.scene.getScene('Game');
      if (G?.p && !patched) {
        const orig = G.recompute.bind(G);
        G.recompute = () => {
          orig();
          G.p.dtk *= c.tank;
        };
        G.recompute();
        patched = true;
      }
      if (G?.p && G.choosing) {
        if (dry) return true;
        if (fast || ++held > c.hold) {
          held = 0;
          const o = G.options.find((x) => x.kind === 'evo') ?? G.options[0];
          G.choose(o);
        }
      } else if (G?.p) bot(G);
      T += DT;
      g.step(T, DT);
      return !!G?.choosing;
    };
    window.__t = () => g.scene.getScene('Game')?.t ?? 0;
  }, c);
}

for (const c of CLIPS) {
  if (ONLY && !ONLY.includes(c.name)) continue;
  await setup(c);
  // hızlı sar (oyun saati `to`ya kadar)
  await pg.evaluate((to) => {
    for (let i = 0; i < 40000 && window.__t() < to; i++) window.__adv(true);
  }, c.to);
  // kart bekleyen kesit: oyun deterministik (aynı tohum, aynı adımlar). Kuru koşuda ilk terfi kartının açıldığı
  // adımı bul, sayfayı yeniden kur, kartın 20 kare öncesine kadar sar.
  if (c.waitCard) {
    const n = await pg.evaluate(() => {
      for (let i = 0; i < 2400; i++) {
        if (window.__ofis.scene.getScene('Game').choosing) return i;
        window.__adv(true, true);
      }
      return -1;
    });
    await setup(c);
    await pg.evaluate(
      ([to, k]) => {
        for (let i = 0; i < 40000 && window.__t() < to; i++) window.__adv(true);
        for (let i = 0; i < k; i++) window.__adv(true);
      },
      [c.to, Math.max(0, n - 20)],
    );
  }
  const dir = join(OUT, c.name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (let f = 0; f < c.frames; f++) {
    await pg.evaluate(() => window.__adv(false));
    await pg.screenshot({ path: join(dir, String(f).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 });
  }
  const t = await pg.evaluate(() => window.__t());
  console.log(`${c.name}: ${c.frames} kare, oyun saati ${Math.round(t)}`);
}
writeFileSync(
  join(OUT, 'clips.json'),
  JSON.stringify(Object.fromEntries(CLIPS.map((c) => [c.name, c.frames]))),
);
console.log('ERR', JSON.stringify(errs));
await b.close();
