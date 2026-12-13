#!/usr/bin/env node
// F5A mod menüsü headless testi. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// - Bayrak KAPALI (`?test&modes=0`; F5F'den beri veride açık): açılış bugünkü gibi Personel Dosyası; mod ekranı hiç açılmaz.
// - Bayrak AÇIK (varsayılan `?test` PC'de, `?test&modes` telefonda), ilerlemesi olan eski kayıt: açılış mod ekranı (ilerleme kayıtta aynı), kutular
//   ekranda ve ≥ 44 pt (telefon 402×874 DPR3 dokunma, PC 960×540 fare + klavye).
//   PC klavye: oklar + Enter → Survivor → Personel Dosyası (yalnız Kısa/Tam) → Esc → mod ekranı.
//   Telefon: Fazla Mesai → Personel Dosyası (FAZLA MESAİYE BAŞLA) → "‹ Modlar" → mod ekranı; Hikâye → sabah (Pınar),
//   gün mesaisi Hikâye modunda, kazanınca tutanak "ÇAY OCAĞI" (ocak bayrağı olmadan) → çay ocağı, Hikâye dilimi açık.
//   F4H: Hikâye kendi takviminde (Pazartesi'den); Ana menüde Survivor'un günü yürümemiş.
// Kareler: node game/tests/modes.mjs --shots <klasör> → f5a-phone-modes.png, f5a-pc-modes.png (+ Title, ocak).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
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
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5b-title-${name.split(' ').pop()}.png`) });
  await ctx.close();
}

/**
 * mod ekranı (T33d asansör holü) kutuları: şeritler, CTA ve dişli ekranda, ≥ 44 pt (CSS px / s = mantıksal; telefonda
 * s = 1 pt), birbirine binmez; panel metni/çipleri panelin içinde; aynı persona iki şeritte yok.
 */
async function fit(name, pg) {
  const p = await pg.evaluate(() => ({
    ...window.__ofis.scene.getScene('Modes').probe,
    s: window.__layout.current.s,
    vw: innerWidth,
    vh: innerHeight,
  }));
  const boxes = [...p.lanes, p.cta, p.gear, p.quit];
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
  ok(
    p.drawn.length > 0 && p.drawn.every(inP) && !cut(p.panel, p.cta),
    `${name}: panel metni panelde, CTA'ya binmez`,
  );
  const who = Object.values(p.personas);
  ok(new Set(who).size === 3, `${name}: üç şeritte üç ayrı persona (${who.join(', ')})`);
  ok(
    p.personas.story === 'pinar' && p.personas.overtime === 'timur',
    `${name}: Hikâye Pınar, Fazla Mesai Timur`,
  );
  return p;
}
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
  ok(
    p.ctaText === 'BAŞLA' && p.dim.story && p.dim.overtime && !p.dim.survivor,
    `pc: CTA ${p.ctaText}, diğerleri soluk`,
  );
  ok(p.redraws >= 1, `pc: sanat çizildi (${p.redraws})`);
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'f5a-pc-modes.png') });
  await pg.keyboard.press('ArrowLeft');
  await pg
    .waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.sel === 'story', null, {
      timeout: 10000,
    })
    .catch(() => null);
  const ps = await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe);
  ok(ps.sel === 'story', `pc: ← şeridi değiştirir (${ps.sel})`);
  // Hikâye takvimi hiç başlamadı: BAŞLA + ilk gün (arayüz etiketi)
  ok(/^BAŞLA · Hafta 1 · Pazartesi$/.test(ps.ctaText), `pc: Hikâye CTA'sı gün bilgisi taşır (${ps.ctaText})`);
  ok(ps.panelText[0] === 'Ice Latte Pınar' && !ps.dim.story && ps.dim.survivor, 'pc: panel ve vurgu Hikâye');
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
  const ot = q.lanes.find((l) => l.mode === 'overtime');
  await pg.mouse.click((ot.x + ot.w / 2) * q.s, (ot.y + ot.h / 2) * q.s);
  await pg.waitForTimeout(300);
  const qo = await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe);
  ok(
    qo.sel === 'overtime' &&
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

// --- F5N: küçük telefon 375×667: panel metni ve uzun çip ("2 haftalık deneme") panelin içinde ---
{
  const { ctx, pg, isOn } = await open('se', { ...PHONE, viewport: { width: 375, height: 667 } }, '&modes');
  ok(await isOn('Modes'), 'SE: açılış mod ekranı');
  await fit('SE 375×667', pg);
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'f5n-se-modes.png') });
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
  // Fazla Mesai → Personel Dosyası (Fazla Mesai başlat) → geri
  await tap(await card('overtime'));
  await active('Title');
  await pg.waitForTimeout(500);
  ok(!!(await textAt(pg, 'Title', 'FAZLA MESAİYE BAŞLA')), 'telefon: Fazla Mesai → FAZLA MESAİYE BAŞLA');
  if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'f5a-phone-title-ot.png') });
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
