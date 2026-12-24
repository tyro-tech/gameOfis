#!/usr/bin/env node
// F5J oyun içi bölge haritası headless testi (Cenk 2026-12-09: "Köprü Günü kutusu mobilde aşağıda; HUD ne nerede
// duracak, ekranın ortasına düşmemeli"). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1).
// Gerçek akış: mod menüsü → Survivor kartı (dokunma / tıklama) → Personel Dosyası → sabah → oyun (Enter); gün Köprü
// Günü + Açık Kamera laneti (`?agenda=kopru&curse=kamera`). Aynı anda: lanet/gündem çipleri + Hayro Şef (boss çubuğu)
// + gün içi olay bildirimi. Denetim: üst bant öğeleri çakışmaz, kalıcı bant güvenli alanın %25'ini aşmaz, Köprü Günü
// çipi görünür ve (dikeyde) canın hemen altında, bildirim oyuncuya ≥ 80 px, orta alanda kutu yok, alt %30 boş.
// Görünümler: telefon 402×874 Safari (güvenli alan 0) ve ana ekran/PWA (Dynamic Island 59/34), 375×667, PC 960×540,
// 1366×768, 2000×400 (kısa geniş: tek satır HUD), 1920×1080, 1280×600 (ZONES_ONLY=pc-wide,... ile seçilir). F5L PC
// turu: HUD yazıları birbirine binmez, çipler eşit genişlikte tek sütun ve kesiksiz, bildirim yığını (ön kart + 2 eski
// kartın ucu). F5L dikey kompakt bant: kalıcı bant (1–3. satır) güvenli alan dışında ekranın ≤ %16'sı, ulti sol alt köşe
// ve dokunuşu joystick başlatmaz. F5S: görünür joystick tabanı (yalnız dokunmatik) ulti'nin karşı alt köşesinde, üst
// bant/bildirim/ulti ile çakışmaz, başparmak bölgesinde; dokunuşu joystick'i tabana bağlar. F6B: telefonda çiplerde
// kısa ad, hiçbir çipte "…" yok, veri setindeki tüm telefon adları (normal + Büyük yazı) sığar; `phone-joyleft`
// (Ayarlar "Joystick: Sol") taban sol altta, ulti sağ altta.
// Kareler: node game/tests/zones.mjs --shots <klasör> → f5j-sonra-<görünüm>-{kopru,boss}.png, F5K balon + hasar anı
// f5k-sonra-<görünüm>.png, F5L boss + 3 çip + bildirim yığını f5l-sonra-<görünüm>.png (PWA karesinde sahte durum
// çubuğu + ada)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';
import { createLoadProbe, scaled } from './load-scale.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const si = process.argv.indexOf('--shots');
const SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const data = (f) => JSON.parse(readFileSync(path.join(gameDir, 'src/data', f), 'utf8'));
/** F6O: boss tam adları (ed.json) ve kısa adları (ui/bubble-art.ts BOSS_SHORT) */
const BOSS_NAMES = (() => {
  const ed = data('ed.json'),
    src = readFileSync(path.join(gameDir, 'src/ui/bubble-art.ts'), 'utf8'),
    block = src.slice(src.indexOf('BOSS_SHORT'), src.indexOf('};', src.indexOf('BOSS_SHORT'))),
    short = Object.fromEntries([...block.matchAll(/(\w+): '([^']+)'/g)].map((m) => [m[1], m[2]]));
  return Object.entries(ed.ED ?? ed)
    .filter(([, v]) => v?.boss)
    .map(([k, v]) => [k, v.name, short[k] ?? v.name]);
})();
const EV = data('events.json').find((e) => e.title === 'REPLY-ALL MAİLLERİ');
/** F6I kareleri: görünüm → ad (f6i-sonra-<ad>-{drop,2s}.png; telefonda basılı tutma -hold, PC'de balon -tip) */
const F6I = { 'pc-big': 'pc', 'pc-fhd': 'pc-fhd', 'phone-safari': 'phone' };
const KOPRU = data('agenda.json').agenda.find((a) => a.id === 'kopru');
// F5L yığın: önce iki olay bildirimi, en üstte REPLY-ALL (metin veriden)
const EV0 = ['SABAH TOPLANTISI', 'DEPARTMAN GRUBU'].map((t) =>
  data('events.json').find((e) => e.title === t),
);
if (!EV || !KOPRU || EV0.some((e) => !e)) throw new Error('test verisi bulunamadı (events/agenda)');
// F6B: telefonda çipte yazan ad (kısa ad, yoksa tam ad) — lanet, gündem, dün, sabah, seçim; hepsi sığmalı (kesik yok)
const nameOf = (eff) => (eff.includes(':') ? eff.slice(0, eff.indexOf(':')).trim() : eff);
const PHONE_NAMES = [
  ...[...data('agenda.json').agenda, ...data('agenda.json').curse].map((x) => x.short ?? x.t),
  ...Object.entries(data('nextfx.json')).map(([id, e]) => data('nextfx-short.json')[id] ?? nameOf(e)),
  ...data('commute.json').factors.map((f) => f.short ?? nameOf(f.eff)),
  ...Object.values(data('choices.json').scenes).flatMap((sc) =>
    Object.values(sc.show ?? {}).map((sh) => sh.short ?? sh.title),
  ),
];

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
  prefs: { mode: 'survivor', persona: 'pinar' },
  // runs 4 + wins 2 Mahmut ve İbrahim'i açar: Personel Dosyası'nda açılma töreni oynar. Q1'de tören carousel'i yeni
  // açılana kaydırıyordu (Enter Mahmut'la başlatıyordu; geçici olarak seenUnlock ile susturulmuştu). F6T: tören seçimi
  // değiştirmez; aşağıda "tören seçimi değiştirmez" ve kayıttaki personayla başlama denetlenir.
};
const PHONE = { deviceScaleFactor: 3, hasTouch: true, isMobile: true };
const VIEWS = [
  ['phone-safari', '', { ...PHONE, viewport: { width: 402, height: 874 } }],
  ['phone-pwa', '&sa=59,34,0,0', { ...PHONE, viewport: { width: 402, height: 874 } }],
  ['phone-small', '', { ...PHONE, deviceScaleFactor: 2, viewport: { width: 375, height: 667 } }],
  // F6O: telefon 2. satırı (SV + terfi + bilet) Büyük yazıda da sığar
  ['phone-big', '', { ...PHONE, viewport: { width: 402, height: 874 } }, { of_bigtext: '1' }],
  [
    'phone-small-big',
    '',
    { ...PHONE, deviceScaleFactor: 2, viewport: { width: 375, height: 667 } },
    { of_bigtext: '1' },
  ],
  // F6B Ayarlar "Joystick: Sol": taban sol altta, ulti karşı (sağ alt) köşede
  ['phone-joyleft', '', { ...PHONE, viewport: { width: 402, height: 874 } }, { of_ultiside: 'R' }],
  ['pc', '', { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }],
  ['pc-big', '', { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 }],
  ['pc-wide', '', { viewport: { width: 2000, height: 400 }, deviceScaleFactor: 1 }],
  ['pc-fhd', '', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }],
  ['pc-short', '', { viewport: { width: 1280, height: 600 }, deviceScaleFactor: 1 }],
];
const ONLY = process.env.ZONES_ONLY?.split(',');
/** F6T: açılma töreni denetimi (tören ~1,3 sn sürer; her görünümde beklemeye değmez) */
const F6T = ['phone-safari', 'phone-small', 'pc-big'];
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
      const tx = c.list.filter((o) => o.type === 'Text');
      return {
        x: c.x,
        y: c.y,
        w: c.getData('w'),
        h: c.getData('h'),
        t: tx[0]?.text ?? '',
        all: tx.map((o) => o.text).join(' '),
        stroke: c.list[0].type === 'Graphics',
      };
    });
  const box = U.bannerBox?.active && U.bannerBox.visible ? U.bannerBox : null,
    nb = box ? box.getBounds() : null,
    u = U.ubtn;
  // F5L: görünen HUD yazıları (balonlar hariç: derinlik < 0); kabı görünmeyen ya da saydam olan sayılmaz
  const shown = (o) => {
    for (let q = o; q; q = q.parentContainer) if (!q.visible || q.alpha < 0.05) return false;
    return true;
  };
  const texts = [];
  const walk = (list) => {
    for (const o of list) {
      if (o.type === 'Container') walk(o.list);
      else if (o.type === 'Text' && o.text && shown(o) && (o.parentContainer?.depth ?? o.depth) >= 0) {
        const r = o.getBounds();
        texts.push({ t: o.text, x: r.x, y: r.y, w: r.width, h: r.height });
      }
    }
  };
  walk(U.children.list.filter((o) => !(U.noticeStack ?? []).includes(o) || !box));
  const stack = (U.noticeStack ?? [])
    .filter((c) => c.active && c.visible)
    .map((c) => ({ y: c.y, x: c.x, sc: c.scaleX, h: c.list[0].height * c.scaleY, a: c.alpha }));
  return {
    W: L.W,
    H: L.H,
    safe: L.safe,
    row: h.v2?.chipMode === 'row',
    big: !!h.v2?.big,
    inline: !!h.v2?.bossInline,
    identity: h.identity,
    // F5V: dikey bantta bilet kimliğin içinde (SV + terfi + bilet birleşik şerit); ayrı öğe yalnız yatayda
    merged: h.v2?.chipMode === 'row',
    // T20: telefon şeridi (SV + terfi + bilet) boss ayaktayken de yerinde (kayma yok)
    strip: {
      hp: h.hp,
      xp: h.xp,
      ticket: h.ticket,
      clock: h.clock,
      pause: h.pause,
    },
    // F6O telefon 2. satırı (tam genişlik SV + terfi + bilet şeridi); diğer düzenlerde null
    stat: h.v2?.stat ?? null,
    top: [
      ['kimlik', h.identity],
      ['saat', h.clock],
      ['mola', h.pause],
      ...(h.v2?.chipMode === 'row' ? [] : [['bilet', h.ticket]]),
      ...(h.v2?.stat ? [['şerit', h.v2.stat]] : []),
      ...(h.esc ? [['esc', h.esc]] : []),
      ...chips.map((c, i) => [`çip${i}`, c]),
      // T10: boss çubuğu yine HUD'da (üst bant öğesi)
      ...(U.bossBar?.visible ? [['boss', U.bossBar.rect]] : []),
    ],
    chips,
    texts,
    stack,
    short: !!h.v2?.short,
    phone: L.profile === 'PHONE' && L.input === 'touch',
    lane: h.v2?.lane,
    s: L.s,
    notice: nb
      ? { x: nb.x, y: nb.y, w: nb.width, h: nb.height, t: box.list.find((o) => o.type === 'Text')?.text }
      : null,
    boss: !!U.bossBar?.visible,
    // T10: boss çubuğu HUD'un boss yuvasında (üstte); boss sprite'ının ekrandaki kutusu, düzenin yuvası
    bossBar: U.bossBar?.visible ? U.bossBar.rect : null,
    bossScr: (() => {
      const e = G.bosses.find((b) => !b.dead && !b.seg),
        r = e?.spr?.active ? e.spr.getBounds() : null;
      return r
        ? {
            x: ((r.x - cam.worldView.x) * cam.zoom) / k,
            y: ((r.y - cam.worldView.y) * cam.zoom) / k,
            w: (r.width * cam.zoom) / k,
            h: (r.height * cam.zoom) / k,
          }
        : null;
    })(),
    // T20: dikey bantta boss yuvasının y'si yığının en altı (çip varsa son çip satırının 4 px altı; `bandStack` eşi)
    slot: h.v2?.boss
      ? h.v2.band && U.chipCount > 0
        ? {
            ...h.v2.boss,
            y: h.chips.y + U.chipLines * h.chips.h + (U.chipLines - 1) * 4 + 4,
          }
        : h.v2.boss
      : null,
    hero: !!U.heroOn,
    heroFree: U.heroFree,
    heroCut: U.heroCut,
    // oyuncu sprite'ının ekrandaki kutusu (bildirimin ilk konumu bunu örtmez)
    player: (() => {
      const r = G.ps.getBounds();
      return {
        x: ((r.x - cam.worldView.x) * cam.zoom) / k,
        y: ((r.y - cam.worldView.y) * cam.zoom) / k,
        w: (r.width * cam.zoom) / k,
        h: (r.height * cam.zoom) / k,
      };
    })(),
    thumbY: h.v2.thumb.y,
    ulti: u ? { x: u.x - u.half, y: u.y - u.half, h: 2 * u.half, cx: u.x, cy: u.y, d: h.ulti.d } : null,
    // F5P: sağ küme (bilet + saat + mola) ve HUD büstünün kırpma penceresi (bust-face `pf`)
    right: { y: h.clock.y, h: h.clock.h },
    pf: U.hudBust?.getData('pf') ?? null,
    portrait: h.portrait,
    touch: L.input === 'touch',
    // F5S görünür joystick tabanı (yalnız dokunmatik)
    pad: U.pad?.rect ?? null,
    // ulti tarafı (Ayarlar; dokunmatikte "Joystick" satırı tersini yazar)
    uside: localStorage.getItem('of_ultiside') === 'R' ? 'R' : 'L',
    py: ((G.p.y - cam.worldView.y) * cam.zoom) / k,
  };
};
const hit = (a, c) => a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h;
const bot = (r) => r.y + r.h;

/**
 * E2 grup uyarı rozeti: zorla uyarı (UIScene `warnForce`, boss'u yok sayar). `specs`: [fx, fy, sayı, ikon] oyuncuya
 * göre görüş kesri (|f| > 0,5 ekran dışı). Dönüş: `{ w, p }`: çizilen rozetler (UI `warnProbe`, mantıksal px) ve AYNI
 * anda alınmış `probe()` ölçümü. Q1: önce bildirim kartları (ön kart + yığın) kayma/solma animasyonunu bitirir (4 kare
 * sessiz; gün içi olay kartı ölçümün ortasında gelebilir), rozetler ve bildirim tek `evaluate` içinde okunur; iki ayrı
 * okuma yük altında kayan kartı farklı karelerde yakalıyordu (kırmızı: "rozet bildirimi örtmez").
 */
async function forceWarn(pg, specs) {
  await pg.evaluate((sp) => {
    const U = window.__ofis.scene.getScene('UI'),
      G = window.__ofis.scene.getScene('Game'),
      cam = G.cameras.main,
      vw = cam.width / cam.zoom,
      vh = cam.height / cam.zoom;
    U.warnForce = sp.map(([fx, fy, n, icon]) => ({
      x: G.p.x + fx * vw,
      y: G.p.y + fy * vh,
      n,
      icon,
      label: null,
      age: 1,
    }));
  }, specs);
  await pg.waitForTimeout(200);
  return pg.evaluate(async (probeSrc) => {
    const U = window.__ofis.scene.getScene('UI'),
      frame = () => new Promise((r) => requestAnimationFrame(() => r())),
      moving = () =>
        [U.bannerBox, ...U.noticeStack].some((b) => b?.active && U.tweens.getTweensOf(b).length > 0);
    const t0 = performance.now();
    // F6M yaması (zones-stable-wait): rozetler art arda kareler boyunca aynı kalmalı (yerleşim kare kare güncellenir)
    let prev = '';
    for (let quiet = 0; quiet < 4 && performance.now() - t0 < 30000;) {
      await frame();
      const k = JSON.stringify(U.warnProbe.map((r) => [r.x, r.y, r.w, r.h]));
      quiet = moving() || !U.warnProbe.length || k !== prev ? 0 : quiet + 1;
      prev = k;
    }
    return {
      w: U.warnProbe.map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h, kind: r.kind, ax: r.ax, ay: r.ay })),
      p: new Function(`return (${probeSrc})`)()(),
    };
  }, probe.toString());
}
const clearWarn = (pg) =>
  pg.evaluate(() => {
    window.__ofis.scene.getScene('UI').warnForce = null;
  });

/** E2: rozet oyuncuyu, boss çubuğunu, bildirimi ve HUD bantlarını (F6O 2. satır dahil) örtmez; ekranda, başparmak üstünde. */
function checkWarn(tag, p, w, want) {
  ok(w.length >= 1 && w.length <= 3, `${tag}: rozet sayısı 1–3 (${w.length})`);
  if (want)
    ok(
      want.every((k) => w.some((r) => r.kind === k)),
      `${tag}: ${want.join(' + ')} rozet (${w.map((r) => r.kind)})`,
    );
  for (const r of w) {
    const at = `${r.kind} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.w)}×${Math.round(r.h)}`;
    ok(!hit(r, p.player), `${tag}: rozet oyuncuyu örtmez (${at})`);
    if (p.bossBar) ok(!hit(r, p.bossBar), `${tag}: rozet boss çubuğunu örtmez (${at})`);
    if (p.notice) ok(!hit(r, p.notice), `${tag}: rozet bildirimi örtmez (${at})`);
    const on = p.top.filter(([, q]) => q && hit(r, q)).map(([n]) => n);
    ok(on.length === 0, `${tag}: rozet HUD bantlarına değmez ${on.join(' ')} (${at})`);
    if (p.stat) ok(r.y >= p.stat.y + p.stat.h, `${tag}: rozet telefon 2. satırının altında (${at})`);
    ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= p.W && r.y + r.h <= p.H, `${tag}: rozet ekranda (${at})`);
    ok(r.y + r.h <= p.thumbY + 8, `${tag}: rozet başparmak bölgesine inmez (${at})`);
  }
  for (let i = 0; i < w.length; i++)
    for (let j = i + 1; j < w.length; j++) ok(!hit(w[i], w[j]), `${tag}: rozetler birbirine binmez`);
}

function check(tag, p, needNotice) {
  const kopru = p.chips.find((c) => c.t === KOPRU.t || c.t.startsWith(KOPRU.t.slice(0, 5)));
  ok(!!kopru, `${tag}: Köprü Günü çipi görünür (${p.chips.map((c) => c.t).join(' | ')})`);
  if (kopru && p.row) {
    // F5L: 1. satırın (telefonda şeridin) hemen altında; T20: boss ayaktayken de kaymaz, boss çubuğu çiplerin altında
    const want = bot(p.stat ?? p.identity) + 4;
    ok(kopru.y === want, `${tag}: Köprü Günü bandın içinde (y ${kopru.y}, beklenen ${want})`);
    const bb = p.top.find(([n]) => n === 'boss')?.[1];
    if (bb) {
      const low = Math.max(...p.chips.map((c) => c.y + c.h));
      ok(bb.y >= low, `${tag}: boss çubuğu çip satırının altında (yığının en altı; ${bb.y} ≥ ${low})`);
      if (p.slot) ok(bb.y === p.slot.y, `${tag}: boss çubuğu yığın yuvasında (${bb.y} = ${p.slot.y})`);
    }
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
    // F6O: telefon 2. satırıyla bant ~24 px uzun (play-zones BAND_MAX_STAT)
    frac = p.stat ? 0.2 : p.row ? 0.16 : 0.25,
    max = Math.floor(p.safe.t + frac * (p.H - p.safe.t - p.safe.b));
  ok(band <= max, `${tag}: kalıcı bant ≤ güvenli alanın %${frac * 100}'i (${Math.round(band)} ≤ ${max})`);
  if (p.row) ok(p.identity.y - p.safe.t <= 6, `${tag}: bant üste yapışık (${p.identity.y - p.safe.t} ≤ 6)`);
  if (p.merged) {
    // F5V (Cenk 2026-12-10 "seviye, terfi ve ticket'ı birleştir, üstüne canı koy"): can tam genişlik üstte; altında tek
    // şerit [SV + terfi][bilet]; bilet sağ kümede değil, saat ile mola ferah
    const s = p.strip;
    if (p.stat) {
      // F6O (Cenk 2026-12-10 "mobilde seviye terfi ve ticket barları ayrı bir satır olsun"): 2. satır tam genişlik,
      // avatarın sol kenarından molanın sağ kenarına; terfi çubuğu ≥ ekranın %45'i; yazılar kesik değil, hücresinde
      const st = p.stat;
      ok(
        st.x === p.identity.x && st.x + st.w === s.pause.x + s.pause.w && st.y >= bot(s.clock),
        `${tag}: şerit tam genişlik, 1. satırın altında (${st.x}..${st.x + st.w}, y ${st.y})`,
      );
      ok(st.h >= 20 && st.h <= 24, `${tag}: şerit yüksekliği 20–24 (${st.h})`);
      ok(
        s.xp.x === st.x && s.ticket.x === s.xp.x + s.xp.w && s.ticket.x + s.ticket.w === st.x + st.w,
        `${tag}: [SV + terfi][bilet] şeridi doldurur`,
      );
      ok(s.xp.w - 48 >= p.W * 0.45, `${tag}: terfi çubuğu ≥ %45 (${s.xp.w - 48} / ${p.W})`);
      const cut = p.texts.filter((t) => t.t.includes('…'));
      ok(cut.length === 0, `${tag}: HUD'da kesik yazı yok ${cut.map((t) => t.t).join(' | ')}`);
      const inRow = p.texts.filter((t) => t.y + t.h / 2 >= st.y && t.y + t.h / 2 <= bot(st)),
        sv = inRow.find((t) => /^SV \d+$/.test(t.t)),
        lbl = inRow.find((t) => t.t.startsWith('TERFİ'));
      ok(
        !!sv && sv.x >= st.x && sv.x + sv.w <= st.x + 46 && sv.y >= st.y - 1 && bot(sv) <= bot(st) + 1,
        `${tag}: SV rozeti şeridin solunda, sığar (${sv && [sv.t, Math.round(sv.x), Math.round(sv.w)]})`,
      );
      ok(
        !!lbl && lbl.x + lbl.w <= s.ticket.x && lbl.y >= st.y - 1 && bot(lbl) <= bot(st) + 1,
        `${tag}: TERFİ yazısı çubukta, bilete değmez (${lbl && Math.round(lbl.x + lbl.w)} ≤ ${s.ticket.x})`,
      );
      ok(
        s.hp.y + s.hp.h <= bot(p.identity) &&
          Math.abs(s.hp.y - p.identity.y - (bot(p.identity) - bot(s.hp))) <= 1,
        `${tag}: can 1. satırda dikeyde ortalı (${s.hp.y}+${s.hp.h})`,
      );
    } else {
      ok(
        s.ticket.y === s.xp.y &&
          s.ticket.x === s.xp.x + s.xp.w &&
          s.ticket.x + s.ticket.w === s.hp.x + s.hp.w,
        `${tag}: SV + terfi + bilet tek şeritte, can üstte tam genişlikte`,
      );
      ok(
        s.ticket.x + s.ticket.w + 12 <= s.clock.x && s.clock.x + s.clock.w + 8 <= s.pause.x,
        `${tag}: saat ve mola ferah (bilet sağ kümede değil)`,
      );
    }
    ok(bot(s.hp) <= s.xp.y, `${tag}: can şeridin üstünde`);
    // şerit yazıları kendi hücresinde: bilet sayısı hücreden taşmaz, terfi yazısı bilete değmez
    const kill = p.texts.find((t) => /^\d+$/.test(t.t) && t.y >= s.ticket.y - 4 && t.y < bot(s.ticket));
    ok(
      !!kill && kill.x >= s.ticket.x && kill.x + kill.w <= s.ticket.x + s.ticket.w,
      `${tag}: bilet sayısı hücresinde (${kill && Math.round(kill.x)}+${kill && Math.round(kill.w)})`,
    );
  }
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
  // F5L (Cenk 2026-12-09 PC: "yazılar üst üste binmiş, lanet yazıları kesik, kutuların biri uzun biri kısa"): HUD
  // yazılarının kutuları kesişmez (1 px pay); çip yazıları kesik değil; yatay sütunda çipler eşit genişlikte
  const tOver = [];
  const tin = (a, c) =>
    a.x + 1 < c.x + c.w - 1 && c.x + 1 < a.x + a.w - 1 && a.y + 1 < c.y + c.h - 1 && c.y + 1 < a.y + a.h - 1;
  for (let i = 0; i < p.texts.length; i++)
    for (let j = i + 1; j < p.texts.length; j++)
      if (tin(p.texts[i], p.texts[j])) tOver.push(`"${p.texts[i].t}"×"${p.texts[j].t}"`);
  ok(tOver.length === 0, `${tag}: HUD yazıları çakışmaz (${p.texts.length} yazı) ${tOver.join(' ')}`);
  if (!p.row) {
    const ws = new Set(p.chips.map((c) => c.w));
    ok(ws.size <= 1, `${tag}: çipler eşit genişlikte (${[...ws].join(', ')})`);
    const cut = p.chips.filter((c) => c.all.includes('…'));
    ok(cut.length === 0, `${tag}: çip yazısı kesik değil ${cut.map((c) => c.all).join(' | ')}`);
    const xs = new Set(p.chips.map((c) => c.x));
    ok(xs.size <= 1, `${tag}: çipler tek sütun, hizalı`);
  }
  if (p.phone) {
    // F6B: telefonda çipte kısa ad; hiçbir çipte "…" yok
    const cut = p.chips.filter((c) => c.all.includes('…'));
    ok(
      cut.length === 0,
      `${tag}: telefonda çip yazısı kesik değil (${p.chips.map((c) => c.all).join(' | ')})`,
    );
  }
  if (p.short) ok(true, `${tag}: kısa pencere (tek satır HUD)`);
  // F5P (Cenk 2026-12-09 PC: "avatar tam çıkmalı, kart sağındaki kutucuklardan küçük olmamalı, ulti kocaman
  // olmamalı"): kart ≥ sağ küme (±4) ve üst kenar hizalı; büst kırpılmamış (PC tam, telefonda kafa + omuz); ulti çapı
  if (!p.row && !p.short) {
    ok(
      p.identity.h >= p.right.h - 4 && p.identity.y === p.right.y,
      `${tag}: kimlik kartı ≥ sağ küme, üst hizalı (${p.identity.h} ≥ ${p.right.h}, y ${p.identity.y}/${p.right.y})`,
    );
    ok(p.portrait.w >= 64 && p.portrait.w <= 80, `${tag}: avatar 64–80 (${p.portrait.w})`);
    ok(
      // v2 figür (110×88) büstten geniş: kafanın tepesinden omuza, ortalı ve en az eski büst kadar (64×72)
      !!p.pf && p.pf.cy <= 2 && p.pf.cw >= 64 && p.pf.ch >= 72,
      `${tag}: avatarda kafa ve omuz tam (${p.pf && [p.pf.cx, p.pf.cy, p.pf.cw, p.pf.ch, p.pf.k].join(',')})`,
    );
  } else
    ok(
      // kısa pencerede yuva kafadan küçük (36 satır): topuz değil yüz görünür (avatarda saçın tepesi 11. satır)
      !!p.pf && (p.short && p.pf.ch < 48 ? p.pf.cy <= 11 : p.pf.cy <= 2 && p.pf.ch >= 48),
      `${tag}: avatar kafanın tepesi kırpılmadan (${p.pf && [p.pf.cx, p.pf.cy, p.pf.cw, p.pf.ch, p.pf.k].join(',')})`,
    );
  if (p.ulti) {
    const [lo, hi] = p.touch ? [60, 64] : [52, 60];
    ok(
      p.ulti.d >= lo && p.ulti.d <= hi && p.ulti.h >= 48,
      `${tag}: ulti Ø${p.ulti.d} (${lo}–${hi}), dokunma ${p.ulti.h}`,
    );
  }
  // F5S: görünür joystick tabanı yalnız dokunmatikte; ulti'nin karşı alt köşesinde, başparmak bölgesinde (yatayda
  // orta alanın dışında), üst bant öğeleri, bildirim ve ulti ile çakışmaz
  ok(!!p.pad === p.touch, `${tag}: joystick tabanı ${p.touch ? 'görünür' : 'yok (fare)'}`);
  if (p.pad) {
    const pr = p.pad,
      over = top.filter(([, r]) => hit(r, pr)).map(([n]) => n);
    if (p.ulti && hit(p.ulti, pr)) over.push('ulti');
    ok(over.length === 0, `${tag}: joystick tabanı çakışmaz ${over.join(' ')}`);
    ok(
      pr.y >= p.thumbY && bot(pr) <= p.H - p.safe.b && pr.x + pr.w <= p.W - p.safe.r && pr.x >= p.safe.l,
      `${tag}: joystick tabanı başparmak bölgesinde, güvenli alanda (${pr.x},${pr.y} ${pr.w})`,
    );
    if (!p.row)
      ok(
        !hit(pr, { x: side, y: midTop, w: p.W - 2 * side, h: p.thumbY - midTop }),
        `${tag}: taban orta alan dışında`,
      );
    ok(
      !p.ulti || (p.uside === 'R' ? pr.x < p.ulti.x : pr.x > p.ulti.x),
      `${tag}: taban ulti'nin karşı tarafında (joystick ${p.uside === 'R' ? 'sol' : 'sağ'})`,
    );
  }
  // F5L (Cenk kararı): ulti sol alt köşe, başparmak bölgesinde; HUD kutusuyla çakışmaz (F6B: Joystick Sol → sağ alt)
  if (p.ulti)
    ok(
      bot(p.ulti) > p.thumbY &&
        bot(p.ulti) <= p.H &&
        (p.uside === 'R' ? p.ulti.cx > (p.W * 3) / 4 : p.ulti.x < p.W / 4),
      `${tag}: ulti ${p.uside === 'R' ? 'sağ' : 'sol'} alt köşe (x ${Math.round(p.ulti.x)}, alt ${Math.round(bot(p.ulti))} / ${p.H})`,
    );
}

try {
  for (const [name, q, vp, ls = {}] of VIEWS) {
    if (ONLY && !ONLY.includes(name)) continue;
    const ctx = await b.newContext(vp);
    const pg = await ctx.newPage();
    pg.setDefaultTimeout(60000);
    pg.setDefaultNavigationTimeout(120000);
    pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
    pg.on('console', (m) => m.type() === 'error' && errs.push(`${name} CONSOLE ${m.text()}`));
    // personalar baştan açık (2026-12-24); açılma töreni (F6T) eski kilit kuralıyla sınanır: `?locks`
    await pg.goto(
      `http://localhost:${PORT}/?test&modes&agenda=kopru&curse=kamera${q}${F6T.includes(name) ? '&locks' : ''}`,
    );
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
    await pg.evaluate(
      ([sv, ls]) => {
        localStorage.clear();
        localStorage.setItem('of_mute', '1');
        localStorage.setItem('of_ride', '0');
        localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
        for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v);
      },
      [SAVE, ls],
    );
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Modes'), null, { timeout: 30000 });
    await pg.waitForTimeout(600);
    // mod menüsü (T33d): Survivor şeridine, sonra BAŞLA'ya dokun (gerçek dokunma / tıklama)
    const at = await pg.evaluate(() => {
      const p = window.__ofis.scene.getScene('Modes').probe,
        s = window.__layout.current.s,
        c = p.lanes.find((q) => q.mode === 'survivor'),
        mid = (r) => ({ x: (r.x + r.w / 2) * s, y: (r.y + r.h / 2) * s });
      return { lane: mid(c), cta: mid(p.cta) };
    });
    const press = (q) => (vp.hasTouch ? pg.touchscreen.tap(q.x, q.y) : pg.mouse.click(q.x, q.y));
    await press(at.lane);
    await pg.waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.sel === 'survivor', null, {
      timeout: 10000,
    });
    await press(at.cta);
    // F6T: açılma töreni seçimi değiştirmez (rozet + parlama; seçili persona kayıttaki kalır), tören bir kez
    if (F6T.includes(name)) {
      await pg.waitForFunction(() => window.__ofis.scene.isActive('Title'), null, { timeout: 20000 });
      await pg.waitForFunction(
        () => window.__ofis.scene.getScene('Title').unlockProbe?.revealed === 2,
        null,
        { timeout: 60000 }, // GitHub makinesinde ekran kartı yok: tören yavaş akar, 20 sn sınırda kalıyordu
      );
      await pg.waitForTimeout(400); // dürtme biter
      const u = await pg.evaluate(() => {
        const T = window.__ofis.scene.getScene('Title'),
          sv = JSON.parse(localStorage.getItem('of_save_phaser_v1'));
        return { persona: T.persona, ...T.unlockProbe, seen: sv.seenUnlock };
      });
      ok(
        u.persona === SAVE.prefs.persona &&
          u.fresh.join() === 'mahmut,ibo' &&
          u.tags === 2 &&
          u.stamped === 0 &&
          ['mahmut', 'ibo'].every((id) => u.seen.includes(id)),
        `${name}: tören seçimi değiştirmez (Pınar seçili, 2 "YENİ" rozeti, seenUnlock yazıldı) (${JSON.stringify(u)})`,
      );
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f6t-sonra-${name}-toren.png`) });
    }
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
      // F6T: yük payı (load-scale.mjs, T19): ofis yükünde (yük/çekirdek > 1) oyun yavaşlar, olay bantları arka arkaya
      // gelir ve boş an 30 sn'yi aşabiliyordu (pc 960×540'ta görüldü; bant içeriği doğru, yalnız sıra uzun)
      {
        timeout: scaled(
          30000,
          0,
          createLoadProbe(() => {})
            .sample()
            .scale(),
        ),
      },
    );
    // F5L: yığındaki eski kartlar (8 sn'de düşer; olaylar geldikçe yenilenir) ölçümden önce temizlenir
    await pg.evaluate(() => window.__ofis.scene.getScene('UI').clearNotices());
    const g0 = await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.p.hp = G.p.maxHp;
      return { agenda: G.agenda, curse: G.curse, mode: G.cfg.mode, persona: G.persona };
    });
    ok(
      g0.agenda === 'kopru' && g0.curse === 'kamera' && g0.mode === 'survivor',
      `${name}: Survivor, Köprü Günü + lanet (${JSON.stringify(g0)})`,
    );
    // Q1: kayıttaki persona ile başlanmış (açılış töreni kaydırması sessizce başka persona seçmesin)
    ok(g0.persona === SAVE.prefs.persona, `${name}: oyun kayıttaki personayla başladı (${g0.persona})`);
    const p0 = await pg.evaluate(probe);
    check(`${name} köprü`, p0, false);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5j-sonra-${name}-kopru.png`) });
    // E2 grup uyarısı: kaynak ekranda (kapıda rozet) ve ekran dışında (kenarda sarı ok); boss yok
    const E2 = { 'phone-safari': 'phone', 'pc-big': 'pc' }[name];
    {
      // Q1: bildirim kartı açıkken de ölç ("rozet bildirimi örtmez" artık şansa kalmaz; kart gelirken ölçülmez, forceWarn
      // animasyonun bitmesini bekler); olay metni veriden
      await pg.evaluate((e) => window.__ofis.scene.getScene('Game').banner(e.title, e.sub), EV0[0]);
      const { w, p } = await forceWarn(pg, [
        [0.22, 0.06, 8, 'meeting'],
        [3, 0.2, 12, 'kitchen'],
      ]);
      checkWarn(`${name} E2 ekranda + kenar`, p, w, ['on', 'edge']);
      if (SHOTS && E2) await pg.screenshot({ path: path.join(SHOTS, `e2-${E2}-on.png`) });
      const { w: w2, p: p2 } = await forceWarn(pg, [
        [0, -3, 8, 'elevator'],
        [-3, 0.3, 6, 'server'],
        [2, 2, 10, 'meeting'],
      ]);
      checkWarn(`${name} E2 ekran dışı (3 yön)`, p2, w2, ['edge']);
      if (SHOTS && E2) await pg.screenshot({ path: path.join(SHOTS, `e2-${E2}-edge.png`) });
      await clearWarn(pg);
      await pg.evaluate(() => window.__ofis.scene.getScene('UI').clearNotices());
    }
    // boss + bildirim: Hayro Şef olayı (giriş kartı kendi süresinde kapanır), ardından gün içi olay bildirimi
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.runEvent({ t: G.t, do: 'boss', type: 'kuyruk', time: '12:00', quote: '' });
    });
    // kartın süresi kare sayısına bağlı: yavaş CI makinesinde 15 sn yerine 30'u aşabiliyor (2026-12-22); kapanmazsa yine düşer
    await pg.waitForFunction(() => !window.__ofis.scene.getScene('UI').intro, null, { timeout: 90000 });
    for (let i = 0; i < 3 && (await pg.evaluate(() => window.__ofis.scene.getScene('Game').choosing)); i++) {
      await pg.waitForTimeout(700);
      await pg.keyboard.press('Enter');
    }
    await pg.evaluate(
      (n) => {
        const G = window.__ofis.scene.getScene('Game'),
          bo = G.bosses.find((e) => !e.dead);
        G.p.hp = G.p.maxHp;
        if (bo) {
          bo.x = G.p.x + 60;
          bo.y = G.p.y - 70;
          // T10: ölçüm boyunca boss saldırmasın, maiyet çağırmasın (yürüyüp kepçe menziline girince "Kepçe bende!"
          // balonu kahraman/düşman balonu ölçümüne karışıyordu; maiyet sırası kepçe zamanlamasını kaydırdı)
          if (bo.atk?.t) for (const id of ['ladle', 'tray', 'portion', 'minions']) bo.atk.t[id] = 999;
          for (const m of G.en) if (m.minion && !m.dead) G.kill(m, true);
        }
        // F5L: 3 etki çipi (lanet, sabah, gündem) + yığın (iki eski bildirim, en üstte olay). T21: oyunda boss
        // ayaktayken hiç kart çıkmaz (systems/boss-hush.ts; tests/notice.mjs denetler); burada en dolu yerleşimin
        // (çipler + boss çubuğu + yığın) çakışmasızlığı ölçülür, kapı yalnız bu ölçüm için kapatılır
        G.hushNotice = () => false;
        for (const e of n.prev) G.banner(e.title, e.sub, false, true);
        G.banner(n.title, n.sub, false, true);
        // ölçüm bitene dek oyunun kendi olay kartları yığını değiştirmesin (zamanlamaya bağlı kırmızıydı)
        G.banner = () => {};
      },
      { title: EV.title, sub: EV.sub, prev: EV0 },
    );
    // kuyrukta başka kart varsa sırası gelene kadar (kart kendi süresinde kapanır), sonra açılış animasyonu biter
    await pg
      .waitForFunction(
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
      )
      .catch(async (e) => {
        console.log(
          await pg.evaluate(() => {
            const U = window.__ofis.scene.getScene('UI'),
              G = window.__ofis.scene.getScene('Game'),
              bb = U.bannerBox;
            return JSON.stringify({
              front: bb?.list?.[3]?.text,
              a: bb?.alpha,
              vis: bb?.visible,
              tw: bb ? U.tweens.getTweensOf(bb).length : -1,
              q: U.noticeQ.size,
              st: U.noticeStack.map((c) => c.list[3].text),
              hold: [G.choosing, G.paused, !!U.cards?.active, !!U.intro],
            });
          }),
        );
        throw e;
      });
    // F6I ilk konum (Cenk 2026-12-10 "etkileri hizasında ortaya düşsün, sonra yukarı kaysın"): kart ortada okunur,
    // oyuncuyu örtmez; PC'de etki çiplerinin hizasında. Sonra yığının yuvasına kayar (aşağıdaki ölçüm).
    const p0h = await pg.evaluate(probe);
    if (['pc', 'pc-big', 'pc-fhd'].includes(name))
      // ilk konumda; boss çubuğu ya da oyuncu karta gelirse erken yuvaya kaymış olabilir (UIScene.heroGuard)
      ok(p0h.hero || p0h.heroCut, `${name}: bildirim önce ilk konumda (ortada)`);
    if (p0h.notice) {
      ok(
        !hit(p0h.notice, p0h.player) && bot(p0h.notice) <= p0h.py - 80,
        `${name}: bildirim ilk konumda oyuncuyu örtmez (alt ${Math.round(bot(p0h.notice))}, oyuncu üstü ${Math.round(p0h.player.y)})`,
      );
      const cx = p0h.notice.x + p0h.notice.w / 2;
      ok(
        Math.abs(cx - p0h.W / 2) <= 2,
        `${name}: ilk konum yatayda ortalı (${Math.round(cx)} / ${p0h.W / 2})`,
      );
      const c0 = Math.min(...p0h.chips.map((c) => c.y));
      // oyuncu ya da boss çubuğu çiplerin hizasına yaklaşırsa kart onların üstünde kalır; hiza yalnız serbestken
      // aranır (karar düştüğü an verilir: UIScene.heroFree)
      if (p0h.hero && p0h.bossBar)
        ok(!hit(p0h.notice, p0h.bossBar), `${name}: bildirim ilk konumda boss çubuğunu örtmez`);
      if (p0h.hero && !p0h.row && p0h.heroFree) {
        ok(
          Math.abs(p0h.notice.y - c0) <= 2,
          `${name}: PC ilk konum etki çiplerinin hizasında (${Math.round(p0h.notice.y)} / ${c0})`,
        );
      }
    }
    if (SHOTS && F6I[name])
      await pg.screenshot({ path: path.join(SHOTS, `f6i-sonra-${F6I[name]}-drop.png`) });
    await pg.waitForFunction(
      () => {
        const U = window.__ofis.scene.getScene('UI'),
          bb = U.bannerBox;
        return !U.heroOn && bb?.active && U.tweens.getTweensOf(bb).length === 0;
      },
      null,
      { timeout: 10000 },
    );
    const p1 = await pg.evaluate(probe);
    ok(p1.boss, `${name}: boss çubuğu görünür`);
    // T10 (Cenk 2026-12-13 "boss oyunlardaki gibi ayrı çubuk olsun yukarda, kafasının üstünde görüntüyü engelliyor"):
    // çubuk HUD'un boss yuvasında, ekranın üst bandında; dikeyde tam genişlik, PC'de üst orta (≥ BOSS_MIN_W); boss
    // sprite'ını örtmez; HUD kümelerine değmez
    if (p1.bossBar) {
      const b = p1.bossBar,
        e = p1.bossScr;
      ok(
        !!p1.slot && b.x === p1.slot.x && b.y === p1.slot.y && b.w === p1.slot.w && b.h === p1.slot.h,
        `${name}: boss çubuğu HUD yuvasında (${[b.x, b.y, b.w, b.h]} / ${p1.slot && [p1.slot.x, p1.slot.y, p1.slot.w, p1.slot.h]})`,
      );
      ok(
        bot(b) <= p1.H * 0.3,
        `${name}: boss çubuğu ekranın üstünde (alt ${Math.round(bot(b))} / H ${p1.H})`,
      );
      ok(
        b.x >= p1.safe.l && b.x + b.w <= p1.W - p1.safe.r && b.y >= p1.safe.t,
        `${name}: boss çubuğu güvenli alanda`,
      );
      if (p1.row)
        ok(b.w >= p1.W - 2 * 17, `${name}: dikeyde boss çubuğu tam genişliğe yakın (${b.w} / ${p1.W})`);
      else ok(b.w >= 240, `${name}: PC boss çubuğu geniş (${b.w} ≥ 240)`);
      if (e) ok(!hit(b, e), `${name}: boss çubuğu boss sprite'ını örtmez`);
      // bütün boss adları (tam ya da kısa ad) süre etiketiyle "…" olmadan sığar; Hayro Şef tam adıyla
      const fit = await pg.evaluate((names) => {
        const bb = window.__ofis.scene.getScene('UI').bossBar,
          out = {};
        for (const [k, nm, sh] of names) {
          bb.layoutName({ name: nm, short: sh, tag: '· 1:30' });
          out[k] = bb.probe.name;
        }
        bb.key = '';
        return out;
      }, BOSS_NAMES);
      const cut = Object.entries(fit).filter(([, t]) => t.includes('…'));
      ok(!cut.length, `${name}: boss adları kesilmeden sığar (${Object.values(fit).join(' / ')})`);
      ok(fit.kuyruk === 'HAYRO ŞEF', `${name}: "HAYRO ŞEF" tam adıyla (${fit.kuyruk})`);
      const hud = p1.top.filter(([n]) => /^(kimlik|saat|mola|bilet|esc)$/.test(n)).map(([n, r]) => [n, r]);
      const on = hud.filter(([, r]) => hit(r, b)).map(([n]) => n);
      ok(on.length === 0, `${name}: boss çubuğu HUD kümelerine değmez ${on.join(' ')}`);
    }
    if (p1.phone) {
      // F6B: bütün telefon çip adları (veriden) normal ve Büyük yazıda çipe sığar: UIScene ad sınırı
      // min(ROW_NAME_MAX × punto / 13, satır − iç boşluk) (kesik yazı yok)
      const wide = await pg.evaluate((names) => {
        const U = window.__ofis.scene.getScene('UI'),
          h = window.__layout.current.hud,
          c0 = (U.chipObjs ?? []).find((c) => c.active && c.list.some((o) => o.type === 'Text'));
        const nm = c0.list.find((o) => o.type === 'Text'),
          fs = parseFloat(nm.style.fontSize),
          out = [];
        for (const k of [1, 1.25]) {
          const f = Math.round(fs * k * 10) / 10,
            lim = Math.min(Math.round((110 * f) / 13), h.chips.w - nm.x - 8),
            t = U.add.text(-999, -999, '', {
              fontFamily: nm.style.fontFamily,
              fontSize: `${f}px`,
              fontStyle: '800',
            });
          for (const n of names) {
            t.setText(n);
            if (t.width > lim) out.push(`${n} ${Math.round(t.width)}>${Math.round(lim)} (×${k})`);
          }
          t.destroy();
        }
        return out;
      }, PHONE_NAMES);
      ok(wide.length === 0, `${name}: ${PHONE_NAMES.length} telefon çip adı sığar (F6B) ${wide.join(' | ')}`);
    }
    // F5L yığın: ön kart + arkada 2 eski kartın ucu (her biri 4–6 px aşağıda, küçük ve soluk); en çok 3 katman
    ok(p1.stack.length === 2, `${name}: yığında 2 eski kart (${p1.stack.length})`);
    if (p1.notice && p1.stack.length) {
      const fb = bot(p1.notice);
      p1.stack.forEach((c, i) => {
        const peek = c.y + c.h - fb;
        ok(
          peek >= 4 * (i + 1) - 1 && peek <= 6 * (i + 1) + 1 && c.sc < 1 && c.a < 1,
          `${name}: ${i + 1}. eski kart ucu ${Math.round(peek)} px görünür, küçük (${c.sc.toFixed(2)}) ve soluk (${c.a})`,
        );
      });
      const css = p1.notice.w * p1.s;
      ok(
        p1.row
          ? Math.abs(p1.notice.w - Math.round(p1.W * 0.92)) <= 2
          : css >= 500 || p1.notice.w >= p1.lane.w - 2,
        `${name}: şerit genişliği (${Math.round(p1.notice.w)} mantıksal, ${Math.round(css)} CSS)`,
      );
    }
    ok(p1.chips.length === 3, `${name}: 3 etki çipi (${p1.chips.map((c) => c.all).join(' | ')})`);
    check(`${name} boss + bildirim`, p1, true);
    // E2: boss çubuğu + bildirim yığını açıkken zorla uyarı (oyunda boss canlıyken uyarı yok; yerleşim yine de
    // çubuğu, bildirimi ve oyuncuyu örtmemeli): yukarı (bildirim/çubuk yönü), boss'un üstü (ekranda), sol
    {
      const { w, p } = await forceWarn(pg, [
        [0, -3, 9, 'elevator'],
        [0.15, -0.16, 7, 'meeting'],
        [-3, -0.3, 5, 'kitchen'],
      ]);
      checkWarn(`${name} E2 boss + bildirim`, p, w);
      await clearWarn(pg);
    }
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `f5j-sonra-${name}-boss.png`) });
    if (SHOTS && F6I[name]) await pg.screenshot({ path: path.join(SHOTS, `f6i-sonra-${F6I[name]}-2s.png`) });
    if (
      SHOTS &&
      [
        'phone-safari',
        'phone-pwa',
        'phone-joyleft',
        'pc',
        'pc-wide',
        'pc-short',
        'pc-fhd',
        'pc-big',
      ].includes(name)
    ) {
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
      // F5P kareleri (3 lanet + boss + yığın): PC 1366×768, 1920×1080, telefon Safari
      const f5p = { 'pc-big': 'f5p-pc', 'pc-fhd': 'f5p-pc-fhd', 'phone-safari': 'f5p-phone' }[name];
      if (f5p) await pg.screenshot({ path: path.join(SHOTS, `${f5p}.png`) });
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
      // F5S: tabana dokunuş joystick'i tabanın merkezine bağlar (R: topuz kayması)
      if (p1.pad) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: (p1.pad.x + p1.pad.w / 2) * k, y: (p1.pad.y + p1.pad.h / 2) * k }],
        });
        await pg.waitForTimeout(80);
        const pj = await pg.evaluate(() => window.__ofis.scene.getScene('Game').joy);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await pg.waitForTimeout(80);
        ok(!!pj && pj.R > 0, `${name}: tabana dokunuş joystick'i tabana bağlar (R ${pj?.R})`);
      }
    }
    // F6I bilgi balonu (Cenk 2026-12-10): PC'de fare çipin / biletin üstüne gelince; telefonda çipe ~400 ms basılı
    // tutunca açılır, parmak kalkınca kapanır; joystick bölgesinde basılı tutmak balon açmaz (hareket önceliklidir)
    {
      const k = await pg.evaluate(
          () => window.__ofis.scene.getScene('UI').cameras.main.zoom / devicePixelRatio,
        ),
        tipNow = () => pg.evaluate(() => window.__ofis.scene.getScene('UI').tips.probe),
        c0 = p1.chips[0],
        cx = (c0.x + Math.min(c0.w, 60) / 2) * k,
        cy = (c0.y + c0.h / 2) * k;
      if (vp.hasTouch) {
        const cdp = await ctx.newCDPSession(pg);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] });
        await pg.waitForTimeout(150);
        const early = await tipNow();
        // koşul bekleme: balon eşiği oyun saatiyle ~400 ms; yüklü makinede sabit 550 ms yetmiyordu
        await pg
          .waitForFunction(() => window.__ofis.scene.getScene('UI').tips.probe, null, { timeout: 5000 })
          .catch(() => {});
        const held = await tipNow();
        if (SHOTS && F6I[name])
          await pg.screenshot({ path: path.join(SHOTS, `f6i-sonra-${F6I[name]}-hold.png`) });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await pg
          .waitForFunction(() => !window.__ofis.scene.getScene('UI').tips.probe, null, { timeout: 5000 })
          .catch(() => {});
        const after = await tipNow();
        ok(!early, `${name}: kısa basışta balon yok`);
        ok(
          !!held && held.hold && held.text.includes(c0.t.replace('…', '').slice(0, 3)),
          `${name}: çipe basılı tutunca bilgi balonu (${held?.text?.split('\n')[0]})`,
        );
        ok(!after, `${name}: parmak kalkınca balon kapanır`);
        if (p1.stat) {
          // F6O: 2. satırdaki SV rozeti, terfi çubuğu ve bilete basılı tutunca da balon açılır
          const s = p1.strip,
            cells = [
              ['SV', s.xp.x + 20, /SV \d+/],
              ['TERFİ', s.xp.x + s.xp.w / 2, /Terfi/],
              ['bilet', s.ticket.x + s.ticket.w / 2, /Ticket/],
            ];
          for (const [cell, x, re] of cells) {
            const y = (s.xp.y + s.xp.h / 2) * k;
            await cdp.send('Input.dispatchTouchEvent', {
              type: 'touchStart',
              touchPoints: [{ x: x * k, y }],
            });
            // yavaş makinede de: balonu ~2 sn'ye kadar bekle (eşik ~400 ms oyun saati), sonra kapanmasını bekle
            await pg
              .waitForFunction(() => window.__ofis.scene.getScene('UI').tips.probe, null, { timeout: 2000 })
              .catch(() => {});
            const t = await tipNow();
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await pg
              .waitForFunction(() => !window.__ofis.scene.getScene('UI').tips.probe, null, { timeout: 2000 })
              .catch(() => {});
            await pg.waitForTimeout(100);
            ok(
              !!t && t.hold && re.test(t.text),
              `${name}: ${cell} hücresine basılı tutunca balon (${t?.text?.split('\n')[0]})`,
            );
          }
        }
        if (p1.pad) {
          const px = (p1.pad.x + p1.pad.w / 2) * k,
            py = (p1.pad.y + p1.pad.h / 2) * k;
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: px, y: py }] });
          await pg.waitForTimeout(650);
          const joyTip = await tipNow();
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          await pg.waitForTimeout(80);
          ok(!joyTip, `${name}: joystick bölgesinde basılı tutmak balon açmaz`);
        }
      } else {
        await pg.mouse.move(cx, cy);
        // koşul bekleme (T8): balon bir sonraki işlenen karede açılır; yükte sabit 450 ms yetmiyordu (T33d'de 2 kez)
        await pg
          .waitForFunction(() => !!window.__ofis.scene.getScene('UI').tips.probe, null, { timeout: 5000 })
          .catch(() => {});
        const tip = await tipNow();
        ok(
          !!tip && !tip.hold && tip.text.includes(c0.t.replace('…', '').slice(0, 3)),
          `${name}: fare çipin üstünde: bilgi balonu (${tip?.text?.split('\n')[0]})`,
        );
        if (tip)
          ok(
            tip.x >= 0 && tip.y >= 0 && tip.x + tip.w <= p1.W && tip.y + tip.h <= p1.H,
            `${name}: balon ekranda`,
          );
        if (SHOTS && F6I[name])
          await pg.screenshot({ path: path.join(SHOTS, `f6i-sonra-${F6I[name]}-tip.png`) });
        const t = p1.top.find(([n]) => n === 'bilet')?.[1];
        if (t) {
          await pg.mouse.move((t.x + t.w / 2) * k, (t.y + t.h / 2) * k);
          await pg.waitForTimeout(450);
          const tt = await tipNow();
          ok(
            !!tt && /Ticket/.test(tt.text),
            `${name}: fare biletin üstünde: balon (${tt?.text?.split('\n')[0]})`,
          );
        }
        await pg.mouse.move(p1.W * k * 0.5, p1.H * k * 0.6);
        await pg.waitForTimeout(150);
        ok(!(await tipNow()), `${name}: fare çekilince balon kapanır`);
      }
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
        // ölçüm penceresinde yalnız bu iki balon: boss'un saldırı lafı (T10 sonrası boss sahadayken) rastgele anda
        // araya girip yer yetmeyince yedek konuma düşüyor, ölçüm şansa kalıyordu (2026-12-14)
        G.say = () => {};
        // aynı adımda (silah vuruşu araya girmeden) beş sayı: tek sayı kalır
        G.floats.length = 0;
        for (const n of [14, 15, 15, 13, 14])
          G.floatText(near.x + (n % 3), near.y - 20, String(n), '#fff', 1, 'num');
        const nums = G.floats.filter((f) => f.k).map((f) => f.v);
        // hızlı yazım bitsin (kare için), kahraman sabit
        await new Promise((r) => setTimeout(r, 900));
        delete G.say;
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
process.exit(0); // vite preview torunu (Linux/CI) tutamağı açık bırakır; çıkış açık olmazsa süreç asılı kalır
