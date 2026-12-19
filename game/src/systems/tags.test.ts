import { describe, expect, it } from 'vitest';
import { EVOS, PD, WD } from '../data';
import PALETTE from '../art/palette.json';
import { TAGS, TAG_IDS, pairedTags, tagCounts, tagsOf } from './tags';

const raw = (id: string) => (WD as Record<string, { tags?: unknown; evo?: number }>)[id];
const ALL = Object.keys(WD);
/** temel silahlar: evrim olmayanlar */
const BASE = ALL.filter((id) => !raw(id).evo);

describe('departman etiketleri: veri (R7)', () => {
  it('19 temel silah + 16 evrim; her girdide 1–2 etiket, tekrar yok', () => {
    expect(BASE.length).toBe(20); // + Tepsi Turu (FK2)
    expect(ALL.length - BASE.length).toBe(20); // + ÇAY OCAĞI + S2 Mülakat evrimleri (Zımba, Pano, Zincir Kaşe)
    for (const id of ALL) {
      const t = raw(id).tags;
      expect(Array.isArray(t), id).toBe(true);
      const arr = t as string[];
      expect(arr.length, id).toBeGreaterThanOrEqual(1);
      expect(arr.length, id).toBeLessThanOrEqual(2);
      expect(new Set(arr).size, id).toBe(arr.length);
    }
  });

  it("her etiket id'si tags.json'da tanımlı (tagsOf hiçbirini düşürmez)", () => {
    for (const id of ALL) {
      for (const t of raw(id).tags as string[]) expect(TAG_IDS, `${id}: ${t}`).toContain(t);
      expect(tagsOf(id)).toEqual(raw(id).tags);
    }
  });

  it('her etiket en az 3 temel silahta', () => {
    const c = tagCounts(BASE);
    for (const t of TAG_IDS) expect(c[t] ?? 0, t).toBeGreaterThanOrEqual(3);
  });

  it('evrim temel silahının etiketlerini taşır (evos.json eşleşmesi + base alanı)', () => {
    expect(EVOS.length).toBe(20); // + S2 Mülakat tarifleri (`iv`)
    for (const e of EVOS) {
      expect(WD[e.to], e.to).toBeDefined();
      expect(tagsOf(e.to), `${e.w} → ${e.to}`).toEqual(tagsOf(e.w));
    }
    for (const id of ALL) {
      const b = WD[id].base;
      if (b) expect(tagsOf(id), id).toEqual(tagsOf(b));
    }
  });

  it('etiket adı dolu, renk #rrggbb ve ana palette', () => {
    const pal = new Set([...PALETTE.derived, ...PALETTE.accents].map((h) => h.toLowerCase()));
    expect(TAG_IDS.length).toBe(5);
    for (const t of TAG_IDS) {
      expect(TAGS[t].name.trim().length, t).toBeGreaterThan(0);
      expect(TAGS[t].color, t).toMatch(/^#[0-9a-f]{6}$/);
      expect(pal.has(TAGS[t].color.slice(1)), `${t} ${TAGS[t].color}`).toBe(true);
    }
  });

  it('pasifler etiket almaz', () => {
    for (const [id, p] of Object.entries(PD)) expect('tags' in (p as object), id).toBe(false);
  });
});

describe('departman etiketleri: API', () => {
  it('tagsOf: bilinmeyen silah → []', () => {
    expect(tagsOf('yok_boyle_silah')).toEqual([]);
    expect(tagsOf('')).toEqual([]);
    expect(tagsOf('latte')).toEqual(['ikram']);
  });

  it('tagCounts: etiket başına silah sayısı; tekrar eden id bir kez sayılır, bilinmeyen yok sayılır', () => {
    expect(tagCounts([])).toEqual({});
    expect(tagCounts(['latte', 'cay', 'kart', 'kart', 'yok'])).toEqual({ ikram: 2, idari: 1, ag: 1 });
    expect(tagCounts(['kartvizit', 'post'])).toEqual({ kirtasiye: 1, ag: 2, dijital: 1 });
  });

  it('pairedTags: en az min silahta ortak etiketler, tags.json sırasıyla', () => {
    expect(pairedTags([])).toEqual([]);
    expect(pairedTags(['latte'])).toEqual([]);
    expect(pairedTags(['latte', 'cay'])).toEqual(['ikram']);
    expect(pairedTags(['kartvizit', 'post', 'excel'])).toEqual(['dijital', 'ag']);
    expect(pairedTags(['kartvizit', 'post', 'excel'], 3)).toEqual([]);
    expect(pairedTags(['latte'], 1)).toEqual(['ikram']);
    expect(pairedTags(['latte', 'latte'])).toEqual([]);
  });
});
