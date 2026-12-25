import { describe, expect, it } from 'vitest';
import { PK } from './block-floor';
import { MEETING_DOORS, MEETING_FRAMES, meetingFloor } from './meeting-art';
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

const MAP = 'toplanti',
  { _note, ...RAMPS } = PALETTE.meeting,
  TONES = Object.values(RAMPS).flat(),
  OFF = (FLOOR.block - ROOM) / 2,
  OK = new Set(OFIS.map((h) => '#' + h.toLowerCase()).concat(OUTLINE));
const ch = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h: string) => {
  const [r, g, b] = ch(h);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
/** varyantın blok zemini (office.ts paintTexture ile aynı girdi) */
const paint = (v: Parameters<typeof expandVariant>[0], mirror: boolean) => {
  const loc = expandVariant(v, mirror),
    mv = <T extends { x: number; y: number }>(o: T): T => ({ ...o, x: o.x + OFF, y: o.y + OFF });
  return meetingFloor(loc.pads.map(mv), solidItems(loc as unknown as BlockPlan, MAP).map(mv));
};

describe('meeting-art (Toplantı Katı, kat 22)', () => {
  it('kareler: ad kalıbı, dış çizgili ve kesilmemiş, renkler palette, boy veride aynı; `office` tuvaline girmez', () => {
    for (const n of MEETING_FRAMES) {
      expect(n).toMatch(/^mt(_[a-z]+)+_\d$/);
      expect(OFFICE_ART_FRAMES).not.toContain(n);
      const f = officeArtPixels(n)!,
        key = n.replace(/_\d$/, '');
      if (key !== 'mt_sign') expect(FLOOR.sizes[key], n).toEqual([f.w, f.h]);
      f.px.forEach((c, i) => {
        if (!c) return;
        const x = i % f.w,
          y = (i - x) / f.w;
        expect(OK.has(c.toLowerCase()), `${n} ${c}`).toBe(true);
        if (x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1) expect(c, `${n} ${x},${y}`).toBe(OUTLINE);
      });
    }
  });
  it('boş ekran: üç kare, kare başına piksellerin ≤ %3ü değişir, siluet aynı', () => {
    expect(FLOOR.anim.mt_screen).toBe(3);
    const f = [0, 1, 2].map((i) => officeArtPixels(`mt_screen_${i}`)!.px);
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      const diff = f[a].filter((c, i) => c !== f[b][i]).length;
      expect(diff).toBeGreaterThan(0);
      expect(diff / f[a].length).toBeLessThanOrEqual(0.03);
      expect(f[a].map((c) => c === null)).toEqual(f[b].map((c) => c === null));
    }
  });
  it('salon kapısı: açık hâllerde zemin görünür ve yeşil, kapalı hâlde (`_2`) geçit dolu, opak ve kırmızı', () => {
    expect(MEETING_DOORS).toEqual(['mt_door_h_0', 'mt_door_h_1', 'mt_door_h_2']);
    const [day, wide, shut] = MEETING_DOORS.map((n) => officeArtPixels(n)!),
      count = (g: typeof day, c: string | null) => g.px.filter((p) => p === c).length;
    for (const g of [day, wide, shut]) {
      expect([g.w, g.h]).toEqual([16, 22]);
      for (const c of g.px) if (c) expect(OK.has(c.slice(0, 7).toLowerCase()), c).toBe(true);
    }
    // günlük kare geçilir görünür: ağzın yarısından çoğu boş
    expect(count(day, null)).toBeGreaterThan(100);
    expect(count(wide, null)).toBeGreaterThan(count(day, null));
    expect(count(shut, null)).toBe(0);
    for (const g of [day, wide]) {
      expect(count(g, C.mint)).toBeGreaterThanOrEqual(20);
      expect(count(g, C.red)).toBe(0);
    }
    expect(count(shut, C.red)).toBeGreaterThanOrEqual(30);
    expect(count(shut, C.mint)).toBe(0);
    // buz: ağızda yarı saydam piksel yok
    for (let y = 9; y < 21; y++)
      for (let x = 2; x < 14; x++) expect(shut.px[y * 16 + x], `${x},${y}`).toHaveLength(7);
  });
  it('zemin: düşük doygun, dış çizgiden açık, beyaz mermiden koyu; lacivert takım her halıdan ≥ 60 ayrışır', () => {
    const navy = lum('435a99'); // takım elbiseli düşmanın ekrandaki ana tonu
    for (const [k, r] of Object.entries(RAMPS)) {
      for (const h of r) {
        const c = ch(h);
        expect(Math.max(...c) - Math.min(...c), `${k} ${h} doygunluk`).toBeLessThanOrEqual(24);
        expect(lum(h), `${k} ${h}`).toBeGreaterThan(lum(OUTLINE.slice(1)) + 45);
        expect(lum(h), `${k} ${h}`).toBeLessThan(lum('f4f0e6') - 20);
      }
      expect(lum(r[3]) - navy, k).toBeGreaterThanOrEqual(60);
    }
    // koşu yolu halıdan seçilir
    expect(lum(RAMPS.runner[4]) - lum(RAMPS.carpet[3])).toBeGreaterThanOrEqual(20);
  });
  it('blok resimleri: rampa renginde, belirlenimci; dikiş yok (koşu yolu yalnız omurgada; lobide alt kenara varmaz)', () => {
    const ok = new Set(TONES.map((h) => parseInt(h, 16))),
      run = [{ x: 0, y: 0, w: 1, h: PK, style: 'runner' }],
      // üst, alt ve yan kenar pikselleri
      edges = (px: Uint8ClampedArray) => {
        const at = (f: (k: number) => number) =>
          Array.from({ length: PK }, (_, k) => [px[f(k) * 4], px[f(k) * 4 + 2]]).join();
        return [at((k) => k), at((k) => (PK - 1) * PK + k), at((k) => k * PK), at((k) => k * PK + PK - 1)];
      },
      plain = edges(meetingFloor([], [])),
      spine = edges(meetingFloor(run, []));
    expect(spine[0] === plain[0] || spine[1] === plain[1]).toBe(false);
    for (const { zone, v } of allVariants(MAP))
      for (const mirror of [false, true]) {
        const onSpine = zone === LOBBY || zone === mapOf(MAP)!.spine!.zone,
          px = paint(v, mirror);
        expect((v.pads ?? []).filter((p) => p.style === 'runner').length, v.id).toBe(onSpine ? 1 : 0);
        let bad = 0;
        for (let i = 0; i < px.length; i += 4)
          if (px[i + 3] !== 255 || !ok.has((px[i] << 16) | (px[i + 1] << 8) | px[i + 2])) bad++;
        expect(bad, v.id).toBe(0);
        // lobinin altı salon (`near`): koşu yolu orada kısa biter, alt kenar düz halı
        const want = zone === LOBBY ? [spine[0], plain[1], spine[2], spine[3]] : onSpine ? spine : plain;
        expect(edges(px).join('|') === want.join('|'), `${v.id} ${mirror} kenar`).toBe(true);
      }
    const v0 = allVariants(MAP)[1].v;
    expect(paint(v0, false)).toEqual(paint(v0, false));
  });
  it('koltuk ve ekran süs, masa ve kayıt masası katı', () => {
    for (const k of ['mt_seats_an', 'mt_seats_v', 'mt_screen'])
      expect(decorOf(k, MAP)?.alpha).toBeLessThan(1);
    for (const k of ['mt_table_a', 'mt_sofa', 'mt_checkin', 'mt_board']) expect(decorOf(k, MAP)).toBeNull();
  });
});
