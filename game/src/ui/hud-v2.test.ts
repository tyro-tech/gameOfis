import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  BIG_K,
  BOSS_MIN_W,
  HUD_DATA,
  ID_AVATAR,
  HP_LINE_GAP,
  HP_LINE_H,
  LANE_W,
  RIGHT_GAP,
  bandStack,
  hpBlock,
  hud2Hook,
  hud2On,
  ultiLabel,
} from './hud-v2';
import {
  TOUCH_MIN,
  computeLayout,
  layoutDiffers,
  needsRebuild,
  overlaps,
  type InputMode,
  type Layout,
  type Rect,
} from './layout';
import { ultiPlace } from './ulti-place';

type Case = [w: number, h: number, dpr: number, input: InputMode, top: number, bottom: number];

// F5D: bayrak kapalıyken HUD birebir bugünkü. Parmak izi origin/main 9baa5d2'deki computeLayout çıktısından (hud +
// world); bu dosya ya da hud-v2.ts değişse de kapalı yol aynı kalmalı.
const BASE: Case[] = [
  [402, 874, 3, 'touch', 59, 34],
  [375, 667, 2, 'touch', 20, 0],
  [960, 540, 1, 'mouse', 0, 0],
  [1366, 768, 1, 'mouse', 0, 0],
  [874, 402, 3, 'touch', 0, 21],
  [1920, 1080, 1, 'mouse', 0, 0],
  [820, 1180, 2, 'touch', 24, 20],
];
const BASE_PRINT = 'b3a261f43ac555ee';

const lay = ([w, h, dpr, input, t, b]: Case, hud2?: boolean, big?: boolean) =>
  computeLayout({ cssW: w, cssH: h, dpr, input, safe: { t, b, l: 0, r: 0 }, hud2, big });
const print = (ls: Layout[]) =>
  createHash('sha256')
    .update(JSON.stringify(ls.map((L) => ({ hud: L.hud, world: L.world }))))
    .digest('hex')
    .slice(0, 16);

describe('HUD v2 bayrağı', () => {
  it('veride açık (F5F); ?hud2 açar, ?hud2=0 kapatır', () => {
    expect(HUD_DATA.v2).toBe(true);
    expect(hud2On('')).toBe(true);
    expect(hud2On('?test')).toBe(true);
    expect(hud2On('?test&hud2=0')).toBe(false);
    expect(hud2On('?test', { v2: false })).toBe(false);
    expect(hud2On('?test&hud2', { v2: false })).toBe(true);
    expect(hud2On('?hud2=1&test')).toBe(true);
    expect(hud2On('?test&hud2=0', { v2: true })).toBe(false);
    expect(hud2On('?test', { v2: true })).toBe(true);
    expect(hud2Hook('?test&hud20')).toBe(null);
  });
  it('kapalıyken HUD ve dünya birebir bugünkü (parmak izi)', () => {
    expect(print(BASE.map((c) => lay(c)))).toBe(BASE_PRINT);
    expect(print(BASE.map((c) => lay(c, false, true)))).toBe(BASE_PRINT);
    for (const c of BASE) expect(lay(c).hud.v2).toBeUndefined();
  });
});

// kabul: 402×874, 375×667, 960×540, 1366×768 (+ yatay telefon, iPad dikey), Büyük yazı açık/kapalı, çentikli ve çentiksiz
const V2: Case[] = [
  [402, 874, 3, 'touch', 59, 34],
  [402, 874, 3, 'touch', 0, 0],
  [375, 667, 2, 'touch', 20, 0],
  [960, 540, 1, 'mouse', 0, 0],
  [960, 540, 1, 'touch', 0, 0],
  [1366, 768, 1, 'mouse', 0, 0],
  [1366, 768, 1, 'touch', 0, 0],
  [874, 402, 3, 'touch', 0, 21],
  [667, 375, 2, 'mouse', 0, 0],
  [820, 1180, 2, 'touch', 24, 20],
  [1920, 1080, 1, 'mouse', 0, 0],
];

/** HUD öğeleri (ad → kutu); ulti sol sütunu (dokunma alanı + farede E kapağı ve ad) dahil. Dikey bantta yığın en
 * dolu hâliyle (T20: çip satırı ve en altta boss çubuğu, `bandStack`). */
function items(L: Layout, side: 'L' | 'R' = 'L') {
  const h = L.hud,
    v = h.v2!,
    u = ultiPlace(L, side),
    out: [string, Rect][] = [
      ['kimlik', h.identity],
      ['saat', h.clock],
      ['mola', h.pause],
      // F5V: dikey bantta bilet kimliğin içinde (birleşik şerit); ayrı öğe yalnız yatayda. F6O telefonda şerit 2. satır
      ...(v.chipMode === 'row' ? [] : [['bilet', h.ticket] as [string, Rect]]),
      // T20: hiçbir satır kaymaz; boss çubuğu çip satırının altında (yığının en altı)
      ...(v.stat ? [['şerit', v.stat] as [string, Rect]] : []),
      ['boss', { ...v.boss, y: bandStack(h, { bossOn: true, chipsOn: true }).bossY }],
      ['ulti', { x: u.cx - u.hit / 2, y: v.side.y, w: u.hit, h: v.side.h }],
      ['çipler', h.chips],
      ['toast', h.toast],
      ['ipucu', h.hint],
    ];
  if (h.esc) out.push(['esc', h.esc]);
  if (h.keys) out.push(['tuşlar', h.keys]);
  if (h.notice) out.push(['bildirim', h.notice]);
  return out;
}
const name = (c: Case, big: boolean) =>
  `${c[0]}×${c[1]}@${c[2]} ${c[3]}${c[4] ? ' çentik' : ''}${big ? ' büyük' : ''}`;

// F6O: telefon 2. satırı yalnız dokunmatik + PHONE + dikey; tablet, PC, yatay telefon ve dar PC penceresi (fare,
// PHONE profili) birebir F6I (parmak izi origin/main 5875440'tan; yeni `stat` alanı hariç).
const KEEP: Case[] = [
  [960, 540, 1, 'mouse', 0, 0],
  [960, 540, 1, 'touch', 0, 0],
  [1366, 768, 1, 'mouse', 0, 0],
  [1366, 768, 1, 'touch', 0, 0],
  [874, 402, 3, 'touch', 0, 21],
  [667, 375, 2, 'mouse', 0, 0],
  [820, 1180, 2, 'touch', 24, 20],
  [1920, 1080, 1, 'mouse', 0, 0],
  [402, 874, 1, 'mouse', 0, 0],
  [375, 667, 1, 'mouse', 0, 0],
  [768, 1024, 2, 'touch', 20, 20],
  [2000, 400, 1, 'mouse', 0, 0],
];
describe('F6O telefon şeridi', () => {
  it('tablet, PC, yatay ve fareli düzen değişmez (parmak izi), şerit yok', () => {
    const ls = KEEP.flatMap((c) => [false, true].map((big) => lay(c, true, big)));
    for (const L of ls) expect(L.hud.v2!.stat).toBeNull();
    const j = JSON.stringify(
      ls.map((L) => ({ hud: L.hud, world: L.world, p: L.profile })),
      // T20: `skip` (geç düğmesi yuvası) yeni alan; diğer her şey aynı
      (k, v: unknown) => (k === 'stat' || k === 'skip' ? undefined : v),
    );
    // T10: boss yuvası BOSS_MAX_W 480 → 640 (çubuk yine üstte, geniş); boss/forbidden hariç parmak izi aynı kaldı
    expect(createHash('sha256').update(j).digest('hex').slice(0, 16)).toBe('e2017842b20702bd');
  });
  it('klavye ↔ dokunma geçişi abonelere yayınlanır (UIScene HUD yeniden), menüler yeniden kurulmaz', () => {
    const t = lay([402, 874, 3, 'touch', 59, 34], true),
      m = lay([402, 874, 3, 'mouse', 59, 34], true);
    expect(t.hud.v2!.stat).not.toBeNull();
    expect(m.hud.v2!.stat).toBeNull();
    expect(layoutDiffers(m, t)).toBe(true);
    expect(layoutDiffers(t, m)).toBe(true);
    expect(needsRebuild(m, t)).toBe(false);
    // tablet girdiye bakmaz (F5V birleşik şerit)
    expect(
      layoutDiffers(lay([820, 1180, 2, 'touch', 24, 20], true), lay([820, 1180, 2, 'mouse', 24, 20], true)),
    ).toBe(false);
  });
  it('dokunmatik dikey telefonda şerit var; Büyük yazıda 2 px yüksek', () => {
    for (const c of [[402, 874, 3, 'touch', 59, 34] as Case, [375, 667, 2, 'touch', 20, 0] as Case]) {
      const a = lay(c, true, false).hud.v2!.stat!,
        b = lay(c, true, true).hud.v2!.stat!;
      expect(b.h).toBe(a.h + 2);
    }
  });
});

// F6Q (CEO "HUD best practice"): telefon 1. satırında can bloğu (kalkan şeridi + 2 px + çubuk ya da yalnız çubuk)
// avatarın dikey merkezinde ±1 px; çubuk 22 px (kısa ekranda 20), satır yüksekliği değişmez, blok satırdan taşmaz.
describe('F6Q telefon can bloğu hizası', () => {
  const PHONES: Case[] = [
    [402, 874, 3, 'touch', 59, 34],
    [402, 874, 3, 'touch', 0, 0],
    [375, 667, 2, 'touch', 20, 0],
  ];
  for (const c of PHONES)
    for (const big of [false, true])
      it(`${name(c, big)}: blok avatar merkezinde, çubuk kalın, satır aynı`, () => {
        const h = lay(c, true, big).hud,
          pt = h.portrait,
          axis = pt.y + pt.h / 2,
          compact = c[1] < 700;
        expect(h.v2!.stat).not.toBeNull();
        expect(h.hp.h).toBe(compact ? 20 : 22);
        // satır yüksekliği F6O ile aynı: 2. satır 1. satırın 4 px altında başlar (52 / 46)
        expect(h.v2!.stat!.y - h.clock.y).toBe((compact ? 46 : 52) + 4);
        for (const line of [false, true]) {
          const { bar, lineY } = hpBlock(h.hp, axis, line),
            top = lineY ?? bar.y,
            bottom = bar.y + bar.h;
          expect(Math.abs((top + bottom) / 2 - axis), `blok merkezi (şerit ${line})`).toBeLessThanOrEqual(1);
          if (lineY !== null) expect(bar.y - (lineY + HP_LINE_H)).toBe(HP_LINE_GAP);
          expect(top).toBeGreaterThanOrEqual(h.clock.y);
          expect(bottom).toBeLessThanOrEqual(h.clock.y + h.clock.h);
          // sayı yazısı (16 px) çubuğun içinde
          expect(bar.h).toBeGreaterThanOrEqual(16 + 4);
        }
        // düzenin kendi can dikdörtgeni (şeritsiz) de avatar merkezinde
        expect(Math.abs(h.hp.y + h.hp.h / 2 - axis)).toBeLessThanOrEqual(1);
      });
});

describe('HUD v2 yerleşimi', () => {
  for (const c of V2)
    for (const big of [false, true]) {
      const L = lay(c, true, big),
        h = L.hud,
        v = h.v2!;
      it(`${name(c, big)}: öğeler çakışmaz, ekranda, alt %30 boş (ulti hariç), hedefler ≥ 44`, () => {
        expect(h.kind).toBe('corners');
        expect(v.big).toBe(big);
        for (const side of ['L', 'R'] as const) {
          const list = items(L, side);
          for (const [n, r] of list) {
            expect(r.x, `${n} sol`).toBeGreaterThanOrEqual(0);
            expect(r.x + r.w, `${n} sağ`).toBeLessThanOrEqual(L.W);
            expect(r.y, `${n} üst (çentik altı)`).toBeGreaterThanOrEqual(L.safe.t);
            expect(r.y + r.h, `${n} alt`).toBeLessThanOrEqual(L.H);
            // başparmak bölgesi: ekranın alt %30'u; F5L ulti sol alt köşede (Cenk kararı, istisna)
            if (n !== 'ulti') expect(r.y + r.h, `${n} alt %30'a girmez`).toBeLessThanOrEqual(v.thumb.y);
          }
          // toast ve ipucu aynı yuvada: ipucu yalnız eğitimde, toast eğitimde çıkmaz (UIScene.offerHint)
          const pair = (x: string, y: string) => [x, y].sort().join() === ['ipucu', 'toast'].sort().join();
          for (let a = 0; a < list.length; a++)
            for (let b = a + 1; b < list.length; b++)
              if (!pair(list[a][0], list[b][0]))
                expect(overlaps(list[a][1], list[b][1]), `${list[a][0]} × ${list[b][0]} (${side})`).toBe(
                  false,
                );
        }
        expect(v.thumb.y).toBe(Math.floor(L.H * 0.7));
        // dokunmada ≥ 44; farede (F5L: Esc molanın hücresinde altta) en az 28 yükseklik
        expect(h.pause.w).toBeGreaterThanOrEqual(TOUCH_MIN);
        expect(h.pause.h).toBeGreaterThanOrEqual(c[3] === 'touch' ? TOUCH_MIN : 28);
        expect(h.ulti.hit).toBeGreaterThanOrEqual(TOUCH_MIN);
      });
      it(`${name(c, big)}: oyuncu sol üst, saat + bilet + mola sağ üst, boss + çipler, ulti sol alt`, () => {
        // kimlik sol üst; avatar, can + terfi kümenin içinde
        expect(h.identity.x).toBe(L.edge.l);
        expect(h.identity.y).toBe(L.edge.t);
        for (const r of v.stat ? [h.hp, h.portrait] : [h.hp, h.xp, h.portrait]) {
          expect(r.x).toBeGreaterThanOrEqual(h.identity.x);
          expect(r.x + r.w).toBeLessThanOrEqual(h.identity.x + h.identity.w);
          expect(r.y).toBeGreaterThanOrEqual(h.identity.y);
          expect(r.y + r.h).toBeLessThanOrEqual(h.identity.y + h.identity.h);
        }
        expect(h.pause.x + h.pause.w).toBe(L.W - L.edge.r);
        expect(h.clock.y).toBe(L.edge.t);
        expect(h.clock.x).toBeGreaterThan(L.W / 2);
        expect(h.ulti.cx - h.ulti.d / 2).toBeGreaterThanOrEqual(L.safe.l);
        expect(h.ulti.cx).toBeLessThan(L.W / 4);
        expect(h.ulti.at).toBe('bottom');
        if (c[3] === 'touch') expect(h.ulti.key).toBe(false);
        if (c[3] === 'mouse' && c[0] >= 960) expect(h.ulti.key).toBe(true);
        expect(L.world.followOffsetY).toBe(0);
        if (v.chipMode === 'row') {
          // F5L dikey kompakt bant: üste yapışık (güvenli alan + ≤ 6), tek satır; boss ve çip satırı aynı tabandan
          expect(L.W).toBeLessThanOrEqual(L.H);
          expect(L.edge.t - L.safe.t).toBeLessThanOrEqual(6);
          expect(L.edge.t - L.safe.t).toBeGreaterThanOrEqual(4);
          for (const r of v.stat ? [h.clock, h.pause] : [h.clock, h.pause, h.ticket]) {
            expect(r.y).toBeGreaterThanOrEqual(h.identity.y);
            expect(r.y + r.h).toBeLessThanOrEqual(h.identity.y + h.identity.h);
          }
          // F5V (Cenk 2026-12-10): üstte tam genişlik can; altında tek şerit [SV + terfi][bilet]
          expect(h.ticket.y).toBe(h.xp.y);
          expect(h.ticket.h).toBe(h.xp.h);
          expect(h.ticket.x).toBe(h.xp.x + h.xp.w);
          expect(h.hp.x + h.hp.w).toBe(h.identity.x + h.identity.w);
          expect(h.identity.x + h.identity.w + 12).toBeLessThanOrEqual(h.clock.x);
          expect(h.clock.x + h.clock.w + 8).toBeLessThanOrEqual(h.pause.x);
          expect(h.hp.w).toBeGreaterThanOrEqual(140);
          expect(h.hp.y + h.hp.h).toBeLessThanOrEqual(h.xp.y);
          // 2. satır (F6O telefonda şerit) ya da 1. satırın altı: bant, boss ve çip satırı buradan
          const rowsB = v.stat ? v.stat.y + v.stat.h : h.identity.y + h.identity.h;
          if (v.stat) {
            // F6O (Cenk 2026-12-10 "mobilde seviye terfi ve ticket barları ayrı bir satır olsun"): telefonda 1. satır
            // avatar + can + saat + mola; can dikeyde ortalı ve kalın. 2. satır tam genişlik (avatarın solundan molanın
            // sağına), 20–24 yüksek: [SV][terfi ≥ ekranın %45'i][bilet]
            const s = v.stat;
            expect(c[3]).toBe('touch');
            expect(L.profile).toBe('PHONE');
            expect(s.x).toBe(h.portrait.x);
            expect(s.x + s.w).toBe(h.pause.x + h.pause.w);
            expect(s.y).toBe(h.identity.y + h.identity.h + 4);
            expect(s.h).toBeGreaterThanOrEqual(20);
            expect(s.h).toBeLessThanOrEqual(24);
            expect(h.xp).toEqual({ x: s.x, y: s.y, w: s.w - h.ticket.w, h: s.h });
            expect(h.ticket.x + h.ticket.w).toBe(s.x + s.w);
            expect(h.ticket.w).toBeGreaterThanOrEqual(64);
            // terfi çubuğu (SV rozeti 46 + 2 sonrası)
            expect(h.xp.w - 48).toBeGreaterThanOrEqual(L.W * 0.45);
            expect(h.hp.h).toBeGreaterThanOrEqual(18);
            const above = h.hp.y - h.identity.y,
              below = h.identity.y + h.identity.h - (h.hp.y + h.hp.h);
            expect(Math.abs(above - below)).toBeLessThanOrEqual(1);
          } else {
            // F5V birleşik şerit (tablet dikey, dar PC penceresi): toplam can kadar, canın altında
            expect(h.ticket.x + h.ticket.w).toBe(h.hp.x + h.hp.w);
            expect(h.xp.x).toBe(h.hp.x);
            // terfi çubuğu (SV rozeti 46 + 4 sonrası) en dar telefonda da "TERFİ" sığacak kadar
            expect(h.xp.w - 50).toBeGreaterThanOrEqual(34);
            expect(L.profile === 'PHONE' && c[3] === 'touch').toBe(false);
          }
          expect(v.band).toEqual({ x: 0, y: 0, w: L.W, h: rowsB + 4 });
          // T20 (Cenk 2026-12-17 "boss canı hud kısmında son sırada olmalı"): boss yuvası çip satırının yeri, çip
          // varken onların altı; 1. satır ve şerit hiç kaymaz
          expect(v.boss.y).toBe(rowsB + 4);
          expect(bandStack(h, { bossOn: true, chipsOn: true }).bossY).toBe(h.chips.y + h.chips.h + 4);
          expect(h.chips.y).toBe(rowsB + 4);
          expect(v.chipShift).toBe(v.boss.h + 4);
          expect(h.chips.h).toBe(v.boss.h);
          expect(v.boss.x).toBe(L.edge.l);
          expect(v.boss.w).toBe(L.W - L.edge.l - L.edge.r);
          expect(h.chips.w).toBe(v.boss.w);
          expect(v.bossInline).toBe(true);
          expect(v.bossFont).toBe(Math.round(13 * (big ? BIG_K : 1)));
          // ulti: sol alt köşe, güvenli alanın 16 içinde
          expect(h.ulti.cx - h.ulti.d / 2).toBeCloseTo(L.safe.l + 16, 0);
          if (c[3] === 'touch') expect(h.ulti.cy + h.ulti.d / 2).toBeCloseTo(L.H - L.safe.b - 16, 0);
        } else {
          // yatay/PC: köşe kümeleri, boss üst orta, çipler sol sütunda boss'un altında
          expect(v.band).toBeNull();
          expect(v.chipShift).toBe(0);
          expect(h.pause.y).toBe(L.edge.t);
          expect(v.boss.w).toBeGreaterThanOrEqual(Math.min(BOSS_MIN_W, L.W - L.edge.l - L.edge.r));
          expect(v.boss.x).toBeLessThan(L.W / 2);
          expect(v.boss.x + v.boss.w).toBeGreaterThan(L.W / 2);
          if (v.short) {
            // F5L kısa pencere: kimlik tek satır (ad/unvan yok), çip sütunu kimliğin sağında, boss onların sağında
            expect(v.title).toBeNull();
            expect(v.nameY).toBeNull();
            expect(h.identity.y + h.identity.h).toBeLessThanOrEqual(L.H * 0.25);
            if (h.chips.y === L.edge.t) {
              expect(h.chips.x).toBeGreaterThanOrEqual(h.identity.x + h.identity.w);
              expect(v.boss.x).toBeGreaterThanOrEqual(h.chips.x + h.chips.w);
            } else expect(v.boss.y + v.boss.h).toBeLessThanOrEqual(h.chips.y);
          } else {
            expect(v.boss.y + v.boss.h).toBeLessThanOrEqual(h.chips.y);
            // F5L: ad, unvan, can, terfi ayrı satırlar (unvan adın satırına girmez)
            expect(v.title).not.toBeNull();
            expect(v.nameY! + 10).toBeLessThanOrEqual(v.title!.y);
            expect(v.title!.y + v.title!.h).toBeLessThanOrEqual(h.hp.y);
            expect(h.hp.y + h.hp.h).toBeLessThanOrEqual(h.xp.y);
          }
          // F6I sağ küme: bilet | saat | mola ayrı hücreler, eşit aralık (RIGHT_GAP), eşit yükseklik; bilet ve mola aynı
          // genişlikte (simetrik); Esc molanın hücresinde alt satır
          expect(h.clock.x - (h.ticket.x + h.ticket.w)).toBe(RIGHT_GAP);
          expect(h.pause.x - (h.clock.x + h.clock.w)).toBe(RIGHT_GAP);
          expect(h.ticket.w).toBe(h.pause.w);
          expect(h.ticket.h).toBe(h.clock.h);
          expect(h.ticket.y).toBe(h.clock.y);
          expect(h.pause.y).toBe(h.clock.y);
          if (h.esc) {
            expect(h.pause.h + h.esc.h + 2).toBe(h.clock.h);
            expect(h.esc.x).toBeGreaterThanOrEqual(h.pause.x);
            expect(h.esc.x + h.esc.w).toBeLessThanOrEqual(h.pause.x + h.pause.w);
            expect(h.esc.y).toBeGreaterThanOrEqual(h.pause.y + h.pause.h);
          } else expect(h.pause.h).toBe(h.clock.h);
          // bildirim şeridi: PC ~520, ortalı
          expect(v.lane.w).toBeLessThanOrEqual(LANE_W);
          expect(Math.abs(v.lane.x + v.lane.w / 2 - L.W / 2)).toBeLessThanOrEqual(1);
          expect(h.hp.w).toBeGreaterThanOrEqual(96);
          expect(v.bossFont).toBe(Math.round(16 * (big ? BIG_K : 1)));
          // ulti sol alt (farede altında E + ad sığar)
          expect(v.side.y + v.side.h).toBeLessThanOrEqual(L.H - L.edge.b);
          expect(v.side.y + v.side.h).toBeGreaterThanOrEqual(L.H - L.edge.b - 2);
        }
      });
    }
  it('Büyük yazıda boss ve çip satırı büyür, alttakiler aşağı kayar (taşmadan)', () => {
    const a = lay([402, 874, 3, 'touch', 59, 34], true, false).hud,
      b = lay([402, 874, 3, 'touch', 59, 34], true, true).hud;
    expect(b.v2!.boss.h).toBeGreaterThan(a.v2!.boss.h);
    expect(b.chips.h).toBeGreaterThan(a.chips.h);
    expect(b.v2!.chipShift).toBeGreaterThan(a.v2!.chipShift);
  });
  it('F5L kısa geniş PC penceresi (2000×400): HUD tek satır, ≤ %25; şerit 520', () => {
    const L = lay([2000, 400, 1, 'mouse', 0, 0], true),
      h = L.hud,
      v = h.v2!;
    expect(v.short).toBe(true);
    const band = Math.max(
      h.identity.y + h.identity.h,
      h.clock.y + h.clock.h,
      h.chips.y + 3 * (h.chips.h + 4) - 4,
    );
    expect(band).toBeLessThanOrEqual(L.H * 0.25);
    expect(v.lane.w).toBe(LANE_W);
    expect(h.chips.y).toBe(L.edge.t);
    // CSS px'te ~520 (1920×1080 ölçek 2: 272 mantıksal = 544 CSS)
    for (const [W, H] of [
      [1366, 768],
      [1920, 1080],
      [1280, 600],
    ]) {
      const P = lay([W, H, 1, 'mouse', 0, 0], true);
      expect(P.hud.v2!.lane.w * P.s).toBeGreaterThanOrEqual(500);
      expect(P.hud.v2!.lane.w).toBeLessThanOrEqual(LANE_W);
    }
  });
  // F5P (Cenk 2026-12-09 PC: "avatar ve kartı küçük; sağındaki kutucuklarla yüksekliği küçük olmamalı; ulti solda
  // kocaman olmamalı")
  it('F5P PC kimlik kartı: avatar 64–80, kart ≥ sağ küme, üst kenarlar hizalı; kısa pencere tek satır', () => {
    for (const c of [
      [1366, 768, 1, 'mouse', 0, 0],
      [1920, 1080, 1, 'mouse', 0, 0],
      [1440, 900, 2, 'mouse', 0, 0],
      [2560, 1440, 1, 'mouse', 0, 0],
      [1280, 600, 1, 'mouse', 0, 0],
      [960, 540, 1, 'mouse', 0, 0],
    ] as Case[]) {
      const h = lay(c, true).hud,
        v = h.v2!;
      expect(v.short).toBe(false);
      expect(h.portrait.w).toBe(ID_AVATAR);
      expect(h.portrait.w).toBeGreaterThanOrEqual(64);
      expect(h.portrait.w).toBeLessThanOrEqual(80);
      expect(h.identity.h).toBeGreaterThanOrEqual(h.clock.h - 4);
      expect(h.identity.h).toBeGreaterThanOrEqual(2 * 24 + 4); // ilk iki çip kadar
      expect(h.identity.y).toBe(h.clock.y);
      expect(h.ticket.y).toBe(h.clock.y);
      if (v.bossRow === 'top') expect(v.boss.y).toBe(h.identity.y);
      // ad, unvan, can, terfi satırları ayrı ve kartın içinde
      expect(v.title!.y).toBeGreaterThanOrEqual(v.nameY! + 8);
      expect(h.hp.y).toBeGreaterThanOrEqual(v.title!.y + v.title!.h);
      expect(h.xp.y).toBeGreaterThanOrEqual(h.hp.y + h.hp.h + 4);
      expect(h.xp.y + h.xp.h).toBeLessThanOrEqual(h.identity.y + h.identity.h - 4);
    }
    const s = lay([2000, 400, 1, 'mouse', 0, 0], true).hud;
    expect(s.v2!.short).toBe(true);
    expect(s.identity.h).toBe(48);
  });
  it('F5P ulti: PC farede Ø52–60, telefon Ø60–64, dokunma ≥ 48, sol alt köşe güvenli alanda; E + ad orantılı', () => {
    for (const c of [
      [1366, 768, 1, 'mouse', 0, 0],
      [1920, 1080, 1, 'mouse', 0, 0],
      [960, 540, 1, 'mouse', 0, 0],
      [2000, 400, 1, 'mouse', 0, 0],
    ] as Case[]) {
      const L = lay(c, true),
        u = L.hud.ulti,
        v = L.hud.v2!;
      expect(u.d).toBeGreaterThanOrEqual(52);
      expect(u.d).toBeLessThanOrEqual(60);
      expect(u.hit).toBeGreaterThanOrEqual(48);
      expect(u.cx - u.d / 2).toBeGreaterThanOrEqual(L.safe.l);
      expect(u.cx).toBeLessThan(L.W / 4);
      expect(v.side.y + v.side.h).toBeLessThanOrEqual(L.H - L.safe.b);
      if (u.key) expect(ultiLabel(u.d).cap).toBeLessThan(ultiLabel(80).cap);
    }
    for (const c of [
      [402, 874, 3, 'touch', 59, 34],
      [402, 874, 3, 'touch', 0, 0],
      [375, 667, 2, 'touch', 20, 0],
    ] as Case[]) {
      const L = lay(c, true),
        u = L.hud.ulti;
      expect(u.d).toBeGreaterThanOrEqual(60);
      expect(u.d).toBeLessThanOrEqual(64);
      expect(u.hit).toBeGreaterThanOrEqual(48);
      expect(u.cy + u.d / 2).toBeLessThanOrEqual(L.H - L.safe.b);
    }
  });
  it('F5L üst pay: Safari (çentiksiz) 6, PWA (ada) güvenli alan + 4; PC değişmez', () => {
    expect(lay([402, 874, 3, 'touch', 0, 0], true).edge.t).toBe(6);
    expect(lay([402, 874, 3, 'touch', 59, 34], true).edge.t).toBe(63);
    const pc = lay([960, 540, 1, 'mouse', 0, 0], true);
    expect(pc.edge.t).toBe(pc.edge.l);
  });
  it('dikey telefonda boss çubuğu kimliğin altında tam genişlik, PC ve yatayda üst satırda', () => {
    expect(lay([402, 874, 3, 'touch', 59, 34], true).hud.v2!.bossRow).toBe('below');
    expect(lay([960, 540, 1, 'mouse', 0, 0], true).hud.v2!.bossRow).toBe('top');
    expect(lay([1366, 768, 1, 'mouse', 0, 0], true).hud.v2!.bossRow).toBe('top');
  });
});
