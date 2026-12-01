#!/usr/bin/env node
/**
 * Sanal ofise mesaj: ajanlar ve CEO bununla konuşur, toplantı açar, panoya görev yazar.
 *
 *   node studio/office/say.mjs <rol> "metin"                       balon (≤ 90 karakter)
 *   node studio/office/say.mjs meeting start "konu" <rol> <rol>…   katılımcılar toplantı odasına yürür
 *   node studio/office/say.mjs meeting end
 *   node studio/office/say.mjs task add <id> <rol> "başlık"        panoya kart (Bekliyor)
 *   node studio/office/say.mjs task start|done <id>                kartı taşı
 *   node studio/office/say.mjs task clear                          panoyu temizle (yeni iş)
 *
 * Roller: studio/office/roster.json. Olaylar `.office/events.ndjson`'a eklenir; ofis açık değilse de zararsız.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [a, b, c, d, ...rest] = process.argv.slice(2);
let ev;
if (a === 'meeting')
  ev =
    b === 'end'
      ? { kind: 'Meeting', action: 'end' }
      : { kind: 'Meeting', action: 'start', topic: c, roles: [d, ...rest].filter(Boolean) };
else if (a === 'task')
  ev =
    b === 'add'
      ? { kind: 'Task', action: 'add', id: c, role: d, title: rest.join(' ') }
      : { kind: 'Task', action: b, id: c };
else if (a && b)
  ev = { kind: 'Say', role: a, text: [b, c, d, ...rest].filter(Boolean).join(' ').slice(0, 120) };
else {
  console.error(
    'kullanım: say.mjs <rol> "metin" | meeting start "konu" <rol>… | meeting end | task add|start|done|clear …',
  );
  process.exit(1);
}
ev.t = Date.now();
// OFFICE_LOG: testler gerçek ofis kaydını kirletmesin diye ayrı dosya
const log = process.env.OFFICE_LOG || path.join(root, '.office', 'events.ndjson');
fs.mkdirSync(path.dirname(log), { recursive: true });
fs.appendFileSync(log, JSON.stringify(ev) + '\n');
