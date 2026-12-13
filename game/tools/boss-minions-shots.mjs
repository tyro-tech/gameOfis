#!/usr/bin/env node
// T10 boss maiyeti + üst boss çubuğu kareleri (Cenk 2026-12-13: "her boss'un ayrıca kendi uniti spawn olsun", "boss
// oyunlardaki gibi ayrı çubuk olsun yukarda"). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Kullanım: node game/tools/boss-minions-shots.mjs [klasör] [--before <eski game/ klasörü, derlenmiş>]
// Çıktı (varsayılan docs/generated/boss-minions):
// - <boss>-minions.gif: telefon 402×874 (CSS px), maiyet uyarısı (zemin halkası + ışık sütunu) → doğum → sonrası,
//   10 fps; <boss>-tell.png uyarı anı, <boss>-minions.png doğumdan hemen sonrası (denetim için)
// - bossbar-phone.png, bossbar-pc.png: üst HUD boss çubuğu (Hayro Şef %60 can)
// - --before verilirse aynı anın eski sürümü (dünyadaki çubuk) ve bossbar-compare.png (üst satır önce, alt satır sonra)
// T10 tur 2: --tag <ad> çubuk dosyalarının öneki (bossbar2-phone.png …), --only <boss,…> GIF'i bu boss'larla sınırla,
// --label-before / --label-after kıyas etiketleri; her koşuda <tag>-nonotice.png (boss ayaktayken olay kartı düşer)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';
import { gif } from './opening-v3-preview.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const args = process.argv.slice(2);
const bi = args.indexOf('--before');
const BEFORE = bi >= 0 ? path.resolve(args[bi + 1]) : null;
const opt = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};
const VALUED = new Set(['--before', '--tag', '--only', '--label-before', '--label-after']);
const TAG = opt('--tag', 'bossbar');
const ONLY = opt('--only', null)?.split(',');
const LB = opt('--label-before', 'ÖNCE'),
  LA = opt('--label-after', 'SONRA');
const pos = args.filter((a, i) => !a.startsWith('--') && !VALUED.has(args[i - 1]));
const out = path.resolve(pos[0] ?? path.join(gameDir, '../docs/generated/boss-minions'));
mkdirSync(out, { recursive: true });

const freePort = () =>
  new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  });
async function serve(dir) {
  const port = await freePort();
  const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { cwd: dir });
  await new Promise((res, rej) => {
    const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
    server.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(to), res()));
  });
  return { port, server };
}

const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 };
const PHONE = {
  id: 'phone',
  viewport: { width: 402, height: 874 },
  deviceScaleFactor: 3,
  hasTouch: true,
  isMobile: true,
};
const PC = { id: 'pc', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
const BOSSES = ['kuyruk', 'can', 'bedo', 'gm', 'm55'];
const errs = [];

/** Personel Dosyası'ndan elle adımlı mesai; boss sahada, giriş kartı kapalı, oyuncunun sağ üstünde, sabit */
async function bossPage(b, port, dev, type) {
  const ctx = await b.newContext({ ...dev, id: undefined });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(60000);
  pg.on('pageerror', (e) => errs.push(`${dev.id} ${type} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${dev.id} ${type} ${m.text()}`));
  const url = `http://localhost:${port}/?test&modes=0`;
  await pg.goto(url);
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
  await pg.evaluate((type) => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI'),
      p = G.p;
    G.t = 120;
    G.spawnT = 1e9;
    for (const e of G.en) G.kill(e, true);
    G.step(1 / 60);
    G.runEvent({ t: G.t, do: 'boss', type, time: '00:00', quote: '' });
    U.intro?.destroy();
    U.intro = undefined;
    G.holdForReveal(false);
    G.slowmo = 0;
    window.__pin = () => {
      const bo = G.bosses.find((e) => e.type === type && !e.dead && !e.seg);
      if (!bo) return null;
      bo.x = p.x + 24;
      bo.y = p.y - 92;
      p.hp = p.maxHp;
      return bo;
    };
    for (let i = 0; i < 30; i++) {
      window.__pin();
      G.step(1 / 60);
    }
  }, type);
  return { ctx, pg };
}

/** sim `sec` saniye ilerlet (boss sabit, oyuncu dolu can), bir kare çizilsin */
async function advance(pg, sec) {
  await pg.evaluate((sec) => {
    const G = window.__ofis.scene.getScene('Game');
    for (let i = 0; i < Math.round(sec * 60); i++) {
      window.__pin();
      G.step(1 / 60);
    }
  }, sec);
  await pg.waitForTimeout(60);
}

/** ekran görüntüsü (CSS px) → RGBA (tarayıcıda çözülür) */
async function rgbaOf(dec, buf) {
  const r = await dec.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let s = '';
    for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode(...d.subarray(i, i + 0x8000));
    return { w: c.width, h: c.height, b: btoa(s) };
  }, buf.toString('base64'));
  return { w: r.w, h: r.h, px: new Uint8Array(Buffer.from(r.b, 'base64')) };
}

/** PNG'leri ızgarada birleştir (tarayıcı tuvali), boşluk 16 px koyu zemin, üstte etiket */
async function compose(dec, file, rows) {
  const b64 = rows.map((r) => r.map((c) => ({ t: c.t, b: c.buf.toString('base64') })));
  const data = await dec.evaluate(async (rows) => {
    const imgs = [];
    for (const r of rows) {
      const row = [];
      for (const c of r) {
        const img = new Image();
        img.src = 'data:image/png;base64,' + c.b;
        await img.decode();
        row.push({ img, t: c.t });
      }
      imgs.push(row);
    }
    const G = 16,
      T = 28,
      W = Math.max(...imgs.map((r) => r.reduce((a, c) => a + c.img.width + G, G))),
      H = imgs.reduce((a, r) => a + Math.max(...r.map((c) => c.img.height)) + T + G, G);
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const x = cv.getContext('2d');
    x.fillStyle = '#15171c';
    x.fillRect(0, 0, W, H);
    x.font = 'bold 18px sans-serif';
    let y = G;
    for (const r of imgs) {
      let cx = G;
      for (const c of r) {
        x.fillStyle = '#f2efe6';
        x.fillText(c.t, cx, y + 20);
        x.drawImage(c.img, cx, y + T);
        cx += c.img.width + G;
      }
      y += Math.max(...r.map((c) => c.img.height)) + T + G;
    }
    return cv.toDataURL('image/png').split(',')[1];
  }, b64);
  writeFileSync(file, Buffer.from(data, 'base64'));
}

/** üst çubuk anı: Hayro Şef %60 can, biraz hasar izi */
async function barShot(b, port, dev) {
  const { ctx, pg } = await bossPage(b, port, dev, 'kuyruk');
  await pg.evaluate(() => {
    const bo = window.__pin();
    bo.hp = Math.round(bo.maxhp * 0.6);
  });
  await advance(pg, 0.5);
  const buf = await pg.screenshot({ scale: 'css' });
  await ctx.close();
  return buf;
}

const b = await chromium.launch({ args: ['--mute-audio'] });
const dec = await (await b.newContext()).newPage();
const after = await serve(gameDir);
try {
  for (const type of BOSSES.filter((t) => !ONLY || ONLY.includes(t))) {
    const { ctx, pg } = await bossPage(b, after.port, PHONE, type);
    // maiyet sayacını 1 sn'ye çek: 0,2 sn sakin → uyarı (tele) → doğum → 1,5 sn sonrası
    const info = await pg.evaluate(() => {
      const bo = window.__pin();
      bo.atk.t.minions = 1;
      return { tele: 0.8 };
    });
    const frames = [];
    let still = null,
      tell = null;
    for (let i = 0; i < 28; i++) {
      const buf = await pg.screenshot({ scale: 'css' });
      const f = await rgbaOf(dec, buf);
      frames.push(f.px);
      if (i === 6) tell = buf;
      if (i === 13) still = buf;
      await advance(pg, 0.1);
    }
    const w = PHONE.viewport.width,
      h = PHONE.viewport.height;
    gif(path.join(out, `${type}-minions.gif`), frames, w, h, 10);
    writeFileSync(path.join(out, `${type}-minions.png`), still);
    writeFileSync(path.join(out, `${type}-tell.png`), tell);
    const n = await pg.evaluate(
      (t) => window.__ofis.scene.getScene('Game').en.filter((e) => !e.dead && e.minion === t).length,
      type,
    );
    console.log(`  ${type}-minions.gif  ${frames.length} kare, sahadaki maiyet ${n}, uyarı ${info.tele} sn`);
    await ctx.close();
  }
  const phone = await barShot(b, after.port, PHONE),
    pc = await barShot(b, after.port, PC);
  writeFileSync(path.join(out, `${TAG}-phone.png`), phone);
  writeFileSync(path.join(out, `${TAG}-pc.png`), pc);
  console.log(`  ${TAG}-phone.png, ${TAG}-pc.png`);
  {
    // boss ayaktayken olay kartları (DEPARTMAN GRUBU, REPLY-ALL) düşer; tehlike kartı geçer (T10 tur 2)
    const { ctx, pg } = await bossPage(b, after.port, PHONE, 'kuyruk');
    await advance(pg, 0.3);
    const r = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI');
      const was = !!U.bannerBox?.active;
      G.banner('DEPARTMAN GRUBU', 'Yalakalar halka oldu');
      G.banner('REPLY-ALL', 'Herkes herkese yanıtladı');
      return { shown: !was && !!U.bannerBox?.active, q: U.noticeQ?.size ?? 0 };
    });
    await advance(pg, 0.4);
    writeFileSync(path.join(out, `${TAG}-nonotice.png`), await pg.screenshot({ scale: 'css' }));
    console.log(`  ${TAG}-nonotice.png  kart görünür: ${r.shown}, kuyruk ${r.q}`);
    if (r.shown || r.q) errs.push('boss ayaktayken olay kartı göründü');
    await ctx.close();
  }
  if (BEFORE) {
    const before = await serve(BEFORE);
    try {
      const p0 = await barShot(b, before.port, PHONE),
        c0 = await barShot(b, before.port, PC);
      writeFileSync(path.join(out, `${TAG}-before-phone.png`), p0);
      writeFileSync(path.join(out, `${TAG}-before-pc.png`), c0);
      await compose(dec, path.join(out, `${TAG}-compare.png`), [
        [
          { t: `${LB} telefon`, buf: p0 },
          { t: `${LA} telefon`, buf: phone },
        ],
        [{ t: `${LB} PC`, buf: c0 }],
        [{ t: `${LA} PC`, buf: pc }],
      ]);
      console.log(`  ${TAG}-compare.png`);
    } finally {
      before.server.kill();
    }
  }
} finally {
  await b.close();
  after.server.kill();
}
if (errs.length) console.log('HATA', JSON.stringify(errs.slice(0, 8)));
console.log(`kareler: ${out}`);
process.exit(errs.length ? 1 : 0);
