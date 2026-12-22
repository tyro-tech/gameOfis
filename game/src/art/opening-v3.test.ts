import { describe, expect, it } from 'vitest';
import {
  OpeningV3,
  V3_CLOCK_GLYPHS,
  V3_FX,
  V3_MIN_H,
  V3_MIN_W,
  V3_RUN,
  V3_T,
  openingTimeline,
  pinarAct,
  V3_CLOCK,
  V3_SHAKE,
  v3ClockAt,
  v3ClockBig,
  v3ClockBox,
  v3Layout,
  v3Shake,
} from './opening-v3';
import { CLOSE_IN, PARK_PLANS } from './pinar-park';
import { DIGIT_GLYPHS } from '../ui/digit-font';

describe('açılış v3 sahnesi', () => {
  it('yerleşim: figür, okuyucu ve başlık penceresi sahnenin içinde (telefon dikey + PC yatay)', () => {
    for (const [W, H] of [
      [201, 437],
      [427, 267],
      [320, 200],
    ]) {
      const L = v3Layout(W, H);
      expect(L.reader.x).toBeGreaterThan(L.cx);
      expect(L.reader.x + L.reader.w).toBeLessThanOrEqual(L.W);
      expect(L.reader.y + L.reader.h).toBeLessThanOrEqual(L.H);
      expect(L.feetY).toBeLessThan(L.H);
      expect(L.feetY - 128).toBeGreaterThan(0);
      expect(L.title.y).toBeGreaterThanOrEqual(0);
      const c = v3ClockBox(L);
      expect(c.y).toBeGreaterThanOrEqual(L.title.y + L.title.h);
      expect(c.y + c.h).toBeLessThan(L.gy);
      expect(c.x).toBeGreaterThanOrEqual(0);
      expect(c.x + c.w).toBeLessThanOrEqual(L.W);
    }
    expect(v3Layout(10, 10)).toMatchObject({ W: V3_MIN_W, H: V3_MIN_H });
  });
  it('kare: tam opak, aynı durum aynı kareyi verir; fırtına güneşliden koyudur', () => {
    const sc = new OpeningV3(201, 260);
    const sum = (d: Uint8ClampedArray) => {
      let s = 0,
        clear = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] !== 255) clear++;
        s += d[i] + d[i + 1] + d[i + 2];
      }
      expect(clear).toBe(0);
      return s;
    };
    const sun = sum(sc.render({ t: 500 }));
    expect(sum(sc.render({ t: 500 }))).toBe(sun);
    const storm = sum(sc.render({ t: 500, storm: 1, rain: 1 }));
    expect(storm).toBeLessThan(sun * 0.7);
    expect(
      sum(sc.render({ t: 500, storm: 1, rain: 1, flash: 1, bolt: { seed: 5, dx: -34, age: 0.1 } })),
    ).toBeGreaterThan(storm);
  });
  it('zaman çizelgesi (FO6): güneşli park → bulutlar → ilk yıldırım makineye → makine + büyük saat → çarpar → koşu', () => {
    const T = V3_T;
    // güneşli broşür ~2,5 sn net görünür (Cenk: "güneşli açılışı göremedim"), geçiş ~0,8 sn
    expect(T.cloud).toBeGreaterThanOrEqual(2000);
    expect(T.storm - T.cloud).toBeGreaterThanOrEqual(600);
    expect(T.storm - T.cloud).toBeLessThanOrEqual(1000);
    for (let ms = 0; ms < T.cloud; ms += 50) {
      const st = openingTimeline(ms);
      expect(st.storm).toBe(0);
      expect(st.rain).toBe(0);
    }
    // bulutlar: gök kararır (azalmaz), yağmur başlar; fırtına tam
    let s0p = 0;
    for (let ms = T.cloud; ms <= T.storm; ms += 25) {
      const v = openingTimeline(ms).storm ?? 0;
      expect(v).toBeGreaterThanOrEqual(s0p);
      s0p = v;
    }
    expect(openingTimeline(T.storm)).toMatchObject({ storm: 1, rain: 1 });
    // ilk ve tek çakım makineye düşer, fırtına kurulunca hemen (Cenk: "yıldırım ilk çakışında düşsün makineye")
    expect(T.strike).toBeGreaterThanOrEqual(T.storm);
    expect(T.strike - T.storm).toBeLessThanOrEqual(400);
    expect(T.strike).toBeLessThan(T.power);
    expect(T.power).toBeLessThan(T.run);
    expect(T.run).toBeLessThan(T.end);
    expect(T.clock).toBe(T.power + V3_FX.clockInMs);
    expect(T.clock).toBeLessThan(T.end);
    expect(T.end - T.cloud).toBeLessThan(3500); // fırtına kısmı FO5 rev 2 kadar kısa
    expect(T.end).toBeLessThan(6500);
    // yıldırımdan önce hiç çakım yok
    for (let ms = 0; ms < T.strike; ms += 20) {
      expect(openingTimeline(ms).bolt).toBeUndefined();
      expect(openingTimeline(ms).flash ?? 0).toBe(0);
    }
    const s0 = openingTimeline(0);
    expect(s0).toMatchObject({ storm: 0, rain: 0, on: false, act: 0 });
    expect(s0.bolt).toBeUndefined();
    expect(s0.clock).toBeUndefined();
    expect(openingTimeline(NaN).act).toBe(0);
    // yıldırım makineye: vuran şimşek + parlama + kıvılcım, makine henüz ölü
    const hit = openingTimeline(T.strike + 20);
    expect(hit.bolt?.hit).toBe(true);
    expect(hit.flash).toBe(1);
    expect(hit.spark).toBeGreaterThanOrEqual(0);
    expect(hit.on).toBe(false);
    // makine çalışır: ışık + kol, gökte saat aynı anda
    const pw = openingTimeline(T.power);
    expect(pw).toMatchObject({ on: true, clock: 0 });
    expect(openingTimeline(T.power - 1).clock).toBeUndefined();
    expect(openingTimeline(T.power + 300).gate).toBe(1);
    expect(openingTimeline(T.strike + V3_FX.sparkMs).spark).toBeUndefined();
    // saat yerine çarpar: kısa beyaz flaş (yıldırım parlaması bitmiş olmalı: iki ayrı çakım)
    expect(openingTimeline(T.clock - 1).flash ?? 0).toBe(0);
    expect(openingTimeline(T.clock + 20).flash).toBeGreaterThan(0.5);
    expect(openingTimeline(T.clock + 200).flash ?? 0).toBe(0);
    const end = openingTimeline(T.end);
    expect(end).toMatchObject({ storm: 1, rain: 1, on: true });
    expect(end.bolt).toBeUndefined();
  });
  it('Pınar oyunculuğu: güneşte sakin yudum; bulutlarda göğe bakar; yıldırımda makineye döner; kalkar, koşar', () => {
    const t = 500; // göz kırpma / nefes yok
    const at = (ms: number) => pinarAct(ms, t);
    expect(pinarAct(undefined, t).seat).toMatchObject({
      eyes: 'open',
      latte: 'rest',
      hand: 'knee',
      legs: 'cross',
    });
    // güneşli broşür: bankta sakin, latte yudumu (kaş düz, siper yok)
    expect(at(100).seat).toMatchObject({ eyes: 'open', latte: 'rest', hand: 'knee', brows: 0 });
    expect(at(1400).seat).toMatchObject({ latte: 'sip', hand: 'knee', brows: 0 });
    expect(at(V3_T.cloud - 100).seat).toMatchObject({ latte: 'rest', brows: 0 });
    // bulutlar gelir: göğe bakar
    expect(at(V3_T.cloud + 100).seat).toMatchObject({ eyes: 'up', latte: 'mid', brows: 1 });
    expect(at(V3_T.strike - 150).seat).toMatchObject({ hand: 'visor', latte: 'chest', eyes: 'squint' });
    // yıldırım makineye: irkilir, makineye (sağa) bakar, sağdan aydınlanır, sıçrar
    const zap = at(V3_T.strike + 40);
    expect(zap.seat).toMatchObject({ eyes: 'wide', look: 1, rim: 1, mouth: 'o', hand: 'head' });
    expect(zap.jolt).toBe(1);
    // makine çalıştığı an kalkar
    expect(at(V3_T.power - 1).seat).toBeTruthy();
    expect(at(V3_T.power + 40).seat?.legs).toBe('open');
    expect(at(V3_T.power + 150).stand).toBe('bend');
    expect(at(V3_T.run + 30).stand).toMatch(/^run/);
    expect(at(V3_T.run + 30).splash).toBeTruthy();
    // bekleme canlı: göz kırpar, nefes alır
    expect(pinarAct(undefined, 3700 * 3 + 50).seat?.eyes).toBe('closed');
    expect(pinarAct(undefined, 2000).seat?.head).toBe(1);
  });
  it('koşu üç planlı (Cenk 2026-12-22): boylar ayrı çizilir, hep büyür, ayak geri gitmez', () => {
    const L = v3Layout(195, 422);
    let z0 = 0,
      dy0 = -Infinity,
      plan = '';
    const seen: string[] = [];
    for (let ms = V3_T.run; ms <= V3_T.end; ms += 10) {
      const a = pinarAct(ms, 500, L);
      expect(a.z).toBe(PARK_PLANS[a.plan!].k);
      expect(a.z).toBeGreaterThanOrEqual(z0);
      expect(a.frame).toBeLessThan(PARK_PLANS[a.plan!].n);
      expect(Number.isInteger(a.dx) && Number.isInteger(a.dy)).toBe(true);
      if (a.plan !== 'close') expect(a.dy).toBeGreaterThanOrEqual(dy0);
      expect(a.front).toBe(ms - V3_T.run >= V3_RUN.behindMs);
      if (!a.front) expect(a.plan).toBe('far'); // okuyucunun arkasında en küçük plan
      if (a.plan !== plan) seen.push((plan = a.plan!));
      z0 = a.z;
      dy0 = a.dy;
    }
    expect(seen).toEqual(['far', 'near', 'mid', 'close']);
    // sıçrama yok: komşu planlar en çok 1,6 kat; son plan ilkinin 2,5 katından büyük ve en az 0,6 sn ekranda
    const k = seen.map((p) => PARK_PLANS[p as keyof typeof PARK_PLANS].k * (p === 'close' ? CLOSE_IN[0] : 1));
    for (let i = 1; i < k.length; i++) expect(k[i] / k[i - 1]).toBeLessThanOrEqual(1.6);
    expect(k[3] / k[0]).toBeGreaterThan(2.5);
    const [, , mid, close] = V3_RUN.plans;
    expect(close.ms - mid.ms).toBeGreaterThanOrEqual(600);
    expect(V3_T.run + close.ms).toBe(V3_T.end);
  });
  it('koşu park tamponunda, piksel büyütme yok: kare tam opak; yakın planda yüz ekranı doldurur', () => {
    for (const [W, H] of [
      [195, 422], // 390×844
      [214, 379], // 320×568
      [480, 300], // PC 1440×900
    ]) {
      const sc = new OpeningV3(W, H),
        at = (ms: number) => ({ t: 2000 + ms, ...openingTimeline(ms) }),
        // pembe kulaklığın ekrandaki eni: figürün boyu
        span = (ms: number) => {
          const d = sc.render(at(ms), true);
          let x0 = W,
            x1 = 0;
          for (let i = 0; i < d.length; i += 4) {
            const x = (i / 4) % W;
            if (d[i + 3] !== 255) throw new Error('saydam piksel ' + i);
            if (Math.abs(x - W / 2) > 62 || i / 4 / W > H - 70) continue;
            if (d[i] > 175 && d[i + 2] > 120 && d[i] - d[i + 1] > 62 && d[i + 2] - d[i + 1] > 20) {
              x0 = Math.min(x0, x);
              x1 = Math.max(x1, x);
            }
          }
          expect(sc.lifted(4)).toBeNull();
          return x1 - x0 + 1;
        },
        [far, near, mid, close] = V3_RUN.plans.map((p) => span(V3_T.run + p.ms - 20));
      expect(sc.plan).toBe('close');
      expect(near).toBeGreaterThan(far);
      expect(mid).toBeGreaterThan(near);
      expect(close).toBeGreaterThan(mid);
      expect(close / far).toBeGreaterThan(2);
      const c = sc.compose(at(V3_T.run + 1200), 2);
      expect([c.w, c.h]).toEqual([sc.L.W * 2, sc.L.H * 2]);
    }
  });
  it('yıldırım anı iki ton: soğuk beyaz + mürekkep; sakin modda (parlama 0) normal kare', () => {
    const sc = new OpeningV3(195, 422),
      s = { t: 5520, ...openingTimeline(V3_T.strike + 20) },
      tones = (d: Uint8ClampedArray) => {
        const m = new Map<number, number>();
        for (let i = 0; i < d.length; i += 4) {
          const c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
          m.set(c, (m.get(c) ?? 0) + 1);
        }
        return [...m.values()].sort((a, b) => b - a);
      },
      n = 195 * 422,
      two = tones(sc.render(s));
    expect((two[0] + two[1]) / n).toBeGreaterThan(0.98); // kalan: şimşek çekirdeği, kıvılcım
    expect(two[1] / n).toBeGreaterThan(0.2);
    const calm = tones(sc.render({ ...s, flash: 0 }));
    expect(calm.length).toBeGreaterThan(100);
  });
  it('kurulum hafif: güneşli hâl hemen, fırtına ve koşu kareleri güneşli bölümde parça parça hazır', () => {
    const sc = new OpeningV3(195, 422),
      p = sc as unknown as { stormReady: boolean; runs: Map<string, unknown> };
    expect(p.stormReady).toBe(false);
    for (let ms = 0; ms < V3_T.cloud; ms += 50) sc.render({ t: ms, ...openingTimeline(ms) }, true);
    expect(p.stormReady).toBe(true);
    expect(p.runs.size).toBe(Object.values(PARK_PLANS).reduce((a, q) => a + q.n, 0));
    // hazırlık yapılamadıysa (takılma, önizleme) aynı kare yine çizilir
    const cold = new OpeningV3(195, 422),
      s = { t: 9000, ...openingTimeline(V3_T.run + 700) };
    expect(Buffer.from(cold.render(s)).equals(Buffer.from(sc.render(s)))).toBe(true);
  });
  it('gökte 09:00: oyun saatinin fontu (OF Rakam); makine çalışınca belirir, titrer, sonra yanar', () => {
    for (const k of Object.keys(V3_CLOCK_GLYPHS)) expect(V3_CLOCK_GLYPHS[k]).toEqual(DIGIT_GLYPHS[k]);
    const sc = new OpeningV3(201, 437),
      box = v3ClockBox(sc.L);
    const crop = (ms: number, t = 2000) => {
      const d = sc.render({ t, ...openingTimeline(ms) }),
        o: number[] = [];
      for (let y = box.y; y < box.y + box.h; y++)
        for (let x = box.x; x < box.x + box.w; x++) {
          const i = (y * sc.L.W + x) * 4;
          o.push((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
        }
      return o;
    };
    const bright = (a: number[]) => a.filter((v) => v === 0xd8f4ff).length; // rakam çekirdeği
    expect(bright(crop(V3_T.strike - 100))).toBe(0); // önce yok (parlama olmayan an)
    // sabit yanış: rakam pikselleri (buz mavisi çekirdek) görünür
    expect(bright(crop(V3_T.power + 900, 2010))).toBeGreaterThan(40);
    // PC'de koşan Pınar'ın başı saatin hizasına gelir: saat onun önünde okunur (logo gibi)
    const pc = new OpeningV3(427, 267),
      pb = v3ClockBox(pc.L),
      c = pc.compose({ t: 2010, ...openingTimeline(V3_T.end) }, 1);
    let core = 0;
    for (let y = pb.y; y < pb.y + pb.h; y++)
      for (let x = pb.x; x < pb.x + pb.w; x++) {
        const i = (y * c.w + x) * 4;
        if (c.d[i] === 0xd8 && c.d[i + 1] === 0xf4 && c.d[i + 2] === 0xff) core++;
      }
    expect(core).toBeGreaterThan(40);
  });
  it('09:00 büyük girer (rev 2): ekran genişliğine yakın, tam sayı basamaklarla küçülüp yerine çarpar', () => {
    for (const [W, H] of [
      [201, 437],
      [427, 267],
      [320, 200],
    ]) {
      const L = v3Layout(W, H),
        fin = v3ClockBox(L),
        big = v3ClockAt(L, 0);
      expect(big.P).toBe(v3ClockBig(L));
      expect(big.P).toBeGreaterThanOrEqual(2 * V3_CLOCK.px);
      if (W < H) expect(big.w).toBeGreaterThanOrEqual(L.W * 0.75); // telefonda neredeyse ekran genişliği
      let p0 = Infinity;
      for (let age = 0; age <= V3_FX.clockInMs + 100; age += 10) {
        const b = v3ClockAt(L, age);
        expect(Number.isInteger(b.P)).toBe(true);
        expect(b.P).toBeLessThanOrEqual(p0); // hep küçülür, geri büyümez
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w).toBeLessThanOrEqual(L.W);
        expect(b.y).toBeGreaterThanOrEqual(0);
        expect(b.y + b.h).toBeLessThanOrEqual(L.gy); // gökte kalır (ufkun altına inmez)
        p0 = b.P;
      }
      expect(v3ClockAt(L, V3_FX.clockInMs)).toEqual({ P: V3_CLOCK.px, ...fin });
    }
    // çizimde: girişte rakam çekirdeği yerine oturmuş hâlinin katları kadar
    const sc = new OpeningV3(201, 437);
    const core = (ms: number) => {
      const d = sc.render({ t: 2010, ...openingTimeline(ms) });
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] === 0xd8 && d[i + 1] === 0xf4 && d[i + 2] === 0xff) n++;
      return n;
    };
    expect(core(V3_T.power + 200)).toBeGreaterThan(4 * core(V3_T.clock + 900)); // +200: yıldırım parlaması bitti
  });
  it('saat çarpınca sarsıntı: tam sayı sanat pikseli, kısa, sönümlenir', () => {
    const seen: number[] = [];
    for (let age = -50; age < 1000; age += 5) {
      const [dx, dy] = v3Shake(age);
      expect(Number.isInteger(dx) && Number.isInteger(dy)).toBe(true);
      expect(Math.abs(dx)).toBeLessThanOrEqual(2);
      expect(Math.abs(dy)).toBeLessThanOrEqual(2);
      if (dx || dy) seen.push(age);
    }
    expect(seen[0]).toBe(0);
    expect(seen[seen.length - 1]).toBeLessThan(V3_SHAKE.steps.length * V3_SHAKE.stepMs);
    expect(v3Shake(NaN)).toEqual([0, 0]);
    expect(v3Shake(400)).toEqual([0, 0]);
  });
  it('koşu ve oyunculuk kareleri çizilir, kare önbelleği sınırlı kalır', () => {
    const sc = new OpeningV3(201, 437);
    for (let ms = 0; ms <= V3_T.end; ms += 50) {
      const d = sc.render({ t: 2000 + ms, ...openingTimeline(ms) }, ms % 100 === 0);
      expect(d[3]).toBe(255);
    }
    const c = sc as unknown as { figs: Map<string, unknown>; runs: Map<string, unknown> };
    expect(c.figs.size).toBeLessThanOrEqual(40);
    expect(c.runs.size).toBeLessThanOrEqual(18);
  });
});
