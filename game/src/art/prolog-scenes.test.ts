import { describe, expect, it } from 'vitest';
import type { PersonaId } from '../data';
import { record, type Cel } from './cel';
import { fine } from './cel-fine';
import { DRAWN_LOOKS } from './hero-looks';
import { INK_PAL, inkPortrait } from './pinar-ink';
import { castOf, portrait } from './prolog-cast';
import { hx } from './prolog-kit';
import { BOT, PH, PW, PrologReel, SH, SIDE, SW, TOP, hasProlog } from './prolog-scenes';

const IDS: PersonaId[] = [
  'pinar',
  'mahmut',
  'ibo',
  'serkan',
  'murat',
  'hale',
  'huseyin',
  'timur',
  'erhan',
  'mehmet',
  'nuri',
];
const NEW = [
  'home',
  'metro',
  'turnike',
  'street',
  'escal',
  'levent',
  'bus',
  'dolmus',
  'servis',
  'traffic',
  'black',
  'cay',
  'office',
  'inbox',
  'yemek',
  'yemek2',
  'bedoMail',
  'bedoArr',
  'gmElev',
  'gmRev',
  'perf',
];
/** karanlık sahne ayrı denetlenir: alarm yoksa bilerek simsiyah */
const LIT = NEW.filter((sc) => sc !== 'black');
const out = () => new Uint32Array(SW * SH);
/** güvenli kadrajdaki (x, y) pikselinin uzun karedeki yeri */
const at = (x: number, y: number) => (y + TOP) * SW + x + SIDE;

describe('prolog sahneleri (güvenli kadraj 288×162, uzun 324×312)', () => {
  it('11 persona da büyük figürüyle oynar; kaydı olmayan sahne eskide kalır', () => {
    for (const id of IDS) for (const sc of NEW) expect(hasProlog(sc, id), `${id} ${sc}`).toBe(true);
    expect(hasProlog('kayitsiz', 'pinar')).toBe(false);
  });

  it.each(IDS)('%s: her sahne her anda dolu, delik ve düz kare yok', (id) => {
    const reel = new PrologReel(id),
      px = out();
    for (const ev of [false, true])
      for (const [sc, ts] of [
        ['home', [0, 1.4, 2.6, 3.3, 4.9, 6, 9]],
        ['metro', [0, 2.3, 4.6]],
        ['turnike', [0, 0.9, 2.55, 3.6]],
        ...LIT.slice(3).map((sc) => [sc, ev ? [2.7] : [0, 2.7]] as [string, number[]]),
      ] as [string, number[]][])
        for (const t of ts) {
          reel.draw(sc, t, { ev }, px);
          const n = new Map<number, number>();
          for (const c of px) n.set(c, (n.get(c) ?? 0) + 1);
          expect(
            px.every((c) => c >>> 24 === 255),
            `${sc} ${t}`,
          ).toBe(true);
          expect(n.size, `${sc} ${t} renk`).toBeGreaterThan(40);
          // boş geniş yüzey yok: tek renk kadrajın üçte birini geçmez
          expect(Math.max(...n.values()) / px.length, `${sc} ${t} düz alan`).toBeLessThan(0.34);
        }
  });

  it('yalnız t değişir: aynı an aynı kare, farklı an farklı kare', () => {
    const reel = new PrologReel('mahmut'),
      [a, b, c] = [out(), out(), out()];
    reel.draw('metro', 1, {}, a);
    reel.draw('metro', 3, {}, b);
    reel.draw('metro', 1, {}, c);
    expect(c).toEqual(a);
    expect(b).not.toEqual(a);
  });

  it('kart: sabah önce kırmızı sonra yeşil, akşam ilk okutmada yeşil', () => {
    const reel = new PrologReel('pinar'),
      px = out();
    // okuyucu halkasının sol kenarı (kart buraya gelmez)
    const ring = (t: number, ev: boolean) => {
      reel.draw('turnike', t, { ev }, px);
      const c = px[at(26, 136)];
      return (c & 255) > ((c >> 8) & 255)
        ? 'kırmızı'
        : ((c >> 8) & 255) > ((c >> 16) & 255)
          ? 'yeşil'
          : 'mavi';
    };
    expect([ring(0.2, false), ring(0.8, false), ring(3, false)]).toEqual(['mavi', 'kırmızı', 'yeşil']);
    expect([ring(0.2, true), ring(1, true)]).toEqual(['mavi', 'yeşil']);
  });

  it('yatay ekran güvenli kadrajı gösterir: uzun karenin ortasıyla aynı (kenar karartması dışında)', () => {
    const tall = new PrologReel('mahmut'),
      safe = new PrologReel('mahmut');
    safe.frame(0, 0, 0);
    expect(safe.size).toEqual({ w: PW, h: PH });
    expect(tall.size).toEqual({ w: PW + SIDE * 2, h: TOP + PH + BOT });
    const a = out(),
      b = new Uint32Array(PW * PH);
    for (const sc of LIT) {
      tall.draw(sc, 0.8, {}, a);
      safe.draw(sc, 0.8, {}, b);
      let same = 0,
        n = 0;
      for (let y = 50; y < 112; y++)
        for (let x = 80; x < 208; x++, n++) if (a[at(x, y)] === b[y * PW + x]) same++;
      expect(same / n, sc).toBeGreaterThan(0.97);
    }
  });

  it('karanlık: alarm yoksa siyah, alarmda telefon ışığı yüzü çizer; yağmur yalnız yağmurlu sabahta', () => {
    const reel = new PrologReel('pinar'),
      [a, b] = [out(), out()];
    reel.draw('black', 2, {}, a);
    expect(new Set(a).size).toBe(1);
    reel.draw('black', 1.3, { alarm: 1 }, a);
    expect(new Set(a).size).toBeGreaterThan(20);
    for (const sc of ['street', 'levent', 'bus', 'dolmus', 'traffic']) {
      reel.draw(sc, 1, {}, a);
      reel.draw(sc, 1, { wx: 'rain' }, b);
      expect(b, sc).not.toEqual(a);
    }
  });

  it('Nuri trafikte scooter, ötekiler araba; göz kapağı kareyi kapatıp açar', () => {
    const px = out(),
      roof = (id: PersonaId) => {
        new PrologReel(id).draw('traffic', 1, {}, px);
        return px[at(60, -10)];
      };
    expect(roof('nuri')).not.toBe(roof('mehmet'));
    const reel = new PrologReel('ibo');
    reel.draw('servis', 1, {}, px, 1);
    const shut = new Map<number, number>();
    for (const c of px) shut.set(c, (shut.get(c) ?? 0) + 1);
    expect(Math.max(...shut.values()) / px.length).toBeGreaterThan(0.9);
  });

  it("çay ocağı: Murat Bey yalnız `murat` twist'inde yok; 17:55'te ampul sönük", () => {
    const reel = new PrologReel('hale'),
      [a, b, c] = [out(), out(), out()],
      navy = (px: Uint32Array) => {
        // Murat Bey'in önlüğünün durduğu yer
        let n = 0;
        for (let y = 118; y < 150; y++)
          for (let x = 40; x < 100; x++) n += px[at(x, y)] === a[at(x, y)] ? 1 : 0;
        return n / (32 * 60);
      };
    reel.draw('cay', 6, { ev: true }, a);
    reel.draw('cay', 6, { ev: true, id: 'murat' }, b);
    reel.draw('cay', 6, { ev: true, clk: '17:55' }, c);
    expect(navy(b)).toBeLessThan(0.1);
    expect(navy(c)).toBeGreaterThan(0.6);
    const lum = (px: Uint32Array, x: number, y: number) => px[at(x, y)] & 255;
    expect(lum(a, 150, -18)).toBeGreaterThan(lum(c, 150, -18) + 60);
  });

  it('boss girişleri: kapı açılır, CEO önce gölge sonra ışıkta; İK kalemi perde kapanınca; saat panelden', () => {
    const reel = new PrologReel('serkan'),
      px = out(),
      sum = (x0: number, y0: number, w: number, h: number) => {
        let n = 0;
        for (let y = y0; y < y0 + h; y++)
          for (let x = x0; x < x0 + w; x++) {
            const c = px[at(x, y)];
            n += (c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255);
          }
        return n / (w * h * 3);
      };
    reel.draw('gmRev', 2.4, {}, px);
    const dark = sum(120, 20, 40, 50);
    reel.draw('gmRev', 4, {}, px);
    expect(sum(120, 20, 40, 50)).toBeGreaterThan(dark + 40);
    reel.draw('perf', 0.2, { walk: 1 }, px);
    const lit = sum(20, 0, 100, 60);
    reel.draw('perf', 0.6, { walk: 1 }, px);
    expect(sum(20, 0, 100, 60)).toBeLessThan(lit - 60);
    const [a, b] = [out(), out()];
    reel.draw('gmElev', 2, {}, a);
    reel.draw('gmElev', 2, { clk: '17:45' }, b);
    // saat değişir, kapı açılır: BEDO'nun camgöbeği ışığı görünür
    expect(b[at(144, 60)]).not.toBe(a[at(144, 60)]);
    const clock = (px: Uint32Array) =>
      Array.from({ length: 16 }, (_, y) => [...px.slice(at(18, y - 32), at(62, y - 32))].join()).join();
    expect(clock(b)).not.toBe(clock(a));
  });

  it('ısıtma parça parça biter ve ilk kareyi değiştirmez', () => {
    const cold = new PrologReel('timur'),
      warm = new PrologReel('timur'),
      list = NEW.map((sc) => ({ sc, o: {} }));
    let n = 0;
    while (warm.warm(list)) expect(++n).toBeLessThan(900);
    expect(n).toBeGreaterThan(80);
    expect(NEW.every((sc) => warm.ready(sc, {}))).toBe(true);
    expect(cold.ready('home', {})).toBe(false);
    // Murat Bey kendi ocağında yalnızdır, twist'te ise hiç yoktur: ısıtma ikisinde de biter
    for (const o of [{}, { ev: true, id: 'murat' }]) {
      const reel = new PrologReel('murat');
      n = 0;
      while (reel.warm([{ sc: 'cay', o }])) expect(++n).toBeLessThan(900);
      expect(reel.ready('cay', o)).toBe(true);
    }
    const [a, b] = [out(), out()];
    cold.draw('home', 4.9, {}, a);
    warm.draw('home', 4.9, {}, b);
    expect(b).toEqual(a);
  });
});

describe('cel-fine', () => {
  it('çizim bandı figürü değiştirmez', () => {
    const f = DRAWN_LOOKS['ibo']!.figure,
      plain = f.frames[f.idle]();
    let taped: Cel | undefined;
    const tapes = record(() => void (taped = f.frames[f.idle]() as unknown as Cel));
    expect(tapes.size).toBeGreaterThan(0);
    expect(JSON.stringify(taped)).toBe(JSON.stringify(plain));
  });
  it.each(IDS)('%s: iki kat ayrıntı gerçek (2×2 blokların çoğu tek renk değil), gözler kapanır', (id) => {
    const f = DRAWN_LOOKS[id]!.figure,
      b = fine(f.frames[f.idle]);
    let mixed = 0;
    for (let y = 0; y < b.h - 1; y += 2)
      for (let x = 0; x < b.w - 1; x += 2) {
        const p = [
          b.px[y * b.w + x],
          b.px[y * b.w + x + 1],
          b.px[(y + 1) * b.w + x],
          b.px[(y + 1) * b.w + x + 1],
        ];
        if (new Set(p).size > 1) mixed++;
      }
    expect(mixed).toBeGreaterThan(900);
    if (id === 'mehmet') return; // siyah gözlük: kapanan göz görünmez
    const who = castOf(id);
    for (const k of [1, 2] as const) expect(who.bust(k, true).px).not.toEqual(who.bust(k, false).px);
  });
});

describe('mürekkep dili (prolog-cast)', () => {
  const count = (b: { px: Int32Array }, c: string) => b.px.filter((v) => v === hx(c)).length;
  it('Pınar haritalardan gelir; bardak ayrı parça: başta kahve yok, pozlarda var', () => {
    const who = castOf('pinar');
    expect(count(who.bust(2, false), INK_PAL.skin)).toBeGreaterThan(1500);
    for (const c of [INK_PAL.coffee, INK_PAL.latte, INK_PAL.green, INK_PAL.nail])
      expect(count(who.bust(2, false), c), c).toBeLessThan(6);
    for (const p of ['idle', 'guard', 'card'] as const)
      expect(count(who.figure(p), INK_PAL.coffee), p).toBeGreaterThan(60);
  });
  it('parça parça üretilen portre tek seferde çizilenle birebir aynı', () => {
    for (const k of [1, 2] as const) {
      const d = inkPortrait(k).pixels(),
        got = portrait(k).px;
      let diff = 0;
      for (let i = 0; i < got.length; i++) {
        const c = d[i * 4 + 3] ? (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2] : -1;
        if (c !== got[i]) diff++;
      }
      expect(diff, `${k} kat`).toBe(0);
    }
  });
  it('her personanın dış konturu ön planda 2 px (mürekkep payı)', () => {
    for (const id of IDS) {
      const b = castOf(id).light(castOf(id).figure('idle'), { amb: [1, 1, 1] });
      expect(count(b, '#15171c') / b.px.filter((v) => v >= 0).length, id).toBeGreaterThan(0.08);
    }
  });
});
