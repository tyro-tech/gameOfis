// Otopark karanlığı ve ışık halkası (survivor.json venues.otopark.dark) kareleri + kare süresi ölçümü. Önce derle.
// Kareler: telefon 402×874 @3; sabah 09:30, akşam 17:00; sakin, kalabalık (düşman, mermi, XP, kırılabilir), boss uyarısı;
// açılış bandı 402×874 ve 320×568 (en uzun satır). PERF=1: aynı sahnede 200 düşmanla Açık Ofis / Otopark (/ karanlıksız).
//   node game/tools/playtests/2026-12-25-parking-dark.mjs [klasör]   (URL=http://localhost:4391, ONLY=sakin,kalabalik,boss,bant)
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const URL = process.env.URL || 'http://localhost:4173',
  OUT = path.resolve(process.argv[2] || 'docs/generated/mekan-otopark'),
  ONLY = process.env.ONLY?.split(','),
  want = (n) => !ONLY || ONLY.includes(n),
  PERF = process.env.PERF === '1';
mkdirSync(OUT, { recursive: true });
const TYPES = ['zombie', 'torpilli', 'kidemli', 'zombie', 'salyangoz', 'mail', 'wa', 'torpilli', 'dakika'];
const b = await chromium.launch({
  args: ['--mute-audio', ...(PERF ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] : [])],
  headless: true,
});
const errs = [];
async function open(venue, o = {}) {
  const ctx = await b.newContext({
      viewport: { width: o.w ?? 402, height: o.h ?? 874 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
    }),
    pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${venue} ${e.message}`));
  await pg.addInitScript(() => {
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem(
      'of_save_phaser_v1',
      JSON.stringify({ seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 }),
    );
  });
  await pg.goto(`${URL}/?test&modes=0&iv=1&venue=${venue}`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
  await pg.evaluate(
    (persona) =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona, seed: 7, manual: true, iv: true, agenda: 'none' }),
    o.persona ?? 'pinar',
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  await pg.waitForTimeout(400);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.iv.card = 0;
    window.__tick = (n = 1) => {
      for (let k = 0; k < n; k++) {
        G.step(1 / 60);
        G.p.hp = G.p.maxHp;
        if (G.choosing) G.choose(G.options[0]);
      }
    };
  });
  return { ctx, pg };
}
/** saat, yer ve kalabalık kur */
const stage = (pg, o) =>
  pg.evaluate(
    ({ t, count, boss, TYPES }) => {
      const G = window.__ofis.scene.getScene('Game');
      Array.from(G.timeline.due(t + 60)); // yakın ve geçmiş olaylar oynanmasın
      G.waves?.skipTo(t);
      G.t = t;
      const x = 744,
        y = 160;
      G.p.x = x;
      G.p.y = y;
      window.__tick(20);
      for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
      window.__tick();
      G.p.x = x;
      G.p.y = y;
      for (let k = 0; k < count; k++) {
        const a = k * 2.399963,
          R = 70 + Math.sqrt(k) * 22,
          X = x + Math.cos(a) * R,
          Y = y + Math.sin(a) * R * 1.5;
        if (G.walls?.hit(X, Y, 8, 6)) continue;
        const e = G.spawn(TYPES[k % TYPES.length], X, Y);
        e.hp = e.maxhp = 4e6;
      }
      if (boss) {
        const e = G.spawn(boss, x + 90, y - 190);
        if (!G.bosses.includes(e)) G.bosses.push(e);
        e.hp = e.maxhp = 4e6;
      }
      for (let k = 0; k < 40; k++)
        G.addGem(
          x + Math.cos(k * 2.1) * (60 + (k % 9) * 30),
          y + Math.sin(k * 2.1) * (80 + (k % 9) * 36),
          k % 7 ? 1 : 12,
          k % 23 === 0,
        );
      for (let k = 0; k < 14; k++) {
        const a = k * 0.45,
          X = x + Math.cos(a) * (60 + k * 11),
          Y = y + Math.sin(a) * (70 + k * 22);
        G.ebul.push({ x: X, y: Y, vx: 0, vy: 0, r: 5, d: 0, k: 'mail', t: 0, life: 99, spr: G.add.image(X, Y, 'sp', 'mail_0').setDepth(1e5) }); // prettier-ignore
      }
    },
    { TYPES, count: 0, ...o },
  );
const shot = async (pg, name) => {
  await pg.evaluate(() => window.__ofis.scene.getScene('UI')?.clearNotices?.());
  await pg.waitForTimeout(1200); // karanlık geçişi gerçek zamanla iner
  await pg.screenshot({ path: path.join(OUT, `karanlik-${name}.png`) });
  const d = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    return { d: +G.dark.toFixed(2), en: G.en.length, t: Math.round(G.t) };
  });
  console.log(name, JSON.stringify(d));
};
const HOURS = Object.fromEntries(
  Object.entries({ sabah: 50, aksam: 800 }).filter(([h]) => !process.env.HOUR || process.env.HOUR === h),
);
if (!PERF) {
  for (const [h, t] of Object.entries(HOURS)) {
    for (const [n, o] of [
      ['sakin', { count: 10 }],
      ['kalabalik', { count: 200 }],
      ['boss', { count: 60, boss: 'gm' }],
    ]) {
      if (!want(n)) continue;
      const { ctx, pg } = await open('otopark');
      await stage(pg, { t, ...o });
      // boss: saldırı uyarısı (çizgi/alan) görünene kadar adımla
      if (n === 'boss')
        await pg.evaluate(() => {
          const G = window.__ofis.scene.getScene('Game');
          for (let k = 0; k < 1200; k++) {
            window.__tick();
            const e = G.bosses.find((x) => !x.dead);
            if (G.bands?.length || G.lines?.length || (e && (e.tell || e.wind || e.aimT > 0))) {
              window.__tick(12);
              break;
            }
          }
        });
      else await pg.evaluate(() => window.__tick(4));
      await shot(pg, `${h}-${n}`);
      await ctx.close();
    }
  }
  if (want('bant'))
    for (const [w, hh, persona] of [
      [402, 874, 'hale'],
      [402, 874, 'serkan'],
      [320, 568, 'hale'],
      [320, 568, 'serkan'],
    ]) {
      const { ctx, pg } = await open('otopark', { w, h: hh, persona });
      await pg.evaluate(() => window.__tick(50));
      await pg.waitForTimeout(900);
      await pg.screenshot({ path: path.join(OUT, `karanlik-bant-${w}-${persona}.png`) });
      console.log(`bant-${w}-${persona}`);
      await ctx.close();
    }
  if (want('gecis')) {
    // Fazla Mesai karanlığı tabanın üstüne çıkar, bitince mekân düzeyine iner; yüksek kontrast yarıya indirir
    const { ctx, pg } = await open('otopark');
    await stage(pg, { t: 800 });
    // geçiş gerçek zamanla; yavaş makinede uzar: düzey durana kadar bekle
    const at = async (f) => {
      await pg.evaluate(f);
      let v = -1;
      for (;;) {
        await pg.waitForTimeout(700);
        const w = await pg.evaluate(() => +window.__ofis.scene.getScene('Game').dark.toFixed(3));
        if (w === v) return v;
        v = w;
      }
    };
    const G = 'window.__ofis.scene.getScene("Game")',
      taban = await at('0'),
      gm = await at(`${G}.setOvertimeDark(true)`),
      r = { taban, gm, sonra: await at(`${G}.setOvertimeDark(false)`) };
    console.log('gecis', JSON.stringify(r));
    if (!(r.gm === 1 && r.sonra === r.taban && r.taban > 0)) errs.push('karanlık geçişi');
    await ctx.close();
  }
} else {
  // çizim süresi (render + GPU bitişi): aynı sahne, 200 düşman, sırayla 3 tur
  const out = {};
  for (let r = 0; r < 3; r++)
    for (const v of ['acik', 'otopark', 'otopark-karanliksiz']) {
      const { ctx, pg } = await open(v.split('-')[0]);
      await stage(pg, { t: 800, count: 260 });
      const ms = await pg.evaluate(async (flat) => {
        const g = window.__ofis,
          G = g.scene.getScene('Game'),
          gl = g.renderer.gl,
          px = new Uint8Array(4),
          a = [];
        if (flat) G.drawHalo = () => G.haloImg?.setVisible(false);
        await new Promise((q) => setTimeout(q, 1500));
        for (let k = 0; k < 240; k++) {
          await new Promise((q) => requestAnimationFrame(q));
          window.__tick();
          const t0 = performance.now();
          G.render();
          g.renderer.preRender();
          g.scene.render(g.renderer);
          g.renderer.postRender();
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // GPU'yu bekle
          if (k > 40) a.push(performance.now() - t0);
        }
        a.sort((x, y) => x - y);
        const x = gl.getExtension('WEBGL_debug_renderer_info');
        return {
          gpu: x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL),
          med: a[a.length >> 1],
          p95: a[Math.floor(a.length * 0.95)],
          en: G.en.filter((e) => !e.dead).length,
        };
      }, v.includes('-'));
      (out[v] ??= []).push(ms);
      await ctx.close();
    }
  console.log('ekran kartı', out.acik[0].gpu, '| medyan/p95 ms (düşman)');
  for (const [k, v] of Object.entries(out))
    console.log(k.padEnd(20), v.map((m) => `${m.med.toFixed(2)}/${m.p95.toFixed(2)} (${m.en})`).join('  '));
}
await b.close();
console.log(errs.length ? `HATA ${errs.join(' | ')}` : 'ERR []');
process.exit(errs.length ? 1 : 0);
