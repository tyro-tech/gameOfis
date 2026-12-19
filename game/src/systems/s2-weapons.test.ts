import { describe, expect, it } from 'vitest';
import { EVOS, WD } from '../data';
import { S2_FRAMES } from '../art/s2-weapon-art';
import { AIMS, aimDef, aimFor, validateAims } from './aim-modes';
import { NON_IV_BAN, banOf } from './mode-ban';
import { EVO_LV, evoHint, rollOptions } from './progression';
import { readyEvos } from './evo-zarf';
import { Rng } from './rng';

// S2 silahlar (docs/design/research/2026-12-18-vs-function-map.md S2, Cenk kararları): yalnız Mülakat Günü.
const IV = banOf({ mode: 'survivor', iv: true })!;
const STORY = banOf({ mode: 'story' })!;
const ALL = new Set(Object.keys(WD));
const S2 = EVOS.filter((v) => v.iv);

describe('S2 Mülakat tarifleri (Zımba Teli, Post-it Panosu, Zincir Kaşe)', () => {
  it('üç tarif, evrim temel silahın kimliğini kullanır, eşi var olan pasif', () => {
    expect(S2.map((v) => `${v.w}+${v.p}>${v.to}`).sort()).toEqual([
      'atas+mermihizi>zimba', // S3: §1.3 eşleri (Mermi Hızı, Süre)
      'kase+terfi>zincirkase',
      'postit+sure>pano',
    ]);
    for (const v of S2) {
      expect(WD[v.to].base).toBe(v.w);
      expect(WD[v.to].evo).toBe(1);
    }
    // niteliksel: sınır kalkar ya da rol değişir
    const pz = WD.zimba.pierce as number[],
      pa = WD.atas.pierce as number[];
    expect(pz[0]).toBeGreaterThan(pa[pa.length - 1]); // delme sınırı yok
    expect(WD.pano.rings).toBe(2); // ikinci halka ters yönde + savurma (rol: kalkan → itici)
    expect((WD.pano.push as number[])[0]).toBeGreaterThan(0);
    expect(WD.zincirkase.chain).toBeGreaterThan(0); // rastgele damga → zincir
  });

  it('Mülakat dışı run’da hiçbiri çıkmaz (kart, rozet, zarf); Mülakat’ta çıkar', () => {
    for (const v of S2) {
      const l = { w: { [v.w]: EVO_LV }, pas: { [v.p]: 1 } };
      // Hikâye: evrim kartı yok, rozet yok, zarf yok
      for (let s = 1; s <= 20; s++)
        expect(
          rollOptions({ ...l, banW: STORY.w }, new Rng(s), ALL).some((o) => 'id' in o && o.id === v.to),
        ).toBe(false);
      expect(evoHint({ ...l, banW: STORY.w }, { kind: 'w', id: v.w, lv: EVO_LV - 1 } as never)).toBe(false);
      expect(readyEvos({ ...l, banW: STORY.w }).some((x) => x.to === v.to)).toBe(false);
      // Mülakat: zarf adayı
      expect(readyEvos({ ...l, banW: IV.w }).some((x) => x.to === v.to)).toBe(true);
    }
    expect(NON_IV_BAN!.w).toBe(STORY.w);
  });

  it('Mülakat nişanları: Zımba yöne, Gül/Buket dönüştürme; Hikâye’de yok', () => {
    const iv = aimFor({ mode: 'survivor', iv: true });
    expect(aimDef(iv, 'zimba')?.by).toBe('facing');
    expect(aimDef(iv, 'gul')?.by).toBe('charm');
    expect(aimDef(iv, 'buket')?.by).toBe('charm');
    const b = aimDef(iv, 'buket');
    expect(b?.by === 'charm' && b.burst).toBeGreaterThan(0);
    const g = aimDef(iv, 'gul');
    expect(g?.by === 'charm' && g.burst).toBe(0);
    expect(g?.by === 'charm' && g.sec).toBe(3); // belge: 3 sn
    for (const m of ['story', 'overtime'] as const) {
      expect(aimDef(aimFor({ mode: m }), 'gul')).toBeNull();
      expect(aimDef(aimFor({ mode: m }), 'zimba')).toBeNull();
    }
    expect(aimDef(aimFor({ mode: 'survivor', iv: false }), 'gul')).toBeNull();
  });

  it('charm doğrulaması: eksik/negatif alan kırmızı', () => {
    expect(validateAims(Object.keys(WD), (id) => WD[id].coneDeg)).toEqual([]);
    const sk = AIMS.skill as Record<string, unknown>;
    const old = sk.gul;
    sk.gul = { by: 'charm', sec: 0, every: 0.5, mul: 1, seek: 150, burst: 1.5, recoil: -1 };
    try {
      const err = validateAims(Object.keys(WD), (id) => WD[id].coneDeg).join('|');
      expect(err).toMatch(/gul\.sec/);
      expect(err).toMatch(/gul\.burst/);
      expect(err).toMatch(/gul\.recoil/);
    } finally {
      sk.gul = old;
    }
  });
});

describe('S2 kareleri (art/s2-weapon-art.ts)', () => {
  it('her karede 1 px #15171c dış çizgi ve doygun vurgu (açık zeminde okunur)', () => {
    for (const [k, f] of Object.entries(S2_FRAMES)) {
      const p = f(),
        px = p.pixels();
      let outline = 0,
        dark = 0,
        vivid = 0;
      for (let i = 0; i < px.length; i += 4) {
        if (!px[i + 3]) continue;
        const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
        if (r === 0x15 && g === 0x17 && b === 0x1c) outline++;
        else if (Math.max(r, g, b) - Math.min(r, g, b) > 90) vivid++;
        if (r + g + b < 200) dark++;
      }
      expect(outline, k).toBeGreaterThan(8);
      expect(vivid, k).toBeGreaterThan(2);
      expect(dark, k).toBeGreaterThanOrEqual(outline);
      expect(Number.isInteger(p.w) && Number.isInteger(p.h), k).toBe(true);
    }
  });
});
