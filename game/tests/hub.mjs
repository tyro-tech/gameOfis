#!/usr/bin/env node
// Çay ocağı F3A/F3C headless testi (ADR 0019 adım 3, §7). Önce: npm run game:build. Sessiz (?test, --mute-audio,
// of_mute=1).
// - Bayrak KAPALI (`?test&ocak=0`; F5F'den beri veride açık): tutanak birincil düğmesi bugünkü etiket → sabah "Geç ›" → Mesai Kartı "Mesaiye başla"
//   → mesai; ocak hiç açılmaz. Birincil dokunuş sayılır (taban).
// - Bayrak AÇIK (varsayılan `?test`): tutanak "ÇAY OCAĞI" → ocak (tek dokunuş) → Özlük → Kapat → ocak → Sicil → Geri → ocak
//   → Devam → KISA sabah (F3C: doğrudan Mesai Kartı) → "Mesaiye başla" → mesai. Birincil dokunuş ≤ taban (Özlük/Sicil
//   gezintisi isteğe bağlı, sayılmaz). Devam ≤ 10 sn'de açık, dokunma hedefleri ≥ 44 pt, Murat onaylı satır söyler.
//   F4I: Survivor'da (Pınar dahil) Hikâye dilimi yok: yalnız 4 ana nesne, ziyaretçi/pano/Bedo yok.
// Gerçek dokunuş (telefon: touchscreen) ve fare (PC) koordinatla verilir; sahne kancası `Hub.probe`.
// - Hikâye 1. hafta dilimi (F4B; F4I: Hikâye modunda, `?test&ocak&modes`, Pınar): Pzt→Cuma her gün kazan → ocak → Murat (gün satırı + cevap) →
//   ziyaretçi (takvim: Mahmut, Timur, Hale, Erhan, Serkan) → Devam → Mesai Kartı → mesai. Cuma kazancı sabit twist
//   `patron` → Cuma satırı + h1-cum; pano ipuçları birikir.
// - Hikâye 2. hafta + iki son (F4E): H2 Pzt→Per (Hüseyin, İbo, Mehmet, Nuri; Salı Murat yok → defter, h2-sal tekil;
//   Per Bedo h2-per) → Cuma final: İstifa kilitli + üç şart → Kal → normal son (kalem, son ekranı) → hafta sonu, tur 2.
//   Şartlar tamken (kayıt kancası) İstifa açık → gerçek son → mod menüsü; Hikâye takvimi H1 Pazartesi (F4I).
// Kareler: node game/tests/hub.mjs --shots <klasör> → f3c-*, f4b-*, f4e-*.png (telefon 402×874 DPR3, PC 1920×1080).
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
/** bayrak kapalı yolun birincil dokunuşu (tutanak → mesai), açık yol bununla kıyaslanır */
let baseTaps = null;
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const errs = [];
// eğitim ve prolog görülmüş, 2. gün (Salı): sabah kısa yol
// F4H: Hikâye ile Survivor ayrı takvim (schema 8): ikisi de Salı (F4I: bayraklı Survivor yolu Survivor takviminde)
const SAVE = {
  schema: 8,
  seenTut: true,
  seenProlog: true,
  day: 1,
  gold: 420,
  runs: 1,
  wins: 1,
  cal: { of: 'story', day: 1, tries: 0, next: null, lastTwist: null },
};
const b = await chromium.launch({ args: ['--mute-audio'] });

/** Sahnedeki metin nesnesinin CSS merkezi (mantıksal × arayüz ölçeği). */
const textAt = (pg, scene, label) =>
  pg.evaluate(
    ([scene, label]) => {
      const S = window.__ofis.scene.getScene(scene),
        s = window.__layout.current.s;
      const walk = (list) => {
        for (const o of list) {
          if (o.type === 'Text' && o.text === label && o.visible) return o;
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

async function run(name, vp, flag) {
  const ctx = await b.newContext(vp);
  const pg = await ctx.newPage();
  pg.setDefaultNavigationTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
  const touch = !!vp.hasTouch;
  const tap = async (p) => (touch ? pg.touchscreen.tap(p.x, p.y) : pg.mouse.click(p.x, p.y));
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 20000 });
  const wait = (ms) => pg.waitForTimeout(ms);
  /** metne dokun; konum oturana kadar bekle (giriş animasyonu), hedef sahne açılmazsa bir kez daha dokun */
  const tapText = async (scene, label, until) => {
    let p = null;
    for (let i = 0; i < 20; i++) {
      const q = await textAt(pg, scene, label);
      if (q && p && Math.abs(q.x - p.x) < 0.5 && Math.abs(q.y - p.y) < 0.5) break;
      p = q;
      await wait(100);
    }
    for (let i = 0; i < 2; i++) {
      await tap(p);
      const got = await pg
        .waitForFunction((k) => window.__ofis.scene.isActive(k), until, { timeout: 4000 })
        .then(() => true)
        .catch(() => false);
      if (got) return;
    }
    throw new Error(`${name}: "${label}" dokunuşu ${until} açmadı`);
  };
  const shot = (n) => SHOTS && pg.screenshot({ path: path.join(SHOTS, `f3c-${name}-${n}.png`) });
  /** birincil yol dokunuşu (tutanak → mesai); Özlük/Sicil/Murat gezintisi sayılmaz */
  let taps = 0;
  // `card`: Mesai Kartı `?test`'te kendini geçer; dokunuş sayımı için gösterilir (iki yolda da)
  // F5F: ocak varsayılan açık (açık yol = varsayılan, kapalı yol `ocak=0`); Survivor Personel Dosyası'ndan (`modes=0`)
  const url = `http://localhost:${PORT}/?test&card&modes=0${flag ? '' : '&ocak=0'}`;
  await pg.goto(url);
  await active('Title');
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await active('Title');
  // mesai (elle sürülür) → Fesih: tutanak
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
  );
  await active('UI');
  await pg.evaluate(() => window.__ofis.scene.getScene('Game').endDay(false));
  const label = flag ? 'ÇAY OCAĞI' : 'AYNI GÜN TEKRAR';
  await pg.waitForFunction((l) => {
    const U = window.__ofis.scene.getScene('UI');
    const walk = (list) => list.some((o) => (o.type === 'Text' && o.text === l) || (o.list && walk(o.list)));
    return walk(U.children.list);
  }, label);
  await wait(700); // tutanak düğme kilidi (450 ms)
  ok(true, `${name}: tutanak birincil "${label}"`);
  if (flag) await shot('tutanak');
  await tapText('UI', label, flag ? 'Hub' : 'Cut');
  taps++;

  if (!flag) {
    const tr = await pg.evaluate(() => window.__flow.trace.join(' '));
    ok(
      !tr.includes('Hub') && !(await pg.evaluate(() => window.__ofis.scene.isActive('Hub'))),
      `${name}: ocak açılmadı`,
    );
    ok(/result:next>prep/.test(tr), `${name}: tutanak → sabah (bugünkü yol)`);
    await wait(700); // ara sahne dokunuş kilidi
    await tapText('Cut', 'Geç ›', 'Agenda');
    taps++;
    await wait(700);
    await tapText('Agenda', 'Mesaiye başla', 'Game');
    taps++;
    baseTaps = taps;
    ok(taps === 3, `${name}: tutanak → mesai ${taps} dokunuş (taban)`);
    await ctx.close();
    return;
  }

  await active('Hub');
  const t0 = Date.now();
  await wait(800); // giriş + Murat'ın ilk sözü
  const pr = await pg.evaluate(() => {
    const H = window.__ofis.scene.getScene('Hub');
    return { ...H.probe, now: H.time.now, s: window.__layout.current.s, state: window.__flow.state };
  });
  ok(pr.state === 'hub', `${name}: akış durumu hub`);
  ok(Number.isInteger(pr.k) && pr.k >= 2, `${name}: sanat tam sayı ölçek ×${pr.k}`);
  // F4I: Survivor'da (Pınar da) Hikâye dilimi yok: yalnız 4 ana nesne; pano, gelen geçen, Bedo yok
  const ids = pr.objects.map((o) => o.id).join(', ');
  ok(pr.objects.length === 4, `${name}: 4 nesne, dilim yok (${ids})`);
  ok(
    pr.visitor === null && pr.clues.length === 0,
    `${name}: ziyaretçi ${pr.visitor}, pano ${pr.clues.length}`,
  );
  const minPt = Math.min(...pr.objects.flatMap((o) => [o.hit.w, o.hit.h]), pr.btn.h, pr.menu.h) * pr.s;
  ok(minPt >= 44, `${name}: en küçük dokunma hedefi ${minPt} CSS px ≥ 44`);
  ok(
    pr.armAt - pr.created <= 10000 && pr.now >= pr.armAt,
    `${name}: Devam ${pr.armAt - pr.created} ms'de açık (≤ 10 sn)`,
  );
  ok(typeof pr.line === 'string' && pr.line.length > 0, `${name}: Murat onaylı satır: "${pr.line}"`);
  ok(pr.label === 'AYNI GÜN TEKRAR', `${name}: Devam hedefi "${pr.label}"`);
  await shot('hub');
  const at = (id) => {
    const h = pr.objects.find((o) => o.id === id).hit;
    return { x: (h.x + h.w / 2) * pr.s, y: (h.y + h.h / 2) * pr.s };
  };
  // Özlük → Kapat → ocak
  await tap(at('ozluk'));
  await active('Shop');
  await wait(400);
  await shot('ozluk');
  await tapText('Shop', 'Kapat', 'Hub');
  ok(true, `${name}: Özlük → Kapat → ocak`);
  await wait(700);
  // Sicil → Geri → ocak
  await tap(at('sicil'));
  await active('Sicil');
  await wait(400);
  await tapText('Sicil', '‹ Geri', 'Hub');
  ok(true, `${name}: Sicil → Geri → ocak`);
  await wait(700);
  // Murat'a dokun: yeni söz (onaylı havuz) ya da aynı kutu
  await tap(at('murat'));
  await wait(300);
  await shot('murat');
  // Devam (birincil) → kısa sabah: doğrudan Mesai Kartı (F3C, ADR 0019 §7)
  const tDev = Date.now();
  await tap({ x: (pr.btn.x + pr.btn.w / 2) * pr.s, y: (pr.btn.y + pr.btn.h / 2) * pr.s });
  taps++;
  await active('Agenda');
  const tr = await pg.evaluate(() => window.__flow.trace.join(' '));
  ok(
    /hub:leaveHub>prep start:Agenda/.test(tr) &&
      !(await pg.evaluate(() => window.__ofis.scene.isActive('Cut'))),
    `${name}: Devam → gün başı kartı, sabah paneli yok (${Math.round((tDev - t0) / 100) / 10} sn ocakta)`,
  );
  await wait(700);
  await shot('card');
  await tapText('Agenda', 'Mesaiye başla', 'Game');
  taps++;
  ok(baseTaps !== null && taps <= baseTaps, `${name}: tutanak → mesai ${taps} dokunuş ≤ kapalı ${baseTaps}`);
  await wait(400);
  await shot('shift');
  ok(!/!>/.test(await pg.evaluate(() => window.__flow.trace.join(' '))), `${name}: geçersiz akış olayı yok`);
  await ctx.close();
}

/**
 * F4I: Hikâye dilimi yalnız Hikâye modunda. Mod menüsünden Hikâye seçilmiş oturum (`Flow.story`, `pickMode` ile aynı
 * bayrak; sabah ara sahnesi atlanır): elle sürülen gün mesaisi `story` modunda, sonraki günler yönetmenden aynı modda.
 */
const startStory = (pg) =>
  pg.evaluate(() => {
    window.__flow.story = true;
    window.__ofis.scene.getScene('Modes').scene.start('Game', { persona: 'pinar', seed: 7, manual: true });
  });

/** F4B: Pzt→Cuma tur (kazanç → ocak → Murat + ziyaretçi → Devam → Mesai Kartı). */
async function tour(name, vp) {
  const ctx = await b.newContext(vp);
  const pg = await ctx.newPage();
  pg.setDefaultNavigationTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
  const touch = !!vp.hasTouch;
  const tap = async (p) => (touch ? pg.touchscreen.tap(p.x, p.y) : pg.mouse.click(p.x, p.y));
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 20000 });
  const wait = (ms) => pg.waitForTimeout(ms);
  const probe = () =>
    pg.evaluate(() => {
      const H = window.__ofis.scene.getScene('Hub');
      return { ...H.probe, s: window.__layout.current.s };
    });
  const tapText = async (scene, label, until) => {
    let p = null;
    for (let i = 0; i < 20; i++) {
      const q = await textAt(pg, scene, label);
      if (q && p && Math.abs(q.x - p.x) < 0.5 && Math.abs(q.y - p.y) < 0.5) break;
      p = q;
      await wait(100);
    }
    for (let i = 0; i < 2; i++) {
      await tap(p);
      const got = await pg
        .waitForFunction((k) => window.__ofis.scene.isActive(k), until, { timeout: 4000 })
        .then(() => true)
        .catch(() => false);
      if (got) return;
    }
    throw new Error(`${name}: "${label}" dokunuşu ${until} açmadı`);
  };
  await pg.goto(`http://localhost:${PORT}/?test&card&ocak&modes`);
  await active('Modes');
  await pg.evaluate(
    (sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    },
    { seenTut: true, seenProlog: true, day: 0, gold: 0, runs: 0, wins: 0 },
  );
  await pg.reload();
  await active('Modes');
  await startStory(pg);
  const DAYS = ['pzt', 'sal', 'car', 'per', 'cum'],
    WHO = ['mahmut', 'timur', 'hale', 'erhan', 'serkan'];
  for (let d = 0; d < 5; d++) {
    await active('UI');
    await wait(300);
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').endDay(true));
    // kazanç: Fazla Mesai teklifi ("Eve git") ve akşam twist'i (ara sahne "Devam") geçilir, tutanak "ÇAY OCAĞI"
    let ready = false;
    for (let i = 0; i < 80 && !ready; i++) {
      await wait(300);
      if (await textAt(pg, 'UI', 'ÇAY OCAĞI')) ready = true;
      else if (await pg.evaluate(() => window.__ofis.scene.isActive('Cut'))) {
        // akşam yolu ara sahnesi: "Geç ›" ya da son panel "Yarına"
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
    ok(ready, `${name} ${DAYS[d]}: kazanç → tutanak "ÇAY OCAĞI"`);
    if (!ready) break;
    await wait(d === 4 ? 1500 : 700); // Cuma: hafta özeti girişi daha uzun
    const cay = await textAt(pg, 'UI', 'ÇAY OCAĞI');
    if (cay && cay.y > vp.viewport.height) {
      // bilinen: 1080p Cuma tutanağı (3 yeni hedef) birincil düğmeyi ekran altına iter; klavye yolu (Enter) dener
      console.log(`  ${name} ${DAYS[d]}: tutanak düğmesi ekran dışında (y ${Math.round(cay.y)}), Enter`);
      await pg.keyboard.press('Enter');
      await active('Hub');
    } else await tapText('UI', 'ÇAY OCAĞI', 'Hub');
    await wait(900);
    let pr = await probe();
    ok(pr.week === 1 && pr.day === d, `${name} ${DAYS[d]}: ocak günü H${pr.week} g${pr.day}`);
    ok(pr.visitor === WHO[d], `${name} ${DAYS[d]}: ziyaretçi ${pr.visitor}`);
    const at = (id) => {
      const h = pr.objects.find((o) => o.id === id).hit;
      return { x: (h.x + h.w / 2) * pr.s, y: (h.y + h.h / 2) * pr.s };
    };
    await tap(at('murat'));
    await wait(350);
    pr = await probe();
    const said = pr.said.at(-1) ?? '';
    const want = `hub.murat.talk.day.${[1, 2, 4, 5, 6][d]}`;
    ok(said === want, `${name} ${DAYS[d]}: Murat gün satırı ${said} (${pr.reply ? 'cevaplı' : 'cevapsız'})`);
    await tap(at('visitor'));
    await wait(350);
    pr = await probe();
    ok(
      pr.said.at(-1) === `hub.${WHO[d]}.visit.1` && pr.who === WHO[d] && !!pr.reply,
      `${name} ${DAYS[d]}: ${WHO[d]} ilk sahne + Pınar cevabı`,
    );
    const have = pr.clues.filter((c) => c.have).map((c) => c.id);
    const wantClues = { 0: [], 1: ['h1-sal'], 2: ['h1-sal', 'h1-car'], 3: ['h1-sal', 'h1-car', 'h1-per'] }[
      d
    ] ?? ['h1-sal', 'h1-car', 'h1-per', 'h1-cum'];
    ok(
      wantClues.every((c) => have.includes(c)),
      `${name} ${DAYS[d]}: pano ${have.join(',') || '(boş)'}`,
    );
    if (d === 4) ok(pr.label === 'HAFTA SONU', `${name} cum: Devam "${pr.label}"`);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f4b-${name}-${d + 1}-${DAYS[d]}.png`) });
    if (d === 4) break;
    await tap({ x: (pr.btn.x + pr.btn.w / 2) * pr.s, y: (pr.btn.y + pr.btn.h / 2) * pr.s });
    await active('Agenda');
    await wait(700);
    await tapText('Agenda', 'Mesaiye başla', 'Game');
  }
  ok(
    !/!>/.test(await pg.evaluate(() => window.__flow.trace.join(' '))),
    `${name}: tur boyunca geçersiz akış yok`,
  );
  await ctx.close();
}

/** F4E: kayıtla başlayan Hikâye oturumu (Pınar, F4I: Hikâye modu `?ocak&modes`); kazanç → tutanak ortak yardımcıları. */
async function storySession(name, vp, sv) {
  const ctx = await b.newContext(vp);
  const pg = await ctx.newPage();
  pg.setDefaultNavigationTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
  const touch = !!vp.hasTouch;
  const tap = async (p) => (touch ? pg.touchscreen.tap(p.x, p.y) : pg.mouse.click(p.x, p.y));
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 20000 });
  const wait = (ms) => pg.waitForTimeout(ms);
  const probe = () =>
    pg.evaluate(() => ({ ...window.__ofis.scene.getScene('Hub').probe, s: window.__layout.current.s }));
  const stable = async (scene, label) => {
    let p = null;
    for (let i = 0; i < 20; i++) {
      const q = await textAt(pg, scene, label);
      if (q && p && Math.abs(q.x - p.x) < 0.5 && Math.abs(q.y - p.y) < 0.5) return q;
      p = q;
      await wait(100);
    }
    return p;
  };
  const tapText = async (scene, label, until) => {
    const p = await stable(scene, label);
    if (!p) throw new Error(`${name}: "${label}" yok`);
    for (let i = 0; i < 2; i++) {
      await tap(p);
      const got = await pg
        .waitForFunction((k) => window.__ofis.scene.isActive(k), until, { timeout: 4000 })
        .then(() => true)
        .catch(() => false);
      if (got) return;
    }
    throw new Error(`${name}: "${label}" dokunuşu ${until} açmadı`);
  };
  /** kazan; akşam ara sahnesi ve Fazla Mesai teklifi geçilir; `label` tutanakta görünene kadar */
  const winTo = async (label) => {
    await active('UI');
    await wait(300);
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').endDay(true));
    for (let i = 0; i < 80; i++) {
      await wait(300);
      if (await textAt(pg, 'UI', label)) return true;
      if (await pg.evaluate(() => window.__ofis.scene.isActive('Cut'))) {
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
    return false;
  };
  const save = () => pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')));
  const shot = (n) => SHOTS && pg.screenshot({ path: path.join(SHOTS, `f4e-${name}-${n}.png`) });
  await pg.goto(`http://localhost:${PORT}/?test&card&ocak&modes`);
  await active('Modes');
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, sv);
  await pg.reload();
  await active('Modes');
  await startStory(pg);
  return { ctx, pg, tap, active, wait, probe, stable, tapText, winTo, save, shot };
}
const H1C = ['h1-pzt', 'h1-sal', 'h1-car', 'h1-per', 'h1-cum'];
const base0 = { seenTut: true, seenProlog: true, gold: 0 };
/** tutanakta adlı nesneler (Hikâye finali şart satırları, kilit) */
const named = (pg, prefix) =>
  pg.evaluate((prefix) => {
    const out = [];
    const walk = (list) => {
      for (const o of list) {
        if (o.name?.startsWith(prefix)) out.push(o.type === 'Text' ? `${o.name}=${o.text}` : o.name);
        if (o.list) walk(o.list);
      }
    };
    walk(window.__ofis.scene.getScene('UI').children.list);
    return out;
  }, prefix);
/** ara sahneyi panel panel ilerlet (düğme yazısına dokun) ta ki `meta` görünene kadar; görüneni döndür */
async function cutTo(S, metaText) {
  for (let i = 0; i < 16; i++) {
    await S.wait(800);
    if (await textAt(S.pg, 'Cut', metaText)) return true;
    const p = (await textAt(S.pg, 'Cut', 'Kalemi al')) ?? (await textAt(S.pg, 'Cut', 'Devam'));
    if (!p) return false;
    await S.tap(p);
  }
  return false;
}

/** F4E: Hikâye 2. hafta Pzt→Per ocak + Cuma finali (kilitli İstifa → Kal → normal son → hafta sonu). */
async function tour2(name, vp) {
  const S = await storySession(name, vp, { ...base0, day: 5, runs: 5, wins: 5, clues: H1C });
  const { pg, tap, probe, wait } = S;
  const DAYS = ['pzt', 'sal', 'car', 'per'],
    WHO = ['huseyin', 'ibo', 'mehmet', 'nuri'],
    MURAT = ['hub.murat.talk.day.7', 'hub.defter.talk.1', 'hub.murat.talk.day.9', 'hub.murat.talk.day.10'];
  for (let d = 0; d < 4; d++) {
    const ready = await S.winTo('ÇAY OCAĞI');
    ok(ready, `${name} H2 ${DAYS[d]}: kazanç → tutanak "ÇAY OCAĞI"`);
    if (!ready) break;
    await wait(700);
    await S.tapText('UI', 'ÇAY OCAĞI', 'Hub');
    await wait(900);
    let pr = await probe();
    ok(pr.week === 2 && pr.day === d, `${name} H2 ${DAYS[d]}: ocak günü H${pr.week} g${pr.day}`);
    ok(pr.visitor === WHO[d], `${name} H2 ${DAYS[d]}: ziyaretçi ${pr.visitor}`);
    ok(
      pr.away === (d === 1),
      `${name} H2 ${DAYS[d]}: Murat ${pr.away ? 'yok (otomat + defter)' : 'yerinde'}`,
    );
    const at = (id) => {
      const h = pr.objects.find((o) => o.id === id).hit;
      return { x: (h.x + h.w / 2) * pr.s, y: (h.y + h.h / 2) * pr.s };
    };
    await tap(at('murat'));
    await wait(350);
    pr = await probe();
    ok(pr.said.at(-1) === MURAT[d], `${name} H2 ${DAYS[d]}: tezgâh ${pr.said.at(-1)} (${pr.who})`);
    if (d === 1 && SHOTS) await S.shot('h2-sal-defter');
    await tap(at('visitor'));
    await wait(350);
    pr = await probe();
    ok(
      pr.said.at(-1) === `hub.${WHO[d]}.visit.1` && !!pr.reply,
      `${name} H2 ${DAYS[d]}: ${WHO[d]} ilk sahne`,
    );
    if (d === 3) {
      await tap(at('bedo'));
      await wait(350);
      pr = await probe();
      ok(pr.said.at(-1) === 'hub.bedo.idle.4', `${name} H2 per: Bedo köşesi ${pr.said.at(-1)}`);
    }
    const have = pr.clues.filter((c) => c.have).map((c) => c.id);
    ok(
      ['h2-pzt', 'h2-sal', 'h2-car', 'h2-per'].slice(0, d + 1).every((c) => have.includes(c)),
      `${name} H2 ${DAYS[d]}: pano ${have.join(',')}`,
    );
    if (d === 1) {
      const sv = await S.save();
      ok(sv.clues.filter((c) => c === 'h2-sal').length === 1, `${name} H2 sal: h2-sal iki kaynaktan tekil`);
      if (SHOTS) await S.shot('h2-sal');
    }
    await tap({ x: (pr.btn.x + pr.btn.w / 2) * pr.s, y: (pr.btn.y + pr.btn.h / 2) * pr.s });
    await S.active('Agenda');
    await wait(700);
    await S.tapText('Agenda', 'Mesaiye başla', 'Game');
  }
  // Cuma: final tutanağı (Kal + kilitli İstifa + üç şart)
  const fin = await S.winTo('KAL');
  ok(fin, `${name} H2 cum: final tutanağı "KAL"`);
  if (fin) {
    await wait(900);
    const rows = await named(pg, 'trueEnd');
    ok(
      !!(await textAt(pg, 'UI', 'İSTİFA ET · KİLİTLİ')) && rows.length === 4,
      `${name} H2 cum: İstifa kilitli, şartlar ${rows.slice(1).join(' | ')}`,
    );
    // F4F: Hikâye finalinde Survivor metni yok (hafta sonu gövdesi, twist'in yarını, R20 açılış satırı)
    const leak = await pg.evaluate(() => {
      const out = [];
      const walk = (list) => {
        for (const o of list) {
          if (o.type === 'Text' && /Haftayı bitirdin|Hafta sonu seni|Performans Notu/.test(o.text))
            out.push(o.text);
          if (o.name === 'gradeOpen') out.push('gradeOpen');
          if (o.list) walk(o.list);
        }
      };
      walk(window.__ofis.scene.getScene('UI').children.list);
      return out;
    });
    ok(!leak.length, `${name} H2 cum: Survivor gövdesi / R20 satırı yok ${leak.join(' | ')}`);
    await S.shot('locked');
    const lk = await S.stable('UI', 'İSTİFA ET · KİLİTLİ');
    await tap(lk);
    await wait(600);
    ok(
      !(await pg.evaluate(() => window.__ofis.scene.isActive('Cut'))),
      `${name} H2 cum: kilitliye dokunuş eylemsiz`,
    );
    await S.tapText('UI', 'KAL', 'Cut');
    await wait(900);
    ok(!!(await textAt(pg, 'Cut', 'Kalemi al')), `${name} normal son: ilk panel "Kalemi al"`);
    await wait(SHOTS ? 3000 : 0); // daktilo bitsin (kare)
    await S.shot('normal');
    const end = await cutTo(S, 'HİKÂYE 2. TUR AÇILDI');
    ok(end, `${name} normal son: son ekranı "HİKÂYE 2. TUR AÇILDI"`);
    await wait(SHOTS ? 3000 : 0);
    await S.shot('normal-end');
    await S.tapText('Cut', 'Devam', 'Shop');
    const sv = await S.save();
    // F4H: Hikâye sonu `story.done` (Survivor finali `finale` boş: R20 açılmaz), yeni tur Hikâye takviminde gün 0;
    // Survivor takvimi (oturum başındaki gün 5) park, Hikâye haftası onu yürütmedi
    ok(
      sv.story?.done === 'kal' &&
        !sv.finale &&
        sv.tour === 2 &&
        sv.day === 0 &&
        sv.cal?.of === 'survivor' &&
        sv.cal.day === 5,
      `${name} normal son → hafta sonu; kayıt tur ${sv.tour}, Hikâye gün ${sv.day}, son ${sv.story?.done}, Survivor finali ${sv.finale ?? 'yok'}, Survivor gün ${sv.cal?.day} (${sv.cal?.of})`,
    );
  }
  ok(
    !/!>/.test(await pg.evaluate(() => window.__flow.trace.join(' '))),
    `${name}: H2 boyunca geçersiz akış yok`,
  );
  await S.ctx.close();
}

/** F4E: şartlar tamken H2 Cuma → İstifa açık → gerçek son → menü. */
async function trueEnd(name, vp) {
  const S = await storySession(name, vp, {
    ...base0,
    day: 9,
    runs: 9,
    wins: 9,
    tour: 2,
    finale: 'kal',
    clues: [...H1C, 'h2-pzt', 'h2-sal', 'h2-car', 'h2-per'],
    rel: { mahmut: 3, timur: 3, hale: 3 },
  });
  const { pg, wait } = S;
  const fin = await S.winTo('İSTİFA ET');
  ok(fin, `${name} gerçek son: İstifa açık`);
  if (fin) {
    await wait(900);
    await S.shot('istifa-open');
    await S.tapText('UI', 'İSTİFA ET', 'Cut');
    await wait(900);
    ok(await cutTo(S, '18:01 · TÜM ŞİRKETE'), `${name} gerçek son: pano maili paneli`);
    await wait(SHOTS ? 3000 : 0);
    await S.shot('gercek');
    await S.tapText('Cut', 'Geç ›', 'Modes');
    const sv = await S.save();
    // F4H: gerçek son `story.done`; önceden görülmüş Survivor finali (`finale: 'kal'`) yerinde
    // F4I: Hikâye takvimi H1 Pazartesi (menüde park eder), Survivor takvimi (gün 9) üstte
    const sday = sv.cal?.of === 'story' ? sv.cal.day : sv.day;
    ok(
      sv.story?.done === 'istifa' && sv.finale === 'kal' && sv.tour === 2 && sday === 0 && sv.day === 9,
      `${name} gerçek son → menü; Hikâye sonu ${sv.story?.done}, Survivor finali ${sv.finale}, tur ${sv.tour}, Hikâye gün ${sday}, Survivor gün ${sv.day}`,
    );
  }
  ok(
    !/!>/.test(await pg.evaluate(() => window.__flow.trace.join(' '))),
    `${name}: gerçek son geçersiz akış yok`,
  );
  await S.ctx.close();
}

try {
  const phone = {
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  };
  const pc = { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 };
  await run('phone-off', phone, false);
  await run('phone', phone, true);
  await run('pc', pc, true);
  await tour('phone', phone);
  if (SHOTS) await tour('pc', pc);
  await tour2('phone', phone);
  await trueEnd('phone', phone);
  if (SHOTS) {
    await tour2('pc', pc);
    await trueEnd('pc', pc);
  }
  if (SHOTS) {
    // kazanç girişi (ERTESİ SABAH) ve hafta sonu: doğrudan sahne (kare)
    for (const [name, vp] of [
      ['phone', phone],
      ['pc', pc],
    ]) {
      const ctx = await b.newContext(vp);
      const pg = await ctx.newPage();
      pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
      await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
      await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
      await pg.evaluate(() => localStorage.setItem('of_mute', '1'));
      await pg.evaluate(() =>
        window.__ofis.scene
          .getScene('Title')
          .scene.start('Hub', { persona: 'pinar', weekEnd: true, win: true, mode: 'survivor' }),
      );
      await pg.waitForFunction(() => window.__ofis.scene.isActive('Hub'));
      await pg.waitForTimeout(900);
      await pg.screenshot({ path: path.join(SHOTS, `f3c-${name}-hub-weekend.png`) });
      await ctx.close();
    }
  }
} finally {
  await b.close();
  server.kill('SIGTERM');
}
ok(errs.length === 0, `sayfa hatası yok ${JSON.stringify(errs)}`);
console.log(fails.length ? `\n${fails.length} FAIL` : '\nHUB OK');
process.exit(fails.length ? 1 : 0);
