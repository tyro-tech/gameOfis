import { describe, expect, it } from 'vitest';
import {
  HUB_CHAR_FOOT,
  HUB_CHAR_H,
  HUB_CHAR_W,
  HUB_EXTRA_COLORS,
  HUB_HOVER,
  HUB_OUT,
  HUB_LAYOUT,
  HUB_ROOM_FRAMES,
  HUB_STATIONS,
  hubRoomCompose,
  hubRoomPixels,
  type HubForm,
  type Rect,
} from './hub-room-art';
import { MURAT_COLORS } from './murat-art';
import { OFIS } from './palette';

const FORMS: HubForm[] = ['pc', 'phone'];
const overlap = (a: Rect, b: Rect) =>
  a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

describe('hub-room-art (T32b çay ocağı B, panorama camı)', () => {
  it('kare adları <sprite>_<i>, her kare dolu ve boyu tutarlı', () => {
    for (const n of HUB_ROOM_FRAMES) {
      expect(n).toMatch(/^[a-z]+(_[a-z]+)*_\d+$/);
      const g = hubRoomPixels(n)!;
      expect(g.px.length, n).toBe(g.w * g.h);
      expect(g.px.some(Boolean), n).toBe(true);
    }
    expect(hubRoomPixels('yok_0')).toBeNull();
  });

  it('renkler OF!İŞ paletinden + D2 konturu ve saç üçlüsü (Murat: saha figürünün renkleri)', () => {
    const ok = new Set([...OFIS.map((h) => '#' + h.toLowerCase()), ...HUB_EXTRA_COLORS]),
      murat = new Set([...ok, ...MURAT_COLORS]);
    for (const n of HUB_ROOM_FRAMES)
      for (const c of hubRoomPixels(n)!.px)
        if (c) expect((n.startsWith('hub_murat') ? murat : ok).has(c.toLowerCase()), `${n} ${c}`).toBe(true);
  });

  it('karakter kareleri 40×34, ayak tabanı (20,31): altında boş', () => {
    for (const n of HUB_ROOM_FRAMES.filter((k) => /^hub_(murat|bedo|timur)_/.test(k))) {
      const g = hubRoomPixels(n)!;
      expect([g.w, g.h], n).toEqual([HUB_CHAR_W, HUB_CHAR_H]);
      // ayak tabanının altında yalnız kontur ve vurgu halkası
      for (let y = HUB_CHAR_FOOT[1]; y < g.h; y++)
        for (let x = 0; x < g.w; x++) {
          const c = g.px[y * g.w + x];
          if (c) expect([HUB_OUT, HUB_HOVER], `${n} ${x},${y}`).toContain(c);
        }
    }
  });

  for (const form of FORMS)
    describe(form, () => {
      const L = HUB_LAYOUT[form],
        [W, H] = L.size;
      it("her istasyonun idle/hover/active kareleri var, aynı boy; hover idle'dan farklı", () => {
        for (const id of HUB_STATIONS) {
          const s = L.stations[id];
          for (const st of ['idle', 'hover', 'active'] as const) {
            expect(s[st].frames.length, `${id} ${st}`).toBeGreaterThan(0);
            for (const f of s[st].frames) {
              const g = hubRoomPixels(f)!;
              expect([g.w, g.h], f).toEqual(s.size);
            }
          }
          const a = hubRoomPixels(s.idle.frames[0])!.px.join(),
            b = hubRoomPixels(s.hover.frames[0])!.px.join();
          expect(a === b, id).toBe(false);
        }
      });
      it('kutular ve çapalar tuvalde, üst güvenli şeridin altında; nesne kutuları çakışmaz', () => {
        for (const id of HUB_STATIONS) {
          const { box, tag, bubble, spark } = L.stations[id];
          expect(box[0] >= 0 && box[1] >= L.safeTop && box[0] + box[2] <= W && box[1] + box[3] <= H, id).toBe(
            true,
          );
          for (const [x, y] of [tag, bubble, spark])
            expect(x >= 0 && x <= W && y >= 0 && y <= H, id).toBe(true);
          expect(bubble[1], id).toBeLessThan(box[1] + 2);
        }
        const ids = HUB_STATIONS.filter((i) => i !== 'murat');
        for (const a of ids)
          for (const b of ids)
            if (a < b) expect(overlap(L.stations[a].box, L.stations[b].box), `${a}/${b}`).toBe(false);
      });
      it('katman kareleri mevcut; birleşik sahne tuvali doldurur', () => {
        for (const l of L.layers) for (const f of l.anim.frames) expect(hubRoomPixels(f), f).not.toBeNull();
        const g = hubRoomCompose(form);
        expect([g.w, g.h]).toEqual([W, H]);
        expect(g.px.every(Boolean)).toBe(true);
      });
      it("Murat tezgâhın arkasında: tezgâh katmanı Murat'tan sonra çizilir", () => {
        const c = L.layers.find((l) => l.id === 'counter')!;
        expect(c.depth).toBeGreaterThan(L.stations.murat.depth);
      });
    });
});
