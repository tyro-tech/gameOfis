import { contentPersonas } from './self-murat';
import { describe, expect, it } from 'vitest';
import { OVERTIME, QUIP, REPLY, SAY, SOCIAL } from '../data';
import { patternGate, patternOf } from './social';
import { Rng } from './rng';
import { Speech } from './speech';
import { lineId } from './gen';
import { say } from './lines/book';
import { LineMemory, STREAM } from './lines/memory';
import type { GameScene } from '../scenes/GameScene';

/**
 * Sosyal medya kalıp havuzu (docs/production/approvals/2026-12-02-social-patterns.md, Cenk onayladı 2026-12-02):
 * satırlar havuzlarda, kota tutuyor, yeni bağlam anahtarları (`late@cum`, `start@cum`, `start@pzt`, `crowd@mail`)
 * seçilebiliyor, kalıp art arda gelmiyor, günler arası tazelik çalışıyor.
 */
const PERSONAS = contentPersonas(Object.keys(QUIP) as (keyof typeof QUIP)[]); // gizli Murat: onaylı FK2 seti, sosyal pay yok
const ALL = Object.values(SOCIAL.patterns).flatMap((p) => p.lines);
const SET = new Set(ALL);

function scene(persona: string, o: Partial<{ rule: string; t: number; seed: number }> = {}) {
  return {
    persona,
    rng: new Rng(o.seed ?? 7),
    lineRng: new Rng(o.seed ?? 7),
    rt: 0,
    rule: o.rule ?? 'sal',
    t: o.t ?? 250,
    killer: 'zombie',
    bosses: [],
    p: { hp: 100, maxHp: 100, x: 0, y: 0, moving: true },
    mood: null,
    en: [] as { type: string; x: number; y: number; dead: boolean }[],
    bubbles: [],
    onScreen: () => true,
    say: () => {},
  } as unknown as GameScene;
}
const pendOf = (sp: Speech) => (sp as unknown as { pend: { txt: string } | null }).pend?.txt ?? null;
/** n tohumla söyletilen satırlar (her seferinde boş hafızalı Speech). */
function said(persona: string, kind: string, extra: string[], o: Parameters<typeof scene>[1] = {}, n = 60) {
  const out = new Set<string>();
  for (let i = 0; i < n; i++) {
    const sp = new Speech(scene(persona, { ...o, seed: i + 1 }), new LineMemory());
    sp.quip(kind, 0, 1, extra);
    const t = pendOf(sp);
    if (t) out.add(t);
  }
  return out;
}

describe('sosyal kalıp havuzu: veri', () => {
  it('onaylı; 198 satır, hepsi bir oyun havuzunda (quip/reply/say/Fazla Mesai), satır tekrarı yok', () => {
    expect(SOCIAL.approved).toBe(true);
    expect(ALL.length).toBe(198);
    expect(SET.size).toBe(ALL.length);
    const pools = [
      ...Object.values(QUIP).flatMap((P) => Object.values(P).flat()),
      ...Object.values(REPLY).flatMap((P) => Object.values(P).flat()),
      ...Object.values(SAY).flat(),
      ...Object.values(OVERTIME.lines).flat(),
    ];
    const have = new Set(pools);
    for (const s of ALL) expect(have.has(s), s).toBe(true);
  });
  it('kota: persona başına sosyal pay %4–15 (quip + reply)', () => {
    for (const p of PERSONAS) {
      const L = [...Object.values(QUIP[p]).flat(), ...Object.values(REPLY[p] ?? {}).flat()];
      const share = L.filter((x) => SET.has(x)).length / L.length;
      expect(share, p).toBeGreaterThanOrEqual(0.04);
      expect(share, p).toBeLessThanOrEqual(0.15);
    }
  });
  it('kota: kahraman havuzunda aynı kalıptan en çok 1 satır (onaylı istisna: Pınar start, 05:40)', () => {
    const KNOWN = new Set(['pinar.start:hergun']);
    for (const p of PERSONAS)
      for (const [k, L] of [...Object.entries(QUIP[p]), ...Object.entries(REPLY[p] ?? {})]) {
        const c = new Map<string, number>();
        for (const x of L) {
          const id = patternOf(x);
          if (id) c.set(id, (c.get(id) ?? 0) + 1);
        }
        for (const [id, n] of c)
          if (n > 1) expect(KNOWN.has(`${p}.${k}:${id}`), `${p}.${k}:${id}`).toBe(true);
      }
  });
});

describe('sosyal kalıp kotası: seçim', () => {
  const [a, b] = SOCIAL.patterns.hergun.lines;
  const other = SOCIAL.patterns.goruldu.lines[0];
  it('yakın geçmişte geçen kalıptan aday elenir; hepsi elenirse liste olduğu gibi kalır', () => {
    expect(patternGate([b, other, 'düz satır'], [a])).toEqual([other, 'düz satır']);
    expect(patternGate([b], [a])).toEqual([b]);
    expect(patternGate([b, SOCIAL.patterns.hergun.lines[2]], [a])).toHaveLength(2);
    expect(patternGate([b, other], [])).toEqual([b, other]);
  });
  it('Pınar mesai başında iki "her gün her gün" satırını art arda söylemez', () => {
    for (let i = 0; i < 30; i++) {
      const sp = new Speech(scene('pinar', { seed: i + 1 }), new LineMemory());
      const got: string[] = [];
      for (let k = 0; k < 6; k++) {
        (sp as unknown as { pend: null }).pend = null;
        sp.quip('start', 0, 1);
        const t = pendOf(sp);
        if (t) got.push(t);
      }
      expect(got.filter((x) => patternOf(x) === 'hergun').length, got.join(' | ')).toBeLessThanOrEqual(1);
    }
  });
});

describe('yeni bağlam anahtarları seçilebilir', () => {
  it('late@cum yalnız Cuma, start@pzt yalnız Pazartesi, start@cum (Erhan) yalnız Cuma', () => {
    for (const p of PERSONAS) {
      const L = QUIP[p]['late@cum'];
      expect(
        [...said(p, 'late', [], { rule: 'cum', t: 850 })].some((x) => L.includes(x)),
        p,
      ).toBe(true);
      expect(
        [...said(p, 'late', [], { rule: 'sal', t: 850 })].some((x) => L.includes(x)),
        p,
      ).toBe(false);
      const S = QUIP[p]['start@pzt'];
      expect(
        [...said(p, 'start', [], { rule: 'pzt', t: 0 })].some((x) => S.includes(x)),
        p,
      ).toBe(true);
      expect(
        [...said(p, 'start', [], { rule: 'car', t: 0 })].some((x) => S.includes(x)),
        p,
      ).toBe(false);
    }
    const C = QUIP.erhan['start@cum'];
    expect([...said('erhan', 'start', [], { rule: 'cum', t: 0 })].some((x) => C.includes(x))).toBe(true);
    expect([...said('erhan', 'start', [], { rule: 'per', t: 0 })].some((x) => C.includes(x))).toBe(false);
  });
  it('crowd@mail yalnız toplu mail anında (mail etiketi) çıkar', () => {
    const ps = PERSONAS.filter((p) => QUIP[p]['crowd@mail']?.length);
    expect(ps.length).toBeGreaterThanOrEqual(7);
    for (const p of ps) {
      const M = QUIP[p]['crowd@mail'];
      expect(
        [...said(p, 'crowd', ['mail'])].some((x) => M.includes(x)),
        p,
      ).toBe(true);
      expect(
        [...said(p, 'crowd', [])].some((x) => M.includes(x)),
        p,
      ).toBe(false);
    }
  });
  it('REPLY-ALL anında 10 kişilik kalabalık mail repliğini tetikler; sakin anda 10 kişi yetmez', () => {
    const crowd = (persona: string, storm: boolean, seed: number) => {
      const s = scene(persona, { seed }) as unknown as {
        en: { type: string; x: number; y: number; dead: boolean }[];
        rt: number;
      };
      for (let i = 0; i < 10; i++) s.en.push({ type: 'zombie', x: i, y: 0, dead: false });
      const sp = new Speech(s as unknown as GameScene, new LineMemory());
      s.rt = 1;
      if (storm) sp.quip('ev_firtina', 0, 0); // olay repliği susar (şans 0) ama mail anı başlar
      sp.step(1 / 60, 100);
      return pendOf(sp);
    };
    const M = QUIP.serkan['crowd@mail'];
    const hits = Array.from({ length: 30 }, (_, i) => crowd('serkan', true, i + 1));
    expect(hits.some((x) => x && M.includes(x))).toBe(true);
    expect(Array.from({ length: 10 }, (_, i) => crowd('serkan', false, i + 1)).every((x) => x === null)).toBe(
      true,
    );
  });
});

describe('sosyal satırlar: günler arası tazelik', () => {
  /** Bir mesai: aynı kalıcı hafıza (yeni mesai), yeni Speech; Cuma akşamı late repliği. */
  function friday(mem: LineMemory, persona: string, seed: number) {
    mem.beginRun();
    const sp = new Speech(scene(persona, { rule: 'cum', t: 850, seed }), mem);
    sp.quip('late', 0, 1);
    return pendOf(sp);
  }
  it('iki satırlık late@cum havuzu üst üste iki Cuma aynı satırı söyletmez', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const mem = new LineMemory();
      const L = QUIP.hale['late@cum'];
      const got: string[] = [];
      for (let d = 0; d < 6 && got.length < 2; d++) {
        const t = friday(mem, 'hale', seed + d);
        if (t && L.includes(t)) got.push(t);
      }
      if (got.length === 2) expect(got[0]).not.toBe(got[1]);
    }
  });
  it('tek satırlık etiketli havuz (crowd@mail) dün söylendiyse bugün genel havuza bırakır', () => {
    const p = 'huseyin',
      line = QUIP[p]['crowd@mail'][0];
    // dün söylendi: kalıcı hafızada en yeni
    const yesterday = () => ({ hist: { [STREAM.hero(p)]: [lineId(line)] }, seen: [] });
    for (let seed = 1; seed <= 30; seed++) {
      const sv = yesterday();
      const sp = new Speech(scene(p, { seed }), new LineMemory(() => sv)); // her tohum ayrı "bugün"
      sp.quip('crowd', 0, 1, ['mail']);
      expect(pendOf(sp)).not.toBe(line);
    }
    // hafızası boşsa yine çalar
    expect(said(p, 'crowd', ['mail']).has(line)).toBe(true);
  });
  it('Fazla Mesai kalıp satırları da günler arası tazelikle seçilir (otLine, ot geçmişi)', () => {
    const otSocial = Object.entries(OVERTIME.lines).filter(([, L]) => L.some((x) => SET.has(x)));
    expect(otSocial.length).toBeGreaterThan(0);
    for (const [k, L] of otSocial) {
      if (L.length < 2) continue;
      const mem = new LineMemory(),
        ot = (d: number) =>
          say({ ch: 'ui', who: 'ot', on: k }, STREAM.ot(k), {}, new Rng(d).next(), undefined, mem)?.text;
      let prev = ot(1);
      for (let d = 2; d < 12; d++) {
        const t = ot(d);
        expect(t, k).not.toBe(prev);
        prev = t;
      }
    }
  });
});
