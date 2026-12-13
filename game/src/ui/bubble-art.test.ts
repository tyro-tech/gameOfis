import { describe, expect, it } from 'vitest';
import { computeLayout, type InputMode } from './layout';
import {
  BOSS_SHORT,
  BUBBLE_CAP,
  MIN_PX_CSS,
  OUTLINE,
  admitBubble,
  artBase,
  artPx,
  bubbleBox,
  bubbleTone,
  clampBox,
  fitArt,
  noLigature,
  paintBubble,
  paintPlate,
  plateBox,
  plateName,
  popOffset,
  revealCount,
  speakerScreen,
  tagWidth,
} from './bubble-art';
import type { BubbleStyle } from '../scenes/GameScene';
import { snapDev, snapScroll, stepUp } from '../systems/pixel-cam';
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

describe('bubble-art: sanat pikseli (FB6 tabanı, FB7 bir basamak iri)', () => {
  it.each(DEVICES)(
    '%s: sanat pikseli tam cihaz pikseli, okunurluk tabanı ≥ 4/3 CSS px, dünya pikselinden bir basamak iri',
    (_n, w, h, dpr, inp) => {
      const z = zoomOf(w, h, dpr, inp),
        base = artBase(z, dpr),
        u = artPx(z, dpr);
      expect(Number.isInteger(u)).toBe(true);
      expect(u / dpr).toBeGreaterThanOrEqual(MIN_PX_CSS - 1e-6);
      // FB6 tabanı: dünya pikseli zaten okunurluk tabanının üstündeyse taban = dünya pikseli
      if (Math.round(z) / dpr >= MIN_PX_CSS) expect(base).toBe(Math.round(z));
      // FB7: bir tık = bir sonraki tam sayı adım (en az +1 cihaz px, en çok %50)
      expect(u).toBe(stepUp(base));
      expect(u).toBeGreaterThan(base);
      expect(u / base).toBeLessThanOrEqual(1.5);
      expect(artPx(z, dpr, true)).toBe(u + 1); // büyük yazı
    },
  );

  it('telefonda (402, DPR 3) yazı pikseli 4 → 5 cihaz px: Pixelify em 10,67 → 13,33 CSS px (%25)', () => {
    const z = zoomOf(402, 874, 3, 'touch');
    expect(artBase(z, 3)).toBe(4);
    const u = artPx(z, 3);
    expect(u).toBe(5);
    expect((8 * u) / 3).toBeCloseTo(13.33, 1);
  });

  it('bozuk girdi tabana düşer', () => {
    expect(artBase(NaN, NaN)).toBe(2); // dpr 1 → taban 2
    expect(artPx(NaN, NaN)).toBe(3);
    expect(artPx(0, 1)).toBe(3);
  });

  it('fitArt: sığan balon küçülmez; taşan balon tabana kadar küçülür, u ızgarasında kalır', () => {
    const tone = bubbleTone('enemy', 0);
    expect(fitArt(tone, 500, 6, 1100, 4)).toBe(6);
    // 6'da 1100'e sığmayan yazı (genişlik u ile orantılı) küçülür
    const v = fitArt(tone, 1100, 6, 1100, 4);
    expect(v).toBeLessThan(6);
    expect(bubbleBox(tone, (1100 * v) / 6, v).w).toBeLessThanOrEqual(1100);
    // tabanın altına inmez (kenetleme yine çalışır)
    expect(fitArt(tone, 5000, 6, 1100, 4)).toBe(4);
    expect(fitArt(tone, 5000, 6, 1100, 0)).toBe(1);
  });
});

describe('bubble-art: balon güvenli alanda kalır (FB7 regresyon: Büyük yazıda kenardan kesilme)', () => {
  it('clampBox: sığan kutu her konumda [left, right] içinde, tam cihaz pikselinde; içerideyse yeri aynen izler', () => {
    for (const u of [2, 3, 4, 5, 6, 7])
      for (const left of [0, 7, 24, 61])
        for (const right of [400, 1117, 1170])
          for (const w of [3 * u, 300, 700, right - left - u])
            for (const x of [-500, -1, 0, left - 3, 333.3, right - w + 5, 5000, NaN]) {
              if (w + u > right - left) continue;
              const v = clampBox(x, w, left, right, u);
              expect(v).toBeGreaterThanOrEqual(left);
              expect(v + w).toBeLessThanOrEqual(right);
              expect(Number.isInteger(v)).toBe(true);
              // H2: içerideki balon u'ya yuvarlanmaz (sahibini 1 px adımla izler)
              if (Number.isFinite(x) && x >= Math.ceil(left / u) * u && x <= Math.floor((right - w) / u) * u)
                expect(v).toBe(Math.round(x));
            }
  });

  it.each([
    ['phone390', 390, 844, 3],
    ['se375', 375, 667, 2],
    ['phone402', 402, 874, 3],
  ] as const)(
    '%s + Büyük yazı: en uzun satırlar bile ekranın içinde (fitArt + clampBox)',
    (_n, cw, ch, dpr) => {
      const z = zoomOf(cw, ch, dpr, 'touch'),
        u0 = artPx(z, dpr, true),
        uMin = artBase(z, dpr),
        W = cw * dpr,
        left = 2 * u0,
        right = Math.floor(W / u0) * u0 - 2 * u0;
      for (const kind of ['hero', 'enemy', 'boss', 'npc'] as BubbleStyle[]) {
        const tone = bubbleTone(kind, 0x2fd0ff);
        // yazı genişliği u0'da: 10–70 harf (Pixelify ~6 sanat pikseli / harf)
        for (const chars of [10, 28, 40, 56, 70]) {
          const textW = chars * 6 * u0,
            u = fitArt(tone, textW, u0, right - left - u0, uMin),
            { w } = bubbleBox(tone, (textW * u) / u0, u);
          if (w > right - left) {
            // tabanda bile sığmayan satır: tabanda, sola dayalı (bugünkü verilerde olmamalı; 70 harf)
            expect(u).toBe(uMin);
            continue;
          }
          for (const X of [0, W / 2, W]) {
            const x = clampBox(X - w / 2, w, left, right, u);
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x + w).toBeLessThanOrEqual(W);
            expect(x).toBeGreaterThanOrEqual(left);
            expect(x + w).toBeLessThanOrEqual(right);
          }
        }
      }
    },
  );
});

describe('bubble-art: balon çizimi', () => {
  const u = 4;
  it('kutu u ızgarasında, çerçeve #15171c, kuyruk kutunun altında', () => {
    for (const kind of ['hero', 'enemy', 'boss', 'npc'] as BubbleStyle[]) {
      const tone = bubbleTone(kind, 0x2fd0ff),
        B = bubbleBox(tone, 437, u);
      for (const n of [B.w, B.h, B.textX, B.baseY]) expect(n % u).toBe(0);
      expect(B.w).toBeGreaterThanOrEqual(437 + 4 * u);
      const cells = paintBubble(tone, B.w, B.h, u, 40);
      for (const c of cells) for (const n of [c.x, c.y, c.w, c.h]) expect(Math.abs(n % u)).toBe(0);
      expect(cells.some((c) => c.c === OUTLINE && c.y >= B.h)).toBe(true); // kuyruk ucu
      expect(paintBubble(tone, B.w, B.h, u, null).every((c) => c.y <= B.h)).toBe(true); // kuyruksuz
    }
  });

  it('konuşana göre aksan: kahraman şeridi, boss halkası, düşman soluk', () => {
    expect(bubbleTone('hero', 0xff7aa8).strip).toBe(0xff7aa8);
    expect(bubbleTone('boss', 0x2fd0ff).ring).toBe(0x2fd0ff);
    expect(bubbleTone('enemy', 0).strip).toBeUndefined();
    expect(bubbleTone('enemy', 0).ink).not.toBe(bubbleTone('hero', 0).ink);
  });

  it('balon telefonda 12 u yüksek (16 CSS px; eskiden 17)', () => {
    const B = bubbleBox(bubbleTone('hero', 0), 300, 4);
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
  it('toplam 2 (F5K): boss + düşman doluyken yeni düşman eski düşmanın yerine geçer', () => {
    const r = admitBubble(mk('boss', 'enemy'), 'enemy');
    expect(r.ok).toBe(true);
    expect(r.keep.map((b) => b.style)).toEqual(['boss']);
  });
  it('boss + kahraman doluyken düşman ve NPC açılmaz, boss NPC’yi düşürür', () => {
    expect(admitBubble(mk('boss', 'hero'), 'enemy').ok).toBe(false);
    expect(admitBubble(mk('boss', 'hero'), 'npc').ok).toBe(false);
    const r = admitBubble(mk('hero', 'npc'), 'boss');
    expect(r.ok).toBe(true);
    expect(r.keep.map((b) => b.style)).toEqual(['hero']);
    expect(BUBBLE_CAP.total).toBe(2);
  });
});

describe('bubble-art: boss plakası', () => {
  // ≤ 11 harf: KİLİTÇİOĞLU (Cenk 2026-12-13) 11 harf ama dar harfli (İ, L, T); Rubik 800'de PERFORMANS'tan dar
  it('her boss için kısa ad (≤ 11 harf); Fazla Mesai özel adı olduğu gibi', () => {
    const bosses = Object.entries(ED as unknown as Record<string, { boss?: number; name?: string }>).filter(
      ([, v]) => v.boss,
    );
    expect(bosses.length).toBeGreaterThan(0);
    for (const [id, v] of bosses) {
      expect(BOSS_SHORT[id], id).toBeTruthy();
      expect(BOSS_SHORT[id].length).toBeLessThanOrEqual(11);
      expect(plateName(id, v.name, v.name)).toBe(BOSS_SHORT[id]);
    }
    expect(plateName('bedo', 'BEDO AI', 'BEDO AI')).toBe('BEDO AI');
    expect(plateName('gm', 'Kurul Üyesi', 'CEO')).toBe('Kurul Üyesi');
  });

  it("plaka sprite'ın üstünde, iç yerleşimi u ızgarasında; rozet sağa iliştirilir, plaka yerinden oynamaz", () => {
    const u = 4,
      base = { cx: 600, top: 1200, sprW: 212, nameW: 112, u, minY: 300, tagW: 0 },
      P = plateBox(base),
      T = plateBox({ ...base, tagW: tagWidth(150, u) });
    expect(P.y + P.h).toBeLessThanOrEqual(1200 - 2 * u);
    for (const n of [P.x, P.y]) expect(Number.isInteger(n)).toBe(true);
    for (const n of [P.w, P.h, P.barX - P.x, P.barY - P.y, P.barW, P.nameX - P.x]) expect(n % u).toBe(0);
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

describe('bubble-art: balon yürürken sahibine kilitli (H2, Cenk 2026-12-08: "baloncuklar titremesin")', () => {
  // GameScene: sprite snapDev(x) ile çizilir, kamera onu izler (startFollow lerp 1) ve devicePixelCamera kaydırmayı
  // snapScroll ile 1/zoom ızgarasına oturtur; worldView.x = scroll + genişlik/2 − genişlik/(2·zoom)
  const walk = (z: number, W: number, v: number, x0: number) => {
    const ox = W / 2,
      out: { now: number; old: number }[] = [];
    let x = x0;
    for (let f = 0; f < 240; f++) {
      x += v / 60;
      const sx = snapScroll(snapDev(x, z) - ox, ox, z),
        wv = sx + W / 2 - W / (2 * z);
      out.push({ now: speakerScreen(x, wv, z), old: Math.round((Math.round(x) - wv) * z) });
    }
    return out;
  };
  it.each([3, 4, 5, 7])('zoom %i: kahramanın ekran noktası her karede aynı (alt-piksel hızlarda da)', (z) => {
    for (const v of [11.3, 23.7, 41, 63.9])
      for (const x0 of [0, 100.37, 1234.5]) {
        const r = walk(z, 1206, v, x0);
        expect(new Set(r.map((q) => q.now)).size).toBe(1);
        // eski formül (tam dünya birimi): aynı yürüyüşte zıplıyordu (kök neden)
        if (v * 4 > 60) expect(new Set(r.map((q) => q.old)).size).toBeGreaterThan(1);
      }
  });
  it('sola yürürken ve tek genişlikte de sabit; sonlu olmayan girdi dokunulmadan döner', () => {
    expect(new Set(walk(5, 1205, -37.3, 900).map((q) => q.now)).size).toBe(1);
    expect(speakerScreen(NaN, 0, 4)).toBeNaN();
  });
  it('plaka boss ile 1 px adımla kayar, u adımla zıplamaz', () => {
    const u = 5,
      base = { top: 1200, sprW: 212, nameW: 112, u, minY: 300, tagW: 0 },
      xs = [600, 601, 602, 603].map((cx) => plateBox({ ...base, cx }).x);
    expect(xs.map((x) => x - xs[0])).toEqual([0, 1, 2, 3]);
  });
});
