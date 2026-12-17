// T24 (CEO 2026-12-17): VS kartında gri oyuncu ipucu ("Kuyruğu kes, şefi vur.") 320'de de görünür (T22 aracının
// kopyası; probe gri satırı da ölçer). Kart doğrudan `bossintro` olayıyla açılır (Hayro Şef + gündem maddesi + kepçe
// ipucu). NOTIPS=1: sarı ipuçları görülmüş sayılır (yalnız gri + plaka).
// Önce `npm run game:build` (önceki hâl için eski derleme: DIST=<dist klasörü>); ses yok.
//   node game/tools/playtests/2026-12-17-hud-t24-shots.mjs <önek before|after> [klasör]   (ONLY=iphone,se,320,pc)
//   → <klasör>/<önek>-intro-{iphone,se,320}.png, <önek>-probe.json (kutular: ipucu, balonlar, plaka; kesişme, taşma)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PRE = process.argv[2] || 'before';
const OUT = path.resolve(process.argv[3] || path.join(here, '../docs/generated/hud-t24'));
mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const args = ['vite', 'preview', '--port', String(PORT), '--strictPort'];
if (process.env.DIST) args.push('--outDir', path.resolve(process.env.DIST));
const server = spawn('npx', args, { cwd: here });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('preview')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const VIEWS = [
  ['iphone', 390, 844, '47,34'],
  ['se', 375, 667, '20,0'],
  ['320', 320, 568, '20,0'],
  ['pc', 1366, 768, '0,0', 1], // yalnız ONLY=pc ile (denetim; teslim karesi değil)
];
const MSG = {
  type: 'kuyruk',
  name: 'Hayro Şef',
  time: '12:00',
  quote: '"Bugün kuru fasulye var!" Kuyruğu kes, şefi vur.',
  mod: { name: 'Toplantı Uzatıldı', line: 'Yarıda bir kez toparlanır. Son bir konu.' },
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const report = {};
try {
  for (const [v, w, h, sa, dpr] of VIEWS) {
    if (ONLY ? !ONLY.includes(v) : v === 'pc') continue;
    const ctx = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: dpr ?? 3,
      hasTouch: !dpr,
      isMobile: !dpr,
    });
    const pg = await ctx.newPage();
    pg.setDefaultTimeout(60000);
    pg.on('pageerror', (e) => console.log('PAGE', e.message));
    await pg.goto(`http://localhost:${PORT}/?test&modes=0&sa=${sa}`);
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
      null,
      { timeout: 20000 },
    );
    await pg.evaluate(
      (m) => {
        const G = window.__ofis.scene.getScene('Game'),
          U = window.__ofis.scene.getScene('UI'),
          SV = window.__ofisChoices?.Save;
        G.spawnT = 1e9;
        for (let i = 0; i < 30; i++) G.step(1 / 60);
        U.clearNotices();
        if (SV) SV.data.tips = (SV.data.tips ?? []).filter((x) => x !== 'kepce' && x !== 'bossmod');
        if (SV && m.noTips) SV.data.tips = [...(SV.data.tips ?? []), 'kepce', 'bossmod'];
        U.introTipsForce = !m.noTips;
        G.events.emit('bossintro', m);
        U.introTipsForce = false;
      },
      { ...MSG, noTips: !!process.env.NOTIPS },
    );
    await pg.waitForTimeout(+(process.env.WAIT || 3500)); // ipucu satırı ve plaka boss plakasından sonra belirir (WAIT=ms)
    const it = await pg.evaluate(() => {
      const U = window.__ofis.scene.getScene('UI'),
        c = U.intro,
        W = window.innerWidth, // mantıksal (CSS) px: kutular da öyle (telefonda arayüz ölçeği 1)
        H = window.innerHeight,
        box = (o) => {
          if (!o || !o.visible) return null;
          const q = o.getBounds();
          return { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height) };
        },
        bubs = c?.getData('bubs') ?? {},
        tipsT = c?.list?.find((o) => o.type === 'Text' && o.style?.color === '#ffd84d'),
        leadT = c?.list?.find((o) => o.type === 'Text' && o.style?.color === '#e3dcf2'),
        plate = c?.list?.find((o) => o.type === 'Container' && o.getData('y0') !== undefined),
        r = {
          tips: box(tipsT),
          lead: box(leadT),
          hero: box(bubs.hero),
          boss: box(bubs.boss),
          plate: box(plate),
        },
        hit = (a, b) => a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y,
        inside = (a) => !a || (a.x >= 0 && a.y >= 0 && a.x + a.w <= W && a.y + a.h <= H);
      return {
        W,
        H,
        shown: c?.getData('tipsShown') ?? null,
        font: tipsT?.style?.fontSize,
        text: tipsT?.text,
        lead: leadT?.visible ? { text: leadT.text, font: leadT.style?.fontSize } : null,
        rects: r,
        overlap: {
          tipsHero: !!hit(r.tips, r.hero),
          leadTips: !!hit(r.lead, r.tips),
          leadPlate: !!hit(r.lead, r.plate),
          leadHero: !!hit(r.lead, r.hero),
          tipsPlate: !!hit(r.tips, r.plate),
          plateHero: !!hit(r.plate, r.hero),
        },
        inside: Object.fromEntries(Object.entries(r).map(([k, a]) => [k, inside(a)])),
      };
    });
    report[`${PRE}-intro-${v}`] = it;
    console.log(`${PRE}-intro-${v}`, JSON.stringify(it));
    await pg.screenshot({ path: path.join(OUT, `${PRE}-intro-${v}.png`) });
    await ctx.close();
  }
} finally {
  writeFileSync(path.join(OUT, `${PRE}-probe.json`), JSON.stringify(report, null, 1));
  await b.close();
  server.kill();
}
