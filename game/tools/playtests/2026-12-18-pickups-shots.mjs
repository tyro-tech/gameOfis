// Yere düşen eşyalar (Mülakat Günü, Survivor) önce/sonra kareleri: her eşya oyunun kendi çağrısıyla
// (`addPick`, `addGem`) kahramanın çevresine konur, dünya durur (adım yok, mıknatıs 0), telefon 402×874 DPR 3'te
// oyun karesi + eşya sayfası (her eşya 4× büyük, adıyla, iki zemin örneğinde: grafit halı + koyu meşe; animasyonlu
// eşyanın tüm kareleri yan yana). Önce `npm run game:build`; sessiz (?test, --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-18-pickups-shots.mjs before|after [klasör]
//   → <klasör>/<etiket>-sheet.png, <etiket>-ingame.png   (varsayılan klasör docs/generated/pickups)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TAG = process.argv[2] || 'after';
const OUT = path.resolve(process.argv[3] || path.join(here, '../docs/generated/pickups'));
mkdirSync(OUT, { recursive: true });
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
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const ctx = await b.newContext({
  viewport: { width: 402, height: 874 },
  deviceScaleFactor: 3,
  hasTouch: true,
  isMobile: true,
});
const pg = await ctx.newPage();
pg.setDefaultTimeout(120000);
pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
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
for (let i = 0; i < 40; i++) {
  if (!(await pg.evaluate(() => !!window.__ofis.scene.getScene('UI').intro?.active))) break;
  await pg.mouse.click(201, 600);
  await pg.waitForTimeout(400);
}
// birkaç saniye simülasyon (kamera yerleşsin), sonra sahayı boşalt ve eşyaları diz
const info = await pg.evaluate(() => {
  const G = window.__ofis.scene.getScene('Game');
  if (G.iv) G.iv.card = 0;
  for (let f = 0; f < 240; f++) {
    G.joy = null;
    G.step(1 / 60);
    if (G.choosing) G.choose(G.options[0]);
  }
  for (const e of [...G.en]) if (!e.boss) G.kill(e, false, true);
  for (const g of G.gems) g.o.destroy();
  G.gems = [];
  for (const k of G.picks) {
    k.spr.destroy();
    k.glow.destroy();
  }
  G.picks = [];
  G.p.magnet = 0;
  G.p.hp = G.p.maxHp;
  return { loot: !!G.loot, halo: !!G.loot?.rule.halo, t: G.t };
});
if (!info.loot) errs.push("G.loot yok (Mülakat'ta loot profili kapalı?)");
/** eşya listesi: [ad, tür, dx, dy] (gem: değer ve büyük bayrağı) */
const ITEMS = [
  ['₺ Prim', 'lira', -60, -30],
  ['Simit', 'simit', -20, -30],
  ['Tümünü Sil', 'sil', 20, -30],
  ['Ortak Klasör', 'klasor', 60, -30],
  ['Sistem Bakımda', 'bakim', -40, 40],
  ['XP küçük', 'gem:1', 0, 40],
  ['XP orta', 'gem:4', 20, 40],
  ['XP büyük', 'gem:12', 40, 40],
  ['XP büyük (kırılabilir)', 'gem:12:big', 70, 40],
];
await pg.evaluate(async (ITEMS) => {
  const G = window.__ofis.scene.getScene('Game');
  window.__items = [];
  for (const [label, k, dx, dy] of ITEMS) {
    const x = G.p.x + dx,
      y = G.p.y + dy;
    if (k.startsWith('gem:')) {
      const [, v, big] = k.split(':');
      G.addGem(x, y, +v, big === 'big');
      window.__items.push({ label, gem: G.gems[G.gems.length - 1] });
    } else window.__items.push({ label, k, x, y });
  }
}, ITEMS);
// eşyalar oyunun kendi düşüş yolundan: loot kuralının düşüşü tek eşyaya zorlanır, eşyanın yanına sanal bir
// kırılabilir konup kahraman üstüne basar (lootStep → breakProp → addPick); sonra eşya yerine taşınır.
const picks = await pg.evaluate(() => {
  const G = window.__ofis.scene.getScene('Game'),
    L = G.loot,
    out = [];
  for (const it of window.__items.filter((i) => i.k)) {
    L.rule = { ...L.rule, drops: { [it.k]: 1 }, bossDrops: { [it.k]: 1 }, strongAfter: '09:00' };
    const id = `shot_${it.k}`,
      px = G.p.x,
      py = G.p.y;
    L.props.set(id, { id, k: 'koli', x: it.x, y: it.y - 6, broke: null, once: true });
    G.p.x = it.x;
    G.p.y = it.y - 6;
    G.step(1 / 60);
    G.p.x = px;
    G.p.y = py;
    const pk = G.picks[G.picks.length - 1];
    if (pk) {
      pk.x = it.x;
      pk.y = it.y;
    }
    out.push(pk?.k ?? null);
    const pr = L.props.get(id);
    if (pr) {
      pr.spr?.destroy();
      pr.glow?.destroy();
      L.props.delete(id);
    }
  }
  for (const f of [...G.floats]) G.floats.splice(G.floats.indexOf(f), 1);
  for (const e of [...G.en]) if (!e.boss) G.kill(e, false, true);
  if (G.fx) G.fx.length = 0;
  return out;
});
if (picks.some((k) => !k)) errs.push(`eşya düşmedi: ${JSON.stringify(picks)}`);
// render birkaç kare (yalpalama orta pozda), sonra oyun karesi
await pg.evaluate(() => {
  const G = window.__ofis.scene.getScene('Game');
  for (const k of G.picks) k.a = 0.35;
});
await pg.waitForTimeout(500);
await pg.screenshot({ path: path.join(OUT, `${TAG}-ingame.png`) });
// eşya sayfası: her eşyanın dokusu (ve varsa animasyon kareleri) 4×, iki zemin örneğinde
const png = await pg.evaluate(() => {
  const G = window.__ofis.scene.getScene('Game');
  const rows = [];
  const frameList = (tex, f) => {
    const m = /^(.*)_(\d+)$/.exec(f);
    if (!m || !G.textures.exists(tex)) return [f];
    const out = [];
    for (let i = 0; i < 8; i++) if (G.textures.get(tex).has(`${m[1]}_${i}`)) out.push(`${m[1]}_${i}`);
    return out.length ? out : [f];
  };
  for (const it of window.__items) {
    const o = it.gem ? it.gem.o : G.picks.find((p) => p.k === it.k)?.spr;
    if (!o) continue;
    const tex = o.texture.key,
      f = o.frame.name;
    rows.push({ label: it.label, tex, frames: frameList(tex, f), sc: o.scaleX });
  }
  const Z = 4,
    PAD = 10,
    LW = 150;
  const cells = rows.map((r) =>
    r.frames.map((fn) => {
      const fr = G.textures.getFrame(r.tex, fn);
      return { fr, w: Math.ceil(fr.cutWidth * r.sc * Z), h: Math.ceil(fr.cutHeight * r.sc * Z) };
    }),
  );
  const rowW = (c) => c.reduce((a, x) => a + x.w + 6, 0);
  const cw = Math.max(...cells.map(rowW)) + 2 * PAD;
  const rh = cells.map((c) => Math.max(40, ...c.map((x) => x.h)) + 2 * PAD);
  const W = LW + 2 * cw,
    H = 28 + rh.reduce((a, b) => a + b, 0);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#101114';
  g.fillRect(0, 0, W, H);
  // zemin örnekleri: grafit halı (ince doku) ve koyu meşe (tahta çizgileri)
  const floor = (x0, kind) => {
    for (let y = 28; y < H; y += 4)
      for (let x = x0; x < x0 + cw; x += 4) {
        const n = ((x * 7 + y * 13) ^ (x * y)) & 7;
        if (kind === 'carpet') g.fillStyle = n < 3 ? '#35383f' : n < 6 ? '#3b3e46' : '#31343a';
        else g.fillStyle = (y >> 4) % 2 ? (n < 4 ? '#4a3222' : '#523828') : n < 4 ? '#45301f' : '#4e3524';
        g.fillRect(x, y, 4, 4);
      }
    if (kind === 'oak') {
      g.fillStyle = '#2e1f14';
      for (let y = 28; y < H; y += 16) g.fillRect(x0, y, cw, 2);
    }
  };
  floor(LW, 'carpet');
  floor(LW + cw, 'oak');
  g.font = 'bold 14px sans-serif';
  g.fillStyle = '#e8e8e8';
  g.fillText('grafit halı', LW + 8, 19);
  g.fillText('koyu meşe', LW + cw + 8, 19);
  let y = 28;
  rows.forEach((r, i) => {
    g.fillStyle = '#e8e8e8';
    g.font = 'bold 13px sans-serif';
    g.fillText(r.label, 8, y + rh[i] / 2);
    g.font = '11px sans-serif';
    g.fillStyle = '#9aa0aa';
    g.fillText(`${r.frames.length} kare · ×${+r.sc.toFixed(2)}`, 8, y + rh[i] / 2 + 15);
    for (const x0 of [LW, LW + cw]) {
      let x = x0 + PAD;
      for (const c of cells[i]) {
        const src = c.fr.source.image;
        g.drawImage(
          src,
          c.fr.cutX,
          c.fr.cutY,
          c.fr.cutWidth,
          c.fr.cutHeight,
          x,
          y + (rh[i] - c.h) / 2,
          c.w,
          c.h,
        );
        x += c.w + 6;
      }
    }
    y += rh[i];
  });
  return cv.toDataURL('image/png');
});
writeFileSync(path.join(OUT, `${TAG}-sheet.png`), Buffer.from(png.split(',')[1], 'base64'));
// toplama: her eşyanın üstüne bas, toplandı mı, pop sayısı (toplama anı hissi)
const got = await pg.evaluate(() => {
  const G = window.__ofis.scene.getScene('Game'),
    n0 = G.picks.length,
    out = [];
  for (const k of [...G.picks]) {
    G.p.x = k.x;
    G.p.y = k.y;
    G.step(1 / 60);
    out.push([k.k, !G.picks.includes(k), G.feel.popCount]);
  }
  return { n0, left: G.picks.length, out };
});
if (got.left) errs.push(`toplanmayan eşya: ${got.left}`);
await ctx.close();
await b.close();
stop();
console.log(JSON.stringify({ TAG, info, picks, got, errs }));
if (errs.length) process.exit(1);
