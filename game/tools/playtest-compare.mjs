#!/usr/bin/env node
// Oyuncu playtest kaydı ↔ bot profilleri (T23). Cenk'in dışa aktardığı kayıt (Ayarlar → başlığa 5 dokunuş → Kayıt ›
// → "JSON indir" / "Panoya kopyala") bot satırlarıyla yan yana: aynı ölçü kodu (game/src/systems/playtest-metrics.ts,
// balance-gate.mjs de onu kullanır), hangi profilin (zayıf / orta / güçlü) Cenk'e en yakın olduğu.
//
//   npm run playtest:compare -- cenk.json                       # bot: docs/generated/ altındaki en yeni balance-gate-*.json
//   npm run playtest:compare -- cenk.json gate.json dump.json    # gate raporu (satırlar) ya da balance.mjs DUMP (koşular)
//   seçenekler: --day pzt1|cum1|cum3|<gün no> (oyuncu ve bot aynı gün) · --persona pinar · --tempo quick|ot
// Profiller (zayıf/orta/güçlü) ve günler gate raporunun kendisinden okunur (satır ortamı K/FIGHT/VAC/DMGX; gün anahtarı
// balance.json days ya da adından: cum1 = 1. hafta Cuma). Varsayılan: önce aynı gün (oyuncunun o günkü mesaileri ↔ o
// günün profil satırları), oyuncu birden çok günde oynadıysa sonra tüm günler.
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
const DN = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'],
  DK = ['pzt', 'sal', 'car', 'per', 'cum'];
/** kapı gün anahtarı → kayıt günü (0 = 1. hafta Pazartesi): balance.json days, yoksa adından (cum1 → 4, cum3 → 14) */
const dayNoOfKey = (k) => {
  if (k == null) return null;
  if (k in DAYS) return DAYS[k];
  const m = /^([a-z]{3})(\d+)$/.exec(k);
  return m && DK.includes(m[1]) ? (+m[2] - 1) * 5 + DK.indexOf(m[1]) : null;
};
const dayName = (n) => (n == null ? '?' : `${DN[n % 5]} h${Math.floor(n / 5) + 1}`);
/** profil tanımı (gate satırının ortamı): K, FIGHT, VAC, DMGX */
const profEnv = (env = {}) =>
  ['K', 'FIGHT', 'VAC', 'DMGX']
    .filter((k) => env[k] != null)
    .map((k) => `${k}=${env[k]}`)
    .join(' ');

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
const dayNo = opt.day == null ? null : (dayNoOfKey(opt.day) ?? +opt.day);

// ---------- oyuncu ----------
const P = JSON.parse(readFileSync(files[0], 'utf8'));
if (P.kind !== 'ofis-playtest' || !Array.isArray(P.runs))
  throw new Error(`${files[0]}: playtest kaydı değil (kind: ${P.kind})`);
// F6B: tek tempo; eski kayıtlardaki 'tam' (tam mesai) koşuları karşılaştırmaya girmez
const TEMPO = { kisa: 'quick', vaka: 'quick', ot: 'ot' };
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
            : `${PROF[r.prof] ?? r.prof} ${dayName(dayNoOfKey(r.day))}`,
        prof: PROF[r.prof] ?? r.prof,
        env: profEnv(r.env),
        tempo: r.tempo,
        day: dayNoOfKey(r.day),
        runs: r.runs,
      });
  // balance.mjs DUMP: tek satır (tempo --tempo ya da kısa)
  else if (Array.isArray(j))
    bots.push({
      name: path.basename(f, '.json'),
      prof: path.basename(f, '.json'),
      env: '',
      tempo: opt.tempo ?? 'quick',
      day: null,
      runs: j,
    });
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
  const m = measure(runs, tempo, { maxLv: BAL.promo.maxLv });
  m['ulti/run'] = mean(runs.map((r) => r.ulti ?? 0));
  const ev = runs.map((r) => r.evoAt).filter((x) => x != null);
  m.ilkEvrim = med(ev);
  return m;
}
const cell = (id, v) => (id === 'ilkEvrim' ? clock(v) : fmtMetric(id, v));

const TEMPO_TXT = { quick: 'mesai (+ Vaka)', ot: 'Fazla Mesai' };
/** Bir karşılaştırma bloğu: oyuncunun koşuları ↔ bot satırları (sütun), ölçü tablosu, en yakın profil. */
function block(title, mineT, rows, tempo) {
  const me = metrics(mineT.map(asRun), tempo);
  const cols = [{ name: 'Cenk', m: me, n: mineT.length }].concat(
    rows.map((b) => ({ name: b.name, m: metrics(b.runs, tempo), n: b.runs.length })),
  );
  for (const c of cols.slice(1)) c.d = distance(me, c.m);
  const days = {};
  for (const e of mineT) days[dayName(e.day)] = (days[dayName(e.day)] ?? 0) + 1;
  console.log(
    `\n== ${title} · oyuncu ${mineT.length} mesai (${Object.entries(days)
      .map(([k, n]) => `${k} ×${n}`)
      .join(', ')}) · kazanma ${mineT.filter((e) => e.run.win).length}/${mineT.length}`,
  );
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

// profil tanımları (gate raporunun kendisinden: Bedo profilleri değiştirince tablo da değişir)
{
  const seen = new Map();
  for (const b of bots) if (b.env && !seen.has(b.prof)) seen.set(b.prof, b.env);
  if (seen.size) console.log('profiller: ' + [...seen].map(([p, e]) => `${p} ${e}`).join(' · '));
}
for (const tempo of ['quick', 'ot']) {
  const mineT = mine.filter((e) => TEMPO[e.mode] === tempo);
  if (!mineT.length) continue;
  const rowsT = bots.filter((b) => b.tempo === tempo && (dayNo == null || b.day == null || b.day === dayNo));
  if (!rowsT.length) {
    console.log(`\n== ${TEMPO_TXT[tempo]} · bu tempoda bot satırı yok`);
    continue;
  }
  // önce aynı gün: oyuncunun o günkü mesaileri ↔ botun o gün satırları (profil başına bir sütun)
  const botDays = [...new Set(rowsT.map((b) => b.day).filter((d) => d != null))].sort((a, b) => a - b);
  for (const d of botDays) {
    const md = mineT.filter((e) => e.day === d);
    if (md.length)
      block(
        `${TEMPO_TXT[tempo]} · ${dayName(d)}`,
        md,
        rowsT.filter((b) => b.day === d || b.day == null),
        tempo,
      );
  }
  // sonra tüm günler (oyuncu birden çok günde ya da botta olmayan bir günde oynadıysa)
  const pd = new Set(mineT.map((e) => e.day));
  if (dayNo == null && (pd.size > 1 || [...pd].some((d) => !botDays.includes(d))))
    block(`${TEMPO_TXT[tempo]} · tüm günler`, mineT, rowsT, tempo);
}
if (!mine.length) console.log('süzgece uyan oyuncu mesaisi yok');
