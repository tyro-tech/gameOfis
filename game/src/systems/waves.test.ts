import { describe, expect, it } from 'vitest';
import { BAL, paceOf, spawnEaseMul, spawnGap, waveSize } from './balance';
import { STEP } from './loop';
import { ED } from '../data';
import {
  formOf,
  gateAngles,
  groupsOn,
  memberXp,
  warnIcon,
  WaveDirector,
  wavesCfg,
  type WaveWarn,
} from './waves';
import { ZONE_ICON_FRAMES } from '../art/office-art';
import { doorsNear, nearestDoor, planBlock } from './floor-plan';
import { atDoor, clampOut, clearOf, DOOR_SPAWN, inView, pickDoor, ringPoint, type Eye } from './gate-door';
import { spawnDist } from './spawn-ring';
import { Rng } from './rng';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { goldSrc } from './bullion';
import { wavesStep } from './waves-fx';
import type { GateDoor, WaveDirector as WaveDir, WaveWin } from './waves';

const W = wavesCfg(),
  SC = paceOf().scale;

interface SimOpts {
  secs: number;
  seed?: number;
  /** canlı boss var mı (oyun saati t) */
  bossAt?: (t: number) => boolean;
  /** çizelgedeki boss anları (oyun sn) */
  bossT?: number[];
  /** işe alışma çarpanı (sahnedeki gibi doğma aralığını böler) */
  ease?: boolean;
  /** pencere açılırken ana tip (sahnede pickType); yoksa biçim formDef */
  lead?: () => string;
  /** E2: her adımda dökümden sonra (uyarı denetimi) */
  each?: (d: WaveDirector, t: number, rt: number, bossOn: boolean) => void;
  /** veri yerine (E2: uyarısız karşılaştırma) */
  cfg?: typeof W;
  /** F6S: yönetmen kurulunca (kapı bağlama) */
  bind?: (d: WaveDirector) => void;
}

/**
 * Sahnenin doğuş döngüsünün saf kopyası (GameScene.step "spawn"): eski sayaç `spawnT`, dalga `waveSize`.
 * legacy = eski kipte doğan; wander + group = grup kipinde doğan. Tavan yok (220 sahnede iki kipte de aynı keser).
 */
function sim(o: SimOpts) {
  const d = new WaveDirector(o.seed ?? 1, o.cfg);
  o.bind?.(d);
  let t = 0,
    rt = 0,
    spawnT = 0.6,
    legacy = 0,
    wander = 0,
    group = 0;
  const pours: {
    rt: number;
    t: number;
    n: number;
    gate: number;
    form: string;
    win: object;
    door: unknown;
  }[] = [];
  const steps = Math.round(o.secs / STEP);
  for (let i = 0; i < steps; i++) {
    rt += STEP;
    const bossOn = !!o.bossAt?.(t);
    if (!bossOn) t += STEP * SC; // boss saati tutar
    spawnT -= STEP;
    if (spawnT <= 0) {
      const n = waveSize(t);
      legacy += n;
      // sahne (waves-fx wavesFeed): boss canlı ya da preBoss içinde boss → grup payı gezgine
      const soon = (o.bossT ?? []).some((x) => x > t && x <= t + W.preBoss * SC);
      wander += d.feed(n, bossOn || soon, t);
      spawnT = spawnGap(t) / (o.ease ? spawnEaseMul(t) : 1);
    }
    for (const p of d.step(t, {
      bossOn,
      bossIn: (a, b) => (o.bossT ?? []).some((x) => x > a && x <= b),
      lead: o.lead,
    })) {
      group += p.n;
      pours.push({ rt, t, n: p.n, gate: p.gate, form: p.win.form, win: p.win, door: p.win.door });
    }
    o.each?.(d, t, rt, bossOn);
  }
  return { d, legacy, wander, group, total: wander + group, pours };
}

/** sırayla pack, stream, spread ana tipi (sahnede pickType seçer) */
function cycle() {
  const ts = ['yalaka', 'zombie', 'cal'];
  let i = 0;
  return () => ts[i++ % ts.length];
}

describe('grup doğuşu: biçim eşlemesi', () => {
  it('her biçim tanımlı, eşlemedeki adlar geçerli, dolgu ana tip olmaz', () => {
    for (const f of ['pack', 'spread', 'stream']) {
      const F = W.forms[f];
      expect(F.arc).toBeGreaterThan(0);
      expect(F.r).toBeGreaterThan(0);
      expect(F.flow[0]).toBeLessThanOrEqual(F.flow[1]);
    }
    expect(W.forms.pack.arc).toBeLessThan(W.forms.spread.arc);
    expect(W.forms.stream.flow[0]).toBeGreaterThanOrEqual(W.forms.spread.flow[1]);
    for (const [ty, f] of Object.entries(W.form)) {
      expect(W.forms[f], ty).toBeDefined();
      expect(ED[ty], ty).toBeDefined();
      expect(W.filler).not.toContain(ty);
    }
    for (const ty of W.filler) expect(ED[ty], ty).toBeDefined();
    expect(W.forms[W.formDef]).toBeDefined();
  });
  it('tip → biçim: yalaka pack, zombi stream, takvim spread, eşlemesiz formDef', () => {
    expect(formOf('yalaka')).toBe('pack');
    expect(formOf('zombie')).toBe('stream');
    expect(formOf('cal')).toBe('spread');
    expect(formOf('bilinmeyen')).toBe(W.formDef);
    expect(formOf(null)).toBe(W.formDef);
  });
  it('aynı tohum + aynı tip sırası: aynı kaynak, biçim ve döküm sırası', () => {
    const a = sim({ secs: 180, seed: 9, lead: cycle() }),
      b = sim({ secs: 180, seed: 9, lead: cycle() });
    expect(a.d.order).toEqual(b.d.order);
    expect(a.pours).toEqual(b.pours);
  });
});

describe('grup doğuşu: bayrak', () => {
  it('?groups=0 kapatır, ?groups=1 açar, yoksa veri', () => {
    expect(groupsOn('?test&groups=0')).toBe(false);
    expect(groupsOn('?groups=1&seed=3')).toBe(true);
    expect(groupsOn('?test', { ...W, on: 0 })).toBe(false);
    expect(groupsOn('?test', { ...W, on: 1 })).toBe(true);
    expect(groupsOn('?groupsX=0', { ...W, on: 1 })).toBe(true);
  });
  it('veri bloğu balance.json waves altında, sayılar aralıkta', () => {
    expect(BAL.waves.share).toBeGreaterThan(0);
    expect(BAL.waves.share).toBeLessThan(1);
    expect(BAL.waves.gates[0]).toBeGreaterThanOrEqual(3);
    expect(BAL.waves.gates[1]).toBeLessThanOrEqual(4);
    expect(BAL.waves.perHour).toEqual([2, 3]);
  });
});

describe('grup doğuşu: bütçe eşitliği', () => {
  for (const ease of [false, true])
    for (const seed of [1, 2, 7, 42, 9001])
      it(`60 sn'de doğan sayı eski kiple eşit (±%2) · tohum ${seed}${ease ? ' · işe alışma' : ''}`, () => {
        const r = sim({ secs: 60, seed, ease });
        expect(r.legacy).toBeGreaterThan(40);
        expect(Math.abs(r.total - r.legacy) / r.legacy).toBeLessThanOrEqual(0.02);
        expect(r.group).toBeGreaterThan(r.wander); // grup payı baskın (share 0,75)
      });
  it('tam gün (180 sn) toplam eşit (±%2), kasa saat sonunda boşalır (< 1)', () => {
    const r = sim({ secs: 180, seed: 3 });
    expect(Math.abs(r.total - r.legacy) / r.legacy).toBeLessThanOrEqual(0.02);
    expect(r.d.fund).toBeLessThan(1);
  });
  it('boss canlıyken grup yok, pay gezgine; boss sonrası kasa döner (toplam yine eşit ±%2)', () => {
    // 12:00'de (t 300) 15 gerçek sn boss: saat durur; ölçüm 14:00'te biter (60 + 15 + 40 sn)
    let left = 15 / STEP;
    const r = sim({
      secs: 115,
      seed: 5,
      bossT: [300],
      bossAt: (t) => t >= 300 && left-- > 0,
    });
    const inBoss = r.pours.filter((p) => p.t >= 300 && p.t < 300.001);
    expect(inBoss).toEqual([]);
    expect(Math.abs(r.total - r.legacy) / r.legacy).toBeLessThanOrEqual(0.02);
  });
});

describe('grup doğuşu: ritim', () => {
  const r = sim({ secs: 180, seed: 11 });
  it('saat başında mola: ilk rest gerçek sn grup yok', () => {
    const rest = W.rest * SC;
    // saat sınırını geçen adımdaki döküm önceki saatin son penceresidir (ph < bir adım)
    for (const p of r.pours) {
      const ph = p.t % W.hourT;
      if (ph > STEP * SC + 1e-6) expect(ph).toBeGreaterThanOrEqual(rest - 1e-6);
    }
  });
  it('her oyun saatinde 2–3 grup (pencere), ardışık iki grup aynı kapıdan değil', () => {
    expect(r.d.order.length).toBeGreaterThanOrEqual(2 * 9);
    expect(r.d.order.length).toBeLessThanOrEqual(3 * 9);
    for (let i = 1; i < r.d.order.length; i++) expect(r.d.order[i]).not.toBe(r.d.order[i - 1]);
    const byHour = new Map<number, Set<number>>();
    // pencere sayısı = saatte farklı kapı değişimi; dökümler saat içinde en çok 3 kapı geçişi
    let prev = -1,
      runs = 0;
    for (const p of r.pours) {
      const h = Math.floor(p.t / W.hourT - 1e-9);
      if (!byHour.has(h)) byHour.set(h, new Set());
      if (p.gate !== prev) runs++;
      prev = p.gate;
      byHour.get(h)!.add(p.gate);
    }
    expect(runs).toBeLessThanOrEqual(r.d.order.length);
    for (const s of byHour.values()) expect(s.size).toBeLessThanOrEqual(3);
  });
  it("boss'tan önce preBoss gerçek sn grup yok", () => {
    const B = 300,
      q = sim({ secs: 61, seed: 11, bossT: [B] });
    const pre = B - W.preBoss * SC;
    expect(q.pours.filter((p) => p.t > pre && p.t <= B)).toEqual([]);
    expect(q.d.fund).toBeGreaterThan(1); // atlanan pencerenin bütçesi boss sonrasına taşınır
  });
  it('dökülme süresi biçimin flow üst sınırını aşmaz (bir pencerenin ilk ve son dökümü)', () => {
    const q = sim({ secs: 180, seed: 5, lead: cycle() });
    let start = q.pours[0],
      last = q.pours[0];
    const spans: { s: number; form: string }[] = [];
    for (const p of q.pours.slice(1)) {
      if (p.gate !== last.gate || p.rt - last.rt > 1) {
        spans.push({ s: last.rt - start.rt, form: last.form });
        start = p;
      }
      last = p;
    }
    expect(new Set(spans.map((x) => x.form)).size).toBe(3);
    for (const x of spans) expect(x.s).toBeLessThanOrEqual(W.forms[x.form].flow[1] + 0.1);
    // stream pack'ten uzun sürer (ortalama)
    const avg = (f: string) => {
      const a = spans.filter((x) => x.form === f).map((x) => x.s);
      return a.reduce((u, v) => u + v, 0) / a.length;
    };
    expect(avg('stream')).toBeGreaterThan(avg('pack'));
  });
  it('biçimli gruplarla da doğan sayı eski kiple ±%2 (60 sn ve 180 sn)', () => {
    for (const secs of [60, 180])
      for (const seed of [1, 2, 3]) {
        const q = sim({ secs, seed, lead: cycle() });
        expect(Math.abs(q.total - q.legacy) / q.legacy).toBeLessThanOrEqual(0.02);
      }
  });
});

describe('grup doğuşu: tohum', () => {
  it('aynı tohum aynı kapılar ve aynı kaynak sırası', () => {
    const a = sim({ secs: 180, seed: 77 }),
      b = sim({ secs: 180, seed: 77 });
    expect(a.d.gates).toEqual(b.d.gates);
    expect(a.d.order).toEqual(b.d.order);
    expect(a.pours).toEqual(b.pours);
  });
  it('farklı tohum farklı kapı', () => {
    expect(sim({ secs: 1, seed: 77 }).d.gates).not.toEqual(sim({ secs: 1, seed: 78 }).d.gates);
  });
  it('kapı sayısı 3–4, açılar [0, 2π) ve birbirinden ayrık', () => {
    for (let s = 1; s <= 200; s++) {
      const g = gateAngles(new Rng(s));
      expect(g.length).toBeGreaterThanOrEqual(W.gates[0]);
      expect(g.length).toBeLessThanOrEqual(W.gates[1]);
      const step = (Math.PI * 2) / g.length;
      for (let i = 0; i < g.length; i++) {
        expect(g[i]).toBeGreaterThanOrEqual(0);
        expect(g[i]).toBeLessThan(Math.PI * 2);
        const nx = i + 1 < g.length ? g[i + 1] : g[0] + Math.PI * 2;
        expect(nx - g[i]).toBeGreaterThan(step * (1 - W.jit) - 1e-9);
      }
    }
  });
  it('bozuk girdi: NaN saat ve 0 bütçe sessizce yok sayılır', () => {
    const d = new WaveDirector(1);
    expect(d.feed(0, false, 0)).toBe(0);
    expect(d.feed(NaN, false, 0)).toBe(0);
    expect(d.step(NaN, { bossOn: false })).toEqual([]);
  });
  it('skipTo (devam et): geçmiş pencereler dökülmez, saat planı o saatten; geri/NaN yok sayılır', () => {
    const d = new WaveDirector(1);
    d.skipTo(150);
    d.skipTo(NaN);
    d.skipTo(50);
    // ilk adım 09:00'dan bu yana birikmiş grubu basmaz (kasa boş)
    expect(d.step(151, { bossOn: false })).toEqual([]);
  });
});

describe('grup uyarısı (E2)', () => {
  const WT = W.warn * SC;
  /** her pencere: ilk uyarı anı, ilk döküm anı (oyun sn) */
  function track(o: Omit<SimOpts, 'each'>) {
    const first = new Map<object, { warnT: number; rt: number; w: WaveWarn }>();
    let maxN = 0;
    const r = sim({
      ...o,
      each: (d, t, rt, bossOn) => {
        const ws = d.warnings(t, bossOn);
        maxN = Math.max(maxN, ws.length);
        for (const w of ws) if (!first.has(w.win)) first.set(w.win, { warnT: t, rt, w });
      },
    });
    return { r, first, maxN };
  }

  it('veri: warn 1,2 gerçek sn, en çok 3 rozet', () => {
    expect(W.warn).toBe(1.2);
    expect(W.warnMax).toBe(3);
  });
  it('uyarı dökülmeden 1,2 gerçek sn önce görünür (her pencere, bir adım payı)', () => {
    for (const seed of [1, 4, 9]) {
      const { r, first } = track({ secs: 180, seed, lead: cycle() });
      expect(first.size, `tohum ${seed}`).toBeGreaterThanOrEqual(2 * 9 - 1);
      for (const [win, f] of first) {
        const ps = (win as { ps: number }).ps;
        expect(ps - f.warnT, `tohum ${seed}`).toBeGreaterThanOrEqual(WT - STEP * SC - 1e-6);
        expect(ps - f.warnT, `tohum ${seed}`).toBeLessThanOrEqual(WT + 1e-6);
        expect(f.w.left).toBeCloseTo(ps - f.warnT, 6);
        expect(f.w.age).toBeCloseTo(WT - f.w.left, 6);
        expect(f.w.n).toBeGreaterThanOrEqual(1);
        // bu grubun ilk dökümü uyarıdan sonra, `ps`'de (rozet doğuştan önce; önceki grup o sırada dökülüyor olabilir)
        const own = r.pours.filter((p) => p.win === win);
        if (own.length) expect(own[0].t).toBeGreaterThanOrEqual(ps - 1e-9);
        if (own.length) expect(own[0].t - f.warnT).toBeGreaterThanOrEqual(WT - STEP * SC - 1e-6);
      }
    }
  });
  it('döküm akışı değişmez: uyarı açık ve kapalı (warn 0) aynı dökümler', () => {
    for (const seed of [1, 6]) {
      const a = sim({ secs: 180, seed, lead: cycle() }),
        b = sim({ secs: 180, seed, lead: cycle(), cfg: { ...W, warn: 0 } });
      expect(a.pours).toEqual(b.pours);
      expect(a.d.order).toEqual(b.d.order);
    }
  });
  it("boss canlıyken ve boss'tan preBoss gerçek sn önce uyarı yok", () => {
    let left = 15 / STEP;
    const B = 300,
      seenAt: number[] = [],
      inBoss: number[] = [];
    sim({
      secs: 115,
      seed: 5,
      lead: cycle(),
      bossT: [B],
      bossAt: (t) => t >= B && left-- > 0,
      each: (d, t, _rt, bossOn) => {
        const n = d.warnings(t, bossOn).length;
        if (n) seenAt.push(t);
        if (bossOn && n) inBoss.push(t);
      },
    });
    expect(seenAt.length).toBeGreaterThan(0);
    expect(inBoss).toEqual([]);
    expect(seenAt.filter((t) => t > B - W.preBoss * SC && t <= B)).toEqual([]);
    expect(new WaveDirector(5).warnings(50, true)).toEqual([]);
  });
  it('aynı anda en çok warnMax rozet', () => {
    const { maxN } = track({ secs: 180, seed: 2, lead: cycle() });
    expect(maxN).toBeGreaterThanOrEqual(1);
    expect(maxN).toBeLessThanOrEqual(W.warnMax);
  });
  it('ikon eşlemesi: yalaka/cal toplantı, wa mutfak, zombi asansör, bot sunucu, varsayılan asansör', () => {
    expect(warnIcon('yalaka')).toBe('meeting');
    expect(warnIcon('cal')).toBe('meeting');
    expect(warnIcon('wa')).toBe('kitchen');
    expect(warnIcon('zombie')).toBe('elevator');
    expect(warnIcon('bot')).toBe('server');
    expect(warnIcon('bilinmeyen')).toBe('elevator');
    expect(warnIcon(null)).toBe(W.iconDef);
    // F6M: kapının bölgesi tip eşlemesinin önüne geçer
    expect(warnIcon('yalaka', W, 'print')).toBe('print');
    expect(warnIcon('yalaka', W, null)).toBe('meeting');
  });
  it('eşlemedeki her ikonun office dokusunda karesi var (zone_<ikon>_0)', () => {
    for (const ic of [...Object.values(W.icon), W.iconDef])
      expect(ZONE_ICON_FRAMES).toContain(`zone_${ic}_0`);
    for (const ty of Object.keys(W.icon)) expect(ED[ty], ty).toBeDefined();
  });
  it('F6M kapı arayüzü: door kapı noktası ve bölgeyi verir; etiket alanı şimdilik boş', () => {
    const got: WaveWarn[] = [];
    sim({
      secs: 60,
      seed: 3,
      lead: () => 'yalaka',
      bind: (d) => (d.door = (g) => ({ x: g * 100, y: -50, zone: 'storage' })),
      each: (d, t, _rt, bossOn) => got.push(...d.warnings(t, bossOn)),
    });
    expect(got.length).toBeGreaterThan(0);
    for (const w of got) {
      expect(w.icon).toBe('storage');
      expect(w.door).toEqual({ x: w.gate * 100, y: -50, zone: 'storage' });
      expect(w.label).toBeNull();
    }
  });
});

describe('memberXp (G1)', () => {
  it('veri çarpanını döndürür, eksikse 1, negatifse 0', () => {
    expect(memberXp(W)).toBe(W.xpMul);
    expect(memberXp({ ...W, xpMul: 0.7 })).toBe(0.7);
    expect(memberXp({ ...W, xpMul: -1 })).toBe(0);
    const { xpMul: _x, ...rest } = W;
    expect(memberXp(rest as typeof W)).toBe(1);
  });
});

describe('grup kapısı (F6S)', () => {
  const PHONE = { w: 301.5, h: 655.5 },
    PC = { w: 960, h: 540 },
    C = DOOR_SPAWN;
  /** tohumlu rastgele oyuncu konumu + kapı açısı */
  function* samples(n: number, view: { w: number; h: number }) {
    const r = new Rng(77);
    for (let i = 0; i < n; i++)
      yield {
        seed: 1 + r.int(40),
        eye: { x: (r.next() * 2 - 1) * 2500, y: (r.next() * 2 - 1) * 2500, ...view } as Eye,
        a: r.next() * Math.PI * 2,
      };
  }

  it('seçilen kapı hep ekran dışında ve eski halka + pad kadar uzakta; oran ≥ %70 (eski kural ~%55)', () => {
    for (const view of [PHONE, PC]) {
      let n = 0,
        hit = 0,
        old = 0;
      for (const { seed, eye, a } of samples(1500, view)) {
        n++;
        const V = ringPoint(eye, a);
        if (nearestDoor(V.x, V.y, seed, 160)) old++;
        const d = pickDoor(a, eye, seed);
        if (!d) continue;
        hit++;
        expect(inView(eye, d.x, d.y, 16)).toBe(false);
        expect(clearOf(eye, d.x, d.y, C.pad - 1e-6)).toBe(true);
        expect(Math.hypot(d.x - V.x, d.y - V.y)).toBeLessThanOrEqual(C.snap + 1e-6);
      }
      expect(hit / n, `${view.w}×${view.h}`).toBeGreaterThanOrEqual(0.7);
      expect(hit / n).toBeGreaterThan(old / n);
    }
  });

  it('kapı ekran içindeyse (halkanın içinde) aday değil: grup halkadan doğar (null)', () => {
    let found = 0;
    for (const seed of [1, 2, 3, 5, 8, 13]) {
      for (let bi = -3; bi <= 3; bi++)
        for (const D of planBlock(bi, 2, seed).doors) {
          // oyuncu kapının solunda, kapı ekranın sağ kenarına 10 birim içeride; kapı açısı doğu (PC: halka kenar + 56)
          const eye = { x: D.x - (PC.w / 2 - 10), y: D.y, ...PC },
            V = ringPoint(eye, 0),
            snap = Math.hypot(V.x - D.x, V.y - D.y) + 1,
            near = doorsNear(V.x, V.y, seed, snap);
          if (
            !near.some((q) => q.x === D.x && q.y === D.y) ||
            near.some((q) => clearOf(eye, q.x, q.y, C.pad))
          )
            continue;
          found++;
          expect(inView(eye, D.x, D.y)).toBe(true);
          expect(nearestDoor(V.x, V.y, seed, snap)).not.toBeNull(); // eski kural (F6M rozet) buna oturuyordu
          expect(pickDoor(0, eye, seed, null, { ...C, snap })).toBeNull();
        }
    }
    expect(found).toBeGreaterThan(3);
  });

  it('doğuş kapının ardında, halkadaki biçim genişliğiyle (pack yumak, stream sıra, spread cephe); halkanın içine düşmez', () => {
    const r = new Rng(5);
    let n = 0;
    for (const { seed, eye, a } of samples(300, PHONE)) {
      const d = pickDoor(a, eye, seed);
      if (!d) continue;
      n++;
      const [ox, oy] = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[d.dir!];
      // merkez: kapının ardı (odanın içi / kaynağın arkası)
      const bx = d.x - ox * C.depth,
        by = d.y - oy * C.depth,
        b = Math.atan2(by - eye.y, bx - eye.x),
        D = Math.hypot(bx - eye.x, by - eye.y);
      const dev: Record<string, number[]> = { pack: [], stream: [], spread: [] };
      for (const form of ['pack', 'stream', 'spread'])
        for (let k = 0; k < 8; k++) {
          const F = W.forms[form],
            p = atDoor(d, form, k, r.next(), r.next(), F, eye),
            q = clampOut(eye, p);
          let th = Math.abs(Math.atan2(p.y - eye.y, p.x - eye.x) - b) % (2 * Math.PI);
          if (th > Math.PI) th = 2 * Math.PI - th;
          // halkadaki yay ve derinlik, kapı uzaklığında (dar küme yok: G1)
          expect(th).toBeLessThanOrEqual(F.arc * (Math.PI / 180) * 1.08 + 1e-9);
          const R = Math.hypot(p.x - eye.x, p.y - eye.y);
          expect(R).toBeGreaterThanOrEqual(D - 1e-6);
          expect(R).toBeLessThanOrEqual(D + F.r + 1e-6);
          dev[form].push(th);
          // eski asgari mesafe: halkanın içinde doğmaz, ekranda doğmaz
          expect(clearOf(eye, q.x, q.y, -1e-6)).toBe(true);
          expect(inView(eye, q.x, q.y)).toBe(false);
        }
      expect(Math.max(...dev.stream)).toBeLessThan(Math.max(...dev.spread));
    }
    expect(n).toBeGreaterThan(100);
  });

  it('rozetin kapısı = grubun çıktığı kapı (oyuncu yürürken de; tohumlu, aynı tohum aynı kapılar)', () => {
    const run = (seed: number) => {
      let px = 0,
        py = 0;
      const last = new Map<object, unknown>();
      let pours = 0,
        same = 0,
        doorPours = 0,
        firsts = 0,
        firstSame = 0;
      const seen = new Set<object>();
      const doors: string[] = [];
      sim({
        secs: 180,
        seed,
        lead: cycle(),
        bind: (d) => (d.door = (g, prev) => pickDoor(d.gates[g], { x: px, y: py, ...PC }, seed, prev)),
        each: (d, t, _rt, bossOn) => {
          px += 1.1; // oyuncu sağ alta yürür (adım başına)
          py += 0.6;
          for (const w of d.warnings(t, bossOn)) {
            expect(w.door).toBe(w.win.door);
            last.set(w.win, w.door);
          }
        },
      }).pours.forEach((p) => {
        const w = { door: p.door }; // dökümün kapısı (sahne bu adımda bunu okur)
        pours++;
        if (w.door) doorPours++;
        if (last.get(p.win) === w.door) same++;
        if (!seen.has(p.win) && last.has(p.win)) {
          seen.add(p.win);
          firsts++;
          if (last.get(p.win) === w.door) firstSame++;
        }
        doors.push(JSON.stringify(w.door));
      });
      return { pours, same, doorPours, doors, firsts, firstSame };
    };
    const a = run(4),
      b = run(4);
    expect(a.doors).toEqual(b.doors);
    expect(a.pours).toBeGreaterThan(10);
    expect(a.doorPours / a.pours).toBeGreaterThan(0.5);
    // grubun ilk üyesi rozetin son gösterdiği kapıdan çıkar; oyuncu kapıya doğru koşarsa kapı halkanın içine düşer ve
    // dökümün kalanı yeni kapıya/halkaya geçer (kapı ekranda doğuş vermez), o yüzden tüm dökümde eşik daha düşük
    expect(a.firsts).toBeGreaterThan(10);
    expect(a.firstSame / a.firsts).toBeGreaterThanOrEqual(0.95);
    expect(a.same / a.pours).toBeGreaterThanOrEqual(0.7);
  });

  it('pencere kapısı uygun kaldıkça aynı nesne (yapışma); ekrana girince bırakılır', () => {
    for (const { seed, eye, a } of samples(400, PC)) {
      const d = pickDoor(a, eye, seed);
      if (!d) continue;
      expect(pickDoor(a, { ...eye, x: eye.x + 3 }, seed, d)).toBe(d);
      // oyuncu kapıya yürüdü: kapı halkanın içinde → bırakılır
      const close = { ...eye, x: d.x - 40, y: d.y };
      expect(pickDoor(a, close, seed, d)).not.toBe(d);
    }
  });

  it('bozuk girdi: NaN, görüş yok, sıfır görüş → null; spawnDist ile uyumlu halka noktası', () => {
    expect(pickDoor(NaN, { x: 0, y: 0, ...PC }, 1)).toBeNull();
    expect(pickDoor(0, null, 1)).toBeNull();
    expect(pickDoor(0, { x: NaN, y: 0, ...PC }, 1)).toBeNull();
    expect(pickDoor(0, { x: 0, y: 0, w: 0, h: 0 }, 1)).toBeNull();
    const V = ringPoint({ x: 10, y: 20, ...PC }, 0);
    expect(V.x).toBeCloseTo(10 + spawnDist(PC.w, PC.h, 0), 9);
  });

  it('açık kapı listesi: yalnız oda kapısı, dökülmeden az önce ve bittikten az sonra', () => {
    const room = { x: 1, y: 2, room: true },
      mark = { x: 5, y: 6, room: false };
    let k = 0;
    const r = sim({
      secs: 60,
      seed: 2,
      lead: cycle(),
      bind: (d) => (d.door = () => (k++ % 2 ? room : mark)),
    });
    const wins = r.d['wins'] as unknown as {
      ps: number;
      e: number;
      door: unknown;
      gate: number;
      skip: boolean;
    }[];
    for (const w of wins.filter((w) => w.gate >= 0 && !w.skip)) {
      const at = r.d.openDoors((w.ps + w.e) / 2, 0.1, 0.1);
      expect(at.includes(room)).toBe(w.door === room);
      expect(at).not.toContain(mark);
      expect(r.d.openDoors(w.e + 1, 0.1, 0.1)).not.toContain(w.door);
    }
    expect(r.d.openDoors(NaN, 0, 0)).toEqual([]);
  });
});

describe('grup lideri altın işareti (F6W, waves-fx wavesStep)', () => {
  /**
   * F6S kapı doğuşu `spawnGate`'i atlıyordu: işaret orada olunca kapıdan doğan lider işaretsiz kalıyordu (altın şansı
   * norm'a düşüyordu). İşaret artık `wavesStep` içinde: lider tip (`mono` ya da dolgu) işaretlenir, kendi tipi
   * gelen üye işaretlenmez; kapıdan da halkadan da. Sahne: yalnız `wavesStep`in okuduğu kadar.
   */
  const LEAD = 'zombie',
    OWN = 'yalaka';
  function run(door: GateDoor | null, roll: number) {
    const made: (Enemy & { grp?: boolean })[] = [];
    const mk = (type: string) => {
      const e = { type, xp: 1 } as Enemy & { grp?: boolean };
      made.push(e);
      return e;
    };
    const win = {
      i: 0,
      s: 0,
      e: 9,
      gate: 0,
      lead: LEAD,
      form: 'pack',
      ps: 0,
      nHat: 6,
      k: 0,
      skip: false,
      nEst: -1,
      door,
    } as unknown as WaveWin;
    const wv = {
      cfg: W,
      gates: [0],
      ang: () => 0,
      nDoor: 0,
      step: () => [{ win, n: 6 }],
    } as unknown as WaveDir;
    const g = {
      t: 1,
      bosses: [],
      p: { x: 0, y: 0 },
      rng: { next: () => roll },
      timeline: { peek: () => [] },
      view: () => ({ w: 301.5, h: 655.5 }),
      full: () => false,
      waveType: () => OWN,
      spawnGate: (ty: string) => mk(ty),
      spawnRing: (ty: string) => mk(ty),
      spawn: (ty: string) => mk(ty),
    } as unknown as GameScene;
    wavesStep(g, wv, 999);
    return made;
  }
  const door: GateDoor = { x: 900, y: 0, dir: 'e', room: true };

  it('kapıdan doğan grup lideri işaret alır (grp), altın kaynağı group', () => {
    const m = run(door, 0); // roll 0 < mono: her üye lider tipinde
    expect(m).toHaveLength(6);
    for (const e of m) {
      expect(e.type).toBe(LEAD);
      expect(e.grp).toBe(true);
      expect(goldSrc(e, true)).toBe('group');
    }
  });

  it('halkadan (kapısız) doğan lider de işaret alır', () => {
    const m = run(null, 0);
    expect(m).toHaveLength(6);
    for (const e of m) expect(e.grp).toBe(true);
  });

  it('kendi tipi gelen üye işaretlenmez (altın kaynağı norm); kapıda ve halkada', () => {
    for (const d of [door, null]) {
      const m = run(d, 0.99); // roll ≥ mono: üye kendi tipinde
      expect(m).toHaveLength(6);
      for (const e of m) {
        expect(e.type).toBe(OWN);
        expect(e.grp).toBeUndefined();
        expect(goldSrc(e, true)).toBe('norm');
      }
    }
  });
});
