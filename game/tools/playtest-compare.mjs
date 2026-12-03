#!/usr/bin/env node
// Oyuncu playtest kaydı ↔ bot profilleri (T23). Cenk'in dışa aktardığı kayıt (Ayarlar → başlığa 5 dokunuş → Kayıt ›
// → "JSON indir" / "Panoya kopyala") bot satırlarıyla yan yana: aynı ölçü kodu (game/src/systems/playtest-metrics.ts,
// balance-gate.mjs de onu kullanır), hangi profilin (zayıf / orta / güçlü) Cenk'e en yakın olduğu.
//
//   npm run playtest:compare -- cenk.json                       # bot: docs/generated/ altındaki en yeni balance-gate-*.json
//   npm run playtest:compare -- cenk.json gate.json dump.json    # gate raporu (satırlar) ya da balance.mjs DUMP (koşular)
//   seçenekler: --day pzt1|cum3|<gün no> (oyuncu ve bot aynı gün) · --persona pinar · --tempo quick|full|ot
// Uzaklık: ağırlıklı göreli fark ortalaması (0 = aynı; ölçüler COMPARE_METRICS, tabloda *). Ağ yok, ses yok.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPARE_METRICS, distance, fmtMetric, mean, measure, med } from '../src/systems/playtest-metrics.ts';

const here = path.dirname(fileURLToPath(import.meta.url)),
  root = path.resolve(here, '../..');
const BAL = JSON.parse(readFileSync(path.join(here, '../src/data/balance.json'), 'utf8'));
const DAYS = BAL.targets?.days ?? { pzt1: 0, cum3: 14 };
const PROF = { zayif: 'zayıf', orta: 'orta', guclu: 'güçlü' };
const DAYN = { pzt1: 'Pzt h1', cum3: 'Cum h3' };

// ---------- argümanlar ----------
const args = process.argv.slice(2),
  opt = {},
  files = [];
for (let i = 0; i < args.length; i++)
  if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i];
  else files.push(args[i]);
if (!files.length) {
  console.log(
    'kullanım: npm run playtest:compare -- <oyuncu.json> [gate.json | dump.json ...] [--day pzt1] [--persona pinar]',
  );
  process.exit(1);
}
const dayNo = opt.day == null ? null : opt.day in DAYS ? DAYS[opt.day] : +opt.day;

// ---------- oyuncu ----------
const P = JSON.parse(readFileSync(files[0], 'utf8'));
if (P.kind !== 'ofis-playtest' || !Array.isArray(P.runs))
  throw new Error(`${files[0]}: playtest kaydı değil (kind: ${P.kind})`);
const TEMPO = { kisa: 'quick', vaka: 'quick', tam: 'full', ot: 'ot' };
/** oyuncu girdisi → ölçü koşusu (+ araç ekleri: ulti kullanımı, ilk evrim saati) */
const asRun = (e) => ({ ...e.run, persona: e.persona, ulti: e.ulti?.used ?? 0, evoAt: e.evoAt ?? null });
const mine = P.runs.filter(
  (e) =>
    e.run &&
    (dayNo == null || e.day === dayNo) &&
    (!opt.persona || e.persona === opt.persona) &&
    (!opt.tempo || TEMPO[e.mode] === opt.tempo),
);

// ---------- bot ----------
let botFiles = files.slice(1);
if (!botFiles.length) {
  const dir = path.join(root, 'docs/generated');
  const g = existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => /^balance-gate-.*\.json$/.test(f))
        .sort()
    : [];
  if (!g.length) throw new Error('bot verisi yok: önce npm run balance:gate (ya da gate/DUMP dosyası ver)');
  botFiles = [path.join(dir, g[g.length - 1])];
}
const dayKeyOf = (n) => Object.keys(DAYS).find((k) => DAYS[k] === n) ?? null;
const bots = [];
for (const f of botFiles) {
  const j = JSON.parse(readFileSync(f, 'utf8'));
  if (Array.isArray(j) && j.length && Array.isArray(j[0].runs))
    // balance-gate raporu: satır = profil × tempo × gün
    for (const r of j)
      bots.push({
        name:
          r.tempo === 'ot'
            ? `FM ${PROF[r.prof] ?? r.prof}`
            : `${PROF[r.prof] ?? r.prof} ${DAYN[r.day] ?? r.day}`,
        tempo: r.tempo,
        day: r.day,
        runs: r.runs,
      });
  // balance.mjs DUMP: tek satır (tempo --tempo ya da kısa)
  else if (Array.isArray(j))
    bots.push({ name: path.basename(f, '.json'), tempo: opt.tempo ?? 'quick', day: null, runs: j });
  else throw new Error(`${f}: gate raporu ya da DUMP değil`);
}

// ---------- tablo ----------
const SHOW = [
  'sv',
  'win',
  'gapAmMed',
  'gapNoonMed',
  'gapPmMed',
  'gapPmMin',
  'bossNoonMed',
  'bossPmMed',
  'bossPmKill',
  'minHpPm',
  'hurtPm',
  'bossShare',
  'floorPm',
  'ultiFill',
  'enemyPm',
  'ulti/run',
  'ilkEvrim',
];
const SHOW_OT = ['sv', 'gapOt', 'gapOtMin', 'otHour', 'ultiFill', 'ulti/run'];
const clock = (t) =>
  t == null
    ? '–'
    : `${String(9 + Math.floor(t / 100)).padStart(2, '0')}:${String(Math.round(((t % 100) * 60) / 100)).padStart(2, '0')}`;
/** ortak ölçü + araç ekleri */
function metrics(runs, tempo) {
  const m = measure(runs, tempo);
  m['ulti/run'] = mean(runs.map((r) => r.ulti ?? 0));
  const ev = runs.map((r) => r.evoAt).filter((x) => x != null);
  m.ilkEvrim = med(ev);
  return m;
}
const cell = (id, v) => (id === 'ilkEvrim' ? clock(v) : fmtMetric(id, v));
const DN = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'];

for (const tempo of ['quick', 'full', 'ot']) {
  const mineT = mine.filter((e) => TEMPO[e.mode] === tempo);
  if (!mineT.length) continue;
  const rows = bots.filter(
    (b) => b.tempo === tempo && (dayNo == null || b.day == null || b.day === dayKeyOf(dayNo)),
  );
  const me = metrics(mineT.map(asRun), tempo);
  const cols = [{ name: 'Cenk', m: me, n: mineT.length }].concat(
    rows.map((b) => ({ name: b.name, m: metrics(b.runs, tempo), n: b.runs.length })),
  );
  for (const c of cols.slice(1)) c.d = distance(me, c.m);
  const days = {};
  for (const e of mineT) {
    const k = `H${e.week} ${DN[e.dayIdx] ?? '?'}`;
    days[k] = (days[k] ?? 0) + 1;
  }
  console.log(
    `\n== ${tempo === 'quick' ? 'kısa mesai (+ Vaka)' : tempo === 'full' ? 'tam mesai' : 'Fazla Mesai'} · oyuncu ${mineT.length} mesai (${Object.entries(
      days,
    )
      .map(([k, n]) => `${k} ×${n}`)
      .join(', ')}) · kazanma ${mineT.filter((e) => e.run.win).length}/${mineT.length}`,
  );
  if (!rows.length) {
    console.log('  bu tempoda bot satırı yok');
    continue;
  }
  const W0 = 13,
    W = Math.max(9, ...cols.map((c) => c.name.length + 1));
  console.log(''.padEnd(W0) + cols.map((c) => c.name.padStart(W)).join(''));
  console.log('koşu'.padEnd(W0) + cols.map((c) => String(c.n).padStart(W)).join(''));
  for (const id of tempo === 'ot' ? SHOW_OT : SHOW)
    console.log(
      `${COMPARE_METRICS[id] ? '*' : ' '}${id}`.padEnd(W0) +
        cols.map((c) => cell(id, c.m[id]).padStart(W)).join(''),
    );
  console.log(
    'uzaklık'.padEnd(W0) +
      ''.padStart(W) +
      cols
        .slice(1)
        .map((c) => (c.d == null ? '–' : c.d.toFixed(2)).padStart(W))
        .join(''),
  );
  const best = cols
    .slice(1)
    .filter((c) => c.d != null)
    .sort((a, b) => a.d - b.d);
  if (best.length)
    console.log(
      `en yakın: ${best[0].name} (${best[0].d.toFixed(2)})` +
        (best[1] ? ` · sonra ${best[1].name} (${best[1].d.toFixed(2)})` : ''),
    );
  if (me.bossShareKey) console.log(`oyuncunun en büyük hasar kaynağı: ${me.bossShareKey}`);
}
if (!mine.length) console.log('süzgece uyan oyuncu mesaisi yok');
