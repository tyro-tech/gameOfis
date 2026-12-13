#!/usr/bin/env node
// Statik denge ön kontrolü: wd.json'u oyun koşmadan tarar (birkaç ms).
// Bot kapısının (balance:gate) yerine değil, ondan önce: veri hatası ve uç değerleri yakalar.
// Kullanım: npm run balance:static            (rapor; yalnız FAIL çıkış 1)
//           npm run balance:static -- --json  (makine okunur)
// Hedef bantlar: docs/design/balance-spec.md §3.3 (1) "Ölçek bandı": kademe 1 → son kademe DPS ×4–6,
// evrim ×8–12 (kademe 1'e göre). balance.json promo.maxLv notu: son kademe = eski sv 5.
// Ölçülemeyen silah (bekleme süresi yok: alan, yörünge) "ÖLÇÜLMEDİ" olur; sahte yeşil verilmez.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const BANDS = { tier: [4, 6], evo: [8, 12], outlier: [0.5, 2] };

/** Tek silah DPS'i: hasar × adet / bekleme (balance-spec §3 formülü). Bekleme yoksa null. */
export const dpsAt = (w, i) => {
  const cd = w.cd?.[i];
  const dmg = w.dmg?.[i];
  if (!(cd > 0) || !(dmg > 0)) return null;
  return (dmg * (w.n?.[i] ?? 1)) / cd;
};

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const r1 = (x) => Math.round(x * 10) / 10;
const inBand = (x, [lo, hi]) => x >= lo && x <= hi;

/**
 * @returns {{ rows: object[], findings: {level:'FAIL'|'CONCERNS'|'NOT ASSESSED', id:string, msg:string}[], verdict: string }}
 */
export function analyze(wd) {
  const rows = [];
  const findings = [];
  const add = (level, id, msg) => findings.push({ level, id, msg });

  const bases = Object.entries(wd).filter(([, w]) => !w.evo);
  for (const [id, w] of bases) {
    const tiers = w.dmg?.length ?? 0;
    // Tek düze artış: hasar ve adet düşmez, bekleme uzamaz (veri hatası).
    for (let i = 1; i < tiers; i++) {
      if (w.dmg[i] < w.dmg[i - 1])
        add('FAIL', id, `hasar kademe ${i + 1}'de düşüyor (${w.dmg[i - 1]} → ${w.dmg[i]})`);
      if (w.n && w.n[i] < w.n[i - 1]) add('FAIL', id, `adet kademe ${i + 1}'de düşüyor`);
      if (w.cd && w.cd[i] > w.cd[i - 1]) add('FAIL', id, `bekleme kademe ${i + 1}'de uzuyor`);
    }
    const d1 = dpsAt(w, 0);
    const dN = dpsAt(w, tiers - 1);
    if (d1 == null || dN == null) {
      add('NOT ASSESSED', id, 'bekleme süresi yok (alan/yörünge); statik DPS formülü uygulanmaz, bot ölçer');
      rows.push({ id, name: w.name, d1: null, dN: null, tierX: null, evoX: null });
      continue;
    }
    const tierX = dN / d1;
    if (!inBand(tierX, BANDS.tier))
      add('CONCERNS', id, `kademe çarpanı ×${r1(tierX)} (hedef ×${BANDS.tier.join('–')})`);
    rows.push({ id, name: w.name, d1, dN, tierX, evoX: null });
  }

  for (const [id, w] of Object.entries(wd).filter(([, w]) => w.evo)) {
    const base = wd[w.base];
    if (!base) {
      add('FAIL', id, `evrimin temel silahı yok: ${w.base}`);
      continue;
    }
    const row = rows.find((r) => r.id === w.base);
    const dE = dpsAt(w, 0);
    if (dE == null || !row || row.d1 == null) {
      add('NOT ASSESSED', id, 'evrim ya da temeli statik ölçülemiyor');
      continue;
    }
    if (w.dmg[0] < base.dmg.at(-1))
      add('CONCERNS', id, `evrim hasarı son kademeden düşük (${base.dmg.at(-1)} → ${w.dmg[0]})`);
    if (dE <= row.dN) add('FAIL', id, `evrim DPS'i son kademeden yüksek değil (${r1(row.dN)} → ${r1(dE)})`);
    row.evoX = dE / row.d1;
    row.evoId = id;
    if (!inBand(row.evoX, BANDS.evo))
      add('CONCERNS', id, `evrim çarpanı ×${r1(row.evoX)} (hedef ×${BANDS.evo.join('–')})`);
  }

  // Son kademe uç değerleri: ortak havuz ve personaya özel silahlar ayrı kıyaslanır.
  for (const pool of [rows.filter((r) => !wd[r.id].only), rows.filter((r) => wd[r.id].only)]) {
    const ds = pool.map((r) => r.dN).filter((x) => x != null);
    if (ds.length < 3) continue;
    const m = median(ds);
    for (const r of pool) {
      if (r.dN == null) continue;
      const x = r.dN / m;
      if (!inBand(x, BANDS.outlier))
        add('CONCERNS', r.id, `son kademe DPS ${r1(r.dN)}, havuz medyanının ×${r1(x)}'i`);
    }
  }

  const has = (l) => findings.some((f) => f.level === l);
  const verdict = has('FAIL')
    ? 'FAIL'
    : has('CONCERNS')
      ? 'CONCERNS'
      : rows.some((r) => r.d1 != null)
        ? 'PASS'
        : 'NOT ASSESSED';
  return { rows, findings, verdict };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const wd = JSON.parse(readFileSync(path.join(here, '../src/data/wd.json'), 'utf8'));
  const res = analyze(wd);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    const f = (x) => (x == null ? '—' : String(r1(x)));
    console.log('Statik denge (wd.json; DPS = hasar × adet / bekleme)\n');
    console.log(
      'silah'.padEnd(12),
      'K1 DPS'.padStart(7),
      'son DPS'.padStart(8),
      'kademe×'.padStart(8),
      'evrim×'.padStart(7),
    );
    for (const r of res.rows)
      console.log(
        r.id.padEnd(12),
        f(r.d1).padStart(7),
        f(r.dN).padStart(8),
        f(r.tierX).padStart(8),
        f(r.evoX).padStart(7),
      );
    console.log();
    for (const l of ['FAIL', 'CONCERNS', 'NOT ASSESSED']) {
      const fs = res.findings.filter((x) => x.level === l);
      if (fs.length)
        console.log(`${l} (${fs.length})\n` + fs.map((x) => `  ${x.id}: ${x.msg}`).join('\n') + '\n');
    }
    console.log(
      `Sonuç: ${res.verdict}  (statik; sinerji, pasif ve kart çarpanlarını görmez: denge kararı için balance:gate)`,
    );
  }
  process.exit(res.verdict === 'FAIL' ? 1 : 0);
}
