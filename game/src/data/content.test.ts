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
import { knownTag } from '../systems/speech-ctx';
import final from './final.json';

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
    const long = bubbles.filter(([, s]) => [...s].length > 42);
    expect(long.length).toBeLessThanOrEqual(LONG_BUBBLE_MAX);
    // hiçbir balon 70'i geçmesin
    expect(bubbles.filter(([, s]) => [...s].length > 70)).toEqual([]);
  });
  it('ara sahne panelleri ≤90 karakter (var olan aşımlar yalnız azalabilir)', () => {
    expect(panels.filter(([, s]) => [...s].length > 90).length).toBeLessThanOrEqual(LONG_PANEL_MAX);
  });
  it('marka / platform adı yok', () => {
    const BRAND =
      /LinkedIn|WhatsApp|Instagram|Notion|DocuSign|ChatGPT|Teams\b|Zoom\b|Slack|Outlook|Jira|Google|Twitter|TikTok|Facebook|YouTube|Starbucks|iPhone|Playboy/i;
    expect([...bubbles, ...panels].filter(([, s]) => BRAND.test(s))).toEqual([]);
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
  it('aynı persona QUIP ile REPLY satırını paylaşmaz (bilinen tekrarlar hariç)', () => {
    const dups: string[] = [];
    for (const [p, r] of Object.entries(reply as Record<string, Record<string, string[]>>)) {
      const q = new Set(Object.values((quip as Record<string, Record<string, string[]>>)[p] ?? {}).flat());
      for (const s of Object.values(r).flat()) if (q.has(s)) dups.push(`${p}: ${s}`);
    }
    expect(dups.filter((d) => !KNOWN_DUPS.has(d))).toEqual([]);
  });
});
