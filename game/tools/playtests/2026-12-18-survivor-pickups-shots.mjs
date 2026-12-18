// C kırılabilir dekor + zemin eşyası (Survivor gap §C) kareleri: telefon 402×874 ve PC 1920×1080'de her kırılabilir
// (Su Sebili, Yazıcı) sağlam + kırılma anı (onaylı söz + yerde eşya), her eşya yerde (Tümünü Sil, Ortak Klasör, Sistem
// Bakımda, Simit) ve etki anı. Mülakat Günü (?iv=1). Düşen eşya sayfa içinde `G.loot.rule.drops` ile zorlanır (yalnız
// kare için; zar ve yer oyunun kendi yolu). Önce `npm run game:build`; sessiz (?test, --mute-audio, of_mute=1).
// Süre bütçesi yok: koşul sağlanana dek simülasyon.
//   node game/tools/playtests/2026-12-18-survivor-pickups-shots.mjs [klasör]   (ONLY=phone|pc, SEED=7)
//   → <klasör>/<phone|pc>-{1-sebil,2-sebil-break,3-sil-effect,4-yazici,5-yazici-break,6-klasor-effect,
//      7-bakim-floor,8-bakim-effect,9-simit-floor,10-simit-effect}.png, probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/survivor-pickups'));
mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const SEED = +(process.env.SEED || 7);
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: here,
  detached: true,
});
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {
    /* zaten kapalı */
  }
};
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const VIEWS = [
  ['phone', { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }],
  ['pc', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }],
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = {};
const errs = [];

/** Koşul sağlanana dek 1/60 adım (kahraman ayakta, kart ilk seçenek; `walk` yavaş daire). */
const stepUntil = (pg, cond, opt = {}) =>
  pg.evaluate(
    ([cond, opt]) => {
      const G = window.__ofis.scene.getScene('Game'),
        ok = new Function('G', `return (${cond});`);
      let f = 0;
      for (; f < (opt.max ?? 200000) && !G.over; f++) {
        if (ok(G)) break;
        if (opt.walk && !G.revealing)
          G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 140) * 40, y: 400 + Math.sin(f / 110) * 40 };
        else G.joy = null;
        G.step(1 / 60);
        if (opt.heal !== false && G.p.hp < G.p.maxHp * 0.6) G.p.hp = G.p.maxHp;
        if (G.choosing) G.choose(G.options[0]);
      }
      const L = G.loot;
      return {
        f,
        t: +G.t.toFixed(1),
        en: G.en.filter((e) => !e.dead).length,
        onScr: G.en.filter((e) => !e.dead && G.onScreen(e)).length,
        frozen: G.en.filter((e) => !e.dead && e.frz > G.rt && e.stun > 0).length,
        picks: G.picks.map((k) => k.k),
        hp: Math.round(G.p.hp),
        stats: L && JSON.parse(JSON.stringify(L.stats)),
        over: !!G.over,
      };
    },
    [cond, opt],
  );

/**
 * Kahramana yakın, sağlam `k` türünde kırılabilir bul (yoksa kahramanı blok blok taşıyıp yakın blokları kurdurur);
 * kırılabilirin `dy` altına koyar, kırılınca düşecek eşyayı `drop`'a zorlar. Döner: kırılabilirin yeri.
 */
const goProp = (pg, k, drop, used) =>
  pg.evaluate(
    ([k, drop, used]) => {
      const G = window.__ofis.scene.getScene('Game'),
        L = G.loot;
      const find = () =>
        [...L.props.values()]
          .filter((q) => (!k || q.k === k) && q.broke === null && !used.includes(q.id))
          .sort((a, b) => Math.hypot(a.x - G.p.x, a.y - G.p.y) - Math.hypot(b.x - G.p.x, b.y - G.p.y))[0];
      let q = find();
      for (let r = 1; !q && r < 12; r++)
        for (const [i, j] of [
          [r, 0],
          [0, r],
          [-r, 0],
          [0, -r],
        ]) {
          G.p.x = (L.bi + i) * 320;
          G.p.y = (L.bj + j) * 320;
          G.step(1 / 60);
          if ((q = find())) break;
        }
      if (!q) return null;
      L.rule = { ...L.rule, drops: { [drop]: 1 }, bossDrops: { [drop]: 1 } };
      G.p.x = q.x;
      G.p.y = q.y + 34;
      G.joy = null;
      return { id: q.id, k: q.k, x: q.x, y: q.y };
    },
    [k, drop, used],
  );

for (const [name, ctxOpt] of VIEWS) {
  if (ONLY && !ONLY.includes(name)) continue;
  const ctx = await b.newContext(ctxOpt);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(240000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&iv=1`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate(
    (seed) =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed, manual: true, iv: true }),
    SEED,
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
    null,
    { timeout: 20000 },
  );
  const noCard = async () => {
    for (let i = 0; i < 40; i++) {
      if (!(await pg.evaluate(() => !!window.__ofis.scene.getScene('UI').intro?.active))) return;
      await pg.mouse.click(Math.round(ctxOpt.viewport.width / 2), Math.round(ctxOpt.viewport.height * 0.7));
      await pg.waitForTimeout(400);
    }
  };
  const shot = async (k) => {
    await noCard();
    await pg.waitForTimeout(150);
    await pg.screenshot({ path: path.join(OUT, `${name}-${k}.png`) });
  };
  const p = (probe[name] = { on: await pg.evaluate(() => !!window.__ofis.scene.getScene('Game').loot) });
  if (!p.on) {
    errs.push(`${name}: G.loot yok (Mülakat'ta loot profili kapalı?)`);
    await ctx.close();
    continue;
  }
  await pg.waitForTimeout(300);
  await pg.evaluate(() => (window.__ofis.scene.getScene('Game').iv.card = 0));
  // kalabalık olsun (Tümünü Sil / Sistem Bakımda etkisi görünsün): ~10:00 sonrası, boss yokken
  p.warm = await stepUntil(pg, 'G.en.filter((e) => !e.dead).length >= 70 && G.bosses.every((b) => b.dead)', {
    walk: true,
  });
  const used = [];
  /** kırılabilire git, sağlam karesi, sonra üstüne bas: kırılma anı (+ yerde eşya) */
  const breakOne = async (k, drop, tagIntact, tagBreak) => {
    const q = await goProp(pg, k, drop, used);
    if (!q) {
      errs.push(`${name}: ${k ?? 'kırılabilir'} bulunamadı`);
      return null;
    }
    used.push(q.id);
    await stepUntil(pg, 'false', { max: 2 });
    if (tagIntact) await shot(tagIntact);
    await pg.evaluate((q) => {
      const G = window.__ofis.scene.getScene('Game');
      G.p.x = q.x + 14;
      G.p.y = q.y;
    }, q);
    const r = await stepUntil(pg, `G.loot.props.get('${q.id}')?.broke !== null`, { max: 30 });
    // kahraman eşyanın yanından çekilir (toplamasın), söz ve eşya okunur
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.p.x += 22;
    });
    await stepUntil(pg, 'false', { max: 10 });
    await shot(tagBreak);
    return { q, r };
  };
  /** yerdeki `k` eşyasını topla, `after` adım sonra etki karesi */
  const collect = async (k, tag, after, waitCrowd) => {
    if (waitCrowd)
      p[`${k}Crowd`] = await stepUntil(pg, `G.en.filter((e) => !e.dead && G.onScreen(e)).length >= 25`, {
        max: 600,
      });
    const ok = await pg.evaluate((k) => {
      const G = window.__ofis.scene.getScene('Game'),
        pk = G.picks.find((x) => x.k === k);
      if (!pk) return false;
      G.p.x = pk.x;
      G.p.y = pk.y;
      return true;
    }, k);
    if (!ok) errs.push(`${name}: yerde ${k} yok`);
    p[`${k}Got`] = await stepUntil(pg, 'false', { max: after, heal: false });
    await shot(tag);
  };
  p.sebil = await breakOne('sebil', 'sil', '1-sebil', '2-sebil-break');
  await collect('sil', '3-sil-effect', 6, true);
  p.yazici = await breakOne('yazici', 'klasor', '4-yazici', '5-yazici-break');
  await collect('klasor', '6-klasor-effect', 12, false);
  p.bakim = await breakOne(null, 'bakim', null, '7-bakim-floor');
  await collect('bakim', '8-bakim-effect', 20, true);
  p.simit = await breakOne(null, 'simit', null, '9-simit-floor');
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.p.hp = Math.round(G.p.maxHp * 0.5);
  });
  await collect('simit', '10-simit-effect', 4, false);
  p.zoom = await pg.evaluate(() => window.__ofis.scene.getScene('Game').cameras.main.zoom);
  await ctx.close();
}
await b.close();
stop();
writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify({ probe, errs }, null, 2));
console.log(JSON.stringify({ probe, errs }, null, 1));
if (errs.length) process.exit(1);
