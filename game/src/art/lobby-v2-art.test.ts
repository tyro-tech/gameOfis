import { describe, expect, it } from 'vitest';
import {
  LOBBY_V2_LAYOUT,
  LOBBY_V2_PALETTE,
  LOBBY_V2_SPRITES,
  SPRITE_FOOT,
  SPRITE_H,
  SPRITE_W,
  lobbyV2Art,
  lobbyV2Sprite,
  type Box,
  type LobbyKind,
} from './lobby-v2-art';
import { LANE_MODES, MODE_SKY } from '../ui/menu-art';
import { OUTLINE } from '../ui/pixelkit';

const hex = (d: Uint8ClampedArray, i: number) =>
  '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
const PAL = new Set(LOBBY_V2_PALETTE);
const st = (sel: (typeof LANE_MODES)[number], t = 1.2) => ({
  sel,
  sky: { from: MODE_SKY[sel], to: MODE_SKY[sel], mix: 1 },
  t,
});
const inside = (b: Box, w: number, h: number) => b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h;
const offPalette = (d: Uint8ClampedArray) => {
  const bad = new Set<string>();
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && !PAL.has(hex(d, i))) bad.add(hex(d, i));
  return [...bad];
};

describe('lobi v2 sahnesi', () => {
  it('tuval boyları değişmez: PC 320×180, telefon 130×282 (SE uzatması yalnız telefonda)', () => {
    expect(lobbyV2Art('pc', st('story'))).toMatchObject({ w: 320, h: 180 });
    expect(lobbyV2Art('phone', st('story'))).toMatchObject({ w: 130, h: 282 });
    expect(lobbyV2Art('phone', st('story'), 333)).toMatchObject({ w: 130, h: 333 });
    expect(lobbyV2Art('pc', st('story'), 333).h).toBe(180);
  });

  it('her piksel paletten, arka katman opak', () => {
    for (const kind of ['pc', 'phone'] as LobbyKind[])
      for (const m of LANE_MODES) {
        const f = lobbyV2Art(kind, { ...st(m), open: true });
        expect(offPalette(f.back), `${kind}/${m}`).toEqual([]);
        expect(offPalette(f.front), `${kind}/${m} ön`).toEqual([]);
        for (let i = 3; i < f.back.length; i += 4) expect(f.back[i]).toBe(255);
      }
    // gök geçişi (dither) de paletten
    const mix = lobbyV2Art('pc', { sel: 'survivor', sky: { from: 'dawn', to: 'night', mix: 0.5 }, t: 3 });
    expect(offPalette(mix.back)).toEqual([]);
  });

  it('aynı durum → aynı kare', () => {
    const a = lobbyV2Art('pc', st('survivor', 2.7)),
      b = lobbyV2Art('pc', st('survivor', 2.7));
    expect(Buffer.from(a.back).equals(Buffer.from(b.back))).toBe(true);
    expect(Buffer.from(a.front).equals(Buffer.from(b.front))).toBe(true);
  });

  it('gökyüzü moda göre değişir, seçili sıra kareyi değiştirir', () => {
    const g = LOBBY_V2_LAYOUT.pc.glass,
      px = (f: ReturnType<typeof lobbyV2Art>) => hex(f.back, (8 * f.w + g.x + 30) * 4);
    const set = new Set(LANE_MODES.map((m) => px(lobbyV2Art('pc', st(m)))));
    expect(set.size).toBe(3);
  });

  it('yerleşim tuvalde; turnike sıranın solunda, kuyruk turnikenin sağında, cam sağda', () => {
    for (const kind of ['pc', 'phone'] as LobbyKind[]) {
      const L = LOBBY_V2_LAYOUT[kind];
      for (const b of [
        L.glass,
        L.corridor,
        L.elevator,
        L.logo,
        L.plaque,
        L.directory,
        L.desk,
        L.bubble,
        L.deskTap,
      ])
        expect(inside(b, L.w, L.h), kind).toBe(true);
      for (const b of Object.values(L.hud)) expect(inside(b, L.w, L.h), kind).toBe(true);
      expect(L.glass.x + L.glass.w).toBe(L.w);
      expect(L.corridor.x).toBe(0);
      expect(L.lanes.map((l) => l.mode)).toEqual([...LANE_MODES]);
      for (const l of L.lanes) {
        expect(inside(l.plate, L.w, L.h)).toBe(true);
        expect(l.feet[0].x - SPRITE_FOOT.x + 12).toBeGreaterThanOrEqual(l.turn.x + l.turn.w); // kahraman turnikenin sağında
        for (const p of l.feet) expect(p.x).toBeLessThan(L.glass.x);
        expect(l.mat.x + l.mat.w).toBeLessThanOrEqual(L.glass.x);
      }
      // sıralar yukarıdan aşağı, üst üste binmez
      for (let i = 1; i < L.lanes.length; i++) expect(L.lanes[i].y).toBeGreaterThan(L.lanes[i - 1].y);
      expect(L.more.length).toBe(kind === 'phone' ? 3 : 0);
    }
  });
});

describe("lobi v2 sprite'ları (danışman + kuyruk figüranı)", () => {
  it('40×34, paletten, dış kenar #15171c, ayak altı boş', () => {
    expect(LOBBY_V2_SPRITES).toEqual(['lobby_clerk_0', 'lobby_crowd_a_0', 'lobby_crowd_b_0']);
    for (const n of LOBBY_V2_SPRITES) {
      const s = lobbyV2Sprite(n)!;
      expect([s.w, s.h]).toEqual([SPRITE_W, SPRITE_H]);
      expect(offPalette(s.px), n).toEqual([]);
      const op = (x: number, y: number) =>
        x >= 0 && y >= 0 && x < s.w && y < s.h && s.px[(y * s.w + x) * 4 + 3] > 0;
      let opaque = 0;
      for (let y = 0; y < s.h; y++)
        for (let x = 0; x < s.w; x++) {
          if (!op(x, y)) continue;
          opaque++;
          const edge = !op(x - 1, y) || !op(x + 1, y) || !op(x, y - 1) || !op(x, y + 1);
          if (edge) expect(hex(s.px, (y * s.w + x) * 4), `${n} (${x},${y})`).toBe(OUTLINE);
        }
      expect(opaque).toBeGreaterThan(150);
      for (let y = SPRITE_FOOT.y + 2; y < s.h; y++)
        for (let x = 0; x < s.w; x++) expect(op(x, y)).toBe(false);
      // ayak çizgisinde gövde var
      expect([...Array(s.w).keys()].some((x) => op(x, SPRITE_FOOT.y))).toBe(true);
    }
    expect(lobbyV2Sprite('yok')).toBeNull();
  });
});
