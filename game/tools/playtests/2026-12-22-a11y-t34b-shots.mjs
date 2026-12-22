#!/usr/bin/env node
// T34B kontrol erişilebilirliği kareleri + kısa doğrulama (tuş atama, sabit joystick). Sessiz: ?test + of_mute=1 +
// --mute-audio. Dev sunucu açıkken (npm run game:dev; titleSettings /src'den içe aktarılır):
//   BASE=http://localhost:5173 OUT=docs/generated/a11y-t34b node game/tools/playtests/2026-12-22-a11y-t34b-shots.mjs
// Kareler: after-pc-keys.png (Kontrol sekmesi, Yukarı'ya A basıldı → çakışma uyarısı), after-390-settings.png
// (dokunmatik Kontrol sekmesi), after-390-fixed-joy.png (sabit joystick sahada, basılı).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = process.env.OUT ?? path.resolve('docs/generated/a11y-t34b');
mkdirSync(OUT, { recursive: true });
const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 2,
  gold: 640,
  earned: 900,
  runs: 2,
  wins: 2,
  kills: 420,
};
const fails = [];
const ok = (c, m) => {
  console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`);
  if (!c) fails.push(m);
};
const errs = [];
const browser = await chromium.launch({ args: ['--mute-audio'] });

async function page(w, h, touch, sa, settings = {}) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 2,
    hasTouch: touch,
    isMobile: touch,
  });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  // dev sunucunun dosya izni (403) kaynak uyarısı oyun hatası değil
  pg.on(
    'console',
    (m) => m.type() === 'error' && !m.text().includes('status of 403') && errs.push(`CONSOLE ${m.text()}`),
  );
  await pg.goto(`${BASE}/?test&modes=0&sa=${sa}`);
  await pg.evaluate(
    ([sv, st]) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
      for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v);
    },
    [SAVE, settings],
  );
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 120000 });
  await pg.waitForTimeout(800);
  return { ctx, pg };
}
const panel = () => {
  const T = window.__ofis.scene.getScene('Title');
  return T.children.list.find((o) => o.type === 'Container' && o.depth === 60);
};
const openKontrol = async (pg) => {
  await pg.evaluate(async (panelSrc) => {
    const T = window.__ofis.scene.getScene('Title');
    const { titleSettings } = await import('/src/ui/title-settings.ts');
    const { view } = await import('/src/platform/screen.ts');
    const v = view(T);
    titleSettings(T, v.width, v.height, () => 'pinar');
    const root = eval(`(${panelSrc})`)();
    const i = root.list.findIndex((o) => o.type === 'Text' && o.text === 'Kontrol');
    root.list[i - 1].emit('pointerup');
  }, panel.toString());
  await pg.waitForTimeout(300);
};
/** panel yazıları + dokunma kutusu yükseklikleri (mantıksal px) */
const rowsOf = (pg) =>
  pg.evaluate((panelSrc) => {
    const root = eval(`(${panelSrc})`)();
    const texts = [],
      hs = [],
      walk = (l) =>
        l.forEach((o) => {
          if (o.list) walk(o.list);
          if (o.type === 'Text' && o.visible && o.text)
            texts.push([o.text, Number.parseFloat(o.style.fontSize)]);
          if (
            o.input?.enabled &&
            o.type === 'Rectangle' &&
            o.width < 600 &&
            o.depth === 0 &&
            o.parentContainer !== root
          )
            hs.push(o.input.hitArea?.height ?? o.height);
        });
    walk(root.list);
    return { texts, minH: hs.length ? Math.min(...hs) : 0 };
  }, panel.toString());
const tapRow = (pg, label) =>
  pg.evaluate(
    ([panelSrc, label]) => {
      const root = eval(`(${panelSrc})`)();
      const body = root.list.find((o) => o.type === 'Container' && o.list.some((t) => t.text === label));
      const i = body.list.findIndex((o) => o.type === 'Text' && o.text === label);
      body.list[i - 1].emit('pointerup');
    },
    [panel.toString(), label],
  );
const has = (r, t) => r.texts.some(([s]) => s === t);

try {
  // ---- PC: tuş atama ----
  {
    const { ctx, pg } = await page(1280, 800, false, '0,0');
    await openKontrol(pg);
    const r0 = await rowsOf(pg);
    ok(
      ['Yukarı', 'Aşağı', 'Sol', 'Sağ', 'Mola', 'Ulti', 'Varsayılana dön'].every((t) => has(r0, t)),
      'PC: 6 tuş + Varsayılana dön',
    );
    ok(has(r0, 'Esc de hep mola'), 'PC: Esc güvenlik ağı satırda yazılı');
    await tapRow(pg, 'Yukarı');
    await pg.waitForTimeout(200);
    ok(has(await rowsOf(pg), 'Tuşa bas…'), 'PC: tık → Tuşa bas…');
    await pg.keyboard.press('Escape'); // vazgeç: panel kapanmaz
    await pg.waitForTimeout(200);
    const r1 = await rowsOf(pg);
    ok(
      !!(await pg.evaluate((s) => eval(`(${s})`)()?.active, panel.toString())),
      'PC: Esc yakalamayı iptal eder, panel açık',
    );
    ok(has(r1, 'W') && !has(r1, 'Tuşa bas…'), 'PC: Esc sonrası tuş aynı');
    await tapRow(pg, 'Yukarı');
    await pg.waitForTimeout(150);
    await pg.keyboard.press('a');
    await pg.waitForTimeout(250);
    const r2 = await rowsOf(pg);
    ok(has(r2, 'Çakışma: Sol artık W'), 'PC: çakışma uyarısı görünür');
    const kb = await pg.evaluate(() => JSON.parse(localStorage.getItem('of_keys')));
    ok(kb?.up === 'KeyA' && kb?.left === 'KeyW', `PC: kayıt of_keys (${JSON.stringify(kb)})`);
    ok(r2.minH >= 44, `PC: satır dokunma kutusu ≥ 44 (${r2.minH})`);
    ok(
      r2.texts.every(([, px]) => px >= 12),
      'PC: yazı ≥ 12 px',
    );
    await pg.screenshot({ path: path.join(OUT, 'after-pc-keys.png') });
    // oyunda: A artık yukarı; Esc hep mola
    await pg.evaluate(() => {
      window.__ofis.scene.getScenes(true).forEach((s) => s.scene.stop());
      window.__ofis.scene.start('Game', { persona: 'pinar', seed: 7 });
    });
    await pg.waitForFunction(() => window.__ofis.scene.getScene('Game')?.rt > 0.5, null, { timeout: 120000 });
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.spawnT = 1e9;
      G.p.xpNext = 1e9;
      G.p.maxHp = G.p.hp = 1e6;
    });
    await pg.waitForFunction(
      () => {
        const G = window.__ofis.scene.getScene('Game');
        return !(G.choosing || G.paused || G.cutting || G.revealing);
      },
      null,
      { timeout: 120000 },
    );
    const y0 = await pg.evaluate(() => window.__ofis.scene.getScene('Game').p.y);
    await pg.keyboard.down('a');
    // koşul + üst sınır (yük altında kare seyrek; sabit süre yok)
    await pg
      .waitForFunction((y) => window.__ofis.scene.getScene('Game').p.y < y - 8, y0, { timeout: 90000 })
      .catch(() => {});
    await pg.keyboard.up('a');
    const y1 = await pg.evaluate(() => window.__ofis.scene.getScene('Game').p.y);
    ok(y0 - y1 > 8, `oyun: atanan A yukarı yürütür (${(y0 - y1).toFixed(1)})`);
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => window.__ofis.scene.getScene('Game').paused), 'oyun: Esc molaya alır');
    await ctx.close();
  }
  // ---- telefon 390: Kontrol sekmesi ----
  {
    const { ctx, pg } = await page(390, 844, true, '47,34', { of_joymode: 'fixed' });
    await openKontrol(pg);
    const r = await rowsOf(pg);
    ok(
      ['Joystick', 'Sabit', 'Hassasiyet', 'Normal', 'Joystick yeri'].every((t) => has(r, t)),
      '390: satırlar',
    );
    ok(!has(r, 'Yukarı'), '390: dokunmatikte tuş satırı yok');
    ok(r.minH >= 44, `390: satır dokunma kutusu ≥ 44 (${r.minH})`);
    ok(
      r.texts.every(([, px]) => px >= 12),
      '390: yazı ≥ 12 px',
    );
    await pg.screenshot({ path: path.join(OUT, 'after-390-settings.png') });
    await ctx.close();
  }
  // ---- telefon 390: sabit joystick sahada ----
  {
    const { ctx, pg } = await page(390, 844, true, '47,34', { of_joymode: 'fixed' });
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7 }),
    );
    await pg.waitForFunction(() => window.__ofis.scene.getScene('Game')?.rt > 0.5, null, { timeout: 120000 });
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.spawnT = 1e9;
      G.p.xpNext = 1e9;
      G.p.maxHp = G.p.hp = 1e6;
      for (const e of G.enemies ?? []) e.dead = true;
    });
    await pg.waitForFunction(
      () => {
        const G = window.__ofis.scene.getScene('Game');
        return !(G.choosing || G.paused || G.cutting || G.revealing) && !!G.padZone;
      },
      null,
      { timeout: 120000 },
    );
    const cdp = await ctx.newCDPSession(pg);
    const touch = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
      });
    const z = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      return { cx: G.padZone.cx, cy: G.padZone.cy, s: window.__layout.current.s };
    });
    await touch('touchStart', 195, 420); // ortada dokunuş: joystick yok
    await pg.waitForTimeout(150);
    ok(
      !(await pg.evaluate(() => window.__ofis.scene.getScene('Game').joy)),
      'sabit: ortada dokunuş joystick açmaz',
    );
    await touch('touchEnd');
    await pg.waitForTimeout(100);
    const cx = z.cx * z.s,
      cy = z.cy * z.s;
    ok(cx > 195 && cy > 844 * 0.7, `sabit: taban sağ alt (${Math.round(cx)}, ${Math.round(cy)})`);
    const p0 = await pg.evaluate(() => window.__ofis.scene.getScene('Game').p.x);
    await touch('touchStart', cx, cy);
    await pg.waitForTimeout(80);
    await touch('touchMove', cx - 30, cy - 20);
    await pg.waitForTimeout(80);
    await touch('touchMove', cx - 110, cy - 60); // tabanın çok dışı: merkez kaymaz
    await pg.waitForTimeout(500);
    const j = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      return G.joy && { ox: G.joy.ox, oy: G.joy.oy, fix: G.joy.fix, px: G.p.x };
    });
    ok(
      !!j && j.fix === true && Math.abs(j.ox - cx) < 1 && Math.abs(j.oy - cy) < 1,
      `sabit: merkez yerinde (${JSON.stringify(j)})`,
    );
    ok(!!j && p0 - j.px > 4, `sabit: karakter sola yürür (${j && (p0 - j.px).toFixed(1)})`);
    await pg.screenshot({ path: path.join(OUT, 'after-390-fixed-joy.png') });
    await touch('touchEnd');
    await ctx.close();
  }
} finally {
  await browser.close();
}
if (errs.length) console.log('HATALAR', errs.slice(0, 10));
console.log(fails.length || errs.length ? `KIRMIZI ${fails.length}` : 'YEŞİL');
process.exit(fails.length || errs.length ? 1 : 0);
