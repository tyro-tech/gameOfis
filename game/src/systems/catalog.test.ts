// Katalog verisi (ADR 0019 §6). Birebirlik: `codex/build.ts` bu modüle geçmeden önce veriyi satır içi okuyordu; aşağıdaki
// `old*` ifadeleri o okumanın aynısıdır (git: dd05aa1 codex/build.ts). Katalog aracı `catalogView('all')` çağırır;
// liste, sıra ve her alan eskisiyle aynı olmalı (çıktı HTML'i de aynı: `npm run game:catalog` önce/sonra eşit).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOSSC, ED, EVOS, LOSE, PD, PERSONA, SAY, WD, type PersonaId } from '../data';
import { BUGTXT } from './bug-data';
import { ENAME, HIDDEN, catalogEntries, catalogView, clueProgress, seenOf, type ClueDef } from './catalog';

describe('katalog aracıyla birebir (eski satır içi okuma)', () => {
  const v = catalogView('all');
  it('düşmanlar: boss ve kseg hariç, ED sırası, ad/değer/söz/kayıp/böcek', () => {
    const old = Object.keys(ED).filter((k) => !(k in BOSSC) && k !== 'kseg');
    expect(v.enemies.map((e) => e.id)).toEqual(old);
    for (const e of v.enemies) {
      const E = ED[e.id];
      expect(e.name).toBe(ENAME[e.id] ?? E.name ?? e.id);
      expect([e.spr, e.hp, e.spd, e.dmg, e.xp]).toEqual([E.spr, E.hp, E.spd, E.dmg, E.xp]);
      expect(e.says).toEqual(SAY[e.id]);
      expect(e.lose).toBe(LOSE[e.id] || undefined);
      const b = BUGTXT.codex[e.id];
      expect(e.bug).toEqual(b ? { tur: b.tur, line: b.line } : undefined);
      expect(e.seen).toBe(true);
    }
  });
  it("boss'lar: BOSSC sırası, renk, ad, değer, söz, kayıp", () => {
    expect(v.bosses.map((b) => b.id)).toEqual(Object.keys(BOSSC));
    for (const b of v.bosses) {
      const E = ED[b.id];
      expect([b.name, b.color, b.spr, b.hp, b.spd, b.dmg]).toEqual([
        E.name ?? b.id,
        BOSSC[b.id],
        E.spr,
        E.hp,
        E.spd,
        E.dmg,
      ]);
      expect(b.says).toEqual(SAY[b.id]);
      expect(b.lose).toBe(LOSE[b.id] || undefined);
    }
  });
  it('silahlar: evrim olmayanlar, WD sırası, persona etiketi, evrim reçetesi', () => {
    const old = Object.entries(WD).filter(([, d]) => !d.evo);
    expect(v.weapons.map((w) => w.id)).toEqual(old.map(([id]) => id));
    for (const w of v.weapons) {
      const d = WD[w.id],
        ev = EVOS.find((x) => x.w === w.id);
      expect([w.name, w.icon, w.desc, w.dmg, w.cd]).toEqual([d.name, d.icon, d.desc, d.dmg, d.cd]);
      expect(w.only?.name).toBe(d.only ? (PERSONA[d.only as PersonaId]?.lakap ?? d.only) : undefined);
      expect(w.evo).toEqual(
        ev
          ? {
              p: ev.p,
              pIcon: PD[ev.p].icon,
              pName: PD[ev.p].name,
              to: ev.to,
              toIcon: WD[ev.to].icon,
              toName: WD[ev.to].name,
              txt: ev.txt,
            }
          : undefined,
      );
    }
  });
  it('evrimler ve pasifler: veri sırası, aynı alanlar', () => {
    expect(v.evos.map((e) => [e.icon, e.name, e.desc, e.wName, e.pName])).toEqual(
      EVOS.map((x) => [WD[x.to].icon, WD[x.to].name, WD[x.to].desc[0], WD[x.w].name, PD[x.p].name]),
    );
    expect(v.passives.map((p) => [p.icon, p.name, p.desc])).toEqual(
      Object.values(PD).map((p) => [p.icon, p.name, p.desc]),
    );
  });
  it("araç her şeyi görülmüş sayar ('all') ve kataloğu bu modülden okur", () => {
    expect(v.count.seen).toBe(v.count.total);
    const src = readFileSync(new URL('../codex/build.ts', import.meta.url), 'utf8');
    expect(src).toContain("catalogView('all')");
    expect(src).not.toMatch(/const ENAME|const QUIPN/); // tek kaynak: systems/catalog.ts
  });
});

describe('pano görünümü (kayıttan görülenler)', () => {
  it('hiçbir şey görülmedi: adlar gizli, sayılar ve sıra aynı', () => {
    const v = catalogView({});
    for (const g of [v.enemies, v.bosses, v.weapons, v.evos])
      for (const x of g) expect([x.name, x.seen]).toEqual([HIDDEN, false]);
    expect(v.count).toEqual({ seen: 0, total: catalogView('all').count.total });
    expect(v.enemies.map((e) => e.id)).toEqual(catalogView('all').enemies.map((e) => e.id));
  });
  it('görülenler açık, diğerleri gizli; evrim `to` id ile', () => {
    const boss = Object.keys(BOSSC)[0],
      evo = EVOS[0].to,
      v = catalogView({ enemy: ['zombie'], boss: [boss], weapon: ['latte'], evo: [evo] });
    expect(v.enemies.find((e) => e.id === 'zombie')!.name).toBe(ENAME.zombie);
    expect(v.enemies.filter((e) => e.seen)).toHaveLength(1);
    expect(v.bosses.find((b) => b.id === boss)!.seen).toBe(true);
    expect(v.weapons.find((w) => w.id === 'latte')!.name).toBe(WD.latte.name);
    expect(v.evos.find((e) => e.to === evo)!.seen).toBe(true);
    expect(v.count.seen).toBe(4);
  });
  it('aynı girdi → aynı görünüm; girdi değişmez', () => {
    const s = { enemy: ['zombie'], boss: [] as string[] };
    expect(catalogView(s)).toEqual(catalogView(s));
    expect(s).toEqual({ enemy: ['zombie'], boss: [] });
    expect(catalogEntries()).not.toBe(catalogEntries());
  });
  it('seenOf: kayıt alanları, bozuk alan → boş', () => {
    expect(seenOf({ seen: { enemy: ['a', 3], weapon: 'x' }, seenBoss: ['can'], evoSeen: null })).toEqual({
      enemy: ['a'],
      boss: ['can'],
      weapon: [],
      evo: [],
    });
    expect(seenOf({})).toEqual({ enemy: [], boss: [], weapon: [], evo: [] });
  });
});

describe('ipucu ilerlemesi (gerçek son şartı b)', () => {
  const defs: ClueDef[] = [1, 2].flatMap((week) =>
    [0, 1, 2, 3, 4].map((day) => ({ id: `h${week}-${day}`, week, day })),
  );
  const goal = { clues: 8, perWeek: 3 };
  it('8/10 ve her haftadan ≥ 3 → tamam', () => {
    const p = clueProgress(['h1-0', 'h1-1', 'h1-2', 'h1-3', 'h2-0', 'h2-1', 'h2-2', 'h2-3'], defs, goal);
    expect(p).toEqual({ have: 8, total: 10, perWeek: { 1: 4, 2: 4 }, ok: true });
  });
  it('tek hafta tekrarlanarak toplanamaz (10 tekrar id, bir hafta)', () => {
    const p = clueProgress(
      [...'01234'].flatMap((d) => [`h1-${d}`, `h1-${d}`]),
      defs,
      goal,
    );
    expect([p.have, p.ok]).toEqual([5, false]);
  });
  it('bir hafta 2 → olmaz; bilinmeyen id sayılmaz', () => {
    const p = clueProgress(
      ['h1-0', 'h1-1', 'h1-2', 'h1-3', 'h1-4', 'h2-0', 'h2-1', 'x', 'y', 'z'],
      defs,
      goal,
    );
    expect([p.have, p.perWeek, p.ok]).toEqual([7, { 1: 5, 2: 2 }, false]);
  });
});
