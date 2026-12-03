// FB6 konuşma balonu kareleri: aynı kalabalık Bedo sahnesi (kahraman + boss + düşman balonları), telefon + PC.
// BASE=http://localhost:5173 OUT=klasör TAG=after STYLES=A,B,C node game/tools/bubble-shots.mjs [phone402 pc1920]
// Sessiz: ?test (Audio.silent) + --mute-audio + of_mute. Stil seçici `?bubble=X` (yoksa varsayılan).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = process.env.OUT ?? 'docs/art/reviews/2026-12-03-speech-bubbles';
const TAG = process.env.TAG ?? 'shot';
const STYLES = (process.env.STYLES ?? '').split(',');
mkdirSync(OUT, { recursive: true });
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 3, gold: 640, runs: 3, wins: 3 };
const ALL = [
  ['phone402', 402, 874, 3, true, '47,34'],
  ['pc1920', 1920, 1080, 1, false, '0,0'],
];
const pick = process.argv.slice(2);
const SHOTS = pick.length ? ALL.filter((s) => pick.includes(s[0])) : ALL;
const errs = [];
const b = await chromium.launch({ args: ['--mute-audio'] });
for (const st of STYLES)
  for (const [name, w, h, dsf, touch, sa] of SHOTS) {
    const ctx = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: dsf,
      hasTouch: touch,
      isMobile: touch,
    });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${name} ${st} PAGE ${e.message}`));
    const q = `?test&sa=${sa}${st ? `&bubble=${st}` : ''}`;
    await pg.goto(`${BASE}/${q}`);
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.goto(`${BASE}/${q}`);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
    await pg.waitForTimeout(1200);
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
    );
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 30000 });
    await pg.waitForTimeout(600);
    // sahne: kahramanın sağ üstünde Bedo, çevresinde kalabalık; dünya donuk, balonlar sabit
    const pos = await pg.evaluate((rich) => {
      const G = window.__ofis.scene.getScene('Game'),
        p = G.p,
        vw = G.cameras.main.worldView;
      G.t = 100;
      for (let i = 0; i < 30; i++) G.step(1 / 60);
      const bedo = G.spawn('bedo', p.x + 46, p.y - 30);
      const ring = [
        [-70, 10],
        [-56, 40],
        [-30, 58],
        [10, 62],
        [40, 46],
        [74, 20],
        [-84, -30],
        [60, -60],
        [-40, -64],
        [90, 60],
        [-20, 90],
        [30, 100],
      ];
      for (const [dx, dy] of ring) {
        const e = G.spawn('zombie', p.x + dx, p.y + dy);
        e.x = p.x + dx;
        e.y = p.y + dy;
      }
      // ekran kenarındaki konuşan: sağ kenara yakın
      const R = p.x + Math.min(vw.width / 2, 150) - 12,
        edge = G.spawn('zombie', R, p.y + 70);
      edge.x = R;
      edge.y = p.y + 70;
      for (let i = 0; i < 2; i++) G.step(1 / 60);
      G.bubbles.length = 0;
      const en = G.en.filter((e) => e.type === 'zombie' && !e.dead);
      G.say(p, rich ? 'Bitti mi? Bitti. {fade}Neyse.{/fade}' : 'Bu toplantı mail olabilirdi.', 99, 'hero');
      G.say(bedo, 'Aslında bu benim fikrimdi.', 99, 'boss');
      // düşman sınırı (boss balonu varken 1): son söyleyen kalır; ekran kenarındaki konuşan sınar
      G.say(en[0], 'Ben sadece biraz parlattım.', 99, 'enemy');
      G.say(en[3], 'Bu bir mail olabilirdi.', 99, 'enemy');
      G.say(edge, 'Görev tamamlandı. Sizinki de.', 99, 'enemy');
      // balonlar açılışını ve hızlı yazımını bitirmiş olsun (dünya donuk: yaş ilerlemez)
      for (const bb of G.bubbles) bb.life = bb.t + 3;
      bedo.immHit = G.rt;
      G.scene.pause();
      const U = window.__ofis.scene.getScene('UI');
      U.bannerBox?.destroy();
      U.bannerBox = undefined;
      return {
        p: [p.x, p.y],
        edge: [edge.x, edge.y],
        vw: [vw.x, vw.width],
        bub: G.bubbles.map((q) => q.style + ':' + q.text),
      };
    }, !!process.env.RICH);
    if (process.env.DEBUG) console.log(JSON.stringify(pos));
    await pg.waitForTimeout(900);
    const file = path.join(OUT, `${TAG}${st ? '-' + st.toLowerCase() : ''}-${name}.png`);
    await pg.screenshot({ path: file });
    console.log(file);
    await ctx.close();
  }
await b.close();
if (errs.length) {
  console.error(errs.join('\n'));
  process.exit(1);
}
