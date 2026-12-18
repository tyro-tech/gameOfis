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
  HERO_H,
  GATE_EDGE,
  GATE_LW_MAX,
  gateRow,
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

  it('gökyüzü moda göre değişir (iki camda da)', () => {
    for (const side of ['glassL', 'glassR'] as const) {
      const g = LOBBY_V2_LAYOUT.pc[side],
        px = (f: ReturnType<typeof lobbyV2Art>) => hex(f.back, ((g.y + 20) * f.w + g.x + 40) * 4);
      expect(new Set(LANE_MODES.map((m) => px(lobbyV2Art('pc', st(m))))).size, side).toBe(LANE_MODES.length);
    }
  });

  it('yerleşim: asansör ortada, iki yanı cam, danışma sağında, turnikeler karşısında, sıra önünde', () => {
    for (const kind of ['pc', 'phone'] as LobbyKind[]) {
      const L = LOBBY_V2_LAYOUT[kind],
        ex = L.elevator.x + L.elevator.w / 2;
      for (const b of [L.glassL, L.glassR, L.core, L.elevator, L.sign, L.plaque, L.desk, L.bubble, L.deskTap])
        expect(inside(b, L.w, L.h), kind).toBe(true);
      for (const b of Object.values(L.hud)) expect(inside(b, L.w, L.h), kind).toBe(true);
      // asansör yatayda ortada, çekirdeğin içinde; camlar iki yanında, kenara kadar, aynı yükseklikte
      expect(Math.abs(ex - L.w / 2), kind).toBeLessThanOrEqual(1);
      expect(L.glassL.x).toBe(0);
      expect(L.glassL.x + L.glassL.w).toBe(L.core.x);
      expect(L.glassR.x).toBe(L.core.x + L.core.w);
      expect(L.glassR.x + L.glassR.w).toBe(L.w);
      expect([L.glassL.y, L.glassL.h]).toEqual([L.glassR.y, L.glassR.h]);
      expect(L.glassL.y + L.glassL.h).toBe(L.wallY);
      expect(L.elevator.y + L.elevator.h).toBe(L.wallY);
      // danışma asansörün sağında, arka duvarın önünde, turnikelerden geride
      expect(L.desk.x).toBeGreaterThanOrEqual(L.core.x + L.core.w);
      expect(L.desk.y).toBeGreaterThan(L.wallY);
      expect(L.desk.y + L.desk.h).toBeLessThan(L.gateY);
      expect(L.clerk.y).toBeLessThan(L.desk.y + L.desk.h); // bankonun arkasında
      // turnikeler: veriden (2026-12-18: Hikâye, Survivor; FM mod değil); blok asansörün karşısında ortalı
      expect(L.lanes.map((l) => l.mode)).toEqual([...LANE_MODES]);
      const g0 = L.lanes[0].gate,
        g2 = L.lanes[L.lanes.length - 1].gate;
      expect(Math.abs((g0.x + g2.x + g2.w) / 2 - ex), kind).toBeLessThanOrEqual(1);
      for (const l of L.lanes) {
        expect(inside(l.plate, L.w, L.h)).toBe(true);
        expect(inside(l.mat, L.w, L.h)).toBe(true);
        expect(l.feet).toHaveLength(1); // her sırada tek karakter
        const ft = l.feet[0];
        expect(ft.y).toBeGreaterThan(L.gateY); // kuyruk kapının önünde
        expect(ft.x).toBeGreaterThanOrEqual(l.gate.x);
        expect(ft.x).toBeLessThan(l.gate.x + l.gate.w);
        expect(ft.y - SPRITE_FOOT.y + SPRITE_H).toBeLessThanOrEqual(L.hud.card.y + 4);
        expect(l.plate.y + l.plate.h).toBeLessThan(L.gateY);
      }
      // geçit bir insan genişliğinde (omuz ~14 px), kapı ≈ 1,0–1,1× insan boyu
      expect(g0.w).toBeGreaterThanOrEqual(16);
      expect(L.gateY - g0.y).toBeGreaterThanOrEqual(HERO_H + 5);
      expect(L.elevator.h / HERO_H).toBeGreaterThan(1.25);
      expect(L.elevator.h / HERO_H).toBeLessThan(1.4);
      // telefonda üst HUD bandı boş (sanat altında başlar)
      if (kind === 'phone') expect(L.glassL.y).toBe(L.top);
      expect(L.hud.badge.y + L.hud.badge.h).toBeLessThanOrEqual(kind === 'phone' ? L.top : L.h);
    }
  });

  it('ön katman yalnız turnike bloğu (kapı çizgisi ve lento arası)', () => {
    for (const kind of ['pc', 'phone'] as LobbyKind[]) {
      const f = lobbyV2Art(kind, st('survivor')),
        L = f.layout;
      let n = 0;
      for (let y = 0; y < f.h; y++)
        for (let x = 0; x < f.w; x++)
          if (f.front[(y * f.w + x) * 4 + 3]) {
            n++;
            expect(y, kind).toBeGreaterThanOrEqual(L.lanes[0].gate.y - 1);
            expect(y, kind).toBeLessThanOrEqual(L.gateY + 1);
          }
      expect(n).toBeGreaterThan(200);
    }
  });
});

// T29: turnike sırası (sayı veriden, genişlik ekrandan); varsayılan çağrı bugünkü yerleşim
describe('turnike sırası (T29)', () => {
  it('ekran verilmezse bugünkü sıra birebir', () => {
    expect(gateRow('phone', ['story', 'survivor', 'overtime'])).toMatchObject({
      x0: 22,
      ped: 5,
      lw: 22,
      gap: 0,
    });
    expect(gateRow('pc', ['story', 'survivor', 'overtime'])).toMatchObject({
      x0: 112,
      ped: 6,
      lw: 24,
      gap: 0,
    });
  });
  it('geniş ekranda geçit tavana kadar, artan yer iç pedestala; sıra ekranda ve ortalı', () => {
    for (const modes of [
      ['story', 'survivor', 'overtime'],
      ['story', 'survivor'],
    ] as const)
      for (const availW of [130, 134, 143, 187.5, 195, 260]) {
        const R = gateRow('phone', modes, availW),
          n = modes.length,
          w = n * R.lw + (n + 1) * R.ped + (n - 1) * R.gap,
          a = 65 - availW / 2,
          tag = `${n}/${availW}`;
        expect(R.lw, tag).toBeLessThanOrEqual(GATE_LW_MAX.phone);
        expect(R.x0, tag).toBeGreaterThanOrEqual(a + GATE_EDGE - 1);
        expect(R.x0 + w, tag).toBeLessThanOrEqual(a + availW - GATE_EDGE + 1);
        expect(Math.abs(R.x0 + w / 2 - 65), tag).toBeLessThanOrEqual(1);
        if (R.lw < GATE_LW_MAX.phone) expect(R.gap, tag).toBe(0);
      }
  });
  it('plaka yazısı isterse geçit genişler (ekran dar olsa da)', () => {
    expect(gateRow('phone', ['story', 'survivor', 'overtime'], 130, 40).lw).toBe(40);
    expect(gateRow('pc', ['story', 'survivor', 'overtime'], 320, 41).lw).toBe(41);
  });
  it('2 turnike: paletten, ön katman yalnız turnike bloğu, tek seçili okuyucu', () => {
    for (const kind of ['pc', 'phone'] as LobbyKind[]) {
      const row = gateRow(kind, ['story', 'survivor'], kind === 'pc' ? 320 : 195),
        f = lobbyV2Art(kind, { ...st('survivor'), open: true }, undefined, undefined, row),
        L = f.layout;
      expect(L.lanes.map((l) => l.mode)).toEqual(['story', 'survivor']);
      expect(offPalette(f.back), kind).toEqual([]);
      expect(offPalette(f.front), kind).toEqual([]);
      for (let y = 0; y < f.h; y++)
        for (let x = 0; x < f.w; x++)
          if (f.front[(y * f.w + x) * 4 + 3]) {
            expect(y, kind).toBeGreaterThanOrEqual(L.lanes[0].gate.y - 1);
            expect(y, kind).toBeLessThanOrEqual(L.gateY + 1);
          }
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
