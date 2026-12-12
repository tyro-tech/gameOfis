// Prototipten (legacy/prototype-v2/index.html) sprite atlas + oyun verisi çıkarır.
// Kullanım: node tools/export-from-prototype.mjs ../legacy/prototype-v2/index.html
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';
import { resolve } from 'node:path';
import { patchLooks } from './persona-looks.mjs';
import { OVERRIDE_DIR, applyOverrides, readOverrides } from './sprite-overrides.mjs';

// ADR 0010: prototip dondu; veri kaynağı game/src/data/*.json. Varsayılan: yalnızca atlas.
// --data → veri tablolarını da prototipten yaz (elle yapılan JSON değişikliklerini EZER).
const WRITE_DATA = process.argv.includes('--data');
const src = resolve(
  process.argv.slice(2).find((a) => !a.startsWith('--')) || '../legacy/prototype-v2/index.html',
);
const out = resolve('public/assets');
const dataOut = resolve('src/data');
mkdirSync(out, { recursive: true });
mkdirSync(dataOut, { recursive: true });
const browser = await chromium.launch({ args: ['--mute-audio'] });
const page = await browser.newPage();
await page.goto('file://' + src);
await page.waitForTimeout(600);
// persona görünüm güncellemeleri (tools/persona-looks.mjs): İbo ve Serkan yeniden çizilir
console.log('görünüm güncellendi:', (await page.evaluate(patchLooks)).join(', '));
// elle çizilmiş kareler (src/art/sprites/, tools/sprite-overrides.mjs) en son: export onları ezmez
const overridden = await page.evaluate(applyOverrides, readOverrides(resolve(OVERRIDE_DIR)));
console.log('elle çizilmiş kare:', overridden.length);
const res = await page.evaluate(() => {
  const items = [];
  for (const k in FR)
    for (const a in FR[k]) FR[k][a].forEach((f, i) => items.push({ name: `${k}_${a}_${i}`, c: f.n, big: 1 }));
  for (const k in SP) SP[k].forEach((f, i) => items.push({ name: `${k}_${i}`, c: f.n, big: !!f.big }));
  // shelf packing
  items.sort((a, b) => b.c.height - a.c.height);
  const W = 1024;
  let x = 1,
    y = 1,
    rowH = 0;
  const frames = {};
  for (const it of items) {
    if (x + it.c.width + 1 > W) {
      x = 1;
      y += rowH + 1;
      rowH = 0;
    }
    it.x = x;
    it.y = y;
    x += it.c.width + 1;
    rowH = Math.max(rowH, it.c.height);
  }
  const H = y + rowH + 1;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  for (const it of items) {
    g.drawImage(it.c, it.x, it.y);
    const w = it.c.width,
      h = it.c.height;
    frames[it.name] = {
      frame: { x: it.x, y: it.y, w, h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w, h },
      sourceSize: { w, h },
      anchor: { x: 0.5, y: it.big ? (h - 3) / h : 1 },
    };
  }
  const atlas = {
    frames,
    meta: {
      app: 'OF!İŞ prototype exporter',
      image: 'sprites.png',
      format: 'RGBA8888',
      size: { w: W, h: H },
      scale: '1',
    },
  };
  const data = {
    PERSONA,
    WD,
    PD,
    ED,
    EVOS,
    SAY,
    REPLY,
    QUIP,
    LOSE,
    DAYRULE,
    DAYS,
    UPG,
    TWISTS,
    NEXTFX,
    BOSSC,
    EVENTS,
    EASE,
    MORNING,
    EVENING,
    EVENING_FRI,
    MID,
  };
  return { png: cv.toDataURL('image/png'), atlas, data, count: items.length };
});
writeFileSync(resolve(out, 'sprites.png'), Buffer.from(res.png.split(',')[1], 'base64'));
writeFileSync(resolve(out, 'sprites.json'), JSON.stringify(res.atlas));
if (WRITE_DATA)
  for (const [k, v] of Object.entries(res.data))
  // commit'li biçimle aynı olsun (yalnızca içerik farkı görünsün)
  {
    const file = resolve(dataOut, k.toLowerCase() + '.json');
    writeFileSync(
      file,
      await format(JSON.stringify(v, null, 1), { ...(await resolveConfig(file)), filepath: file }),
    );
  }
console.log(
  'frames:',
  res.count,
  WRITE_DATA ? '· veri tabloları da yazıldı' : '· yalnızca atlas (veri için --data)',
);
await browser.close();
