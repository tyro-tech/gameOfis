#!/usr/bin/env node
// Survivor kamera / zoom / ölçek ölçümü ve önce/sonra kareleri (docs/ux/2026-12-17-survivor-camera.md).
// Oyun kaynağına dokunmaz: görüş ve HUD sayıları `layout.ts` / `hud-v2.ts` / `notice-strip.ts` saf fonksiyonlarından
// (tarayıcıda, dev sunucudan içe aktarılır), kalan sayılar gerçek sahneden (kamera, düşman listesi) okunur.
// "Sonra" karesi: kamera `setZoom` + `setFollowOffset` ile (fitZoom'un yaptığı) bellekte değiştirilir; kalıcı değişiklik yok.
// Sessiz: ?test + of_mute=1 + --mute-audio. Dünya `manual: true` (adım elle) → aynı tohum, aynı yerleşim.
//
// Kullanım (dev sunucu açıkken: npm run game:dev):
//   node game/tools/survivor-zoom-shots.mjs [cihaz…]            tüm cihazlar: ölçüm + kareler
//   MODE=measure node game/tools/survivor-zoom-shots.mjs         yalnız ölçüm (kare yok)
//   BASE=http://localhost:5173 OUT=docs/generated/survivor-zoom SEED=7 node game/tools/survivor-zoom-shots.mjs iphone390
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = process.env.OUT ?? path.resolve('docs/generated/survivor-zoom');
const SEED = Number(process.env.SEED ?? 7);
const MODE = process.env.MODE ?? 'all'; // all | measure | shots
mkdirSync(OUT, { recursive: true });

const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 2,
  gold: 640,
  earned: 900,
  runs: 2,
  wins: 2,
  kills: 420,
};
// ad, genişlik, yükseklik, dpr, dokunmatik, güvenli alan (?sa=üst,alt[,sol,sağ])
const DEVICES = [
  ['iphone390', 390, 844, 3, true, '47,34'],
  ['iphone402', 402, 874, 3, true, '59,34'],
  ['se375', 375, 667, 2, true, '20,0'],
  ['w320', 320, 568, 2, true, '20,0'],
  ['land844', 844, 390, 3, true, '0,21,47,47'],
  ['pc1920', 1920, 1080, 1, false, '0,0'],
  ['pc1366', 1366, 768, 1, false, '0,0'],
  ['ipad820', 820, 1180, 2, true, '24,20'],
];
const pick = process.argv.slice(2);
const SHOTS = pick.length ? DEVICES.filter((d) => pick.includes(d[0])) : DEVICES;

// kural sabitleri (docs/ux/2026-12-17-survivor-camera.md §3)
const CHAR_H = 34; // insan sprite kare yüksekliği (birim); pinar görünür boy 34, zombi 30
const PLAYER_SPD = 60; // persona.json 52–66 ortası
const SPEED_MUL = 1.13; // doğuşta 1,02 + rnd × 0,22 ortalaması
const TYPES = { yavas: ['zombie', 16], orta: ['yalaka', 24], hizli: ['mail', 31] };
const ARC = { pack: 6, spread: 25, stream: 2 }; // waves.json forms.arc (± derece)
const HALF_W_MIN = 190; // önerilen kısa eksen yarı görüşü (birim)
const CHAR_CSS_MIN = 30; // karakter en az bu css px

const ED = JSON.parse(readFileSync(path.resolve('game/src/data/ed.json'), 'utf8'));
for (const [k, [id, spd]] of Object.entries(TYPES))
  if (ED[id].spd !== spd) throw new Error(`ed.json ${id}.spd ${ED[id].spd} ≠ ${spd} (${k})`);

const browser = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
const results = {};

for (const [name, w, h, dpr, touch, sa] of SHOTS) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: dpr,
    hasTouch: touch,
    isMobile: touch,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  const startGame = async () => {
    await pg.goto(`${BASE}/?test&sa=${sa}`);
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
    await pg.waitForTimeout(1200);
    await pg.evaluate((seed) => {
      window.__ofis.scene.getScenes(true).forEach((s) => s.scene.stop());
      window.__ofis.scene.start('Game', { persona: 'pinar', seed, manual: true });
    }, SEED);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('UI'), null, { timeout: 30000 });
    await pg.waitForTimeout(600);
  };

  // ---- 1. saf hesap (layout.ts, tarayıcıda) ------------------------------------------------------------------------
  await startGame();
  const calc = await pg.evaluate(
    async ({ CHAR_H, PLAYER_SPD, SPEED_MUL, TYPES, ARC, HALF_W_MIN, CHAR_CSS_MIN }) => {
      const LAY = await import('/src/ui/layout.ts');
      const HUD = await import('/src/ui/hud-v2.ts');
      const NOT = await import('/src/ui/notice-strip.ts');
      const RING = await import('/src/systems/spawn-ring.ts');
      const CHIPS = await import('/src/ui/effect-chips.ts');
      const { layout } = await import('/src/platform/layout-host.ts');
      const L0 = layout.current;
      const G = window.__ofis.scene.getScene('Game');
      const cam = G.cameras.main;
      const wd = innerWidth * devicePixelRatio,
        hd = innerHeight * devicePixelRatio;
      const uiK = L0.dpr * L0.s;

      // HUD kutuları (mantıksal px): normal, boss + bildirim yığını dahil en dolu
      const hud = L0.hud,
        v = hud.v2;
      const rectsNormal = [hud.identity, hud.clock, hud.ticket, hud.pause].filter(Boolean);
      if (v?.band) rectsNormal.push(v.band);
      if (v?.stat) rectsNormal.push(v.stat);
      if (v?.side) rectsNormal.push(v.side);
      if (hud.chips) {
        const rows = v?.chipMode === 'column' ? CHIPS.CHIP_ROWS : 1;
        rectsNormal.push({ ...hud.chips, h: rows * hud.chips.h + (rows - 1) * 4 });
      }
      const bs = HUD.bandStack(hud, { bossOn: true, chipsOn: true });
      const bossR = v?.band ? { ...v.boss, y: bs.bossY } : v?.boss;
      const nb = NOT.noticeBox({
        W: L0.W,
        H: L0.H,
        hud,
        bossOn: true,
        chipsOn: true,
        hudBottom: 0,
        playerY: L0.H / 2,
      });
      const TWO = 58; // 2 satırlık bildirim kartı (notice-strip.test.ts)
      const rectsFull = [...rectsNormal];
      if (bossR) rectsFull.push(bossR);
      rectsFull.push({ x: nb.x, y: Math.max(nb.y, bossR ? bossR.y + bossR.h + 8 : 0), w: nb.w, h: TWO });
      const grid = (rs) => {
        const W = L0.W,
          H = L0.H,
          g = new Uint8Array(W * H);
        for (const r of rs) {
          const x0 = Math.max(0, Math.floor(r.x)),
            x1 = Math.min(W, Math.ceil(r.x + r.w)),
            y0 = Math.max(0, Math.floor(r.y)),
            y1 = Math.min(H, Math.ceil(r.y + r.h));
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) g[y * W + x] = 1;
        }
        let n = 0;
        for (let i = 0; i < g.length; i++) n += g[i];
        return n / (W * H);
      };
      const bottomOf = (rs) => Math.max(0, ...rs.map((r) => r.y + r.h));
      // oyuncunun üstündeki sütunda (merkez ±%20 genişlik) HUD'un alt kenarı
      const colL = L0.W * 0.4,
        colR = L0.W * 0.6;
      const colBottom = (rs) => bottomOf(rs.filter((r) => r.x < colR && r.x + r.w > colL));
      const hudInfo = {
        kind: hud.kind,
        normalPct: grid(rectsNormal),
        fullPct: grid(rectsFull),
        topNormalPx: colBottom(rectsNormal),
        topFullPx: colBottom(rectsFull),
        thumbPct: HUD.THUMB,
        ultiHit: hud.ulti.hit,
        ultiAt: hud.ulti.at,
        W: L0.W,
        H: L0.H,
      };

      // bir zoom için tüm ölçüler
      const metrics = (z) => {
        const viewW = wd / z,
          viewH = hd / z;
        const offU = (-L0.world.followOffsetY * uiK) / z; // oyuncu ekran merkezinin altında (birim)
        const edge = { l: viewW / 2, r: viewW / 2, u: viewH / 2 + offU, d: viewH / 2 - offU };
        // üst kenar HUD altından: oyuncunun görünür-boşluk yukarısı
        const hudUpN = ((L0.H / 2 + (offU * z) / uiK - hudInfo.topNormalPx) * uiK) / z;
        const hudUpF = ((L0.H / 2 + (offU * z) / uiK - hudInfo.topFullPx) * uiK) / z;
        const ray = (a) => {
          const c = Math.cos(a),
            s = Math.sin(a);
          return Math.min(
            Math.abs(c) > 1e-9 ? (c > 0 ? edge.r : edge.l) / Math.abs(c) : Infinity,
            Math.abs(s) > 1e-9 ? (s > 0 ? edge.d : edge.u) / Math.abs(s) : Infinity,
          );
        };
        const ang = Array.from({ length: 360 }, (_, i) => (i * Math.PI) / 180);
        const e = ang.map(ray);
        const R = ang.map((a) => RING.spawnDist(viewW, viewH, a));
        const t = {};
        for (const [k, [id, spd0]] of Object.entries(TYPES)) {
          const s = spd0 * SPEED_MUL;
          const stand = e.map((d) => d / s);
          t[k] = {
            id,
            spd: +s.toFixed(1),
            sideStand: +(edge.r / s).toFixed(1),
            upStand: +(edge.u / s).toFixed(1),
            downStand: +(edge.d / s).toFixed(1),
            minStand: +Math.min(...stand).toFixed(1),
            meanStand: +(stand.reduce((a, b) => a + b, 0) / stand.length).toFixed(1),
            sideWalk: +(edge.r / (s + PLAYER_SPD)).toFixed(2),
            vertWalk: +(Math.min(edge.u, edge.d) / (s + PLAYER_SPD)).toFixed(2),
            hudUpWalk: +(hudUpF / (s + PLAYER_SPD)).toFixed(2),
            // halkada doğup görüş kenarına gelene dek ekran dışında yürüyüş (yan: 0°, üst: 270°)
            offSide: +((R[0] - e[0]) / s).toFixed(1),
            offUp: +((R[270] - e[270]) / s).toFixed(1),
          };
        }
        // grup cephesi: kapı yönünde kenara varınca cephe genişliği / görüşün dik boyutu
        const front = (arcDeg, a) => {
          const d = ray(a);
          const wid = 2 * d * Math.tan((arcDeg * Math.PI) / 180);
          const perp = Math.abs(Math.cos(a)) > 0.7 ? viewH : viewW;
          return +(wid / perp).toFixed(2);
        };
        const groups = {};
        for (const [k, arc] of Object.entries(ARC))
          groups[k] = { side: front(arc, 0), vert: front(arc, Math.PI / 2) };
        // kap (220 düşman) doluyken görüş içinde düşman başına alan / sprite ayak izi (20×30 birim)
        const FOOT = 20 * 30;
        const dens = (n) => +(1 / ((n * FOOT) / (viewW * viewH))).toFixed(2);
        return {
          zoom: z,
          viewW: +viewW.toFixed(1),
          viewH: +viewH.toFixed(1),
          area: Math.round(viewW * viewH),
          charCss: +((CHAR_H * z) / L0.dpr).toFixed(1),
          charPct: +(((CHAR_H * z) / hd) * 100).toFixed(2),
          charPctBelowHud: +(((CHAR_H * z) / (hd - hudInfo.topNormalPx * uiK)) * 100).toFixed(2),
          halfW: +(viewW / 2).toFixed(1),
          halfWc: +(viewW / 2 / CHAR_H).toFixed(1),
          halfUp: +edge.u.toFixed(1),
          halfDown: +edge.d.toFixed(1),
          halfVc: +(Math.min(edge.u, edge.d) / CHAR_H).toFixed(1),
          hudUpNormalUnits: +hudUpN.toFixed(1),
          hudUpFullUnits: +hudUpF.toFixed(1),
          hudUpFullChars: +(hudUpF / CHAR_H).toFixed(1),
          ringSide: +R[0].toFixed(1),
          ringUp: +R[270].toFixed(1),
          ringDown: +R[90].toFixed(1),
          t,
          groups,
          capCoverage: dens(220),
          capCoverageAny: { n220: dens(220), n120: dens(120) },
          reach150: +(150 / (viewW / 2)).toFixed(2),
          reach210: +(210 / (viewW / 2)).toFixed(2),
        };
      };
      const today = L0.world.zoom;
      const out = {
        hud: hudInfo,
        today,
        profile: L0.profile,
        s: L0.s,
        dpr: L0.dpr,
        W: L0.W,
        H: L0.H,
        wd,
        hd,
      };
      out.zooms = {};
      for (let z = 1; z <= 6; z++) out.zooms[z] = metrics(z);
      // önerilen kural (desktop deskK kalır): kısa eksen yarı görüşü ≥ 190 → z ≤ ⌊kısa_d / 380⌋; karakter ≥ 30 css px
      const shortD = Math.min(wd, hd),
        zMax = Math.floor(shortD / (2 * HALF_W_MIN)),
        zMin = Math.ceil((CHAR_CSS_MIN * L0.dpr) / CHAR_H - 1e-9);
      out.rule = {
        shortD,
        zMax,
        zMin,
        proposed: L0.profile === 'DESKTOP' ? today : Math.max(zMin, Math.max(1, zMax)),
      };
      void cam;
      void LAY;
      return out;
    },
    { CHAR_H, PLAYER_SPD, SPEED_MUL, TYPES, ARC, HALF_W_MIN, CHAR_CSS_MIN },
  );
  // gerçek kameradan doğrulama
  const live = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      c = G.cameras.main;
    return { zoom: c.zoom, viewW: c.width / c.zoom, viewH: c.height / c.zoom, offY: c.followOffset?.y ?? 0 };
  });
  calc.live = live;
  calc.zProposed = calc.rule.proposed;

  // ---- 2. canlı koşu: duran oyuncu, doğal sürü (tepe düşman sayısı ve çakışma) -----------------------------------------
  const natural = async (zoom) =>
    pg.evaluate(async (zoom) => {
      const G = window.__ofis.scene.getScene('Game');
      if (zoom) {
        // GameScene kendi layout-host örneğini (?t= damgalı) kullanır: kamerayı doğrudan ayarla (fitZoom'un yaptığı)
        const { layout } = await import('/src/platform/layout-host.ts');
        const L = layout.current;
        G.cameras.main.setZoom(zoom);
        G.cameras.main.setFollowOffset(0, (-L.world.followOffsetY * L.dpr * L.s) / zoom);
      }
      G.t = 150;
      let peak = 0,
        peakOv = 0,
        sum = 0,
        n = 0,
        stop = 0;
      for (let i = 0; i < 1200; i++) {
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
        if (G.choosing || G.pendingLv) {
          stop = i;
          break;
        }
        const wv = G.cameras.main.worldView;
        const on = G.en.filter(
          (e) => !e.boss && Math.abs(e.x - G.p.x) < wv.width / 2 && Math.abs(e.y - G.p.y) < wv.height / 2,
        );
        if (i % 10 === 0) {
          let ov = 0;
          for (const a of on)
            for (const b of on)
              if (a !== b && Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.8) {
                ov++;
                break;
              }
          const pct = on.length ? ov / on.length : 0;
          peak = Math.max(peak, on.length);
          peakOv = Math.max(peakOv, pct);
          sum += on.length;
          n++;
        }
      }
      return {
        peak,
        peakOvPct: +(peakOv * 100).toFixed(0),
        mean: +(sum / Math.max(1, n)).toFixed(1),
        simSec: +(stop / 60).toFixed(1),
        total: G.en.length,
      };
    }, zoom);

  if (MODE !== 'shots') {
    calc.crowdToday = await natural(0);
    if (calc.zProposed !== calc.today) {
      await startGame();
      calc.crowdProposed = await natural(calc.zProposed);
    }
  }

  // ---- 3. kareler: aynı yerleşim (dünya birimi), yalnız zoom değişir ------------------------------------------------
  const frame = async (zoom, tag) => {
    await startGame();
    await pg.evaluate(async (zoom) => {
      const G = window.__ofis.scene.getScene('Game');
      if (zoom) {
        // GameScene kendi layout-host örneğini (?t= damgalı) kullanır: kamerayı doğrudan ayarla (fitZoom'un yaptığı)
        const { layout } = await import('/src/platform/layout-host.ts');
        const L = layout.current;
        G.cameras.main.setZoom(zoom);
        G.cameras.main.setFollowOffset(0, (-L.world.followOffsetY * L.dpr * L.s) / zoom);
      }
      G.w = { latte: 3, cay: 3, postit: 3, faks: 2 };
      G.recompute?.();
      G.t = 200;
      for (let i = 0; i < 30; i++) {
        G.p.hp = G.p.maxHp;
        G.step(1 / 60);
      }
      // dünya birimiyle sabit yerleşim: dağınık sürü + sağ kapıdan sıkı küme + üst kapıdan yay (spread)
      let s = 12345;
      const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
      const kinds = ['zombie', 'zombie', 'yalaka', 'wa', 'mail', 'zombie', 'cal', 'onay'];
      const px = G.p.x,
        py = G.p.y;
      for (let i = 0; i < 70; i++) {
        const a = rnd() * Math.PI * 2,
          r = 45 + Math.sqrt(rnd()) * 300;
        G.spawn(kinds[i % kinds.length], px + Math.cos(a) * r, py + Math.sin(a) * r);
      }
      for (let i = 0; i < 14; i++)
        G.spawn('yalaka', px + 170 + (i % 4) * 11, py - 22 + Math.floor(i / 4) * 11);
      for (let i = 0; i < 18; i++) {
        const a = (-90 + (i / 17) * 50 - 25) * (Math.PI / 180);
        G.spawn('zombie', px + Math.cos(a) * 250, py + Math.sin(a) * 250);
      }
      for (let i = 0; i < 4; i++) G.step(1 / 600); // yerleşimi bozmadan çiz
    }, zoom);
    await pg.waitForTimeout(700);
    await pg.screenshot({ path: path.join(OUT, `${name}-${tag}.png`) });
  };
  if (MODE !== 'measure') {
    await frame(0, `z${calc.today}-bugun`);
    if (calc.zProposed !== calc.today) await frame(calc.zProposed, `z${calc.zProposed}-onerilen`);
    // yan seçenek: bir kademe daha geniş (yalnız bugünkünden farklıysa ve karakter ≥ 24 css px)
    const wider = calc.today - 1;
    if (
      wider >= 1 &&
      wider !== calc.zProposed &&
      calc.zooms[wider].charCss >= 24 &&
      calc.profile !== 'DESKTOP'
    )
      await frame(wider, `z${wider}-genis`);
  }
  results[name] = calc;
  await ctx.close();
}

// önceki koşunun cihazları korunur (tek cihazla yeniden koşunca tablo eksilmesin)
let prev = {};
try {
  prev = JSON.parse(readFileSync(path.join(OUT, 'metrics.json'), 'utf8'));
} catch {
  /* ilk koşu */
}
writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify({ ...prev, ...results }, null, 2));

// ---- yan yana karşılaştırma (bugün | önerilen | geniş), her cihaz için tek PNG ------------------------------------------
if (MODE !== 'measure') {
  const { readdirSync } = await import('node:fs');
  const files = readdirSync(OUT).filter((n) => n.endsWith('.png') && !n.includes('karsilastirma'));
  for (const [name] of SHOTS) {
    const mine = files.filter((n) => n.startsWith(`${name}-z`)).sort();
    if (mine.length < 2) continue;
    const label = (n) =>
      (n.includes('bugun') ? 'BUGÜN' : n.includes('onerilen') ? 'ÖNERİLEN' : 'GENİŞ SEÇENEK') +
      ' · ' +
      n.match(/-z(\d)/)[0].slice(1);
    const html = `<body style="margin:0;background:#111;color:#fff;font:700 28px system-ui;display:flex;gap:24px;padding:24px;align-items:flex-start">${mine
      .map(
        (n) =>
          `<div><div style="margin-bottom:8px">${name} ${label(n)}</div><img style="height:1400px" src="data:image/png;base64,${readFileSync(path.join(OUT, n)).toString('base64')}"></div>`,
      )
      .join('')}</body>`;
    const cp = await browser.newPage({ viewport: { width: 2400, height: 1480 } });
    await cp.setContent(html);
    await cp.waitForTimeout(400);
    await cp.screenshot({ path: path.join(OUT, `${name}-karsilastirma.png`), fullPage: true });
    await cp.close();
  }
}

// ---- özet tablo (stdout) -----------------------------------------------------------------------------------------------
const f = (v) => String(v).padStart(6);
console.log(
  'cihaz       bugün→öner  görüş(birim)  ±yatay  ±dikey  karakter%  css px  HUD% (normal/dolu)  HUD-üstü yarı (kar.)',
);
for (const [n, r] of Object.entries(results)) {
  for (const z of new Set([r.today, r.zProposed])) {
    const m = r.zooms[z];
    console.log(
      `${n.padEnd(10)} z${r.today}→z${r.zProposed} [z${z}] ${m.viewW}×${m.viewH}  ±${m.halfWc}  ±${m.halfVc}  ${m.charPct}%  ${m.charCss}  ${(r.hud.normalPct * 100).toFixed(0)}/${(r.hud.fullPct * 100).toFixed(0)}  ${m.hudUpFullChars}`,
    );
  }
}
void f;
console.log(errs.length ? errs.join('\n') : 'hata yok');
await browser.close();
