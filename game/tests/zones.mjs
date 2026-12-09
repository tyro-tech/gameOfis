#!/usr/bin/env node
// F5J oyun içi bölge haritası headless testi (Cenk 2026-12-09: "Köprü Günü kutusu mobilde aşağıda; HUD ne nerede
// duracak, ekranın ortasına düşmemeli"). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Gerçek akış: mod menüsü → Survivor kartı (dokunma / tıklama) → Personel Dosyası → sabah → oyun (Enter); gün Köprü
// Günü + Açık Kamera laneti (`?agenda=kopru&curse=kamera`). Aynı anda: lanet/gündem çipleri + Hayro Şef (boss çubuğu)
// + gün içi olay bildirimi. Denetim: üst bant öğeleri çakışmaz, kalıcı bant güvenli alanın %25'ini aşmaz, Köprü Günü
// çipi görünür ve (dikeyde) canın hemen altında, bildirim oyuncuya ≥ 80 px, orta alanda kutu yok, alt %30 boş.
// Görünümler: telefon 402×874 Safari (güvenli alan 0) ve ana ekran/PWA (Dynamic Island 59/34), 375×667, PC 960×540,
// 1366×768. F5L dikey kompakt bant: kalıcı bant (1–3. satır) güvenli alan dışında ekranın ≤ %16'sı, ulti sol alt köşe
// ve dokunuşu joystick başlatmaz.
// Kareler: node game/tests/zones.mjs --shots <klasör> → f5j-sonra-<görünüm>-{kopru,boss}.png, F5K balon + hasar anı
// f5k-sonra-<görünüm>.png, F5L boss + çip + bildirim f5l-sonra-<görünüm>.png (PWA karesinde sahte durum çubuğu + ada)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const si = process.argv.indexOf('--shots');
const SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const data = (f) => JSON.parse(readFileSync(path.join(gameDir, 'src/data', f), 'utf8'));
const EV = data('events.json').find((e) => e.title === 'REPLY-ALL MAİLLERİ');
const KOPRU = data('agenda.json').agenda.find((a) => a.id === 'kopru');
if (!EV || !KOPRU) throw new Error('test verisi bulunamadı (events/agenda)');

const PORT =
  +process.env.OFIS_PORT ||
  (await new Promise((res) => {
    const srv = net.createServer().listen(0, () => {
      const p = srv.address().port;
      srv.close(() => res(p));
    });
  }));
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
  server.on('exit', (c) => rej(new Error('vite preview çıktı: ' + c)));
});

const fails = [];
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!cond) fails.push(msg);
};
const errs = [];
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 2,
  gold: 420,
  runs: 4,
  wins: 2,
  prefs: { mode: 'survivor', pace: 'quick', persona: 'pinar' },
};
const PHONE = { deviceScaleFactor: 3, hasTouch: true, isMobile: true };
const VIEWS = [
  ['phone-safari', '', { ...PHONE, viewport: { width: 402, height: 874 } }],
  ['phone-pwa', '&sa=59,34,0,0', { ...PHONE, viewport: { width: 402, height: 874 } }],
  ['phone-small', '', { ...PHONE, deviceScaleFactor: 2, viewport: { width: 375, height: 667 } }],
  ['pc', '', { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }],
  ['pc-big', '', { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 }],
];
const b = await chromium.launch({ args: ['--mute-audio'] });

/** sayfada: üst bant öğeleri, çipler, bildirim, oyuncu y'si, başparmak bölgesi, ulti (mantıksal px) */
const probe = () => {
  const U = window.__ofis.scene.getScene('UI'),
    G = window.__ofis.scene.getScene('Game'),
    L = window.__layout.current,
    h = L.hud,
    cam = G.cameras.main,
    k = U.cameras.main.zoom;
  const chips = (U.chipObjs ?? [])
    .filter((c) => c.active && c.visible)
    .map((c) => {
      const name = c.list.find((o) => o.type === 'Text');
      return { x: c.x, y: c.y, w: c.getData('w'), h: c.getData('h'), t: name?.text ?? '' };
    });
  const box = U.bannerBox?.active && U.bannerBox.visible ? U.bannerBox : null,
    nb = box ? box.getBounds() : null,
    u = U.ubtn;
  return {
    W: L.W,
    H: L.H,
    safe: L.safe,
    row: h.v2?.chipMode === 'row',
    identity: h.identity,
    top: [
      ['kimlik', h.identity],
      ['saat', h.clock],
      ['mola', h.pause],
      ['bilet', h.ticket],
      ...(h.esc ? [['esc', h.esc]] : []),
      ...chips.map((c, i) => [`çip${i}`, c]),
      ...(U.bossBar?.visible ? [['boss', U.bossBar.rect]] : []),
    ],
    chips,
    notice: nb
      ? { x: nb.x, y: nb.y, w: nb.width, h: nb.height, t: box.list.find((o) => o.type === 'Text')?.text }
      : null,
    boss: !!U.bossBar?.visible,
    thumbY: h.v2.thumb.y,
    ulti: u ? { x: u.x - u.half, y: u.y - u.half, h: 2 * u.half, cx: u.x, cy: u.y } : null,
    py: ((G.p.y - cam.worldView.y) * cam.zoom) / k,
  };
};
const hit = (a, c) => a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h;
const bot = (r) => r.y + r.h;

function check(tag, p, needNotice) {
  const kopru = p.chips.find((c) => c.t === KOPRU.t || c.t.startsWith(KOPRU.t.slice(0, 5)));
  ok(!!kopru, `${tag}: Köprü Günü çipi görünür (${p.chips.map((c) => c.t).join(' | ')})`);
  if (kopru && p.row) {
    // F5L: 1. satırın hemen altında; boss ayaktayken boss çubuğunun altında
    const want = p.boss ? bot(p.top.find(([n]) => n === 'boss')[1]) + 4 : bot(p.identity) + 4;
    ok(kopru.y === want, `${tag}: Köprü Günü bandın içinde (y ${kopru.y}, beklenen ${want})`);
  }
  const top = needNotice && p.notice ? [...p.top, ['bildirim', p.notice]] : p.top;
  const over = [];
  for (let i = 0; i < top.length; i++)
    for (let j = i + 1; j < top.length; j++)
      if (hit(top[i][1], top[j][1])) over.push(`${top[i][0]}×${top[j][0]}`);
  ok(over.length === 0, `${tag}: üst bant öğeleri çakışmaz ${over.join(' ')}`);
  // kalıcı bant: dikeyde tüm öğeler, yatayda kimlik hizasındaki üst satır + boss (çip yığını sol kenarda)
  const persist = p.top.filter(([, r]) => p.row || r.y < bot(p.identity)).map(([, r]) => r),
    band = Math.max(...persist.map(bot)),
    frac = p.row ? 0.16 : 0.25,
    max = Math.floor(p.safe.t + frac * (p.H - p.safe.t - p.safe.b));
  ok(band <= max, `${tag}: kalıcı bant ≤ güvenli alanın %${frac * 100}'i (${Math.round(band)} ≤ ${max})`);
  if (p.row) ok(p.identity.y - p.safe.t <= 6, `${tag}: bant üste yapışık (${p.identity.y - p.safe.t} ≤ 6)`);
  if (needNotice) {
    ok(!!p.notice, `${tag}: bildirim görünür (${p.notice?.t})`);
    if (p.notice)
      ok(
        bot(p.notice) <= p.py - 80 && bot(p.notice) <= p.H * 0.4,
        `${tag}: bildirim üst bantta, oyuncuya ≥ 80 px (alt ${Math.round(bot(p.notice))}, oyuncu ${Math.round(p.py)})`,
      );
  }
  // orta alan (bant/bildirim altı → başparmak üstü; yatayda orta %40): kutu yok
  const midTop = Math.max(band, needNotice && p.notice ? bot(p.notice) : 0),
    side = p.row ? 0 : Math.round(p.W * 0.3),
    mid = { x: side, y: midTop, w: p.W - 2 * side, h: p.thumbY - midTop },
    inMid = top.filter(([, r]) => hit(r, mid)).map(([n]) => n);
  ok(inMid.length === 0, `${tag}: orta alanda HUD kutusu yok ${inMid.join(' ')}`);
  const inThumb = top.filter(([, r]) => bot(r) > p.thumbY).map(([n]) => n);
  ok(inThumb.length === 0, `${tag}: alt %30 boş ${inThumb.join(' ')}`);
  // F5L (Cenk kararı): ulti sol alt köşe, başparmak bölgesinde; HUD kutusuyla çakışmaz
  if (p.ulti)
    ok(
      p.ulti.y > p.thumbY && bot(p.ulti) <= p.H && p.ulti.x < p.W / 4,
      `${tag}: ulti sol alt köşe (x ${Math.round(p.ulti.x)}, alt ${Math.round(bot(p.ulti))} / ${p.H})`,
    );
}

try {
  for (const [name, q, vp] of VIEWS) {
    const ctx = await b.newContext(vp);
    const pg = await ctx.newPage();
    pg.setDefaultTimeout(60000);
    pg.setDefaultNavigationTimeout(120000);
    pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
    pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
    await pg.goto(`http://localhost:${PORT}/?test&modes&agenda=kopru&curse=kamera${q}`);
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_ride', '0');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Modes'), null, { timeout: 30000 });
    await pg.waitForTimeout(600);
    // mod menüsü → Survivor kartı (gerçek dokunma / tıklama)
    const card = await pg.evaluate(() => {
      const p = window.__ofis.scene.getScene('Modes').probe,
        s = window.__layout.current.s,
        c = p.cards.find((q) => q.mode === 'survivor');
      return { x: (c.x + c.w / 2) * s, y: (c.y + c.h / 2) * s };
    });
    if (vp.hasTouch) await pg.touchscreen.tap(card.x, card.y);
    else await pg.mouse.click(card.x, card.y);
    // Personel Dosyası → sabah → oyun: Enter (koşul: oyun + arayüz açık)
    for (let i = 0; i < 40; i++) {
      if (await pg.evaluate(() => window.__ofis.scene.isActive('Game') && window.__ofis.scene.isActive('UI')))
        break;
      await pg.keyboard.press('Enter');
      await pg.waitForTimeout(500);
    }
    await pg.waitForFunction(
      () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
      null,
      { timeout: 20000 },
    );
    // telefonda dokunmatik girdi kipi (alt bölgede bir dokunuş, joystick)
    if (vp.hasTouch) await pg.touchscreen.tap(vp.viewport.width / 2, vp.viewport.height * 0.85);
    // açılış bandı ve ipuçları geçsin (koşul: şeritte kart yok), kalabalık durur; terfi kartı açılırsa seçilir
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.spawnT = 1e9;
      G.p.xpNext = 1e9; // terfi kartı ölçümün ortasında açılmasın
    });
    await pg.waitForFunction(
      () => {
        const U = window.__ofis.scene.getScene('UI');
        return !(U.bannerBox?.active && U.bannerBox.visible) && !U.toast?.t.visible;
      },
      null,
      { timeout: 30000 },
    );
    const g0 = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.p.hp = G.p.maxHp;
      return { agenda: G.agenda, curse: G.curse, mode: G.cfg.mode };
    });
    ok(
      g0.agenda === 'kopru' && g0.curse === 'kamera' && g0.mode === 'survivor',
      `${name}: Survivor, Köprü Günü + lanet (${JSON.stringify(g0)})`,
    );
    const p0 = await pg.evaluate(probe);
    check(`${name} köprü`, p0, false);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5j-sonra-${name}-kopru.png`) });
    // boss + bildirim: Hayro Şef olayı (giriş kartı kendi süresinde kapanır), ardından gün içi olay bildirimi
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.runEvent({ t: G.t, do: 'boss', type: 'kuyruk', time: '12:00', quote: '' });
    });
    await pg.waitForFunction(() => !window.__ofis.scene.getScene('UI').intro, null, { timeout: 30000 });
    for (let i = 0; i < 3 && (await pg.evaluate(() => window.__ofis.scene.getScene('Game').choosing)); i++) {
      await pg.waitForTimeout(700);
      await pg.keyboard.press('Enter');
    }
    await pg.evaluate((n) => {
      const G = window.__ofis.scene.getScene('Game'),
        bo = G.bosses.find((e) => !e.dead);
      G.p.hp = G.p.maxHp;
      if (bo) {
        bo.x = G.p.x + 60;
        bo.y = G.p.y - 70;
      }
      G.banner(n.title, n.sub);
    }, EV);
    // kuyrukta başka kart varsa sırası gelene kadar (kart kendi süresinde kapanır), sonra açılış animasyonu biter
    await pg.waitForFunction(
      (title) => {
        const U = window.__ofis.scene.getScene('UI'),
          bb = U.bannerBox;
        return (
          bb?.active &&
          bb.alpha === 1 &&
          U.tweens.getTweensOf(bb).length === 0 &&
          bb.list.some((o) => o.type === 'Text' && o.text === title)
        );
      },
      EV.title,
      { timeout: 40000 },
    );
    const p1 = await pg.evaluate(probe);
    ok(p1.boss, `${name}: boss çubuğu görünür`);
    check(`${name} boss + bildirim`, p1, true);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5j-sonra-${name}-boss.png`) });
    if (SHOTS && ['phone-safari', 'phone-pwa', 'pc'].includes(name)) {
      // PWA karesi: gerçek cihazdaki gibi durum çubuğu (black-translucent) + Dynamic Island çizilir
      if (name === 'phone-pwa')
        await pg.evaluate(() => {
          const d = document.createElement('div');
          d.id = 'fake-sb';
          d.style.cssText =
            'position:fixed;left:0;top:0;width:100%;height:59px;z-index:99;pointer-events:none;font:600 17px -apple-system,sans-serif;color:#fff';
          d.innerHTML =
            '<span style="position:absolute;left:52px;top:18px">9:41</span>' +
            '<span style="position:absolute;left:138px;top:11px;width:126px;height:37px;border-radius:19px;background:#000"></span>' +
            '<span style="position:absolute;right:40px;top:20px;width:26px;height:12px;border:1.5px solid #fff;border-radius:4px"></span>';
          document.body.appendChild(d);
        });
      await pg.screenshot({ path: path.join(SHOTS, `f5l-sonra-${name}.png`) });
      await pg.evaluate(() => document.getElementById('fake-sb')?.remove());
    }
    // F5L: ulti sol alt köşede; dokunuş joystick başlatmaz (parmak ulti alanında), ulti alanı dışı başlatır
    if (vp.hasTouch && p1.ulti) {
      const cdp = await ctx.newCDPSession(pg),
        k = await pg.evaluate(() => window.__ofis.scene.getScene('UI').cameras.main.zoom / devicePixelRatio),
        touch = async (x, y) => {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          await pg.waitForTimeout(80);
          const joy = await pg.evaluate(() => !!window.__ofis.scene.getScene('Game').joy);
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          await pg.waitForTimeout(80);
          return joy;
        };
      const onUlti = await touch(p1.ulti.cx * k, p1.ulti.cy * k),
        offUlti = await touch(vp.viewport.width / 2, vp.viewport.height * 0.85);
      ok(!onUlti, `${name}: ulti dokunuşu joystick başlatmaz`);
      ok(offUlti, `${name}: ulti dışı alt bölge dokunuşu joystick başlatır`);
    }
    // F5K balon + hasar anı (Cenk 2026-12-09: "karakterimi düşmanımı ve yazıları rahatça görebilmeliyim"): kahraman
    // uzun satır söyler, dibindeki düşman konuşur, yanındaki düşmana art arda vuruş; balonlar oyuncunun serbest alanına
    // (KEEP_R) girmez, ekranın %60'ından geniş değil, üst bant/bildirim altında; hasar sayıları tek sayıda toplanır
    const bub = await pg.evaluate(
      async ({ HERO, ENEMY }) => {
        const G = window.__ofis.scene.getScene('Game'),
          U = window.__ofis.scene.getScene('UI'),
          p = G.p,
          near = G.spawn('zombie', p.x + 6, p.y + 22),
          side = G.spawn('zombie', p.x - 40, p.y + 4);
        near.hp = near.maxhp = side.hp = side.maxhp = 1e9;
        G.bubbles.length = 0;
        G.say(p, HERO, 999, 'hero');
        G.say(near, ENEMY, 999, 'enemy');
        // aynı adımda (silah vuruşu araya girmeden) beş sayı: tek sayı kalır
        G.floats.length = 0;
        for (const n of [14, 15, 15, 13, 14])
          G.floatText(near.x + (n % 3), near.y - 20, String(n), '#fff', 1, 'num');
        const nums = G.floats.filter((f) => f.k).map((f) => f.v);
        // hızlı yazım bitsin (kare için), kahraman sabit
        await new Promise((r) => setTimeout(r, 900));
        const cam = G.cameras.main,
          k = U.cameras.main.zoom,
          wv = cam.worldView,
          zd = cam.zoom;
        return {
          k,
          W: window.__layout.current.W * k,
          H: window.__layout.current.H * k,
          top: Math.max(U.bandNow(), U.stripBottom) * k,
          keep: { x: (p.x - wv.x) * zd, y: (p.y - wv.y) * zd, r: 70 * k },
          rects: U.bubbleRects,
          chips: (U.chipObjs ?? [])
            .filter((c) => c.active && c.visible)
            .map((c) => ({ x: c.x * k, y: c.y * k, w: c.getData('w') * k, h: c.getData('h') * k })),
          nums,
        };
      },
      { HERO: 'Bu övgüler performans görüşmemde yoktu.', ENEMY: 'Kapak sayfası eksik. Memo gelmedi mi?' },
    );
    const inCircle = (r, c) => {
      const nx = Math.max(r.x, Math.min(c.x, r.x + r.w)),
        ny = Math.max(r.y, Math.min(c.y, r.y + r.h));
      return (nx - c.x) ** 2 + (ny - c.y) ** 2 < (c.r - 2) ** 2;
    };
    ok(
      bub.rects.some((r) => r.style === 'hero'),
      `${name}: kahraman balonu görünür`,
    );
    for (const r of bub.rects) {
      const t = `${name} ${r.style} balonu`;
      ok(!inCircle(r, bub.keep), `${t}: oyuncunun serbest alanına girmez`);
      ok(r.w <= bub.W * 0.6 + 1, `${t}: ekranın %60'ından dar (${Math.round(r.w / bub.k)} px)`);
      ok(r.x >= 0 && r.x + r.w <= bub.W && r.y + r.h <= bub.H, `${t}: ekranda`);
      ok(
        r.y >= bub.top - 1,
        `${t}: üst bant/bildirim altında (${Math.round(r.y / bub.k)} ≥ ${Math.round(bub.top / bub.k)})`,
      );
    }
    for (let i = 0; i < bub.rects.length; i++)
      for (let j = i + 1; j < bub.rects.length; j++)
        ok(!hit(bub.rects[i], bub.rects[j]), `${name}: balonlar birbirine binmez`);
    ok(bub.rects.length <= 2, `${name}: en çok 2 balon (${bub.rects.length})`);
    ok(
      bub.nums.length === 1 && +bub.nums[0] >= 71,
      `${name}: hasar sayıları toplanır (${bub.nums.join(' ')})`,
    );
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5k-sonra-${name}.png`) });
    await ctx.close();
  }
  ok(errs.length === 0, `sayfa hatası yok ${errs.join(' | ')}`);
} finally {
  await b.close();
  server.kill();
}
if (fails.length) {
  console.log(`\nZONES FAIL (${fails.length})`);
  process.exit(1);
}
console.log('\nZONES OK');
