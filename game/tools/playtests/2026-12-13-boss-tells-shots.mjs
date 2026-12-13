#!/usr/bin/env node
// T8b boss saldırı efektleri, oyun içi kareler: her boss saldırısı uyarı → mermi/vuruş → isabet sırasıyla, telefon
// 402×874 (dsf 3, zoom 4) ve PC 1920×1080 (zoom 2, ölçek denetimi). Sessiz: ?test + of_mute=1 + --mute-audio;
// dünya `manual: true` (adım yalnız burada). Saldırı seçimi yalnız sayaçla (`e.atk.t`), mekanik değişmez; boss
// hareketsiz tutulur (atılma hariç), kahraman ölmesin diye canı tazelenir.
// Kullanım (dev sunucusu açıkken): BASE=http://localhost:5173 OUT=<klasör> \
//   node game/tools/playtests/2026-12-13-boss-tells-shots.mjs [kuyruk can bedo gm m55 lead pc]
// Çıktı: OUT/<boss>/<saldırı>-NN.png (cihaz pikseli) + OUT/meta.json; GIF'ler ayrı (PIL) birleştirilir.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = path.resolve(process.env.OUT ?? 'docs/generated/pixellab-wave2/bosses/ingame/raw');
const ATK = JSON.parse(readFileSync(new URL('../../src/data/boss-attacks.json', import.meta.url), 'utf8'));
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, gold: 640, runs: 4, wins: 2 };

// [boss, saldırı, boss konumu (kahramana göre), can oranı, süre sn]
const SC = {
  kuyruk: [
    ['kuyruk', 'tray', [64, -46], 0.9, 2.4],
    ['kuyruk', 'portion', [70, -40], 0.4, 1.6],
    ['kuyruk', 'ladle', [30, -6], 0.9, 1.2],
  ],
  can: [
    ['can', 'grades', [60, -50], 0.9, 2.4],
    ['can', 'band', [70, -40], 0.9, 2.0],
  ],
  bedo: [
    ['bedo', 'bots', [60, -40], 0.9, 1.2],
    ['bedo', 'prompts', [60, -50], 0.9, 2.4],
    ['bedo', 'ring', [50, -40], 0.4, 2.2],
  ],
  gm: [
    ['gm', 'yalaka', [60, -40], 0.9, 1.2],
    ['gm', 'ring', [50, -40], 0.4, 2.2],
    ['gm', 'mail', [60, -50], 0.9, 2.6],
    ['gm', 'dash', [90, -30], 0.9, 1.8],
  ],
  m55: [
    ['m55', 'invites', [60, -40], 0.9, 1.2],
    ['m55', 'rush', [60, -40], 0.9, 1.6],
  ],
  lead: [
    ['kuyruk', 'lead', [56, -30], 0.9, 1.0],
    ['can', 'lead', [56, -30], 0.9, 1.0],
    ['gm', 'lead', [56, -30], 0.9, 1.0],
    ['bedo', 'lead', [56, -30], 0.9, 1.0],
    ['m55', 'lead', [56, -30], 0.9, 1.0],
  ],
  // PC 1080p (zoom 2): önizleme (dünya ×2) ile aynı ölçek
  pc: [
    ['kuyruk', 'lead', [56, -30], 0.9, 0.6],
    ['kuyruk', 'tray', [64, -46], 0.9, 1.6],
    ['can', 'band', [70, -40], 0.9, 1.6],
  ],
};
const VIEW = {
  phone: {
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
    sa: '47,34',
  },
  pc: {
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    hasTouch: false,
    isMobile: false,
    sa: '0,0',
  },
};
const pick = process.argv.slice(2);
const groups = Object.keys(SC).filter((k) => !pick.length || pick.includes(k));
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [],
  meta = {};
for (const grp of groups) {
  const v = grp === 'pc' ? VIEW.pc : VIEW.phone;
  const dir = path.join(OUT, grp);
  mkdirSync(dir, { recursive: true });
  meta[grp] = [];
  for (const [type, id, [dx, dy], hp, dur] of SC[grp]) {
    const ctx = await b.newContext(v);
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${grp}/${type}.${id} PAGE ${e.message}`));
    const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 60000 });
    await pg.goto(`${BASE}/?test&modes=0&ocak=0&seed=7&sa=${v.sa}`);
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    await active('Title');
    await pg.waitForTimeout(800);
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
    );
    await active('UI');
    await pg.waitForTimeout(400);
    const ids = ATK.bosses[type].map((d) => d.id),
      def = ATK.bosses[type].find((d) => d.id === id);
    const info = await pg.evaluate(
      ({ type, id, dx, dy, hp, ids, def }) => {
        const G = window.__ofis.scene.getScene('Game');
        G.t = 150;
        for (let i = 0; i < 30; i++) G.step(1 / 60);
        for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
        for (let i = 0; i < 2; i++) G.step(1 / 60);
        const p = G.p,
          e = G.spawn(type, p.x + dx, p.y + dy);
        e.maxhp *= 40;
        e.hp = e.maxhp * hp;
        if (id !== 'dash') e.spd = 0;
        const st = (e.atk ??= { t: {}, zone: {} }),
          T = def.tele / 1000;
        for (const k of ids) st.t[k] = 1e9;
        // anında başlayanlar (alan, koni, atılma, bant: uyarısı ateşten sonra kendi sayacında); gerisi uyarı başından
        if (['zone', 'cone', 'line', 'band'].includes(def.shape)) st.t[id] = 0.001;
        else st.t[id] = T + 1 / 60;
        window.__t8b = { e, ids, id };
        return { zoom: G.cameras.main.zoom, fxUp: G.fxUp, T };
      },
      { type, id, dx, dy, hp, ids, def },
    );
    const n = Math.round(dur / 0.1);
    for (let f = 0; f < n; f++) {
      await pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game'),
          { e, ids, id } = window.__t8b;
        for (let i = 0; i < 6; i++) {
          G.p.hp = Math.max(G.p.hp, 60);
          // seçilen saldırı dışındakiler susar (cd sonrası tekrar da yok)
          for (const k of ids) if (k !== id && e.atk.t[k] < 1e8) e.atk.t[k] = 1e9;
          G.step(1 / 60);
        }
      });
      await pg.waitForTimeout(60);
      await pg.screenshot({ path: path.join(dir, `${type}-${id}-${String(f).padStart(2, '0')}.png`) });
    }
    meta[grp].push({ type, id, n, ...info });
    await ctx.close();
  }
}
writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
console.log(JSON.stringify(meta));
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
