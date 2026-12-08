import { contentPersonas } from './self-murat';
import { describe, expect, it } from 'vitest';
import { QUIP } from '../data';
import { Rng } from './rng';
import {
  INTRO_MAX,
  INTRO_MIN,
  INTRO_TYPE_AT,
  INTRO_WATCH_PAD,
  READ,
  Speech,
  answerDelay,
  introHoldMs,
  readTime,
} from './speech';
import { LockWatch } from './crash';
import { lineId } from './gen';
import { POLICY } from './lines/book';
import { LineMemory, STREAM } from './lines/memory';
import type { GameScene } from '../scenes/GameScene';

/** Speech'in kullandığı kadar sahne: kişi, rng, gün kuralı, saat, son vuran, boss'lar, can. */
function scene(
  persona: string,
  o: Partial<{ rule: string; t: number; killer: string; hp: number; mood: string }> = {},
) {
  return {
    persona,
    rng: new Rng(7),
    lineRng: new Rng(7),
    rt: 0,
    rule: o.rule ?? 'sal',
    t: o.t ?? 250,
    killer: o.killer ?? 'zombie',
    bosses: [],
    p: { hp: o.hp ?? 100, maxHp: 100 },
    mood: o.mood ?? null,
  } as unknown as GameScene;
}
/** n kez söyletip söylenen satırları topla (tekrar hafızası boşalsın diye her seferinde yeni Speech). */
function lines(persona: string, kind: string, extra: string[], o: Parameters<typeof scene>[1], n = 40) {
  const out = new Set<string>();
  for (let i = 0; i < n; i++) {
    const s = scene(persona, o);
    (s as unknown as { rng: Rng; lineRng: Rng }).rng = new Rng(i + 1);
    (s as unknown as { rng: Rng; lineRng: Rng }).lineRng = new Rng(i + 1);
    const sp = new Speech(s, new LineMemory());
    sp.quip(kind, 0, 1, extra);
    const pend = (sp as unknown as { pend: { txt: string } | null }).pend;
    if (pend) out.add(pend.txt);
  }
  return [...out];
}

describe('bağlamlı kahraman replikleri', () => {
  it('boss kartı cevabı yalnız kartın boss’unun etiketiyle (about): sahadaki diğer boss’lar girmez (F1Z)', () => {
    const KUYRUK = QUIP.ibo['boss@kuyruk'][0],
      said = (about?: string, killer = 'zombie') => {
        const out = new Set<string>();
        for (let i = 0; i < 60; i++) {
          const s = scene('ibo', { killer });
          Object.assign(s, { rng: new Rng(i + 1), lineRng: new Rng(i + 1) });
          (s as unknown as { bosses: { type: string; dead: boolean }[] }).bosses = [
            { type: 'kuyruk', dead: false },
          ];
          const sp = new Speech(s, new LineMemory());
          sp.quip('boss', 0, 1, [about ?? 'can'], about);
          const pend = (sp as unknown as { pend: { txt: string } | null }).pend;
          if (pend) out.add(pend.txt);
        }
        return [...out];
      };
    expect(said()).toContain(KUYRUK); // konu yokken sahadaki boss bağlamda (bugünkü davranış)
    expect(said('can')).not.toContain(KUYRUK);
    expect(said('can', 'kuyruk')).not.toContain(KUYRUK); // son vuran başka boss da kart bağlamına girmez
    expect(said('kuyruk')).toContain(KUYRUK);
  });
  it('"Müdürüm…" boss girişi kuyruğa ve Bedo\'ya söylenmez, GM\'e söylenebilir', () => {
    for (const b of ['kuyruk', 'bedo'])
      expect(lines('nuri', 'boss', [b], {}).some((x) => x.startsWith('Müdürüm'))).toBe(false);
    expect(lines('nuri', 'boss', ['gm'], {}).some((x) => x.startsWith('Müdürüm'))).toBe(true);
  });
  it('kuyruk gelince personanın kuyruğa özel satırı çıkar', () => {
    const L = lines('pinar', 'boss', ['kuyruk'], {});
    expect(L.some((x) => QUIP.pinar['boss@kuyruk'].includes(x))).toBe(true);
  });
  it('"Cuma değil, değil mi?" Cuma günü çıkmaz, Cuma\'ya özel satır çıkar', () => {
    const fri = lines('erhan', 'late', [], { rule: 'cum', t: 850 });
    expect(fri).not.toContain('Mesai bitiyor. Cuma değil, değil mi?');
    expect(fri.some((x) => QUIP.erhan['late@cum'].includes(x))).toBe(true);
    const tue = lines('erhan', 'late', [], { rule: 'sal', t: 850 });
    expect(tue).toContain('Mesai bitiyor. Cuma değil, değil mi?');
    expect(tue.some((x) => QUIP.erhan['late@cum'].includes(x))).toBe(false);
  });
  it("kritik can satırı yalnız can %10'un altında", () => {
    const k = 'Bitirdin bizi abi, bitirdin!';
    expect(lines('serkan', 'low', [], { hp: 5 })).toContain(k);
    expect(lines('serkan', 'low', [], { hp: 25 })).not.toContain(k);
  });
  it('ilk terfi satırı yalnız ilk terfide; dirilme durumu her personada var', () => {
    expect(lines('ibo', 'lvl', ['ilk'], {}).some((x) => QUIP.ibo['lvl@ilk'].includes(x))).toBe(true);
    expect(lines('ibo', 'lvl', [], {}).some((x) => QUIP.ibo['lvl@ilk'].includes(x))).toBe(false);
    for (const p of contentPersonas(Object.keys(QUIP)))
      if (p !== '_') expect(QUIP[p as keyof typeof QUIP].revive?.length).toBeGreaterThan(0);
  });
  it('ruh haline özel açılış repliği yalnız o ruh halinde', () => {
    expect(lines('hale', 'start', [], { mood: 'neyse' })).toContain('Neyse.');
    expect(lines('hale', 'start', [], { mood: 'sessizmod' })).not.toContain('Neyse.');
  });
});

describe('kahraman replikleri: günler arası tazelik', () => {
  /** Bir "mesai": yeni Speech (aynı kalıcı hafıza, yeni mesai), aynı tohum; kind durumunu n kez söylet. */
  function run(mem: LineMemory, kind: string, n: number, seed = 3) {
    const s = scene('pinar');
    (s as unknown as { rng: Rng; lineRng: Rng }).rng = new Rng(seed);
    (s as unknown as { rng: Rng; lineRng: Rng }).lineRng = new Rng(seed);
    mem.beginRun();
    const sp = new Speech(s, mem),
      out: string[] = [];
    for (let i = 0; i < n; i++) {
      sp.quip(kind, 0, 1);
      const o = sp as unknown as { pend: { txt: string } | null };
      if (o.pend) out.push(o.pend.txt);
      o.pend = null;
    }
    return out;
  }
  it('dünkü satır bugün gelmez (havuzda başka aday varken), aynı tohumla bile', () => {
    const pool = QUIP.pinar.hurt;
    expect(pool.length).toBeGreaterThanOrEqual(2);
    const mem = new LineMemory();
    const a = run(mem, 'hurt', 1),
      b = run(mem, 'hurt', 1);
    expect(b[0]).not.toBe(a[0]);
  });
  it('havuz tükenince susmaz: en eski söylenen geri gelir; hafıza kalıcı ve sınırlı', () => {
    const mem = new LineMemory(),
      n = QUIP.pinar.hurt.length;
    const said: string[] = [];
    for (let d = 0; d < n + 2; d++) said.push(...run(mem, 'hurt', 1, d + 1));
    expect(said).toHaveLength(n + 2);
    expect(new Set(said.slice(0, n)).size).toBe(n); // ilk n mesai: hepsi farklı
    const H = mem.recent(STREAM.hero('pinar'));
    expect(H[0]).toBe(lineId(said[said.length - 1]));
    expect(H.length).toBeLessThanOrEqual(POLICY.streams.hero.cap!);
  });
});

describe('boss giriş kartı süresi (QA B6)', () => {
  it('replik + ipucu okuma normu kadar kalır (eskiden sabit 3,8 sn)', () => {
    const line = 'Bu toplantı bir e-posta olabilirdi ama olmayacak.',
      tip = 'Etrafına toplantı davetleri yağdırır. Uzak dur.';
    const ms = introHoldMs(line, tip);
    expect(ms).toBeGreaterThanOrEqual(Math.min(INTRO_MAX, (readTime(line) + readTime(tip)) * 1000));
    expect(ms).toBeGreaterThan(3800);
  });
  it('sınırlar: boş metin en az eski süre, uzun metin tavanda', () => {
    expect(introHoldMs('', '')).toBe(INTRO_MIN);
    expect(introHoldMs('a '.repeat(40), 'b '.repeat(40))).toBe(INTRO_MAX);
  });
  it('BL3: tavan iki kısa lafı READ normuyla okutur (~7,5 sn); bekçi kartı kendi tavanından önce kesmez', () => {
    const four = 'bir iki üç dört';
    expect(INTRO_MAX).toBe(INTRO_TYPE_AT + Math.round((readTime(four) + readTime(four)) * 1000));
    expect(INTRO_MAX).toBeGreaterThanOrEqual(7000);
    expect(INTRO_MAX).toBeLessThanOrEqual(8000);
    // GameScene revealWatch = INTRO_MAX / 1000 + INTRO_WATCH_PAD: kartın kendi kapanışı her zaman önce
    expect(INTRO_WATCH_PAD).toBeGreaterThan(0);
    expect(INTRO_WATCH_PAD).toBeLessThanOrEqual(1);
    const w = new LockWatch(INTRO_MAX / 1000 + INTRO_WATCH_PAD);
    let fired = false;
    for (let t = 0; t < INTRO_MAX / 1000; t += 1 / 60) fired ||= w.tick(true, 1 / 60);
    expect(fired).toBe(false);
  });
});

describe('okuma normu (D1: karşılıklı konuşmalar okumaya yetsin)', () => {
  /** eski norm (2026-12-04 öncesi): kelime 0,3 + 1,2 taban, 1,8–4 sn, boss +0,4 */
  const old = (w: number, boss = false) => Math.min(4, Math.max(1.8, 1.2 + 0.3 * w)) + (boss ? 0.4 : 0);
  const words = (n: number) => Array.from({ length: n }, (_, i) => `k${i}`).join(' ');
  it('kısa, orta, uzun satır ve boss eskisinden %35–40 uzun', () => {
    for (const n of [1, 3, 6, 9, 14, 30])
      for (const boss of [false, true]) {
        const k = readTime(words(n), boss) / old(n, boss);
        expect(k, `${n} kelime boss=${boss}`).toBeGreaterThanOrEqual(1.35);
        expect(k, `${n} kelime boss=${boss}`).toBeLessThanOrEqual(1.4);
      }
  });
  it('sınırlar READ sabitinden; vurgu işareti kelime sayılmaz', () => {
    expect(readTime('Evet.')).toBe(READ.min);
    expect(readTime(words(60))).toBe(READ.max);
    expect(readTime(words(60), true)).toBeCloseTo(READ.max + READ.boss);
    expect(readTime('{red}Bu{/red} toplantı bitmez')).toBeCloseTo(readTime('Bu toplantı bitmez'));
  });
  it('cevap ilk satır okunurken gelir: okuma süresinin READ.answer payı, ilk balon bitmeden', () => {
    const a = 'Bu raporu dün akşam bekliyordum, sen nerelerdeydin acaba?';
    expect(answerDelay(a)).toBeCloseTo(READ.answer * readTime(a));
    expect(answerDelay(a)).toBeGreaterThan(1.4); // eski sabit gecikme
    expect(answerDelay(a)).toBeLessThan(readTime(a));
  });
  it('kahramanın düşmana cevabı duyduğu balonun okuma süresine göre gecikir; balon yoksa eski 1,1 sn', () => {
    const run = (bubbleLife: number | null) => {
      const s = scene('serkan');
      const e = { type: 'zombie' };
      (s as unknown as { bubbles: unknown[] }).bubbles =
        bubbleLife == null ? [] : [{ e, life: bubbleLife, t: bubbleLife }];
      (s as unknown as { rng: { next: () => number; pick: <T>(l: T[]) => T } }).rng = {
        next: () => 0,
        pick: (l) => l[0],
      };
      (s as unknown as { rt: number }).rt = 10; // soğuma (cd) geçti
      const sp = new Speech(s, new LineMemory());
      sp.heard(e as never);
      sp.reply('zombie');
      const t = (sp as unknown as { pend: { t: number } | null }).pend?.t;
      return t == null ? t : t - 10;
    };
    expect(run(null)).toBeCloseTo(1.1);
    expect(run(5)).toBeCloseTo(READ.answer * 5);
    expect(run(1)).toBeCloseTo(1.1); // kısa balonda en az eski gecikme
  });
});
