import { describe, expect, it, vi } from 'vitest';

vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));

import { WD } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { banOf } from './mode-ban';
import { Rng } from './rng';
import { NEAR, holdFire } from './weapon-hold';
import { WEAPONS, weaponFn } from './weapons';

/**
 * Etrafta kimse yokken hiçbir silah atmaz (Cenk 2026-12-23). Döngü GameScene.step'inkiyle aynı sırada: bekleme süresi
 * düşer, dolduysa `holdFire` sorulur, sonra silah çalışır. Yeni silah da bu listeye kendiliğinden girer.
 */
/** sürekli dönen / yayılan silahlar: "atış" anı yok */
const ALWAYS = new Set(['cay', 'postit', 'tepsitur']);
const IDS = Object.keys(WD).filter((id) => weaponFn(id) && !ALWAYS.has((WD[id].base as string) ?? id));
const VIEW = { w: 390, h: 844 };

interface E {
  x: number;
  y: number;
  r: number;
  hp: number;
}
function scene(iv: boolean, en: E[] = [], hold = true) {
  let acts = 0;
  const act = () => void acts++;
  const near = (x: number, y: number, n: number, R: number) =>
    s.en.filter((e) => Math.hypot(e.x - x, e.y - y) <= R).slice(0, n);
  const s = {
    cfg: iv ? { mode: 'survivor', iv: true } : { mode: 'story' },
    ban: iv ? banOf({ mode: 'survivor', iv: true }) : null,
    p: { x: 0, y: 0, dx: 1, dy: 0, areaMul: 1, cdMul: 1, face: 1, moving: true },
    rt: 10,
    wt: {} as Record<string, number>,
    f2: { mod: {} },
    perks: {},
    rng: new Rng(7),
    en,
    bosses: [],
    ebul: [] as { x: number; y: number; dead?: boolean }[],
    orbit: [],
    shots: { push: act, length: 0, [Symbol.iterator]: [][Symbol.iterator] },
    puddles: { push: act, length: 0 },
    posts: { push: act, length: 0 },
    add: new Proxy({}, { get: () => act }),
    attackAnim: act,
    addFx: act,
    hit: act,
    query: (x: number, y: number, R: number, fn: (e: E) => void) => near(x, y, 99, R + 6).forEach(fn),
    bossNear: () => undefined,
    nearest: near,
    onScreen: (e: E, m = 0) => Math.abs(e.x) < VIEW.w / 2 + m && Math.abs(e.y) < VIEW.h / 2 + m,
  };
  const g = s as unknown as GameScene;
  /** `sec` sn oynat; atış denemesi sayısı (ilk atışta durur) */
  const run = (id: string, sec: number) => {
    for (let k = 0; k < sec * 60 && !acts; k++) {
      s.wt[id] = (s.wt[id] || 0) - 1 / 60;
      if (hold && s.wt[id] <= 0 && holdFire(g, id, 0)) s.wt[id] = 1e-3;
      try {
        weaponFn(id)!(g, id, 0, 1 / 60);
      } catch {
        acts++; // sahte sahnede olmayan bir parçaya uzandı: atıyordu
      }
    }
    return acts;
  };
  return { s, g, run };
}

describe('etrafta kimse yokken silah bekler', () => {
  it('liste boş değil, her silah tanınıyor', () => {
    expect(IDS.length).toBeGreaterThan(20);
    expect(Object.keys(WEAPONS)).toEqual(expect.arrayContaining(['lodos', 'latte', 'kart']));
  });
  for (const iv of [true, false])
    it(`${iv ? 'Mülakat' : 'Hikâye'}: boş sahada 5 sn, hiçbir silah atmaz`, () => {
      const fired = IDS.filter((id) => scene(iv).run(id, 5) > 0);
      expect(fired).toEqual([]);
    });
  it('kural olmadan Mülakat’ta Lodos ve Ataş boşa atıyordu (test duyarlı)', () => {
    // Sessize Al Mülakat'ta levha diker: boş sahada kendisi dikmez (sig-place.test.ts)
    for (const id of ['lodos', 'atas', 'kart', 'faks'])
      expect(scene(true, [], false).run(id, 5), id).toBeGreaterThan(0);
  });
  it('biri yaklaşınca aynı karede atar; arkadaki de sayılır (yön kuralı silahın kendisinde)', () => {
    for (const id of ['lodos', 'atas', 'kart', 'sessiz', 'faks', 'kartvizit', 'legacy']) {
      for (const x of [NEAR - 10, -(NEAR - 10)]) {
        const t = scene(id !== 'sessiz'); // Mülakat'ta levhanın kendi tehdit menzili var
        expect(t.run(id, 1), id).toBe(0);
        t.s.en.push({ x, y: 0, r: 6, hp: 10 });
        expect(t.run(id, 1 / 60), `${id} ${x}`).toBeGreaterThan(0);
      }
    }
  });
  it('uzaktaki düşman yetmez; uzun menzilli evrimde kendi menzili geçerli', () => {
    const far = (x: number) => [{ x, y: 0, r: 6, hp: 10 }];
    expect(holdFire(scene(true, far(NEAR + 5)).g, 'lodos', 0)).toBe(true);
    const t = scene(true, far(NEAR + 5));
    t.s.p.areaMul = 1.5; // Poyraz 150 × 1,5 + 20 = 245
    expect(holdFire(t.g, 'poyraz', 0)).toBe(false);
  });
  it('Latte (Mülakat, menzil tavanı yok): ekrandaki hedefe atar, ekran dışındakine atmaz', () => {
    const at = (x: number, y: number) => holdFire(scene(true, [{ x, y, r: 6, hp: 10 }]).g, 'latte', 0);
    expect(at(0, 400)).toBe(false);
    expect(at(260, 0)).toBe(true);
    expect(holdFire(scene(false).g, 'latte', 0)).toBe(false); // Hikâye: 140 px menzil silahın kendisinde
  });
  it('mermi savuran dal: yakındaki düşman mermisi de sebeptir', () => {
    const m = Object.entries(WD.lodos.mods ?? {}).find(([, v]) => v.fx.reflect)?.[0];
    if (!m) return;
    const t = scene(true);
    (t.s.f2.mod as Record<string, string>).lodos = m;
    expect(holdFire(t.g, 'lodos', 0)).toBe(true);
    t.s.ebul.push({ x: 50, y: 0 });
    expect(holdFire(t.g, 'lodos', 0)).toBe(false);
  });
});
