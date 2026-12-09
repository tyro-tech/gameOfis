#!/usr/bin/env node
// Boss giriş kartı kareleri (F2, Cenk 2026-12-04: boss sözü + kahramanın cevabı kartta). Gerçek olay yolu
// (`runEvent` → `spawnBoss` → kahramanın boss repliği), cevap okunduktan sonra kare. Telefon 402×874 DPR 3 dokunmatik,
// PC 1920×1080 ve 1280×720 DPR 1. Sessiz: ?test, of_mute=1, --mute-audio. Dünya `manual: true` (kart dünyayı
// durdurmaz; tohum sabit). Önce `npm run game:dev` (ya da OFIS_URL).
// F2A (VS girişi): `short` durumu kısa sürümü (aynı boss'la 3. karşılaşma) olay yolundan değil doğrudan `bossintro`
// ile açar; OFIS_GIF=1 telefon ilk durumunun ilk 9 sn'sini karelere döker (<ad>-seq/NNN.png + ms.json).
// Kullanım: OFIS_URL=http://localhost:5173 node game/tools/boss-card-shots.mjs <çıktı-klasörü>
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const URL = process.env.OFIS_URL || 'http://localhost:5173';
const OUT = path.resolve(process.argv[2] ?? 'boss-card-shots');
mkdirSync(OUT, { recursive: true });
const DEVICES = [
  { id: 'phone', w: 402, h: 874, dsf: 3, touch: true, sa: '47,34' },
  { id: 'pc', w: 1920, h: 1080, dsf: 1, touch: false, sa: '0,0' },
  { id: 'pc720', w: 1280, h: 720, dsf: 1, touch: false, sa: '0,0' },
];
// boss olayları (events.json; onaylı veri, yeni metin yok)
const CASES = [
  {
    persona: 'pinar',
    t: 300,
    type: 'kuyruk',
    time: '12:00',
    quote: '"Bugün kuru fasulye var!" Kuyruğu kes, şefi vur.',
  },
  {
    persona: 'pinar',
    t: 850,
    type: 'gm',
    time: '17:30',
    quote: '"Cuma 17:30\'da kısa bir toplantı yapalım." Hafta sonu mailleri seni takip eder.',
  },
  {
    persona: 'mahmut',
    t: 600,
    type: 'can',
    time: '15:00',
    quote: '"Kotalar belli: %10 üstün, %70 ortalama, %20 yolcu." Kırmızı banttan uzak dur.',
  },
  {
    persona: 'pinar',
    t: 300,
    type: 'kuyruk',
    time: '12:00',
    quote: '"Bugün kuru fasulye var!" Kuyruğu kes, şefi vur.',
    short: true,
  },
];
const GIF = process.env.OFIS_GIF === '1';
if (GIF) CASES.push({ ...CASES[0], seq: true });

const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const out = [];
for (const dev of DEVICES) {
  const ctx = await b.newContext({
    viewport: { width: dev.w, height: dev.h },
    deviceScaleFactor: dev.dsf,
    hasTouch: dev.touch,
    isMobile: dev.touch,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${dev.id} PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`${dev.id} CONSOLE ${m.text()}`));
  await pg.goto(`${URL}/?test&sa=${dev.sa}`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  await pg.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
  });
  for (const c of CASES) {
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
    await pg.evaluate(
      (p) => window.__ofis.scene.getScene('Title').scene.start('Game', { persona: p, seed: 7, manual: true }),
      c.persona,
    );
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 30000 });
    await pg.waitForTimeout(600);
    await pg.evaluate((c) => {
      const G = window.__ofis.scene.getScene('Game');
      G.t = c.t;
      if (c.short)
        G.events.emit('bossintro', {
          type: c.type,
          name: 'Hayro Şef',
          time: c.time,
          quote: c.quote,
          short: true,
        });
      else G.runEvent({ t: c.t, do: 'boss', type: c.type, time: c.time, quote: c.quote });
    }, c);
    const name = `${dev.id}-${c.persona}-${c.type}${c.short ? '-short' : ''}${c.seq ? '-seq' : ''}`;
    if (c.seq) {
      // kare dizisi (GIF): her karenin gerçek zamanı ms.json'da (ekran görüntüsü 100 ms'den yavaş olabilir)
      if (dev.id !== 'phone') continue;
      const dir = path.join(OUT, name),
        ms = [],
        t0 = Date.now();
      mkdirSync(dir, { recursive: true });
      for (let i = 0; i < 80 && Date.now() - t0 < 9000; i++) {
        ms.push(Date.now() - t0);
        await pg.screenshot({ path: path.join(dir, `${String(i).padStart(3, '0')}.png`), scale: 'css' });
      }
      writeFileSync(path.join(dir, 'ms.json'), JSON.stringify(ms));
      continue;
    }
    if (c.short) {
      // kısa sürüm: kapanmadan hemen önce (boss satırı tam) ve kapanış süresi
      await pg
        .waitForFunction(
          () => {
            const I = window.__ofis.scene.getScene('UI').intro;
            return !I?.active || I.scene.time.now - I.getData('t0') > 650;
          },
          null,
          { timeout: 5000, polling: 16 },
        )
        .catch(() => null);
      const info = await pg.evaluate(() => {
        const I = window.__ofis.scene.getScene('UI').intro;
        return I?.active
          ? { short: I.getData('short'), holdMs: I.getData('holdMs'), reply: I.getData('reply') }
          : null;
      });
      await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
      out.push({ name, ...info });
      continue;
    }
    // cevap yazılıp bitene dek (kartın kendi saatiyle)
    const info = await pg
      .waitForFunction(
        () => {
          const I = window.__ofis.scene.getScene('UI').intro;
          if (!I?.active) return null;
          const at = I.getData('replyAt');
          return at === null || I.scene.time.now - I.getData('t0') > at + 1300
            ? { reply: I.getData('reply'), holdMs: I.getData('holdMs'), replyAt: at }
            : null;
        },
        null,
        { timeout: 15000, polling: 100 },
      )
      .then((h) => h.jsonValue())
      .catch(() => null);
    await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
    out.push({ name, ...info });
  }
  await ctx.close();
}
await b.close();
console.log(JSON.stringify(out, null, 1));
console.log('ERR', errs);
process.exit(errs.length ? 1 : 0);
