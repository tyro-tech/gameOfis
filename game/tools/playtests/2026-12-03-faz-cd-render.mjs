#!/usr/bin/env node
// mock.html -> <id>.png (PC dsf 1, telefon dsf 2). Contact sheet: 2026-12-03-faz-cd-contact-sheet.mjs.
// Repo kökünden: node game/tools/playtests/2026-12-03-faz-cd-render.mjs
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
// kayıt klasörü (mock.html, kareler): docs/ux/playtests/2026-12-03-faz-cd/
const here = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../docs/ux/playtests/2026-12-03-faz-cd',
);
const b = await chromium.launch();
for (const dsf of [1, 2]) {
  const pg = await (
    await b.newContext({ viewport: { width: 2000, height: 1300 }, deviceScaleFactor: dsf })
  ).newPage();
  await pg.goto(pathToFileURL(path.join(here, 'mock.html')).href);
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(600);
  const list = await pg.$$eval('.scr', (els) => els.map((e) => [e.id, Number(e.dataset.dpr)]));
  for (const [id, d] of list) {
    if (d !== dsf) continue;
    await (await pg.$('#' + id)).screenshot({ path: path.join(here, `${id}.png`) });
    console.log(id);
  }
}
await b.close();
