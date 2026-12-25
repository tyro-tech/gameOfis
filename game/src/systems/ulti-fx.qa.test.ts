import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));
vi.mock('../platform/haptics', () => ({
  Haptic: { heavy: vi.fn(), medium: vi.fn(), select: vi.fn(), hurt: vi.fn() },
}));
// ulti-fx (B dalgası) GameScene'den NOTIFY değerini alıyor; sahneyi (Phaser) yüklememek için sahte
vi.mock('../scenes/GameScene', () => ({ NOTIFY: new Set<string>() }));
vi.mock('./speech', async (orig) => ({ ...(await orig<typeof import('./speech')>()), readTime: () => 1 }));
vi.mock('../ui/heroArt', () => ({ HERO_COL: { pinar: '#ffaacc', mahmut: '#ccaa88' } }));

import { ULTI, type PersonaId } from '../data';
import { fireUlti, ultiMagnet, ultiSlow, ultiStep } from './ulti-fx';
import { UltiBar, ULTI_BOSS_CAP } from './ulti';
import type { GameScene } from '../scenes/GameScene';

/**
 * QA regresyon (T6): ulti-fx'in sahne yapıştırması, sahte GameScene ile (Phaser yok). Sahte sahnenin `ultiHit` ve
 * `kill`'i GameScene.ts'teki gerçekleriyle aynı sözleşmeyi uygular (boss: bossShare tavanı; ölünce kill → onKill /
 * onBossKill); testin gücü ulti-fx.ts'in sırası ve koşullarında (fire → step → end).
 */
interface E {
  x: number;
  y: number;
  r: number;
  hp: number;
  maxhp: number;
  xp: number;
  boss?: boolean;
  seg?: boolean;
  line?: boolean;
  dead?: boolean;
  stun?: number;
}
const mk = (x: number, y: number, o: Partial<E> = {}): E => ({
  x,
  y,
  r: 6,
  hp: 100,
  maxhp: 100,
  xp: 1,
  ...o,
});

function scene(persona: PersonaId, o: { hp?: number; maxHp?: number; start?: number; mul?: number } = {}) {
  const s = {
    persona,
    manual: true,
    hitStop: 0,
    ultiShield: 0,
    ultiPt: null as { x: number; y: number } | null,
    p: { x: 0, y: 0, dx: 1, dy: 0, hp: o.hp ?? 50, maxHp: o.maxHp ?? 100 },
    en: [] as E[],
    ultiBar: new UltiBar(o.mul ?? 1, persona === 'ibo' ? 1.5 : 1, o.start ?? 100),
    rng: { next: () => 0 },
    said: [] as string[],
    floats: [] as string[],
    ultiReadyCalls: 0,
    emitted: [] as [string, unknown][],
    events: {
      emit: (k: string, v?: unknown) => {
        s.emitted.push([k, v]);
      },
    },
    flash: vi.fn(),
    addFx: vi.fn(),
    say: (_w: unknown, line: string) => void s.said.push(line),
    floatText: (_x: number, _y: number, v: string) => void s.floats.push(v),
    onUltiReady: () => void s.ultiReadyCalls++,
    kill(e: E) {
      if (e.dead) return;
      e.dead = true;
      if (e.boss && !e.seg) s.ultiBar.onBossKill();
      else s.ultiBar.onKill(e.xp);
    },
    ultiHit(e: E, frac: number, bossFrac: number) {
      if (e.dead) return;
      const boss = e.boss && !e.seg,
        d = boss ? s.ultiBar.bossShare(e, e.maxhp, e.maxhp * bossFrac) : e.maxhp * frac;
      if (d <= 0) return;
      e.hp -= d;
      if (e.hp <= 0) s.kill(e);
    },
  };
  return s;
}
type S = ReturnType<typeof scene>;
const as = (s: S) => s as unknown as GameScene;
/** ultiyi bitirene dek `dt` adımlarıyla ilerlet */
const run = (s: S, secs: number, dt = 0.05, frozen = false) => {
  for (let t = 0; t < secs; t += dt) ultiStep(as(s), dt, dt, frozen);
};

beforeEach(() => vi.clearAllMocks());

describe('fireUlti genel', () => {
  it('çubuk dolu değilse false; yan etki yok', () => {
    const s = scene('mahmut', { start: 99 });
    expect(fireUlti(as(s))).toBe(false);
    expect(s.ultiShield).toBe(0);
    expect(s.emitted).toHaveLength(0);
  });
  it('tanımsız persona: ultiBar null olduğu için ultiStep/ultiSlow güvenli, ultiMagnet 1', () => {
    const s = scene('mahmut');
    (s as { ultiBar: unknown }).ultiBar = null;
    expect(() => ultiStep(as(s), 0.1, 0.1, false)).not.toThrow();
    expect(ultiSlow(as(s))).toBeNull();
    expect(ultiMagnet(as(s))).toBe(1);
  });
  it('tetik metni: onaylıysa persona repliği (say), art arda aynı satır yok; onaysızsa yalnız nötr "ULTİ!"', () => {
    for (const id of ['pinar', 'mahmut', 'ibo', 'serkan'] as const) {
      const s = scene(id, { start: 100 });
      expect(fireUlti(as(s)), id).toBe(true);
      expect(s.emitted.some(([k, v]) => k === 'ulti' && v === true)).toBe(true);
      if (!ULTI.approved) {
        expect(s.said, id).toEqual([]);
        expect(s.floats, id).toContain(ULTI.neutral.fire);
        continue;
      }
      // rng sabit 0: tekrar önleme olmasa hep ilk satır gelirdi
      for (let i = 0; i < 3; i++) {
        run(s, ULTI.persona[id]!.dur + 0.2);
        s.ultiBar.v = 100;
        expect(fireUlti(as(s)), `${id} #${i + 2}`).toBe(true);
      }
      expect(s.said.length, id).toBe(4);
      for (const t of s.said) expect(ULTI.persona[id]!.say, id).toContain(t);
      for (let i = 1; i < s.said.length; i++) expect(s.said[i], `${id} #${i}`).not.toBe(s.said[i - 1]);
    }
  });
  it('headless (manual) modda hit-stop yok; gerçek modda ayarlı hitStop', () => {
    const a = scene('pinar');
    fireUlti(as(a));
    expect(a.hitStop).toBe(0);
    const b = scene('pinar');
    b.manual = false;
    fireUlti(as(b));
    expect(b.hitStop).toBe(ULTI.bar.hitStop);
  });
  it('çubuk hazır olunca onUltiReady yalnız BİR kez; boşalınca yeniden kurulur', () => {
    const s = scene('pinar', { start: 100 });
    run(s, 0.3);
    expect(s.ultiReadyCalls).toBe(1);
    fireUlti(as(s));
    run(s, ULTI.persona.pinar!.dur + 0.2);
    expect(s.ultiBar.active).toBe(0);
    s.ultiBar.v = 100;
    run(s, 0.1);
    expect(s.ultiReadyCalls).toBe(2);
  });
});

describe('Pınar (dünya yavaşlatma)', () => {
  it('yalnız aktifken yavaşlatır: düşman × slow, boss × bossSlow (ulti.json); bitince null', () => {
    const s = scene('pinar'),
      P = ULTI.persona.pinar!;
    expect(ultiSlow(as(s))).toBeNull();
    fireUlti(as(s));
    expect(ultiSlow(as(s))).toEqual({ e: P.slow, b: P.bossSlow });
    run(s, P.dur + 0.2);
    expect(ultiSlow(as(s))).toBeNull();
  });
  it('ağır çekimde (frozen) süre donar, yavaşlatma sürer; çözülünce kalan süreden devam', () => {
    const s = scene('pinar');
    fireUlti(as(s));
    run(s, 2);
    const left = s.ultiBar.active;
    run(s, 10, 0.05, true);
    expect(s.ultiBar.active).toBeCloseTo(left);
    expect(ultiSlow(as(s))).not.toBeNull();
    run(s, left + 0.2);
    expect(ultiSlow(as(s))).toBeNull();
  });
});

describe('Mahmut (kalkan + halka)', () => {
  it('kalkan süresi dur kadar; ulti ve kalkan birlikte biter (gerçek sn)', () => {
    const s = scene('mahmut');
    fireUlti(as(s));
    expect(s.ultiShield).toBe(ULTI.persona.mahmut!.dur);
    run(s, ULTI.persona.mahmut!.dur - 0.1);
    expect(s.ultiShield).toBeGreaterThan(0);
    run(s, 0.3);
    expect(s.ultiShield).toBe(0);
    expect(s.ultiBar.active).toBe(0);
  });
  it('ağır çekimde kalkan da donar (ulti süresiyle aynı)', () => {
    const s = scene('mahmut');
    fireUlti(as(s));
    run(s, 1);
    const sh = s.ultiShield;
    run(s, 5, 0.05, true);
    expect(s.ultiShield).toBeCloseTo(sh);
    expect(s.ultiBar.active).toBeGreaterThan(0);
  });
  it('halka: sıradan düşman itilir + sersemler; boss/segment itilmez, sersemlemez; boss hasarı ≤ %8; menzil dışı etkilenmez', () => {
    const s = scene('mahmut'),
      near = mk(40, 0),
      boss = mk(30, 0, { boss: true, maxhp: 1000, hp: 1000, r: 20 }),
      seg = mk(0, 30, { boss: true, seg: true }),
      far = mk(400, 0),
      dead = mk(10, 0, { dead: true }),
      ring = mk(-10, 10, { line: true });
    s.en.push(near, boss, seg, far, dead, ring);
    fireUlti(as(s));
    expect(near.x).toBeGreaterThan(40 + 70);
    expect(near.stun).toBe(1);
    expect(boss.x).toBe(30);
    expect(boss.stun).toBeUndefined();
    expect(seg.stun).toBeUndefined();
    expect(boss.maxhp - boss.hp).toBeLessThanOrEqual(boss.maxhp * ULTI_BOSS_CAP + 1e-9);
    expect(far.x).toBe(400);
    expect(far.hp).toBe(100);
    expect(dead.hp).toBe(100);
    expect(ring.hp).toBe(100); // kuyruk halkası (line) ulti dışı
  });
  it('halkanın devirdikleri çubuğu doldurmaz (ulti aktif)', () => {
    const s = scene('mahmut');
    for (let i = 0; i < 30; i++) s.en.push(mk(20, 0, { hp: 3, maxhp: 10 }));
    fireUlti(as(s));
    expect(s.en.every((e) => e.dead)).toBe(true);
    expect(s.ultiBar.v).toBe(0);
  });
  it('düşmanla üst üste (x=y=0) itme NaN üretmez', () => {
    const s = scene('mahmut'),
      e = mk(0, 0);
    s.en.push(e);
    fireUlti(as(s));
    expect(Number.isFinite(e.x) && Number.isFinite(e.y)).toBe(true);
  });
});

describe('İbrahim (rollback)', () => {
  it("kayıp yoksa en az %10 maxHp; kayıp büyükse en çok %40; can maxHp'yi aşmaz", () => {
    const a = scene('ibo', { hp: 50 });
    fireUlti(as(a));
    expect(a.p.hp).toBeCloseTo(60);
    const b = scene('ibo', { hp: 20 });
    b.ultiBar.onHurt(90);
    fireUlti(as(b));
    expect(b.p.hp).toBeCloseTo(60); // 20 + %40 (kayıp 90 → üst sınır 40)
    const c = scene('ibo', { hp: 95 });
    fireUlti(as(c));
    expect(c.p.hp).toBe(100);
    const d = scene('ibo', { hp: 100 });
    fireUlti(as(d));
    expect(d.p.hp).toBe(100);
    expect(d.floats.some((t) => t.startsWith('+'))).toBe(false); // tam canda "+0" yazısı yok
  });
  it('5 sn önceki hasar sayılmaz', () => {
    const s = scene('ibo', { hp: 10 });
    s.ultiBar.onHurt(30);
    s.ultiBar.tick(5.01, 0);
    s.ultiBar.v = 100;
    fireUlti(as(s));
    expect(s.p.hp).toBeCloseTo(20); // yalnız alt sınır %10
  });
  it('110 px içi sıradan düşman donar; boss ve menzil dışı donmaz; boss hasarı yok', () => {
    const s = scene('ibo'),
      a = mk(100, 0),
      boss = mk(50, 0, { boss: true, hp: 500, maxhp: 500, r: 20 }),
      far = mk(300, 0);
    s.en.push(a, boss, far);
    fireUlti(as(s));
    expect(a.stun).toBe(1.5);
    expect(boss.stun).toBeUndefined();
    expect(far.stun).toBeUndefined();
    expect(boss.hp).toBe(500);
  });
  it('ulti hasar vermez ve dolum yok', () => {
    const s = scene('ibo'),
      e = mk(20, 0);
    s.en.push(e);
    fireUlti(as(s));
    expect(e.hp).toBe(100);
    expect(s.ultiBar.v).toBe(0);
  });
});

describe('Serkan (toplama + patlama)', () => {
  it('nokta kahramanın 60 px önünde; mıknatıs ×3 yalnız aktifken', () => {
    const s = scene('serkan');
    expect(ultiMagnet(as(s))).toBe(1);
    fireUlti(as(s));
    expect(s.ultiPt).toEqual({ x: 60, y: 0 });
    expect(ultiMagnet(as(s))).toBe(3);
  });
  it('çekim: sıradan düşman noktaya yaklaşır ve sersemler; boss/segment çekilmez', () => {
    const s = scene('serkan'),
      e = mk(130, 0),
      boss = mk(130, 20, { boss: true, maxhp: 1000, hp: 1000, r: 20 }),
      seg = mk(130, -20, { boss: true, seg: true });
    s.en.push(e, boss, seg);
    fireUlti(as(s));
    run(s, 0.3);
    expect(e.x).toBeLessThan(130);
    expect(e.stun).toBeGreaterThan(0);
    expect(boss.x).toBe(130);
    expect(seg.x).toBe(130);
  });
  it('çekim noktaya vardığında aşmaz (titreme/aşma yok)', () => {
    const s = scene('serkan'),
      e = mk(62, 6);
    s.en.push(e);
    fireUlti(as(s));
    run(s, 1.1);
    expect(Math.abs(e.x - 60)).toBeLessThan(2);
  });
  it('patlama: R=70 içindeki boss ≤ %5, sıradan maxHp × dmg (ulti.json); sonra ultiPt temizlenir', () => {
    const s = scene('serkan'),
      boss = mk(60, 0, { boss: true, maxhp: 1000, hp: 1000, r: 20 }),
      n = mk(70, 0),
      far = mk(60, 300);
    s.en.push(boss, n, far);
    fireUlti(as(s));
    run(s, 1.3);
    expect(s.ultiPt).toBeNull();
    expect(boss.maxhp - boss.hp).toBeLessThanOrEqual(1000 * ULTI_BOSS_CAP + 1e-9);
    expect(boss.maxhp - boss.hp).toBeCloseTo(50);
    expect(n.hp).toBeCloseTo(100 * (1 - (ULTI.persona.serkan!.dmg as number)));
    expect(far.hp).toBe(100);
  });
  /**
   * HATA (T6 bulgusu): `UltiBar.tick` süre bitince `active = 0; v = 0` yapıp true döner; ulti-fx `end` kancasını
   * bundan SONRA çağırır. Serkan'ın patlaması `end`'de vurduğu için patlamayla devrilenler `onKill` → `add`
   * yoluyla çubuğu hemen doldurur ("aktifken dolmaz" kuralı delinir; 3+ devirme ≈ +%3,6, boss devrilirse +15).
   * Düzeltildi (T9): `ultiStep` bitiş kancası çalışırken `UltiBar.muted`.
   */
  it('patlamayla devrilenler çubuğu doldurmamalı (ulti kendi kendini beslemez)', () => {
    const s = scene('serkan', { mul: 1.45 });
    for (let i = 0; i < 40; i++) s.en.push(mk(60 + (i % 5), (i % 3) - 1, { hp: 3, maxhp: 10, xp: 5 }));
    fireUlti(as(s));
    // bitiş adımında dur: sonraki adımların taban dolumu sonucu bulandırmasın
    for (let i = 0; i < 100 && !s.emitted.some(([k, v]) => k === 'ulti' && v === false); i++)
      ultiStep(as(s), 0.05, 0.05, false);
    expect(s.en.every((e) => e.dead)).toBe(true);
    expect(s.ultiBar.v).toBe(0);
  });
});

describe('ağır çekimde ulti bitmez, çubuk korunur', () => {
  it.each(['pinar', 'mahmut', 'ibo', 'serkan'] as const)('%s: 30 sn donuk adım = hiçbir şey olmaz', (id) => {
    const s = scene(id);
    fireUlti(as(s));
    const a = s.ultiBar.active;
    run(s, 30, 0.1, true);
    expect(s.ultiBar.active).toBeCloseTo(a);
    expect(s.emitted.filter(([k, v]) => k === 'ulti' && v === false)).toHaveLength(0);
  });
});
