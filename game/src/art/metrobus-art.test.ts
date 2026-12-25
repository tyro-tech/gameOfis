import { describe, expect, it } from 'vitest';
import { PK } from './block-floor';
import { METROBUS_DOORS, METROBUS_FRAMES, metrobusFloor } from './metrobus-art';
import { C, OFFICE_ART_FRAMES, OUTLINE, officeArtPixels } from './office-art';
import { OFIS } from './palette';
import PALETTE from './palette.json';
import {
  FLOOR,
  LOBBY,
  ROOM,
  allVariants,
  decorOf,
  expandVariant,
  mapOf,
  solidItems,
  type BlockPlan,
} from '../systems/floor-plan';

const MAP = 'metrobus',
  M = mapOf(MAP)!,
  { _note, ...RAMPS } = PALETTE.metrobus,
  TONES = Object.values(RAMPS).flat(),
  OFF = (FLOOR.block - ROOM) / 2,
  OK = new Set(OFIS.map((h) => '#' + h.toLowerCase()).concat(OUTLINE));
const ch = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h: string) => {
  const [r, g, b] = ch(h);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
const count = (n: string, c: string | null) => officeArtPixels(n)!.px.filter((p) => p === c).length;
/** varyantın blok zemini (office.ts paintTexture ile aynı girdi) */
const paint = (v: Parameters<typeof expandVariant>[0], mirror: boolean) => {
  const loc = expandVariant(v, mirror),
    mv = <T extends { x: number; y: number }>(o: T): T => ({ ...o, x: o.x + OFF, y: o.y + OFF });
  return metrobusFloor(loc.pads.map(mv), solidItems(loc as unknown as BlockPlan, MAP).map(mv));
};

describe('metrobus-art (Metrobüs, hat)', () => {
  it('kareler: ad kalıbı, dış çizgili ve kesilmemiş, renkler palette, boy veride aynı; `office` tuvaline girmez', () => {
    for (const n of METROBUS_FRAMES) {
      expect(n).toMatch(/^mb(_[a-z]+)+_\d$/);
      expect(OFFICE_ART_FRAMES).not.toContain(n);
      const f = officeArtPixels(n)!,
        key = n.replace(/_\d$/, '');
      if (key !== M.sign) expect(FLOOR.sizes[key], n).toEqual([f.w, f.h]);
      f.px.forEach((c, i) => {
        if (!c) return;
        const x = i % f.w,
          y = (i - x) / f.w;
        expect(OK.has(c.toLowerCase()), `${n} ${c}`).toBe(true);
        // gövdenin alt kenarı ön yüzün (`mb_nose`) altında kalır
        if (M.shell!.includes(key) && y === f.h - 1) return;
        if (x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1) expect(c, `${n} ${x},${y}`).toBe(OUTLINE);
      });
    }
  });
  it('araç kendi renginde: koyu yeşil gövde, krem şerit; kırmızı-gri ya da sarı boyama yok', () => {
    for (const n of ['mb_bus_a_0', 'mb_bus_b_0', 'mb_nose_0']) {
      expect(count(n, C.teal), n).toBeGreaterThan(count(n, C.tape));
      expect(count(n, C.tape), n).toBeGreaterThan(100);
      for (const c of [C.red, C.maroon, C.gold, C.mustard]) expect(count(n, c), `${n} ${c}`).toBe(0);
      expect(count(n, C.goldHi), n).toBeLessThanOrEqual(40); // yalnız far camı
    }
  });
  it('araç kapısı: açık hâllerde zemin görünür ve yeşil, kapalı hâlde (`_2`) hücre dolu, opak ve kırmızı; iki kanat ayna', () => {
    expect(METROBUS_DOORS).toHaveLength(6);
    for (const p of ['a', 'b']) {
      const [day, wide, shut] = [0, 1, 2].map((s) => `mb_door_v_${p}_${s}`);
      for (const n of [day, wide, shut]) {
        const g = officeArtPixels(n)!;
        expect([g.w, g.h]).toEqual([16, 22]);
        for (const c of g.px) if (c) expect(OK.has(c.toLowerCase()), c).toBe(true);
        for (let i = 16 * 16; i < g.px.length; i++) expect(g.px[i], n).toBeNull(); // alttaki kanada taşmaz
      }
      expect(count(day, null) - 96).toBeGreaterThan(128); // 256'lık hücrenin yarısından çoğu boş
      expect(count(wide, null)).toBeGreaterThan(count(day, null));
      expect(count(shut, null)).toBe(96);
      for (const n of [day, wide]) {
        expect(count(n, C.mint)).toBeGreaterThanOrEqual(12);
        expect(count(n, C.red)).toBe(0);
      }
      expect(count(shut, C.red)).toBeGreaterThanOrEqual(6);
      expect(count(shut, C.mint)).toBe(0);
    }
    for (const s of [0, 1]) {
      const a = officeArtPixels(`mb_door_v_a_${s}`)!.px,
        b = officeArtPixels(`mb_door_v_b_${s}`)!.px;
      for (let x = 1; x < 15; x++)
        for (let y = 0; y < 16; y++) expect(a[y * 16 + x]).toBe(b[(15 - y) * 16 + x]);
    }
  });
  it('zemin: düşük doygun, dış çizgiden açık, beyaz mermiden koyu; lacivert takım her zeminden ≥ 60 ayrışır', () => {
    const navy = lum('435a99'); // takım elbiseli düşmanın ekrandaki ana tonu
    for (const [k, r] of Object.entries(RAMPS)) {
      for (const h of r) {
        const c = ch(h);
        // sarı şerit soluk ama sarı kalır
        expect(Math.max(...c) - Math.min(...c), `${k} ${h} doygunluk`).toBeLessThanOrEqual(
          k === 'strip' ? 60 : 24,
        );
        expect(lum(h), `${k} ${h}`).toBeGreaterThan(lum(OUTLINE.slice(1)) + 45);
        expect(lum(h), `${k} ${h}`).toBeLessThan(lum('f4f0e6') - 20);
      }
      expect(lum(r[3]) - navy, k).toBeGreaterThanOrEqual(60);
    }
  });
  it('blok resimleri: rampa renginde, belirlenimci; dikiş yok (şerit omurga dışında boydan boya, omurgada hiç)', () => {
    const ok = new Set(TONES.map((h) => parseInt(h, 16))),
      full = [44, 232].map((x) => ({ x: x + OFF, y: 0, w: 12, h: PK, style: 'strip' })),
      // üst, alt ve yan kenar pikselleri
      edges = (px: Uint8ClampedArray) => {
        const at = (f: (k: number) => number) =>
          Array.from({ length: PK }, (_, k) => [px[f(k) * 4], px[f(k) * 4 + 2]]).join();
        return [at((k) => k), at((k) => (PK - 1) * PK + k), at((k) => k * PK), at((k) => k * PK + PK - 1)];
      },
      plain = edges(metrobusFloor([], [])),
      lane = edges(metrobusFloor(full, []));
    expect(lane[0] === plain[0] || lane[1] === plain[1]).toBe(false);
    for (const { zone, v } of allVariants(MAP))
      for (const mirror of [false, true]) {
        const px = paint(v, mirror);
        let bad = 0;
        for (let i = 0; i < px.length; i += 4)
          if (px[i + 3] !== 255 || !ok.has((px[i] << 16) | (px[i + 1] << 8) | px[i + 2])) bad++;
        expect(bad, v.id).toBe(0);
        const want = zone === LOBBY ? [plain[0], ...lane.slice(1)] : zone === M.spine!.zone ? plain : lane;
        expect(edges(px).join('|') === want.join('|'), `${v.id} ${mirror} kenar`).toBe(true);
      }
    const v0 = allVariants(MAP)[1].v;
    expect(paint(v0, false)).toEqual(paint(v0, false));
  });
  it('koltuk ve direk süs; ön yüz, sundurma, turnike, simit tezgâhı ve merdiven katı', () => {
    for (const k of ['mb_seats_a', 'mb_backrow', 'mb_pole', 'mb_stop'])
      expect(decorOf(k, MAP)?.alpha).toBeLessThan(1);
    for (const k of M.solid) expect(decorOf(k, MAP)).toBeNull();
    expect(M.solid).toEqual(
      expect.arrayContaining(['mb_nose', 'mb_shelter_a', 'mb_gates', 'mb_simit', 'mb_stairs']),
    );
  });
});
