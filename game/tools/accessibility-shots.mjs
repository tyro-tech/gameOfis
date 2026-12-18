#!/usr/bin/env node
// Erişilebilirlik ve görüntü ayarları kareleri (Ayarlar → Ekran: Hasar sayıları, Yanıp sönmeyi azalt, Efekt saydamlığı,
// Kahraman hep üstte; docs/design/research/2026-12-18-vs-pc-mobile-comparison.md öneri 6). Ayarlar paneli + aynı kalabalık
// sahnenin her ayar için kapalı/açık (önce/sonra) çifti. Sessiz: ?test + of_mute=1 + --mute-audio. Dünya `manual: true`
// (adım elle) → aynı tohum, aynı yerleşim.
//
// Kullanım (dev sunucu açıkken: npm run game:dev):
//   BASE=http://localhost:5173 OUT=docs/generated/accessibility-settings node game/tools/accessibility-shots.mjs [402|390|375|pc]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = process.env.OUT ?? path.resolve('docs/generated/accessibility-settings');
const DPR = Number(process.env.DPR ?? 2);
const PART = process.env.PART ?? 'all'; // all | settings | combat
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
// ad, genişlik, yükseklik, dokunmatik, güvenli alan
const DEVICES = {
  402: ['402', 402, 874, true, '59,34'],
  390: ['390', 390, 844, true, '47,34'],
  375: ['375', 375, 667, true, '20,0'],
  pc: ['pc1280', 1280, 800, false, '0,0'],
};
const pick = process.argv.slice(2);
const SHOTS = (pick.length ? pick : ['402', 'pc']).map((k) => DEVICES[k]);

const browser = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];

for (const [name, w, h, touch, sa] of SHOTS) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: DPR,
    hasTouch: touch,
    isMobile: touch,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
  const fresh = async (settings = {}) => {
    await pg.goto(`${BASE}/?test&sa=${sa}`);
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
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
    await pg.waitForTimeout(1200);
  };

  // ---- 1. Ayarlar paneli: başlıktaki Ayarlar, tüm sekmeler + Görüntü, oyun içi mola paneli ---------------------------
  const tabShot = async (tab, file) => {
    await pg.evaluate((tab) => {
      const T = window.__ofis.scene.getScene('Title');
      const root = T.children.list.find((o) => o.type === 'Container' && o.depth === 60);
      const i = root.list.findIndex((o) => o.type === 'Text' && o.text === tab);
      root.list[i - 1].emit('pointerup');
    }, tab);
    await pg.waitForTimeout(250);
    await pg.screenshot({ path: path.join(OUT, `ayarlar-${name}-${file}.png`) });
  };
  await fresh();
  await pg.evaluate(() => {
    window.__ofis.scene.getScenes(true).forEach((s) => s.scene.stop());
    window.__ofis.scene.start('Title');
  });
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 60000 });
  await pg.waitForTimeout(800);
  await pg.evaluate(async () => {
    const T = window.__ofis.scene.getScene('Title');
    const { titleSettings } = await import('/src/ui/title-settings.ts');
    titleSettings(T, innerWidth, innerHeight, () => 'pinar'); // mantıksal px = CSS px
  });
  await pg.waitForTimeout(300);
  await tabShot('Ekran', 'ekran');
  await tabShot('Erişim', 'erisim');
  // Ekran sekmesindeki dokunma hedefleri (mantık px → ekran): satır kutusu ve ◀ ▶ okları
  const sizes = await pg.evaluate(() => {
    const T = window.__ofis.scene.getScene('Title');
    const root = T.children.list.find((o) => o.type === 'Container' && o.depth === 60);
    const body = root.list.find((o) => o.type === 'Container' && o.list.length > 3 && o !== root);
    const cam = T.cameras.main;
    const out = [];
    const walk = (list) =>
      list.forEach((o) => {
        if (o.list) walk(o.list);
        if (o.input?.enabled && o.type === 'Rectangle') {
          const ha = o.input.hitArea;
          out.push([
            +((ha.width ?? o.width) * cam.zoom).toFixed(0),
            +((ha.height ?? o.height) * cam.zoom).toFixed(0),
          ]);
        }
      });
    walk(body ? [body] : []);
    return out;
  });
  console.log(
    name,
    'dokunma kutusu en küçük (mantıksal px × zoom):',
    sizes.length ? Math.min(...sizes.map((s) => s[1])) : '?',
  );
  await tabShot('Ekran', 'ekran-2');

  // ---- 2. kalabalık savaş: her ayar için kapalı / açık çifti -----------------------------------------------------------
  const crowd = async (settings, tag, extra) => {
    await fresh(settings);
    await pg.evaluate(() => {
      window.__ofis.scene.getScenes(true).forEach((s) => s.scene.stop());
      window.__ofis.scene.start('Game', { persona: 'pinar', seed: 7, manual: true });
    });
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 30000 });
    await pg.waitForTimeout(600);
    await pg.evaluate(async (extra) => {
      const G = window.__ofis.scene.getScene('Game');
      G.w = { latte: 4, cay: 4, postit: 4, faks: 3, lazer: 2 };
      G.recompute?.();
      G.t = 200;
      for (let i = 0; i < 30; i++) {
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
      }
      let s = 12345;
      const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
      const kinds = ['zombie', 'zombie', 'yalaka', 'wa', 'mail', 'zombie', 'cal', 'onay'];
      const px = G.p.x,
        py = G.p.y;
      for (let i = 0; i < 70; i++) {
        const a = rnd() * Math.PI * 2,
          r = 12 + Math.sqrt(rnd()) * 130;
        G.spawn(kinds[i % kinds.length], px + Math.cos(a) * r, py + Math.sin(a) * r);
      }
      // kahramanın ayağında ve önünde (y daha büyük = normalde üstte çizilir)
      for (let i = 0; i < 8; i++) G.spawn('zombie', px - 14 + (i % 4) * 9, py + 2 + Math.floor(i / 4) * 7);
      // atılan düşman: uyarı evresi (ayarlarda yanıp sönme görünür)
      for (const k of ['dasher', 'dasher', 'dasher']) G.spawn(k, px + 60 + Math.random() * 0, py - 20);
      for (let i = 0; i < 40; i++) {
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
      }
      if (extra === 'flash') {
        for (const e of G.en) if (!e.dead) e.flash = 0.5;
        for (const e of G.en) if (e.dsh) e.dsh.st = 'tele';
      }
      for (let i = 0; i < 4; i++) G.step(1 / 600); // yerleşimi bozmadan çiz
    }, extra);
    await pg.waitForTimeout(500);
    await pg.screenshot({ path: path.join(OUT, `savas-${name}-${tag}.png`) });
  };
  if (PART === 'settings') {
    await ctx.close();
    continue;
  }
  await crowd({}, '0-varsayilan');
  await crowd({ of_dmgnum: '0' }, 'hasar-sayisi-kapali');
  await crowd({ of_vfxa: '70' }, 'efekt-70');
  await crowd({ of_vfxa: '40' }, 'efekt-40');
  await crowd({ of_herotop: '1' }, 'kahraman-ustte');
  await crowd({}, 'flas-varsayilan', 'flash');
  await crowd({ of_noflash: '1' }, 'flas-azalt', 'flash');
  await ctx.close();
}
await browser.close();
if (errs.length) {
  console.log('HATA:\n' + errs.slice(0, 12).join('\n'));
  process.exitCode = 1;
}
