#!/usr/bin/env node
// F5A mod menüsü headless testi. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// - Bayrak KAPALI (`?test&modes=0`; F5F'den beri veride açık): açılış bugünkü gibi Personel Dosyası; mod ekranı hiç açılmaz.
// - Bayrak AÇIK (varsayılan `?test` PC'de, `?test&modes` telefonda), ilerlemesi olan eski kayıt: açılış mod ekranı (ilerleme kayıtta aynı), kutular
//   ekranda ve ≥ 44 pt (telefon 402×874 DPR3 dokunma, PC 960×540 fare + klavye).
//   PC klavye: oklar + Enter → Survivor → Personel Dosyası (yalnız Kısa/Tam) → Esc → mod ekranı.
//   Telefon: Survivor → Personel Dosyası → "‹ Modlar" → mod ekranı (2026-12-18: lobide 2 sıra, FM yok); Hikâye → sabah (Pınar),
//   gün mesaisi Hikâye modunda, kazanınca tutanak "ÇAY OCAĞI" (ocak bayrağı olmadan) → çay ocağı, Hikâye dilimi açık.
//   F4H: Hikâye kendi takviminde (Pazartesi'den); Ana menüde Survivor'un günü yürümemiş.
// Kareler: node game/tests/modes.mjs --shots <klasör> → f5a-phone-modes.png, f5a-pc-modes.png (+ Title, ocak).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const si = process.argv.indexOf('--shots');
const SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const PORT =
  +process.env.OFIS_PORT ||
  (await new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  }));
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
  server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
});

const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const errs = [];
// eski oyuncu: eğitim/prolog görülmüş, Salı, ilerleme var, mod menüsünü hiç görmemiş (prefs.mode eski seçici değeri)
const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 1,
  gold: 420,
  runs: 1,
  wins: 1,
  prefs: { mode: 'survivor', persona: 'ibo' },
};
const b = await chromium.launch({ args: ['--mute-audio'] });

const PHONE = { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };
const PC = { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 };

/** sahnedeki görünür metnin CSS merkezi */
const textAt = (pg, scene, label) =>
  pg.evaluate(
    ([scene, label]) => {
      const S = window.__ofis.scene.getScene(scene),
        s = window.__layout.current.s;
      const walk = (list) => {
        for (const o of list) {
          if (
            o.type === 'Text' &&
            o.text === label &&
            o.visible &&
            (!o.parentContainer || o.parentContainer.visible)
          )
            return o;
          if (o.list) {
            const f = walk(o.list);
            if (f) return f;
          }
        }
        return null;
      };
      const t = walk(S.children.list);
      if (!t) return null;
      const r = t.getBounds();
      return { x: (r.x + r.width / 2) * s, y: (r.y + r.height / 2) * s };
    },
    [scene, label],
  );

async function open(name, vp, q) {
  const ctx = await b.newContext(vp);
  const pg = await ctx.newPage();
  pg.setDefaultNavigationTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
  await pg.goto(`http://localhost:${PORT}/?test${q}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await pg.waitForFunction(
    () => window.__ofis?.scene.isActive('Title') || window.__ofis?.scene.isActive('Modes'),
    null,
    { timeout: 30000 },
  );
  await pg.waitForTimeout(600);
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 20000 });
  const isOn = (k) => pg.evaluate((k) => window.__ofis.scene.isActive(k), k);
  return { ctx, pg, active, isOn };
}

// --- bayrak kapalı: açılış bugünkü ---
// F5F: bayrak veride açık; kapalı yol yalnız `?modes=0` ile
for (const q of ['&modes=0']) {
  const { ctx, pg, isOn } = await open(`off${q}`, PC, q);
  ok(await isOn('Title'), `kapalı${q}: açılış Personel Dosyası`);
  ok(!(await isOn('Modes')), `kapalı${q}: mod ekranı yok`);
  const tr = await pg.evaluate(() => window.__flow.trace.join(' '));
  ok(!tr.includes('Modes'), `kapalı${q}: izde mod ekranı yok (${tr})`);
  ok(
    !(await textAt(pg, 'Title', '‹ Modlar')) && !!(await textAt(pg, 'Title', 'OF!İŞ')),
    `kapalı${q}: Personel Dosyası logosu var, geri düğmesi yok`,
  );
  await ctx.close();
}

// --- F5B: Personel Dosyası yerleşimi (bayrak kapalı): kadro şeridi, bilgi bloğu (balon + silah satırı) ve başlat
// düğmesi üst üste binmez, ekranda kalır. 960×540 CSS PHONE profiline düşüyordu (tek kolon, şerit balonu örtüyordu).
const cut = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
for (const [name, vp] of [
  ['pc 960×540', PC],
  ['pc 1366×768', { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 }],
  ['telefon 402×874', PHONE],
  ['yatay telefon 874×402', { ...PHONE, viewport: { width: 874, height: 402 } }],
  ['yatay SE 667×375', { ...PHONE, viewport: { width: 667, height: 375 }, deviceScaleFactor: 2 }],
]) {
  const { ctx, pg } = await open(`fit ${name}`, vp, '&modes=0');
  const p = await pg.evaluate(() => window.__ofis.scene.getScene('Title').probe);
  const inside = (r) => r.x >= -0.5 && r.y >= -0.5 && r.x + r.w <= p.W + 0.5 && r.y + r.h <= p.H + 0.5;
  ok(!!p && !cut(p.strip, p.info), `${name}: kadro şeridi bilgi bloğuna binmez`);
  ok(!!p && !cut(p.info, p.start) && !cut(p.strip, p.start), `${name}: başlat düğmesi serbest`);
  ok(!!p && inside(p.strip) && inside(p.info), `${name}: şerit ve bilgi bloğu ekranda`);
  // Cenk 2026-12-23 "karakter seçim ekranları çok kalabalık": telefonda yüz ≥ 44 pt; Ayrıntı kâğıdı gerçek dokunuşla
  // açılır, ekrana sığar, düğmesiyle kapanır
  if (name.startsWith('telefon')) ok(p.thumb >= 44, `${name}: kadro yüzü ≥ 44 pt (${p.thumb})`);
  {
    const s = await pg.evaluate(() => window.__layout.current.s),
      tap = (r) => {
        const x = (r.x + r.w / 2) * s,
          y = (r.y + r.h / 2) * s;
        return vp.hasTouch ? pg.touchscreen.tap(x, y) : pg.mouse.click(x, y);
      },
      opened = (v) =>
        pg
          .waitForFunction((v) => window.__ofis.scene.getScene('Title').sheetProbe.open === v, v, {
            timeout: 8000,
          })
          .then(() => true)
          .catch(() => false);
    await tap(p.detail);
    ok(await opened('detail'), `${name}: Ayrıntı kâğıdı açılır`);
    const close = await pg.evaluate(() => window.__ofis.scene.getScene('Title').sheetProbe.close);
    ok(!!close && inside(close), `${name}: Ayrıntı kâğıdı ekrana sığar`);
    await tap(close);
    ok(await opened(null), `${name}: Tamam kapatır`);
  }
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5b-title-${name.split(' ').pop()}.png`) });
  await ctx.close();
}

/**
 * mod ekranı (T33d asansör holü) kutuları: şeritler, CTA ve dişli ekranda, ≥ 44 pt (CSS px / s = mantıksal; telefonda
 * s = 1 pt), birbirine binmez; panel metni/çipleri panelin içinde; aynı persona iki şeritte yok.
 */
async function fit(name, pg, opt = {}) {
  const p = await pg.evaluate(() => ({
    ...window.__ofis.scene.getScene('Modes').probe,
    s: window.__layout.current.s,
    vw: innerWidth,
    vh: innerHeight,
    dpr: devicePixelRatio,
  }));
  const boxes = [...p.lanes, p.cta, p.gear, p.quit, p.deskTap];
  ok(
    boxes.every(
      (r) => r.x >= -0.5 && r.y >= -0.5 && (r.x + r.w) * p.s <= p.vw + 0.5 && (r.y + r.h) * p.s <= p.vh + 0.5,
    ),
    `${name}: ${boxes.length} hedef ekranda (${p.W}×${p.H}, ${p.kind} ×${p.u})`,
  );
  const min = Math.min(...boxes.flatMap((r) => [r.w, r.h]));
  ok(min >= 44 - 1e-6, `${name}: en küçük dokunma hedefi ${min} pt ≥ 44`);
  ok(
    !p.lanes.some((l) => cut(l, p.cta) || cut(l, p.gear) || cut(l, p.quit)) &&
      !cut(p.cta, p.gear) &&
      !cut(p.badge, p.gear) &&
      !cut(p.quit, p.gear) &&
      !cut(p.quit, p.badge) &&
      !cut(p.quit, p.cta),
    `${name}: şerit/CTA/Ayarlar/Eve dön/rozet çakışmaz`,
  );
  // T14b üst küme: ₺ · Eve dön · Ayarlar aynı boy, aynı satır; yazı kutuda; ikon dikeyde kutu merkezinde (±1 px)
  const tops = [p.top.badge, p.top.quit, p.top.settings];
  ok(
    tops.every((t) => t.box.h === p.top.h && t.box.y === p.top.badge.box.y) && p.top.h >= 44 - 1e-6,
    `${name}: üst küme eşit boy (${p.top.h}) tek satır`,
  );
  ok(
    tops.every((t) => t.label.x >= t.box.x + 9 && t.label.x + t.label.w <= t.box.x + t.box.w - 9),
    `${name}: üst küme yazıları kutuda (${tops.map((t) => t.label.text).join(' · ')})`,
  );
  ok(
    p.topNames.includes('Eve dön') && p.topNames.includes('Ayarlar') && !p.topNames.includes('Çıkış'),
    `${name}: düğme adları Eve dön + Ayarlar (${p.topNames.join(', ')})`,
  );
  const inP = (r) =>
    r.x >= p.panel.x - 0.5 &&
    r.y >= p.panel.y - 0.5 &&
    r.x + r.w <= p.panel.x + p.panel.w + 0.5 &&
    r.y + r.h <= p.panel.y + p.panel.h + 0.5;
  if (opt.card !== false)
    ok(
      p.drawn.length > 0 && p.drawn.every(inP) && !cut(p.panel, p.cta),
      `${name}: panel metni panelde, CTA'ya binmez`,
    );
  // T15c lobi v2: her sırada tek karakter; klon yok (CEO 2026-12-14): seçili persona tek sırada (Fazla Mesai seçiliyse
  // orada, değilse Survivor sırasında), öteki sırada figüran; Hikâye sırasında Pınar (seçili persona Pınar değilse)
  {
    const c = p.cast,
      hero = p.personas.survivor,
      host = p.sel === 'overtime' ? 'overtime' : 'survivor',
      other = host === 'overtime' ? 'survivor' : 'overtime',
      ids = Object.values(c).filter((v) => !v.startsWith('lobby_crowd_'));
    ok(
      p.personas.story === 'pinar' &&
        p.personas.survivor === p.personas.overtime &&
        new Set(ids).size === ids.length &&
        (hero === 'pinar' ? c[p.sel] === 'pinar' : c.story === 'pinar' && c[host] === hero) &&
        c[other].startsWith('lobby_crowd_'),
      `${name}: klon persona yok, seçili persona tek sırada (${p.sel}: ${Object.values(c).join(', ')})`,
    );
  }
  // tam sayı cihaz ölçeği, sanat yatayda ortalı (Android 412: sola kayma yok)
  const dev = p.u * p.s * p.dpr;
  ok(Math.abs(dev - Math.round(dev)) < 1e-6, `${name}: tam sayı ölçek (cihaz ×${dev})`);
  const L = p.art.x,
    R = p.W - (p.art.x + p.art.w);
  ok(Math.abs(L - R) <= 1, `${name}: lobi yatayda ortalı (sol ${L}, sağ ${R})`);
  // plaka yazısı kendi plakasının içinde, kapı ortasında (CEO 2026-12-14: dikmeye binmez, komşuya itme yok); ≥ 12 px;
  // İngilizce Survivor noktasız I
  const inPlate = (pl) =>
    pl.text.x >= pl.x - 0.5 &&
    pl.text.y >= pl.y - 0.5 &&
    pl.text.x + pl.text.w <= pl.x + pl.w + 0.5 &&
    pl.text.y + pl.text.h <= pl.y + pl.h + 0.5;
  ok(
    p.plates.every(inPlate) &&
      p.plates.every((pl) => Math.abs(pl.text.x + pl.text.w / 2 - (pl.x + pl.w / 2)) <= 1),
    `${name}: plaka yazıları kendi plakasında ortalı (${p.plates
      .map(
        (pl) =>
          `${pl.label.replace('\n', '/')} ${Math.round(pl.text.w)}×${Math.round(pl.text.h)}⊂${Math.round(pl.w)}×${Math.round(pl.h)}`,
      )
      .join(' · ')})`,
  );
  // T29 (Cenk 2026-12-18): tek satır, ≥ 12 px ("FAZLA MESAİ" iki satıra sıkışmaz; dar geçit genişler)
  ok(
    p.plates.every((pl) => pl.size >= 12 && pl.lines === 1) &&
      new Set(p.plates.map((pl) => pl.size)).size === 1,
    `${name}: plaka yazısı hepsinde aynı boy, tek satır, ≥ 12 px (${p.plates[0].size} px, ${p.plates.map((pl) => pl.lines).join('/')} satır)`,
  );
  ok(
    p.plates.some((pl) => pl.label === 'SURVIVOR') && !p.plates.some((pl) => pl.label.includes('İV')),
    `${name}: SURVIVOR noktasız I (${p.plates.map((pl) => pl.label).join(' / ')})`,
  );
  ok(
    p.feet.every((f) => f.x > p.art.x && f.x < p.art.x + p.art.w && f.y > p.art.y && f.y < p.art.y + p.art.h),
    `${name}: persona ayakları sanatın zemininde`,
  );
  // danışma: dokunma alanı ≥ 44, ekranda, sıralara/CTA'ya binmez
  const d = p.deskTap;
  ok(
    d.w >= 44 - 1e-6 && d.h >= 44 - 1e-6 && d.x >= -0.5 && (d.x + d.w) * p.s <= p.vw + 0.5,
    `${name}: danışma dokunma alanı ${d.w}×${d.h} ekranda`,
  );
  ok(!p.lanes.some((l) => cut(l, d)) && !cut(d, p.cta), `${name}: danışma sıralara/CTA'ya binmez`);
  ok(p.hint.text === 'Dokunun. Bugün sıra yok.', `${name}: danışma ipucu satırı (${p.hint.text})`);
  return p;
}
const DESK = JSON.parse(readFileSync(path.join(gameDir, 'src/data/lobby-desk.json'), 'utf8'));
const lineOf = (id) => DESK.items.find((i) => i.id === id).line;
const probeOf = (pg) =>
  pg.evaluate(() => ({ ...window.__ofis.scene.getScene('Modes').probe, s: window.__layout.current.s }));
/**
 * Oyunun gözlenebilir durumu (sayfada çalışan `fn`, `arg` ile) doğru olana dek bekle. Bütçe DUVAR SAATİYLE DEĞİL OYUN
 * KARESİYLE ölçülür. Kök neden (T19): panel gecikmeleri (`ITEM_MS` 700 ms) sahne zamanlayıcısıdır ve Phaser'ın
 * `TimeStep.smoothDelta`'sı ilk `panicMax` (120) karede kare başına delta'yı hedefe (16,7 ms) kıstırır; zamanlayıcı
 * kare sayar. Yükte kare 170 ms sürünce 700 ms'lik gecikme ~7 sn gerçek zaman oldu, 5 sn'lik duvar saati bekleme
 * kırmızı verdi (loop._coolDown=0 ile aynı yükte 0,8 sn). Gecikme hep ~42 kare (700/16,7); bütçe 4× pay ile 180 kare.
 * Duvar saati yalnız donma bekçisi: kare hiç ilerlemezse 120 sn sonra bırakır. Başarısızlıkta nedeni yazar.
 */
const FRAME_BUDGET = 180;
const waited = async (pg, fn, arg, what) => {
  await pg.evaluate(() => (window.__wf0 = window.__ofis.loop.frame));
  const v = await pg
    .waitForFunction(fn, arg, { polling: 'raf', timeout: 120000 })
    .then((h) => h.jsonValue())
    .catch(() => 'donma');
  if (v !== 'ok')
    console.log(`     (${what}: ${v === 'donma' ? 'kare ilerlemedi' : `${FRAME_BUDGET} karede gelmedi`})`);
  return v === 'ok';
};
/** danışma paneli durumu `open` olana dek bekle (kare bütçesi) */
const waitDesk = (pg, open) =>
  waited(
    pg,
    ([o, n]) =>
      window.__ofis.scene.getScene('Modes').probe.desk.open === o
        ? 'ok'
        : window.__ofis.loop.frame - window.__wf0 > n && 'kare',
    [open, FRAME_BUDGET],
    `danışma ${open}`,
  );
/** Ayarlar paneli (modal) açılana ya da kapanana dek bekle: `up` true → danışma kapalı + modal > 0, false → modal 0 */
const waitSettings = (pg, up) =>
  waited(
    pg,
    ([up, n]) => {
      const M = window.__ofis.scene.getScene('Modes'),
        m = M.data.get('modal') ?? 0;
      return (up ? M.probe.desk.open === null && m > 0 : m === 0)
        ? 'ok'
        : window.__ofis.loop.frame - window.__wf0 > n && 'kare';
    },
    [up, FRAME_BUDGET],
    `ayarlar ${up ? 'açık' : 'kapalı'}`,
  );
/** ekran görüntüsü öncesi: sahne n kare ilerlesin (sabit süre yok) */
const settle = async (pg, n = 18) => {
  const f = await pg.evaluate(() => window.__ofis.loop.frame);
  await pg
    .waitForFunction((to) => window.__ofis.loop.frame >= to, f + n, { polling: 'raf', timeout: 120000 })
    .catch(() => null);
};
/** ipucu balonu görünene dek bekle (ilk gösterim açılıştan ~2,5 sn sonra) */
const waitHint = (pg) =>
  pg
    .waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.hint.on, null, { timeout: 8000 })
    .then(() => true)
    .catch(() => false);
const mid = (r, s) => ({ x: (r.x + r.w / 2) * s, y: (r.y + r.h / 2) * s });
const saved = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')));

// --- PC 960×540: klavye ---
{
  const { ctx, pg, active, isOn } = await open('pc', PC, ''); // F5F: varsayılan = açık
  ok(await isOn('Modes'), 'pc: eski oyuncu açılışta mod ekranına düşer');
  const sv = await saved(pg);
  ok(sv.day === 1 && sv.gold === 420 && sv.runs === 1, `pc: ilerleme korunur (gün ${sv.day}, ₺${sv.gold})`);
  const p = await fit('pc', pg);
  ok(p.focus === 'survivor' && p.sel === 'survivor', `pc: odak son mod (${p.focus})`);
  ok(p.personas.survivor === 'ibo', `pc: Survivor şeridinde son persona (${p.personas.survivor})`);
  ok(p.ctaText === 'BAŞLA', `pc: CTA ${p.ctaText}`);
  ok(p.redraws >= 1, `pc: sanat çizildi (${p.redraws})`);
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'f5a-pc-modes.png') });
  // T18: tuşlar aynı karede gelirse Phaser 4.2.1 önceki olayları yeniden oynatıyordu (→ iki sıra atlama, Enter'dan önce
  // → tekrarı). Yavaş makinede Playwright'ın ←, →, Enter basışları aynı kareye düşünce testi ara sıra kırdı. Burada
  // dört olay TEK görevde (kare araya giremez) gönderilir: her fiziksel olay sahneye tam bir kez ulaşmalı. Süre yok.
  const burst = await pg.evaluate(() => {
    const M = window.__ofis.scene.getScene('Modes');
    const got = [];
    const on = (e) => got.push(`${e.type}:${e.key}`);
    M.input.keyboard.on('keydown', on);
    M.input.keyboard.on('keyup', on);
    const f0 = window.__ofis.loop.frame;
    const ev = (type, key, keyCode) => window.dispatchEvent(new KeyboardEvent(type, { key, keyCode }));
    ev('keydown', 'ArrowLeft', 37);
    ev('keyup', 'ArrowLeft', 37);
    ev('keydown', 'ArrowRight', 39);
    ev('keyup', 'ArrowRight', 39);
    M.input.keyboard.off('keydown', on);
    M.input.keyboard.off('keyup', on);
    return { got, sameFrame: window.__ofis.loop.frame === f0, sel: M.probe.sel };
  });
  ok(burst.sameFrame, 'pc: ←/→ olayları tek karede gönderildi');
  ok(
    burst.got.join(' ') === 'keydown:ArrowLeft keyup:ArrowLeft keydown:ArrowRight keyup:ArrowRight',
    `pc: aynı karedeki tuş olayları sahneye tam bir kez ulaşır (${burst.got.join(' ')})`,
  );
  ok(burst.sel === 'survivor', `pc: ← sonra → aynı karede: Survivor'da kalır, ek adım yok (${burst.sel})`);
  await pg.keyboard.press('ArrowLeft');
  await pg
    .waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.sel === 'story', null, {
      timeout: 10000,
    })
    .catch(() => null);
  const ps = await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe);
  ok(
    ps.cast.story === 'pinar' && ps.cast.survivor === 'ibo' && ps.cast.overtime.startsWith('lobby_crowd_'),
    `pc: Hikâye seçiliyken persona Survivor sırasında, Fazla Mesai'de figüran (${Object.values(ps.cast).join(', ')})`,
  );
  ok(ps.sel === 'story', `pc: ← şeridi değiştirir (${ps.sel})`);
  // Hikâye takvimi hiç başlamadı: BAŞLA + ilk gün (arayüz etiketi)
  ok(/^BAŞLA · Hafta 1 · Pazartesi$/.test(ps.ctaText), `pc: Hikâye CTA'sı gün bilgisi taşır (${ps.ctaText})`);
  ok(ps.panelText[0] === 'Ice Latte Pınar', 'pc: kart Hikâye');
  await pg.keyboard.press('ArrowLeft'); // kenarda kalır
  await pg.keyboard.press('ArrowRight');
  // T34: sabit 120 ms makine yüklüyken yetmiyordu (tuş olayı bir sonraki karede işlenir)
  await pg
    .waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.sel === 'survivor', null, {
      timeout: 5000,
    })
    .catch(() => null);
  ok(
    (await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe.sel)) === 'survivor',
    'pc: → geri Survivor (kenarda sarmaz)',
  );
  await pg.keyboard.press('Enter');
  await active('Title');
  ok(
    await pg.evaluate(() => window.__ofis.scene.getScene('Title').sys.settings.data?.mode === 'survivor'),
    'pc: klavye Survivor → Personel Dosyası',
  );
  await pg.waitForTimeout(500);
  ok(!!(await textAt(pg, 'Title', 'MESAİYE BAŞLA')), 'pc: Survivor başlat düğmesi');
  ok(!(await textAt(pg, 'Title', 'Fazla Mesai')), 'pc: seçici yalnız Kısa/Tam (Fazla Mesai segmenti yok)');
  ok(!!(await textAt(pg, 'Title', '‹ Modlar')), 'pc: "‹ Modlar" geri düğmesi');
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'f5a-pc-title.png') });
  await pg.keyboard.press('Escape');
  await active('Modes');
  ok(true, 'pc: Esc → mod ekranı');
  // fare: şeride tıklamak yalnız seçer (oyuna geçmez); dişli ayarları açar
  await pg.waitForTimeout(400);
  const q = await pg.evaluate(() => ({
    ...window.__ofis.scene.getScene('Modes').probe,
    s: window.__layout.current.s,
  }));
  // 2026-12-18: lobide iki sıra (Hikâye, Survivor); Fazla Mesai 18:00 "Kal?" uzantısı
  ok(
    q.lanes.map((l) => l.mode).join() === 'story,survivor',
    `pc: lobide iki sıra, Fazla Mesai yok (${q.lanes.map((l) => l.mode)})`,
  );
  const ot = q.lanes.find((l) => l.mode === 'survivor');
  await pg.mouse.click((ot.x + ot.w / 2) * q.s, (ot.y + ot.h / 2) * q.s);
  await pg.waitForTimeout(300);
  const qo = await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe);
  ok(
    qo.sel === 'survivor' &&
      qo.ctaText === 'BAŞLA' &&
      (await pg.evaluate(() => window.__ofis.scene.isActive('Modes'))),
    `pc: şerit tıklaması seçer, başlatmaz (${qo.sel})`,
  );
  await pg.mouse.click((q.gear.x + q.gear.w / 2) * q.s, (q.gear.y + q.gear.h / 2) * q.s);
  await pg.waitForTimeout(400);
  ok(!!(await textAt(pg, 'Modes', 'Ayarlar')), 'pc: dişli ayarları açar');
  // T14 Eve dön (eski ÇIKIŞ): tarayıcı betikle açılmamış pencereyi kapatmaz → veda kartı; Esc kartı kapatır, lobide kalınır
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(300);
  await pg.mouse.click((q.quit.x + q.quit.w / 2) * q.s, (q.quit.y + q.quit.h / 2) * q.s);
  await pg.waitForTimeout(400);
  const qq = await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe);
  ok(qq.farewell && qq.quitResult === 'farewell', `pc: Eve dön → veda kartı (${qq.quitResult})`);
  ok(!!(await textAt(pg, 'Modes', 'Mesai bitti.\nYarın 09:00.')), 'pc: veda kartı onaylı satırı');
  await pg.keyboard.press('Escape');
  await pg
    .waitForFunction(() => !window.__ofis.scene.getScene('Modes').probe.farewell, null, { timeout: 5000 })
    .catch(() => null);
  ok(
    !(await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe.farewell)) &&
      (await pg.evaluate(() => window.__ofis.scene.isActive('Modes'))),
    'pc: Esc veda kartını kapatır, lobide kalınır',
  );
  await ctx.close();
}

// --- T15c PC 960×540: A/D sıra seçimi, BAŞLA kanadı, danışma (H), El Kitabı, Hakkımızda; overlay açıkken dünya donuk ---
{
  const { ctx, pg, active } = await open('pc-desk', PC, '');
  await pg.waitForTimeout(400);
  await pg.keyboard.press('a');
  await pg
    .waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.sel === 'story', null, {
      timeout: 5000,
    })
    .catch(() => null);
  ok((await probeOf(pg)).sel === 'story', 'pc: A sırayı sola alır');
  await pg.keyboard.press('d');
  await pg.keyboard.press('d'); // son sıradan öteye geçmez
  await pg
    .waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.sel === 'survivor', null, {
      timeout: 5000,
    })
    .catch(() => null);
  ok((await probeOf(pg)).sel === 'survivor', 'pc: D sırayı sağa alır (son sıra Survivor)');
  {
    const c = (await probeOf(pg)).cast;
    ok(
      c.survivor === 'ibo' && c.story === 'pinar',
      `pc: Survivor seçiliyken persona Survivor sırasında, Hikâye'de Pınar (${Object.values(c).join(', ')})`,
    );
  }
  // danışma: H
  await pg.keyboard.press('h');
  ok(await waitDesk(pg, 'desk'), 'pc: H danışma menüsünü açar');
  let q = await probeOf(pg);
  ok(DESK.greet.includes(q.desk.line), `pc: Açık Rıza selamı onaylı havuzdan (${q.desk.line})`);
  ok(
    q.desk.items.map((i) => i.id).join() === 'settings,record,handbook,about' &&
      q.desk.items.every((i) => i.w >= 44 && i.h >= 44),
    'pc: dört öğe, hepsi ≥ 44',
  );
  const t1 = q.t;
  await pg.waitForTimeout(500);
  q = await probeOf(pg);
  ok(q.t === t1 && !q.hint.on, `pc: danışma açıkken lobi donuk (t ${t1} → ${q.t}), ipucu gizli`);
  await pg.keyboard.press('a');
  await pg.waitForTimeout(200);
  ok((await probeOf(pg)).sel === 'survivor', 'pc: panel açıkken A sırayı değiştirmez');
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'live-desk-pc.png') });
  // El Kitabı: öğe satırı balonda, sonra panel
  const hb = q.desk.items.find((i) => i.id === 'handbook');
  await pg.mouse.click(mid(hb, q.s).x, mid(hb, q.s).y);
  await pg.waitForTimeout(150);
  ok((await probeOf(pg)).desk.line === lineOf('handbook'), 'pc: El Kitabı satırı balonda');
  ok(await waitDesk(pg, 'handbook'), 'pc: El Kitabı açılır');
  q = await probeOf(pg);
  ok(DESK.handbook.intro.includes(q.desk.intro), `pc: El Kitabı girişi onaylı (${q.desk.intro})`);
  ok(q.desk.tab === 'staff' && q.desk.rows.length >= 2, `pc: Personel sekmesi (${q.desk.rows.length} satır)`);
  ok(
    !q.desk.rows.includes('???') && q.desk.rows.includes('Lodos Erhan'),
    'pc: bütün personalar açık, adları yazılı (Cenk 2026-12-24)',
  );
  const en = q.desk.tabs.find((t) => t.id === 'enemies');
  await pg.mouse.click(mid(en, q.s).x, mid(en, q.s).y);
  await pg.waitForTimeout(250);
  q = await probeOf(pg);
  ok(
    q.desk.tab === 'enemies' && q.desk.rows.length > 0,
    `pc: Düşmanlar sekmesi (${q.desk.rows.length} satır)`,
  );
  await pg.keyboard.press('ArrowDown'); // kaydırma; odak gezinmesine düşmez
  await pg.keyboard.press('Escape');
  ok(await waitDesk(pg, 'desk'), 'pc: Esc El Kitabı → danışma menüsü');
  q = await probeOf(pg);
  await pg.waitForTimeout(250); // danışma yeniden açıldı; öğeler yerleşsin (yavaş makinede tıklama boşa düşmesin)
  q = await probeOf(pg);
  const ab = q.desk.items.find((i) => i.id === 'about');
  await pg.mouse.click(mid(ab, q.s).x, mid(ab, q.s).y);
  ok(await waitDesk(pg, 'about'), 'pc: Hakkımızda açılır');
  q = await probeOf(pg);
  ok(
    ['Krediler', 'Gizlilik', 'Destek'].every((h) => q.desk.about.includes(h)) &&
      q.desk.about.includes('OF!İŞ ekibi'),
    `pc: Hakkımızda bölümleri (${q.desk.about.slice(0, 4).join(' · ')})`,
  );
  await pg.keyboard.press('Escape');
  ok(await waitDesk(pg, 'desk'), 'pc: Esc Hakkımızda → danışma menüsü');
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(150);
  ok(DESK.close.includes((await probeOf(pg)).desk.line), 'pc: kapanışta onaylı kapanış satırı');
  ok(await waitDesk(pg, null), 'pc: danışma kapanır');
  await pg.waitForTimeout(300);
  ok((await probeOf(pg)).t > q.t, 'pc: kapanınca lobi yeniden akar');
  // BAŞLA: seçili kanat açık çizilir, sonra mevcut akış (Survivor → Personel Dosyası)
  await pg.keyboard.press('Enter');
  await pg.waitForTimeout(60);
  ok((await probeOf(pg)).opening === true, 'pc: BAŞLA → kanat açık (opening)');
  await active('Title');
  ok(
    await pg.evaluate(() => window.__ofis.scene.getScene('Title').sys.settings.data?.mode === 'survivor'),
    'pc: kanattan sonra Survivor → Personel Dosyası',
  );
  await ctx.close();
}

// --- T15c kareler + ortalama: PC 1280×800 (Hikâye ve Survivor seçili), Android 412×915 ---
{
  const vp = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
  const { ctx, pg } = await open('pc-1280', vp, '');
  await fit('pc 1280×800', pg);
  await waitHint(pg);
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'live-survivor-pc.png') });
  await pg.keyboard.press('ArrowLeft');
  await pg
    .waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.sel === 'story', null, {
      timeout: 5000,
    })
    .catch(() => null);
  await pg.waitForTimeout(1200); // gökyüzü geçişi
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'live-pc.png') });
  await ctx.close();
}
for (const [name, vp] of [
  ['android 412×915', { ...PHONE, viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625 }],
  ['android 412×892', { ...PHONE, viewport: { width: 412, height: 892 }, deviceScaleFactor: 2.625 }],
]) {
  const { ctx, pg } = await open(name, vp, '&modes');
  await fit(name, pg);
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `live-${name.replace(/[ ×]/g, '-')}.png`) });
  await ctx.close();
}

// --- F5N: küçük telefon 375×667: panel metni ve uzun çip ("2 haftalık deneme") panelin içinde ---
{
  const { ctx, pg, isOn } = await open('se', { ...PHONE, viewport: { width: 375, height: 667 } }, '&modes');
  ok(await isOn('Modes'), 'SE: açılış mod ekranı');
  await fit('SE 375×667', pg);
  await waitHint(pg);
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'live-se.png') });
  await ctx.close();
}

// --- en dar telefon 320×568 (iPhone SE 1): plaka yazıları kendi plakasında; kart metni kartın içinde (T17: kart içeriğe
// göre boylanır, sığmazsa sahne yukarı kayar). Üç modda da denetlenir (kart üçünün en uzununa göre) ---
{
  const { ctx, pg } = await open(
    'se1',
    { ...PHONE, viewport: { width: 320, height: 568 }, deviceScaleFactor: 2 },
    '&modes',
  );
  for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight']) {
    await pg.keyboard.press(key);
    await pg.waitForTimeout(120);
    const q = await fit(`SE1 320×568 (${(await probeOf(pg)).sel})`, pg);
    ok(q.panel.y >= Math.max(...q.feet.map((f) => f.y)), `SE1 320×568: kart ayakların altında`);
  }
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'live-se1-320.png') });
  await ctx.close();
}

// --- T15c telefon 402×874: dokunarak sıra seçimi + danışma, El Kitabı, Hakkımızda, Sicil (Geri lobiye) ---
{
  const { ctx, pg, active } = await open('phone-desk', PHONE, '&modes');
  const tap = (p) => pg.touchscreen.tap(p.x, p.y);
  let q = await probeOf(pg);
  await tap(
    mid(
      q.lanes.find((l) => l.mode === 'story'),
      q.s,
    ),
  );
  ok(
    await waited(
      pg,
      ([n]) =>
        window.__ofis.scene.getScene('Modes').probe.sel === 'story'
          ? 'ok'
          : window.__ofis.loop.frame - window.__wf0 > n && 'kare',
      [FRAME_BUDGET],
      'sıra seçimi',
    ),
    'telefon: sıraya dokunuş seçer',
  );
  if (SHOTS) {
    await waitHint(pg);
    await pg.screenshot({ path: path.join(SHOTS, 'live-phone.png') });
  }
  q = await probeOf(pg);
  await tap(mid(q.deskTap, q.s));
  ok(await waitDesk(pg, 'desk'), 'telefon: danışmaya dokunuş menüyü açar');
  q = await probeOf(pg);
  const inV = (r) => r.x >= 0 && r.y >= 0 && (r.x + r.w) * q.s <= 402.5 && (r.y + r.h) * q.s <= 874.5;
  ok(q.desk.items.every(inV) && inV(q.desk.close) && inV(q.desk.panel), 'telefon: danışma paneli ekranda');
  if (SHOTS) {
    await settle(pg);
    await pg.screenshot({ path: path.join(SHOTS, 'live-desk-phone.png') });
  }
  await tap(
    mid(
      q.desk.items.find((i) => i.id === 'handbook'),
      q.s,
    ),
  );
  ok(await waitDesk(pg, 'handbook'), 'telefon: El Kitabı açılır');
  q = await probeOf(pg);
  ok(
    q.desk.tabs.every((t) => t.h >= 44 && inV(t)) && inV(q.desk.close),
    'telefon: El Kitabı sekmeleri ≥ 44, ekranda',
  );
  if (SHOTS) {
    await settle(pg);
    await pg.screenshot({ path: path.join(SHOTS, 'live-handbook-phone.png') });
  }
  await tap(mid(q.desk.close, q.s));
  ok(await waitDesk(pg, 'desk'), 'telefon: Kapat El Kitabı → danışma');
  q = await probeOf(pg);
  await tap(
    mid(
      q.desk.items.find((i) => i.id === 'about'),
      q.s,
    ),
  );
  ok(await waitDesk(pg, 'about'), 'telefon: Hakkımızda açılır');
  if (SHOTS) {
    await settle(pg);
    await pg.screenshot({ path: path.join(SHOTS, 'live-about-phone.png') });
  }
  q = await probeOf(pg);
  await tap(mid(q.desk.close, q.s));
  ok(await waitDesk(pg, 'desk'), 'telefon: Kapat Hakkımızda → danışma');
  // Ayarlar: mevcut ayarlar paneli
  q = await probeOf(pg);
  await tap(
    mid(
      q.desk.items.find((i) => i.id === 'settings'),
      q.s,
    ),
  );
  ok(await waitSettings(pg, true), 'telefon: Ayarlar öğesi ayarlar panelini açar');
  await pg.keyboard.press('Escape');
  ok(await waitSettings(pg, false), 'telefon: Esc ayarlar panelini kapatır');
  // Sicil: danışmadan açılır, Geri lobiye döner
  q = await probeOf(pg);
  await tap(mid(q.deskTap, q.s));
  ok(await waitDesk(pg, 'desk'), 'telefon: danışma yeniden açılır');
  q = await probeOf(pg);
  await tap(
    mid(
      q.desk.items.find((i) => i.id === 'record'),
      q.s,
    ),
  );
  await active('Sicil');
  ok(true, 'telefon: Sicil öğesi Sicil Dosyası’nı açar');
  // Esc dinleyicisi sahne kurulurken bağlanır (ui/back-button.ts onBack): sabit süre yerine dinleyiciyi bekle
  await pg.waitForFunction(
    () => window.__ofis.scene.getScene('Sicil').input.keyboard?.listenerCount('keydown') > 0,
    null,
    { polling: 'raf', timeout: 120000 },
  );
  await pg.keyboard.press('Escape');
  await active('Modes');
  ok((await pg.evaluate(() => window.__flow.state)) === 'menu', 'telefon: Sicil Geri → lobi');
  await ctx.close();
}

// --- telefon 402×874: dokunma ---
{
  const { ctx, pg, active, isOn } = await open('phone', PHONE, '&modes');
  const tap = (p) => pg.touchscreen.tap(p.x, p.y);
  // koşul bekleme: düğme kısa bir süre "armed" değil (tutanak 450 ms sahne saati; yükte gerçek saatten geç dolar),
  // ilk dokunuş yutulursa sabit 20 sn beklemek yerine yerini yeniden oku ve hedef sahne açılana kadar tekrar dokun
  const tapUntil = async (scene, label, until, tries = 6) => {
    for (let i = 0; i < tries; i++) {
      const p = await textAt(pg, scene, label);
      if (p) await tap(p);
      const got = await pg
        .waitForFunction((k) => window.__ofis?.scene.isActive(k), until, { timeout: 3000 })
        .then(() => true)
        .catch(() => false);
      if (got) return;
    }
    throw new Error(`"${label}" (${scene}) dokunuşu ${until} açmadı`);
  };
  // T33d: şeride dokun (seçer), sonra CTA (başlatır)
  const card = async (mode) => {
    const p = await pg.evaluate(() => ({
      ...window.__ofis.scene.getScene('Modes').probe,
      s: window.__layout.current.s,
    }));
    const c = p.lanes.find((q) => q.mode === mode);
    await tap({ x: (c.x + c.w / 2) * p.s, y: (c.y + c.h / 2) * p.s });
    await pg.waitForFunction((m) => window.__ofis.scene.getScene('Modes').probe.sel === m, mode, {
      timeout: 10000,
    });
    return { x: (p.cta.x + p.cta.w / 2) * p.s, y: (p.cta.y + p.cta.h / 2) * p.s };
  };
  ok(await isOn('Modes'), 'telefon: açılış mod ekranı');
  const pq = await fit('telefon', pg);
  // T14 Eve dön (dokunma): veda kartı + kayıt diske; karta dokunuş lobiye döner
  await pg.evaluate(() => localStorage.removeItem('of_save_phaser_v1'));
  await tap({ x: (pq.quit.x + pq.quit.w / 2) * pq.s, y: (pq.quit.y + pq.quit.h / 2) * pq.s });
  await pg
    .waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.farewell, null, { timeout: 5000 })
    .catch(() => null);
  ok(
    await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe.farewell),
    'telefon: Eve dön dokunuşu → veda kartı',
  );
  ok(!!(await saved(pg))?.gold, 'telefon: Eve dön önce kaydı diske yazar');
  await pg.waitForTimeout(400);
  await tap({ x: pq.vw / 2, y: pq.vh / 2 });
  await pg
    .waitForFunction(() => !window.__ofis.scene.getScene('Modes').probe.farewell, null, { timeout: 5000 })
    .catch(() => null);
  ok(
    !(await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe.farewell)) && (await isOn('Modes')),
    'telefon: veda kartına dokunuş lobiye döner',
  );
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'f5a-phone-modes.png') });
  // F5X: tempo seçimi yok (tek gün süresi)
  ok(!(await textAt(pg, 'Modes', 'Tam Mesai').catch(() => null)), 'telefon: mod ekranında tempo seçici yok');
  // Survivor → Personel Dosyası (FM girişi yok, 2026-12-18) → geri
  await tap(await card('survivor'));
  await active('Title');
  await pg.waitForTimeout(500);
  ok(
    !!(await textAt(pg, 'Title', 'MESAİYE BAŞLA')) && !(await textAt(pg, 'Title', 'FAZLA MESAİYE BAŞLA')),
    'telefon: Survivor → MESAİYE BAŞLA, Fazla Mesai düğmesi yok',
  );
  await tapUntil('Title', '‹ Modlar', 'Modes');
  ok(true, 'telefon: "‹ Modlar" → mod ekranı');
  await pg.waitForTimeout(400);
  // Hikâye → sabah (Pınar), Hikâye izi açık
  await tap(await card('story'));
  await pg.waitForFunction(() => window.__flow.state === 'prep', null, { timeout: 10000 });
  const st = await pg.evaluate(() => ({ story: window.__flow.story, tr: window.__flow.trace.join(' ') }));
  ok(st.story === true, 'telefon: Hikâye izi açık');
  ok(/menu:pickMode>prep start:HeroIntro/.test(st.tr), "telefon: Hikâye → kahraman cut-in'i (Pınar)");
  ok((await saved(pg)).prefs.mode === 'story', 'telefon: son mod kayıtta story');
  // F4H: sabah Hikâye takvimi üste (Pazartesi), Survivor'un Salı'sı park
  const sc = await saved(pg);
  ok(
    sc.day === 0 && sc.cal?.of === 'survivor' && sc.cal.day === 1,
    `telefon: Hikâye sabahı kendi takviminde (gün ${sc.day}; Survivor gün ${sc.cal?.day} park)`,
  );
  // gün mesaisi Hikâye modunda; kazanınca tutanak ocak (bayraksız)
  await pg.waitForTimeout(300);
  await pg.evaluate(() => {
    const k = window.__ofis.scene.getScenes(true)[0];
    k.scene.start('Game', { persona: 'pinar', seed: 7, manual: true });
  });
  await active('UI');
  const mode = await pg.evaluate(() => window.__ofis.scene.getScene('Game').cfg.mode);
  ok(mode === 'story', `telefon: mesai modu ${mode}`);
  await pg.evaluate(() => window.__ofis.scene.getScene('Game').endDay(true));
  // kazanç: Fazla Mesai teklifi ("Eve git") ve akşam ara sahnesi geçilir, tutanak "ÇAY OCAĞI" (hub.mjs ile aynı yol)
  // Tavan 60 sn gerçek süre (eskiden 80 × 300 ms = 24 sn): yük altında oyun saati yavaş, tutanak geç gelir
  let ready = false;
  const tReady = Date.now();
  for (let i = 0; Date.now() - tReady < 60000 && !ready; i++) {
    await pg.waitForTimeout(300);
    if (await textAt(pg, 'UI', 'ÇAY OCAĞI')) ready = true;
    else if (await isOn('Cut')) {
      const p =
        (await textAt(pg, 'Cut', 'Yarına')) ??
        (await textAt(pg, 'Cut', 'Geç ›')) ??
        (await textAt(pg, 'Cut', 'Devam'));
      if (p && i % 3 === 2) await tap(p);
    } else {
      const p = await textAt(pg, 'UI', 'Eve git');
      if (p && i % 3 === 2) await tap(p);
    }
  }
  ok(ready, 'telefon: Hikâye kazancı → tutanak "ÇAY OCAĞI" (ocak bayrağı yok)');
  await pg.waitForTimeout(800);
  await tapUntil('UI', 'ÇAY OCAĞI', 'Hub');
  await pg.waitForTimeout(900);
  const hub = await pg.evaluate(() => window.__ofis.scene.getScene('Hub').probe);
  ok(
    hub.objects.some((o) => o.act === 'clues' || o.act === 'visit' || o.act === 'bedo'),
    `telefon: Hikâye dilimi açık (${hub.objects.map((o) => o.id).join(', ')})`,
  );
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'f5a-phone-hub.png') });
  // Ana menü → mod ekranı, Hikâye izi kapanır
  await tapUntil('Hub', '‹ Ana menü', 'Modes'); // T31: sol üst ortak Geri düğmesi
  ok((await pg.evaluate(() => window.__flow.story)) === false, 'telefon: Ana menü → mod ekranı, iz kapalı');
  // F4H: menüde Survivor takvimi üstte ve yürümedi (Salı); Hikâye kazancı yalnız Hikâye takvimini ilerletti
  const se = await saved(pg);
  ok(
    se.day === 1 && se.cal?.of === 'story' && se.cal.day === 1,
    `telefon: Survivor gün ${se.day} (Salı, değişmedi), Hikâye gün ${se.cal?.day} park`,
  );
  await ctx.close();
}

await b.close();
server.kill();
for (const e of errs) console.log('ERR', e);
const bad = fails.length + errs.length;
console.log(bad ? `MODES FAIL ${fails.length} + ${errs.length} hata` : 'MODES OK');
process.exit(bad ? 1 : 0);
