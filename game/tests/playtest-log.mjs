#!/usr/bin/env node
// Playtest kaydı (T23) headless testi. Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// - test modunda kayıt kapalı (of_ptlog = 1 olsa da, ?log olsa da): G.ptlog yok, kayıt yazılmaz
// - zorlanmış kayıt (sahne verisi ptlog: true) ile bir mesai sonuna kadar: of_ptlog_runs'ta tek girdi, ölçüler dolu
// - Ayarlar başlığına 5 dokunuş kaydı açar, "Kayıt ›" paneli son mesaiyi gösterir; "Panoya kopyala" ve "JSON indir"
//   aynı zarfı verir (ekran görüntüleri tests/playtest-toggle.png, tests/playtest-log.png)
// Koşul + üst sınır; sabit süre bütçesi yok. Geçme şartı: tüm kontroller OK ve "ERR []".
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const PORT =
  +process.env.OFIS_PORT ||
  (await new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  }));
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
const stop = () => server.kill('SIGTERM');
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(PORT))) {
      clearTimeout(to);
      res();
    }
  });
  server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
});

const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const errs = [];
const b = await chromium.launch({ args: ['--mute-audio'] });
try {
  const ctx = await b.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 2,
    acceptDownloads: true,
  });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${PORT}` });
  const pg = await ctx.newPage();
  pg.setDefaultNavigationTimeout(120000);
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  const title = async (q = '') => {
    await pg.goto(`http://localhost:${PORT}/?test&modes=0${q}`);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  };
  await title();
  await pg.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ptlog', '1'); // cihazda açık olsa da test modunda kayıt yok
  });
  await title('&log');
  const start = (data) =>
    pg.evaluate((d) => {
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, ...d });
    }, data);
  const waitGame = () =>
    pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 15000 });

  // 1) test modunda kapalı
  await start({});
  await waitGame();
  const off = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    for (let i = 0; i < 200; i++) G.step(1 / 20);
    G.end(false);
    return { rec: G.ptlog, runs: localStorage.getItem('of_ptlog_runs') };
  });
  ok(
    off.rec === null && off.runs === null,
    `test modunda (?test&log, of_ptlog=1) kayıt kapalı (${JSON.stringify(off)})`,
  );

  // 2) zorlanmış kayıt: mesai sonuna kadar (koşul: G.over; üst sınır 1200 sim sn)
  await pg.evaluate(() => window.__ofis.scene.stop('UI'));
  await start({ ptlog: true, seed: 11 });
  await waitGame();
  const run = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      p = G.p,
      dt = 1 / 20;
    let picks = 0,
      screens = 0,
      f = 0;
    for (; f < 1200 / dt && !G.over; f++) {
      if (G.choosing) {
        if (G.pickI === 1) screens++;
        G.choose(G.options[0]);
        picks++;
        continue;
      }
      // basit kaçış: en yakın düşmandan uzaklaş (kayıt için mesai uzasın)
      let vx = 0,
        vy = 0;
      for (const e of G.en) {
        if (e.dead) continue;
        const dx = p.x - e.x,
          dy = p.y - e.y,
          d2 = dx * dx + dy * dy;
        if (d2 < 110 * 110) {
          vx += dx / Math.max(40, d2);
          vy += dy / Math.max(40, d2);
        }
      }
      vx -= p.x * 0.0004;
      vy -= p.y * 0.0004;
      const L = Math.hypot(vx, vy) || 1;
      G.joy = { ox: 0, oy: 0, x: (vx / L) * 44, y: (vy / L) * 44 };
      G.step(dt);
    }
    const runs = JSON.parse(localStorage.getItem('of_ptlog_runs') || '[]');
    return { over: G.over, t: G.t, lv: p.level, picks, screens, secs: f * dt, runs, done: G.ptlog?.done };
  });
  const e = run.runs[0];
  ok(
    run.over && run.runs.length === 1 && run.done,
    `mesai sonunda tek kayıt (t ${Math.round(run.t)}, ${run.runs.length})`,
  );
  if (e) {
    console.log(
      `  kayıt: ${e.persona} ${e.mode} ${e.result} sv ${e.sv} · terfi ${e.run.promo.length} · kart ${e.cards.length} · saat ${Object.keys(e.run.hr).join(',')} · ${JSON.stringify(e.m).length} B ölçü`,
    );
    ok(
      e.persona === 'pinar' && e.mode === 'kisa' && ['win', 'dead'].includes(e.result) && e.sv === run.lv,
      `kayıt: persona, mod, sonuç, sv (${e.persona}/${e.mode}/${e.result}/${e.sv})`,
    );
    ok(
      e.run.promo.length === run.screens && e.cards.length === run.picks && run.screens > 0,
      `terfi ekranı ve kart sayısı oyunla aynı (${e.run.promo.length}/${run.screens}, ${e.cards.length}/${run.picks})`,
    );
    ok(
      Math.abs(e.secs - run.secs) <= 2 && e.run.maxHp > 0 && Object.keys(e.run.hr).length >= 1,
      `süre ve saat sayaçları (${e.secs} ~ ${Math.round(run.secs)} sn)`,
    );
    ok(
      typeof e.m.sv === 'number' &&
        'gapAmMed' in e.m &&
        'minHpPm' in e.m &&
        'ultiFill' in e.m &&
        typeof e.m.minHp === 'number',
      'ölçüler ortak adlarla (sv, gapAmMed, minHpPm, ultiFill, minHp)',
    );
    ok(
      e.week === 1 && e.dayIdx === 0 && typeof e.at === 'string' && !('name' in e),
      `bağlam: hafta/gün, kişisel alan yok (${e.week}/${e.dayIdx})`,
    );
  }

  // 3) Ayarlar → başlığa 5 dokunuş → Kayıt › paneli → kopyala / indir
  await pg.evaluate(() => {
    localStorage.removeItem('of_ptlog');
    window.__ofis.scene.stop('UI');
    window.__ofis.scene.getScene('Game').scene.start('Title');
  });
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 15000 });
  const ui = await pg.evaluate(() => {
    const T = window.__ofis.scene.getScene('Title');
    const all = (list, out = []) => {
      for (const o of list) {
        out.push(o);
        if (o.list) all(o.list, out);
      }
      return out;
    };
    const objs = () => all(T.children.list);
    const txt = (s) => objs().find((o) => o.type === 'Text' && o.text === s && o.visible);
    // Ayarlar düğmesi (container: çerçeve + yazı): telefonda sağ üstte dişli, geniş ekranda alt sırada yazılı
    const btn =
      T.children.getByName('gearBtn') ??
      T.children.list.find((c) => c.list?.some((o) => o.type === 'Text' && o.text === 'Ayarlar'));
    btn.list[0].emit('pointerup');
    const head = objs()
      .filter((o) => o.type === 'Text' && o.text === 'Ayarlar')
      .pop();
    const chip = () => objs().find((o) => o.type === 'Text' && o.text === 'Kayıt ›');
    const before = chip()?.visible;
    for (let i = 0; i < 5; i++) head.emit('pointerup');
    const toast = !!txt('Playtest kaydı: AÇIK');
    const flag = localStorage.getItem('of_ptlog');
    return { before, toast, flag, after: chip().visible };
  });
  await pg.waitForTimeout(150); // bir kare çizilsin (ekran görüntüsü)
  await pg.screenshot({ path: path.join(here, 'playtest-toggle.png') });
  Object.assign(
    ui,
    await pg.evaluate(() => {
      const T = window.__ofis.scene.getScene('Title');
      const all = (list, out = []) => {
        for (const o of list) {
          out.push(o);
          if (o.list) all(o.list, out);
        }
        return out;
      };
      const objs = () => all(T.children.list);
      const c = objs().find((o) => o.type === 'Text' && o.text === 'Kayıt ›'),
        root = c.parentContainer;
      root.list[root.list.indexOf(c) - 1].emit('pointerup');
      return {
        panel: objs().some((o) => o.type === 'Text' && /1 mesai kayıtlı/.test(o.text)),
        row: objs().some((o) => o.type === 'Text' && o.text === 'pinar'),
      };
    }),
  );
  ok(
    ui.before === false && ui.toast && ui.flag === '1' && ui.after,
    `Ayarlar başlığına 5 dokunuş: kayıt açık, "Kayıt ›" çipi görünür (${JSON.stringify(ui)})`,
  );
  ok(ui.panel && ui.row, 'panel: "1 mesai kayıtlı" ve özet satırı');
  await pg.waitForTimeout(150);
  const shot = path.join(here, 'playtest-log.png');
  await pg.screenshot({ path: shot });
  console.log('  ekran görüntüsü', path.relative(process.cwd(), shot));
  const tapBtn = (label) =>
    pg.evaluate((label) => {
      const T = window.__ofis.scene.getScene('Title');
      const all = (list, out = []) => {
        for (const o of list) {
          out.push(o);
          if (o.list) all(o.list, out);
        }
        return out;
      };
      const c = all(T.children.list).find((o) => o.list?.some((x) => x.type === 'Text' && x.text === label));
      c.list[0].emit('pointerup');
    }, label);
  const status = () =>
    pg.evaluate(() => {
      const T = window.__ofis.scene.getScene('Title');
      const all = (list, out = []) => {
        for (const o of list) {
          out.push(o);
          if (o.list) all(o.list, out);
        }
        return out;
      };
      return (
        all(T.children.list).find(
          (o) =>
            o.type === 'Text' &&
            /Panoya kopyalandı|Kopyalanamadı|İndirildi|Paylaşım|İndirilemedi/.test(o.text),
        )?.text ?? ''
      );
    });
  await tapBtn('Panoya kopyala');
  await pg.waitForFunction(() => navigator.clipboard.readText().then((t) => t.startsWith('{')), null, {
    timeout: 10000,
  });
  const clip = JSON.parse(await pg.evaluate(() => navigator.clipboard.readText()));
  ok(
    clip.kind === 'ofis-playtest' &&
      clip.v === 1 &&
      clip.runs.length === 1 &&
      clip.runs[0].run.promo.length === e?.run.promo.length,
    `Panoya kopyala: sürümlü JSON zarfı (${clip.kind} v${clip.v}, ${clip.runs.length} mesai) · "${await status()}"`,
  );
  // indirme yolu (masaüstü tarayıcı; telefonda paylaş sayfası)
  await pg.evaluate(() => {
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
  });
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 10000 }), tapBtn('JSON indir')]);
  const dlPath = path.join(os.tmpdir(), `playtest-log-${PORT}.json`);
  await dl.saveAs(dlPath);
  const file = JSON.parse(fs.readFileSync(dlPath, 'utf8'));
  ok(
    /^ofis-playtest-\d{4}-\d{2}-\d{2}\.json$/.test(dl.suggestedFilename()) &&
      file.runs.length === 1 &&
      JSON.stringify(file.runs) === JSON.stringify(clip.runs),
    `JSON indir: ${dl.suggestedFilename()} panodakiyle aynı · "${await status()}"`,
  );
  fs.rmSync(dlPath, { force: true });
} catch (err) {
  fails.push(String(err));
  console.error(err);
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs.slice(0, 8)));
process.exit(fails.length || errs.length ? 1 : 0);
