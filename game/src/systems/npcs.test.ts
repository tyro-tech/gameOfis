import { describe, expect, it } from 'vitest';
import { CATCH_T, IN_MAX, updateNpcs, type Npc } from './npcs';
import type { GameScene } from '../scenes/GameScene';
import MUH from '../data/muhabbet.json';
import { ALL_LINES, lineById } from './lines/book';

/**
 * updateNpcs'in kullandığı kadar sahne: kahraman, NPC listesi, görüş yarıçapı. Çaysız ziyaret: çay yok (add yok;
 * çağrılırsa test düşer), laf yalnız `tea:yok` bandından (said).
 */
function world(spd: number, d = 334) {
  const n = {
    x: d,
    y: 0,
    st: 'in',
    t: 0,
    face: 1,
    dry: true,
    visit: 1,
    spr: { destroy() {} },
  } as unknown as Npc;
  const said: [string, string][] = [];
  const s = {
    p: { x: 0, y: 0, spd },
    npcs: [n],
    viewR: () => 400,
    persona: 'pinar',
    muratVisits: 1,
    say: (_o: unknown, text: string, _t: number, who: string) => said.push([who, text]),
  } as unknown as GameScene;
  return { s, n, said };
}
/** Murat'ın varış süresi (sn); kahraman `vx` px/sn ile Murat'tan uzaklaşır. */
function arrive(spd: number, vx: number, dt = 1 / 30) {
  const { s, n } = world(spd);
  for (let t = 0; t < 30; t += dt) {
    s.p.x -= vx * dt;
    updateNpcs(s, dt);
    if (n.st !== 'in') return t;
  }
  return Infinity;
}

describe('Murat Bey yetişme kuralı (QA B4)', () => {
  it('duran kahramana eskisi gibi yürür, IN_MAX içinde varır', () => {
    const t = arrive(60, 0);
    expect(t).toBeLessThanOrEqual(IN_MAX + 0.05);
    expect(t).toBeGreaterThan(CATCH_T); // ilk saniyeler sakin yürüyüş
  });
  it('tam hızla kaçan kahramana da IN_MAX içinde varır (eskiden hiç varamıyordu)', () => {
    for (const spd of [50, 66, 90]) expect(arrive(spd, spd)).toBeLessThanOrEqual(IN_MAX + 0.05);
  });
  it('kestirmeden gelişte kahramanın yanına konur, sonra durur', () => {
    const { s, n } = world(66);
    for (let t = 0; t <= IN_MAX + 0.1 && n.st === 'in'; t += 1 / 30) {
      s.p.x -= 66 / 30;
      updateNpcs(s, 1 / 30);
    }
    expect(n.st).not.toBe('in');
    expect(Math.hypot(n.x - s.p.x, n.y - s.p.y)).toBeLessThan(40);
  });
  it('bozuk hız (NaN) kuralı bozmaz', () => {
    expect(arrive(Number.NaN, 0)).toBeLessThanOrEqual(IN_MAX + 0.05);
  });
});

describe('Murat Bey çaysız ziyaret (T3b)', () => {
  it.runIf(MUH.approved)('çay bırakmaz, hitap etmez; yalnız tea:yok fısıltısı/muhabbeti, sonra gider', () => {
    const { s, n, said } = world(60);
    for (let t = 0; t < 30 && !n.gone; t += 1 / 30) updateNpcs(s, 1 / 30);
    expect(n.gone).toBe(true);
    const npc = said.filter(([w]) => w === 'npc').map(([, x]) => x);
    expect(npc.length).toBe(1);
    const dry = new Set(ALL_LINES.filter((l) => l.when?.tags?.includes('tea:yok')).map((l) => l.text));
    expect(dry.has(npc[0]), npc[0]).toBe(true);
    // karşılıklıysa kahramanın cevabı (`then`) gelir, fısıltıysa kahraman susar
    const l = ALL_LINES.find((x) => x.text === npc[0] && x.when?.tags?.includes('tea:yok'));
    const ans = lineById(l?.then?.[0])?.text;
    expect(said.filter(([w]) => w === 'hero').map(([, x]) => x)).toEqual(ans ? [ans] : []);
  });
});
