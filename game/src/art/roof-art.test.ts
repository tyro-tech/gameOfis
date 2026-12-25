import { describe, expect, it } from 'vitest';
import { PK } from './block-floor';
import { OFFICE_ART_FRAMES, OUTLINE, officeArtPixels } from './office-art';
import { OFIS } from './palette';
import PALETTE from './palette.json';
import { PARKING_DOORS } from './parking-art';
import { ROOF_FRAMES, ROOF_MARKS, ROOF_ZONES, roofFloor, sunMask } from './roof-art';
import { VENUE_PAINT } from './venue-paint';
import {
  FLOOR,
  ROOM,
  allVariants,
  decorOf,
  expandVariant,
  mapOf,
  solidItems,
  type BlockPlan,
} from '../systems/floor-plan';

const MAP = 'cati',
  { _note, petrol, ochre, ...RAMPS } = PALETTE.roof,
  TONES = Object.values(RAMPS).flat(),
  OFF = (FLOOR.block - ROOM) / 2;
const ch = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h: string) => {
  const [r, g, b] = ch(h);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
const sat = (h: string) => Math.max(...ch(h)) - Math.min(...ch(h));
/** varyantın işaretleri ve katı kutuları, blok koordinatında (office.ts paintTexture ile aynı girdi) */
const input = (v: Parameters<typeof expandVariant>[0], mirror: boolean) => {
  const loc = expandVariant(v, mirror, MAP),
    mv = <T extends { x: number; y: number }>(o: T): T => ({ ...o, x: o.x + OFF, y: o.y + OFF });
  return [loc.pads.map(mv), solidItems(loc as unknown as BlockPlan, MAP).map(mv)] as const;
};

describe('roof-art (Çatı terası)', () => {
  it('kareler: ad kalıbı, dış çizgili ve kesilmemiş, renkler palette, boy veride aynı; `office` tuvaline girmez', () => {
    const ok = new Set(
      OFIS.concat(petrol, ochre)
        .map((h) => '#' + h.toLowerCase())
        .concat(OUTLINE),
    );
    for (const n of ROOF_FRAMES) {
      expect(n).toMatch(/^ct(_[a-z]+)+_\d$/);
      expect(OFFICE_ART_FRAMES).not.toContain(n);
      const f = officeArtPixels(n)!,
        key = n.replace(/_\d$/, '');
      if (key !== 'ct_sign') expect(FLOOR.sizes[key], n).toEqual([f.w, f.h]);
      f.px.forEach((c, i) => {
        if (!c) return;
        const x = i % f.w,
          y = (i - x) / f.w;
        expect(ok.has(c.slice(0, 7).toLowerCase()), `${n} ${c}`).toBe(true);
        if (x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1) expect(c, `${n} ${x},${y}`).toBe(OUTLINE);
      });
    }
  });
  it('klima pervanesi: üç kare, yalnız pervane döner (piksellerin ≤ %20si), siluet aynı', () => {
    for (const k of ['ct_ac_b', 'ct_ac_c']) {
      expect(FLOOR.anim[k]).toBe(3);
      const f = [0, 1, 2].map((i) => officeArtPixels(`${k}_${i}`)!);
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ]) {
        const at = f[a].px.flatMap((c, i) => (c !== f[b].px[i] ? [Math.floor(i / f[a].w)] : []));
        expect(at.length, k).toBeGreaterThan(0);
        expect(at.length / f[a].px.length, k).toBeLessThanOrEqual(0.2);
        expect(Math.max(...at), `${k} ön yüz sabit`).toBeLessThan(28);
        expect(f[a].px.map((c) => c === null)).toEqual(f[b].px.map((c) => c === null));
      }
    }
  });
  it('sıcak ve soğuk leke: 3 kare, 128×104, saydamlığı düşük, dış çizgisiz, kenara değmez; ikisi ayırt edilir', () => {
    expect(ROOF_ZONES).toEqual(['sicak', 'soguk'].flatMap((z) => [0, 1, 2].map((i) => `ct_${z}_${i}`)));
    const mean = (n: string) => {
      const f = officeArtPixels(n)!,
        sum = [0, 0, 0];
      let k = 0;
      expect([f.w, f.h]).toEqual([128, 104]);
      f.px.forEach((c, i) => {
        if (!c) return;
        const x = i % f.w,
          y = (i - x) / f.w;
        expect(c.length, n).toBe(9);
        expect(parseInt(c.slice(7), 16) / 255, n).toBeLessThanOrEqual(0.7);
        expect(x > 0 && y > 0 && x < f.w - 1 && y < f.h - 1, `${n} ${x},${y}`).toBe(true);
        ch(c.slice(1, 7)).forEach((v, j) => (sum[j] += v));
        k++;
      });
      expect(k / f.px.length, n).toBeGreaterThan(0.4);
      return sum.map((v) => v / k);
    };
    const hot = mean('ct_sicak_0'),
      cold = mean('ct_soguk_0');
    expect(hot[0]).toBeGreaterThan(hot[2] + 60);
    expect(cold[2]).toBeGreaterThan(cold[0] + 60);
    for (const n of [...ROOF_FRAMES, ...ROOF_ZONES, ...PARKING_DOORS])
      expect(VENUE_PAINT.roof.frames).toContain(n);
  });
  it('zemin: güneşte solmuş açık gri-bej; Yemekhane kreminden gri, gölgesi serin, beyaz mermiden koyu', () => {
    for (const h of TONES) {
      expect(sat(h), `${h} doygunluk`).toBeLessThanOrEqual(76);
      expect(lum(h), `${h} beyazdan koyu`).toBeLessThan(lum('f4f0e6') - 16);
    }
    for (const r of [RAMPS.skin, RAMPS.gravel, RAMPS.paver, RAMPS.slab]) {
      expect(sat(r[3]), 'doygunluk').toBeLessThanOrEqual(20);
      expect(ch(r[0])[2], 'gölge ucu serin').toBeGreaterThan(ch(r[0])[0]);
    }
    const s = RAMPS.skin;
    expect(lum(s[3])).toBeGreaterThanOrEqual(175); // gündüz: iç mekân zeminlerinin açık ucunda
    expect(lum(s[4])).toBeLessThan(lum('f4f0e6') - 45);
    expect(sat(s[3])).toBeLessThan(sat(PALETTE.canteen.cream[3]) / 2);
    expect(ch(s[4])[0]).toBeGreaterThan(ch(s[4])[2]); // ışık ucu sıcak
    // deck kaplamadan bir bakışta ayrılır
    expect(sat(RAMPS.deck[4]) - sat(s[3])).toBeGreaterThanOrEqual(40);
  });
  it('lacivert takım yürünen zeminlerden ≥ 60 parlaklık farkıyla ayrışır (kaplamada güneş gölgesi dahil)', () => {
    const navy = lum('435a99');
    for (const h of [
      RAMPS.skin[3],
      RAMPS.skin[1],
      RAMPS.gravel[3],
      RAMPS.deck[4],
      RAMPS.paver[3],
      RAMPS.slab[3],
    ])
      expect(lum(h) - navy, h).toBeGreaterThanOrEqual(60);
  });
  it('blok resimleri: rampa renginde, belirlenimci; kenar bütün varyantlarda aynı (dikiş yok)', () => {
    const ok = new Set(TONES.map((h) => parseInt(h, 16))),
      edge = (px: Uint8ClampedArray) => {
        const out: number[] = [];
        for (let k = 0; k < PK; k++)
          for (const i of [k, (PK - 1) * PK + k, k * PK, k * PK + PK - 1]) out.push(px[i * 4], px[i * 4 + 2]);
        return out.join();
      },
      want = edge(roofFloor([], []));
    for (const { v } of allVariants(MAP))
      for (const mirror of [false, true]) {
        const px = roofFloor(...input(v, mirror));
        let bad = 0;
        for (let i = 0; i < px.length; i += 4)
          if (px[i + 3] !== 255 || !ok.has((px[i] << 16) | (px[i + 1] << 8) | px[i + 2])) bad++;
        expect(bad, v.id).toBe(0);
        expect(edge(px) === want, `${v.id} ${mirror} kenar`).toBe(true);
      }
    const v0 = allVariants(MAP)[1].v;
    expect(roofFloor(...input(v0, false))).toEqual(roofFloor(...input(v0, false)));
  });
  it('güneş gölgesi: aynalı blokta da sağ alta düşer, blok kenarında kesilmez', () => {
    for (const { v } of allVariants(MAP))
      for (const mirror of [false, true]) {
        const [marks, bodies] = input(v, mirror),
          m = sunMask(marks, bodies);
        let near = 0;
        for (let k = 0; k < PK; k++)
          for (const i of [PK + k, (PK - 2) * PK + k, k * PK + 1, k * PK + PK - 2]) near += m[i];
        expect(near, `${v.id} ${mirror}`).toBe(0);
        for (const o of bodies) {
          const y = Math.round(o.y + o.h - 2),
            on = (x: number) => (m[y * PK + Math.round(x)] ? 1 : 0);
          if (o.w > 16 && o.h >= 32) expect(on(o.x + o.w + 3), `${v.id} ${o.x} sağ`).toBe(1);
        }
      }
  });
  it('kırmızı çizgi: çatının kenarı yok; işaret ve eşya adlarında korkuluk, boşluk, şaft, uçurum geçmez', () => {
    const M = mapOf(MAP)!,
      names = [...ROOF_MARKS, ...ROOF_FRAMES, ...M.solid, ...M.decor!.keys, ...Object.keys(M.zones)];
    for (const n of names)
      expect(n).not.toMatch(/rail|korkuluk|edge|kenar|ledge|gap|bosluk|shaft|saft|hole|hatch|city/);
    // zemin her yerde dolu ve açık renk: boşluk sanılacak koyu alan yok
    const darkest = Math.min(...TONES.map(lum));
    expect(darkest).toBeGreaterThan(lum(OUTLINE.slice(1)) + 90);
  });
  it('süs soluk çizilir; klima, panel, jeneratör, direk, şemsiye katı', () => {
    expect(decorOf('ct_plant', MAP)?.alpha).toBeLessThan(1);
    for (const k of ['ct_ac_b', 'ct_ac_c', 'ct_solar', 'ct_gen', 'ct_mast', 'ct_parasol', 'ct_lift'])
      expect(decorOf(k, MAP)).toBeNull();
  });
});
