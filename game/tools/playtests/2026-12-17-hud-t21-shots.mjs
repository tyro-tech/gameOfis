// T21 (Cenk 2026-12-17 "savaş sırasında bildirim gelmemeli, onun can barı daha önemli"): boss ayaktayken olay/tehlike
// kartı denenir; önce (canlı) kart çubuğun altında görünür, sonra hiç kart yok ve boss çubuğu yığının en altında.
// Boss düşüp sakin pay (pace.card.bossCalm) bitince ertelenen en yeni kart bir kez çıkar.
// Önce `npm run game:build` (önceki hâl için eski sürümün derlemesi: GAME_DIR=<eski game/ klasörü>); ses yok.
//   node game/tools/playtests/2026-12-17-hud-t21-shots.mjs <önek before|after> [klasör]   (ONLY=iphone,se,320)
//   → <klasör>/<önek>-boss-{iphone,se,320}.png, after-postboss-iphone.png, <önek>-probe.json
// Düzeltme turu (CEO): after-keep-iphone.png (kalıcı FISILTI kartı düşmedi, sakin paydan sonra ilk o çıkar),
// after-intro-tip-{iphone,320}.png (boss ipucu giriş kartının plakasında; dövüşte toast yok).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const gameDir = process.env.GAME_DIR ? path.resolve(process.env.GAME_DIR) : here;
const PRE = process.argv[2] || 'before';
const OUT = path.resolve(process.argv[3] || path.join(here, '../docs/generated/hud-t21'));
mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('preview')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const VIEWS = [
  ['iphone', 390, 844, '47,34'],
  ['se', 375, 667, '20,0'],
  ['320', 320, 568, '20,0'],
];
const NOTE = {
  title: 'REPLY-ALL MAİLLERİ',
  sub: 'Herkes herkese yanıtla dedi. Gelen kutusu taşıyor, sunucu ağlıyor.',
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const report = {};
const probe = () => {
  const U = window.__ofis.scene.getScene('UI'),
    G = window.__ofis.scene.getScene('Game'),
    L = window.__layout.current,
    out = [];
  const add = (n, r) => r && r.w > 0 && r.h > 0 && out.push({ n, x: r.x, y: r.y, w: r.w, h: r.h });
  const gb = (o) => {
    const q = o.getBounds();
    return { x: q.x, y: q.y, w: q.width, h: q.height };
  };
  add('pause', L.hud.pause);
  if (U.bossBar?.visible) add('boss', U.bossBar.rect);
  if (U.bannerBox?.active && U.bannerBox.visible) add('notice', gb(U.bannerBox));
  if (U.toast?.t.visible) add('toast', gb(U.toast.t));
  for (const c of U.chipObjs ?? [])
    if (c.active && c.visible) add('chip', { x: c.x, y: c.y, w: c.getData('w'), h: c.getData('h') });
  const boss = out.find((r) => r.n === 'boss');
  return {
    W: L.W,
    H: L.H,
    rects: out,
    card: U.bannerBox?.active ? U.bannerBox.list[3]?.text : null,
    bossLast: boss ? out.every((r) => r.y + r.h <= boss.y + boss.h) : null,
    held: G.hush?.held ? (G.hush.held.v.title ?? G.hush.held.v.do) : null,
    dropped: G.hush?.dropped ?? null,
  };
};
async function newPage(w, h, sa) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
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
  return { ctx, pg };
}
const shot = async (pg, name) => {
  const p = await pg.evaluate(probe);
  report[name] = p;
  console.log(name, JSON.stringify({ card: p.card, bossLast: p.bossLast, held: p.held, dropped: p.dropped }));
  await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
};
const settle = (pg) =>
  pg.waitForFunction(
    () => {
      const U = window.__ofis.scene.getScene('UI'),
        bb = U.bannerBox;
      return !bb?.active || (!U.heroOn && bb.alpha === 1 && U.tweens.getTweensOf(bb).length === 0);
    },
    null,
    { timeout: 15000 },
  );

try {
  for (const [v, w, h, sa] of VIEWS) {
    if (ONLY && !ONLY.includes(v)) continue;
    const { ctx, pg } = await newPage(w, h, sa);
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
    );
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
      null,
      { timeout: 20000 },
    );
    // boss sahada (Hayro Şef, %60 can); önceden ekranda olay kartı var
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        p = G.p;
      G.t = 120;
      G.spawnT = 1e9;
      for (let i = 0; i < 30; i++) G.step(1 / 60);
      for (const e of G.en) G.kill(e, true);
      U.clearNotices();
      G.banner('DEPARTMAN GRUBU', 'Boss gelmeden önceki kart.');
      G.runEvent({ t: G.t, do: 'boss', type: 'kuyruk', time: '00:00', quote: '' });
      U.intro?.destroy();
      U.intro = undefined;
      G.holdForReveal(false);
      G.slowmo = 0;
      const bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
      for (let i = 0; i < 30; i++) {
        bo.x = p.x + 70;
        bo.y = p.y - 50;
        G.step(1 / 60);
        p.hp = p.maxHp;
      }
      bo.hp = Math.round(bo.maxhp * 0.6);
    });
    await pg.waitForTimeout(200);
    // savaş sırasında: tehlike kartı (T20 karesindeki) + gerçek gün olayı (zaman çizelgesinden)
    await pg.evaluate(
      (n) => {
        const G = window.__ofis.scene.getScene('Game'),
          p = G.p,
          bo = G.bosses.find((e) => e.type === 'kuyruk' && !e.dead);
        G.banner(n.title, n.sub, true);
        // kalıcı kart (sonra): düşmez, sıraya girer
        if (n.keep) G.timeline.add({ t: G.t, do: 'banner', keep: true, title: 'FISILTI', sub: n.keep });
        G.timeline.add({ t: G.t, do: 'banner', title: n.title, sub: n.sub });
        for (let i = 0; i < 20; i++) {
          bo.x = p.x + 70;
          bo.y = p.y - 50;
          G.step(1 / 60);
          p.hp = p.maxHp;
        }
      },
      PRE === 'after' ? { ...NOTE, keep: '20 sn sonra: İK. Kulağına fısıldandı.' } : NOTE,
    );
    await settle(pg).catch(() => {});
    await pg.waitForTimeout(300);
    await shot(pg, `${PRE}-boss-${v}`);
    if (PRE === 'after' && v === 'iphone') {
      // boss düşer → sakin pay → önce kalıcı FISILTI, sonra (pay kadar sonra) ertelenen en yeni anlık kart
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game'),
          U = window.__ofis.scene.getScene('UI');
        for (const e of G.bosses) if (!e.dead) G.kill(e, true);
        for (let i = 0; i < 60 * 8 && !(U.bannerBox?.active && U.bannerMsg?.title === 'FISILTI'); i++) {
          G.step(1 / 60);
          G.p.hp = G.p.maxHp;
          if (G.choosing && G.options?.[0]) G.choose(G.options[0]);
        }
        window.__t21keep = G.rt - G.bossEndAt;
      });
      await settle(pg).catch(() => {});
      await pg.waitForTimeout(300);
      await shot(pg, 'after-keep-iphone');
      report['after-keep-iphone'].since = await pg.evaluate(() => window.__t21keep);
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game'),
          U = window.__ofis.scene.getScene('UI');
        for (
          let i = 0;
          i < 60 * 8 && !(U.bannerBox?.active && U.bannerMsg?.title === 'REPLY-ALL MAİLLERİ');
          i++
        ) {
          G.step(1 / 60);
          G.p.hp = G.p.maxHp;
          if (G.choosing && G.options?.[0]) G.choose(G.options[0]);
        }
        window.__t21at = G.rt - G.bossEndAt;
      });
      await settle(pg).catch(() => {});
      await pg.waitForTimeout(300);
      await shot(pg, 'after-postboss-iphone');
      report['after-postboss-iphone'].since = await pg.evaluate(() => window.__t21at);
      console.log('postboss since', report['after-postboss-iphone'].since);
    }
    await ctx.close();
    if (PRE !== 'after') continue;
    // boss ipucu giriş kartında (Bedo: halka ipucu); ilk karşılaşma, ipucu görülmemiş
    const P2 = await newPage(w, h, sa);
    await P2.pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
    );
    await P2.pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
      null,
      { timeout: 20000 },
    );
    // iPhone: Bedo (gündem maddesi var, ipucu boss sütununda); dar ekranlar: Hayro (sütun dolu, plaka yuvasında)
    const BOSS =
      v === 'iphone'
        ? {
            type: 'bedo',
            tip: 'bossRing',
            time: '13:00',
            quote:
              '"Merhaba! Ben Bedo, departmanın yeni dijital çalışanıyım." Aynı silahla vurursan öğrenir.',
          }
        : {
            type: 'kuyruk',
            tip: 'kepce',
            time: '12:00',
            quote: '"Bugün kuru fasulye var!" Kuyruğu kes, şefi vur.',
          };
    await P2.pg.evaluate((B) => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        SV = window.__ofisChoices?.Save;
      G.t = 400;
      G.spawnT = 1e9;
      for (let i = 0; i < 30; i++) G.step(1 / 60);
      U.clearNotices();
      if (SV) SV.data.tips = (SV.data.tips ?? []).filter((x) => x !== B.tip);
      U.introTipsForce = true;
      G.runEvent({ t: G.t, do: 'boss', type: B.type, time: B.time, quote: B.quote });
      U.introTipsForce = false;
    }, BOSS);
    await P2.pg.waitForTimeout(3200); // ipucu satırı boss plakasından sonra belirir
    await P2.pg.waitForTimeout(300);
    const it = await P2.pg.evaluate(() => {
      const c = window.__ofis.scene.getScene('UI').intro,
        L = c?.getData('layout'),
        y = c?.list?.find((o) => o.type === 'Text' && o.style?.color === '#ffd84d');
      return {
        tips: c?.getData('tips') ?? null,
        col: L && { y: L.bossCol.y, bottom: L.bossCol.bottom },
        t: y && { y: y.y, h: y.height, text: y.text, vis: y.visible },
      };
    });
    report[`after-intro-tip-${v}`] = { tips: it };
    console.log(`after-intro-tip-${v}`, JSON.stringify(it));
    await P2.pg.screenshot({ path: path.join(OUT, `after-intro-tip-${v}.png`) });
    await P2.ctx.close();
  }
} finally {
  writeFileSync(path.join(OUT, `${PRE}-probe.json`), JSON.stringify(report, null, 1));
  await b.close();
  server.kill();
}
