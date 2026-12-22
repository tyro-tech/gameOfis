import { describe, expect, it } from 'vitest';
import { LobbyPainter, liftAt, lobbyArt, lobbyKey, LIFT_PERIOD, type LobbyFrame } from './lobby-art';
import {
  FOOT_ROOM,
  GATE_EDGE,
  GATE_LW_MAX,
  HERO_H,
  LOBBY_LAYOUT,
  gateRow,
  type Box,
  type LobbyKind,
} from './lobby-layout';
import {
  CLERK_H,
  CLERK_W,
  LANE_VISITORS,
  VISITORS,
  VISITOR_FRAMES,
  VISITOR_H,
  VISITOR_W,
  clerkForm,
  clerkFrame,
  visitor,
} from './lobby-people';
import { LANE_MODES, MODE_SKY } from '../ui/menu-art';
import { OUTLINE } from '../ui/pixelkit';

const KINDS: LobbyKind[] = ['pc', 'phone'];
const hex = (d: Uint8ClampedArray, i: number) =>
  '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
const st = (sel: (typeof LANE_MODES)[number], t = 1.2) => ({
  sel,
  sky: { from: MODE_SKY[sel], to: MODE_SKY[sel], mix: 1 },
  t,
});
const inside = (b: Box, w: number, h: number) => b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h;
const same = (a: Uint8ClampedArray, b: Uint8ClampedArray) => Buffer.from(a).equals(Buffer.from(b));
/** kutudaki ortalama renk [r, g, b] (dolgusuz kare) */
const mean = (f: LobbyFrame, b: Box) => {
  const s = [0, 0, 0];
  let n = 0;
  for (let y = b.y; y < b.y + b.h; y++)
    for (let x = b.x; x < b.x + b.w; x++, n++)
      for (let c = 0; c < 3; c++) s[c] += f.back[(y * f.backW + x) * 4 + c];
  return s.map((v) => v / n);
};

describe('lobi sahnesi', () => {
  it('tuval boyları değişmez: PC 320×180, telefon 130×282 (SE uzatması yalnız telefonda)', () => {
    expect(lobbyArt('pc', st('story'))).toMatchObject({ w: 320, h: 180 });
    expect(lobbyArt('phone', st('story'))).toMatchObject({ w: 130, h: 282 });
    expect(lobbyArt('phone', st('story'), 333)).toMatchObject({ w: 130, h: 333 });
    expect(lobbyArt('pc', st('story'), 333).h).toBe(180);
  });

  it('arka katman opak (her mod, açık kapı, gökyüzü geçişi, gece)', () => {
    for (const kind of KINDS)
      for (const s of [
        { ...st('story'), open: true },
        st('survivor', 9.4),
        { sel: 'survivor' as const, sky: { from: 'dawn' as const, to: 'noon' as const, mix: 0.5 }, t: 3 },
        { sel: 'story' as const, sky: { from: 'night' as const, to: 'night' as const, mix: 1 }, t: 3 },
      ]) {
        const f = lobbyArt(kind, s);
        let clear = 0;
        for (let i = 3; i < f.back.length; i += 4) if (f.back[i] !== 255) clear++;
        expect(clear, kind).toBe(0);
      }
  });

  it('aynı durum → aynı kare; saklanan taban sonraki kareyi kirletmez', () => {
    const p = new LobbyPainter('phone'),
      a = p.paint(st('survivor', 2.7)),
      back = a.back.slice(),
      front = a.front.slice();
    p.paint({ ...st('story', 9.6), prev: 'survivor', since: 0.1, open: true });
    const b = p.paint(st('survivor', 2.7)),
      c = lobbyArt('phone', st('survivor', 2.7));
    expect(same(back, b.back)).toBe(true);
    expect(same(front, b.front)).toBe(true);
    expect(same(back, c.back)).toBe(true);
  });

  it('gökyüzü ve zemindeki ışık moda göre değişir', () => {
    for (const kind of KINDS) {
      const L = LOBBY_LAYOUT[kind],
        glass = { x: L.core.x - 14, y: 30, w: 8, h: 10 },
        floor = { x: 4, y: L.h - 20, w: L.w - 8, h: 14 },
        [dawn, noon] = (['story', 'survivor'] as const).map((m) => lobbyArt(kind, st(m)));
      // sabah sıcak, gündüz mavi
      const warm = (q: number[]) => q[0] - q[2];
      expect(warm(mean(dawn, glass)), kind).toBeGreaterThan(warm(mean(noon, glass)) + 20);
      expect(warm(mean(dawn, floor)), kind).toBeGreaterThan(warm(mean(noon, floor)) + 8);
    }
  });

  it('seçili şerit yeşil, kanadı açık; öteki kapalı', () => {
    for (const kind of KINDS)
      LANE_MODES.forEach((m, i) => {
        const f = lobbyArt(kind, st(m)),
          glass = (k: number) => {
            const g = f.layout.lanes[k].gate,
              F = f.frontBox;
            let n = 0;
            // geçidin ortasındaki sütunlar: kapalı kanat burada birleşir
            for (let y = g.y + 12; y < f.layout.gateY; y++)
              for (let x = g.x + (g.w >> 1) - 4; x < g.x + (g.w >> 1) + 4; x++)
                if (f.front[((y - F.y) * F.w + x - F.x) * 4 + 3]) n++;
            return n;
          },
          green = (k: number) => {
            const q = mean(f, f.layout.lanes[k].mat);
            return q[1] - (q[0] + q[2]) / 2;
          };
        expect(glass(i), `${kind}/${m}`).toBe(0);
        expect(glass(1 - i), `${kind}/${m}`).toBeGreaterThan(20);
        expect(green(i), `${kind}/${m}`).toBeGreaterThan(green(1 - i) + 5);
      });
  });

  it('kanat seçimden sonra kademe kademe döner', () => {
    const p = new LobbyPainter('phone'),
      seen = [0, 0.08, 0.15, 0.4].map((since) =>
        Buffer.from(p.paint({ ...st('survivor'), prev: 'story', since }).front).toString('base64'),
      );
    expect(new Set(seen).size).toBe(4);
  });

  it('asansör turu: 24 → 0, kapı aralanır, geri çıkar; kat tek yönde sayar', () => {
    let last = liftAt(0),
      wide = 1;
    const floors = new Set<number>();
    for (let t = 0; t < LIFT_PERIOD; t += 0.05) {
      const l = liftAt(t);
      expect(l.floor).toBeGreaterThanOrEqual(0);
      expect(l.floor).toBeLessThanOrEqual(24);
      if (l.dir && last.dir === l.dir) expect((l.floor - last.floor) * l.dir).toBeGreaterThanOrEqual(0);
      if (l.gap > 1) expect(l.floor).toBe(0); // kapı yalnız lobide açılır
      wide = Math.max(wide, l.gap);
      floors.add(l.floor);
      last = l;
    }
    expect(floors.size).toBe(25);
    expect(wide).toBeGreaterThan(5);
  });

  it('kare anahtarı: bekleyen ekranda saniyede en çok 14 çizim', () => {
    const keys = new Set<string>();
    for (let t = 0; t < 1; t += 1 / 60) keys.add(lobbyKey(st('survivor', t)));
    expect(keys.size).toBeLessThanOrEqual(14);
    expect(lobbyKey(st('survivor'))).not.toBe(lobbyKey(st('story')));
    expect(lobbyKey(st('survivor'))).not.toBe(lobbyKey({ ...st('survivor'), open: true }));
  });

  it('yerleşim: asansör ortada, iki yanı cam, danışma sağında, turnikeler karşısında, sıra önünde', () => {
    for (const kind of ['pc', 'phone'] as LobbyKind[]) {
      const L = LOBBY_LAYOUT[kind],
        ex = L.elevator.x + L.elevator.w / 2;
      for (const b of [L.glassL, L.glassR, L.core, L.elevator, L.sign, L.lift, L.desk, L.bubble, L.deskTap])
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
        expect(ft.y + FOOT_ROOM).toBeLessThanOrEqual(L.hud.card.y + 4);
        expect(l.plate.y + l.plate.h).toBeLessThan(L.gateY);
      }
      // geçit bir insan genişliğinde (omuz ~14 px); lento insan boyundan, asansör kapısı insandan belirgin yüksek
      expect(g0.w).toBeGreaterThanOrEqual(16);
      expect(L.gateY - g0.y).toBeGreaterThan(HERO_H);
      expect(L.elevator.h / HERO_H).toBeGreaterThan(1.2);
      expect(L.elevator.h / HERO_H).toBeLessThan(1.4);
      // ziyaretçi kahramanın yarım adım gerisinde, kart bölgesine inmez
      for (const l of L.lanes) expect(l.mate.y).toBeLessThan(l.feet[0].y);
      expect(L.hud.badge.y + L.hud.badge.h).toBeLessThanOrEqual(kind === 'phone' ? L.top : L.h);
    }
  });

  it('ön katman yalnız turnike bloğu (lento ile kapı çizgisi arası)', () => {
    for (const kind of KINDS)
      for (const w of [undefined, kind === 'pc' ? 320 : 195]) {
        const f = lobbyArt(
            kind,
            st('survivor'),
            undefined,
            undefined,
            w ? gateRow(kind, LANE_MODES, w) : undefined,
          ),
          L = f.layout,
          F = f.frontBox;
        expect(f.front.length).toBe(F.w * F.h * 4);
        expect(F.y).toBeGreaterThanOrEqual(L.lanes[0].gate.y - 1);
        expect(F.y + F.h - 1).toBeLessThanOrEqual(L.gateY + 1);
        let n = 0;
        for (let i = 3; i < f.front.length; i += 4) if (f.front[i]) n++;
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
});

describe('lobi figürleri', () => {
  const edgeOk = (px: Uint8ClampedArray, w: number, h: number, rows = h) => {
    const op = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 0;
    let n = 0,
      edge = 0,
      dark = 0;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < w; x++) {
        if (!op(x, y)) continue;
        n++;
        if (op(x - 1, y) && op(x + 1, y) && op(x, y - 1) && op(x, y + 1)) continue;
        edge++;
        if (hex(px, (y * w + x) * 4) === OUTLINE) dark++;
      }
    return { n, ratio: dark / edge };
  };
  it('ziyaretçiler saha ölçüsünde: 64×60, dış kenar #15171c, ayak taban çizgisinde, insan boyunda', () => {
    for (const name of VISITORS)
      for (let i = 0; i < VISITOR_FRAMES; i++) {
        const px = visitor(name, i)!;
        expect(px.length).toBe(VISITOR_W * VISITOR_H * 4);
        const e = edgeOk(px, VISITOR_W, VISITOR_H);
        expect(e.n, name).toBeGreaterThan(350);
        expect(e.ratio, `${name} ${i}`).toBe(1);
        const rows: number[] = [];
        for (let y = 0; y < VISITOR_H; y++)
          for (let x = 0; x < VISITOR_W; x++) if (px[(y * VISITOR_W + x) * 4 + 3]) rows[y] = 1;
        const top = rows.findIndex(Boolean);
        expect(rows.length - 1, `${name} ${i} ayak`).toBe(46);
        expect(47 - top, `${name} ${i} boy`).toBeGreaterThanOrEqual(HERO_H - 3);
        expect(47 - top, `${name} ${i} boy`).toBeLessThanOrEqual(HERO_H + 3);
      }
    expect(visitor('yok', 0)).toBeNull();
  });
  it('her şeridin iki ayrı ziyaretçisi var; mesai ve görüşme karışmaz', () => {
    for (const m of LANE_MODES) {
      const [a, b] = LANE_VISITORS[m];
      expect(a).not.toBe(b);
      expect(VISITORS).toEqual(expect.arrayContaining([a, b]));
    }
    expect(LANE_VISITORS.story.some((v) => LANE_VISITORS.survivor.includes(v))).toBe(false);
  });
  it('danışman: gövde ve eller çizilir, form damgalanınca gider, döngü kapanır', () => {
    for (let k = 0; k < 14; k++) {
      const f = clerkFrame(k);
      expect(f.body.length).toBeGreaterThanOrEqual(CLERK_W * CLERK_H * 4);
      expect(f.hands.length).toBe(f.body.length);
      expect(edgeOk(f.hands, CLERK_W, CLERK_H).n).toBeGreaterThan(80);
    }
    expect(clerkFrame(14)).toBe(clerkFrame(0));
    const seq = Array.from({ length: 14 }, (_, k) => clerkForm(k));
    expect(seq[0]?.mark).toBe(false);
    expect(seq[6]?.mark).toBe(true);
    expect(seq.some((f) => f && f.fall > 0)).toBe(true);
    expect(seq[12]).toBeNull();
  });
});
