import { describe, expect, it } from 'vitest';
import { BIG_K } from './hud-v2';
import { computeLayout, overlaps, type InputMode, type Layout, type Rect } from './layout';
import { NOTICE_PAD, NOTICE_PLAYER_GAP } from './notice-strip';
import {
  BAND_MAX,
  BAND_MAX_ROW,
  BAND_MAX_STAT,
  CHIP_GAP,
  NOTICE_BAND_MAX,
  ROW_NAME_MAX,
  flowColumn,
  flowRow,
  inPad,
  PAD,
  padPlace,
  playZones,
} from './play-zones';
import { ultiPlace } from './ulti-place';

/**
 * F5J bölge haritası (Cenk 2026-12-09: "Köprü Günü kutusu mobilde aşağıda; HUD ne nerede duracak, ekranın ortasına
 * düşmemeli"). 4 ekran × Büyük yazı × boss × lanet çipi: üst bant öğeleri çakışmaz, bant sınırını aşmaz, orta alanda
 * kutu yok, alt %30 boş.
 */
type Case = [w: number, h: number, dpr: number, input: InputMode, top: number, bottom: number];
const CASES: Case[] = [
  [402, 874, 3, 'touch', 59, 34],
  [375, 667, 2, 'touch', 0, 0],
  [960, 540, 1, 'mouse', 0, 0],
  [1366, 768, 1, 'mouse', 0, 0],
];
const lay = ([w, h, dpr, input, t, b]: Case, big: boolean) =>
  computeLayout({ cssW: w, cssH: h, dpr, input, safe: { t, b, l: 0, r: 0 }, hud2: true, big });

/**
 * Ölçülmüş çip genişlikleri (Rubik 13 kalın, UIScene.effectBadges): dikeyde iç boşluk + işaret + ad (ad ölçüsü
 * "Açık Kamera Politikası" 148, "Köprü Günü" 78, "Islak paça" 67; `ROW_NAME_MAX`'ta kesilir), yatayda ad + etki.
 */
const chipsOf = (L: Layout, curse: boolean, big: boolean) => {
  const k = big ? BIG_K : 1,
    row = L.hud.v2!.chipMode === 'row',
    w = row
      ? [148, 78, 67].map((n) => 30 + Math.min(ROW_NAME_MAX, Math.round(n * k)))
      : [262, 255, 217].map((x) => Math.round(x * k));
  return curse ? w : w.slice(1);
};
const moreW = (n: number) => 57 + (n > 9 ? 8 : 0);
/** iki satırlık bildirim kartı (başlık + 2 satır, taban punto; Büyük yazıda ×1,25) */
const noticeH = (big: boolean) => Math.round((2 * NOTICE_PAD.y + 3 * 17 + 1) * (big ? BIG_K : 1));

const bottom = (r: Rect) => r.y + r.h;

describe('çip akışı', () => {
  it('satır: sığan çipler yan yana, sığmayan alt satıra sarar (F6I: "+N" yok, iki satır)', () => {
    const row = { x: 12, y: 96, w: 300, h: 23 };
    const all = flowRow(row, [100, 100, 90], moreW);
    expect(all.rects.map((r) => r.x)).toEqual([12, 12 + 100 + CHIP_GAP, 12 + 2 * (100 + CHIP_GAP)]);
    expect(all.more).toBe(0);
    expect(all.lines).toBe(1);
    const wrap = flowRow(row, [110, 110, 90], moreW);
    expect(wrap.rects.length).toBe(3);
    expect(wrap.more).toBe(0);
    expect(wrap.lines).toBe(2);
    expect(wrap.rects[2]).toEqual({ x: 12, y: 96 + 23 + CHIP_GAP, w: 90, h: 23 });
    // iki satıra da sığmayan (pratikte yok) son satırda "+N"
    const cut = flowRow(row, [140, 140, 140, 140, 140], moreW);
    expect(cut.lines).toBe(2);
    expect(cut.more).toBeGreaterThan(0);
    expect(cut.rects.length + cut.more).toBe(5);
    expect(bottom(cut.moreRect!)).toBe(96 + 2 * 23 + CHIP_GAP);
    expect(cut.moreRect!.x + cut.moreRect!.w).toBeLessThanOrEqual(row.x + row.w);
    // tek çip satırdan genişse satıra kırpılır (ad UIScene'de "…")
    expect(flowRow(row, [999], moreW).rects[0].w).toBe(300);
    expect(flowRow(row, [], moreW)).toEqual({ rects: [], more: 0, moreRect: null, lines: 0 });
  });
  it('sütun: hepsi alt alta, "+N" yok (F6I)', () => {
    const col = { x: 12, y: 100, w: 300, h: 24 };
    const f = flowColumn(col, [1, 2, 3, 4, 5, 6], 21);
    expect(f.rects.length).toBe(6);
    expect(f.more).toBe(0);
    expect(f.moreRect).toBeNull();
    expect(f.rects[5].y).toBe(100 + 5 * (21 + CHIP_GAP));
  });
});

describe('bölge haritası (F5J)', () => {
  for (const c of CASES)
    for (const big of [false, true])
      for (const curse of [false, true]) {
        const tag = `${c[0]}×${c[1]}${c[4] ? ' çentik' : ''}${big ? ' büyük' : ''}${curse ? ' lanet' : ''}`;
        it(tag, () => {
          const L = lay(c, big),
            h = L.hud,
            v = h.v2!,
            ws = chipsOf(L, curse, big),
            z = playZones({
              W: L.W,
              H: L.H,
              hud: h,
              safe: L.safe,
              chipW: ws,
              chipH: v.chipMode === 'row' ? h.chips.h : Math.round(12 * (big ? BIG_K : 1) + 9),
              moreW,
              noticeH: noticeH(big),
              playerY: L.H / 2,
            })!;
          // dikey telefonda durum satırı, PC'de sol sütun
          expect(v.chipMode).toBe(L.W > L.H ? 'column' : 'row');
          // Köprü Günü (gündem) çipi görünür; dikeyde kimliğin hemen altında (canın altı)
          const gi = curse ? 1 : 0,
            g = z.chips.rects[gi];
          expect(g, 'gündem çipi gösterilir').toBeTruthy();
          // F5L: dikeyde 1. satırın hemen altında (F6I: boss çubuğu dünyada, satır kaymaz); F6O telefonda 2. satırın
          // (SV + terfi + bilet şeridi) altında
          if (v.chipMode === 'row') expect(g.y).toBe(bottom(v.stat ?? h.identity) + 4);
          // üst bant: öğeler çakışmaz, ekranın içinde, çentiğin altında
          for (const [n, r] of z.top) {
            expect(r.x, `${n} sol`).toBeGreaterThanOrEqual(0);
            expect(r.x + r.w, `${n} sağ`).toBeLessThanOrEqual(L.W);
            expect(r.y, `${n} çentik`).toBeGreaterThanOrEqual(L.safe.t);
          }
          for (let a = 0; a < z.top.length; a++)
            for (let b = a + 1; b < z.top.length; b++)
              expect(overlaps(z.top[a][1], z.top[b][1]), `${z.top[a][0]} × ${z.top[b][0]}`).toBe(false);
          // kalıcı bant güvenli alanın %25'ini aşmaz; bildirim (geçici) dikeyde %36'yı
          expect(z.band, 'bant sınırı').toBeLessThanOrEqual(z.bandMax);
          const row = v.chipMode === 'row';
          expect(z.bandMax).toBe(
            Math.floor(
              L.safe.t +
                (v.stat ? BAND_MAX_STAT : row ? BAND_MAX_ROW : BAND_MAX) * (L.H - L.safe.t - L.safe.b),
            ),
          );
          expect(bottom(z.notice!), 'bildirim üst bantta').toBeLessThanOrEqual(L.H * NOTICE_BAND_MAX);
          expect(bottom(z.notice!), 'bildirim oyuncuya uzak').toBeLessThanOrEqual(
            L.H / 2 - NOTICE_PLAYER_GAP,
          );
          // orta alan: hiçbir HUD kutusu/kartı girmez; oyuncu orta alanda
          for (const [n, r] of z.top) expect(overlaps(r, z.mid), `${n} orta alana girer`).toBe(false);
          expect(z.mid.y).toBeLessThan(L.H / 2 - 80);
          expect(bottom(z.mid)).toBe(v.thumb.y);
          // alt %30 boş: üst bant başparmak bölgesine girmez; F5L ulti sol alt köşede (Cenk kararı, istisna)
          for (const [n, r] of z.top) expect(bottom(r), `${n} alt %30`).toBeLessThanOrEqual(z.thumb.y);
          const u = ultiPlace(L, 'L');
          expect(u.cy).toBeGreaterThan(z.thumb.y);
          expect(u.cy + u.hit / 2).toBeLessThanOrEqual(L.H);
          expect(z.thumb.y).toBe(Math.floor(L.H * 0.7));
        });
      }
});

describe('F5S görünür joystick tabanı (padPlace)', () => {
  const TOUCH: Case[] = [
    [402, 874, 3, 'touch', 59, 34],
    [402, 874, 3, 'touch', 0, 0],
    [375, 667, 2, 'touch', 0, 0],
    [320, 568, 2, 'touch', 20, 0],
    [820, 1180, 2, 'touch', 24, 20],
  ];
  it('ulti karşı alt köşede, güvenli alanda, başparmak bölgesinde; ulti ve üst bantla çakışmaz', () => {
    for (const c of TOUCH)
      for (const side of ['L', 'R'] as const) {
        const L = lay(c, false),
          tag = `${c.join('×')} ulti ${side}`,
          p = padPlace(L.W, L.H, L.safe, side),
          u = ultiPlace(L, side),
          uz: Rect = { x: u.cx - u.hit / 2, y: u.cy - u.hit / 2, w: u.hit, h: u.hit };
        expect(p.r * 2, tag).toBe(PAD.d);
        expect(PAD.d % PAD.art, 'tam sayı sanat pikseli').toBe(0);
        expect(p.rect.x, tag).toBeGreaterThanOrEqual(L.safe.l + PAD.inset);
        expect(p.rect.x + p.rect.w, tag).toBeLessThanOrEqual(L.W - L.safe.r - PAD.inset);
        expect(p.rect.y + p.rect.h, tag).toBeLessThanOrEqual(L.H - L.safe.b - PAD.inset);
        expect(p.rect.y, tag).toBeGreaterThanOrEqual(L.hud.v2!.thumb.y);
        expect(side === 'L' ? p.cx > L.W / 2 : p.cx < L.W / 2, tag).toBe(true);
        expect(overlaps(p.rect, uz), `${tag}: ulti`).toBe(false);
        expect(overlaps(p.zone, uz), `${tag}: bölge ulti'ye taşmaz`).toBe(false);
        for (const r of [L.hud.identity, L.hud.clock, L.hud.pause, L.hud.ticket])
          expect(overlaps(p.rect, r), tag).toBe(false);
        // bölge: taban + ekran köşesi; tabanın merkezi ve köşe içeride, ekran ortası dışarıda
        expect(inPad(p, p.cx, p.cy) && inPad(p, side === 'L' ? L.W - 1 : 1, L.H - 1), tag).toBe(true);
        expect(inPad(p, L.W / 2, L.H / 2), tag).toBe(false);
      }
  });
});
