import { describe, expect, it } from 'vitest';
import { computeLayout, type InputMode } from './layout';
import {
  BOSS_SHORT,
  BUBBLE_CAP,
  MIN_PX_CSS,
  OUTLINE,
  admitBubble,
  artPx,
  bubbleBox,
  bubbleTone,
  bubbleVariant,
  noLigature,
  paintBubble,
  paintPlate,
  plateBox,
  plateName,
  popOffset,
  revealCount,
  tagWidth,
} from './bubble-art';
import type { BubbleStyle } from '../scenes/GameScene';
import ED from '../data/ed.json';

const NO = { t: 0, b: 0, l: 0, r: 0 };
// FB5/FB6 kabul cihazları
const DEVICES: [string, number, number, number, InputMode][] = [
  ['pc1366', 1366, 768, 1, 'mouse'],
  ['mac1512', 1512, 892, 2, 'mouse'],
  ['pc1920', 1920, 1080, 1, 'mouse'],
  ['pc2560', 2560, 1440, 1, 'mouse'],
  ['win125', 1536, 864, 1.25, 'mouse'],
  ['phone402', 402, 874, 3, 'touch'],
  ['se375', 375, 667, 2, 'touch'],
];
const zoomOf = (w: number, h: number, dpr: number, input: InputMode) =>
  computeLayout({ cssW: w, cssH: h, dpr, safe: NO, input }).world.zoom;

describe('bubble-art: yazı pikseli = sprite pikseli (FB6)', () => {
  it.each(DEVICES)(
    '%s: sanat pikseli tam cihaz pikseli, okunurluk tabanı ≥ 4/3 CSS px',
    (_n, w, h, dpr, inp) => {
      const z = zoomOf(w, h, dpr, inp),
        u = artPx(z, dpr);
      expect(Number.isInteger(u)).toBe(true);
      expect(u / dpr).toBeGreaterThanOrEqual(MIN_PX_CSS - 1e-6);
      // dünya pikseli zaten tabanın üstündeyse yazı pikseli dünya pikseliyle aynı (balon karaktere göre her cihazda eş)
      if (Math.round(z) / dpr >= MIN_PX_CSS) expect(u).toBe(Math.round(z));
      expect(artPx(z, dpr, true)).toBe(u + 1); // büyük yazı
    },
  );

  it('telefonda yazı eskisinden küçük: Pixelify 8 piksellik em 10,67 CSS px (eskiden Rubik 600 12 px)', () => {
    const u = artPx(zoomOf(402, 874, 3, 'touch'), 3);
    expect(u).toBe(4);
    expect((8 * u) / 3).toBeCloseTo(10.67, 1);
  });

  it('bozuk girdi 1 piksele düşer', () => {
    expect(artPx(NaN, NaN)).toBe(2); // dpr 1 → taban 2
    expect(artPx(0, 1)).toBe(2);
  });

  it('seçici: ?bubble=A|B|C, yoksa A', () => {
    expect(bubbleVariant('?test&bubble=b')).toBe('B');
    expect(bubbleVariant('?bubble=C')).toBe('C');
    expect(bubbleVariant('?bubble=Z')).toBe('A');
    expect(bubbleVariant('')).toBe('A');
  });
});

describe('bubble-art: balon çizimi', () => {
  const u = 4;
  it.each(['A', 'B', 'C'] as const)(
    '%s: kutu u ızgarasında, çerçeve #15171c, kuyruk kutunun altında',
    (v) => {
      for (const kind of ['hero', 'enemy', 'boss', 'npc'] as BubbleStyle[]) {
        const tone = bubbleTone(v, kind, 0x2fd0ff),
          B = bubbleBox(v, tone, 437, u);
        for (const n of [B.w, B.h, B.textX, B.baseY]) expect(n % u).toBe(0);
        expect(B.w).toBeGreaterThanOrEqual(437 + 4 * u);
        const cells = paintBubble(v, tone, B.w, B.h, u, 40);
        for (const c of cells) for (const n of [c.x, c.y, c.w, c.h]) expect(Math.abs(n % u)).toBe(0);
        expect(cells.some((c) => c.c === OUTLINE && c.y >= B.h)).toBe(true); // kuyruk ucu
        expect(paintBubble(v, tone, B.w, B.h, u, null).every((c) => c.y <= B.h)).toBe(true); // kuyruksuz
      }
    },
  );

  it('konuşana göre aksan: kahraman şeridi, boss halkası, düşman soluk', () => {
    expect(bubbleTone('A', 'hero', 0xff7aa8).strip).toBe(0xff7aa8);
    expect(bubbleTone('A', 'boss', 0x2fd0ff).ring).toBe(0x2fd0ff);
    expect(bubbleTone('A', 'enemy', 0).strip).toBeUndefined();
    expect(bubbleTone('A', 'enemy', 0).ink).not.toBe(bubbleTone('A', 'hero', 0).ink);
    expect(bubbleTone('C', 'boss', 0x2fd0ff).tape).toBe(true);
  });

  it('balon telefonda 12 u yüksek (16 CSS px; eskiden 17)', () => {
    const B = bubbleBox('A', bubbleTone('A', 'hero', 0), 300, 4);
    expect(B.h / 3).toBeLessThanOrEqual(16);
  });

  it('açılış tam piksel basamakla, hızlı yazım saniyede 70 harf', () => {
    expect([popOffset(0, 4), popOffset(0.07, 4), popOffset(0.2, 4)]).toEqual([8, 4, 0]);
    expect(revealCount(30, 0)).toBe(1);
    expect(revealCount(30, 0.2)).toBe(15);
    expect(revealCount(30, 5)).toBe(30);
  });

  it('fi/fl bitişik harfi kırılır (Pixelify "fikrimdi"yi "Akrimdi" gibi gösteriyordu)', () => {
    expect(noLigature('fikrimdi')).toBe('f‌ikrimdi');
    expect(noLigature('Aslında')).toBe('Aslında');
    expect(noLigature('fırsat flu')).toBe('f‌ırsat f‌lu');
  });
});

describe('bubble-art: az ama seçkin balon', () => {
  const mk = (...s: BubbleStyle[]) => s.map((style, i) => ({ style, i }));
  it('düşman en çok 2; yenisi en eskisini düşürür', () => {
    const r = admitBubble(mk('enemy', 'enemy'), 'enemy');
    expect(r.ok).toBe(true);
    expect(r.keep.map((b) => b.i)).toEqual([1]);
  });
  it('boss balonu varken düşman en çok 1', () => {
    const r = admitBubble(mk('boss', 'enemy'), 'enemy');
    expect(r.keep.map((b) => b.style)).toEqual(['boss']);
    expect(admitBubble(mk('enemy', 'enemy'), 'boss').keep.filter((b) => b.style === 'enemy')).toHaveLength(1);
  });
  it('toplam 3: boss + kahraman + düşman doluyken yeni düşman eski düşmanın yerine geçer', () => {
    const r = admitBubble(mk('boss', 'hero', 'enemy'), 'enemy');
    expect(r.ok).toBe(true);
    expect(r.keep.map((b) => b.style)).toEqual(['boss', 'hero']);
  });
  it('boss + kahraman + NPC doluyken düşman açılmaz, boss NPC’yi düşürür', () => {
    expect(admitBubble(mk('boss', 'hero', 'npc'), 'enemy').ok).toBe(false);
    const r = admitBubble(mk('hero', 'npc', 'enemy'), 'boss');
    expect(r.ok).toBe(true);
    expect(r.keep.map((b) => b.style)).toEqual(['hero', 'npc']);
    expect(BUBBLE_CAP.total).toBe(3);
  });
});

describe('bubble-art: boss plakası', () => {
  it('her boss için kısa ad (≤ 10 harf); Fazla Mesai özel adı olduğu gibi', () => {
    const bosses = Object.entries(ED as unknown as Record<string, { boss?: number; name?: string }>).filter(
      ([, v]) => v.boss,
    );
    expect(bosses.length).toBeGreaterThan(0);
    for (const [id, v] of bosses) {
      expect(BOSS_SHORT[id], id).toBeTruthy();
      expect(BOSS_SHORT[id].length).toBeLessThanOrEqual(10);
      expect(plateName(id, v.name, v.name)).toBe(BOSS_SHORT[id]);
    }
    expect(plateName('bedo', 'AI AJAN BEDO', 'AI AJAN BEDO')).toBe('BEDO');
    expect(plateName('gm', 'Kurul Üyesi', 'GENEL MÜDÜR')).toBe('Kurul Üyesi');
  });

  it("plaka sprite'ın üstünde, u ızgarasında; rozet sağa iliştirilir, plaka yerinden oynamaz", () => {
    const u = 4,
      base = { cx: 600, top: 1200, sprW: 212, nameW: 112, u, minY: 300, tagW: 0 },
      P = plateBox(base),
      T = plateBox({ ...base, tagW: tagWidth(150, u) });
    expect(P.y + P.h).toBeLessThanOrEqual(1200 - 2 * u);
    for (const n of [P.x, P.y, P.w, P.h, P.barX, P.barY, P.barW]) expect(n % u).toBe(0);
    expect(P.tag).toBeNull();
    expect([T.x, T.y, T.w]).toEqual([P.x, P.y, P.w]);
    expect(T.tag!.x).toBe(P.x + P.w - u);
    // HUD sınırı
    expect(plateBox({ ...base, top: 320 }).y).toBe(300);
  });

  it('can çubuğu doluluğu u ızgarasında, ad addan ayrı renk/biçimde rozet', () => {
    const u = 3,
      P = plateBox({ cx: 300, top: 600, sprW: 120, nameW: 60, u, minY: 0, tagW: 0 }),
      half = paintPlate(P, u, 0x2fd0ff, 0.5).find(
        (c) => c.c === 0x2fd0ff && c.y === P.barY && c.h === P.barH,
      )!;
    expect(half.w % u).toBe(0);
    expect(Math.abs(half.w - P.barW / 2)).toBeLessThanOrEqual(u);
  });
});
