import { describe, expect, it } from 'vitest';
import { ED, SURVIVOR } from '../data';
import {
  CONTACT_PAD,
  CONTACT_Y,
  dashBand,
  dashContact,
  dashEnd,
  dashStep,
  newDash,
  teleK,
  type DashDef,
  type DashSt,
} from './dasher';

const D: DashDef = { trig: 80, tele: 0.7, spd: 200, len: 150, hit: 12, tired: 1.2, tiredMul: 0.35 };
const DT = 1 / 60;

/** `n` adım koşar; düşmanı dönen hızla yürütür (yürüyüşte hedefe `walk` hızıyla). */
function run(
  s: DashSt,
  n: number,
  pos: { x: number; y: number },
  tgt: () => { x: number; y: number },
  walk = 20,
) {
  const log: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = tgt(),
      m = dashStep(s, D, pos.x, pos.y, t.x, t.y, DT);
    if (m.k === 'walk' || m.k === 'slow') {
      const d = Math.hypot(t.x - pos.x, t.y - pos.y) || 1,
        k = m.k === 'slow' ? D.tiredMul : 1;
      pos.x += ((t.x - pos.x) / d) * walk * k * DT;
      pos.y += ((t.y - pos.y) / d) * walk * k * DT;
    } else {
      pos.x += m.vx * DT;
      pos.y += m.vy * DT;
    }
    log.push(s.st);
  }
  return log;
}

describe('dasher: döngü', () => {
  it('tetik mesafesinin dışında yürür, içinde durup uyarır (yön o anda kilitlenir)', () => {
    const s = newDash();
    expect(dashStep(s, D, 0, 0, 100, 0, DT).k).toBe('walk');
    const m = dashStep(s, D, 0, 0, 0, 60, DT);
    expect(m).toMatchObject({ k: 'stop', tele: true });
    expect(s.st).toBe('tele');
    expect(s.ux).toBeCloseTo(0);
    expect(s.uy).toBeCloseTo(1);
  });

  it('uyarı süresi dolmadan atılmaz (uyarısız hasar yok)', () => {
    const s = newDash(),
      pos = { x: 0, y: 0 };
    dashStep(s, D, 0, 0, 50, 0, DT);
    const steps = Math.floor(D.tele / DT) - 1;
    for (let i = 0; i < steps; i++) {
      expect(dashStep(s, D, pos.x, pos.y, 50, 0, DT).k).toBe('stop');
      expect(dashContact(s, D)).toBe(0);
    }
    expect(teleK(s, D)).toBeGreaterThan(0.9);
  });

  it('atılma kilitli yönde düz gider, hedef kaçsa da takip etmez; menzilde durur', () => {
    const s = newDash(),
      pos = { x: 0, y: 0 };
    dashStep(s, D, 0, 0, 50, 0, DT); // sağa kilitlendi
    let hero = { x: 50, y: 0 };
    const start = { ...pos },
      log = run(s, 200, pos, () => {
        hero = { x: hero.x, y: hero.y + 3 }; // kahraman aşağı kaçar
        return hero;
      });
    expect(log).toContain('dash');
    const dashFrom = log.indexOf('dash'),
      dashTo = log.indexOf('tired');
    expect(dashTo).toBeGreaterThan(dashFrom);
    // atılma bitiminde (yorgun başlar) yol tam menzil, sapma yok
    const s2 = newDash(),
      p2 = { ...start };
    dashStep(s2, D, 0, 0, 50, 0, DT);
    run(s2, dashTo + 1, p2, () => ({ x: 50, y: 300 }));
    expect(p2.x).toBeCloseTo(D.len, 5);
    expect(p2.y).toBeCloseTo(0, 5);
    // hat ucu = atılmanın bittiği yer
    expect(dashEnd({ ...newDash(), ux: 1, uy: 0 }, D, 0, 0)).toEqual({ x: D.len, y: 0 });
  });

  it('atılma hızı veriden, yavaşlatma çarpanı atılmayı da yavaşlatır', () => {
    const s = newDash();
    dashStep(s, D, 0, 0, 10, 0, DT);
    s.t = D.tele;
    const m = dashStep(s, D, 0, 0, 10, 0, DT);
    expect(m.k).toBe('dash');
    expect(m.vx).toBeCloseTo(D.spd);
    const s2 = { ...s, st: 'dash' as const, went: 0 };
    expect(dashStep(s2, D, 0, 0, 10, 0, DT, 0.5).vx).toBeCloseTo(D.spd * 0.5);
  });

  it('atılma başına tek temas hasarı; yorgunluk sonra yürüyüşe döner ve döngü tekrarlar', () => {
    const s = newDash(),
      pos = { x: 0, y: 0 },
      hero = { x: 40, y: 0 };
    dashStep(s, D, 0, 0, hero.x, hero.y, DT);
    s.t = D.tele;
    dashStep(s, D, 0, 0, hero.x, hero.y, DT);
    expect(s.st).toBe('dash');
    expect(dashContact(s, D)).toBe(D.hit);
    expect(dashContact(s, D)).toBe(0);
    const log = run(s, Math.ceil((D.len / D.spd + D.tired) / DT) + 5, pos, () => ({ x: 400, y: 0 }));
    expect(log).toContain('tired');
    expect(s.st).toBe('walk');
    // yeni döngü: yeniden uyarı → yeni atılmada temas yine bir kez
    dashStep(s, D, 0, 0, 30, 0, DT);
    expect(s.st).toBe('tele');
    s.t = D.tele;
    dashStep(s, D, 0, 0, 30, 0, DT);
    expect(dashContact(s, D)).toBe(D.hit);
  });

  it('yorgunken yavaş kip döner', () => {
    const s: DashSt = { ...newDash(), st: 'tired' };
    expect(dashStep(s, D, 0, 0, 10, 0, DT).k).toBe('slow');
  });

  it('bozuk girdi güvenli: NaN / dt ≤ 0 durumu ilerletmez, uyarısız atılmaz', () => {
    const s = newDash();
    expect(dashStep(s, D, NaN, 0, 10, 0, DT)).toMatchObject({ k: 'walk', vx: 0, vy: 0 });
    expect(dashStep(s, D, 0, 0, 10, 0, 0).k).toBe('walk');
    expect(s.st).toBe('walk');
    // tam üstündeyse (d = 0) yön belirsiz: uyarı başlamaz
    expect(dashStep(s, D, 5, 5, 5, 5, DT).k).toBe('walk');
    const t: DashSt = { ...newDash(), st: 'tele' };
    expect(dashStep(t, D, 0, 0, NaN, 0, DT).k).toBe('stop');
    expect(t.st).toBe('tele');
  });
});

describe('dasher: hat = vurulacak alan', () => {
  it('şerit yarı genişliği temas alanının hatta dik yarıçapı', () => {
    const r = 6;
    // yatay atılma: dik yön dikey, temas dikeyde 1,4 sıkışık
    expect(dashBand({ ux: 1, uy: 0 }, r)).toBeCloseTo((r + CONTACT_PAD) / CONTACT_Y);
    // dikey atılma: dik yön yatay
    expect(dashBand({ ux: 0, uy: 1 }, r)).toBeCloseTo(r + CONTACT_PAD);
    // şeridin kenarındaki nokta temas sınırında
    for (const a of [0.3, 1.1, 2.4, 4]) {
      const s = { ux: Math.cos(a), uy: Math.sin(a) },
        w = dashBand(s, r),
        px = -s.uy * w,
        py = s.ux * w;
      expect(Math.hypot(px, py * CONTACT_Y)).toBeCloseTo(r + CONTACT_PAD);
    }
  });
});

describe('dasher: veri', () => {
  it('ed.json dasher: sayılar veride, uyarı 0,6–0,8 sn, onaylı metin', () => {
    const E = ED.dasher;
    expect(E).toBeDefined();
    const d = E.dash!;
    expect(d.tele).toBeGreaterThanOrEqual(0.6);
    expect(d.tele).toBeLessThanOrEqual(0.8);
    for (const k of ['trig', 'spd', 'len', 'hit', 'tired', 'tiredMul'] as const)
      expect(d[k]).toBeGreaterThan(0);
    expect(d.sayP).toBeLessThanOrEqual(0.3);
    expect(E.name).toBe('Deadline Koşucusu');
    expect(E.line).toBe('Durur, hedef alır, düz koşar. Teslimden sonra yorulur.');
    expect(d.say).toBe('Yetiştirmem lazım.');
    // atılma kahramandan hızlı (kaçmak uyarıyla olur), menzil tetik mesafesinden uzun (kahramanı geçer)
    expect(d.spd).toBeGreaterThan(80);
    expect(d.len).toBeGreaterThan(d.trig);
  });

  it('yalnız Mülakat Günü doğurur (survivor.json trickle; başka veri dasher doğurmaz)', () => {
    expect(SURVIVOR.trickle?.some((x) => x.type === 'dasher')).toBe(true);
    for (const r of SURVIVOR.rows) expect(r.types).not.toContain('dasher');
    for (const e of SURVIVOR.events) expect(e.type).not.toBe('dasher');
  });
});
