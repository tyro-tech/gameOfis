import { describe, expect, it } from 'vitest';
import quip from './quip.json';
import reply from './reply.json';
import say from './say.json';
import dialog from './dialog.json';
import morning from './morning.json';
import mid from './mid.json';
import evening from './evening.json';
import eveningFri from './evening_fri.json';
import twists from './twists.json';
import commute from './commute.json';
import events from './events.json';
import lose from './lose.json';
import ed from './ed.json';
import dossier from './dossier.json';
import { knownState, knownTag } from '../systems/speech-ctx';
import { plain } from '../systems/markup';
import final from './final.json';
import agendaData from './agenda.json';
import nextfxData from './nextfx.json';
import personaData from './persona.json';
import rosterData from './roster.json';
import dayruleData from './dayrule.json';
import bossLead from './boss-lead.json';
import promoForm from './promo-form.json';
import vsLines from './vs-lines.json';

/**
 * İçerik kuralları (docs/ux/playtests/2026-11-30-revision-v1.md G2/G3/M1): balon ≤42, ara sahne paneli ≤90 karakter; marka adı yok;
 * aynı persona içinde QUIP ile REPLY aynı satırı paylaşmaz. Faz 3 kısaltmasıyla (2026-12-01) aşım kalmadı:
 * tavanlar 0; sayılar yalnız azalabilir (cırcır).
 */
const LONG_BUBBLE_MAX = 0,
  LONG_PANEL_MAX = 0;
const KNOWN_DUPS = new Set([
  'ibo: Bir dakika = bir sprint.',
  'mehmet: Grup izleniyor.',
  'mehmet: Bu toplantı hiç olmadı.',
  'nuri: Müdürüm, saatim 4.000.',
]);
type Tree = string | Tree[] | { [k: string]: Tree };
function* walk(x: unknown, path: string[] = []): Generator<[string, string]> {
  if (typeof x === 'string') yield [path.join('/'), x];
  else if (Array.isArray(x)) for (let i = 0; i < x.length; i++) yield* walk(x[i], [...path, String(i)]);
  else if (x && typeof x === 'object')
    for (const [k, v] of Object.entries(x as Record<string, Tree>))
      if (k !== '_') yield* walk(v, [...path, k]);
}
const bubbles = [
  ...walk(quip, ['quip']),
  ...walk(reply, ['reply']),
  ...walk(say, ['say']),
  ...walk(dialog, ['dialog']),
  ...walk(bossLead.lines, ['boss-lead']), // BL1 maiyet / kaçış balonları
];
const META = new Set([
  'sc',
  'meta',
  'id',
  'wx',
  'clk',
  'do',
  'type',
  'time',
  'who',
  'next',
  'spr',
  'arac',
  'icinde',
]);
const panels = [
  ...walk(morning, ['morning']),
  ...walk(mid, ['mid']),
  ...walk(evening, ['evening']),
  ...walk(eveningFri, ['evening_fri']),
  ...walk(twists, ['twists']),
  ...walk(commute, ['commute']),
  ...walk(events, ['events']),
  ...walk(lose, ['lose']),
  ...walk(final, ['final']),
].filter(([k]) => !META.has(k.split('/').pop()!));

describe('içerik kuralları', () => {
  it('balon satırları ≤42 karakter (var olan aşımlar yalnız azalabilir)', () => {
    const long = bubbles.filter(([, s]) => [...plain(s)].length > 42); // vurgu işaretleri sayılmaz
    expect(long.length).toBeLessThanOrEqual(LONG_BUBBLE_MAX);
    // hiçbir balon 70'i geçmesin
    expect(bubbles.filter(([, s]) => [...plain(s)].length > 70)).toEqual([]);
  });
  it('ara sahne panelleri ≤90 karakter (var olan aşımlar yalnız azalabilir)', () => {
    expect(panels.filter(([, s]) => [...plain(s)].length > 90).length).toBeLessThanOrEqual(LONG_PANEL_MAX);
  });
  it('marka / platform adı yok', () => {
    const BRAND =
      /LinkedIn|WhatsApp|Instagram|Notion|DocuSign|ChatGPT|Teams\b|Zoom\b|Slack|Outlook|Jira|Google|Twitter|TikTok|Facebook|YouTube|Starbucks|iPhone|Playboy/i;
    expect([...bubbles, ...panels].filter(([, s]) => BRAND.test(s))).toEqual([]);
  });
  it('terfi formu mizah havuzları (T13): satır ≤ 48 karakter, marka yok', () => {
    const P = promoForm as unknown as Record<string, string[]>,
      lines = ['parafAmir', 'parafMudur', 'parafIk', 'seal', 'note', 'cornerLines'].flatMap(
        (k) => P[k] ?? [],
      );
    expect(lines.length).toBeGreaterThan(40);
    expect(lines.filter((s) => [...s].length > 48)).toEqual([]);
    expect(lines.filter((s) => /LinkedIn|WhatsApp|Teams\b|Zoom\b|Slack|Outlook|Excel/i.test(s))).toEqual([]);
  });
  it('bağlamlı havuz anahtarları (durum@etiket) geçerli etiket kullanır', () => {
    const moodIds = Object.entries(dossier as Record<string, unknown>)
      .filter(([k]) => k !== '_')
      .flatMap(([, d]) => (d as { mood: { id: string }[] }).mood.map((m) => m.id));
    const bad: string[] = [];
    for (const [name, T] of [
      ['quip', quip],
      ['reply', reply],
    ] as const)
      for (const [p, P] of Object.entries(T as Record<string, Record<string, string[]>>))
        for (const k of Object.keys(P)) {
          const at = k.indexOf('@');
          if (at > 0 && !knownTag(k.slice(at + 1), [...Object.keys(ed), ...moodIds]))
            bad.push(`${name}/${p}/${k}`);
        }
    expect(bad).toEqual([]);
  });
  it('quip.json durumları bilinen listede (speech-ctx QUIP_STATES; F6W pick_gold dahil)', () => {
    const bad: string[] = [];
    for (const [p, P] of Object.entries(quip as Record<string, Record<string, string[]>>))
      for (const k of Object.keys(P)) if (k !== '_' && !knownState(k)) bad.push(`${p}/${k}`);
    expect(bad).toEqual([]);
    // F6W: her persona gram altın lafına sahip (N1, CEO onaylı)
    for (const [p, P] of Object.entries(quip as Record<string, Record<string, string[]>>))
      expect(P.pick_gold?.length ?? 0, p).toBeGreaterThan(0);
  });
  it('aynı persona QUIP ile REPLY satırını paylaşmaz (bilinen tekrarlar hariç)', () => {
    const dups: string[] = [];
    for (const [p, r] of Object.entries(reply as Record<string, Record<string, string[]>>)) {
      const q = new Set(Object.values((quip as Record<string, Record<string, string[]>>)[p] ?? {}).flat());
      for (const s of Object.values(r).flat()) if (q.has(s)) dups.push(`${p}: ${s}`);
    }
    expect(dups.filter((d) => !KNOWN_DUPS.has(d))).toEqual([]);
  });
});

describe('agenda.json (gündem + lanet)', () => {
  const all = [...agendaData.agenda, ...agendaData.curse] as Record<string, unknown>[];
  const WORLD = ['espd', 'ehp', 'spawn', 'heal', 'pay'],
    PLAYER = ['hp', 'area', 'xp', 'regen0'],
    BOSSES = ['kuyruk', 'can', 'bedo', 'gm', 'm55'],
    PERS = [...Object.keys(personaData), ...Object.keys(rosterData)],
    NOT: Record<string, string[]> = {
      rule: dayruleData.map((d) => d.id),
      morn: commute.factors.map((f) => f.id),
      mod: Object.keys(nextfxData),
      persona: PERS,
    };
  it('id benzersiz, başlık ≤22, eff dolu, q alanı var', () => {
    const ids = all.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const x of all) {
      expect((x.t as string).length, `${x.id}`).toBeLessThanOrEqual(22);
      expect((x.eff as string).length).toBeGreaterThan(0);
      expect(typeof x.q).toBe('string');
      expect(x.w as number).toBeGreaterThan(0);
    }
  });
  it('fx anahtarları geçerli (gündem yalnız dünya eksenleri), ew/boss/not id’leri gerçek', () => {
    for (const x of agendaData.agenda as Record<string, unknown>[])
      for (const k of Object.keys(x.fx as object)) expect(WORLD, `${x.id}.${k}`).toContain(k);
    for (const x of agendaData.curse as Record<string, unknown>[]) {
      for (const k of Object.keys(x.fx as object)) expect([...WORLD, ...PLAYER], `${x.id}.${k}`).toContain(k);
      expect(typeof x.risk).toBe('string');
      expect(typeof x.odul).toBe('string');
    }
    for (const x of all) {
      for (const k of Object.keys((x.ew as object) ?? {})) expect(Object.keys(ed), `${x.id} ew`).toContain(k);
      for (const [k, v] of Object.entries((x.boss as Record<string, { at?: number }>) ?? {})) {
        expect(BOSSES, `${x.id} boss`).toContain(k);
        if (v.at != null) expect(v.at).toBeGreaterThanOrEqual(60);
      }
      for (const [k, L] of Object.entries((x.not as Record<string, string[]>) ?? {})) {
        expect(Object.keys(NOT)).toContain(k);
        for (const id of L) expect(NOT[k], `${x.id} not.${k}`).toContain(id);
      }
      for (const k of Object.keys((x.days as object) ?? {})) expect(NOT.rule).toContain(k);
      for (const k of Object.keys((x.who as object) ?? {})) expect(PERS).toContain(k);
      for (const k of Object.keys((x.week as object) ?? {})) expect(['1', '2', '3']).toContain(k);
    }
  });
});

describe('VS lafları (data/vs-lines.json, F5M): boss × persona çiftleri', () => {
  const PERS = [...Object.keys(personaData), ...Object.keys(rosterData)];
  it('boss ve persona kimlikleri var; her çiftte iki satır, ≤ 42 karakter, işaretleme yok', () => {
    for (const [boss, row] of Object.entries(vsLines)) {
      expect(Object.keys(ed), `vs-lines boss ${boss}`).toContain(boss);
      for (const [pid, pair] of Object.entries(row)) {
        expect(PERS, `vs-lines ${boss}.${pid}`).toContain(pid);
        for (const s of [pair.boss, pair.hero]) {
          expect(typeof s === 'string' && s.trim().length > 0, `${boss}.${pid} boş`).toBe(true);
          expect([...s].length, `${boss}.${pid}: ${s}`).toBeLessThanOrEqual(42);
          expect(plain(s), `${boss}.${pid} işaretleme`).toBe(s);
        }
      }
    }
  });
});
