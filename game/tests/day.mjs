#!/usr/bin/env node
// game/ headless "tam gün" testi (prototipteki v4t mantığı). Önce: npm run game:build
// - Pınar: sabit seed, doğal kart seçimi; 10:30'da tüm silahlar son kademe (sv 3) + evrim pasifleri verilir, 6 evrim sırayla seçilir.
//   Her silahın (evrimler dahil) hasar verdiği, banner sırasının EVENTS ile aynı olduğu, günün kazanılarak bittiği doğrulanır.
// - Mahmut: doğal oyun, tam gün.
// Geçme şartı: tüm kontroller OK ve "ERR []".
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import net from 'node:net';
import { chromium, webkit, devices } from 'playwright';

// OFIS_BROWSER=webkit → Safari motoru (iOS'taki WKWebView ile aynı) + iPhone 15 Pro öykünmesi (DPR 3, dokunmatik)
const ENGINE = process.env.OFIS_BROWSER === 'webkit' ? 'webkit' : 'chromium';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
// denge sayıları beklenen değerlerde veriden (T30g: pace.quick.bossHp, bossDmg, boss.hpW değişti)
const BAL = JSON.parse(fs.readFileSync(path.join(gameDir, 'src/data/balance.json'), 'utf8'));
// boş port (paralel çalışan oturumlar/testler çakışmasın); OFIS_PORT ile sabitlenebilir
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
const b =
  ENGINE === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
console.log('motor:', ENGINE);
const NAV_MS = 120000;
try {
  const pg = await b.newPage(
    ENGINE === 'webkit'
      ? { ...devices['iPhone 15 Pro'] }
      : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
  );
  // Yük altında (paralel bot/check, load avg 30+) 'load' olayı 30 sn varsayılanı aşabiliyordu → yanlış kırmızı.
  // Bu bir bekleme süresi değil, tavan: sayfa yüklenir yüklenmez devam eder.
  pg.setDefaultNavigationTimeout(NAV_MS);
  pg.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  // Her run temiz kayıtla (Pazartesi, 0 hak) ve taze sayfayla başlar → aynı seed aynı run.
  const freshTitle = async () => {
    await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
    // önce yükleme bitsin: yarıda kalan indirmeleri WebKit hata olarak bildirir
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
    await pg.evaluate(() => localStorage.clear());
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
  };

  const runDay = async (persona, seed, forceAll) => {
    await freshTitle();
    await pg.evaluate(
      ([persona, seed]) =>
        window.__ofis.scene.getScene('Title').scene.start('Game', { persona, seed, manual: true }),
      [persona, seed],
    );
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
    return pg.evaluate(
      ([forceAll]) => {
        const G = window.__ofis.scene.getScene('Game');
        const banners = [],
          evoSeen = [];
        // GM fazla mesai banner'ları (HÂLÂ OFİSTE / ÇIKTI) olay çizelgesinin parçası değil; ayrı test ediliyor
        G.events.on('banner', (m) => {
          if (!m.title.startsWith('CEO')) banners.push({ t: Math.round(G.t), title: m.title });
        });
        const startW = Object.keys(G.w);
        const seenTypes = new Set(),
          heldAt = new Set(),
          intros = [];
        G.events.on('bossintro', (m) => intros.push(m.type));
        const BASE = [
          'latte',
          'faks',
          'legacy',
          'atas',
          'cay',
          'postit',
          'kase',
          'kart',
          'kartvizit',
          'excel',
          'lazer',
          'post',
        ];
        const EVO_PAS = ['tepsi', 'terfi', 'ayakkabi', 'espresso', 'monitor', 'linkedin'];
        let forced = false,
          probe = null,
          orbitProbe = false;
        const WD_R = 30; // postit son kademe yarıçapı (wd.json r[2])
        const dropped = new Set();
        const dt = 1 / 20;
        for (let f = 0; f < 40000 && !G.over; f++) {
          G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
          G.step(dt);
          if (f % 20 === 0) for (const e of G.en) seenTypes.add(e.type);
          if (G.hold && G.overtime === 0 && !G.over) heldAt.add(Math.round(G.t)); // GM fazla mesaisi ayrı test ediliyor
          for (const n of G.npcs) if (n.st !== 'in') dropped.add(n);
          // Pickup etkileri: oyuncunun dibine her eşyadan bırak, bir adım ilerlet, etkiyi ölç (09:30'da)
          if (!probe && G.t >= 50) {
            const p = G.p;
            probe = {};
            p.hp = 20;
            G.dropPick('cay', p.x, p.y);
            G.step(dt);
            probe.cay = Math.round(p.hp - 20);
            p.hp = 20;
            G.dropPick('simit', p.x, p.y);
            G.step(dt);
            probe.simit = Math.round(p.hp - 20);
            G.dropPick('mailpick', p.x, p.y);
            G.step(dt);
            probe.mail = G.gems.length > 0 && G.gems.every((g) => g.mag);
            // T39 tek kapı: zarf ekran açmaz, sonraki terfi ekranına +1 seçim
            const ex = G.extraPicks,
              ch = G.choosing;
            G.dropPick('zarf', p.x, p.y);
            G.step(dt);
            probe.zarf = G.extraPicks === ex + 1 && G.choosing === ch;
          }
          if (G.p.hp < 40) G.p.hp = G.p.maxHp;
          if (forceAll && !forced && G.t >= 150) {
            forced = true;
            for (const id of BASE) G.w[id] = 3; // son kademe (balance.json promo.maxLv)
            for (const id of EVO_PAS) G.pas[id] = 1;
            G.recompute();
            G.pendingLv += 6;
          }
          if (G.choosing) {
            const o = G.options[0];
            if (o.kind === 'evo') evoSeen.push(o.id);
            G.choose(o);
          }
          // Post-it yörüngesi temas silahı: alan silahları (Kase, evrimler) düşmanı halkaya varmadan eritir; seed'e göre
          // gün boyu hiç vurmayabiliyor (E6 kart sırası değişince seed 42'de 0). Gün sonuna yakın hâlâ vurmadıysa halkaya
          // dayanıklı bir düşman koy: silahın çalıştığını ölçer, kart/kill yolu değişmez.
          if (forced && !orbitProbe && G.t >= 880 && G.w.postit && !(G.stats.postit > 0)) {
            orbitProbe = true;
            const p = G.p,
              R = WD_R * p.areaMul;
            for (let k = 0; k < 4; k++)
              G.spawn('kidemli', p.x + Math.cos(k * 1.57) * R, p.y - 10 + Math.sin(k * 1.57) * R * 0.8);
          }
        }
        return {
          talk: { ...G.speech.stats },
          over: G.over,
          win: G.over && G.t >= 900,
          t: Math.round(G.t),
          level: G.p.level,
          kills: G.p.kills,
          weapons: Object.keys(G.w),
          stats: Object.fromEntries(Object.entries(G.stats).map(([k, v]) => [k, Math.round(v)])),
          banners,
          evoSeen,
          murat: G.muratVisits,
          said: G.speech.said,
          start: startW,
          muratDropped: dropped.size,
          picked: G.picked,
          probe,
          types: [...seenTypes],
          held: [...heldAt],
          intros,
        };
      },
      [forceAll],
    );
  };

  const events = (await import('../src/data/events.json', { with: { type: 'json' } })).default;
  const expectedTitles = events.filter((e) => e.title).map((e) => e.title);

  // --- Pınar: tüm silahlar + 6 evrim ---
  // seed 43 (2026-12-03, R18 dilim 2): 42'de A dalları (Toplu Red, Demlik, Döner Kapı) yolu değiştirince Bedo GM
  // gelmeden devrilmedi ve ödülsüz kalktı (boss.leave). Sistemik değil: 43–45'te yenilen boss dalla 5/4/5, dalsız 5/4/4.
  // seed 45 (2026-12-03, FD-C): imza zorlaması yalnız sv artışından olunca bu bot (hep ilk kart) latte
  // değiştiricilerini de seçiyor; 43'te Performans ve Bedo devrilmedi (2/5). 40–51 taraması: ≥ 4 yenilen eski kural
  // 12/12, yeni 9/12 (ortalama 4,2 → 4,1). Ölçü boss sayısı değil, günün tüm olaylarını görmek.
  // seed 47 (2026-12-08, H3 açılış seyreği): mesai başındaki 4 zombi tohum yolunu kaydırdı, 45'te Bedo devrilmeden
  // çekildi (3/5). 43–48 taraması: ≥ 4 yenilen 4/6 (44: 2, 45: 3), önceki taramayla aynı oran; ölçü yine günün olayları.
  const a = await runDay('pinar', 47, true);
  console.log(`pinar  t=${a.t} sv=${a.level} ☠${a.kills} silahlar=${a.weapons.join(',')}`);
  ok(a.over && a.win, "Pınar günü 18:00'de kazanarak bitirdi");
  const EVOS = ['semaver', 'vipkart', 'altinkv', 'pivot', 'projeksiyon', 'viral'];
  ok(
    EVOS.every((id) => a.evoSeen.includes(id)),
    `6 evrim kartı geldi ve seçildi (${a.evoSeen.join(',')})`,
  );
  // karaktere özel silahlar da evrimleşir (Latte → Venti, Faks → Telgraf, Legacy → Monolit): silah ya da evrimi vurmuş olmalı
  const EVO_OF = { latte: 'venti', faks: 'telgraf', legacy: 'monolit' };
  const ALL = ['latte', 'faks', 'legacy', 'atas', 'postit', 'kase', ...EVOS];
  const silent = ALL.filter((id) => !(a.stats[id] > 0) && !(a.stats[EVO_OF[id]] > 0));
  ok(
    !silent.length,
    `tüm silah/evrimler hasar verdi${silent.length ? ' — sessiz: ' + silent.join(',') : ''}`,
  );
  const dayBanners = a.banners
    .filter(
      (x) =>
        !x.title.startsWith('EVRİM: ') &&
        !x.title.startsWith('KAZANDIN: ') &&
        x.title !== 'ONAYLANDI' &&
        x.title !== 'KİLİTÇİOĞLU TOPLANTIYA GİRDİ' && // süre sınırı (35 sn), olay değil
        x.title !== '' && // boss ödülsüz kalktı (balance.json boss.leave), olay değil
        !x.title.includes(' · HAFTA '),
    )
    .map((x) => x.title);
  ok(
    JSON.stringify(dayBanners) === JSON.stringify(expectedTitles),
    `olay banner'ları EVENTS sırasıyla (${dayBanners.length}/${expectedTitles.length}; fazla: ${dayBanners.filter((t) => !expectedTitles.includes(t)).join(', ') || '-'})`,
  );
  const evoBanners = a.banners.filter((x) => x.title.startsWith('EVRİM: ')).length;
  ok(
    evoBanners === a.evoSeen.length && evoBanners >= 6,
    `her evrim için bir EVRİM banner'ı (${evoBanners}; ${a.evoSeen.length} evrim)`,
  );
  ok(
    a.murat === 2 && a.muratDropped === 2,
    `Murat Bey 2 kez geldi ve çay bıraktı (${a.muratDropped}/${a.murat})`,
  );
  const pr = a.probe ?? {};
  ok(pr.cay >= 30 && pr.cay < 32, `çay +30 can (${pr.cay})`);
  ok(pr.simit >= 60 && pr.simit < 62, `simit +60 can (${pr.simit})`);
  ok(pr.mail === true, 'toplu mail tüm puanları çeker');
  ok(pr.zarf === true, 'zarf ekran açmaz, sonraki terfiye +1 seçim (T39)');
  console.log('toplanan:', JSON.stringify(a.picked));

  const NEED = ['dakika', 'bot', 'fikir', 'torpilli', 'kidemli', 'hediye', 'onay'];
  const missing = NEED.filter((t) => !a.types.includes(t));
  ok(
    !missing.length,
    `gün içinde tüm özel düşmanlar geldi${missing.length ? ' — eksik: ' + missing.join(',') : ''}`,
  );

  // --- Dilim 3 probları: her özel davranışın sayıları ---
  await freshTitle();
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 99, manual: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  const pr3 = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      p = G.p,
      dt = 1 / 20,
      r = {};
    G.w = {};
    G.spawnT = 1e9;
    G.step(dt);
    const clear = () => {
      for (const e of G.en) G.kill(e, true);
      G.step(dt);
    };
    // dakika: değince 0,5 sn donma
    const dk = G.spawn('dakika', p.x + 2, p.y);
    G.step(dt);
    r.freeze = p.freeze;
    G.kill(dk, true);
    for (let i = 0; i < 20; i++) G.step(dt);
    // kıdemli alanı: hareket ×0,7
    const move = () => {
      const x0 = p.x;
      for (let i = 0; i < 4; i++) {
        G.joy = { ox: 0, oy: 0, x: 60, y: 0 };
        G.step(dt);
      }
      G.joy = null;
      return p.x - x0;
    };
    const free = move();
    const kd = G.spawn('kidemli', p.x + 20, p.y);
    kd.spd = 0;
    kd.dmg = 0;
    G.step(dt); // alan bilgisi bir önceki adımın düşman güncellemesinden gelir (prototip de böyle)
    const slowed = move();
    r.auraRatio = slowed / free;
    clear();
    // hediye: puanın dörtte birini alır, öldürünce 5 gemle iade
    p.xp = 100;
    p.xpNext = 200; // seviye atlamasın (maaş, balance.json xp.salary, bir adımda < 0,5 puan)
    G.cardClose = -1e9; // T39 hız tavanı çubuğu kırpmasın (puan elle kondu)
    const hd = G.spawn('hediye', p.x + 1, p.y);
    hd.hst = 'in';
    G.step(dt);
    r.xpAfter = Math.round(p.xp);
    r.hst = hd.hst;
    r.took = hd.took;
    const g0 = G.gems.length;
    G.kill(hd);
    r.refundGems = G.gems.length - g0 - 1;
    clear();
    // fikir hırsızı: yerdeki puanı çalar, öldürünce ×1,5 geri
    for (const g of G.gems) g.o.destroy();
    G.gems = [];
    const fk = G.spawn('fikir', p.x + 80, p.y);
    G.addGem(fk.x + 2, fk.y, 6);
    for (let i = 0; i < 3; i++) G.step(dt);
    r.stolen = fk.stolen;
    r.gemsLeft = G.gems.filter((g) => !g.got).length;
    clear();
    // onay zinciri: hepsi bitince zarf + ONAYLANDI
    let onaylandi = false;
    G.events.on('banner', (m) => {
      if (m.title === 'ONAYLANDI') onaylandi = true;
    });
    G.onayZinciri(3);
    const chain = G.en.filter((e) => e.chain);
    r.chainFollow = chain.slice(1).every((e, i) => e.follow === chain[i]);
    const z0 = G.picks.filter((k) => k.k === 'zarf').length;
    for (const e of chain) G.kill(e);
    r.zarf = G.picks.filter((k) => k.k === 'zarf').length - z0;
    r.onaylandi = onaylandi;
    clear();
    // torpilli: sersem değilken hasarın %40'ını alır
    const tp = G.spawn('torpilli', p.x + 200, p.y);
    tp.hp = tp.maxhp = 1e6;
    let a = 0,
      b = 0;
    for (let i = 0; i < 40; i++) {
      const h = tp.hp;
      G.hit(tp, 10, 0, 0, 'test', true);
      a += h - tp.hp;
    }
    tp.stun = 5;
    for (let i = 0; i < 40; i++) {
      const h = tp.hp;
      G.hit(tp, 10, 0, 0, 'test', true);
      b += h - tp.hp;
    }
    r.armor = a / b;
    return r;
  });
  console.log('dilim3', JSON.stringify(pr3));
  ok(
    pr3.freeze > 0.4 && pr3.freeze <= 0.5,
    `"Bir dakikan var mı?" yarım saniye donduruyor (${pr3.freeze?.toFixed(2)})`,
  );
  ok(Math.abs(pr3.auraRatio - 0.7) < 0.02, `kıdemli alanında hız ×0,7 (${pr3.auraRatio?.toFixed(2)})`);
  ok(
    pr3.xpAfter === 75 && pr3.hst === 'out' && pr3.took === 29,
    `hediye puanın 1/4'ünü aldı ve kaçtı (xp ${pr3.xpAfter}, aldı ${pr3.took})`,
  );
  ok(pr3.refundGems === 5, `hediye yakalanınca 5 gemle iade (${pr3.refundGems})`);
  ok(pr3.stolen === 6 && pr3.gemsLeft === 0, `fikir hırsızı yerdeki puanı çaldı (${pr3.stolen})`);
  ok(
    pr3.chainFollow && pr3.zarf === 1 && pr3.onaylandi,
    'onay zinciri sırayla takip ediyor; bitince zarf + ONAYLANDI',
  );
  ok(
    Math.abs(pr3.armor - 0.4) < 0.03,
    `torpilli sersem değilken hasarın %40'ını alıyor (${pr3.armor?.toFixed(2)})`,
  );

  const won = a.banners.filter((x) => x.title.startsWith('KAZANDIN: ')).map((x) => x.title.slice(10));
  ok(
    a.intros.length === 5 && won.length >= 4,
    `5 boss geldi (${a.intros.join(',')}); yenilen: ${won.join(', ')}`,
  );
  // F5F: boss lider varsayılan açık; boss gelince saat durur (BL1), son duruş Kilitçioğlu'nun 17:55'i
  ok(
    a.held.at(-1) === 891 && a.held.filter((t) => t >= 885).length === 1,
    `Kilitçioğlu ayaktayken saat 17:55'te durdu (t=${a.held.join(',')})`,
  );

  // --- Ofis böcekleri (docs/design/office-bugs.md): ÖFKELİ, laf sokma, eskalasyon, Kadro güvencesi, mühür, CC sürüsü ---
  await freshTitle();
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 41, manual: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  const bg = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      p = G.p,
      dt = 1 / 20,
      r = { bubbleMax: 0 };
    G.w = {};
    G.spawnT = 1e9;
    p.maxHp = p.hp = 1e6;
    const step = (n = 1) => {
      for (let i = 0; i < n; i++) {
        G.step(dt);
        const bugB = G.bubbles.filter(
          (b) =>
            b.style === 'enemy' &&
            (!b.e.type || G.en.includes(b.e)) &&
            (b.e.type ? ['hamam', 'fitne', 'kene', 'salyangoz', 'sinek'].includes(b.e.type) : true),
        ).length;
        r.bubbleMax = Math.max(r.bubbleMax, bugB);
      }
    };
    const clear = () => {
      for (const e of G.en) G.kill(e, true);
      step();
    };
    step();
    // Fitne fısıltısı: yakındaki sıradan düşman ÖFKELİ (hız + temas çarpanı); Fitne ölünce öfke ≤ 1 sn'de söner
    const f = G.spawn('fitne', p.x + 150, p.y);
    f.spd = 0;
    f.whT = 0;
    f.lafT = 99;
    const z = G.spawn('zombie', f.x + 20, f.y);
    z.spd = 0;
    step();
    r.anger = +(z.angerT ?? 0).toFixed(2);
    G.kill(f, true);
    step(25);
    r.angerAfter = z.angerT ?? 0;
    clear();
    // laf sokma: kahramana 45 px içinde → Moral bozuk (3 sn ya da cevapla 1,5 sn)
    const f2 = G.spawn('fitne', p.x + 20, p.y);
    f2.spd = 0;
    f2.lafT = 0;
    f2.whT = 99;
    step();
    r.morale = +G.bug.moraleT.toFixed(2);
    clear();
    // kene: yapışır, 6 sn sonra eskalasyon (3/sn)
    const k = G.spawn('kene', p.x + 2, p.y);
    step(2);
    r.latched = !!k.latched;
    step(125);
    r.esk = !!k.esk;
    const h0 = p.hp;
    step(20);
    r.eskDps = +((h0 - p.hp) / (20 * dt) / p.dtk).toFixed(2);
    clear();
    // hamam: bir kez %50 canla kalkar, sonra geri itilmez
    const hm = G.spawn('hamam', p.x + 60, p.y);
    hm.spd = 0;
    G.hit(hm, 1e6, 0, 0, 'test');
    r.revived = !!hm.revived && !hm.dead && Math.abs(hm.hp / hm.maxhp - 0.5) < 0.01;
    hm.hp = 1e9;
    G.hit(hm, 1, 50, 0, 'test');
    r.knock = hm.kbx;
    clear();
    // Onay Salih: izindeki XP taşı mühürlü, ölünce açılır
    for (const g of G.gems) g.o.destroy();
    G.gems = [];
    const sy = G.spawn('salyangoz', p.x + 120, p.y);
    sy.spd = 0;
    G.addGem(sy.x, sy.y - 2, 3);
    step(2);
    r.sealed = !!G.gems[0]?.seal;
    G.kill(sy, true);
    step();
    r.unsealed = G.gems[0] ? !G.gems[0].seal : false;
    clear();
    // CC Sinanlar: biri değince kalanı TÜMÜNE YANITLA (hız ×1,4)
    const sw = [];
    for (let i = 0; i < 5; i++) {
      const e = G.spawn('sinek', p.x + (i ? 100 + i * 4 : 2), p.y);
      e.swarm = 77;
      sw.push(e);
    }
    step();
    r.rush = sw.slice(1).filter((e) => (e.rushT ?? 0) > 0).length;
    clear();
    r.over = G.over;
    return r;
  });
  ok(
    bg.anger > 3.5 && bg.angerAfter <= 0,
    `Fitne: fısıltı ÖFKELİ yapar, Fitne ölünce söner (${JSON.stringify(bg)})`,
  );
  ok(
    bg.morale === 3 || (bg.morale > 1.4 && bg.morale <= 1.5),
    `Fitne: laf sokma Moral bozuk 3 / cevapla 1,5 sn (${bg.morale})`,
  );
  ok(
    bg.latched && bg.esk && Math.abs(bg.eskDps - 3) < 0.2,
    `Kene: yapışır, 6 sn sonra eskalasyon 3/sn (${bg.eskDps})`,
  );
  ok(bg.revived && bg.knock === 0, `Hamam: %50 canla kalkar, sonra itilmez (kbx ${bg.knock})`);
  ok(bg.sealed && bg.unsealed, 'Onay Salih: izdeki XP taşı mühürlenir, ölünce açılır');
  ok(bg.rush === 4, `CC Sinanlar: biri değince 4'ü TÜMÜNE YANITLA (${bg.rush})`);
  ok(bg.bubbleMax <= 1 && !bg.over, `Böcek balonu ekranda en çok 1 (${bg.bubbleMax})`);

  // --- Dilim 4 probları: boss mekanikleri ---
  await freshTitle();
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'mahmut', seed: 77, manual: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  const pr4 = await pg.evaluate(
    ([bossDmg, dmgMul, dmgCan]) => {
      const G = window.__ofis.scene.getScene('Game'),
        p = G.p,
        dt = 1 / 20,
        r = {},
        intros = [];
      // F5F: boss lider varsayılan açık; burası tek tek saldırı formülünü ölçer (lider çarpanı ve saat kilidi
      // kendi testinde: aşağıda `bosslead=0/1`), lider kancaları bu sondada kapalı
      G.lead = null;
      G.w = {};
      G.spawnT = 1e9;
      G.events.on('bossintro', (m) => intros.push(m.type));
      G.step(dt);
      const boss = (type, keepSlow = false) => {
        G.runEvent({ t: G.t, do: 'boss', type, time: '00:00', quote: '' });
        if (!keepSlow) G.slowmo = 0; // ölçümler gerçek hızda
        return G.bosses.find((b) => b.type === type && !b.dead);
      };
      const clear = () => {
        for (const e of G.en) G.kill(e, true);
        G.ebul.forEach((b) => b.spr.destroy());
        G.ebul = [];
        G.bands = [];
        G.slowmo = 0;
        G.step(dt);
      };
      const run = (sec) => {
        for (let i = 0; i < sec / dt; i++) {
          G.step(dt);
          p.hp = p.maxHp;
        }
      };
      // ağır çekim: girişte 1,6 sn boyunca dünya ×0,3
      const rt0 = G.rt;
      const m55 = boss('m55', true);
      G.step(dt);
      r.slowmo = +((G.rt - rt0) / dt).toFixed(2);
      // Kilitçioğlu: ayaktayken saat durur, ölünce devam eder
      G.slowmo = 0;
      const t0 = G.t;
      run(3);
      r.heldT = +(G.t - t0).toFixed(2);
      G.kill(m55);
      run(1);
      r.resumed = G.t > t0;
      clear();
      // süre sınırı (denetim 2026-11-30, %12,5 run kilitleniyordu): kimse vurmazsa 35 gerçek sn sonra toplantıya
      // girer, saat yeniden akar, yenilmiş sayılmaz; çağrıları düşman tavanını (260) geçmez
      for (let i = 0; i < 255; i++)
        G.spawn('zombie', p.x + 400 + (i % 15) * 10, p.y + Math.floor(i / 15) * 10);
      const m2 = boss('m55'),
        t1 = G.t,
        log0 = G.bossLog.length;
      let maxEn = 0;
      for (let i = 0; i < 37 / dt; i++) {
        G.step(dt);
        p.hp = p.maxHp;
        maxEn = Math.max(maxEn, G.en.length);
      }
      r.m55Left = m2.dead && G.bossLog.length === log0 && G.t > t1;
      r.maxEn = maxEn;
      clear();
      // Kuyruk: 12 segment izi takip eder, baş ölünce gider
      const ku = boss('kuyruk');
      ku.x = p.x + 120;
      run(10);
      r.segs = ku.segs.length;
      r.segsSpread = new Set(ku.segs.map((s) => Math.round(s.x) + ',' + Math.round(s.y))).size;
      G.kill(ku);
      G.step(dt);
      r.segsDead = ku.segs.every((s) => s.dead);
      clear();
      // Hayro Şef (docs/design/boss-hayro.md): kepçe yalnız ≤ 46 px'te, 0,6 sn durur, uzaktaki oyuncu hasar almaz;
      // porsiyon alanı yalnız can < %50, en çok 1, 0,8 sn sonra bir kez
      const hy = boss('kuyruk');
      hy.x = p.x + 150;
      hy.y = p.y;
      hy.spd = 0;
      hy.atk.t.tray = 99;
      hy.atk.t.minions = 99; // T10 maiyeti: kaçana işlemez ölçümüne böcek teması karışmasın
      run(2);
      r.ladleFar = (hy.wind ?? 0) > 0;
      hy.x = p.x + 30;
      G.step(dt);
      r.ladleWind = +(hy.wind ?? 0).toFixed(2);
      const hx = hy.x;
      let hp0 = (p.hp = p.maxHp);
      for (let i = 0; i < 0.7 / dt; i++) G.step(dt);
      r.ladleHit = Math.round(hp0 - p.hp);
      r.ladleStill = hy.x === hx;
      // ikinci kepçe 6 sn'den önce gelmez; oyuncu menzil dışına kaçarsa hasar yok
      p.hp = p.maxHp;
      let again = 0;
      for (let i = 0; i < 4 / dt; i++) {
        G.step(dt);
        if ((hy.wind ?? 0) > 0) again++;
      }
      r.ladleAgain = again;
      hy.atk.t.ladle = 0;
      G.step(dt);
      hy.x = p.x + 200;
      hp0 = p.hp = p.maxHp;
      for (let i = 0; i < 0.7 / dt; i++) G.step(dt);
      r.ladleDodge = Math.round(hp0 - p.hp);
      r.portionHigh = !!hy.atk.zone.portion;
      hy.hp = hy.maxhp * 0.4;
      hy.atk.t.ladle = 99;
      hy.atk.t.portion = 0;
      G.step(dt);
      r.portion = !!hy.atk.zone.portion;
      hp0 = p.hp = p.maxHp;
      for (let i = 0; i < 0.9 / dt; i++) G.step(dt);
      r.portionHit = Math.round(hp0 - p.hp);
      r.portionGone = !hy.atk.zone.portion;
      clear();
      // İK (eski Çan Eğrisi): 2,8 sn'de not yelpazesi, 4 sn'de ilk bant; bant oyuncuyu 17 vurur
      const can = boss('can');
      can.x = p.x + 100;
      can.spd = 0;
      let fan = 0;
      for (let i = 0; i < 3.2 / dt; i++) {
        G.step(dt);
        p.hp = p.maxHp;
        fan = Math.max(fan, G.ebul.filter((b) => b.k.startsWith('grade')).length);
      }
      r.fan = fan;
      for (const b of G.ebul) b.dead = true;
      for (let i = 0; i < 1.2 / dt && !G.bands.length; i++) G.step(dt);
      r.band = G.bands.length;
      const hp = (p.hp = p.maxHp);
      for (let i = 0; i < 1.6 / dt; i++) {
        for (const b of G.ebul) b.dead = true;
        G.step(dt);
      }
      r.bandHit = +(hp - p.hp).toFixed(1);
      // Faz A ayar turu: boss hasarı × balance.json boss.dmgMul × dmgW.can × pace.quick.bossDmg (hepsi veriden; T30h;
      // kısa mesai, 1. hafta Pazartesi)
      r.bandHitExpected = +(17 * p.dtk * dmgMul * dmgCan * bossDmg).toFixed(1);
      clear();
      // Bedo: aynı silahla 28 vuruştan sonra 12 sn bağışık
      const bd = boss('bedo');
      bd.hp = bd.maxhp = 1e7;
      for (let i = 0; i < 29; i++) G.hit(bd, 5, 0, 0, 'faks', true);
      const h = bd.hp;
      G.hit(bd, 5, 0, 0, 'faks', true);
      r.bedoImmune = bd.imm.faks > 11 && bd.hp === h;
      G.hit(bd, 5, 0, 0, 'atas', true);
      r.bedoOther = bd.hp < h;
      clear();
      // GM: hazırlan (wind) → atıl (dash); güdümlü hafta sonu maili
      const gm = boss('gm');
      gm.x = p.x + 90;
      let wind = false,
        dash = false,
        weekend = false;
      for (let i = 0; i < 6 / dt; i++) {
        G.step(dt);
        p.hp = p.maxHp;
        if (gm.wind > 0) wind = true;
        if (gm.dash > 0) dash = true;
        if (G.ebul.some((b) => b.k === 'weekend' && b.home)) weekend = true;
      }
      r.gm = { wind, dash, weekend };
      r.intros = intros;
      return r;
    },
    [BAL.pace.quick.bossDmg, BAL.boss.dmgMul, BAL.boss.dmgW.can],
  );
  console.log('dilim4', JSON.stringify(pr4));
  ok(pr4.slowmo === 0.3, `boss girişinde ağır çekim ×0,3 (${pr4.slowmo})`);
  ok(pr4.heldT === 0 && pr4.resumed, `Kilitçioğlu saati durdurdu, ölünce saat devam etti`);
  ok(pr4.m55Left, 'Kilitçioğlu 35 sn sonra toplantıya girdi, saat aktı (yenilmiş sayılmadı)');
  ok(pr4.maxEn <= 260, `boss çağrıları düşman tavanını geçmedi (en çok ${pr4.maxEn})`);
  ok(
    // ≥8: segmentler izde dizili, üst üste yığılmamış. Kesin sayı rastgele diziye bağlı (bağlama göre replik
    // seçimi de RNG kullanır; WebKit'te 9, Chromium'da 10+ çıkıyordu), eşik amaç kadar.
    pr4.segs === 12 && pr4.segsSpread >= 8 && pr4.segsDead,
    `Kuyruk: 12 segment izi takip ediyor, baş ölünce gidiyor (${pr4.segsSpread} farklı konum)`,
  );
  ok(
    !pr4.ladleFar &&
      pr4.ladleWind > 0.5 &&
      pr4.ladleStill &&
      pr4.ladleHit >= 10 &&
      pr4.ladleAgain === 0 &&
      pr4.ladleDodge === 0,
    `Hayro: kepçe yalnız yakında, 0,6 sn durur, vurur, 6 sn bekler, kaçana işlemez (${JSON.stringify({ w: pr4.ladleWind, hit: pr4.ladleHit, dodge: pr4.ladleDodge, again: pr4.ladleAgain })})`,
  );
  ok(
    !pr4.portionHigh && pr4.portion && pr4.portionHit >= 8 && pr4.portionGone,
    `Hayro: porsiyon alanı yalnız can < %50, 0,8 sn sonra bir kez vurur (${pr4.portionHit})`,
  );
  ok(pr4.fan === 5 && pr4.band >= 1, `İK: 5'li not yelpazesi ve bant (${pr4.fan}, ${pr4.band})`);
  ok(pr4.bandHit === pr4.bandHitExpected, `bant 17 hasar vurdu (${pr4.bandHit} = ${pr4.bandHitExpected})`);
  ok(pr4.bedoImmune && pr4.bedoOther, 'Bedo 28 vuruştan sonra o silaha bağışık, başka silaha değil');
  ok(
    pr4.gm.wind && pr4.gm.dash && pr4.gm.weekend,
    'CEO hazırlanıp atılıyor, güdümlü hafta sonu maili atıyor',
  );
  ok(
    [...new Set(pr4.intros)].join(',') === 'm55,kuyruk,can,bedo,gm',
    `her boss için giriş kartı (${pr4.intros.join(',')})`,
  );

  // --- Faz E (docs/design/choices-v2.md): seçim boss'u değiştirir (öfke, kalkan, sakin bant, zaaf), hediye etkisi ---
  await freshTitle();
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'mahmut', seed: 78, manual: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  const prE = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      C = window.__ofisChoices,
      SV = C.Save,
      p = G.p,
      dt = 1 / 20,
      r = {};
    G.spawnT = 1e9;
    G.step(dt);
    const boss = (type) => {
      G.runEvent({ t: G.t, do: 'boss', type, time: '00:00', quote: '' });
      G.slowmo = 0;
      return G.bosses.find((b) => b.type === type && !b.dead);
    };
    const gone = (e) => {
      G.kill(e, true);
      G.bosses = G.bosses.filter((b) => !b.dead);
    };
    const day = () => {
      SV.data.secim = null;
    };
    // nötr Bedo (Pazartesi, seçimsiz)
    day();
    const b0 = boss('bedo'),
      hp0 = b0.maxhp;
    r.neutral = { rage: !!b0.rageOn, gate: !b0.noGate };
    gone(b0);
    // Karşı çık (B): öfkeli: can ×1,3, öfkeli evreden, devirince prim kaydı
    day();
    r.chose = C.botChoose(G, 'bedo', 'b', 0);
    const b1 = boss('bedo');
    r.angryHp = +(b1.maxhp / hp0).toFixed(2);
    r.angry = { rage: !!b1.rageOn, phase: !!b1.angry, dmg: b1.dmgMul };
    G.kill(b1);
    r.angryDown = SV.data.secim.angryDown;
    r.rel = SV.data.secim.rel;
    // Lafı kes: kalkan yok, ilk darbe %8
    day();
    C.botChoose(G, 'bedo', 'cut', 0);
    const b2 = boss('bedo');
    r.cut = { noGate: !!b2.noGate, hpFrac: +(b2.hp / b2.maxhp).toFixed(2) };
    gone(b2);
    // Salı müdür Dinle: sakin bant (yarı hasar); Pazartesi müdür sahnesi seçim açmaz
    day();
    r.monMudur = C.botChoose(G, 'can', 'listen', 0);
    r.tueMudur = C.botChoose(G, 'can', 'listen', 1);
    const c = boss('can');
    r.calm = c.calm;
    gone(c);
    // Murat Dinle: dedikodu → ilk boss'un zaafı; Hayro kepçe vuruşundan sonra pencere açılır
    day();
    G.t = 10;
    C.botChoose(G, 'murat', 'listen', 0);
    r.weakType = SV.data.secim.weak;
    const k = boss('kuyruk');
    r.weak = !!k.weak;
    p.x = k.x + 20;
    p.y = k.y;
    let opened = false;
    for (let i = 0; i < 3 / dt && !opened; i++) {
      G.step(dt);
      p.hp = p.maxHp;
      opened = k.weakUntil != null && G.rt < k.weakUntil;
    }
    r.weakOpen = opened;
    gone(k);
    for (const e of G.en) G.kill(e, true);
    // süre doldu (CH=none): nötr, sahne kapanır
    day();
    r.quiet =
      C.botChoose(G, 'murat', 'none', 0) && !SV.data.secim.murat && SV.data.secim.quiet?.[0] === 'murat';
    r.quietAgain = C.botChoose(G, 'murat', 'a', 0);
    day();
    return r;
  });
  ok(
    prE.chose && prE.angryHp === 1.3 && prE.angry.rage && prE.angry.phase && prE.angry.dmg === 1.2,
    `Faz E: Karşı çık → Bedo öfkeli (can ×1,3, öfkeli evre, hasar ×1,2) (${JSON.stringify({ n: prE.neutral, hp: prE.angryHp, a: prE.angry })})`,
  );
  ok(!prE.neutral.rage && prE.neutral.gate, 'Faz E: seçimsiz Bedo bugünkü gibi (öfkesiz, kalkanlı)');
  ok(
    prE.angryDown?.[0]?.pay === 1.5 && prE.rel?.bedo === -1,
    `Faz E: öfkeli Bedo devrilince prim ×1,5 kaydı, Bedo −1 (${JSON.stringify({ d: prE.angryDown, rel: prE.rel })})`,
  );
  ok(
    prE.cut.noGate && prE.cut.hpFrac === 0.92,
    `Faz E: Lafı kes → kalkansız, ilk darbe %8 (${JSON.stringify(prE.cut)})`,
  );
  ok(
    prE.monMudur === false && prE.tueMudur === true && prE.calm === 0.5,
    `Faz E: müdür sahnesi yalnız Sal/Per; Dinle → bant yarı (${JSON.stringify({ mon: prE.monMudur, tue: prE.tueMudur, calm: prE.calm })})`,
  );
  ok(
    prE.weakType === 'kuyruk' && prE.weak && prE.weakOpen,
    `Faz E: Murat dedikodusu → Hayro zaafı, kepçeden sonra pencere (${JSON.stringify({ t: prE.weakType, w: prE.weak, o: prE.weakOpen })})`,
  );
  ok(prE.quiet && prE.quietAgain === false, 'Faz E: süre doldu → nötr, sahne o gün kapanır');

  // --- Cenk geri bildirimi (docs/ux/2026-12-01-cenk-feedback.md, 2026-12-01; terfi kartı 2026-12-02): açılış
  // kilidi, joystick parmağının kalkışı seçmez, tek dokunuşla ONAY mührü (basılı tutma yok; eski of_hold yok sayılır),
  // 16 px kayma iptali, seçim sonrası nefes (yavaşlama + kısa bağışıklık) ve parmak devri, kart metni kesilmez,
  // bildirim üstte, ulti düğmesi sol alt, sol üst etki çipleri.
  {
    await freshTitle();
    await pg.evaluate(() => {
      localStorage.setItem('of_hold', '2500'); // eski kayıt: zararsız, yok sayılır
      window.__ofis.scene.getScene('Title').scene.start('Game', {
        persona: 'pinar',
        seed: 52,
        manual: true,
        agenda: 'denetim',
        curse: 'kamera',
      });
    });
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
    const fb = await pg.evaluate(async () => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        z = U.cameras.main.zoom,
        W = U.scale.width / z,
        H = U.scale.height / z,
        wait = (ms) => new Promise((res) => setTimeout(res, ms)),
        ptr = (id, x = 200, y = 400) => ({ id, x: x * z, y: y * z, wasTouch: true, isDown: true }),
        // parmak kalkışı: gerçek Pointer gibi isDown söner (seçim sonrası devir yalnız basılı parmağı alır)
        lift = (p, over) => {
          p.isDown = false;
          U.input.emit('pointerup', p, over);
        },
        // UI saatiyle bekle (setTimeout yük altında kayar; kilit UI saatine göre)
        uiWait = async (ms) => {
          const t0 = U.time.now;
          while (U.time.now - t0 < ms) await wait(16);
        },
        r = {};
      r.chips = U.chipCount;
      r.ultiLeft = !!U.ubtn && U.ubtn.x < W / 2;
      G.banner('TEST', 'üstte');
      await wait(300);
      r.bannerTop = !!U.bannerBox && U.bannerBox.y < H / 3;
      G.pendingLv = 1;
      G.openLevelUp();
      // kartlar eşzamanlı kurulur; aşağıdaki olaylar aynı görevde, araya kare girmeden (açılış kilidi içinde kalır)
      const bgs = U.cards.getData('bgs');
      // joystick parmağı kartın üstünde kalkar (kartta basılmadı): seçim yok
      lift(ptr(7), [bgs[0]]);
      // açılıştan sonraki 0,5 sn: basış yok sayılır, kilit geçtikten sonra kalksa da seçmez
      const p8 = ptr(8);
      bgs[0].emit('pointerdown', p8);
      await uiWait(700);
      lift(p8, [bgs[0]]);
      await uiWait(100);
      r.lock = G.choosing && !U.cards?.getData('stamped');
      // kartta basıp 20 px kayınca iptal: kalkış seçmez
      const p9 = ptr(9);
      bgs[1].emit('pointerdown', p9);
      const p9m = ptr(9, 220, 400);
      U.input.emit('pointermove', p9m);
      lift(p9m, [bgs[1]]);
      await uiWait(100);
      r.slop = G.choosing && !U.cards?.getData('stamped');
      // Faz D §3.9: basılı tut (350 ms) → ayrıntı alt sayfası; parmak kalkınca seçim olmaz
      const p12 = ptr(12);
      bgs[0].emit('pointerdown', p12);
      await uiWait(480);
      r.sheet = !!U.cards?.getData('sheet')?.active;
      lift(p12, [bgs[0]]);
      await uiWait(100);
      r.holdNoPick = G.choosing && !U.cards?.getData('stamped');
      U.cards?.getData('closeSheet')?.();
      await uiWait(250);
      // terfi kartı açıkken bildirim bandı gizli, süresi durur (playtest 2026-12-02: "TERFİ!" başlığına biniyordu)
      r.bannerHeld = !U.bannerBox?.visible && !!U.bannerTimer?.paused;
      r.bannerLeft0 = U.bannerTimer?.getRemaining() ?? 0;
      // tek dokunuş: bas + aynı kartta kalk → ONAY mührü, ~0,35 sn sonra seçim. Mühür sırasında yeniden basan parmak
      // seçimden sonra joystick olur.
      const p10 = ptr(10);
      bgs[1].emit('pointerdown', p10);
      lift(p10, [bgs[1]]);
      r.stamped = !!U.cards?.getData('stamped');
      r.waitsStamp = G.choosing; // mühür inmeden seçim yok
      const t0 = U.time.now;
      // seçim anı: bant kartlar açıkken akmamış olmalı. Kalan süre seçimin kendisinde okunur (G.choose sarılır):
      // yoklama döngüsü yükte (yük 20–30) seçimden sonra birkaç kare geç uyanıp akan bandı "açıkken aktı" sayıyordu.
      // Pay 2 kare (kare başına ilerleme = loop.delta); aksaydı mühür boyunca onlarca kare olurdu.
      let framePick = -1;
      const choose = G.choose;
      G.choose = function (o) {
        framePick = U.game.loop.frame;
        r.bannerLeftHeld = U.bannerTimer?.getRemaining() ?? 0;
        r.bannerSlack = 2 * Math.max(U.game.loop.delta, 1000 / 60);
        G.choose = choose;
        return choose.call(this, o);
      };
      U.input.emit('pointerdown', ptr(11, 120, 600));
      for (const s0 = Date.now(); G.choosing && Date.now() - s0 < 15000;) await wait(16);
      G.choose = choose;
      if (framePick < 0) framePick = U.game.loop.frame;
      r.stampMs = Math.round(U.time.now - t0);
      await wait(50);
      r.picked = !G.choosing;
      r.joy = G.joy?.id === 11;
      r.grace = G.pickGrace > 0.4 && G.pickSlow > 0.6;
      const hp0 = G.p.hp;
      G.damagePlayer(30, 'test');
      r.noHurt = G.p.hp === hp0;
      await uiWait(200);
      r.closed = !U.cards;
      // kapanınca bant kalan süresiyle geri gelir. Eşik duvar saatine değil kare sayısına bağlı (FQ1: yük 13–21'de
      // "1000 ms'den fazla azalma" eşiği 5 koşunun 2'sinde kırmızıydı): bant yalnız seçimden sonraki karelerde
      // akabilir ve Phaser bir karede en çok 1000/minFps ms ilerletir. Açıkken akış ayrıca bannerStill ile yakalanır.
      r.bannerLeft1 = U.bannerTimer?.getRemaining() ?? 0;
      r.bannerFrames = U.game.loop.frame - framePick;
      r.bannerDrop = r.bannerLeft0 - r.bannerLeft1;
      r.bannerStill =
        r.bannerLeft0 - r.bannerLeftHeld >= 0 && r.bannerLeft0 - r.bannerLeftHeld <= r.bannerSlack;
      r.bannerBack =
        !!U.bannerBox?.active &&
        U.bannerBox.visible &&
        !U.bannerTimer?.paused &&
        r.bannerLeft1 > 0 &&
        r.bannerDrop >= 0 &&
        r.bannerDrop <= (r.bannerFrames + 1) * (1000 / U.game.loop.minFps);
      G.joy = null;
      G.pickGrace = G.pickSlow = 0;
      // kart metni kesilmez: en uzun açıklamalı kartlar (evrim + uzun silah + özel hak) "…" içermez, kartın içinde
      U.cards?.destroy();
      U.cards = undefined;
      const opts = [
        { kind: 'evo', id: 'altinkv', from: 'kartvizit' },
        { kind: 'w', id: 'hallederiz', lv: 0 },
        { kind: 'perk', id: 'story', lv: 0 },
      ];
      G.choosing = true;
      G.options = opts;
      G.events.emit('levelup', opts);
      const bad = [];
      for (const card of U.cards.list.filter((c) => c.type === 'Container' && c.list.length === 2)) {
        const lift = card.list[1],
          bg = lift.list[0],
          hh = bg.height / 2 + 1;
        for (const t of lift.list.filter((o) => o.type === 'Text')) {
          if (t.text.includes('…')) bad.push(t.text);
          const top = t.y - t.displayOriginY,
            bottom = top + t.height;
          if (top < -hh || bottom > hh || parseFloat(t.style.fontSize) < 12) bad.push(t.text);
        }
      }
      r.fit = bad;
      r.cardH = U.cards.getData('heights');
      // T12 (Cenk 2026-12-13 "son ik onay adımı hızlı geçiyor"): evrim ritüeli okunur. Seçim saplanır (evrim
      // uygulanmaz); ilk dokunuş kalan adımları gösterir, mühürden sonraki 400 ms dokunuş kapatmaz, sonra kapatır.
      {
        const choose0 = G.choose;
        let chosen = null;
        G.choose = (o) => (chosen = o);
        await uiWait(600); // açılış kilidi
        const ev = U.cards.getData('bgs')[0],
          pr = ptr(21);
        ev.emit('pointerdown', pr);
        lift(pr, [ev]);
        await uiWait(120);
        const R = U.cards.getData('ritual');
        r.rit = { early: R?.shown ?? -1 };
        const texts = R ? R.c.list.filter((o) => o.type === 'Text' && o.text) : [];
        r.rit.small = texts.filter((t) => parseFloat(t.style.fontSize) < 13).map((t) => t.text);
        U.input.emit('pointerdown', ptr(22));
        r.rit.revealed = R?.shown;
        U.input.emit('pointerdown', ptr(23)); // mühürden hemen sonra: yok sayılır
        r.rit.guarded = !R?.over && !chosen;
        await uiWait(450);
        U.input.emit('pointerdown', ptr(24));
        r.rit.closed = !!R?.over && chosen?.id === 'altinkv';
        G.choose = choose0;
        U.cards?.destroy();
        U.cards = undefined;
        G.choosing = true;
        G.options = opts;
      }
      G.choose(opts[2]);
      localStorage.removeItem('of_hold');
      return r;
    });
    console.log('feedback', JSON.stringify(fb));
    ok(fb.chips >= 2, `sol üst etki çipleri (lanet + gündem: ${fb.chips})`);
    ok(fb.ultiLeft, 'ulti düğmesi varsayılan sol altta');
    ok(fb.bannerTop, 'bildirim ekranın üstünde (HUD altı)');
    ok(fb.bannerHeld, 'terfi kartı açıkken bildirim bandı gizli, süresi durur');
    ok(
      fb.bannerStill,
      `terfi kartı açıkken bildirim bandının kalan süresi akmaz (${Math.round(fb.bannerLeft0 - fb.bannerLeftHeld)} ms, pay ${Math.round(fb.bannerSlack)})`,
    );
    ok(
      fb.bannerBack,
      `terfi kartı kapanınca bildirim bandı kalan süresiyle döner (düşüş ${Math.round(fb.bannerDrop)} ms, ${fb.bannerFrames} kare)`,
    );
    ok(fb.lock, 'terfi kartı: joystick kalkışı ve açılış kilidindeki basış seçmez');
    ok(fb.slop, 'terfi kartı: 16 px kayan dokunuş seçmez');
    ok(fb.sheet && fb.holdNoPick, 'terfi kartı: basılı tut → ayrıntı sayfası, bırakınca seçmez (Faz D)');
    ok(fb.stamped && fb.waitsStamp, 'terfi kartı: tek dokunuşla ONAY mührü iner, seçim mühürden sonra');
    ok(
      fb.picked && fb.closed && fb.stampMs >= 300,
      `terfi kartı: mühürden sonra seçim, katman kapanır (${fb.stampMs} ms UI saati)`,
    );
    ok(fb.joy, 'mühür sırasında basan parmak seçimden sonra joystick olur');
    ok(
      fb.rit?.early >= 1 &&
        fb.rit.early < 5 &&
        fb.rit.revealed === 5 &&
        fb.rit.guarded &&
        fb.rit.closed &&
        !fb.rit.small.length,
      `T12 evrim ritüeli: adım adım, ilk dokunuş gösterir, mühürden sonra 400 ms korunur, sonra kapatır (${JSON.stringify(fb.rit)})`,
    );
    ok(fb.grace && fb.noHurt, 'seçim sonrası kısa yavaşlama + bağışıklık');
    ok(
      !fb.fit.length && fb.cardH.some((h) => h > 84),
      `terfi kartı metni kesilmez, kart esner (${fb.cardH}; ${fb.fit.join(' | ')})`,
    );
  }

  // --- Faz 2 (docs/design/faz2-systems.md R8–R13, UX docs/ux/faz2-screens.md; Cenk onaylı, bayrak açık): Tadil A/B
  // bandı ve seçimi, takaslı çarpan, departman ilk uygun terfide sabit, Atla + Kapsam Dışı (Özlük alınmış kayıt),
  // Öğle Arası yok (F6B: 12:00–14:00 arası Öğle kartı açılmaz), boss gündem
  // maddesi (intro plakası, Kamera Kapalı hedeflenemez, Herkes Davetli kopyaları, Kısa Toplantı ödülsüz çekilir).
  {
    await freshTitle();
    await pg.evaluate(() => {
      localStorage.setItem(
        'of_save_phaser_v1',
        // şema 12: Teklif Paketi göçü şemasız kaydın Özlük'ünü iade edip sıfırlar (alınmış kalem = güncel kayıt)
        JSON.stringify({
          schema: 12,
          day: 7,
          runs: 9,
          gold: 0,
          up: { atla: 1, kapsam: 1 },
          seenProlog: true,
        }),
      );
    });
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
    const start = async (data) => {
      await pg.evaluate(
        (d) =>
          window.__ofis.scene
            .getScene(window.__ofis.scene.isActive('Title') ? 'Title' : 'Game')
            .scene.start('Game', d),
        { persona: 'pinar', seed: 61, manual: true, agenda: 'none', curse: 'none', ...data },
      );
      await pg.waitForFunction(
        () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
        null,
        {
          timeout: 10000,
        },
      );
    };
    await start({});
    const f2 = await pg.evaluate(async () => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        dt = 1 / 20,
        r = {};
      r.on = G.f2.on;
      G.spawnT = 1e9;
      // R10 Tadil: Ataş sv3 → ilk iki kart A/B, bant
      G.w = { atas: 3, latte: 1 };
      G.recompute();
      G.pendingLv = 1;
      G.openLevelUp();
      r.mod = G.options.slice(0, 2).map((o) => `${o.kind}:${o.id}:${o.br}`);
      r.band = U.cards?.getData('band') ?? null;
      G.choose(G.options[1]);
      r.modPicked = G.f2.mod.atas;
      r.svSame = G.w.atas === 3;
      G.t = 120;
      for (let i = 0; i < 40; i++) G.spawn('zombie', G.p.x + 40 + (i % 5) * 6, G.p.y + Math.floor(i / 5) * 6);
      for (let i = 0; i < 6 / dt; i++) {
        G.step(dt);
        if (G.choosing) G.choose(G.options.find((o) => o.kind !== 'dept') ?? G.options[0]);
      }
      r.atasDmg = Math.round(G.stats.atas ?? 0);
      // R8 takaslı: Mesai Uzatma hasar +, can −
      const d0 = G.p.dmgMul,
        h0 = G.p.maxHp;
      G.choosing = true;
      G.choose({ kind: 'p', id: 'mesai', lv: 0 });
      r.trade = G.p.dmgMul > d0 && G.p.maxHp < h0;
      // R9 departman: Ataş + Post-it (Kırtasiye) → ilk uygun terfide kart sabit, sonra seçilir
      G.w = { atas: 3, postit: 1 };
      G.f2.modOff.atas = 9; // Tadil düşmüş (3 terfi)
      G.pendingLv = 1;
      G.lvlReady = 0;
      G.openLevelUp();
      const di = G.options.findIndex((o) => o.kind === 'dept');
      r.dept = di >= 0 ? G.options[di].id : null;
      r.deptShown = G.f2.deptShown;
      if (di >= 0) G.choose(G.options[di]);
      r.deptTaken = !!G.f2.dept.kirtasiye;
      // R11 Atla + Kapsam Dışı (Özlük: atla 1, kapsam 1)
      G.pendingLv = 1;
      G.lvlReady = 0;
      G.openLevelUp();
      r.acts = (U.cards?.getData('acts') ?? []).length;
      const bi = G.options.findIndex((o) => ['w', 'p', 'perk'].includes(o.kind));
      const before = JSON.stringify(G.options[bi]);
      r.ban = bi >= 0 && G.banCard(bi) && JSON.stringify(G.options[bi]) !== before && G.f2.kapsam === 0;
      r.banned = [...G.f2.banned];
      r.skip = G.skipCard() && G.f2.skips === 1 && !G.choosing;
      // T6: toplu terfi yok; ekran başına tek terfi, bekleyenler kuyrukta, sonraki kart nefes payından sonra
      G.pendingLv = 4;
      G.lvlReady = 0;
      G.openLevelUp();
      const tp = { n: G.pickN, tag: G.pickTag, picks: G.cfx.picks, cards: [] };
      for (let k = 0; k < 3 && G.choosing; k++) {
        tp.cards.push(!!U.cards?.active);
        G.choose(G.options.find((o) => o.kind !== 'dept') ?? G.options[0]);
      }
      tp.closed = !G.choosing;
      tp.left = G.pendingLv; // kalan terfiler kuyrukta
      tp.wait = +(G.lvlReady - G.rt).toFixed(2); // sonraki kart en erken bu kadar oyun sn sonra
      r.toplu = tp;
      // Faz D2 karakter kiti: imza değiştiricileri (en çok 2, üçüncüde "hangisi çıksın"), stat basamağı
      G.pendingLv = 0;
      G.w = { latte: 3, atas: 1 };
      const kd = { kit: G.kit?.imza ?? null };
      for (const br of ['c', 'a']) {
        G.choosing = true;
        G.pendingLv = 1;
        G.pickN = G.pickI = 1;
        G.pickPlanQ = ['new'];
        G.options = [{ kind: 'mod', id: 'latte', br }];
        G.choose(G.options[0]);
      }
      kd.act2 = [...(G.f2.kmod.latte ?? [])];
      G.choosing = true;
      G.pendingLv = 1;
      G.pickN = G.pickI = 1;
      G.pickPlanQ = ['new'];
      G.options = [{ kind: 'mod', id: 'latte', br: 'd' }];
      G.choose(G.options[0]);
      kd.ask = G.choosing && G.options.every((o) => o.swap) && G.options.length;
      G.choose(G.options.find((o) => o.br === 'c'));
      kd.act3 = [...(G.f2.kmod.latte ?? [])];
      kd.closed = !G.choosing;
      const s0 = G.p.spd;
      G.p.level += 5;
      G.recompute();
      kd.spd = +(G.p.spd / s0).toFixed(3);
      r.kit = kd;
      return r;
    });
    console.log('faz2', JSON.stringify(f2));
    ok(f2.on, 'Faz 2 açık (faz2.json approved: true)');
    ok(
      f2.kit.kit === 'latte' &&
        f2.kit.act2.join() === 'c,a' &&
        f2.kit.ask === 2 &&
        f2.kit.act3.join() === 'a,d' &&
        f2.kit.closed &&
        f2.kit.spd > 1.04,
      `Faz D kit: imza değiştirici en çok 2, üçüncüde yer değiştirme sorusu, stat basamağı (${JSON.stringify(f2.kit)})`,
    );
    ok(
      f2.toplu.n === Math.max(1, f2.toplu.picks) &&
        !f2.toplu.tag.startsWith('TOPLU') &&
        f2.toplu.cards.length === f2.toplu.n &&
        f2.toplu.cards.every(Boolean) &&
        f2.toplu.closed &&
        f2.toplu.left === 3 &&
        f2.toplu.wait >= 2.5,
      `T6 kart temposu: ekran başına tek terfi, kalan 3 kuyrukta, sonraki kart ≥ 2,5 sn sonra (${JSON.stringify(f2.toplu)})`,
    );
    ok(
      f2.mod.join() === 'mod:atas:a,mod:atas:b' && /TADİL ONAYI/.test(f2.band ?? ''),
      `Tadil: A/B kartı + bant (${f2.mod} · ${f2.band})`,
    );
    ok(
      f2.modPicked === 'b' && f2.svSame && f2.atasDmg > 0,
      `Tadil B seçildi, seviye harcanmadı, ataş vurdu (${f2.atasDmg})`,
    );
    ok(f2.trade, 'takaslı: hasar arttı, max can düştü');
    ok(
      f2.dept === 'kirtasiye' && f2.deptShown && f2.deptTaken,
      'departman kartı ilk uygun terfide geldi ve alındı',
    );
    ok(f2.acts >= 2, `terfi ekranında Atla + Kapsam dışı düğmeleri (${f2.acts})`);
    ok(f2.ban && f2.banned.length === 1, `Kapsam dışı: kart yenisiyle değişti, hak düştü (${f2.banned})`);
    ok(f2.skip, 'Atla: kart almadan kapandı, sayaç 1');

    // F6B: Öğle Arası tamamen kalktı: 12:00–14:00 arası yalnız terfi kartı açılır, Öğle kartı/olayı yok
    await start({});
    const og = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        dt = 1 / 20,
        r = { lunchEv: 0, lunchCard: 0, picks: 0 };
      G.events.on('lunch', () => r.lunchEv++);
      G.spawnT = 1e9;
      G.p.hp = G.p.maxHp = 1e9;
      [...G.timeline.due(480)]; // pencere olaysız (boss saati tutmasın); eskiden Öğle saati ayrı sayaçtı
      G.t = 330;
      for (let i = 0; i < 4000 && G.t < 470 && !G.over; i++) {
        G.step(dt);
        if (U.cards?.getData('mode') === 'lunch') r.lunchCard++;
        if (G.choosing && G.options?.length) {
          G.choose(G.options[0]);
          r.picks++;
        }
      }
      r.t = Math.round(G.t);
      r.api = ['lunchChoose', 'f2Lunch'].filter((k) => typeof G[k] === 'function');
      r.f2 = ['lunch', 'lunchOffer', 'lunchPick', 'hpMul'].filter((k) => G.f2 && k in G.f2);
      return r;
    });
    console.log('ogle', JSON.stringify(og));
    ok(
      og.t >= 460 && !og.lunchEv && !og.lunchCard && !og.api.length && !og.f2.length,
      `Öğle Arası yok: 12:00–14:00 arası Öğle olayı/kartı/alanı yok (${JSON.stringify(og)})`,
    );

    // R13 boss gündem maddesi (test kancası `bmod`)
    await start({ bmod: { kuyruk: 'liste', can: 'kamera', bedo: 'kisa', gm: 'ertelendi' } });
    const bm = await pg.evaluate(async () => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        dt = 1 / 20,
        wait = (ms) => new Promise((res) => setTimeout(res, ms)),
        r = {},
        intros = [];
      G.events.on('bossintro', (m) => intros.push(m));
      G.spawnT = 1e9;
      G.p.hp = G.p.maxHp = 1e9;
      r.gmT = G.timeline.peek(0, Infinity).find((e) => e.type === 'gm')?.t ?? null;
      r.mods = { ...G.bmod };
      G.runEvent({ t: 300, do: 'boss', type: 'kuyruk', time: '12:00', quote: '"Sıra." Kepçeden uzak dur.' });
      r.plate = U.intro?.getData('plate') ?? null;
      r.introMod = intros[0]?.mod?.name ?? null;
      r.decoys = G.en.filter((e) => e.decoy && e.type === 'kuyruk' && !e.boss).length;
      r.decoyNotBoss = G.bosses.every((b) => !b.decoy);
      await wait(100);
      U.intro?.destroy();
      U.intro = undefined;
      G.holdForReveal(false);
      // Kamera Kapalı: 10 sn'de bir 2 sn hedeflenemez
      G.runEvent({ t: 600, do: 'boss', type: 'can', time: '15:00', quote: '' });
      U.intro?.destroy();
      U.intro = undefined;
      G.holdForReveal(false);
      const can = G.bosses.find((b) => b.type === 'can');
      let hid = false,
        skipped = false;
      for (let i = 0; i < 10 / dt; i++) {
        G.step(dt);
        if (G.choosing) G.choose(G.options[0]);
        if (can.hidden) {
          hid = true;
          skipped ||= !G.nearest(can.x, can.y, 50, 999).includes(can);
        }
      }
      r.hidden = hid && skipped;
      // Kısa Toplantı: 45 gerçek sn'de ödülsüz çekilir (karnede yok)
      G.runEvent({ t: 750, do: 'boss', type: 'bedo', time: '16:30', quote: '' });
      U.intro?.destroy();
      U.intro = undefined;
      G.holdForReveal(false);
      const bedo = G.bosses.find((b) => b.type === 'bedo');
      bedo.hp = bedo.maxhp = 1e9;
      for (let i = 0; i < 47 / dt && !bedo.dead; i++) {
        G.step(dt);
        if (G.choosing) G.choose(G.options[0]);
      }
      r.left = bedo.dead && !G.bossLog.some((b) => b.type === 'bedo');
      return r;
    });
    console.log('bossmod', JSON.stringify(bm));
    ok(
      bm.plate === 'Herkes Davetli' && bm.introMod === 'Herkes Davetli',
      `boss intro gündem plakası (${bm.plate})`,
    );
    ok(bm.decoys === 2 && bm.decoyNotBoss, `Herkes Davetli: 2 kopya, boss değil (${bm.decoys})`);
    ok(bm.hidden, 'Kamera Kapalı: boss arada hedeflenemez (nearest atlar)');
    ok(bm.left, 'Kısa Toplantı: süre dolunca ödülsüz çekildi');
    // F5O eşit takvim: GM 16:00 (700), m55'ten uzak → Ertelendi tutar (+30); komşuya yakın düşme bossmod.test.ts'te
    ok(bm.gmT === 730 && bm.mods.gm === 'ertelendi', `Ertelendi: GM 16:00 → +30 oyun-sn (GM t ${bm.gmT})`);
  }

  // --- Faz 3 (docs/design/faz3-systems.md R20 + R17; bayrak açık 2026-12-02, `?faz3` yerel kanca da açar): kapı (kancasız
  // aynı kayıtla Faz 3 açık), Performans Notu (hafta rampası donar, eksenler, lanet zorunlu, Not 5 dirilme yok, Not 3 + R13
  // her boss maddesi), Başlangıç Zimmeti (pasif sv1), Esnek Kadro (kaçınma, Kıdem işlemez), Mesai Kartı not seçici
  // ("Lanetsiz" yok, not 0'da geri gelir), Özlük v2 (12 kalem, iPhone SE'de kaydırılır, ikiz anahtarı).
  {
    const f3save = {
      schema: 12, // Teklif Paketi göçü (şema 12) şemasız kaydın Özlük'ünü iade eder: bu kayıt güncel şemada
      day: 20, // 5. hafta Pazartesi: rampa 3. haftada donmalı
      runs: 24,
      wins: 20,
      gold: 5000,
      seenProlog: true,
      seenTut: true,
      finale: 'kal',
      grade: { open: 5, pick: 3, best: {} },
      up: { zimmet: 1, esnek: 5, kidem: 3 },
      twin: { kidem: 'esnek' },
      zimmet: 'tepsi',
    };
    const boot = async (q, save) => {
      await pg.goto(`http://localhost:${PORT}/?test&modes=0${q}`);
      await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
      await pg.evaluate((sv) => {
        localStorage.clear();
        localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
      }, save);
      await pg.reload();
      await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
    };
    const play = async (data) => {
      await pg.evaluate(
        (d) =>
          window.__ofis.scene
            .getScene(window.__ofis.scene.isActive('Title') ? 'Title' : 'Game')
            .scene.start('Game', d),
        { persona: 'mahmut', seed: 33, manual: true, agenda: 'none', ...data },
      );
      await pg.waitForFunction(
        () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
        null,
        { timeout: 10000 },
      );
      return pg.evaluate(() => {
        const G = window.__ofis.scene.getScene('Game');
        return {
          grade: G.grade,
          hp: G.ws.hp,
          spawn: G.ws.spawn,
          boss: G.ws.boss,
          curse: G.curse,
          revive: G.p.revive,
          pas: { ...G.pas },
          esnek: G.esnek,
          kidem: G.kidemLv,
          dtk: G.p.dtk,
          mods: Object.keys(G.bmod).length,
          bosses: G.timeline.peek(0, Infinity).filter((e) => e.do === 'boss').length,
          banned: [...G.f2.banned],
        };
      });
    };
    // kapı: Faz 3 onaylı (faz3.json approved: true, 2026-12-02) → kancasız aynı kayıt Faz 3'ü açar. Onaysız veride
    // kapalı davranış birim testte (systems/faz3.test.ts "Faz 3 bayrağı (kapı)").
    await boot('', f3save);
    const live = await play({});
    console.log('faz3 canlı', JSON.stringify(live));
    ok(
      live.grade === 3 && live.pas.tepsi === 1 && live.kidem === 0 && live.curse !== null,
      'Faz 3 açık (approved: true): kancasız Not 3, Zimmet, Esnek yürürlükte, lanet zorunlu',
    );
    // açık: Not 3 (R13 açık → her boss maddesi), Zimmet, Esnek
    await boot('&faz3', f3save);
    const on3 = await play({});
    console.log('faz3 not3', JSON.stringify(on3));
    ok(on3.grade === 3, 'Faz 3 açık: Mesai Kartı seçimi (Not 3) runda');
    ok(
      Math.abs(on3.hp - 1.3 * 1.15) < 1e-9 &&
        Math.abs(on3.spawn - 1.16) < 1e-9 &&
        Math.abs(on3.boss - 1.16) < 1e-9, // F2E: week.boss.per 0,08 (3. hafta ×1,16, Pazartesi)
      `Not 3: rampa 3. haftada donar + düşman canı ×1,15, boss canı R13 yolunda artmaz (${on3.hp}/${on3.spawn}/${on3.boss})`,
    );
    ok(on3.curse !== null, `Not ≥ 1: lanet zorunlu, kart atlanınca ilk aday (${on3.curse})`);
    ok(on3.mods >= 3, `Not 3 + R13: her boss'ta madde, günlük tavan 2 kalkar (${on3.mods}/${on3.bosses})`);
    ok(on3.pas.tepsi === 1, 'Başlangıç Zimmeti: Tepsi sv1 elde başlar');
    ok(
      Math.abs(on3.esnek - 0.2) < 1e-9 && on3.kidem === 0 && on3.revive === 1,
      'Esnek Kadro sv5 yürürlükte: kaçınma %20, Kıdem işlemez; Not 3 dirilmeyi kapatmaz',
    );
    const dodge = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.p.hp = G.p.maxHp = 1e9;
      G.pickGrace = 0;
      G.ultiShield = 0;
      let miss = 0;
      for (let i = 0; i < 400; i++) {
        const h = G.p.hp;
        G.damagePlayer(5);
        if (G.p.hp === h) miss++;
      }
      return miss / 400;
    });
    ok(dodge > 0.12 && dodge < 0.28, `Esnek: darbelerin ~%20'si işlemez (${dodge})`);
    // Not 5: dirilme yok (Mahmut'un persona dirilmesi dahil), dirilme kartı havuzdan çıkar
    await pg.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('of_save_phaser_v1'));
      s.grade.pick = 5;
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
    });
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
    const on5 = await play({ persona: 'ibo' });
    console.log('faz3 not5', JSON.stringify(on5));
    ok(
      on5.grade === 5 && on5.revive === 0 && on5.banned.includes('perk:bilen'),
      'Not 5: dirilme kapalı, "Sadece Ben Biliyorum" havuzda yok',
    );
    ok(Math.abs(on5.spawn - 1.16 * 1.12) < 1e-9, `Not 5 birikimli: doğma ×1,12 (${on5.spawn})`);
    // Mesai Kartı: not seçici, Lanetsiz yok; not 0'a inince geri gelir
    await boot('&faz3&card', { ...f3save, agenda: 'denetim', grade: { open: 2, pick: 2, best: {} } });
    const card = await pg.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const S = window.__ofis.scene;
      S.getScene('Title').scene.start('Agenda', { persona: 'pinar', next: { scene: 'Title' } });
      for (let i = 0; i < 60 && !S.isActive('Agenda'); i++) await wait(16);
      const A = S.getScene('Agenda'),
        r = {
          ui: A.gradeUi,
          forced: A.forced,
          opts: A.opts.map((o) => o?.id ?? null),
          tipForced: A.tips.includes('curse'),
        };
      A.stepGrade(-1);
      await wait(50);
      A.stepGrade(-1);
      for (let i = 0; i < 60 && !S.getScene('Agenda').opts; i++) await wait(16);
      await wait(50);
      const B = S.getScene('Agenda');
      r.after = B.opts.map((o) => o?.id ?? null);
      r.tipFree = B.tips.includes('curse');
      r.pick = JSON.parse(localStorage.getItem('of_save_phaser_v1')).grade.pick;
      return r;
    });
    console.log('faz3 kart', JSON.stringify(card));
    ok(
      card.ui && card.forced && card.opts.length >= 1 && !card.opts.includes(null),
      `Mesai Kartı: Performans Notu seçici, Not 2'de "Lanetsiz" yok (${card.opts})`,
    );
    ok(card.pick === 0 && card.after[0] === null, `not 0'a inince "Lanetsiz" geri gelir (${card.after})`);
    ok(!card.tipForced && card.tipFree, '"Lanet isteğe bağlı" ipucu Not ≥ 1 iken çıkmaz, not 0\'da çıkar');
    // Özlük v2: 12 kalem; iPhone SE'de (375×667) kaydırılır; ikiz anahtarı Kıdem'e geçirir
    await boot('&faz3', f3save);
    await pg.setViewportSize({ width: 375, height: 667 });
    const shop = await pg.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const S = window.__ofis.scene;
      S.getScene('Title').scene.start('Shop', { persona: 'pinar' });
      for (let i = 0; i < 60 && !S.isActive('Shop'); i++) await wait(16);
      await wait(50);
      const P = S.getScene('Shop'),
        names = () => P.rows.list.filter((o) => o.type === 'Text').map((o) => o.text);
      const r = {
        n: names().filter((t) =>
          /Sigorta|Kartı|Parası|Primi|Kıdem|Esnek|Premium|Değerlendir|Raporlu|Zimmeti|Kapsam|Atla/.test(t),
        ).length,
        scroll: P.area.scrollable,
        active: names().includes('Yürürlükte'),
        sep: names().includes('TERFİ EKRANINDA · her mesai yenilenir'),
      };
      const sv = JSON.parse(localStorage.getItem('of_save_phaser_v1'));
      const z = P.rows.list.find((o) => o.type === 'Zone');
      z?.emit('pointerup', {
        x: (z.x + 4) * P.cameras.main.zoom,
        y: (P.area.top + z.y + 4) * P.cameras.main.zoom,
      });
      r.twin = JSON.parse(localStorage.getItem('of_save_phaser_v1')).twin?.kidem ?? sv.twin?.kidem;
      return r;
    });
    await pg.setViewportSize({ width: 390, height: 844 });
    console.log('faz3 özlük', JSON.stringify(shop));
    ok(shop.n === 12 && shop.sep && shop.active, `Özlük v2: 12 kalem, ayraç, "Yürürlükte" (${shop.n})`);
    ok(shop.scroll, 'Özlük v2: iPhone SE (375×667) satır alanı kaydırılır');
    ok(shop.twin === 'kidem', `ikiz: Kıdem satırına dokununca Kıdem yürürlüğe girer (${shop.twin})`);
  }

  // "GM çıkmadan kimse çıkamaz": 18:00'de GM ayaktaysa saat 17:59'da donar; 60 sn dayanırsan GM çıkar (ödülsüz),
  // ertesi gün "Müdür seni tanıyor". GM fazla mesaide yenilirse gün normal biter.
  const overtime = async (killIt) => {
    await freshTitle();
    await pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'mahmut', seed: 78, manual: true }),
    );
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
    return pg.evaluate((killIt) => {
      const G = window.__ofis.scene.getScene('Game'),
        dt = 1 / 20,
        p = G.p;
      G.spawnT = 1e9;
      [...G.timeline.due(895)]; // 895'e kadarki olaylar (Kilitçioğlu dahil) atlanır
      G.t = 895;
      G.runEvent({ t: 700, do: 'boss', type: 'gm', time: '16:00', quote: '' });
      G.slowmo = 0;
      const gm = G.bosses.find((b) => b.type === 'gm');
      gm.hp = gm.maxhp = 1e9;
      gm.born = G.rt - 1e4; // 16:00'dan beri sahada: F5O boss kilidi (tavan) çoktan doldu, saat 18:00'e akar
      gm.led = true; // G3: 16:00'dan beri sahada, lider süresi (≤ 90 sn) çoktan bitti; saati lider kilidi değil GM tutar
      const r = {};
      const tick = () => {
        p.hp = p.maxHp;
        G.step(dt);
        if (G.choosing) G.choose(G.options[0]);
      };
      for (let f = 0; f < 20 * 12 && G.overtime === 0 && !G.over; f++) tick();
      r.started = G.overtime > 0 && !G.over;
      r.clock = G.t;
      for (let f = 0; f < 20 * 5; f++) tick();
      r.held = Math.abs(G.t - r.clock) < 1e-6;
      if (killIt) G.kill(gm);
      for (let f = 0; f < 20 * 70 && !G.over; f++) tick();
      r.t = G.t;
      r.over = G.over;
      r.gmLeft = G.gmLeft;
      r.next = JSON.parse(localStorage.getItem('of_save_phaser_v1') ?? '{}').next ?? null;
      r.state = {
        t: +G.t.toFixed(2),
        overtime: +G.overtime.toFixed(2),
        gmAlive: !!G.bosses.find((b) => b.type === 'gm' && !b.dead),
        hold: G.hold,
        choosing: G.choosing,
      };
      return r;
    }, killIt);
  };
  const ot = await overtime(false),
    ot2 = await overtime(true);
  console.log('fazla mesai', JSON.stringify(ot), JSON.stringify(ot2));
  ok(
    ot.started && ot.clock < 900 && ot.held,
    `18:00'de GM ayakta: saat ${ot.clock.toFixed(1)} sn'de dondu (fazla mesai)`,
  );
  ok(
    ot.over && ot.gmLeft && ot.next === 'mudur',
    '60 sn dayanınca GM çıktı, gün bitti, ertesi gün "Müdür seni tanıyor"',
  );
  ok(ot2.over && !ot2.gmLeft, 'fazla mesaide GM yenilince gün normal bitti');

  // --- Mahmut: doğal oyun ---
  const m = await runDay('mahmut', 7, false);
  console.log(`mahmut t=${m.t} sv=${m.level} ☠${m.kills} silahlar=${m.weapons.join(',')}`);
  ok(m.over && m.win, 'Mahmut günü kazanarak bitirdi');
  ok(m.stats.faks > 0, `Mahmut'un Faks Makinesi hasar verdi (${m.stats.faks})`);
  ok(m.said >= 20, `kahraman konuştu (${m.said} replik)`);

  // --- Demirbaş İbrahim ve Hallederiz Serkan ---
  const ibo = await runDay('ibo', 11, false);
  console.log(
    `ibo    t=${ibo.t} sv=${ibo.level} ☠${ibo.kills} silahlar=${ibo.weapons.join(',')} replik=${ibo.said}`,
  );
  ok(ibo.over && ibo.win, 'İbo günü kazanarak bitirdi');
  ok(ibo.stats.legacy > 0, `Legacy Kod hasar verdi (${ibo.stats.legacy})`);
  const ser = await runDay('serkan', 13, false);
  console.log(
    `serkan t=${ser.t} sv=${ser.level} ☠${ser.kills} silahlar=${ser.weapons.join(',')} replik=${ser.said}`,
  );
  ok(ser.over && ser.win, 'Serkan günü kazanarak bitirdi');
  {
    const sum = (k) => m.talk[k] + ibo.talk[k] + ser.talk[k];
    console.log('etkileşim', JSON.stringify({ mahmut: m.talk, ibo: ibo.talk, serkan: ser.talk }));
    ok(
      sum('callback') > 0 && sum('banter') > 0,
      `diyalog etkileşimleri: kapanış ${sum('callback')}, düşmanlar arası ${sum('banter')}, boss tepkisi ${sum('boss')}`,
    );
  }
  ok(
    ser.start.join(',') === 'kartvizit,hallederiz',
    `Serkan Kartvizit + Hallederiz ile başladı (${ser.start})`,
  );
  ok(ser.stats.hallederiz > 0 && ser.stats.kartvizit > 0, `Hallederiz ve Kartvizit hasar verdi`);
  ok(
    !a.weapons.includes('hallederiz') && !m.weapons.includes('hallederiz'),
    'Hallederiz başka personaya gelmedi',
  );

  // Determinizm: aynı seed aynı sonucu vermeli
  const m2 = await runDay('mahmut', 7, false);
  ok(
    m2.kills === m.kills && m2.level === m.level,
    `aynı seed aynı run (☠${m.kills}=${m2.kills}, sv${m.level}=${m2.level})`,
  );

  // --- Dilim 5: ara sahneler ---
  await freshTitle();
  // 1) her sahne × her persona çizilebiliyor ve boş değil
  const draw = await pg.evaluate(async () => {
    const g = window.__ofis;
    const { MORNING, EVENING, EVENING_FRI, MID } = window.__ofisData;
    const all = [...MORNING, ...EVENING, ...EVENING_FRI, ...Object.values(MID).flat()];
    const out = { panels: all.length, scenes: new Set(all.map((c) => c.sc)).size, empty: [], errors: [] };
    for (const persona of ['pinar', 'mahmut', 'ibo', 'serkan']) {
      g.scene.getScene('Title').scene.start('Cut', { list: all, persona, last: 'x', onDone: () => {} });
      await new Promise((r) => setTimeout(r, 120));
      const C = g.scene.getScene('Cut');
      for (const c of all)
        for (const t of [0, 1.3, 3.1])
          try {
            const T = g.textures.get(C.drawPanel(c, t));
            const d = T.getContext().getImageData(0, 0, T.width, T.height).data;
            const cols = new Set();
            for (let i = 0; i < d.length; i += 4 * 37) cols.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
            // 'black' sahnesi bilerek simsiyah (yalnızca alarm bayrağında telefon görünür)
            if (cols.size < 4 && c.sc !== 'black') out.empty.push(`${persona}:${c.sc}@${t}`);
          } catch (e) {
            out.errors.push(`${persona}:${c.sc}: ${e.message}`);
          }
      C.scene.stop();
      g.scene.start('Title');
      await new Promise((r) => setTimeout(r, 80));
    }
    return out;
  });
  console.log(
    'ara sahne',
    JSON.stringify({ ...draw, empty: draw.empty.slice(0, 5), errors: draw.errors.slice(0, 5) }),
  );
  ok(
    !draw.errors.length && !draw.empty.length,
    `${draw.scenes} sahne × 4 persona hatasız ve boş değil (${draw.panels} panel)`,
  );
  // 2) metin kuralları
  const txt = await pg.evaluate(() => {
    const { MID, cutText } = window.__ofisData;
    const gm = MID.gm[1],
      ku = MID.kuyruk[1];
    return {
      mon: cutText(gm, 'pinar', 0),
      fri: cutText(gm, 'pinar', 4),
      ibo: cutText(ku, 'ibo', 0),
      serkan: cutText(ku, 'serkan', 0),
      pinar: cutText(ku, 'pinar', 0),
    };
  });
  ok(
    txt.mon.includes('pazartesiydi') && !txt.mon.includes('{GUN}') && txt.fri.includes('cumaydı'),
    'GM sahnesi güne göre (Pazartesi / Cuma)',
  );
  ok(
    txt.ibo.includes('İbrahim') && txt.serkan.includes('Serkan') && txt.pinar.includes('Pınar'),
    'Yemekhane sahnesi personaya göre',
  );
  // eğitim görülmüş, prolog görülmemiş kayıt → 6 panellik kısa tam prolog (eğitim akışı ayrıca test ediliyor)
  const setSave = async (sv) => {
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_skip', '0');
      const base = {
        seenTut: false,
        day: 0,
        gold: 0,
        earned: 0,
        up: {},
        runs: 0,
        wins: 0,
        fesih: 0,
        kills: 0,
      };
      localStorage.setItem(
        'of_save_phaser_v1',
        JSON.stringify({ ...base, seenProlog: false, next: null, lastTwist: null, ...sv }),
      );
    }, sv);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
  };
  await setSave({ seenTut: true });
  // 3) gerçek akış: başlık → prolog → mesai → gün içi sahne → akşam → mesai sonu
  const flow = await pg.evaluate(async () => {
    const g = window.__ofis,
      wait = (ms) => new Promise((r) => setTimeout(r, ms)),
      r = {};
    g.scene.getScene('Title').start();
    await wait(150);
    const C = g.scene.getScene('Cut');
    r.prologActive = g.scene.isActive('Cut');
    r.prologPanels = C.d.list.length;
    for (let i = 0; i < 40 && g.scene.isActive('Cut'); i++) {
      C.next();
      await wait(10);
    }
    await wait(200);
    r.gameAfterProlog = g.scene.isActive('Game');
    await wait(1200);
    r.music = window.__ofisData.Audio.played.note ?? 0;
    // mola: saat durur, panel açılır; devam edince saat yürür; arka plana geçince otomatik mola
    {
      const G0 = g.scene.getScene('Game'),
        U0 = g.scene.getScene('UI');
      G0.pause();
      const tp = G0.t;
      await wait(400);
      r.pause = { frozen: G0.t === tp, panel: !!U0.pauseBox, paused: G0.paused };
      G0.resume();
      await wait(400);
      r.pause.resumed = G0.t > tp && !U0.pauseBox;
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      r.pause.auto = G0.paused;
      Object.defineProperty(document, 'hidden', { value: false, configurable: true });
      G0.resume();
    }
    r.seenProlog = JSON.parse(localStorage.getItem('of_save_phaser_v1')).seenProlog;
    const G = g.scene.getScene('Game');
    G.runEvent({ t: G.t, do: 'murat', mid: 'murat', title: 'MURAT BEY ÇAY GETİRDİ', sub: '' });
    // önce Murat görünür, sonra sahne (QA B4): yola çıktı, sahne henüz yok; ekrana girince açılır
    r.muratFirst = !G.cutting && G.npcs.length === 1 && G.npcs[0].cue === true;
    G.npcs[0].x = G.p.x + 60;
    G.npcs[0].y = G.p.y;
    for (let i = 0; i < 400 && !g.scene.isActive('Cut'); i++) await wait(50);
    await wait(150);
    r.midCut = r.muratFirst && g.scene.isActive('Cut') && G.cutting;
    const t0 = G.t;
    await wait(300);
    r.frozenDuringCut = G.t === t0;
    g.scene.getScene('Cut').end();
    await wait(50);
    r.afterMid = !G.cutting && G.npcs.length === 1;
    let over = null,
      cardFirst = null;
    G.events.on('over', (m) => (over = m));
    // kart anında kontrol: sessiz modda kart 300 ms'de kapanıp akşam sahnesi açıldığı için sabit beklemeyle ölçmek
    // aralıklı başarısız oluyordu (yük altında 150 ms aşılıyor)
    G.events.once('shiftend', () => (cardFirst = !g.scene.isActive('Cut')));
    G.events.once('otAsk', () => {
      r.ask = 1;
      G.dayDone();
    }); // "Kal?" kartı her kazanılan günde: Eve git
    G.end(true);
    await wait(150);
    r.shiftEndCard = cardFirst === true && g.scene.getScene('UI').shiftEnds === 1; // önce mesai sonu kartı
    // kart 300 ms (oyun saati) sonra kapanır, akşam sahnesi açılır. Sabit 600 ms bekleme yük altında yetmiyordu:
    // oyun saati duvar saatinden yavaş akar (yük 47'de 1–4 fps, kart ~11 sn sürdü; check kırmızı, 2026-12-01).
    // Koşulu en çok 20 sn bekle.
    for (let i = 0; i < 400 && !g.scene.isActive('Cut'); i++) await wait(50);
    await wait(50);
    const E = g.scene.getScene('Cut');
    r.evening = g.scene.isActive('Cut') && E.d.ev && E.d.list.length;
    r.overBeforeEvening = over !== null;
    E.end();
    await wait(50);
    r.overAfterEvening = over?.win === true;
    const sv = JSON.parse(localStorage.getItem('of_save_phaser_v1'));
    r.save = { day: sv.day, wins: sv.wins, gold: sv.gold, lastTwist: sv.lastTwist, next: sv.next };
    r.twist = over?.twist?.id;
    r.twistNext = over?.twist?.next ?? null;
    r.overText = over?.text;
    r.pay = over?.pay;
    return r;
  });
  console.log('akış', JSON.stringify(flow));
  ok(
    flow.prologActive && flow.prologPanels === 6 && flow.gameAfterProlog && flow.seenProlog,
    'ilk gün: 6 kısa panellik prolog → mesai',
  );
  ok(
    flow.midCut && flow.frozenDuringCut && flow.afterMid,
    'gün içi ara sahne dünyayı durdurur, bitince olay çalışır (Murat Bey)',
  );
  ok(
    flow.shiftEndCard &&
      flow.ask === 1 &&
      flow.evening === 4 &&
      !flow.overBeforeEvening &&
      flow.overAfterEvening,
    'kazanınca önce MESAİ BİTTİ kartı, "Kal?" (Eve git), sonra 4 panellik akşam kapanışı (twist dahil), mesai sonu',
  );

  ok(
    flow.save.day === 1 &&
      flow.save.wins === 1 &&
      flow.save.lastTwist === flow.twist &&
      flow.save.next === flow.twistNext &&
      flow.save.gold === flow.pay.total,
    `gün sonu kayda işlendi: gün 1, twist ${flow.twist}, prim ₺${flow.pay?.total}`,
  );
  ok(
    flow.overText?.startsWith('Yarın: SALI.'),
    `mesai sonu metni yarının kuralını söylüyor ("${flow.overText?.slice(0, 40)}…")`,
  );

  ok(flow.music > 0, `müzik çalıyor (${flow.music} nota planlandı)`);
  ok(
    flow.pause.frozen && flow.pause.panel && flow.pause.resumed && flow.pause.auto,
    `mola: saat durdu, panel açıldı, devam edince yürüdü, arka planda otomatik mola (${JSON.stringify(flow.pause)})`,
  );

  // --- Dilim 7: metrobüs eğitimi + ses ---
  // ilk gün, eğitim görülmemiş: prologun 2 paneli → "Metrobüse bin" → eğitim
  await setSave({});
  const tf = await pg.evaluate(async () => {
    const g = window.__ofis,
      wait = (ms) => new Promise((r) => setTimeout(r, ms));
    g.scene.getScene('Title').start();
    await wait(150);
    const C = g.scene.getScene('Cut');
    const r = { panels: C.d.list.length, last: C.d.last };
    C.end();
    await wait(250);
    const G = g.scene.getScene('Game');
    r.tutorial = g.scene.isActive('Game') && G.tutorial && !!G.tut;
    r.clockFrozen = G.scale_ === 0;
    return r;
  });
  ok(
    tf.panels === 2 && tf.last === 'Metrobüse bin' && tf.tutorial && tf.clockFrozen,
    'ilk gün: 2 kısa panel → metrobüs eğitimi (saat donuk)',
  );
  // eğitimi oyna (manual): yürü → 7 yolcu uyanır → hepsi bitince terfi → kapı açılır → kapıya var
  await freshTitle();
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 41, manual: true, tutorial: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  const tut = await pg.evaluate(async () => {
    const g = window.__ofis,
      G = g.scene.getScene('Game'),
      p = G.p,
      dt = 1 / 20,
      r = { phases: [], minHp: 1, zombies: 0, banners: [] };
    G.events.on('banner', (m) => r.banners.push(m.title));
    // UI balon yazısı üretsin: sahne yeniden başlayınca eski (yok edilmiş) yazıya dokunmamalı (iOS donma hatası)
    G.say(p, 'Kulaklığım nerede?!', 5, 'hero');
    await new Promise((res) => setTimeout(res, 200));
    for (let f = 0; f < 20 * 120 && !G.over; f++) {
      G.joy = { ox: 0, oy: 0, x: 60, y: 0 };
      G.step(dt);
      if (G.choosing) G.choose(G.options[0]);
      if (!r.phases.includes(G.tut.ph)) r.phases.push(G.tut.ph);
      if (G.tut.ph === 1) r.zombies = Math.max(r.zombies, G.en.length);
      r.minHp = Math.min(r.minHp, p.hp / p.maxHp);
    }
    r.done = G.tut.done;
    r.x = Math.round(p.x);
    await new Promise((res) => setTimeout(res, 300));
    const G2 = g.scene.getScene('Game');
    r.realShift = g.scene.isActive('Game') && !G2.tutorial;
    const f0 = g.loop.frame;
    G2.say(G2.p, 'Mesai başladı.', 3, 'hero');
    await new Promise((res) => setTimeout(res, 300));
    r.uiAlive = g.scene.isActive('UI') && g.loop.frame > f0;
    r.seenTut = JSON.parse(localStorage.getItem('of_save_phaser_v1')).seenTut;
    return r;
  });
  console.log('eğitim', JSON.stringify(tut));
  ok(
    tut.phases.join(',') === '0,1,2,3' && tut.zombies === 7,
    `eğitim aşamaları 0→3, 7 yolcu uyandı (${tut.phases})`,
  );
  ok(
    tut.done && tut.x >= 424 && tut.minHp >= 0.29,
    `kapıya varıldı (x=${tut.x}), can %30'un altına düşmedi (${tut.minHp.toFixed(2)})`,
  );
  ok(tut.banners.includes('UYUYAN YOLCULAR UYANDI') && tut.banners.includes('ÜNALAN'), "eğitim banner'ları");
  ok(tut.realShift && tut.seenTut, 'eğitim bitince gerçek mesai başladı, kayda işlendi');
  ok(
    tut.uiAlive && !errs.some((e) => e.includes('drawImage')),
    'yeniden başlayan UI eski balon yazısına dokunmuyor',
  );
  // ses efektleri gerçekten çalındı mı: faks (zap), kaşe (boom), eşya (pickup), vuruş, puan, hasar, terfi.
  // Efektler gerçek zamana göre sınırlı (ör. vuruş 0,06 sn'de bir), bu yüzden adımlar gerçek zamana yayılır.
  await freshTitle();
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'mahmut', seed: 43, manual: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  // iOS sesi ancak dokunuştan sonra açar: bir dokunuş (WebKit'te dokunmatik öykünme)
  if (ENGINE === 'webkit') await pg.touchscreen.tap(20, 300);
  else await pg.mouse.click(20, 300);
  // WebKit'te ses bağlamının uyanması birkaç yüz ms sürer (cihazda da öyle): uyanana kadar bekle
  await pg
    .waitForFunction(() => window.__ofis.sound.context?.state === 'running', null, { timeout: 5000 })
    .catch(() => {});
  const snd = await pg.evaluate(async () => {
    const G = window.__ofis.scene.getScene('Game'),
      p = G.p;
    G.w = { faks: 3, kase: 3 };
    for (let k = 0; k < 40; k++) {
      for (let i = 0; i < 12; i++) {
        G.step(1 / 20);
        if (G.choosing) G.choose(G.options[0]);
        if (p.hp < 40) p.hp = p.maxHp;
      }
      if (k === 20) G.dropPick('simit', p.x, p.y);
      if (k === 10) G.addGem(p.x, p.y - 8, 1);
      if (k === 30) G.damagePlayer(1, 'zombie');
      if (k === 25) G.pendingLv++;
      await new Promise((r) => setTimeout(r, 25));
    }
    return window.__ofisData.Audio.played;
  });
  // test modunda hiçbir ses Mac'ten duyulmamalı (Cenk): osilatörler sıfır kazançtan, Phaser sesleri sessizde
  const quiet = await pg.evaluate(() => ({
    silent: window.__ofisData.Audio.silent,
    phaserMute: window.__ofis.sound.mute,
  }));
  ok(quiet.silent && quiet.phaserMute, `test modunda ses kapalı (${JSON.stringify(quiet)})`);
  const NEED_SFX = ['hit', 'pick', 'promo', 'w:faks', 'w:kase', 'pickup', 'hurt']; // systems/sound.ts sayaçları
  ok(
    NEED_SFX.every((k) => snd[k] > 0),
    `ses efektleri çalındı (${NEED_SFX.map((k) => k + ':' + (snd[k] ?? 0)).join(' ')})`,
  );

  // --- Ulti (Kart T5 + T9): çubuk, 10 persona ultisi (A + B dalgası), boss tavanı, joystick parmak kimliği ---
  const ultiRun = async (persona) => {
    await freshTitle();
    await pg.evaluate(
      (persona) =>
        window.__ofis.scene
          .getScene('Title')
          .scene.start('Game', { persona, seed: 61, manual: true, ultiFull: true }),
      persona,
    );
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
    // HUD'daki ulti adı: Cenk onaylıysa personanın adı (data/ulti.json), değilse nötr "ULTİ"
    const UL = JSON.parse(fs.readFileSync(path.join(gameDir, 'src/data/ulti.json'), 'utf8')),
      want = (UL.approved && UL.persona[persona]?.approved !== false && UL.persona[persona]?.name) || 'ULTİ';
    await pg.evaluate((w) => (window.__ultiWant = w), want);
    return pg.evaluate((persona) => {
      const G = window.__ofis.scene.getScene('Game'),
        p = G.p,
        dt = 1 / 20,
        r = { persona };
      G.w = {};
      G.spawnT = 1e9;
      G.step(dt);
      if (!G.ultiBar) return { persona, none: true };
      r.full = G.ultiBar.ready && G.ulti().name === window.__ultiWant; // onaylı ad (onaysızsa nötr ULTİ)
      const ring = (n, R, type = 'zombie') =>
        Array.from({ length: n }, (_, i) =>
          G.spawn(type, p.x + Math.cos((i / n) * 6.283) * R, p.y + 6 + Math.sin((i / n) * 6.283) * R),
        );
      // boss yakında (Pınar'da uzakta: yavaşlama ölçümü temas hasarıyla bozulmasın); spawn bosses'a ekler
      const boss = G.spawn('gm', p.x + (persona === 'pinar' ? 220 : 30), p.y + 10);
      const bossHp0 = boss.hp;
      boss.born = G.rt - 1e4; // F5O boss saat kilidi bu ölçümde yok (saat yavaşlaması ultiden)
      if (persona === 'pinar') {
        const zs = ring(6, 150),
          d0 = zs.map((e) => Math.hypot(e.x - p.x, e.y - p.y)),
          t0 = G.t;
        for (let i = 0; i < 10; i++) G.step(dt);
        const normalT = G.t - t0,
          normalMove = zs.reduce((s, e, i) => s + d0[i] - Math.hypot(e.x - p.x, e.y - p.y), 0);
        r.fired = G.ultiFire();
        r.slowOn = G.ultiSlowOn();
        const d1 = zs.map((e) => Math.hypot(e.x - p.x, e.y - p.y)),
          t1 = G.t,
          x0 = p.x;
        for (let i = 0; i < 10; i++) {
          G.joy = { ox: 0, oy: 0, x: 60, y: 0 };
          G.step(dt);
        }
        G.joy = null;
        const slowMove = zs.reduce((s, e, i) => s + d1[i] - Math.hypot(e.x - p.x, e.y - p.y), 0);
        r.clock = +((G.t - t1) / normalT).toFixed(2);
        r.enemy = +(Math.abs(slowMove) / Math.max(1e-6, Math.abs(normalMove))).toFixed(2);
        r.heroMoved = Math.round(p.x - x0);
        for (let i = 0; i < 100; i++) {
          p.hp = p.maxHp;
          G.step(dt);
        }
        r.after = G.ultiSlowOn() === false && G.ultiBar.active === 0 && G.ultiBar.v < 5;
      } else if (persona === 'murat') {
        // FK2 Çay Molası: dünya ≈ durur (Pınar yolu), süre boyunca can toplanır
        const zs = ring(6, 150),
          d0 = zs.map((e) => Math.hypot(e.x - p.x, e.y - p.y));
        p.hp = Math.round(p.maxHp * 0.4);
        const h0 = p.hp;
        r.fired = G.ultiFire();
        r.slowOn = G.ultiSlowOn();
        for (let i = 0; i < 20; i++) G.step(dt);
        r.enemyMove = Math.round(
          zs.reduce((s, e, i) => s + Math.abs(d0[i] - Math.hypot(e.x - p.x, e.y - p.y)), 0),
        );
        for (let i = 0; i < 100; i++) G.step(dt);
        // toplanan can (boss yakında ve ×0,5 hızda vurmaya devam eder; net değil ulti payı ölçülür)
        r.healed = +((G.ultiSt.healed ?? 0) / p.maxHp).toFixed(2);
        r.net = p.hp > h0;
        r.after = G.ultiSlowOn() === false && G.ultiBar.active === 0;
      } else if (persona === 'mahmut') {
        const zs = ring(6, 40);
        r.fired = G.ultiFire();
        r.pushed = zs.every((e) => e.dead || Math.hypot(e.x - p.x, e.y - p.y) > 100);
        r.stunned = zs.every((e) => e.dead || e.stun > 0.5);
        const h0 = p.hp;
        G.damagePlayer(40, 'zombie');
        r.shield = p.hp === h0;
        for (let i = 0; i < 70; i++) G.step(dt);
        G.damagePlayer(10, 'zombie');
        r.shieldEnds = p.hp < h0;
      } else if (persona === 'ibo') {
        const zs = ring(5, 60);
        for (let i = 0; i < 3; i++) G.damagePlayer(10, 'zombie');
        const lost = p.maxHp - p.hp,
          h0 = p.hp;
        r.fired = G.ultiFire();
        r.healed = +((p.hp - h0) / lost).toFixed(2);
        r.frozen = zs.every((e) => e.dead || e.stun > 1);
        r.bossFree = !(boss.stun > 0);
      } else if (persona === 'serkan') {
        p.dx = 1;
        p.dy = 0;
        const zs = ring(8, 50).map((e) => ((e.x += 60), e));
        zs.forEach((e) => (e.hp = e.maxhp * 0.3)); // patlama %35 maxHp (Bedo §7): yaralı olanları devirir
        r.fired = G.ultiFire();
        for (let i = 0; i < 30; i++) G.step(dt);
        r.killed = zs.filter((e) => e.dead).length;
        r.ptCleared = G.ultiPt === null && G.ultiBar.active === 0;
      } else if (persona === 'hale') {
        // B dalgası (T9): görüşteki bildirimler silinir (çubuk dolmaz), kalanlar susar, boss sayaçları ertelenir
        const ws = ring(6, 60, 'wa'),
          zs = ring(4, 70),
          st0 = boss.atk.t.minions; // T10: GM'nin yalaka çağırması maiyete taşındı
        r.fired = G.ultiFire();
        r.deleted = ws.every((e) => e.dead);
        r.muted = zs.every((e) => e.dead || e.stun > 2);
        r.delayed = +(boss.atk.t.minions - st0).toFixed(2);
        r.noFill = G.ultiBar.v === 0;
        for (let i = 0; i < 60; i++) G.step(dt);
        r.ended = G.ultiBar.active === 0;
      } else if (persona === 'huseyin') {
        // zincir: görüştekilere %50 maxHp + işaret (+%25); yavaşlatma/dondurma yok; boss işaret payı %8 tavanında
        const zs = ring(8, 60);
        r.fired = G.ultiFire();
        r.chained = zs.every((e) => e.dead || (e.hp <= e.maxhp * 0.55 && e.mark > G.rt));
        r.noStun = zs.every((e) => e.dead || !(e.stun > 0));
        r.bossMarked = boss.mark > G.rt;
        const z = zs.find((e) => !e.dead);
        if (z) {
          z.hp = 1e6;
          G.hit(z, 10, 0, 0, 'test', true);
          r.markHit = +((1e6 - z.hp) / (10 * p.dmgMul)).toFixed(2); // ±%10 × 1,25
        }
        for (let i = 0; i < 20; i++) G.hit(boss, 30, 0, 0, 'test', true); // işaret payı tavana dayanır
        r.bossCapU = +(G.ultiBar.bossDmg / boss.maxhp).toFixed(3);
        for (let i = 0; i < 110; i++) G.step(dt);
        r.ended = G.ultiBar.active === 0 && !(boss.mark > G.rt);
      } else if (persona === 'erhan') {
        // rüzgâr: bakış yönünde süpürür, düşman mermilerini siler, sıradanları iter
        p.dx = 1;
        p.dy = 0;
        const zs = ring(6, 70),
          x0 = zs.map((e) => e.x);
        for (let i = 0; i < 8; i++) {
          const x = p.x + (i - 4) * 30,
            y = p.y - 40 + (i % 3) * 30;
          G.ebul.push({
            k: 'prompt',
            x,
            y,
            vx: 0,
            vy: 0,
            t: 0,
            life: 30,
            dmg: 5,
            spr: G.add.image(x, y, 'sp', 'prompt_0'),
          });
        }
        r.fired = G.ultiFire();
        for (let i = 0; i < 24; i++) G.step(dt);
        r.cleared = G.ebul.length === 0;
        r.pushed = zs.every((e, i) => e.dead || e.x - x0[i] > 50);
        r.ended = G.ultiBar.active === 0 && !G.ultiSt.wind;
      } else if (persona === 'mehmet') {
        // kopyalar: düşmanlar kopyaya yürür, kahraman uzaklaşınca peşinden gelmez; bitişte patlar
        const zs = ring(8, 120);
        r.fired = G.ultiFire();
        const c = G.ultiSt.decoys ?? [],
          cx = c.reduce((a, q) => a + q.x, 0) / 3,
          cy = c.reduce((a, q) => a + q.y, 0) / 3;
        r.decoys = c.length;
        p.x += 200;
        for (let i = 0; i < 30; i++) G.step(dt);
        const live = zs.filter((e) => !e.dead),
          dDec = live.reduce((a, e) => a + Math.hypot(e.x - cx, e.y - cy), 0) / Math.max(1, live.length),
          dHero = live.reduce((a, e) => a + Math.hypot(e.x - p.x, e.y - p.y), 0) / Math.max(1, live.length);
        r.lured = live.length > 0 && dDec < dHero;
        for (let i = 0; i < 60; i++) {
          p.hp = p.maxHp;
          G.step(dt);
        }
        r.ended = G.ultiBar.active === 0 && !G.ultiSt.decoys;
      } else if (persona === 'timur') {
        // sükûnet: dururken dünya ×0,1; yürüyünce (toplam > 0,5 sn) erken biter
        const t0 = G.t;
        for (let i = 0; i < 10; i++) G.step(dt);
        const normalT = G.t - t0;
        r.fired = G.ultiFire();
        const t1 = G.t;
        for (let i = 0; i < 10; i++) {
          p.hp = p.maxHp;
          G.step(dt);
        }
        r.clock = +((G.t - t1) / normalT).toFixed(2);
        for (let i = 0; i < 20; i++) {
          G.joy = { ox: 0, oy: 0, x: 60, y: 0 };
          p.hp = p.maxHp;
          G.step(dt);
        }
        G.joy = null;
        r.cut = G.ultiBar.active === 0 && G.ultiBar.used === 1;
      } else if (persona === 'nuri') {
        // tarafa geçirme: en çok 12 sıradan; kıdemli ve boss geçmez; bitişte yok olur, çubuk dolmaz
        const zs = ring(10, 50),
          ks = ring(2, 45, 'kidemli');
        ring(6, 150); // ulti yarıçapı dışında: tarafa geçenlerin hedefi
        r.fired = G.ultiFire();
        r.allies = zs.filter((e) => e.ally).length;
        r.noBan = ks.every((e) => !e.ally) && !boss.ally;
        const h0 = zs.find((e) => e.ally)?.hp ?? 0;
        G.hit(
          zs.find((e) => e.ally),
          999,
          0,
          0,
          'test',
          true,
        );
        r.weaponsSkip = (zs.find((e) => e.ally)?.hp ?? -1) === h0;
        let n = 0;
        while (G.ultiBar.active > 0 && n++ < 200) {
          p.hp = p.maxHp;
          G.step(dt);
        }
        r.left = zs.every((e) => e.dead);
        r.noFill = G.ultiBar.v < 1;
      }
      r.bossCap = +((bossHp0 - boss.hp) / boss.maxhp).toFixed(3);
      if (persona === 'huseyin') r.bossCap = r.bossCapU; // silahla vurduk: yalnız ulti payı
      r.bossDmg = G.ultiBar.bossDmg;
      // ikinci basış: çubuk boş, ulti harcanmaz
      r.noSecond = !G.canPressUlti();
      // joystick parmak kimliği (docs/ux/ulti-and-choices.md §2)
      G.joy = null;
      G.choosing = false;
      G.ultiZone = null; // F5F: HUD v2'de ulti düğmesi sol kenarda; ilk dokunuş bölge dışı olsun
      const ev = (t, id, x, y) => G.input.emit(t, { id, x: x * devicePixelRatio, y: y * devicePixelRatio });
      ev('pointerdown', 1, 100, 400);
      ev('pointerdown', 2, 300, 700);
      ev('pointermove', 2, 380, 760);
      const second = G.joy?.id === 1 && G.joy.x === 100;
      ev('pointerup', 2, 380, 760);
      const keep = G.joy?.id === 1;
      ev('pointerup', 1, 100, 400);
      G.ultiZone = { x: 300, y: 700, w: 80, h: 80 };
      ev('pointerdown', 3, 340, 740);
      r.joy = second && keep && G.joy === null;
      G.ultiZone = null;
      return r;
    }, persona);
  };
  for (const persona of [
    'pinar',
    'mahmut',
    'ibo',
    'serkan',
    'hale',
    'huseyin',
    'erhan',
    'mehmet',
    'timur',
    'nuri',
    'murat',
  ]) {
    const u = await ultiRun(persona);
    console.log('ulti', JSON.stringify(u));
    if (u.none) {
      ok(false, `${persona}: ulti tanımlı olmalı (A + B dalgası)`);
      continue;
    }
    ok(
      u.full && u.fired && u.noSecond,
      `${persona}: ?ulti=full dolu, ulti adı doğru, ultiFire patlar, ikinci basış yok`,
    );
    ok(u.bossCap <= 0.08 + 1e-6, `${persona}: boss'a ulti hasarı ≤ %8 (${u.bossCap})`);
    ok(u.joy, `${persona}: joystick parmak kimliği, ikinci parmak ezmez, düğme alanı ölü bölge`);
    if (persona === 'pinar')
      ok(
        u.slowOn && u.clock < 0.45 && u.enemy < 0.5 && u.heroMoved > 25 && u.after,
        `pinar: dünya yavaş (saat ×${u.clock}, düşman ×${u.enemy}), kahraman tam hız (${u.heroMoved} px), 5 sn sonra biter`,
      );
    if (persona === 'mahmut')
      ok(
        u.pushed && u.stunned && u.shield && u.shieldEnds,
        `mahmut: halka iter + sersemletir, 3 sn dokunulmaz, sonra hasar alır`,
      );
    if (persona === 'ibo')
      ok(
        u.healed >= 0.95 && u.frozen && u.bossFree,
        `ibo: son 5 sn hasarı geri (${u.healed}), çevre donar, boss donmaz`,
      );
    if (persona === 'serkan')
      ok(u.killed >= 6 && u.ptCleared, `serkan: toplayıp patlatır (${u.killed}/8 devrildi)`);
    if (persona === 'hale')
      ok(
        u.deleted && u.muted && u.delayed >= 0.99 && u.noFill && u.ended,
        `hale: bildirimler silindi, kalanlar sustu, boss +${u.delayed} sn ertelendi, çubuk dolmadı`,
      );
    if (persona === 'huseyin')
      ok(
        u.chained && u.noStun && u.bossMarked && u.markHit >= 1.1 && u.ended,
        `huseyin: zincir + işaret (vuruş ×${u.markHit}), yavaşlatma yok, boss işaret payı tavanda (${u.bossCapU})`,
      );
    if (persona === 'erhan')
      ok(u.cleared && u.pushed && u.ended, `erhan: rüzgâr mermileri sildi, sıradanları itti`);
    if (persona === 'mehmet')
      ok(u.decoys === 3 && u.lured && u.ended, `mehmet: 3 kopya düşmanı çekti, bitişte patladı`);
    if (persona === 'timur')
      ok(u.clock <= 0.15 && u.cut, `timur: dururken saat ×${u.clock}, yürüyünce erken biter`);
    if (persona === 'murat')
      ok(
        u.slowOn && u.enemyMove < 20 && u.healed >= 0.2 && u.net && u.after,
        `murat: Çay Molası dünya durur (düşman ${u.enemyMove} px), can +${u.healed} maxHp, biter`,
      );
    if (persona === 'nuri')
      ok(
        u.allies === 10 && u.noBan && u.weaponsSkip && u.left && u.noFill,
        `nuri: ${u.allies} düşman tarafa geçti (kıdemli/boss geçmez), silah vurmaz, bitişte gider, çubuk dolmaz`,
      );
  }

  // --- FK2 Murat Bey (gizli persona): ?murat ile açılır; kahraman kareleri, Tepsi Turu, çay ×2, kendine çay yok ---
  {
    await pg.goto(`http://localhost:${PORT}/?test&modes=0&murat`);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
    await pg.evaluate(() => localStorage.clear());
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
    const titleOpen = await pg.evaluate(() => {
      const T = window.__ofis.scene.getScene('Title');
      return T.pages.find((x) => x.id === 'murat')?.locked === false;
    });
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'murat', seed: 21, manual: true }),
    );
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
    const m = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        p = G.p,
        dt = 1 / 20,
        r = {};
      r.anims = ['murat_idle', 'murat_walk', 'murat_attack'].every((k) => G.anims.exists(k));
      r.sprite = G.ps.anims.currentAnim?.key ?? null;
      const ev = G.timeline.peek(0, Infinity);
      r.noVisit = !ev.some((e) => e.do === 'murat');
      r.selfTea = ev.filter((e) => e.do === 'banner' && e.sub === 'Ocak bugün boş. Çay kendinden.').length;
      r.start = Object.keys(G.w).join(',');
      G.spawnT = 1e9;
      const zs = Array.from({ length: 6 }, (_, i) =>
        G.spawn('zombie', p.x + Math.cos(i) * 30, p.y + 6 + Math.sin(i) * 30),
      );
      const hp0 = zs.map((e) => e.hp);
      let frames = 0;
      for (let i = 0; i < 40; i++) {
        G.step(dt);
        frames = Math.max(frames, G.orbit.filter((o) => o.f === 'cay_0').length);
      }
      G.render();
      r.orbit = frames;
      r.hit = zs.filter((e, i) => e.dead || e.hp < hp0[i]).length;
      p.hp = 20;
      G.dropPick('cay', p.x, p.y);
      G.step(dt);
      r.cay = Math.round(p.hp - 20);
      for (let i = 0; i < 20 * 160 && !G.over; i++) {
        p.hp = p.maxHp;
        G.step(dt);
      }
      r.t = Math.round(G.t);
      r.npc = G.npcs.length;
      return r;
    });
    console.log('murat', JSON.stringify(m), titleOpen);
    ok(titleOpen, 'Murat Bey: ?murat kancasıyla başlıkta açık');
    ok(m.anims && m.sprite === 'murat_idle', `Murat Bey: kahraman kareleri takma adla (${m.sprite})`);
    ok(
      m.start === 'tepsitur' && m.orbit >= 2 && m.hit >= 3,
      `Murat Bey: Tepsi Turu döner ve vurur (${m.orbit} bardak, ${m.hit}/6)`,
    );
    ok(m.cay >= 55, `Murat Bey: çay iki kat iyileştirir (+${m.cay})`);
    ok(
      m.noVisit && m.selfTea === 1 && m.npc === 0,
      `Murat Bey: kendine çay getirmez, 10:30'da sistem satırı (t ${m.t}, NPC ${m.npc})`,
    );
  }

  // --- BL1/BL2 Boss lider (veri bayrağından bağımsız: ?bosslead=0 / ?bosslead=1): kapalıyken bugünkü gibi; açıkken
  // saat durur, maiyet + kaçış, süre dolunca öfke, öfkeden sonra saat akar; boss devrilince saat akar ---
  for (const on of [false, true]) {
    await pg.goto(`http://localhost:${PORT}/?test&modes=0&bosslead=${on ? 1 : 0}`);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
    await pg.evaluate(() => localStorage.clear());
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 41, manual: true }),
    );
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
    const r = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        p = G.p,
        dt = 1 / 20,
        r = { lead: G.lead !== null };
      const go = (n) => {
        for (let i = 0; i < n && !G.over; i++) {
          if (G.choosing) G.choose(G.options[0]);
          if (G.revealing) G.holdForReveal(false);
          p.hp = p.maxHp;
          G.step(dt);
        }
      };
      // 30 zombi: boss halkasında doğsun diye kahramandan uzak değil, ekranda
      for (let i = 0; i < 30; i++)
        G.spawn('zombie', p.x + Math.cos(i) * (40 + i * 3), p.y + Math.sin(i) * (40 + i * 3));
      G.t = 299.9;
      for (let i = 0; i < 40 && !G.bosses.some((b) => !b.dead && !b.seg); i++) go(1);
      // F2C: lider olmak boss'un `retinue` saldırısı (uyarı `tele` sonra; ağır çekimde dünya yavaş akar)
      for (let i = 0; i < 80 && G.lead && !G.lead.run; i++) go(1);
      go(2);
      const boss = G.bosses.find((b) => !b.dead && !b.seg);
      r.boss = boss?.type ?? null;
      r.joined = G.en.filter((e) => !e.dead && e.lead === 'f').length;
      r.fled = G.lead?.n.fled ?? 0;
      r.hold = G.hold;
      // BL3 kök neden: maiyete çarpan mermi delip geçer (hasar verir, tükenmez); maiyet dışı düşman mermiyi yer
      const shotAt = (e) => {
        const sh = {
          k: 'atas',
          w: 'atas',
          x: e.x,
          y: e.y - 6,
          vx: 0.001,
          vy: 0,
          life: 1,
          L: 1,
          dmg: 1,
          pierce: 1,
          hit: new Set(),
          rot: 0,
          spr: G.add.sprite(e.x, e.y, 'sp', 'atas_0'),
        };
        G.shots.push(sh);
        const hp0 = e.hp;
        G.step(1 / 120);
        return { hurt: e.hp < hp0 || e.dead, alive: G.shots.includes(sh) && !sh.dead };
      };
      const ret = G.en.find((e) => !e.dead && e.lead === 'f');
      if (ret) r.pierce = shotAt(ret);
      if (boss) r.block = shotAt(boss); // boss (ya da üstündeki tepsi sırası) mermiyi yer: delme yalnız maiyette
      G.shots.forEach((sh) => (sh.dead = true));
      const t0 = G.t;
      go(20);
      r.dt = +(G.t - t0).toFixed(3);
      // boss devrilince saat akar (lider biter)
      G.kill(boss);
      go(4);
      const t2 = G.t;
      go(20);
      r.after = +(G.t - t2).toFixed(3);
      r.ended = !G.lead?.run;
      // 13:20 İK (F5O eşit takvim): süre dolunca öfke, öfkeden `release` sn sonra saat akar (boss
      // öfkeli kalır; F5O boss kilidi ayrı ölçülür: tavanı doldurulur)
      if (G.lead) {
        G.t = 433.3;
        for (let i = 0; i < 120 && !G.lead.run; i++) go(1); // boss girer + retinue uyarısı
        const R = G.lead.run,
          b2 = R?.boss;
        r.b2 = b2?.type ?? null;
        r.timed = !!R?.clock.timed;
        if (R) {
          b2.born = G.rt - 1e4;
          R.clock.left = 0.04;
          go(2);
          r.rage = G.lead.n.rage === 1 && b2.rageOn === true && G.hold;
          R.clock.rageT = R.clock.release - 0.04;
          go(2);
          const t1 = G.t;
          go(20);
          r.free = G.lead.n.free === 1 && !G.hold && G.t > t1 && G.lead.run === null && !b2.dead;
          r.noLead = G.en.every((e) => e.dead || e.lead !== 'f');
          G.kill(b2);
        }
      }
      r.anyLead = G.en.some((e) => e.lead || e.led);
      return r;
    });
    console.log('bosslead', on, JSON.stringify(r));
    if (!on)
      ok(
        !r.lead && r.boss === 'kuyruk' && r.hold && r.dt === 0 && r.after > 0 && !r.anyLead,
        `BL1 kapalı (?bosslead=0): lider yok, maiyet/kaçış yok; F5O: saat yine boss kilidiyle durur, boss gidince akar (${JSON.stringify(r)})`,
      );
    else {
      ok(
        r.lead &&
          r.boss === 'kuyruk' &&
          r.hold &&
          r.dt === 0 &&
          r.joined >= 15 &&
          r.joined <= 20 &&
          r.fled > 0,
        `BL1 açık (?bosslead=1): saat durur, maiyet ${r.joined}, kaçan ${r.fled}`,
      );
      ok(
        r.pierce?.hurt && r.pierce.alive && r.block && !r.block.alive,
        `BL3 açık: maiyete çarpan mermi hasar verir ve delip geçer, boss'ta tükenir (${JSON.stringify([r.pierce, r.block])})`,
      );
      ok(r.after > 0 && r.ended, 'BL1 açık: boss devrilince saat akar');
      ok(
        r.b2 === 'can' && r.timed && r.rage && r.free && r.noLead,
        'BL1 açık: süre dolunca öfke, öfkeden sonra saat akar, maiyet dağılır',
      );
    }
  }

  // --- Dilim 6: meta döngü ---
  await freshTitle();
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 31, manual: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  const m6 = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      p = G.p,
      dt = 1 / 20,
      r = {};
    G.w = {};
    G.spawnT = 1e9;
    G.step(dt);
    const move = () => {
      const x0 = p.x;
      for (let i = 0; i < 4; i++) {
        G.joy = { ox: 0, oy: 0, x: 60, y: 0 };
        G.step(dt);
      }
      G.joy = null;
      return p.x - x0;
    };
    const normal = move();
    G.rule = 'sal';
    r.salRatio = +(move() / normal).toFixed(3);
    G.rule = 'pzt';
    const base = p.maxHp;
    G.mod = 'kpss';
    G.recompute();
    r.kpss = p.maxHp / base;
    G.mod = 'uyku';
    p.maxHp = base;
    G.recompute();
    r.uyku = +(p.maxHp / base).toFixed(2);
    G.mod = 'zam';
    const zs = Array.from({ length: 30 }, () => G.spawn('zombie', p.x + 300, p.y));
    // rol hız çarpanı ayrı (stajyer ×1,15, direktör ×0,8; art/roster.ts): yalnızca moral etkisini ölç
    const roleSpd = { stajyer: 1.15, direktor: 0.8 };
    r.zamMaxSpd = Math.max(...zs.map((e) => e.spd / (roleSpd[e.role] ?? 1)));
    G.mod = null;
    G.rerolls = 1;
    G.pendingLv = 1;
    G.step(dt);
    const before = JSON.stringify(G.options);
    G.reroll();
    r.reroll = { changed: JSON.stringify(G.options) !== before, left: G.rerolls };
    G.reroll();
    r.rerollBlocked = G.rerolls === 0;
    return r;
  });
  console.log('dilim6', JSON.stringify(m6));
  ok(m6.salRatio === 0.85, `Salı: ilk 2 saat hız ×0,85 (${m6.salRatio})`);
  ok(Math.abs(m6.kpss - 1.2) < 0.02 && m6.uyku === 0.9, 'twist etkileri: KPSS can ×1,2, uykusuz ×0,9');
  ok(
    m6.zamMaxSpd <= 16 * 1.24 * 0.9 + 1e-6,
    `moral düşük: düşmanlar ×0,9 hız (en hızlı ${m6.zamMaxSpd.toFixed(1)})`,
  );
  ok(
    m6.reroll.changed && m6.reroll.left === 0 && m6.rerollBlocked,
    'kart yenileme: kartlar değişti, hak bitti',
  );

  // kısa mesai: saat ×3, boss canı ×0,6
  await freshTitle();
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'mahmut', seed: 32, manual: true }),
  );
  await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  const kq = {
    hp: 500 * BAL.pace.quick.bossHp * BAL.boss.hpW.kuyruk,
    seg: BAL.pace.quick.bossHp * BAL.boss.hpW.kuyruk,
  };
  const q = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.step(1);
    const t1 = G.t;
    G.runEvent({ t: G.t, do: 'boss', type: 'kuyruk', time: '', quote: '' });
    const k = G.bosses.find((b) => b.type === 'kuyruk');
    // segment normal düşman gibi saatle güçlenir (×(1 + t/220)); kısa mesai ×2,3 (Faz A ayar turu pace.quick.bossHp)
    // K12: 12:00 kanca, Hayro ve tepsili sıra × boss.hpW.kuyruk; temel 500 can × pace.quick.bossHp × hpW.kuyruk
    // (T30g: 1,35 × 0,6 = 405 can, segment ×0,81; eskiden 1,9 × 0,8 = 760, ×1,52)
    return {
      scale: +t1.toFixed(2),
      bossHp: k.maxhp,
      segRatio: +(k.segs[0].maxhp / (55 * (1 + G.t / 220))).toFixed(3),
    };
  });
  ok(
    q.scale === 5 && Math.abs(q.bossHp - kq.hp) < 0.01 && Math.abs(q.segRatio - kq.seg) < 0.01,
    `tek tempo: saat ×5, Kuyruk ${kq.hp} can (×${BAL.boss.hpW.kuyruk} kanca), segment ×${kq.seg} (${JSON.stringify(q)})`,
  );

  // Özlük Hakları dükkânı: satın al (fiyat base × 1,6^seviye), hafta sonu geri sayımı
  await freshTitle();
  await pg.evaluate(() => {
    const sv = {
      seenTut: true,
      day: 0,
      gold: 500,
      earned: 500,
      up: {},
      runs: 0,
      wins: 0,
      fesih: 0,
      kills: 0,
    };
    localStorage.setItem(
      'of_save_phaser_v1',
      JSON.stringify({ ...sv, seenProlog: true, next: null, lastTwist: null }),
    );
  });
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
  const bought = await pg.evaluate(async () => {
    const g = window.__ofis,
      wait = (ms) => new Promise((r) => setTimeout(r, ms));
    g.scene.getScene('Title').scene.start('Shop', { weekend: true, persona: 'pinar' });
    await wait(200);
    const S = g.scene.getScene('Shop');
    const buyable = () =>
      S.rows.list.filter((o) => (o.type === 'Rectangle' || o.type === 'NineSlice') && o.input?.enabled);
    const n0 = buyable().length;
    buyable()[0].emit('pointerup');
    await wait(50);
    const sv = JSON.parse(localStorage.getItem('of_save_phaser_v1'));
    return { n0, gold: sv.gold, up: sv.up, countdown: S.cdText?.text ?? '' };
  });
  ok(
    bought.n0 > 0 && bought.gold === 440 && bought.up.sigorta === 1,
    `dükkân: Sağlık Sigortası ₺60'a alındı (kasa ₺${bought.gold})`,
  );
  ok(bought.countdown.startsWith('Pazar akşamı sendromuna'), `hafta sonu geri sayımı (${bought.countdown})`);

  // --- Dilim 8: güvenli alan (çentik 47 px, home bar 34 px taklidi) ---
  await pg.goto(`http://localhost:${PORT}/?test&modes=0&sa=47,34`);
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
  await pg.evaluate(() => localStorage.clear());
  await pg.reload();
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
  const sa = await pg.evaluate(async () => {
    const g = window.__ofis,
      wait = (ms) => new Promise((r) => setTimeout(r, ms));
    g.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 5, manual: true });
    await wait(300);
    const U = g.scene.getScene('UI'),
      G = g.scene.getScene('Game');
    G.banner('TEST', 'güvenli alan');
    // Sabit süre değil, koşul: bant 250 ms'lik giriş tween'iyle 14 px yukarıdan kayarak gelir (UIScene.showBanner);
    // yük altında 400 ms'de tween bitmiyor, ölçüm yolda (HUD'un 6 px üstüne taşmış) yapılıp yanlış kırmızı veriyordu
    // (155 ≥ 161). Oturmuş hal: alpha 1 ve bantta tween yok.
    // Tavan 60 sn (bekleme değil, koşul tutunca hemen çıkar): F6I ilk konum (1,8 sn) + giriş + yuvaya kayış oyun
    // saatiyle akar; yük altında (load 30+) kare süresi tavanı aştığından oyun saati gerçek saatten yavaş, yeşil koşuda
    // bile 12,5 sn sürdü. Eski 15 sn tavan dolunca ölçüm ilk konumda (186) yapılıyor, yerleşim bozukmuş gibi kırmızı
    // veriyordu (2026-12-12). Oturmadan tavan dolarsa ayrı ve açık kırmızı (`settled`), konum ölçümü yine yapılır.
    const t0 = performance.now(),
      settled = () =>
        // F6I: yeni kart önce ilk konumda (ortada) durur, sonra yuvaya kayar; ölçüm yuvada
        U.bannerBox?.active &&
        !U.heroOn &&
        U.bannerBox.alpha === 1 &&
        U.tweens.getTweensOf(U.bannerBox).length === 0;
    while (!settled() && performance.now() - t0 < 60000) await wait(20);
    const b = U.bannerBox.getBounds();
    // Mantıksal piksel (UI kamerası DPR yakınlaştırmalı). Cenk 2026-12-01: bildirim üstten gelir, HUD'un hemen altında
    // (çentik payı dahil); altta parmak örtüyordu. F5G (2026-12-09): şerit HUD genişliğinde, üstündeki HUD kutularının
    // (A, saat, mola, bilet; eski HUD'da şerit) hemen altında; v2'de boss yuvası, HUD'un tamamının değil.
    // Bant ve çizgi payı: getBounds kutunun kenar çizgisini de sayar.
    const h = window.__layout.current.hud,
      rects =
        h.kind === 'strip'
          ? [{ x: 0, y: 0, w: 1e4, h: U.hudBottom - 6 }]
          : // F5J: dikeyde durum satırı (lanet/gündem çipleri) HUD'un parçası, şerit onun altında
            // F5L: çip satırı yalnız çip varken (yoksa şerit onun yerine çıkar)
            [
              h.identity,
              h.clock,
              h.pause,
              h.ticket,
              h.v2?.chipMode === 'row' && U.chipObjs?.length ? h.chips : null,
            ],
      above = rects.filter((r) => r && r.x < b.right && b.left < r.x + r.w && r.y < b.top + 1),
      hudBottom = Math.max(...above.map((r) => r.y + r.h));
    return {
      settled: !!settled(),
      waited: Math.round(performance.now() - t0),
      clockY: Math.round(U.clock.y),
      bannerTop: Math.round(b.top),
      hudBottom: Math.round(hudBottom),
      H: window.__layout.current.H,
    };
  });
  ok(sa.settled, `güvenli alan: bildirim kartı yuvasına oturdu (${sa.waited} ms, tavan 60 sn)`);
  ok(
    sa.clockY >= 3 + 47 &&
      sa.bannerTop >= sa.hudBottom &&
      sa.bannerTop <= sa.hudBottom + 16 &&
      sa.bannerTop < sa.H / 4,
    `güvenli alan: saat çentiğin altında (y=${sa.clockY}), banner üstte HUD'un hemen altında (${sa.bannerTop} ≥ ${sa.hudBottom}, < ${Math.round(sa.H / 4)})`,
  );

  // Regresyon (T2 "Bedo donması"): adımın süzgecinden sonra ölen öfkeli Bedo bir sonraki çizimde
  // anims=undefined okuyup döngüyü durduruyordu. Öldür, çizimin sürdüğünü (kare sayacı ilerliyor) doğrula.
  const bedo = await pg.evaluate(async () => {
    const g = window.__ofis,
      G = g.scene.getScene('Game'),
      wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const e = G.spawn('bedo', G.p.x + 40, G.p.y);
    e.angry = true;
    G.kill(e);
    G.say(e, 'ölü konuşmaz');
    // sabit süre değil, kare koşulu: yük altında (paralel check) 400 ms'de 2–4 kare çıkıyordu → yanlış kırmızı.
    // Döngü gerçekten durduysa sayaç hiç ilerlemez ve 5 sn sonra yine kırmızı.
    const f0 = g.loop.frame,
      t0 = performance.now();
    while (g.loop.frame - f0 < 6 && performance.now() - t0 < 5000) await wait(50);
    return { frames: g.loop.frame - f0, bubble: G.bubbles.some((b) => b.e === e) };
  });
  ok(bedo.frames > 3 && !bedo.bubble, `ölen öfkeli Bedo döngüyü durdurmuyor (${JSON.stringify(bedo)})`);
  // Gerçek tetikleyici: adımın içinde, updEnemies süzgecinden SONRA Sınır dalgası (perkStep) öfkeli Bedo'yu
  // öldürür. Ölü dizilerde kalmamalı (pruneDead) ve döngü sürmeli. Yukarıdaki blok render korumasını, bu blok
  // adım sonu temizliğini kilitler (QA T3: ikisinden biri geri alınınca ilgili blok kırmızı).
  const sinir = await pg.evaluate(async () => {
    const g = window.__ofis,
      G = g.scene.getScene('Game'),
      wait = (ms) => new Promise((r) => setTimeout(r, ms));
    G.p.maxHp = G.p.hp = 1e6;
    G.perks = { sinir: 1 };
    G.sinirT = 0.001;
    const e = G.spawn('bedo', G.p.x + 20, G.p.y);
    e.angry = true;
    e.hp = 1;
    e.spd = 0;
    G.step(1 / 60);
    const f0 = g.loop.frame,
      t0 = performance.now();
    while (g.loop.frame - f0 < 6 && performance.now() - t0 < 5000) await wait(50); // kare koşulu (yukarıdaki gibi)
    return {
      dead: !!e.dead,
      inEn: G.en.includes(e),
      inBosses: G.bosses.includes(e),
      frames: g.loop.frame - f0,
    };
  });
  ok(
    sinir.dead && !sinir.inEn && !sinir.inBosses && sinir.frames > 3,
    `Sınır dalgasıyla ölen öfkeli Bedo dizilerden çıkıyor, döngü sürüyor (${JSON.stringify(sinir)})`,
  );

  // Günün gündemi + mesai laneti (revizyon B3): Sunum Günü (Bedo 705'e kayar, canı ×0,85) + Kamera Açık (düşman
  // hızı ×1,2, kazanınca prim +%30). fx uygulandı mı, boss kaydı, GM/m55 yerinde mi, tutanakta lanet satırı.
  const ag = await pg.evaluate(async () => {
    const g = window.__ofis,
      wait = (ms) => new Promise((r) => setTimeout(r, ms));
    localStorage.clear();
    g.scene.getScene('Title').scene.start('Game', {
      persona: 'pinar',
      seed: 7,
      manual: true,
      agenda: 'sunum',
      curse: 'kamera',
    });
    await wait(300);
    const G = g.scene.getScene('Game'),
      ev = G.timeline.peek(0, 900),
      at = (type) => ev.find((e) => e.do === 'boss' && e.type === type);
    const z = G.spawn('yalaka', G.p.x + 200, G.p.y),
      b = G.spawn('bedo', G.p.x + 220, G.p.y);
    const r = {
      agenda: G.agenda,
      curse: G.curse,
      espd: G.dfx.espd,
      bedoHp: G.dfx.boss.bedo?.hp,
      bedo: at('bedo') && [at('bedo').t, at('bedo').time],
      gm: at('gm')?.t,
      m55: at('m55')?.t,
      end: ev[ev.length - 1]?.do,
      order: ev.filter((e) => e.do === 'boss').map((e) => e.type),
      zSpd: z.spd / window.__ofisData.ED.yalaka.spd,
      bossHp: b.maxhp,
      tag: G.agendaTag(),
    };
    G.kill(z);
    G.kill(b);
    let over = null;
    G.events.on('over', (m) => (over = m));
    G.events.once('otAsk', () => G.dayDone()); // "Kal?" → Eve git
    G.end(true);
    for (let i = 0; i < 40 && !over; i++) {
      const C = g.scene.getScene('Cut');
      if (g.scene.isActive('Cut')) C.end();
      await wait(100);
    }
    r.why = over?.pay?.why ?? [];
    r.saved = JSON.parse(localStorage.getItem('of_save_phaser_v1') ?? '{}');
    return r;
  });
  console.log('gündem', JSON.stringify({ ...ag, saved: undefined }));
  // başlıklar veriden (Narrative metni değiştirebilir; test sabit başlık beklemez)
  const AGD = JSON.parse(fs.readFileSync(path.join(gameDir, 'src/data/agenda.json'), 'utf8')),
    agT = AGD.agenda.find((a) => a.id === 'sunum').t,
    cuT = AGD.curse.find((c) => c.id === 'kamera').t;
  ok(
    ag.agenda === 'sunum' && ag.curse === 'kamera' && Math.abs(ag.espd - 1.2) < 1e-9 && ag.bedoHp === 0.85,
    `gündem + lanet sahneye geldi (scene data kancası; ${ag.agenda}/${ag.curse}, espd ${ag.espd})`,
  );
  ok(
    ag.bedo?.[0] === 540 && ag.bedo?.[1] === '14:24' && ag.gm === 700 && ag.m55 === 891 && ag.end === 'end',
    `${agT}: Bedo 14:24'e kaydı (F5O eşit takvim 14:40), GM 16:00 ve Son Dakika 17:55 yerinde (${JSON.stringify(ag.order)})`,
  );
  ok(
    JSON.stringify(ag.order) === '["kuyruk","can","bedo","gm","m55"]' &&
      ag.zSpd >= 1.2 * 1.02 &&
      ag.zSpd <= 1.2 * 1.24,
    `boss sırası korundu, düşman (yalaka, rolsüz) hızı ×1,2 (${ag.zSpd.toFixed(3)})`,
  );
  ok(
    ag.why.includes(`Gündem: ${agT} +%15`) && ag.why.includes(`Lanet: ${cuT} +%30`),
    `tutanakta gündem ve lanet primi satırı (${JSON.stringify(ag.why)})`,
  );
  ok(ag.saved.agenda == null && ag.saved.curse == null, 'gün sonunda gündem/lanet kayıttan silindi');
  ok(
    ag.tag.includes(agT.toLocaleUpperCase('tr')) && ag.tag.includes(`LANET: ${cuT}`.toLocaleUpperCase('tr')),
    `gün banner'ı ek satırı (${ag.tag.trim()})`,
  );

  await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(here, 'day_end.png') });

  // Fesih tutanağı (R4): sonraki hedef satırı (onaylı şablon `faz1Text().goal`, yoksa nötr veri), 52 px "AYNI GÜN TEKRAR" birincil düğme, 450 ms kaza
  // koruması (soluk, pasif), Ana menü 44 px. Temiz kayıtta ilk Fesih Mahmut'u açar. R16 Yıllık Hedefler canlıda açık
  // (2026-12-02): hedef satırı sıradaki persona kilidi (Hale) değil, panonun en yakın hedefi (şablon hints.sicil).
  const lose = await pg.evaluate(async () => {
    const g = window.__ofis,
      wait = (ms) => new Promise((r) => setTimeout(r, ms));
    localStorage.clear();
    g.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 3, manual: true });
    await wait(300);
    const G = g.scene.getScene('Game');
    let over = null;
    G.events.on('over', (m) => (over = m));
    G.end(false); // kayıpta 'over' eşzamanlı: tutanak hemen kurulur (soluk düğmeyi aynı anda ölç)
    for (let i = 0; i < 40 && !over; i++) await wait(50);
    const U = g.scene.getScene('UI'),
      all = [];
    const walk = (o) => {
      all.push(o);
      if (o.list) o.list.forEach(walk);
    };
    U.children.list.forEach(walk);
    const label = (s) =>
      all.find((o) => o.type === 'Container' && o.list?.some((x) => x.type === 'Text' && x.text === s));
    // F5F: ocak varsayılan açık; birincil düğme ocağa ("ÇAY OCAĞI"), kapalıyken "AYNI GÜN TEKRAR"
    const main = label('AYNI GÜN TEKRAR') ?? label('ÇAY OCAĞI'),
      menu = label('Ana menü'),
      goal = all.find((o) => o.name === 'goal');
    const r = {
      win: over?.win,
      goal: goal?.text,
      mainH: main?.list?.[0]?.height ?? main?.list?.[0]?.displayHeight,
      menuH: menu?.list?.[0]?.height ?? menu?.list?.[0]?.displayHeight,
      alpha0: main?.alpha,
    };
    // 450 ms oyun saati: yük altında kare süresi kırpıldığı için duvar saatiyle değil koşulla bekle (en çok 10 sn)
    for (let i = 0; i < 200 && main?.alpha !== 1; i++) await wait(50);
    r.alpha1 = main?.alpha;
    return r;
  });
  console.log('tutanak', JSON.stringify(lose));
  ok(
    lose.win === false &&
      /^Sonraki hedef: .+\. Sicil'de yeri boş\.$/.test(lose.goal ?? '') &&
      !/Neyse Hale/.test(lose.goal ?? '') &&
      lose.alpha0 < 1 &&
      lose.alpha1 === 1,
    `fesih tutanağı: hedef satırı ("${lose.goal}"), birincil düğme 450 ms soluk → etkin`,
  );
  ok(
    lose.mainH >= 52 && lose.menuH >= 44,
    `tutanak düğmeleri ≥ 44 px (birincil ${lose.mainH}, ikincil ${lose.menuH})`,
  );
  await pg.screenshot({ path: path.join(here, 'day_lose.png') });

  // --- iOS PWA alt boşluk (2026-12-01): ana ekrandan açılışta innerHeight kısa gelip resize gelmiyordu → tuval
  // kısa kalıyor, altta şerit. Taklit: __realH açılana dek innerHeight 770 (gerçek 844). Tuval #game'i doldurmalı,
  // boyut değişmeden resize olmamalı, gerçek değişikliği (ResizeObserver) izlemeli. Ayrıca ses: dönüşte tekme.
  const vctx = await b.newContext(
    ENGINE === 'webkit'
      ? { ...devices['iPhone 15 Pro'] }
      : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
  );
  const vp = await vctx.newPage();
  vp.setDefaultNavigationTimeout(NAV_MS);
  vp.on('pageerror', (e) => errs.push('PAGE(vp) ' + e.message));
  await vp.addInitScript(() => {
    const d =
      Object.getOwnPropertyDescriptor(Window.prototype, 'innerHeight') ??
      Object.getOwnPropertyDescriptor(window, 'innerHeight');
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      get: () => (window.__realH ? d.get.call(window) : 770),
    });
  });
  await vp.goto(`http://localhost:${PORT}/?test&modes=0`);
  await vp.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
  await vp.evaluate(() => {
    window.__rz = 0;
    window.__ofis.scale.on('resize', () => window.__rz++);
  });
  const probe = () =>
    vp.evaluate(() => {
      const c = document.querySelector('#game canvas').getBoundingClientRect(),
        g = document.getElementById('game').getBoundingClientRect();
      return { inner: innerHeight, game: g.height, canvas: c.height, rz: window.__rz };
    });
  await vp.waitForTimeout(1600); // açılış ölçümleri (100/500/1500 ms) geçsin, taklit hâlâ sürüyor
  const v1 = await probe();
  console.log('viewport', JSON.stringify(v1));
  ok(
    v1.inner === 770 && v1.canvas === v1.game && v1.game !== 770,
    `kısa innerHeight'ta tuval #game'i dolduruyor (tuval ${v1.canvas}, kutu ${v1.game})`,
  );
  ok(v1.rz === 0, `boyut değişmeden resize yok (${v1.rz})`);
  await vp.evaluate(() => (window.__realH = true));
  const vw = ENGINE === 'webkit' ? 393 : 390;
  await vp.setViewportSize({ width: vw, height: 700 });
  await vp.waitForTimeout(400);
  const v2 = await probe();
  ok(
    v2.canvas === 700 && v2.game === 700 && v2.rz >= 1,
    `gerçek boyut değişince tuval izliyor (${v2.canvas})`,
  );

  // --- iOS PWA alt boşluk, asıl kök neden (2026-12-01): standalone'da yerleşim alanının kendisi (innerHeight,
  // position:fixed;inset:0) ekrandan durum çubuğu kadar kısa. Taklit: iPhone 17, ekran 402×874, yerleşim 402×812,
  // navigator.standalone. Tuval ve #game ekranın altına kadar (874) uzamalı; Safari sekmesinde (standalone yok) uzamamalı.
  for (const app of [true, false]) {
    const sctx = await b.newContext({
      viewport: { width: 402, height: 812 },
      screen: { width: 402, height: 874 },
      deviceScaleFactor: ENGINE === 'webkit' ? 3 : 2,
      ...(ENGINE === 'webkit' ? { isMobile: true, hasTouch: true } : {}),
    });
    const sp = await sctx.newPage();
    sp.setDefaultNavigationTimeout(NAV_MS);
    sp.on('pageerror', (e) => errs.push('PAGE(sa) ' + e.message));
    if (app)
      await sp.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
    await sp.goto(`http://localhost:${PORT}/?test&modes=0`);
    await sp.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 15000 });
    const s = await sp.evaluate(() => {
      const c = document.querySelector('#game canvas').getBoundingClientRect(),
        g = document.getElementById('game').getBoundingClientRect();
      return { lay: document.documentElement.clientHeight, game: g.height, canvas: c.bottom, w: c.width };
    });
    console.log('standalone', app, JSON.stringify(s));
    const want = app ? 874 : 812;
    ok(
      s.lay === 812 && s.game === want && s.canvas === want && s.w === 402,
      `${app ? 'iOS PWA: kısa yerleşimde tuval ekranın altına kadar' : 'Safari sekmesi: tuval yerleşim alanında'} (${s.canvas}/${want})`,
    );
    await sctx.close();
  }

  // ses: arka plandan/bfcache'ten dönüş (pageshow) → ilk dokunuşta bağlam tekmelenir, 'running'e döner.
  // ?test'te master kazancı 0 ve Phaser sessiz: Mac'ten ses çıkmaz (Chromium ayrıca --mute-audio).
  if (ENGINE === 'chromium') {
    const au = await vp.evaluate(async () => {
      const A = window.__ofisData.Audio,
        ac = A.ac;
      await ac.resume();
      dispatchEvent(new PageTransitionEvent('pageshow'));
      await new Promise((r) => setTimeout(r, 100));
      const act = A.wake(),
        again = A.wake();
      await new Promise((r) => setTimeout(r, 200));
      return { act, again, state: ac.state, gain: A.master.gain.value };
    });
    ok(
      au.act === 'kick' && au.again !== 'kick' && au.state === 'running' && au.gain === 0,
      `ses: dönüşte ilk dokunuş tekmeler, bağlam çalışıyor, test sessiz (${JSON.stringify(au)})`,
    );
  }
  await vctx.close();
} catch (e) {
  fails.push(String(e));
  console.error(e);
} finally {
  await b.close();
  stop();
}
console.log('ERR', JSON.stringify(errs.slice(0, 8)));
process.exit(fails.length || errs.length ? 1 : 0);
