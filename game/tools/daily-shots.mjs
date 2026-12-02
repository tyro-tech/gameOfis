#!/usr/bin/env node
// Faz 3 R21 Günün Vakası önizleme kareleri + uçtan uca kayıt kontrolü: başlık satırı (oynanmadı / oynandı), Vaka
// tutanağı (ilk deneme ×0,5 prim, tekrar denemede 0), kapı kapalıyken satır yok, ilk mesaiden önce satır yok, yarıda
// bırakılan Vaka kaydı geri alır. Telefon 402×874 (DPR 2), iPhone SE 375×667, masaüstü 1280×800. Önce: npm run
// game:build. Sessiz (?test, --mute-audio, of_mute=1). Kullanım: node game/tools/daily-shots.mjs [çıktı klasörü]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const out = path.resolve(process.argv[2] ?? path.join(gameDir, '../docs/ux/playtests/2026-12-02-faz3-daily'));
mkdirSync(out, { recursive: true });
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
// 2. hafta Çarşamba, asıl günün gündemi/lanet seçimi/geçmişi dolu: Vaka bunlara dokunmamalı
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 7,
  gold: 500,
  earned: 1800,
  up: { kidem: 1 },
  runs: 7,
  wins: 5,
  fesih: 2,
  kills: 2400,
  next: null,
  agenda: 'sakin',
  curse: null,
  dayPick: { key: '7:7:pinar', agenda: 'sakin', curses: [] },
  hist: { 'agenda:pinar': ['sakin'], 'mood:pinar': ['yorgun'] },
  stats: { secs: 1500, streak: 2, bestStreak: 3, per: {}, boss: {} },
};
const KEEP = [
  'day',
  'runs',
  'wins',
  'fesih',
  'kills',
  'earned',
  'agenda',
  'curse',
  'dayPick',
  'hist',
  'secim',
  'goals',
  'grade',
  'next',
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
let fail = 0;
const ok = (c, m) => (console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`), c || fail++);
const today = () => {
  const d = new Date(),
    p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
async function page(w, h) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  return pg;
}
const title = async (pg, q, sv) => {
  await pg.goto(`http://localhost:${PORT}/${q}`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, sv);
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
  await pg.waitForTimeout(600);
};
const row = (pg) =>
  pg.evaluate(() => {
    const T = window.__ofis.scene.getScene('Title'),
      r = T.children.getByName('dailyRow');
    if (!r) return null;
    const st = r.getByName('dailyState'),
      bb = r.getBounds();
    return { state: st?.text ?? '', top: bb.top, bottom: bb.bottom };
  });
const disk = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')));
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// karşılaştırma tabanı: Vaka'ya girmeden hemen önceki disk kaydı (başlık R16 hedef göçünü kendisi yazar)
let BASE = SAVE;
// headless kare hızı düşük: tutanak düğmelerinin 450 ms koruması (UI saati) dolana kadar bekle
const armed = (pg) =>
  pg.waitForFunction(
    () =>
      window.__ofis.scene.getScene('UI')?.children.getByName('dailyOver')?.getByName('dailyAgain')?.alpha ===
      1,
    null,
    { timeout: 30000 },
  );
const keptOk = (sv, msg) => {
  const bad = KEEP.filter((k) => !same(sv[k], BASE[k]));
  ok(!bad.length, `${msg}: asıl gün alanları değişmedi ${bad.length ? JSON.stringify(bad) : ''}`);
  ok(
    same({ ...sv.stats, daily: undefined }, { ...BASE.stats, daily: undefined }),
    `${msg}: stats (seri, süre) aynı`,
  );
};
const overT = (pg) =>
  pg.evaluate(() => {
    const U = window.__ofis.scene.getScene('UI'),
      c = U?.children.getByName('dailyOver');
    if (!c) return null;
    const t = (n) => c.getByName(n)?.text ?? '';
    return { score: t('dailyScore'), best: t('dailyBest'), prim: t('dailyPrim'), rule: t('dailyRule') };
  });
const waitOver = (pg) =>
  pg.waitForFunction(() => !!window.__ofis.scene.getScene('UI')?.children.getByName('dailyOver'), null, {
    timeout: 30000,
  });
const gstate = (pg) =>
  pg.evaluate(() => {
    const g = window.__ofis.scene.getScene('Game');
    return {
      daily: g.daily,
      first: g.dailyFirst,
      persona: g.persona,
      quick: g.quick,
      rule: g.rule,
      agenda: g.agenda,
      curse: g.curse,
      contract: g.contract,
      grade: g.grade,
      seed: g.rng.seed,
      gl: !!g.gl,
    };
  });
const end = (pg, win, kills, level) =>
  pg.evaluate(
    ([w, k, l]) => {
      const g = window.__ofis.scene.getScene('Game');
      g.p.kills = k;
      g.p.level = l;
      g.t = w ? 900 : 512;
      g.end(w);
    },
    [win, kills, level],
  );

try {
  const pg = await page(402, 874);
  // --- kapı kapalı: satır yok, düzen bugünkü ---
  await title(pg, '?test', SAVE);
  ok((await row(pg)) === null, 'kapı kapalı (?test): başlıkta Vaka satırı yok');
  await pg.screenshot({ path: path.join(out, '402-title-kapi-kapali.png') });
  // --- ilk mesaiden önce satır yok ---
  await title(pg, '?test&f3=daily', { ...SAVE, runs: 0, day: 0 });
  ok((await row(pg)) === null, 'ilk mesai bitmeden (runs 0) satır yok');
  // --- oynanmadı ---
  await title(pg, '?test&f3=daily', SAVE);
  let r = await row(pg);
  ok(!!r && r.state === 'henüz oynanmadı', `satır: oynanmadı (${JSON.stringify(r)})`);
  await pg.screenshot({ path: path.join(out, '402-title-vaka.png') });
  // --- ilk deneme: başlıktan dokun ---
  BASE = await disk(pg);
  await pg.evaluate(() => window.__ofis.scene.getScene('Title').startDaily());
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 15000 });
  await pg.waitForTimeout(800);
  let g = await gstate(pg);
  ok(
    !!g.daily && g.first && g.persona === g.daily.persona && g.quick && g.rule === g.daily.rule,
    `Vaka run: plan persona/kısa mesai/gün kuralı (${g.daily?.key} ${g.persona} ${g.rule})`,
  );
  ok(
    g.agenda === g.daily.agenda && g.curse === g.daily.curse,
    `gündem + lanet plandan (${g.agenda} / ${g.curse})`,
  );
  ok(g.contract === 'belirsiz' && g.grade === 0 && !g.gl, 'sözleşme Belirsiz, Not yok, hedef sayacı yok');
  ok(g.seed === g.daily.seed && g.daily.key === today(), `tohum tarihten (${g.seed})`);
  const plan1 = g.daily;
  let sv = await disk(pg);
  keptOk(sv, 'run sürerken disk');
  ok(
    same(sv.stats.daily, { last: today(), streak: 1, best: 0 }),
    'deneme kaydı başta yazıldı (ilk deneme harcandı)',
  );
  await end(pg, true, 312, 9);
  await waitOver(pg);
  await pg.waitForTimeout(1200);
  let o = await overT(pg);
  sv = await disk(pg);
  keptOk(sv, 'Vaka sonu');
  const prim1 = sv.gold - SAVE.gold;
  ok(prim1 > 0 && o.prim === `+₺${prim1.toLocaleString('tr-TR')}`, `ilk deneme primi ödendi (${o.prim})`);
  ok(sv.stats.daily.best > 0 && sv.stats.daily.streak === 1, `stats.daily ${JSON.stringify(sv.stats.daily)}`);
  ok(o.best.startsWith('★'), `yeni en iyi satırı (${o.best})`);
  await armed(pg);
  await pg.screenshot({ path: path.join(out, '402-vaka-tutanak.png') });
  // --- tek dokunuşla yeniden deneme ---
  await armed(pg);
  await pg.evaluate(() => {
    const c = window.__ofis.scene.getScene('UI').children.getByName('dailyOver');
    c.getByName('dailyAgain')
      .list.find((o) => o.input)
      .emit('pointerup', {});
  });

  await pg.waitForFunction(
    () => {
      const g = window.__ofis.scene.getScene('Game');
      return g?.daily && !g.over && window.__ofis.scene.isActive('UI');
    },
    null,
    {
      timeout: 15000,
    },
  );
  await pg.waitForTimeout(800);
  g = await gstate(pg);
  ok(
    g.daily && !g.first && g.seed === plan1.seed && g.persona === plan1.persona,
    'tekrar: aynı vaka, ilk deneme değil',
  );
  await end(pg, false, 40, 3);
  await waitOver(pg);
  await pg.waitForTimeout(900);
  o = await overT(pg);
  sv = await disk(pg);
  ok(
    sv.gold === SAVE.gold + prim1 && o.prim === '+₺0',
    `tekrar denemede prim yok (${o.prim}, kasa ${sv.gold})`,
  );
  ok(!o.best.startsWith('★'), `en iyi korunur (${o.best})`);
  keptOk(sv, 'ikinci deneme');
  await armed(pg);
  await pg.screenshot({ path: path.join(out, '402-vaka-tutanak-tekrar.png') });
  // --- Ana menü (Esc) → oynandı satırı ---
  await armed(pg);
  await pg.keyboard.press('Escape');
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 15000 });
  await pg.waitForTimeout(700);
  r = await row(pg);
  ok(!!r && r.state.startsWith('✓ bugün'), `satır: oynandı (${r?.state})`);
  await pg.screenshot({ path: path.join(out, '402-title-vaka-oynandi.png') });
  // --- yarıda bırakılan Vaka: kayıt geri alınır ---
  const before = await disk(pg);
  await pg.evaluate(() => window.__ofis.scene.getScene('Title').startDaily());
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 15000 });
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => {
    const g = window.__ofis.scene.getScene('Game');
    g.scene.stop('UI');
    g.scene.start('Title');
  }); // mola → Ana menü yolu (flow.toTitle)
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 15000 });
  await pg.waitForTimeout(300);
  ok(same(await disk(pg), before), 'yarıda bırakılan Vaka: kayıt aynen geri (prim, en iyi, gün değişmedi)');

  // --- iPhone SE ve masaüstü yerleşimi ---
  for (const [w, h, tag] of [
    [375, 667, '375'],
    [1280, 800, '1280'],
  ]) {
    const p2 = await page(w, h);
    // karşılaştırma: kapı kapalı (satır yok, bugünkü düzen)
    await title(p2, '?test', SAVE);
    await p2.screenshot({ path: path.join(out, `${tag}-title-kapi-kapali.png`) });
    for (const played of [false, true]) {
      const s = played
        ? { ...SAVE, stats: { ...SAVE.stats, daily: { last: today(), streak: 3, best: 1240 } } }
        : SAVE;
      await title(p2, '?test&f3=daily', s);
      const rr = await row(p2);
      const lay = await p2.evaluate(() => {
        const T = window.__ofis.scene.getScene('Title'),
          H = T.scale.height / (window.devicePixelRatio || 1);
        const objs = T.children.list.filter((o) => o.type === 'Container' && o.getBounds);
        return { H, n: objs.length };
      });
      ok(!!rr && rr.bottom <= lay.H, `${tag}: satır ekranda (${JSON.stringify(rr)})`);
      await p2.screenshot({ path: path.join(out, `${tag}-title-vaka${played ? '-oynandi' : ''}.png`) });
    }
    await p2.context().close();
  }
} finally {
  await b.close();
  server.kill();
}
ok(!errs.length, `konsol/sayfa hatası yok ${errs.join(' | ')}`);
console.log(`kareler: ${out}`);
process.exit(fail ? 1 : 0);
