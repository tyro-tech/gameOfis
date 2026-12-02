import { describe, expect, it } from 'vitest';
import PALETTE from './palette.json';
import {
  BOLT_H,
  BOLT_W,
  OP_COL,
  OP_FIG_H,
  OP_FIG_W,
  OP_LAYERS,
  OP_PHONE,
  OP_SCR,
  OP_SEAT,
  OP_MIN_W,
  OP_ROLES,
  RAIN_SIZE,
  boltMap,
  drawOpening,
  openingLayout,
  openingPalette,
  rainMap,
} from './opening';

const SIZES: [number, number][] = [
  [134, 291], // iPhone 402×874, 3 CSS px
  [320, 200], // PC 1280×800, ×4
  [128, 200],
  [480, 270],
];

describe('açılış sahnesi', () => {
  it('her rol iki palette de var', () => {
    for (const r of OP_ROLES) {
      expect(PALETTE.opening.vitrin[r], r).toMatch(/^[0-9a-f]{6}([0-9a-f]{2})?$/);
      expect(PALETTE.opening.gri[r], r).toMatch(/^[0-9a-f]{6}([0-9a-f]{2})?$/);
    }
  });
  it('palet uçları: t=0 vitrin, t=1 gri; dış çizgi sabit, indeks 0 saydam', () => {
    const v = openingPalette(0),
      g = openingPalette(1);
    expect(v).toHaveLength(OP_ROLES.length + 1);
    expect(v[0][3]).toBe(0);
    expect(v[1]).toEqual([0x15, 0x17, 0x1c, 255]);
    expect(g[1]).toEqual([0x15, 0x17, 0x1c, 255]);
    const murk = OP_ROLES.indexOf('murk') + 1;
    expect(v[murk][3]).toBe(0); // kapalı gök vitrinde yok
    expect(g[murk][3]).toBe(255);
    const win = OP_ROLES.indexOf('win') + 1,
      glass2 = OP_ROLES.indexOf('glass2') + 1;
    expect(v[win]).toEqual(v[glass2]); // yanan pencereler vitrinde camla aynı
    expect(g[win]).not.toEqual(g[glass2]);
    for (const r of ['flare', 'sticker', 'stickC1'] as const) expect(g[OP_ROLES.indexOf(r) + 1][3]).toBe(0); // broşür ipuçları gride yok
  });
  it('aynı boyut = aynı resim; indeksler geçerli', () => {
    const a = drawOpening(openingLayout(134, 291)),
      b = drawOpening(openingLayout(134, 291));
    for (const k of OP_LAYERS) {
      expect(a[k]).toEqual(b[k]);
      expect(Math.max(...a[k])).toBeLessThanOrEqual(OP_ROLES.length);
    }
  });
  it('güvenli kolon ortada ve ekranda; Pınar bankta oturur, okuyucu elindeki telefon; gök tam dolu', () => {
    for (const [w, h] of SIZES) {
      const L = openingLayout(w, h);
      expect(L.w).toBeGreaterThanOrEqual(OP_MIN_W);
      expect(L.col.x + OP_COL / 2).toBe(L.c);
      expect(L.col.y).toBeGreaterThanOrEqual(0);
      expect(L.col.y + L.col.h).toBeLessThanOrEqual(L.h);
      // oturak büstün alt kenarı hizasında, ayaklar çimde (bankın gölgesi), kart bölgesi gölgenin altında
      expect(L.seatY - L.bust.y).toBe(OP_SEAT);
      expect(L.gy).toBeLessThan(L.seatY - 32); // arkalık ufkun altında: dükkân vitrinleri görünür
      expect(L.feetY).toBe(L.bust.y + OP_FIG_H - 1);
      expect(L.logo.y + L.logo.h).toBeLessThan(L.bust.y);
      expect(L.mat.y).toBeLessThanOrEqual(L.feetY);
      expect(L.mat.y + L.mat.h).toBeLessThan(L.h);
      // okuyucu = Pınar'ın telefon ekranı: figürün içinde, ekranda, bankın önünde (kalçanın üstünde)
      expect(L.reader).toEqual({ x: L.bust.x + OP_PHONE.x + 1, y: L.bust.y + OP_PHONE.y + 2 });
      expect(L.reader.x + OP_SCR.w).toBeLessThanOrEqual(L.bust.x + OP_FIG_W);
      expect(L.reader.x + OP_SCR.w).toBeLessThanOrEqual(L.w - 2);
      expect(L.reader.y + OP_SCR.h).toBeLessThan(L.seatY);
      const sky = drawOpening(L).sky;
      for (let y = 0; y < L.gy; y++) expect(sky[y * L.w], `${w}×${h} y${y}`).toBeGreaterThan(0);
    }
  });
  it('yağmur ve şimşek dokuları boş değil', () => {
    expect(rainMap('near')).toHaveLength(RAIN_SIZE * RAIN_SIZE);
    expect(rainMap('far').some((v) => v > 0)).toBe(true);
    for (const f of [0, 1, 2] as const) {
      const m = boltMap(f);
      expect(m).toHaveLength(BOLT_W * BOLT_H);
      expect(m.some((v) => v > 0)).toBe(true);
    }
  });
});
