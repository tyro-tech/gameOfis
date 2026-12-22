import { describe, expect, it } from 'vitest';
import type { PersonaId } from '../data';
import { record, type Cel } from './cel';
import { fine } from './cel-fine';
import { heroFigure } from './hero-look';
import { INK_PAL } from './pinar-ink';
import { castOf } from './prolog-cast';
import { hx } from './prolog-kit';
import { PH, PW, PrologReel, hasProlog } from './prolog-scenes';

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
const out = () => new Uint32Array(PW * PH);

describe('prolog sahneleri (288×162)', () => {
  it('11 persona da büyük figürüyle oynar; kaydı olmayan sahne eskide kalır', () => {
    for (const id of IDS)
      for (const sc of ['home', 'metro', 'turnike']) expect(hasProlog(sc, id), `${id} ${sc}`).toBe(true);
    expect(hasProlog('levent', 'pinar')).toBe(false);
  });

  it.each(IDS)('%s: her sahne her anda dolu, delik ve düz kare yok', (id) => {
    const reel = new PrologReel(id),
      px = out();
    for (const ev of [false, true])
      for (const [sc, ts] of [
        ['home', [0, 1.4, 2.6, 3.3, 4.9, 6, 9]],
        ['metro', [0, 2.3, 4.6]],
        ['turnike', [0, 0.9, 2.55, 3.6]],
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
      const c = px[136 * PW + 26];
      return (c & 255) > ((c >> 8) & 255)
        ? 'kırmızı'
        : ((c >> 8) & 255) > ((c >> 16) & 255)
          ? 'yeşil'
          : 'mavi';
    };
    expect([ring(0.2, false), ring(0.8, false), ring(3, false)]).toEqual(['mavi', 'kırmızı', 'yeşil']);
    expect([ring(0.2, true), ring(1, true)]).toEqual(['mavi', 'yeşil']);
  });

  it('ısıtma parça parça biter ve ilk kareyi değiştirmez', () => {
    const cold = new PrologReel('timur'),
      warm = new PrologReel('timur'),
      list = ['home', 'metro', 'levent', 'turnike'].map((sc) => ({ sc, o: {} }));
    let n = 0;
    while (warm.warm(list)) expect(++n).toBeLessThan(120);
    expect(n).toBeGreaterThan(20);
    const [a, b] = [out(), out()];
    cold.draw('home', 4.9, {}, a);
    warm.draw('home', 4.9, {}, b);
    expect(b).toEqual(a);
  });
});

describe('cel-fine', () => {
  it('çizim bandı figürü değiştirmez', () => {
    const f = heroFigure('ibo')!,
      plain = f.frames[f.idle]();
    let taped: Cel | undefined;
    const tapes = record(() => void (taped = f.frames[f.idle]() as unknown as Cel));
    expect(tapes.size).toBeGreaterThan(0);
    expect(JSON.stringify(taped)).toBe(JSON.stringify(plain));
  });
  it.each(IDS)('%s: iki kat ayrıntı gerçek (2×2 blokların çoğu tek renk değil), gözler kapanır', (id) => {
    const f = heroFigure(id)!,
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
  it('her personanın dış konturu ön planda 2 px (mürekkep payı)', () => {
    for (const id of IDS) {
      const b = castOf(id).light(castOf(id).figure('idle'), { amb: [1, 1, 1] });
      expect(count(b, '#15171c') / b.px.filter((v) => v >= 0).length, id).toBeGreaterThan(0.08);
    }
  });
});
