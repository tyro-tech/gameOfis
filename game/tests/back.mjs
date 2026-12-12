#!/usr/bin/env node
// T31 Geri düğmesi headless testi (docs/ux/back-button.md). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Her alt ekranda (Personel Dosyası, Özlük, Sicil, çay ocağı; çay ocağından Özlük/Sicil) sol üstte görünür "Geri"
// düğmesi: ekranda, sol üst köşede (güvenli alan + 12 / 8), ≥ 44 pt, her ekranda AYNI konumda; dokunma ve PC'de Esc
// bir önceki ekrana götürür. Mod ekranı kök: Geri yok. Ayarlar paneli "‹ Geri" ile kapanır (Esc de). Oyun içi mola:
// Esc molayı açar, yine Esc kapatır (davranış bozulmadı). Hafta sonu Özlük'ü zincir adımı: düğme yok, Esc yine çalışır.
// Görünümler: telefon 390×844 (DPR 2, dokunmatik) ve PC 1280×720. Kareler: node game/tests/back.mjs --shots <klasör>
// → t31-<ekran>-<görünüm>.png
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
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 1,
  gold: 420,
  runs: 3,
  wins: 1,
  prefs: { mode: 'survivor', persona: 'pinar' },
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const VIEWS = {
  telefon: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
  pc: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
};
const HUB = { persona: 'pinar', weekEnd: false, win: true };
let ref = null; // ilk ölçülen Geri kutusu (CSS px): hepsi aynı yerde olmalı

try {
  for (const [vn, vp] of Object.entries(VIEWS)) {
    const ctx = await b.newContext(vp);
    const pg = await ctx.newPage();
    pg.setDefaultNavigationTimeout(120000);
    pg.on('pageerror', (e) => errs.push(`${vn} PAGE ${e.message}`));
    pg.on('console', (m) => m.type() === 'error' && errs.push(`${vn} CONSOLE ${m.text()}`));
    await pg.goto(`http://localhost:${PORT}/?test&ocak&modes`);
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    const live = () => pg.evaluate(() => window.__ofis.scene.getScenes(true).map((s) => s.sys.settings.key));
    const on = (k) => pg.waitForFunction((k) => window.__ofis.scene.isActive(k), k, { timeout: 20000 });
    const send = (ev) =>
      pg.evaluate((ev) => window.__flow.send(window.__ofis.scene.getScenes(true)[0], ev), ev);
    await on('Modes');
    await pg.waitForTimeout(700);

    /** sahnedeki "backBtn" kutusu (CSS px) ve etiketi; yoksa null */
    const backOf = (scene) =>
      pg.evaluate((scene) => {
        const S = window.__ofis.scene.getScene(scene),
          s = window.__layout.current.s,
          find = (list) => {
            for (const o of list) {
              if (o.name === 'backBtn') return o;
              const f = o.list && find(o.list);
              if (f) return f;
            }
            return null;
          },
          c = find(S.children.list);
        if (!c) return null;
        const r = c.getBounds();
        return {
          x: r.x * s,
          y: r.y * s,
          w: r.width * s,
          h: r.height * s,
          vis: c.visible && c.alpha > 0,
          label: c.list.find((o) => o.type === 'Text')?.text,
          vw: innerWidth,
          s,
        };
      }, scene);
    const shot = async (n) => {
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `t31-${n}-${vn}.png`) });
    };
    /** Geri kutusu: görünür, ekranda, sol üstte, ≥ 44 pt, diğer ekranlarla aynı konumda */
    const checkBack = async (scene, name, label = '‹ Geri') => {
      const r = await backOf(scene);
      ok(!!r && r.vis, `${vn} ${name}: görünür Geri düğmesi var`);
      if (!r) return;
      ok(r.label === label, `${vn} ${name}: yazı "${label}" (${r.label})`);
      ok(
        r.h / r.s >= 44 && r.w / r.s >= 44,
        `${vn} ${name}: dokunma hedefi ${(r.w / r.s) | 0}×${(r.h / r.s) | 0} pt ≥ 44`,
      );
      ok(
        r.x >= 0 && r.y >= 0 && r.x < r.vw / 4 && r.y < 60 * r.s,
        `${vn} ${name}: sol üst köşede (${r.x | 0},${r.y | 0})`,
      );
      if (!ref) ref = { x: r.x, y: r.y, h: r.h };
      ok(
        Math.abs(r.x - ref.x) < 1 && Math.abs(r.y - ref.y) < 1 && Math.abs(r.h - ref.h) < 1,
        `${vn} ${name}: konum her ekranda aynı (${r.x | 0},${r.y | 0})`,
      );
    };
    /** dokunma ya da fare ile Geri'ye bas → hedef sahne */
    const tapBack = async (scene, target) => {
      const r = await backOf(scene),
        x = r.x + r.w / 2,
        y = r.y + r.h / 2;
      if (vp.hasTouch) await pg.touchscreen.tap(x, y);
      else await pg.mouse.click(x, y);
      await on(target);
    };
    const esc = async (target) => {
      await pg.keyboard.press('Escape');
      await on(target);
    };
    ref = null;

    // mod ekranı: kök, Geri yok
    ok(!(await backOf('Modes')), `${vn} mod ekranı: kök, Geri yok`);

    // Personel Dosyası ("‹ Modlar") → mod ekranı
    await send({ type: 'menu', mode: 'survivor' });
    await on('Title');
    await pg.waitForTimeout(700);
    await checkBack('Title', 'Personel Dosyası', '‹ Modlar');
    await shot('title');
    await tapBack('Title', 'Modes');
    ok(true, `${vn} Personel Dosyası: Modlar → mod ekranı`);
    await pg.waitForTimeout(500);
    await send({ type: 'menu', mode: 'survivor' });
    await on('Title');
    await pg.waitForTimeout(500);
    if (!vp.hasTouch) {
      await esc('Modes');
      ok(true, `${vn} Personel Dosyası: Esc → mod ekranı`);
    } else await tapBack('Title', 'Modes');

    // Özlük (menüden): Geri → mod ekranı / Personel Dosyası, Esc aynı
    await send({ type: 'menu', mode: 'survivor' });
    await on('Title');
    await pg.waitForTimeout(500);
    await send({ type: 'open', screen: 'shop', persona: 'pinar' });
    await on('Shop');
    await pg.waitForTimeout(600);
    await checkBack('Shop', 'Özlük');
    await shot('ozluk');
    await tapBack('Shop', 'Title');
    ok(true, `${vn} Özlük: Geri → önceki ekran`);
    await pg.waitForTimeout(500);
    await send({ type: 'open', screen: 'shop', persona: 'pinar' });
    await on('Shop');
    await pg.waitForTimeout(500);
    if (!vp.hasTouch) {
      await esc('Title');
      ok(true, `${vn} Özlük: Esc → önceki ekran`);
    } else await tapBack('Shop', 'Title');

    // Sicil (menüden)
    await pg.waitForTimeout(400);
    await send({ type: 'open', screen: 'record', persona: 'pinar' });
    await on('Sicil');
    await pg.waitForTimeout(600);
    await checkBack('Sicil', 'Sicil');
    await shot('sicil');
    await tapBack('Sicil', 'Title');
    ok(true, `${vn} Sicil: Geri → önceki ekran`);
    await pg.waitForTimeout(500);

    // çay ocağı: "‹ Ana menü" → ana menü; ocaktan Özlük / Sicil → Geri → ocak
    await send({ type: 'open', screen: 'shop', persona: 'pinar', hub: HUB });
    await on('Shop');
    await pg.waitForTimeout(600);
    await checkBack('Shop', 'ocaktan Özlük');
    await shot('ozluk-ocak');
    await tapBack('Shop', 'Hub');
    ok(true, `${vn} ocaktan Özlük: Geri → çay ocağı`);
    await pg.waitForTimeout(900);
    await checkBack('Hub', 'çay ocağı', '‹ Ana menü');
    await shot('ocak');
    await send({ type: 'open', screen: 'record', persona: 'pinar', hub: HUB });
    await on('Sicil');
    await pg.waitForTimeout(600);
    await checkBack('Sicil', 'ocaktan Sicil');
    await shot('sicil-ocak');
    if (!vp.hasTouch) await esc('Hub');
    else await tapBack('Sicil', 'Hub');
    ok(true, `${vn} ocaktan Sicil: Geri / Esc → çay ocağı`);
    await pg.waitForTimeout(900);
    if (!vp.hasTouch) {
      await esc('Modes');
      ok(true, `${vn} çay ocağı: Esc → ana menü`);
    } else {
      await tapBack('Hub', 'Modes');
      ok(true, `${vn} çay ocağı: Ana menü → mod ekranı`);
    }
    await pg.waitForTimeout(500);

    // hafta sonu Özlük: zincir adımı, düğme yok; Esc yine çıkar
    await send({ type: 'morning', persona: 'pinar' });
    await pg.waitForTimeout(300);
    await pg.evaluate(() => window.__ofis.scene.getScenes(true).forEach((s) => s.scene.stop()));
    await pg.evaluate(() => window.__ofis.scene.start('Shop', { weekend: true, persona: 'pinar' }));
    await on('Shop');
    await pg.waitForTimeout(500);
    ok(!(await backOf('Shop')), `${vn} hafta sonu Özlük: zincir adımı, Geri yok ("Pazartesi'ye dön" var)`);

    // Ayarlar paneli: "‹ Geri" ve Esc kapatır
    await pg.evaluate(() => {
      window.__ofis.scene.getScenes(true).forEach((s) => s.scene.stop());
      window.__ofis.scene.start('Modes');
    });
    await on('Modes');
    await pg.waitForTimeout(700);
    const settings = () =>
      pg.evaluate(() => {
        const S = window.__ofis.scene.getScene('Modes'),
          s = window.__layout.current.s;
        const walk = (list, acc = []) => {
          for (const o of list) {
            if (o.type === 'Text' && o.text === '‹ Geri' && o.visible) acc.push(o);
            if (o.list) walk(o.list, acc);
          }
          return acc;
        };
        const t = walk(S.children.list)[0];
        if (!t) return null;
        const r = t.getBounds();
        return { x: (r.x + r.width / 2) * s, y: (r.y + r.height / 2) * s };
      });
    const gear = await pg.evaluate(() => {
      const S = window.__ofis.scene.getScene('Modes'),
        s = window.__layout.current.s;
      const walk = (list) => {
        for (const o of list) {
          if (o.type === 'Text' && o.text === 'Ayarlar' && o.visible) return o;
          if (o.list) {
            const f = walk(o.list);
            if (f) return f;
          }
        }
        return null;
      };
      const t = walk(S.children.list),
        r = t.getBounds();
      return { x: (r.x + r.width / 2) * s, y: (r.y + r.height / 2) * s };
    });
    const press = (p) => (vp.hasTouch ? pg.touchscreen.tap(p.x, p.y) : pg.mouse.click(p.x, p.y));
    await press(gear);
    await pg.waitForTimeout(500);
    let g = await settings();
    ok(!!g, `${vn} Ayarlar: "‹ Geri" düğmesi görünür`);
    await shot('ayarlar');
    if (g) {
      await press(g);
      await pg.waitForTimeout(400);
      ok(!(await settings()), `${vn} Ayarlar: Geri paneli kapatır`);
    }
    await press(gear);
    await pg.waitForTimeout(500);
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(400);
    ok(!(await settings()), `${vn} Ayarlar: Esc paneli kapatır`);

    // oyun içi mola: Esc molayı açar, yine Esc kapatır (davranış aynı)
    await pg.evaluate(() => {
      window.__ofis.scene.getScenes(true).forEach((s) => s.scene.stop());
      window.__ofis.scene.start('Game', { persona: 'pinar', seed: 7, manual: true });
    });
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 20000 });
    await pg.waitForTimeout(800);
    const paused = () => pg.evaluate(() => window.__ofis.scene.getScene('Game').paused);
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(300);
    ok(await paused(), `${vn} oyun içi: Esc molayı açar`);
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(300);
    ok(!(await paused()), `${vn} oyun içi: Esc molayı kapatır`);
    ok((await live()).includes('Game'), `${vn} oyun içi: Esc oyundan atmaz`);
    await ctx.close();
  }
  ok(errs.length === 0, `konsol/sayfa hatası yok (${errs.slice(0, 3).join(' | ')})`);
} finally {
  await b.close();
  server.kill();
}
if (fails.length) {
  console.log(`\n${fails.length} FAIL`);
  process.exit(1);
}
console.log('\nback.mjs yeşil');
