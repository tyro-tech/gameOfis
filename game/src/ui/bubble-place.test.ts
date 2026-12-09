import { describe, expect, it } from 'vitest';
import { bubbleBox, bubbleTone, LINE_PITCH, tailH } from './bubble-art';
import {
  BUBBLE_MAX_FRAC,
  KEEP_R,
  placeBubble,
  rectHitsCircle,
  splitTwo,
  type PlaceIn,
  type Rect,
} from './bubble-place';

// görünümler: ad, mantıksal en × boy, k (cihaz px / mantıksal px), sanat pikseli u, üst bant (bildirim şeridi altı)
const VIEWS = [
  ['phone402', 402, 874, 3, 5, 262],
  ['phone375', 375, 667, 2, 3, 230],
  ['pc960', 960, 540, 1, 3, 120],
] as const;

// Pixelify benzeri ölçü: harf başına 5 sanat pikseli (yeter: oranlar doğru)
const meas = (u: number) => (s: string) => s.length * 5 * u;

describe('bubble-place: satır kırma', () => {
  it('sığan satır tek satır; sığmayan iki dengeli satır, metin aynen', () => {
    const m = (s: string) => s.length * 10;
    expect(splitTwo('Kısa laf', m, 200)).toEqual(['Kısa laf']);
    const t = 'Bu övgüler performans görüşmemde yoktu.',
      L = splitTwo(t, m, 250);
    expect(L).toHaveLength(2);
    expect(L.join(' ')).toBe(t);
    expect(Math.max(...L.map(m))).toBeLessThanOrEqual(250);
    // boşluksuz uzun sözcük: kırılmaz (fitArt küçültür)
    expect(splitTwo('Aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', m, 100)).toHaveLength(1);
  });
  it('iki satırlı balon bir satır aralığı (LINE_PITCH u) yüksek, ızgarada', () => {
    const tone = bubbleTone('enemy', 0),
      a = bubbleBox(tone, 300, 5),
      b = bubbleBox(tone, 300, 5, 2);
    expect(b.h - a.h).toBe(LINE_PITCH * 5);
    expect(b.w).toBe(a.w);
  });
});

describe('bubble-place: yerleşim (telefon 402×874, 375×667, PC 960×540)', () => {
  for (const [name, LW, LH, k, u, topL] of VIEWS) {
    const W = LW * k,
      H = LH * k,
      left = 2 * u,
      right = W - 2 * u,
      top = topL * k,
      bottom = H - 2 * u,
      maxBox = Math.floor(W * BUBBLE_MAX_FRAC),
      keep = { x: Math.round(W / 2), y: Math.round(H * 0.55), r: KEEP_R * k },
      tone = bubbleTone('enemy', 0),
      chrome = bubbleBox(tone, 0, u).w;
    const lines = [
      'Kapak sayfası eksik. Memo gelmedi mi?',
      'Bu övgüler performans görüşmemde yoktu.',
      'Dakikan var mı?',
    ];
    const mk = (text: string) => {
      const L = splitTwo(text, meas(u), maxBox - chrome),
        tw = Math.max(...L.map(meas(u)));
      return bubbleBox(tone, tw, u, L.length);
    };

    it(`${name}: balon ekranın %60'ından geniş değil`, () => {
      for (const t of lines) expect(mk(t).w).toBeLessThanOrEqual(maxBox);
    });

    it(`${name}: oyuncu çevresine girmez, güvenli alanda, üst bantla çakışmaz, balonlar binmez`, () => {
      let shown = 0;
      // konuşanlar oyuncunun çevresinde ızgara (oyuncunun üstünde, dibinde, ekran kenarında, üst bandın hemen altı)
      for (let dx = -W / 2 + 10; dx <= W / 2 - 10; dx += Math.round(W / 9))
        for (let dy = -keep.y + top + 60 * k; dy <= H - keep.y - 30 * k; dy += Math.round(H / 11)) {
          const placed: Rect[] = [];
          for (const [j, t] of lines.slice(0, 2).entries()) {
            const B = mk(t),
              X = Math.round(keep.x + dx + j * 40 * k),
              Y = Math.round(keep.y + dy),
              inp: PlaceIn = {
                X,
                yHead: Y - 30 * k,
                yFoot: Y + 15 * k,
                half: 12 * k,
                w: B.w,
                h: B.h,
                th: tailH(u),
                u,
                left,
                right,
                top,
                bottom,
                keep,
                obstacles: placed,
                optional: true,
              };
            const r = placeBubble(inp);
            if (!r) continue;
            shown++;
            const box = { x: r.x, y: r.y, w: B.w, h: B.h };
            expect(rectHitsCircle(box, keep)).toBe(false);
            expect(r.x).toBeGreaterThanOrEqual(left);
            expect(r.x + B.w).toBeLessThanOrEqual(right);
            expect(r.y).toBeGreaterThanOrEqual(top);
            expect(r.y + B.h).toBeLessThanOrEqual(bottom);
            for (const q of placed)
              expect(r.x < q.x + q.w && q.x < r.x + B.w && r.y < q.y + q.h && q.y < r.y + B.h).toBe(false);
            placed.push(box);
          }
        }
      expect(shown).toBeGreaterThan(20);
    });

    it(`${name}: oyuncunun kendi balonu (zorunlu) serbest alanın üstüne çıkar, başının üstüne binmez`, () => {
      const B = mk(lines[1]),
        r = placeBubble({
          X: keep.x,
          yHead: keep.y - 36 * k,
          yFoot: keep.y + 17 * k,
          half: 12 * k,
          w: B.w,
          h: B.h,
          th: tailH(u),
          u,
          left,
          right,
          top,
          bottom,
          keep,
          obstacles: [],
        })!;
      expect(rectHitsCircle({ x: r.x, y: r.y, w: B.w, h: B.h }, keep)).toBe(false);
      expect(r.y + B.h).toBeLessThanOrEqual(keep.y);
      expect(r.y).toBeGreaterThanOrEqual(top);
    });

    it(`${name}: oyuncunun dibindeki düşmanın lafı yana/alta kayar; yer yoksa gösterilmez`, () => {
      const B = mk(lines[0]),
        base: PlaceIn = {
          X: keep.x + 20 * k,
          yHead: keep.y + 10 * k,
          yFoot: keep.y + 45 * k,
          half: 12 * k,
          w: B.w,
          h: B.h,
          th: tailH(u),
          u,
          left,
          right,
          top,
          bottom,
          keep,
          obstacles: [],
          optional: true,
        };
      const r = placeBubble(base);
      if (r) {
        expect(r.slot).toBeGreaterThan(0);
        expect(rectHitsCircle({ x: r.x, y: r.y, w: B.w, h: B.h }, keep)).toBe(false);
      }
      // her yer dolu: düşman balonu yok
      expect(placeBubble({ ...base, obstacles: [{ x: 0, y: 0, w: W, h: H }] })).toBeNull();
      // F5L: zorunlu balon her yer doluyken bile (son çare) güvenli alanın içinde, alt kenara yapışmaz
      for (const yHead of [bottom + 40 * k, bottom - 2, top + 2]) {
        const f = placeBubble({
          ...base,
          yHead,
          yFoot: yHead + 30 * k,
          keep: null,
          optional: false,
          obstacles: [{ x: 0, y: 0, w: W, h: H }],
        })!;
        expect(f.y).toBeGreaterThanOrEqual(top);
        expect(f.y + B.h).toBeLessThanOrEqual(bottom);
        expect(f.x).toBeGreaterThanOrEqual(left);
        expect(f.x + B.w).toBeLessThanOrEqual(right);
      }
    });

    it(`${name}: seçilen yer korunur (konuşan 1 px kıpırdayınca balon aday değiştirmez)`, () => {
      const B = mk(lines[2]),
        mkIn = (X: number, prefer?: number): PlaceIn => ({
          X,
          yHead: keep.y + 60 * k,
          yFoot: keep.y + 95 * k,
          half: 12 * k,
          w: B.w,
          h: B.h,
          th: tailH(u),
          u,
          left,
          right,
          top,
          bottom,
          keep,
          obstacles: [],
          optional: true,
          prefer,
        });
      let slot: number | undefined;
      const seen = new Set<number>();
      for (let i = 0; i < 40; i++) {
        const r = placeBubble(mkIn(keep.x + 30 * k + (i % 2), slot));
        if (!r) continue;
        slot = r.slot;
        seen.add(r.slot);
      }
      expect(seen.size).toBeLessThanOrEqual(1);
    });
  }
});
