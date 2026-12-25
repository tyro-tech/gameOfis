import { describe, expect, it } from 'vitest';
import { PK } from './block-floor';
import { OFFICE_ART_FRAMES, OUTLINE, officeArtPixels } from './office-art';
import { OFIS } from './palette';
import PALETTE from './palette.json';
import { SERVER_FRAMES, serverFloor } from './server-art';
import {
  FLOOR,
  ROOM,
  allVariants,
  decorOf,
  expandVariant,
  solidItems,
  type BlockPlan,
} from '../systems/floor-plan';

const MAP = 'sunucu',
  { _note, ...RAMPS } = PALETTE.server,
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
  return serverFloor(loc.pads.map(mv), solidItems(loc as unknown as BlockPlan, MAP).map(mv));
};

describe('server-art (Sunucu Odası, kat 23)', () => {
  it('kareler: ad kalıbı, dış çizgili ve kesilmemiş, renkler palette, boy veride aynı; `office` tuvaline girmez', () => {
    const ok = new Set(OFIS.map((h) => '#' + h.toLowerCase()).concat(OUTLINE));
    for (const n of SERVER_FRAMES) {
      expect(n).toMatch(/^sv(_[a-z]+)+_\d$/);
      expect(OFFICE_ART_FRAMES).not.toContain(n);
      const f = officeArtPixels(n)!,
        key = n.replace(/_\d$/, '');
      if (key !== 'sv_sign') expect(FLOOR.sizes[key], n).toEqual([f.w, f.h]);
      f.px.forEach((c, i) => {
        if (!c) return;
        const x = i % f.w,
          y = (i - x) / f.w;
        expect(ok.has(c.slice(0, 7).toLowerCase()), `${n} ${c}`).toBe(true);
        if (x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1) expect(c, `${n} ${x},${y}`).toBe(OUTLINE);
      });
    }
  });
  it('ışık değişimi hafif: üç kare, kare başına piksellerin ≤ %3ü değişir, siluet aynı', () => {
    for (const k of ['sv_row_a', 'sv_row_b', 'sv_bank', 'sv_screens']) {
      expect(FLOOR.anim[k]).toBe(3);
      const f = [0, 1, 2].map((i) => officeArtPixels(`${k}_${i}`)!.px);
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ]) {
        const diff = f[a].filter((c, i) => c !== f[b][i]).length;
        expect(diff, k).toBeGreaterThan(0);
        expect(diff / f[a].length, k).toBeLessThanOrEqual(0.03);
        expect(f[a].map((c) => c === null)).toEqual(f[b].map((c) => c === null));
      }
    }
  });
  it('zemin: çelik grisi, Otopark betonundan açık; dış çizgiden açık, beyaz mermiden koyu', () => {
    for (const h of TONES) {
      const c = ch(h);
      expect(Math.max(...c) - Math.min(...c), `${h} doygunluk`).toBeLessThanOrEqual(92);
      expect(lum(h), `${h} dış çizgiden açık`).toBeGreaterThan(lum(OUTLINE.slice(1)) + 25);
      expect(lum(h), `${h} beyazdan koyu`).toBeLessThan(lum('f4f0e6') - 25);
    }
    // oynanan alan (düz ve delikli karo): soğuk ama düşük doygun çelik grisi, Otopark'tan belirgin açık
    for (const r of [RAMPS.plate, RAMPS.perf]) {
      const c = ch(r[3]);
      expect(c[2]).toBeGreaterThan(c[0]);
      expect(Math.max(...c) - Math.min(...c), 'doygunluk').toBeLessThanOrEqual(32);
      expect(lum(r[3])).toBeGreaterThan(lum(PALETTE.parking.concrete[3]) + 40);
      expect(lum(r[7]) - lum(r[0])).toBeLessThan(80);
    }
  });
  it('lacivert takım zeminden Yemekhane tepsi yolundaki kadar ayrışır (parlaklık farkı ≥ %85)', () => {
    const navy = lum('435a99'), // takım elbiseli düşmanın ekrandaki ana tonu
      far = (h: string) => lum(h) - navy;
    expect(far(RAMPS.plate[3])).toBeGreaterThanOrEqual(far(PALETTE.canteen.sage[3]) * 0.85);
  });
  it('blok resimleri: rampa renginde, belirlenimci; kenar bütün varyantlarda aynı (dikiş yok)', () => {
    const ok = new Set(TONES.map((h) => parseInt(h, 16))),
      edge = (px: Uint8ClampedArray) => {
        const out: number[] = [];
        for (let k = 0; k < PK; k++)
          for (const i of [k, (PK - 1) * PK + k, k * PK, k * PK + PK - 1]) out.push(px[i * 4], px[i * 4 + 2]);
        return out.join();
      },
      want = edge(serverFloor([], []));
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
  it('süs soluk çizilir, raf ve klima katı', () => {
    expect(decorOf('sv_reel', MAP)?.alpha).toBeLessThan(1);
    for (const k of ['sv_row_a', 'sv_crac', 'sv_ups']) expect(decorOf(k, MAP)).toBeNull();
  });
});
