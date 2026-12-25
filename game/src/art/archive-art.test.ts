import { describe, expect, it } from 'vitest';
import { ARCHIVE_FRAMES, archiveFloor } from './archive-art';
import { PK } from './block-floor';
import { OFFICE_ART_FRAMES, OUTLINE, officeArtPixels } from './office-art';
import { OFIS } from './palette';
import PALETTE from './palette.json';
import {
  FLOOR,
  ROOM,
  allVariants,
  decorOf,
  expandVariant,
  solidItems,
  type BlockPlan,
} from '../systems/floor-plan';

const MAP = 'arsiv',
  { _note, ...RAMPS } = PALETTE.archive,
  TONES = Object.values(RAMPS).flat(),
  OFF = (FLOOR.block - ROOM) / 2;
const ch = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h: string) => {
  const [r, g, b] = ch(h);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
/** varyantın blok zemini (office.ts paintTexture ile aynı girdi) */
const paint = (v: Parameters<typeof expandVariant>[0], mirror: boolean) => {
  const loc = expandVariant(v, mirror),
    mv = <T extends { x: number; y: number }>(o: T): T => ({ ...o, x: o.x + OFF, y: o.y + OFF });
  return archiveFloor(loc.pads.map(mv), solidItems(loc as unknown as BlockPlan, MAP).map(mv));
};

describe('archive-art (Arşiv Bodrumu, kat −2)', () => {
  it('kareler: ad kalıbı, dış çizgili ve kesilmemiş, renkler palette, boy veride aynı; `office` tuvaline girmez', () => {
    const ok = new Set(OFIS.map((h) => '#' + h.toLowerCase()).concat(OUTLINE));
    for (const n of ARCHIVE_FRAMES) {
      expect(n).toMatch(/^ar(_[a-z]+)+_\d$/);
      expect(OFFICE_ART_FRAMES).not.toContain(n);
      const f = officeArtPixels(n)!,
        key = n.replace(/_\d$/, '');
      if (key !== 'ar_sign') expect(FLOOR.sizes[key], n).toEqual([f.w, f.h]);
      f.px.forEach((c, i) => {
        if (!c) return;
        const x = i % f.w,
          y = (i - x) / f.w;
        expect(ok.has(c.slice(0, 7).toLowerCase()), `${n} ${c}`).toBe(true);
        if (x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1) expect(c, `${n} ${x},${y}`).toBe(OUTLINE);
      });
    }
  });
  it('sarkan yaprak hafif oynar: üç kare, kare başına piksellerin ≤ %1i değişir, siluet aynı', () => {
    for (const k of ['ar_shelf_a', 'ar_shelf_b', 'ar_side_a', 'ar_side_b']) {
      expect(FLOOR.anim[k]).toBe(3);
      const f = [0, 1, 2].map((i) => officeArtPixels(`${k}_${i}`)!.px);
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ]) {
        const diff = f[a].filter((c, i) => c !== f[b][i]).length;
        expect(diff, k).toBeGreaterThan(0);
        expect(diff / f[a].length, k).toBeLessThanOrEqual(0.01);
        expect(f[a].map((c) => c === null)).toEqual(f[b].map((c) => c === null));
      }
    }
  });
  it('zemin: gri adaçayı-zeytin; Yemekhane yeşilinden soluk, dış çizgiden açık, beyaz mermiden koyu', () => {
    const sat = (h: string) => Math.max(...ch(h)) - Math.min(...ch(h));
    for (const h of TONES) {
      expect(sat(h), `${h} doygunluk`).toBeLessThanOrEqual(60);
      expect(lum(h), `${h} dış çizgiden açık`).toBeGreaterThan(lum(OUTLINE.slice(1)) + 25);
      expect(lum(h), `${h} beyazdan koyu`).toBeLessThan(lum('f4f0e6') - 25);
    }
    // oynanan alan (linolyum, aşınmış yol, ampul, su izi): düşük doygun, zemin kademesi beyazdan belirgin koyu
    for (const r of [RAMPS.lino, RAMPS.path, RAMPS.warm, RAMPS.stain]) {
      expect(sat(r[3]), 'doygunluk').toBeLessThanOrEqual(26);
      expect(lum(r[4])).toBeLessThan(lum('f4f0e6') - 45);
      expect(lum(r[7]) - lum(r[0])).toBeLessThan(80);
    }
    const g = ch(RAMPS.lino[3]);
    expect(g[1]).toBeGreaterThanOrEqual(g[0]); // yeşile çalar
    expect(g[0]).toBeGreaterThan(g[2]); // zeytin: maviden sıcak
    expect(sat(RAMPS.lino[3])).toBeLessThan(sat(PALETTE.canteen.sage[3]));
    expect(sat(RAMPS.lino[3])).toBeLessThan(sat(PALETTE.canteen.cream[3]) / 2);
  });
  it('lacivert takım ve koyu saç bütün yürünen zeminlerden ≥ 60 parlaklık farkıyla ayrışır', () => {
    const navy = lum('435a99'); // takım elbiseli düşmanın ekrandaki ana tonu
    for (const r of [RAMPS.lino, RAMPS.path, RAMPS.warm, RAMPS.stain, RAMPS.rug])
      expect(lum(r[3]) - navy).toBeGreaterThanOrEqual(60);
  });
  it('blok resimleri: rampa renginde, belirlenimci; kenar bütün varyantlarda aynı (dikiş yok)', () => {
    const ok = new Set(TONES.map((h) => parseInt(h, 16))),
      edge = (px: Uint8ClampedArray) => {
        const out: number[] = [];
        for (let k = 0; k < PK; k++)
          for (const i of [k, (PK - 1) * PK + k, k * PK, k * PK + PK - 1]) out.push(px[i * 4], px[i * 4 + 2]);
        return out.join();
      },
      want = edge(archiveFloor([], []));
    for (const { v } of allVariants(MAP))
      for (const mirror of [false, true]) {
        const px = paint(v, mirror);
        let bad = 0;
        for (let i = 0; i < px.length; i += 4)
          if (px[i + 3] !== 255 || !ok.has((px[i] << 16) | (px[i + 1] << 8) | px[i + 2])) bad++;
        expect(bad, v.id).toBe(0);
        expect(edge(px) === want, `${v.id} ${mirror} kenar`).toBe(true);
      }
    const v0 = allVariants(MAP)[1].v;
    expect(paint(v0, false)).toEqual(paint(v0, false));
  });
  it('süs soluk çizilir; raf, banko, masa katı', () => {
    expect(decorOf('ar_stack', MAP)?.alpha).toBeLessThan(1);
    for (const k of ['ar_shelf_a', 'ar_side_a', 'ar_compact', 'ar_desk', 'ar_table', 'ar_seal'])
      expect(decorOf(k, MAP)).toBeNull();
  });
});
