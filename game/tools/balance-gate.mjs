#!/usr/bin/env node
// Denge bot kapısı (docs/design/balance-spec.md §7): profil × tempo × gün satırlarını `balance.mjs` ile koşar, hedef
// aralıklarla (data/balance.json `targets`, şartname §4) karşılaştırır. Satır başına OK / UYARI / KIRMIZI; bir KIRMIZI
// varsa çıkış kodu 1. `npm run check`'e girmez (en az 12 dk, tohum gürültüsü taşır): denge JSON'una ya da denge kod
// yerlerine dokunan iş merge'den önce hızlı kapıyı gösterir.
//
//   npm run balance:gate              # build + hızlı kip: 3 profil × 2 tempo × 2 gün = 12 satır, N=2 × 4 persona
//   npm run balance:gate -- --full    # N=8 + Fazla Mesai satırları (~60–75 dk); hızlı kipte yalnız sağlam ölçüler
//                                     # (terfi aralığı, boss süresi, sv) KIRMIZI verir, --full'da hepsi
//   node game/tools/balance-gate.mjs  # build'siz (mevcut game/dist)
// Ortam: OFIS_URL=<sunucu> (verilmezse game/dist üstünde vite preview açılır) · GATE_PAR=4 (makinedeki toplam
// balance.mjs sınırı; başka oturumun botları da sayılır, boş yer açılana kadar bekler) · GATE_ROWS=<süzgeç> (satır adı
// içerir, ör. "kısa Pzt") · GATE_OUT=<klasör> (rapor; varsayılan docs/generated/).
// Rapor: docs/generated/balance-gate-<tarih>.md + .json (gitignore). Ses yok (balance.mjs ?test + --mute-audio).
import { spawn, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, createWriteStream } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)),
  gameDir = path.resolve(here, '..'),
  root = path.resolve(gameDir, '..');
const FULL = process.argv.includes('--full');
const PAR = Math.max(1, +(process.env.GATE_PAR || 4));
const BAL = JSON.parse(readFileSync(path.join(gameDir, 'src/data/balance.json'), 'utf8'));
const TG = BAL.targets;
const MODE = FULL ? TG.full : TG.quick;
const PROF_NAME = { zayif: 'zayıf', orta: 'orta', guclu: 'güçlü' };
const DAY_NAME = { pzt1: 'Pzt h1', cum1: 'Cum h1', cum3: 'Cum h3' };

// ---------- satırlar ----------
const rows = [];
for (const quick of [true, false])
  for (const [dk, day] of Object.entries(TG.days))
    for (const [pk, env] of Object.entries(TG.profiles))
      rows.push({
        name: `${quick ? 'kısa' : 'tam'} ${DAY_NAME[dk] ?? dk} ${PROF_NAME[pk] ?? pk}`,
        prof: pk,
        tempo: quick ? 'quick' : 'full',
        day: dk,
        env: { ...env, QUICK: quick ? '1' : '0', DAY: String(day), N: String(MODE.n), S0: String(MODE.s0) },
      });
if (FULL && TG.full.ot)
  for (const pk of TG.full.ot.profiles)
    rows.push({
      name: `Fazla Mesai ${PROF_NAME[pk] ?? pk}`,
      prof: pk,
      tempo: 'ot',
      day: null,
      env: {
        ...TG.profiles[pk],
        MODE: 'overtime',
        ENTRY: 'title',
        QUICK: '1',
        N: String(TG.full.ot.n),
        S0: '1',
      },
    });
const only = process.env.GATE_ROWS;
const todo = only ? rows.filter((r) => r.name.includes(only)) : rows;
if (!todo.length) throw new Error(`GATE_ROWS="${only}" hiçbir satırla eşleşmedi`);

// ---------- sunucu ----------
let server = null,
  url = process.env.OFIS_URL;
if (!url) {
  if (!existsSync(path.join(gameDir, 'dist/index.html')))
    throw new Error('game/dist yok: önce npm run game:build');
  const port = await new Promise((res) => {
    const s = net.createServer().listen(0, () => {
      const p = s.address().port;
      s.close(() => res(p));
    });
  });
  server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { cwd: gameDir });
  await new Promise((res, rej) => {
    const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 30000);
    server.stdout.on('data', (d) => {
      if (String(d).includes(String(port))) {
        clearTimeout(to);
        res();
      }
    });
    server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
  });
  url = `http://localhost:${port}`;
}
const stop = () => server?.kill('SIGTERM');
process.on('SIGINT', () => {
  stop();
  process.exit(130);
});

// ---------- koşu (makinede en çok PAR balance.mjs) ----------
const tmp = mkdtempSync(path.join(os.tmpdir(), 'balance-gate-'));
const botsRunning = () => {
  try {
    return execSync('ps -axo command', { encoding: 'utf8' })
      .split('\n')
      .filter((l) => /^\S*node(\s+\S+)*\s+\S*tools\/balance\.mjs\b/.test(l.trim())).length;
  } catch {
    return 0;
  }
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const mmss = (ms) =>
  `${Math.floor(ms / 60000)} dk ${String(Math.round((ms % 60000) / 1000)).padStart(2, '0')} sn`;
let mine = 0;
async function runRow(row, i) {
  // kendi işlerimiz PAR'ı geçmesin; başka oturumların botları da sayılır (ps), yer açılana kadar bekle
  while (mine >= PAR || botsRunning() >= PAR) await wait(3000);
  mine++;
  const dump = path.join(tmp, `row${i}.json`),
    log = path.join(tmp, `row${i}.log`),
    s = Date.now();
  console.log(`▶ ${row.name}`);
  const code = await new Promise((res) => {
    const ch = spawn(process.execPath, [path.join(here, 'balance.mjs')], {
      cwd: root,
      env: { ...process.env, ...row.env, OFIS_URL: url, DUMP: dump },
    });
    const out = createWriteStream(log);
    ch.stdout.pipe(out);
    ch.stderr.pipe(out);
    ch.on('exit', res);
  });
  mine--;
  row.secs = Math.round((Date.now() - s) / 1000);
  const txt = readFileSync(log, 'utf8');
  row.err =
    code !== 0
      ? `çıkış ${code}`
      : /^ERR \[\]$/m.test(txt)
        ? null
        : (txt.match(/^ERR .*$/m)?.[0] ?? 'ERR yok');
  row.log = log;
  row.runs = existsSync(dump) ? JSON.parse(readFileSync(dump, 'utf8')) : [];
  console.log(`✓ ${row.name} (${row.runs.length} koşu, ${row.secs} sn${row.err ? ', HATA ' + row.err : ''})`);
}
let next = 0;
await Promise.all(
  Array.from({ length: Math.min(PAR, todo.length) }, async () => {
    while (next < todo.length) {
      const i = next++;
      await runRow(todo[i], i);
    }
  }),
);
stop();

// ---------- ölçüler ----------
const sorted = (xs) => [...xs].sort((a, b) => a - b);
const med = (xs) => (xs.length ? sorted(xs)[Math.floor(xs.length / 2)] : null);
const q = (xs, k) => (xs.length ? sorted(xs)[Math.min(xs.length - 1, Math.floor(k * xs.length))] : null);
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const min = (xs) => (xs.length ? Math.min(...xs) : null);
const PER = { am: [9, 11], noon: [12, 14], pm: [15, 17] };
const inP = (h, p) => h >= PER[p][0] && h <= PER[p][1];
/** 17:55 (oyun t) */
const LATE = 800 + (55 / 60) * 100;

function measure(row) {
  const R = row.runs,
    m = {};
  m.win = R.length ? R.filter((r) => r.win).length / R.length : null;
  m.sv = med(R.map((r) => r.lv));
  // terfi aralığı: ardışık terfi ekranları arası (gerçek sn), sonraki ekranın saatine göre
  const gaps = { am: [], noon: [], pm: [], ot: [] };
  for (const r of R) {
    const ps = r.promo ?? [];
    for (let i = 1; i < ps.length; i++) {
      const g = ps[i].rt - ps[i - 1].rt,
        h = ps[i].h;
      if (row.tempo === 'ot') {
        if (h >= 19) gaps.ot.push(g); // 18:00 açılış paketi hariç
      } else for (const p of ['am', 'noon', 'pm']) if (inP(h, p)) gaps[p].push(g);
    }
  }
  if (row.tempo === 'ot') {
    m.gapOt = med(gaps.ot);
    m.gapOtMin = min(gaps.ot);
    m.otHour = med(R.map((r) => r.ot?.min ?? null).filter((x) => x != null));
    return m;
  }
  m.gapAmMed = med(gaps.am);
  m.gapAmMin = min(gaps.am);
  m.gapNoonMed = med(gaps.noon);
  m.gapNoonMin = min(gaps.noon);
  m.gapPmMed = med(gaps.pm);
  m.gapPmMin = min(gaps.pm);
  const pmHours = (r) =>
    Object.keys(r.hr ?? {})
      .map(Number)
      .filter((h) => inP(h, 'pm') && r.hr[h].n > 0);
  m.promoPm = med(R.filter((r) => pmHours(r).length).map((r) => mean(pmHours(r).map((h) => r.hr[h].promo))));
  // boss ölüm süresi (doğuş saati h): 12:00 ve öğleden sonra
  const ttk = R.flatMap((r) => r.ttk ?? []),
    noon = ttk.filter((b) => b.h === 12).map((b) => b.sec),
    pm = ttk.filter((b) => b.h >= 15 && b.h <= 17).map((b) => b.sec);
  m.bossNoonMed = med(noon);
  m.bossNoonMin = min(noon);
  m.bossPmMed = med(pm);
  m.bossPmMin = min(pm);
  const left = R.flatMap((r) => r.bossLeft ?? []).filter((b) => b.h >= 15 && b.h <= 17).length,
    gone = R.flatMap((r) => r.bossGone ?? []).filter((b) => b.h >= 15 && b.h <= 17).length;
  m.bossPmKill = pm.length + left + gone ? pm.length / (pm.length + left + gone) : null;
  m.bossCount = `${noon.length}/${pm.length}/${left}/${gone}`;
  const losses = R.filter((r) => !r.win && !r.stuck);
  m.lateLoss = losses.length ? losses.filter((r) => r.t >= LATE).length / losses.length : null;
  m.hurtPm = med(
    R.filter((r) => pmHours(r).length).map((r) => mean(pmHours(r).map((h) => r.hr[h].hurt / r.maxHp))),
  );
  m.minHpPm = q(
    R.filter((r) => pmHours(r).length).map((r) =>
      Math.max(0, Math.min(...pmHours(r).map((h) => r.hr[h].minHp))),
    ),
    0.1,
  );
  // tek kaynağın alınan hasar payı (damagePlayer kaynağı: gm, bedo, kuyruk = Hayro, can = Performans Müdürü …;
  // temas bu sayaçta yok, toplamda var)
  const src = {};
  let tot = 0;
  for (const r of R) {
    tot += (r.hurt ?? 0) / (r.maxHp || 1);
    for (const [k, v] of Object.entries(r.src ?? {})) src[k] = (src[k] ?? 0) + v;
  }
  const top = Object.entries(src).sort((a, b) => b[1] - a[1])[0];
  m.bossShare = top && tot > 0 ? top[1] / tot : null;
  m.bossShareKey = top?.[0] ?? null;
  const enemy = (p) =>
    med(
      R.map((r) =>
        mean(
          Object.keys(r.hr ?? {})
            .map(Number)
            .filter((h) => inP(h, p) && r.hr[h].n > 0)
            .map((h) => r.hr[h].en / r.hr[h].n),
        ),
      ).filter((x) => x != null),
    );
  m.enemyAm = enemy('am');
  m.enemyNoon = enemy('noon');
  m.enemyPm = enemy('pm');
  // taban (promo.gap) devreye girme: öğleden sonra puan terfilerinin (seviye artan ekran; zarf hariç) kaçı tabanda bekledi
  {
    let n = 0,
      w = 0;
    for (const r of R) {
      const ps = r.promo ?? [];
      for (let i = 1; i < ps.length; i++)
        if (ps[i].lv !== ps[i - 1].lv && inP(ps[i].h, 'pm') && ps[i].w !== undefined) {
          n++;
          if (ps[i].w) w++;
        }
    }
    m.floorPm = n ? w / n : null;
  }
  // ulti dolum süresi (gerçek sn, ateşlemeden hazır olana), medyan
  m.ultiFill = med(R.flatMap((r) => (r.ulFill ?? []).map((x) => x.s)));
  if (FULL) {
    const byP = {};
    for (const r of R) (byP[r.persona] ??= []).push(r.win ? 1 : 0);
    const w = Object.values(byP).map(mean);
    m.spread = w.length > 1 ? Math.max(...w) - Math.min(...w) : null;
  }
  return m;
}

// ---------- hedef karşılaştırma ----------
function rangeOf(id, row) {
  const t = TG.metrics[id];
  if (!t) return null;
  const key = Object.keys(t).find((k) => !k.startsWith('_') && k.split(',').includes(row.prof));
  if (!key) return null;
  let v = t[key];
  if (row.day && v[row.day]) v = v[row.day];
  return v[row.tempo] ?? null;
}
function judge(id, v, rg) {
  if (v == null || Number.isNaN(v)) return 'VERİ YOK';
  const [lo, hi] = rg;
  if ((lo == null || v >= lo) && (hi == null || v <= hi)) return 'OK';
  const near =
    (lo != null && v < lo && (lo - v) / Math.max(Math.abs(lo), 1e-9) <= TG.tol) ||
    (hi != null && v > hi && (v - hi) / Math.max(Math.abs(hi), 1e-9) <= TG.tol);
  return !near && (FULL || TG.hard.includes(id)) ? 'KIRMIZI' : 'UYARI';
}
const fmt = (id, v) =>
  v == null || Number.isNaN(v)
    ? '–'
    : /^(win|bossPmKill|lateLoss|hurtPm|bossShare|spread|floorPm)$/.test(id)
      ? `%${Math.round(v * 100)}`
      : /^minHp/.test(id)
        ? v.toFixed(2)
        : Number.isInteger(v)
          ? String(v)
          : v.toFixed(1);
const fmtR = (id, [lo, hi]) => `${lo == null ? '' : fmt(id, lo)}–${hi == null ? '' : fmt(id, hi)}`;

const out = [];
let reds = 0,
  warns = 0;
for (const row of todo) {
  row.m = measure(row);
  row.checks = [];
  for (const id of Object.keys(TG.metrics)) {
    if (id === 'spread' && !FULL) continue;
    const rg = rangeOf(id, row);
    if (!rg) continue;
    const st = judge(id, row.m[id], rg);
    row.checks.push({ id, v: row.m[id], rg, st });
    if (st === 'KIRMIZI') reds++;
    if (st === 'UYARI') warns++;
  }
  if (row.err) reds++;
}

// ---------- rapor ----------
const sha = (() => {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return '?';
  }
})();
const dirty = (() => {
  try {
    return execSync('git status --porcelain -- game/src', { cwd: root, encoding: 'utf8' }).trim()
      ? ' (+ değişiklik)'
      : '';
  } catch {
    return '';
  }
})();
const dur = Date.now() - t0;
const runs = todo.reduce((a, r) => a + r.runs.length, 0);
out.push(
  '---',
  'title: Denge kapısı raporu',
  'owner: engineer',
  'status: generated',
  `updated: ${new Date().toISOString().slice(0, 10)}`,
  '---',
  '',
);
out.push(`# Denge kapısı (${FULL ? '--full' : 'hızlı'})`, '');
out.push(
  `Kod ${sha}${dirty} · ${todo.length} satır · ${runs} koşu (N=${MODE.n} tohum × 4 persona) · süre ${mmss(dur)} · ` +
    `hedefler data/balance.json targets (balance-spec.md §4) · tolerans %${Math.round(TG.tol * 100)}.`,
  '',
);
out.push(
  FULL
    ? 'Gürültü: N=8 × 4 = 32 koşu/satır, kazanma ±12 puan. Aralık dışı her ölçü KIRMIZI (tolerans içi UYARI).'
    : `Gürültü: N=${MODE.n} × 4 = ${MODE.n * 4} koşu/satır, kazanma oranı ±30 puan. KIRMIZI yalnız sağlam ölçülerde (${TG.hard.join(', ')}); diğerleri UYARI.`,
  '',
);
out.push(`**Sonuç: ${reds ? `KIRMIZI (${reds})` : 'YEŞİL'} · UYARI ${warns}**`, '');
for (const row of todo) {
  out.push(`## ${row.name}`, '');
  out.push(
    `${row.runs.length} koşu · ${row.secs} sn · boss sayımı 12:00 öldü / ös öldü / ös kaldı / ös çekildi: ${row.m.bossCount ?? '–'}` +
      (row.m.bossShareKey ? ` · en büyük hasar kaynağı \`${row.m.bossShareKey}\`` : '') +
      (row.err ? ` · **HATA: ${row.err}** (log ${row.log})` : ''),
    '',
  );
  out.push('| Ölçü | Değer | Hedef | Durum |', '| --- | --- | --- | --- |');
  for (const c of row.checks)
    out.push(`| ${TG.metrics[c.id]._ ?? c.id} | ${fmt(c.id, c.v)} | ${fmtR(c.id, c.rg)} | ${c.st} |`);
  out.push('');
}
const bad = todo.flatMap((r) =>
  r.checks.filter((c) => c.st !== 'OK' && c.st !== 'VERİ YOK').map((c) => ({ r, c })),
);
if (bad.length) {
  out.push('## Aralık dışı', '');
  for (const { r, c } of bad)
    out.push(
      `- ${c.st} · ${r.name} · ${TG.metrics[c.id]._ ?? c.id}: ${fmt(c.id, c.v)} (hedef ${fmtR(c.id, c.rg)})`,
    );
  out.push('');
}
const outDir = process.env.GATE_OUT || path.join(root, 'docs/generated');
mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const md = path.join(outDir, `balance-gate-${stamp}.md`);
writeFileSync(md, out.join('\n'));
writeFileSync(
  md.replace(/\.md$/, '.json'),
  JSON.stringify(
    todo.map(({ runs: rs, ...r }) => ({ ...r, runs: rs })),
    null,
    0,
  ),
);

// konsol özeti
console.log('');
for (const row of todo) {
  const nb = row.checks.filter((c) => c.st === 'KIRMIZI' || c.st === 'UYARI');
  console.log(
    `${nb.some((c) => c.st === 'KIRMIZI') || row.err ? 'KIRMIZI' : nb.length ? 'UYARI  ' : 'OK     '} ${row.name.padEnd(22)}` +
      `sv ${fmt('sv', row.m.sv)} · kazanma ${fmt('win', row.m.win)} · terfi ös ${fmt('gapPmMed', row.m.gapPmMed)}/${fmt('gapPmMin', row.m.gapPmMin)} · boss ös ${fmt('bossPmMed', row.m.bossPmMed)}/${fmt('bossPmMin', row.m.bossPmMin)}` +
      (row.err ? ` · HATA ${row.err}` : ''),
  );
}
for (const { r, c } of bad)
  console.log(`  ${c.st.padEnd(7)} ${r.name} · ${c.id} ${fmt(c.id, c.v)} (hedef ${fmtR(c.id, c.rg)})`);
console.log(
  `\nSonuç: ${reds ? `KIRMIZI (${reds})` : 'YEŞİL'} · UYARI ${warns} · ${runs} koşu · ${mmss(dur)} · rapor ${path.relative(root, md)}`,
);
process.exit(reds ? 1 : 0);
