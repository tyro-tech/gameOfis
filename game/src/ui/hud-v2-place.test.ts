import { describe, expect, it } from 'vitest';
import { NOTICE_BELOW, SKIP_H, bandStack } from './hud-v2';
import { TOUCH_MIN, computeLayout, overlaps, type InputMode, type Layout, type Rect } from './layout';
import { CHIP_LINE_GAP, NOTICE_GAP, noticeBox, noticeY } from './notice-strip';
import { cameraOf, modeWorld } from './camera-mode';
import { padPlace } from './play-zones';
import { ultiPlace } from './ulti-place';

/**
 * T20 (Cenk 2026-12-17: "telefonda butonlarda kaymalar, üst üste binmeler var; yolu geç, üst HUD; boss canı HUD
 * kısmında son sırada olmalı, bildirim üstünde olunca gözükmüyor"). Telefon ekranlarında üst HUD yığınının her hâli
 * (çip satırı 0/1/2, boss var/yok, bildirim kartı, eğitimde geç düğmesi): kutular kesişmez, güvenli alana girmez,
 * boss çubuğu yığının en altında, bildirim onun altında; dokunma hedefleri ≥ 44, ölçek tam sayı cihaz pikseli.
 * T21 (Cenk 2026-12-17: "savaş sırasında bildirim gelmemeli zaten onun can barı daha önemli"): boss sahadayken
 * bildirim kartı yok (systems/boss-hush.ts); boss çubuğu yığının EN SON kutusu, balon sınırı (yuva − `NOTICE_GAP`,
 * UIScene `bandNow`) çubuğun altında.
 */
type Case = [name: string, w: number, h: number, dpr: number, input: InputMode, top: number, bottom: number];
const PHONES: Case[] = [
  ['iPhone 390×844', 390, 844, 3, 'touch', 47, 34],
  ['iPhone 402×874', 402, 874, 3, 'touch', 59, 34],
  ['SE 375×667', 375, 667, 3, 'touch', 20, 0],
  ['320×568', 320, 568, 3, 'touch', 20, 0],
  ['320×568 çentiksiz', 320, 568, 3, 'touch', 0, 0],
];
// dikey bant: tablet ve fareli dar pencere (2. satır şeridi yok) aynı yığın kuralı
const BANDS: Case[] = [
  ...PHONES,
  ['iPad 820×1180', 820, 1180, 2, 'touch', 24, 20],
  ['dar PC 402×874', 402, 874, 1, 'mouse', 0, 0],
];
// geç düğmesi yatayda da düzenin yuvasında
const WIDE: Case[] = [
  ['PC 960×540', 960, 540, 1, 'mouse', 0, 0],
  ['PC 1366×768', 1366, 768, 1, 'mouse', 0, 0],
  ['yatay telefon 874×402', 874, 402, 3, 'touch', 0, 21],
  ['kısa pencere 2000×400', 2000, 400, 1, 'mouse', 0, 0],
];

const lay = ([, w, h, dpr, input, t, b]: Case, big: boolean): Layout =>
  computeLayout({ cssW: w, cssH: h, dpr, input, safe: { t, b, l: 0, r: 0 }, hud2: true, big });
const bottom = (r: Rect) => r.y + r.h;
/** bildirim kartının en kısa hâli (başlık + 1 satır) */
const CARD_H = 36;

/** yığının bu hâldeki kutuları (ad → kutu); çipler satır satır */
function stack(L: Layout, bossOn: boolean, lines: number) {
  const h = L.hud,
    v = h.v2!,
    st = bandStack(h, { bossOn, chipsOn: lines > 0, chipLines: Math.max(1, lines), lineGap: CHIP_LINE_GAP }),
    out: [string, Rect][] = [
      ['avatar', h.portrait],
      ['can', h.hp],
      ['saat', h.clock],
      ['mola', h.pause],
    ];
  if (v.stat) out.push(['şerit', v.stat]);
  else out.push(['terfi', h.xp], ['bilet', h.ticket]);
  for (let k = 0; k < lines; k++)
    out.push([`çip ${k + 1}`, { ...h.chips, y: h.chips.y + k * (h.chips.h + CHIP_LINE_GAP) }]);
  if (bossOn) out.push(['boss', { ...v.boss, y: st.bossY }]);
  const nb = noticeBox({
    W: L.W,
    H: L.H,
    hud: h,
    bossOn,
    chipsOn: lines > 0,
    chipLines: Math.max(1, lines),
    hudBottom: 0,
    playerY: L.H / 2,
  });
  // T21: boss sahadayken bildirim kartı çıkmaz; yuva yalnız balon sınırı için hesaplanır
  if (!bossOn) out.push(['bildirim', { x: nb.x, y: nb.y, w: nb.w, h: CARD_H }]);
  return { out, st, nb };
}

describe('T20 üst HUD yığını (dikey bant)', () => {
  for (const c of BANDS)
    for (const big of [false, true])
      it(`${c[0]}${big ? ' büyük yazı' : ''}: kutular kesişmez, boss en altta, bildirim onun altında`, () => {
        const L = lay(c, big);
        expect(L.hud.v2?.band, 'dikey bant').toBeTruthy();
        // ölçek tam sayı cihaz pikseli
        expect(Number.isInteger(L.s * L.dpr)).toBe(true);
        for (const bossOn of [false, true])
          for (const lines of [0, 1, 2]) {
            const tag = `boss ${bossOn ? 'var' : 'yok'}, çip ${lines}`,
              { out, nb } = stack(L, bossOn, lines);
            // bildirim kartı oyuncuya inmeden sığar (yuvanın sert sınırı: oyuncu merkezine ≥ 80 px). 320×568'de iki çip
            // satırı + boss en dolu hâl: yuva yine sınırın üstünde başlar, punto en küçüğe iner (`pickNoticeFont`);
            // toplam yükseklik T20 öncesiyle aynı (yalnız sıra değişti)
            if (bossOn) {
              // T21: balon sınırı (yuva − NOTICE_GAP) boss çubuğunun alt kenarında ya da altında
              const boss = new Map(out).get('boss')!;
              expect(nb.y - NOTICE_GAP, `${tag}: balon sınırı çubuğun altında`).toBeGreaterThanOrEqual(
                bottom(boss),
              );
            } else if (lines < 2 || c[1] > 600)
              expect(nb.maxH, `${tag}: bildirim kartı oyuncunun üstünde sığar`).toBeGreaterThanOrEqual(
                CARD_H,
              );
            else expect(nb.maxH, `${tag}: bildirim yuvası oyuncu sınırının üstünde`).toBeGreaterThan(0);
            for (const [n, r] of out) {
              expect(r.y, `${tag}: ${n} güvenli alanın altında`).toBeGreaterThanOrEqual(L.safe.t);
              expect(r.x, `${tag}: ${n} sol`).toBeGreaterThanOrEqual(L.safe.l);
              expect(r.x + r.w, `${tag}: ${n} sağ`).toBeLessThanOrEqual(L.W - L.safe.r);
              // kalıcı HUD ekranın üst üçte birinde (en dolu hâl 320×568 Büyük yazı + 2 çip satırı + boss: 177 / 568);
              // bildirim geçici, sınırı `maxH`
              if (n !== 'bildirim')
                expect(bottom(r), `${tag}: ${n} üst üçte birde`).toBeLessThanOrEqual(L.H / 3);
            }
            for (let a = 0; a < out.length; a++)
              for (let b = a + 1; b < out.length; b++)
                expect(overlaps(out[a][1], out[b][1]), `${tag}: ${out[a][0]} × ${out[b][0]}`).toBe(false);
            const by = new Map(out),
              rows = out.filter(([n]) => n !== 'bildirim' && n !== 'boss').map(([, r]) => r);
            if (bossOn) {
              const boss = by.get('boss')!;
              // T21: yığının EN SON kutusu (bildirim yok), aksiyona en yakın
              expect(by.has('bildirim'), `${tag}: boss varken bildirim yok`).toBe(false);
              expect(boss.y, `${tag}: boss yığının en altında`).toBeGreaterThanOrEqual(
                Math.max(...rows.map(bottom)),
              );
              expect(Math.max(...out.map(([, r]) => bottom(r))), `${tag}: boss en son`).toBe(bottom(boss));
              // tam genişlik (ad + can + süre tek satırda okunur)
              expect(boss.w).toBe(L.W - L.edge.l - L.edge.r);
            } else
              expect(by.get('bildirim')!.y, `${tag}: bildirim yığının altında`).toBeGreaterThanOrEqual(
                Math.max(...rows.map(bottom)),
              );
          }
      });
  it('boss gelince hiçbir satır kaymaz (yalnız boss çubuğu ve bildirim yeri değişir)', () => {
    for (const c of BANDS) {
      const L = lay(c, false);
      for (const lines of [0, 1, 2]) {
        const a = new Map(stack(L, false, lines).out),
          b = new Map(stack(L, true, lines).out);
        for (const [n, r] of a) if (n !== 'bildirim') expect(b.get(n), `${c[0]} ${n}`).toEqual(r);
      }
    }
  });
  it('çip yokken boss çiplerin yerinde, çip varken son çip satırının 4 px altında', () => {
    for (const c of BANDS) {
      const h = lay(c, false).hud;
      expect(bandStack(h, { bossOn: true, chipsOn: false }).bossY).toBe(h.chips.y);
      expect(bandStack(h, { bossOn: true, chipsOn: true, chipLines: 2, lineGap: CHIP_LINE_GAP }).bossY).toBe(
        h.chips.y + 2 * h.chips.h + CHIP_LINE_GAP + 4,
      );
    }
  });
  it('T21: bildirim aralığı NOTICE_GAP ile aynı; boss varken yuva çubuğun NOTICE_GAP altında', () => {
    expect(NOTICE_BELOW).toBe(NOTICE_GAP);
    for (const c of [...BANDS, ...WIDE]) {
      const h = lay(c, false).hud;
      for (const chipsOn of [false, true]) {
        const st = bandStack(h, { bossOn: true, chipsOn });
        expect(st.noticeY - NOTICE_GAP, `${c[0]} çip ${chipsOn}`).toBeGreaterThanOrEqual(st.bottom);
      }
    }
  });
  it('dokunma hedefleri: mola ≥ 44', () => {
    for (const c of PHONES) {
      const h = lay(c, false).hud;
      expect(h.pause.w).toBeGreaterThanOrEqual(TOUCH_MIN);
      expect(h.pause.h).toBeGreaterThanOrEqual(TOUCH_MIN);
    }
  });
});

describe('T20 "Yolu geç / Eğitimi geç" yuvası', () => {
  for (const c of [...BANDS, ...WIDE])
    for (const big of [false, true])
      it(`${c[0]}${big ? ' büyük yazı' : ''}: HUD'a binmez, ≥ 44, sağa yaslı, bildirim altına iner`, () => {
        const L = lay(c, big),
          h = L.hud,
          v = h.v2!,
          sk = v.skip;
        expect(sk.h).toBe(SKIP_H);
        expect(sk.h).toBeGreaterThanOrEqual(TOUCH_MIN);
        expect(sk.w).toBeGreaterThanOrEqual(TOUCH_MIN);
        expect(sk.x + sk.w).toBe(L.W - L.edge.r);
        expect(sk.y).toBeGreaterThanOrEqual(L.safe.t);
        expect(bottom(sk)).toBeLessThanOrEqual(L.H * 0.3 + (v.band ? 0 : L.H * 0.2));
        const hud: [string, Rect][] = [
          ['kimlik', h.identity],
          ['avatar', h.portrait],
          ['can', h.hp],
          ['terfi', h.xp],
          ['bilet', h.ticket],
          ['saat', h.clock],
          ['mola', h.pause],
        ];
        if (v.stat) hud.push(['şerit', v.stat]);
        if (v.band) hud.push(['bant', { ...v.band, h: v.band.h - 1 }]);
        if (h.esc) hud.push(['esc', h.esc]);
        if (v.bossRow === 'top' || !v.band) hud.push(['boss', v.boss]);
        // eğitimde çip yok (lanet/gündem eğitimde açılmaz); yatayda sol sütun yine de ayrı
        if (!v.band) hud.push(['çipler', h.chips]);
        for (const [n, r] of hud) expect(overlaps(sk, r), `geç × ${n}`).toBe(false);
        // eğitim ipucu / yolculuk kartı şeritte: düğmenin altına iner
        const nb = noticeBox({ W: L.W, H: L.H, hud: h, bossOn: false, hudBottom: 0, playerY: L.H / 2 }),
          y = noticeY(nb, CARD_H, [sk]);
        expect(overlaps({ x: nb.x, y, w: nb.w, h: CARD_H }, sk)).toBe(false);
      });
});

/**
 * 1b (Cenk 2026-12-17 "survivorda deneyelim"): Survivor `wide` kamerası (`ui/camera-mode.ts`) iPhone'da dünya zoom'unu
 * 4 → 2,5 yapar (2026-12-23'e dek 3). HUD mantıksal px'te, zoom'dan bağımsız; değişen yalnız kahramanın ekrandaki boyu. Kahraman kutusu
 * (40×34 dünya birimi, kamera ofsetiyle ekrandaki yeri) en dolu yığına, bildirim yuvasına, ulti, joystick ve
 * "Yolu/Eğitimi geç" düğmesine binmez, başparmak bölgesinin üstünde kalır.
 */
describe('1b Survivor geniş kamera: HUD × kahraman', () => {
  const SPR_W = 40,
    SPR_H = 34;
  for (const c of [...PHONES, ...WIDE])
    for (const big of [false, true])
      it(`${c[0]}${big ? ' büyük yazı' : ''}`, () => {
        const L = lay(c, big),
          W = modeWorld(L, cameraOf('survivor')),
          k = L.dpr * L.s,
          pw = (SPR_W * W.zoom) / k,
          ph = (SPR_H * W.zoom) / k,
          py = L.H / 2 - W.followOffsetY,
          hero: Rect = { x: L.W / 2 - pw / 2, y: py - ph / 2, w: pw, h: ph };
        // yoğun ekranlı telefon: ara uzaklık 2,5 (Cenk 2026-12-23), gerisi bugünkü
        if (L.dpr >= 2.5 && L.profile !== 'DESKTOP') expect(W.zoom).toBe(2.5);
        else expect(W).toBe(L.world);
        // karakter ≥ 26 css px (`halfStepPx`)
        expect((SPR_H * W.zoom) / L.dpr).toBeGreaterThanOrEqual(26);
        const h = L.hud,
          v = h.v2!,
          hit = (side: 'L' | 'R'): Rect => {
            const u = ultiPlace(L, side);
            return { x: u.cx - u.hit / 2, y: u.cy - u.hit / 2, w: u.hit, h: u.hit };
          },
          boxes: [string, Rect][] = [
            ['ulti L', hit('L')],
            ['ulti R', hit('R')],
            ['geç', v.skip],
          ];
        if (L.input === 'touch')
          for (const side of ['L', 'R'] as const)
            boxes.push([`joystick ${side}`, padPlace(L.W, L.H, L.safe, side).rect]);
        if (v.band)
          for (const bossOn of [false, true])
            for (const lines of [0, 1, 2]) {
              const { out } = stack(L, bossOn, lines);
              for (const [n, r] of out) boxes.push([`${n} (boss ${bossOn}, çip ${lines})`, r]);
            }
        for (const [n, r] of boxes) expect(overlaps(hero, r), `kahraman × ${n}`).toBe(false);
        if (L.input === 'touch' && L.H > L.W)
          expect(bottom(hero), 'başparmak bölgesinin üstünde').toBeLessThanOrEqual(L.H * 0.7);
        // bildirim yuvasının sert sınırı kahramanın tepesinin üstünde
        const nb = noticeBox({ W: L.W, H: L.H, hud: h, bossOn: false, hudBottom: 0, playerY: py });
        expect(nb.y + nb.maxH, 'bildirim kahramana inmez').toBeLessThanOrEqual(hero.y);
      });
});
