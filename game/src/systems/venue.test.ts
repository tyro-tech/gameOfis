import { describe, expect, it } from 'vitest';
import { ED, EVENTS, PERSONA, SURVIVOR } from '../data';
import { venueCols } from '../ui/venue-place';
import { allVariants, mapOf } from './floor-plan';
import { clearLane, firstRowT, hm, ivEvents, queuePlan, queueWay } from './interview';
import { venueDark } from './lights';
import {
  pickVenue,
  runVenue,
  setVenue,
  venueData,
  venueEw,
  venueFloor,
  venueHud,
  venueMap,
  venueName,
  VENUES,
} from './venue';
import { wallRuleOf } from './walls';

describe('Survivor mekânı', () => {
  it('seçilebilir mekânlar: varsayılan ilk sırada, haritası olan her mekânın kat planı var', () => {
    expect(VENUES[0]).toBe(SURVIVOR.venue);
    expect(VENUES).toContain('otopark');
    for (const v of Object.values(SURVIVOR.venues)) if (v.map) expect(mapOf(v.map)).toBeTruthy();
  });
  it('seçim kayda yazılır; varsayılan alan tutmaz, kapalı ya da bozuk id varsayılana düşer', () => {
    const sv: { venue?: string } = {};
    expect(setVenue(sv, 'otopark')).toBe('otopark');
    expect(sv.venue).toBe('otopark');
    expect(setVenue(sv, 'cati')).toBe('acik');
    expect(setVenue(sv, 'acik')).toBe('acik');
    expect('venue' in sv).toBe(false);
    expect(pickVenue({ venue: 'yok' })).toBe('acik');
    expect(pickVenue({ venue: 3 as unknown as string })).toBe('acik');
  });
  it('run mekânı: Mülakat dışı ve Vaka varsayılan, devam kendi katında, test kancası yalnız ?test ile', () => {
    const sv = { venue: 'otopark' };
    expect(runVenue(sv, { iv: false })).toBe('acik');
    expect(runVenue(sv, { iv: true, daily: true })).toBe('acik');
    expect(runVenue(sv, { iv: true })).toBe('otopark');
    expect(runVenue({}, { iv: true, snap: 'otopark' })).toBe('otopark');
    expect(runVenue(sv, { iv: true, snap: 'acik' })).toBe('acik');
    expect(runVenue({}, { iv: true, search: '?test&venue=otopark' })).toBe('otopark');
    expect(runVenue({}, { iv: true, search: '?venue=otopark' })).toBe('acik');
    expect(runVenue({}, { iv: true, search: '?test&venue=yok' })).toBe('acik');
    // henüz kapalı mekân: yalnız ?test ile açılır, kayıttan ve düz adresten açılmaz
    const shut = Object.keys(SURVIVOR.venues).find((id) => !SURVIVOR.venues[id].open)!;
    expect(runVenue({}, { iv: true, search: `?test&venue=${shut}` })).toBe(shut);
    expect(runVenue({}, { iv: true, search: `?venue=${shut}` })).toBe('acik');
    expect(runVenue({ venue: shut }, { iv: true, search: '?test' })).toBe('acik');
    expect(runVenue({}, { iv: true, daily: true, search: `?test&venue=${shut}` })).toBe('acik');
  });
  it('harita: mekânınki, yoksa modunki; haritasız run haritasız kalır', () => {
    expect(venueMap('otopark', 'modern')).toBe('otopark');
    expect(venueMap('acik', 'modern')).toBe('modern');
    expect(venueMap('otopark', null)).toBeNull();
  });
  it('kat etiketi mülakat kartından, ad başarım verisinden; sekiz mekânın hepsinde var', () => {
    expect(Object.keys(SURVIVOR.venues).map((id) => [venueFloor(id), venueName(id)])).toEqual([
      ['KAT 24', 'Açık Ofis'],
      ['KAT -1', 'Yemekhane'],
      ['KAT -3', 'Otopark'],
      ['KAT 23', 'Sunucu Odası'],
      ['KAT 22', 'Toplantı Katı'],
      ['KAT -2', 'Arşiv Bodrumu'],
      ['ÇATI', 'Çatı'],
      ['HAT', 'Metrobüs'],
    ]);
    expect([venueHud('acik'), venueHud('otopark'), venueHud('cati')]).toEqual(['24. KAT', '-3. KAT', 'ÇATI']);
    expect(venueFloor('yok')).toBe('yok');
  });
  it('seçilebilir her mekânın kart resmi gerçek bir varyanttan kesilir', () => {
    const base = wallRuleOf({ mode: 'survivor', iv: true })?.map ?? null;
    for (const id of VENUES) {
      const map = venueMap(id, base),
        pic = mapOf(map)?.pic;
      expect(pic, id).toBeTruthy();
      expect(
        allVariants(map).some(({ v }) => v.id === pic!.at),
        id,
      ).toBe(true);
    }
  });
});

describe('mekân sayfasının ızgarası', () => {
  // liste eni: 320 → 264, 402 → 346, yatay telefon ve PC → geniş
  for (const [room, n, cols] of [
    [264, 2, 2],
    [346, 2, 2],
    [264, 8, 2],
    [346, 8, 2],
    [611, 2, 2],
    [611, 8, 4],
    [904, 8, 4],
    [100, 8, 1],
  ])
    it(`${room} px'te ${n} kart: ${cols} sütun, taşmaz, dokunma hedefi`, () => {
      const g = venueCols(room, n);
      expect(g.cols).toBe(cols);
      expect(g.cols * (g.cardW + 8) - 8).toBeLessThanOrEqual(room);
      expect(g.cardW).toBeLessThanOrEqual(184);
      expect(Math.min(g.cardW, g.thumbH)).toBeGreaterThanOrEqual(44);
    });
});

describe('mekân kuralı (survivor.json venues.<id>: mix, start, dark)', () => {
  const PARK = SURVIVOR.venues.otopark,
    S = venueData('otopark'),
    EW = { zombie: 1, torpilli: 2 };
  it('Açık Ofis: veri, ağırlık ve olaylar aynı nesne; karanlık yok', () => {
    expect(venueData('acik')).toBe(SURVIVOR);
    expect(venueEw('acik', EW)).toBe(EW);
    expect(SURVIVOR.venues.acik.start).toBeUndefined();
    expect(ivEvents(7, EVENTS, venueData('acik'), SURVIVOR.venues.acik)).toEqual(ivEvents(7, EVENTS));
    expect(venueDark(900, SURVIVOR.venues.acik.dark)).toBe(0);
  });
  it('karışım yalnız tipi değiştirir: saat, sayı, aralık, nefes aynı; 11:30 öncesi satırlar birebir', () => {
    for (const at of Object.keys(PARK.mix!.rows!)) expect(SURVIVOR.rows.map((r) => r.at)).toContain(at);
    const bare = (rows: typeof S.rows) => rows.map(({ types: _t, ...r }) => r);
    expect(bare(S.rows)).toEqual(bare(SURVIVOR.rows));
    const early = (rows: typeof S.rows) => rows.filter((r) => hm(r.at) < hm('11:30'));
    expect(early(S.rows)).toEqual(early(SURVIVOR.rows));
    for (const r of S.rows) for (const ty of r.types) expect(ED[ty], ty).toBeTruthy();
    for (const ty of ['torpilli', 'kidemli', 'zombie', 'salyangoz'])
      expect(S.rows.some((r) => r.types.includes(ty))).toBe(true);
  });
  it('elit böcek değil; imza olay ve elit tipi satırda tanıtıldıktan sonra gelir', () => {
    const ev = ivEvents(1, EVENTS, S, PARK);
    for (const e of ev.filter((x) => x.do === 'elite' || x.do === 'iv')) {
      expect(ED[e.type!].bug).toBeUndefined();
      expect(firstRowT(e.type!, S), `${e.do} ${e.time}`).toBeLessThanOrEqual(e.t);
    }
  });
  it('aynı tohum + mekân aynı çizelge; boss sırası ve olay saatleri Açık Ofis ile aynı', () => {
    for (const seed of [1, 7, 101]) {
      const a = ivEvents(seed, EVENTS, S, PARK);
      expect(ivEvents(seed, EVENTS, venueData('otopark'), PARK)).toEqual(a);
      const cut = (l: typeof a) =>
        l.filter((e) => e.do !== 'banner').map((e) => [e.t, e.do, e.do === 'elite' ? '' : e.type]);
      expect(cut(a)).toEqual(cut(ivEvents(seed, EVENTS)));
    }
  });
  it('açılış bandı mekândan; `start` yoksa ve personaya özel satır yoksa düşüş doğru', () => {
    const at = (st?: typeof PARK.start) =>
      ivEvents(1, EVENTS, S, { start: st }).find((e) => e.q === 'start')!;
    expect(at(PARK.start)).toMatchObject({ sub: PARK.start!.sub, subBy: PARK.start!.subBy });
    expect(at({ sub: 'x' })).toMatchObject({ sub: 'x', subBy: undefined });
    expect(at().sub).toBe(EVENTS.find((e) => e.q === 'start')!.sub);
    for (const id of Object.keys(PARK.start!.subBy!)) expect(Object.keys(PERSONA)).toContain(id);
  });
  it('ağırlık çarpanı günün ağırlığıyla çarpılır, günün nesnesi değişmez', () => {
    const w = PARK.mix!.ew!;
    expect(venueEw('otopark', EW)).toMatchObject({ zombie: 1, torpilli: 2 * w.torpilli, kidemli: w.kidemli });
    expect(EW).toEqual({ zombie: 1, torpilli: 2 });
  });
  it('karanlık: saatle artar, örtü en çok 0,5; halka sıralı; yüksek kontrastta daha açık', () => {
    const d = PARK.dark!;
    let prev = 0;
    for (let t = 0; t <= 900; t += 50) {
      const v = venueDark(t, d);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(venueDark(t, d, true)).toBeLessThan(v);
      prev = v;
    }
    expect(prev * 0.62).toBeLessThanOrEqual(0.5);
    expect(d.ring[0]).toBeLessThan(d.ring[1]);
  });
});

describe('Yemekhane: yemek kuyruğu ve karışım (venues.yemekhane: rush, mix, start)', () => {
  const CAN = SURVIVOR.venues.yemekhane,
    R = CAN.rush!,
    Q = R.queues!,
    S = venueData('yemekhane'),
    QS = S.events.filter((e) => e.form === 'queue');
  it('bant: metin boşken çizelge aynı, doluyken `at` saatinde tek bant', () => {
    const at = (o: Partial<typeof R>) => ivEvents(7, EVENTS, S, { rush: { ...R, ...o } });
    const none = at({ title: '', sub: '' });
    expect(none).toEqual(ivEvents(7, EVENTS, S));
    const ev = at({ title: 'X', sub: 'Y' });
    expect(ev.length).toBe(none.length + 1);
    expect(ev.find((e) => e.title === 'X')).toMatchObject({ t: hm(R.at), do: 'banner', sub: 'Y' });
  });
  it('açılış bandı kendi katını söyler; personalar tanımlı', () => {
    expect(ivEvents(1, EVENTS, S, CAN).find((e) => e.q === 'start')!.sub).toBe(CAN.start!.sub);
    for (const id of Object.keys(CAN.start!.subBy!)) expect(Object.keys(PERSONA)).toContain(id);
  });
  it('kuyruk yalnız Yemekhane çizelgesinde; hiçbir imza olay, elit ya da boss dakikasına düşmez', () => {
    expect(QS.map((e) => e.at)).toEqual(Q.at);
    for (const id of ['acik', 'otopark']) expect(venueData(id).events).toBe(SURVIVOR.events);
    const busy = [...SURVIVOR.events, ...SURVIVOR.elites].map((e) => hm(e.at));
    busy.push(...[...SURVIVOR.bosses.at, SURVIVOR.bosses.finalAt].map(hm));
    for (const at of Q.at)
      for (const b of busy) expect(Math.abs(hm(at) - b)).toBeGreaterThanOrEqual(hm('09:05'));
  });
  it('plan: dar ve uzun, tek son kişi en arkada, kenar dışından girip karşı kenardan çıkar', () => {
    for (const [w, h] of [
      [402, 874],
      [960, 540],
    ])
      for (let i = 0; i < Q.at.length; i++) {
        const { dir, side } = queueWay(7, i, w, h, Q.off),
          m = queuePlan(w, h, dir, side, Q, SURVIVOR.warn),
          along = (o: { x: number; y: number }) => o.x * dir.x + o.y * dir.y,
          across = (o: { x: number; y: number }) => (dir.x ? o.y : o.x),
          half = (dir.x ? w : h) / 2;
        expect(m.length).toBe(Q.cols * Q.len + 1);
        expect(m.filter((o) => o.tail)).toEqual([m[m.length - 1]]);
        expect(m[m.length - 1].tail).toBe(true);
        for (const o of m) {
          expect(along(o)).toBeLessThan(-half);
          expect(along(o)).toBeGreaterThanOrEqual(along(m[m.length - 1]));
          expect(along(o) + Q.spd * o.life).toBeGreaterThan(half);
          expect(ED[o.type], o.type).toBeTruthy();
        }
        const xs = m.map(across);
        expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(0.1 * Math.min(w, h)); // ekranı kapatmaz
        expect(Math.abs(side)).toBeGreaterThanOrEqual(Q.off[0]);
        expect(Math.abs(side)).toBeLessThanOrEqual(Q.off[1]);
      }
  });
  it('şerit: tohumun yeri boşsa orası; doluysa aynı yanda, aralık içinde en az engelli', () => {
    expect(clearLane(-57, Q.off, () => 0)).toBe(-57);
    expect(clearLane(-57, Q.off, (x) => (x === -80 ? 0 : 3))).toBe(-80);
    expect(clearLane(57, Q.off, () => 2)).toBe(57); // hepsi eşit: yerinde kalır
  });
  it('yön ve yan art arda terse döner; aynı tohum aynı kuyruk', () => {
    for (const seed of [1, 7, 101]) {
      const l = Q.at.map((_, i) => queueWay(seed, i, 402, 874, Q.off));
      expect(Q.at.map((_, i) => queueWay(seed, i, 402, 874, Q.off))).toEqual(l);
      for (let i = 1; i < l.length; i++) {
        expect(l[i].dir.y).toBe(-l[i - 1].dir.y);
        expect(Math.sign(l[i].side)).toBe(-Math.sign(l[i - 1].side));
      }
    }
  });
  it('karışım: 11:30 öncesi ve sayılar Açık Ofis ile aynı; zombie ve wa ağırlıkta, hediye, hamam, sinek var', () => {
    const bare = (rows: typeof S.rows) => rows.map(({ types: _t, ...r }) => r);
    expect(bare(S.rows)).toEqual(bare(SURVIVOR.rows));
    const early = (rows: typeof S.rows) => rows.filter((r) => hm(r.at) < hm('11:30'));
    expect(early(S.rows)).toEqual(early(SURVIVOR.rows));
    for (const at of Object.keys(CAN.mix!.rows!)) expect(SURVIVOR.rows.map((r) => r.at)).toContain(at);
    const n: Record<string, number> = {};
    for (const ty of Object.values(CAN.mix!.rows!).flat()) {
      expect(ED[ty], ty).toBeTruthy();
      n[ty] = (n[ty] ?? 0) + 1;
    }
    for (const ty of ['hediye', 'hamam', 'sinek']) {
      expect(n[ty], ty).toBeGreaterThan(0);
      expect(Math.min(n.zombie, n.wa), ty).toBeGreaterThan(n[ty]);
    }
  });
  it('elit böcek ya da hasarsız tip değil; imza olay ve elit tipi satırda tanıtıldıktan sonra; boss sırası aynı', () => {
    const ev = ivEvents(1, EVENTS, S, CAN);
    for (const e of ev.filter((x) => x.do === 'elite' || x.do === 'iv')) {
      expect(ED[e.type!].bug).toBeUndefined();
      expect(ED[e.type!].dmg).toBeGreaterThan(0);
      expect(firstRowT(e.type!, S), `${e.do} ${e.time}`).toBeLessThanOrEqual(e.t);
    }
    const cut = (l: typeof ev) =>
      l
        .filter((e) => e.do !== 'banner' && !/^q\d/.test(e.id ?? ''))
        .map((e) => [e.t, e.do, e.do === 'elite' ? '' : e.type]);
    expect(cut(ev)).toEqual(cut(ivEvents(1, EVENTS)));
  });
});
