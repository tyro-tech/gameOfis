#!/usr/bin/env node
// Denge bot kapısı (docs/design/balance-spec.md §7): profil × gün satırlarını (F6B: tek tempo) `balance.mjs` ile koşar, hedef
// aralıklarla (data/balance.json `targets`, şartname §4) karşılaştırır. Satır başına OK / UYARI / KIRMIZI; bir KIRMIZI
// varsa çıkış kodu 1. Hızlı ve tam kip `npm run check`'e girmez (tohum gürültüsü taşır); denge JSON'una ya da denge
// kod yerlerine dokunan iş merge'den önce hızlı kapıyı gösterir. Check'e yalnız nöbetçi girer (G2, spec §7).
//
//   npm run balance:gate              # build + hızlı kip: 3 profil × 3 gün = 9 satır, N=2 × 4 persona (~2,5 dk)
//   npm run balance:gate -- --full    # N=8 + Fazla Mesai satırları (~9 dk); hızlı kipte yalnız sağlam ölçüler
//                                     # (terfi aralığı, boss süresi, sv, taban) KIRMIZI verir, --full'da hepsi
//   npm run balance:sentinel          # = --sentinel, build'siz (check zincirinde game:build'den sonra; ~30 sn)
//   node game/tools/balance-gate.mjs  # build'siz (mevcut game/dist)
// Nöbetçi (--sentinel): yalnız kısa mesai Pzt h1 orta + güçlü (2 satır × N=2 × 4 persona = 16 koşu), yalnız
// SENTINEL.metrics; KIRMIZI yalnız tolerans × 2 dışında (tolerans × 1–2 arası UYARI, check'i durdurmaz). Amaç gürültü
// değil "kapı unutuldu": bant ya da denge büyük kaydığında check kırmızı. Kendi botları dışındakileri beklemez (check
// kilit altında takılmasın); altyapı hatası (çıkış ≠ 0) bir kez tekrar denenir (FLAKY yazar). Rapor işletim sistemi
// geçici klasörüne (docs/generated/'i ve playtest:compare'in "en yeni" raporunu kirletmez; GATE_OUT ile değişir).
// Ortam: OFIS_URL=<sunucu> (verilmezse game/dist üstünde vite preview açılır) · GATE_PAR=4 (makinedeki toplam
// balance.mjs sınırı; başka oturumun botları da sayılır, boş yer açılana kadar bekler) · GATE_ROWS=<süzgeç> (satır adı
// içerir, ör. "kısa Pzt") · GATE_OUT=<klasör> (rapor; varsayılan docs/generated/) · GATE_S0=<tohum> (gün satırlarının
// ilk tohumu; önce/sonra karşılaştırmasında aynı tohum, ör. 1 ve 101) · GATE_PHONE=1|0 (Mülakat satırları telefon
// görünümünde: 402×874 DPR 3, geniş kamera z3; varsayılan balance.json targets.survivor.phone; açıkken zoom ≠
// phoneZoom satırı KIRMIZI yapar, DPR 1 karşılaştırması için GATE_PHONE=0) · GATE_YH=0 (Mülakat "+YH" satırlarını,
// Yan Haklar tam dolu benzetimini, atla; varsayılan targets.survivor.yh varsa koşar) · GATE_SKILL=0 (Mülakat "güçlü usta"
// bilgi satırlarını, SKILL=1 usta bot, atla; varsayılan koşar. Yargılı "Mülakat güçlü" satırı HEP eski botla, Cenk
// 2026-12-18; usta satırı yalnız BİLGİ, KIRMIZI/UYARI/çıkış koduna girmez; balance-spec.md §7) ·
// GATE_FORM=0 (Aday Beyan Formu bilgi satırlarını, targets.survivor.form, atla) ·
// GATE_N=<n> (Mülakat satırlarında tohum sayısı; varsayılan hızlı kapı N, kıyas için 8 = 32 koşu/satır).
// Rapor: docs/generated/balance-gate-<tarih>.md + .json (gitignore). Ses yok (balance.mjs ?test + --mute-audio).
// Belirlenimci: balance.mjs sabit adım + tohum (manual step, süre sınırı simülasyon sn), aynı build aynı sonuç; yük
// yalnız süreyi uzatır.
import { spawn, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runLogged } from './run-logged.mjs';
import { judge as judgeRange, sentinelOf } from './gate-judge.mjs';
import { fmtMetric, hurtBreakdown, measure, shotKeys } from '../src/systems/playtest-metrics.ts';

const here = path.dirname(fileURLToPath(import.meta.url)),
  gameDir = path.resolve(here, '..'),
  root = path.resolve(gameDir, '..');
const FULL = process.argv.includes('--full');
const SENT = process.argv.includes('--sentinel');
if (FULL && SENT) throw new Error('--full ve --sentinel birlikte olmaz');
const BAL = JSON.parse(readFileSync(path.join(gameDir, 'src/data/balance.json'), 'utf8'));
const TG = BAL.targets;
// hasar kaynağı dökümü (F2G): mermi atan boss saldırıları
const SHOT = shotKeys(
  JSON.parse(readFileSync(path.join(gameDir, 'src/data/boss-attacks.json'), 'utf8')).bosses,
);
const SENTINEL = sentinelOf(TG);
const MODE = FULL ? TG.full : SENT ? SENTINEL : TG.quick;
const PAR = SENT ? SENTINEL.rows.length : Math.max(1, +(process.env.GATE_PAR || 4));
const TOL = SENT ? TG.tol * SENTINEL.tolMul : TG.tol;
const PROF_NAME = { zayif: 'zayıf', orta: 'orta', guclu: 'güçlü' };
const DAY_NAME = { pzt1: 'Pzt h1', cum1: 'Cum h1', cum3: 'Cum h3' };

// ---------- satırlar ----------
const rows = [];
const inSentinel = (dk, pk) => SENTINEL.rows.some(([p, d]) => p === pk && d === dk);
// ADR 0022: Survivor = Mülakat Günü (takvimsiz, IV=1): hızlı ve tam kapının Survivor satırları "Mülakat <profil>". Eski
// gün satırları takvim motorunu (Hikâye, ?iv=0) ölçer: nöbetçi onları koşar, hızlı/tam kapıya GATE_DAYS=1 ile girer.
const SV = TG.survivor;
// Mülakat satırları telefon görünümünde (balance.mjs PHONE=1: 402×874 DPR 3 → geniş kamera z3, oyuncunun gördüğü);
// GATE_PHONE=0 eski 393×852 DPR 1 (zoom 1; yalnız doğuş halkası farkı). Varsayılan `targets.survivor.phone`.
// GATE_XENV='{"*":{"OVR":"…"},"zayif":{"DMGX":"1"}}': Mülakat satırlarına ek bot ortamı (profil başına ya da hepsi; ör.
// Yan Haklar tavan benzetimi survivor-mode §7.2). Ezer; yalnız deneme, kapı yargısı aynı bantla.
const IV_XENV = process.env.GATE_XENV ? JSON.parse(process.env.GATE_XENV) : {};
const IV_PHONE = process.env.GATE_PHONE ?? (SV.phone === false ? '0' : '1');
const IV_ZOOM = SV.phoneZoom ?? 3; // telefon görünümünde beklenen zoom (survivor-mode §13: 402 → z3)
// Yan Haklar tam dolu satırları ("Mülakat <profil> +YH"; survivor-mode §7.2): `targets.survivor.yh.env` (UP=max: offer.json
// kalem tavanları kayıtta, etki oyunun offerRun'ından, `cap` dahil); bant `yh.metrics` (yoksa Mülakat bandı).
const YH = SV.yh && process.env.GATE_YH !== '0' ? SV.yh : null;
const DAYS = SENT || process.env.GATE_DAYS === '1';
// Cenk 2026-12-18 ("ölçüm eski botla"): yargılı güçlü satırı eski güçlü botla koşar, %50–70 bandına o tabi olur. Usta
// bot (balance.mjs SKILL=1: kıstırma + evrim farkında kart + yer eşyası arama) ayrı "güçlü usta" satırıdır: yalnız bilgi
// (durum BİLGİ; KIRMIZI/UYARI üretmez, çıkış koduna girmez). Zayıf ve orta satırlar bayt bayt aynı.
const SKILL_ROWS = process.env.GATE_SKILL !== '0';
if (!SENT)
  for (const yh of YH ? [false, true] : [false])
    for (const pk of SV.profiles)
      for (const usta of pk === 'guclu' && SKILL_ROWS ? [false, true] : [false])
        rows.push({
          name: `Mülakat ${PROF_NAME[pk] ?? pk}${usta ? ' usta' : ''}${yh ? ' +YH' : ''}`,
          prof: pk,
          tempo: 'quick',
          day: 'iv',
          iv: true,
          yh,
          info: usta, // bilgi satırı: yargı dışı
          env: {
            ...TG.profiles[pk],
            ...SV.env?.[pk], // Mülakat'a özel profil farkı (targets.survivor.env; gün satırlarının profili aynı kalır)
            IV: '1',
            ...(usta ? { SKILL: '1' } : {}),
            PHONE: IV_PHONE,
            N: String(process.env.GATE_N || MODE.n),
            S0: String(process.env.GATE_S0 || MODE.s0),
            ...(yh ? YH.env : {}),
            ...IV_XENV['*'],
            ...IV_XENV[pk],
          },
        });
// Aday Beyan Formu bilgi satırları (survivor-mode.md §8; Bedo 2026-12-18): `targets.survivor.form.rows` [profil, K] çiftleri
// ("Mülakat orta K5", "Mülakat güçlü K10"), bot FORM=K; yalnız BİLGİ (yargı dışı, çıkış koduna girmez). Hedef
// `form.goal` raporda yazılır. K0 satırları bunlardan etkilenmez. Kapatmak: GATE_FORM=0.
const FORM_ROWS = !SENT && process.env.GATE_FORM !== '0' ? (SV.form?.rows ?? []) : [];
for (const [pk, k] of FORM_ROWS)
  rows.push({
    name: `Mülakat ${PROF_NAME[pk] ?? pk} K${k}`,
    prof: pk,
    tempo: 'quick',
    day: 'iv',
    iv: true,
    yh: false,
    info: true,
    env: {
      ...TG.profiles[pk],
      ...SV.env?.[pk],
      IV: '1',
      PHONE: IV_PHONE,
      N: String(process.env.GATE_N || MODE.n),
      S0: String(process.env.GATE_S0 || MODE.s0),
      ...IV_XENV['*'],
      ...IV_XENV[pk],
      FORM: String(k),
    },
  });
// F6B: tek tempo (ölçü kipi `quick`); satır adı önekleri ("kısa …") GATE_ROWS süzgeçleri bozulmasın diye kalır
for (const [dk, day] of Object.entries(DAYS ? TG.days : {}))
  for (const [pk, env] of Object.entries(TG.profiles)) {
    if (SENT && !inSentinel(dk, pk)) continue;
    rows.push({
      name: `kısa ${DAY_NAME[dk] ?? dk} ${PROF_NAME[pk] ?? pk}`,
      prof: pk,
      tempo: 'quick',
      day: dk,
      env: { ...env, DAY: String(day), N: String(MODE.n), S0: String(process.env.GATE_S0 || MODE.s0) },
    });
  }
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
        ENTRY: 'stay', // 2026-12-18: FM yalnız 18:00 "Kal" ile (başlık girişi kalktı); 1. hafta Cuma + Kal
        // Hikâye FM kazanma = Sabahla (how 'dawn', 2026-12-19): bot 24:00'te eve gitmez, 09:00'a dayanmayı dener
        STAY_NIGHT: '1',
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
  // boş port seçimi ile vite'ın bağlanması arasında başka süreç portu alabilir (paralel kapı/check): 3 deneme
  const freePort = () =>
    new Promise((res) => {
      const s = net.createServer().listen(0, () => {
        const p = s.address().port;
        s.close(() => res(p));
      });
    });
  const startPreview = (port) =>
    new Promise((res, rej) => {
      const sv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { cwd: gameDir });
      const to = setTimeout(() => {
        sv.kill('SIGTERM');
        rej(new Error('vite preview başlamadı (60 sn)'));
      }, 60000);
      sv.stdout.on('data', (d) => {
        if (String(d).includes(String(port))) {
          clearTimeout(to);
          res(sv);
        }
      });
      sv.on('exit', (c) => {
        clearTimeout(to);
        rej(new Error('vite preview çıktı: ' + c));
      });
    });
  for (let a = 1; !server; a++) {
    const port = await freePort();
    try {
      server = await startPreview(port);
      url = `http://localhost:${port}`;
    } catch (e) {
      if (a >= 3) throw e;
      console.log(`vite preview ${a}. deneme: ${e.message}; yeniden`);
    }
  }
}
const stop = () => server?.kill('SIGTERM');
process.on('exit', stop); // hata ile çıkışta da vite preview'ü kapat (check zincirinde asılı sunucu kalmasın)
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
  // kendi işlerimiz PAR'ı geçmesin; başka oturumların botları da sayılır (ps), yer açılana kadar bekle. Nöbetçi
  // başkasını beklemez: check kilit altında koşar, başka oturumun --full kapısı (~9 dk) check'i rehin almasın
  while (mine >= PAR || (!SENT && botsRunning() >= PAR)) await wait(3000);
  mine++;
  const dump = path.join(tmp, `row${i}.json`),
    log = path.join(tmp, `row${i}.log`),
    s = Date.now();
  console.log(`▶ ${row.name}`);
  // runLogged: log diske tamamen boşaldıktan sonra döner (eskiden `exit`te hemen okunuyordu: sahte "ERR yok")
  const once = () =>
    runLogged(
      process.execPath,
      [path.join(here, 'balance.mjs')],
      { cwd: root, env: { ...process.env, ...row.env, OFIS_URL: url, DUMP: dump } },
      log,
    );
  let { code, text: txt } = await once();
  // nöbetçi: altyapı hatası (tarayıcı açılmadı, sayfa zaman aşımı; çıkış ≠ 0) bir kez tekrar. Sayfa hatası
  // (`ERR [...]` dolu, çıkış 0) tekrar edilmez: o gerçek hata
  if (SENT && code !== 0) {
    console.log(`FLAKY ${row.name}: çıkış ${code}, bir kez tekrar (log ${log})`);
    ({ code, text: txt } = await once());
  }
  mine--;
  row.secs = Math.round((Date.now() - s) / 1000);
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
// Ölçü kodu oyuncunun playtest kaydıyla ortak (T23): game/src/systems/playtest-metrics.ts (Node tip silme ile içe aktarılır)
// T30g: son kademe (svMax) silah kademesinden (promo.maxLv)
const measureRow = (row) => ({
  ...measure(row.runs, row.tempo, { spread: FULL, maxLv: BAL.promo.maxLv }),
  ...(row.iv ? measureIv(row.runs) : {}),
});
const med = (a) => {
  const v = a.filter((x) => x != null && !Number.isNaN(x)).sort((x, y) => x - y);
  return v.length
    ? v.length % 2
      ? v[(v.length - 1) / 2]
      : (v[v.length / 2 - 1] + v[v.length / 2]) / 2
    : null;
};
/** Mülakat Günü ölçüleri (DUMP `iv`; survivor-mode.md §2.1, §2.3 kabul). */
function measureIv(runs) {
  const iv = runs.map((r) => r.iv).filter(Boolean);
  if (!iv.length) return {};
  const devs = iv.flatMap((x) => x.log.map((l) => Math.abs(l.t - l.at)));
  return {
    ivRt900: med(iv.map((x) => x.rt900)),
    ivEvDev: devs.length ? +Math.max(...devs).toFixed(2) : null,
    ivBreath: +(iv.reduce((a, x) => a + x.breathPours, 0) / iv.length).toFixed(2),
    ivAlive17: med(iv.map((x) => x.alive17)),
    ivDeathMed: med(runs.map((r) => (r.iv?.done ? 900 : r.t))),
    ivReach: iv.filter((x) => x.done).length / iv.length,
    ivZoom: med(runs.map((r) => r.zoom)), // kamera zoom'u (telefon görünümü 3, DPR 1'de 1)
  };
}

// ---------- hedef karşılaştırma ----------
function rangeOf(id, row) {
  if (row.iv && SV.metrics[id]) {
    const t = (row.yh && YH?.metrics?.[id]) || SV.metrics[id],
      key = Object.keys(t).find((k) => !k.startsWith('_') && k.split(',').includes(row.prof));
    return key ? t[key] : null;
  }
  const t = TG.metrics[id];
  if (!t) return null;
  const key = Object.keys(t).find((k) => !k.startsWith('_') && k.split(',').includes(row.prof));
  if (!key) return null;
  let v = t[key];
  if (row.day && v[row.day]) v = v[row.day];
  return v[row.tempo] ?? null;
}
const judge = (id, v, rg, row) =>
  rg[0] == null && rg[1] == null
    ? 'BİLGİ'
    : judgeRange(v, rg, { tol: TOL, red: row?.iv ? SV.hard.includes(id) : FULL || TG.hard.includes(id) });
const label = (id) => SV.metrics[id]?._ ?? TG.metrics[id]?._ ?? id;
const fmt = (id, v) => (id.startsWith('iv') ? fmtIv(id, v) : fmtMetric(id, v));
function fmtIv(id, v) {
  if (!id.startsWith('iv')) return fmtMetric(id, v);
  if (v == null) return '–';
  return id === 'ivReach' ? `%${Math.round(v * 100)}` : String(+(+v).toFixed(2));
}
const fmtR = (id, [lo, hi]) => `${lo == null ? '' : fmt(id, lo)}–${hi == null ? '' : fmt(id, hi)}`;

const out = [];
let reds = 0,
  warns = 0;
for (const row of todo) {
  row.m = measureRow(row);
  row.checks = [];
  for (const id of new Set([...(row.iv ? Object.keys(SV.metrics) : []), ...Object.keys(TG.metrics)])) {
    if (id === 'spread' && !FULL) continue;
    if (SENT && !SENTINEL.metrics.includes(id)) continue;
    const rg = rangeOf(id, row);
    if (!rg) continue;
    let st = judge(id, row.m[id], rg, row);
    if (row.info) st = 'BİLGİ'; // usta bot satırı: bant dışı olsa da yargıya girmez
    // nöbetçide ölçünün hiç verisi yoksa (ör. 8 koşunun hiçbirinde 12:00 boss'u devrilmedi) bu da büyük kayma
    if (SENT && st === 'VERİ YOK') st = 'KIRMIZI';
    row.checks.push({ id, v: row.m[id], rg, st });
    if (st === 'KIRMIZI') reds++;
    if (st === 'UYARI') warns++;
  }
  // görünüm doğrulaması: telefon görünümü istenen Mülakat satırı z3 değilse ölçüm yanlış kamerada (KIRMIZI)
  if (row.iv && !row.err && IV_PHONE === '1' && row.runs.length && row.m.ivZoom !== IV_ZOOM)
    row.err = `telefon görünümü bekleniyordu, zoom ${row.m.ivZoom ?? '–'} (z${IV_ZOOM} değil)`;
  // nöbetçi: eksik koşu (DUMP yarım) = altyapı ya da oyun hatası
  if (SENT && !row.err && row.runs.length !== MODE.n * 4) row.err = `${row.runs.length}/${MODE.n * 4} koşu`;
  if (row.err && !row.info) reds++;
}
// persona yayılımı profil havuzunda (F2E, balance-spec §15): satır başı N=8/persona kazanma oranı 12,5 puan adımlı ve
// ±%17 gürültülü, 4 personanın farkı eşit güçte bile ~%35 çıkar; yargı profilin tüm gün × tempo satırlarında (N=48)
const pools = [];
if (FULL)
  for (const prof of Object.keys(TG.profiles)) {
    const rg = rangeOf('spread', { prof, tempo: 'pool' });
    const rs = todo.filter((r) => r.prof === prof && r.tempo !== 'ot' && !r.iv);
    if (!rg || !rs.length) continue;
    const runsP = rs.flatMap((r) => r.runs);
    const by = {};
    for (const r of runsP) {
      const c = (by[r.persona] ??= [0, 0]);
      c[0] += r.win ? 1 : 0;
      c[1]++;
    }
    const v = measure(runsP, 'quick', { spread: true }).spread;
    const st = judge('spread', v, rg, null);
    pools.push({ prof, n: runsP.length, by, v, rg, st });
    if (st === 'KIRMIZI') reds++;
    if (st === 'UYARI') warns++;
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
out.push(`# Denge kapısı (${FULL ? '--full' : SENT ? 'nöbetçi' : 'hızlı'})`, '');
out.push(
  `Kod ${sha}${dirty} · ${todo.length} satır · ${runs} koşu (N=${MODE.n} tohum × 4 persona) · süre ${mmss(dur)} · ` +
    `hedefler data/balance.json targets (balance-spec.md §4) · tolerans %${Math.round(TOL * 100)}.`,
  '',
);
out.push(
  FULL
    ? 'Gürültü: N=8 × 4 = 32 koşu/satır, kazanma ±12 puan. Aralık dışı her ölçü KIRMIZI (tolerans içi UYARI).'
    : SENT
      ? `Nöbetçi (balance-spec.md §7): yalnız ${SENTINEL.metrics.join(', ')}; KIRMIZI tolerans × ${SENTINEL.tolMul} (%${Math.round(TOL * 100)}) dışında, içinde UYARI.`
      : `Gürültü: N=${MODE.n} × 4 = ${MODE.n * 4} koşu/satır, kazanma oranı ±30 puan. KIRMIZI yalnız sağlam ölçülerde (${TG.hard.join(', ')}); diğerleri UYARI.`,
  '',
);
out.push(`**Sonuç: ${reds ? `KIRMIZI (${reds})` : 'YEŞİL'} · UYARI ${warns}**`, '');
for (const row of todo) {
  out.push(`## ${row.name}${row.info ? ' (bilgi; yargı dışı)' : ''}`, '');
  const fg = row.env?.FORM ? SV.form?.goal?.[`${row.prof}:${row.env.FORM}`] : null;
  if (fg) out.push(`Aday Beyan Formu hedefi: 18:00 ulaşma %${fg[0] * 100}–${fg[1] * 100} (yargı dışı)`, '');
  out.push(
    `${row.runs.length} koşu · ${row.secs} sn${row.iv ? ` · zoom ${row.m.ivZoom ?? '–'}` : ''} · boss sayımı 12:00 öldü / ös öldü / ös kaldı / ös çekildi: ${row.m.bossCount ?? '–'}` +
      (row.m.bossShareKey ? ` · en büyük hasar kaynağı \`${row.m.bossShareKey}\`` : '') +
      (row.err ? ` · **HATA: ${row.err}** (log ${row.log})` : ''),
    '',
  );
  // FM kazanma (bilgi): balance.mjs `ot.win`, modun tanımıyla (`dawn` Sabahla; `sizi` son saat ya da Sizi Ararız)
  if (row.tempo === 'ot') {
    const ok = row.runs.filter((r) => r.ot && r.ot.min >= 0),
      defs = [...new Set(ok.map((r) => r.ot.def ?? 'dawn'))],
      name = { dawn: 'Sabahla (09:00)', sizi: 'son saat ya da Sizi Ararız' };
    out.push(
      `FM kazanma (${defs.map((d) => name[d] ?? d).join(' / ') || '–'}): ${ok.filter((r) => r.ot.win).length}/${ok.length}` +
        (defs.includes('dawn')
          ? ` · 24:00 eve gidiş ${ok.filter((r) => r.ot.how === 'won' && r.ot.def !== 'sizi').length}/${ok.length} (kazanma sayılmaz)`
          : ''),
      '',
    );
  }
  out.push('| Ölçü | Değer | Hedef | Durum |', '| --- | --- | --- | --- |');
  for (const c of row.checks)
    out.push(`| ${label(c.id)} | ${fmtIv(c.id, c.v)} | ${fmtR(c.id, c.rg)} | ${c.st} |`);
  out.push('');
  // öğleden sonra alınan hasarın kaynağı (F2G; yalnız bilgi, yargı yok): sınıf ve ilk 8 anahtar
  const hb = row.tempo === 'ot' ? null : hurtBreakdown(row.runs, SHOT, 'pm', row.m.hurtPm);
  if (hb) {
    const pc = (x) => `%${(x * 100).toFixed(1)}`;
    out.push(
      `Öğleden sonra hasar kaynağı (hurtPm ${fmt('hurtPm', row.m.hurtPm)}): ` +
        hb.cats.map((c) => `${c.k} ${pc(c.share)}`).join(' · '),
      '',
      '| Kaynak | Sınıf | Pay | hurtPm payı |',
      '| --- | --- | --- | --- |',
      ...hb.rows
        .slice(0, 8)
        .map((x) => `| \`${x.k}\` | ${x.cat} | ${pc(x.share)} | ${x.pm == null ? '–' : pc(x.pm)} |`),
      '',
    );
  }
}
if (pools.length) {
  out.push(`## Persona yayılımı (profil havuzu)`, '');
  out.push(
    '| Profil | Koşu | Persona kazanma | Fark | Hedef | Durum |',
    '| --- | --- | --- | --- | --- | --- |',
  );
  for (const q of pools)
    out.push(
      `| ${PROF_NAME[q.prof] ?? q.prof} | ${q.n} | ${Object.entries(q.by)
        .map(([k, [w, n]]) => `${k} ${w}/${n}`)
        .join(' · ')} | ${fmt('spread', q.v)} | ${fmtR('spread', q.rg)} | ${q.st} |`,
    );
  out.push('');
}
const bad = [
  ...todo.flatMap((r) =>
    r.checks.filter((c) => c.st !== 'OK' && c.st !== 'VERİ YOK' && c.st !== 'BİLGİ').map((c) => ({ r, c })),
  ),
  ...pools
    .filter((q) => q.st !== 'OK' && q.st !== 'VERİ YOK')
    .map((q) => ({
      r: { name: `havuz ${PROF_NAME[q.prof] ?? q.prof}` },
      c: { id: 'spread', v: q.v, rg: q.rg, st: q.st },
    })),
];
if (bad.length) {
  out.push('## Aralık dışı', '');
  for (const { r, c } of bad)
    out.push(`- ${c.st} · ${r.name} · ${label(c.id)}: ${fmtIv(c.id, c.v)} (hedef ${fmtR(c.id, c.rg)})`);
  out.push('');
}
// nöbetçi her check'te koşar: raporu geçici klasöre (docs/generated/ ve playtest:compare'in "en yeni"si kirlenmez)
const outDir = process.env.GATE_OUT || (SENT ? tmp : path.join(root, 'docs/generated'));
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
    `${row.info ? 'BİLGİ  ' : nb.some((c) => c.st === 'KIRMIZI') || row.err ? 'KIRMIZI' : nb.length ? 'UYARI  ' : 'OK     '} ${row.name.padEnd(24)}` +
      (row.iv
        ? `z${row.m.ivZoom ?? '?'} · 18:00 ${fmt('ivRt900', row.m.ivRt900)} sn · ulaşma ${fmt('ivReach', row.m.ivReach)} · ölüm ${fmt('ivDeathMed', row.m.ivDeathMed)} · sapma ${fmt('ivEvDev', row.m.ivEvDev)} · `
        : '') +
      `sv ${fmt('sv', row.m.sv)} · kazanma ${fmt('win', row.m.win)} · terfi ös ${fmt('gapPmMed', row.m.gapPmMed)}/${fmt('gapPmMin', row.m.gapPmMin)} · boss ös ${fmt('bossPmMed', row.m.bossPmMed)}/${fmt('bossPmMin', row.m.bossPmMin)}` +
      (row.err ? ` · HATA ${row.err}` : ''),
  );
}
for (const { r, c } of bad)
  console.log(`  ${c.st.padEnd(7)} ${r.name} · ${c.id} ${fmt(c.id, c.v)} (hedef ${fmtR(c.id, c.rg)})`);
const rel = path.relative(root, md);
console.log(
  `\n${SENT ? 'Nöbetçi' : 'Sonuç'}: ${reds ? `KIRMIZI (${reds})` : 'YEŞİL'} · UYARI ${warns} · ${runs} koşu · ${mmss(dur)} · rapor ${SENT && !reds && !process.env.GATE_OUT ? 'yok (yeşil)' : rel.startsWith('..') ? md : rel}`,
);
// nöbetçi yeşilse geçici klasörü sil (her check'te birikmesin); kırmızıda log ve rapor kalır
if (SENT && !reds && !process.env.GATE_OUT) rmSync(tmp, { recursive: true, force: true });
if (SENT && reds)
  console.log(
    'Denge bandı tolerans × 2 dışında (ya da koşu hatası). Hızlı kapıyı koş: npm run balance:gate; bant mı eskidi, denge mi kaydı: balance-spec.md §7, §11.',
  );
process.exit(reds ? 1 : 0);
