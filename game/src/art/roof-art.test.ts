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
  it('zemin 09:00 katmanının altında da güneşli kum: R−B 22…32, Yemekhane kreminden başka tonda; gölge mavi', () => {
    // UIScene.updateMood: 09:00'da 4d65b4, 0.12 (10:30'a kadar söner). Katman değişirse rampa yeniden ölçülmeli.
    const game = (h: string) => ch(h).map((v, i) => v * 0.88 + ch('4d65b4')[i] * 0.12),
      hue = ([r, g, b]: number[]) => (60 * (g - b)) / (r - b),
      s = RAMPS.skin,
      sand = game(s[3]),
      cream = game(PALETTE.canteen.cream[3]);
    expect(sand[0] - sand[2]).toBeGreaterThanOrEqual(22);
    expect(sand[0] - sand[2]).toBeLessThanOrEqual(32);
    expect(hue(cream) - hue(sand), 'kremden kızıl').toBeGreaterThanOrEqual(6);
    expect(hue(sand), 'pembeye kaçmaz').toBeGreaterThanOrEqual(28);
    expect(lum(s[3])).toBeGreaterThan(lum(PALETTE.canteen.cream[3])); // gündüz: en açık zemin
    for (const r of [RAMPS.skin, RAMPS.gravel, RAMPS.paver])
      for (const h of r.slice(0, 2))
        expect(ch(h)[2] - ch(h)[0], `${h} serin gölge`).toBeGreaterThanOrEqual(15);
    // beyaz mail ve mermi: hiçbir ton beyaza yaklaşmaz, güneş lekesi Yemekhane'nin ışık havuzundan açık değil
    for (const h of TONES) expect(lum(h), h).toBeLessThan(lum('f4f0e6') - 16);
    expect(lum(s[5])).toBeLessThanOrEqual(lum(PALETTE.canteen.cream[5]));
    // deck bir bakışta ayrılır: koyu ve doygun
    expect(lum(s[3]) - lum(RAMPS.deck[4])).toBeGreaterThanOrEqual(25);
    expect(sat(RAMPS.deck[4]) - sat(s[3])).toBeGreaterThanOrEqual(30);
  });
  it('lacivert takım yürünen zeminlerden ≥ 60 parlaklık farkıyla ayrışır (kaplamada güneş gölgesi dahil)', () => {
    const navy = lum('435a99');
    for (const h of [
      RAMPS.skin[3],
      RAMPS.skin[1],
      RAMPS.gravel[2],
      RAMPS.deck[3],
      RAMPS.paver[3],
      RAMPS.slab[3],
    ])
      expect(lum(h) - navy, h).toBeGreaterThanOrEqual(60);
  });
  it('güneş lekesi: varyanta göre değişir, kaplamanın bir kısmı; üstüne düşen gölge yine mavi', () => {
    const lit = new Set(RAMPS.skin.slice(4, 6).map((h) => parseInt(h, 16))),
      seen = new Set<string>();
    for (const { v } of allVariants(MAP)) {
      const [marks, bodies] = input(v, false),
        px = roofFloor(marks, bodies),
        sun = sunMask(marks, bodies),
        on: number[] = [];
      let warm = 0;
      for (let i = 0; i < PK * PK; i++) {
        const c = (px[i * 4] << 16) | (px[i * 4 + 1] << 8) | px[i * 4 + 2];
        if (lit.has(c)) on.push(i);
        if (sun[i] && RAMPS.skin.slice(2).includes(c.toString(16).padStart(6, '0'))) warm++;
      }
      expect(on.length / (PK * PK), v.id).toBeGreaterThan(0.1);
      expect(on.length / (PK * PK), v.id).toBeLessThan(0.7);
      expect(warm, `${v.id} gölgede sıcak piksel`).toBe(0);
      seen.add(on.join());
    }
    expect(seen.size).toBe(allVariants(MAP).length);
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
