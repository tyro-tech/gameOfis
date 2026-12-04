import { CTX_NS, DAY_TAGS, STATE_TAGS, TIME_TAGS } from '../speech-ctx';
import { validTagExpr } from '../muhabbet';
import { CHANNELS, COND_KEYS, type Line } from './types';

/**
 * Satır doğrulayıcı (ADR 0017 §4; `dialogue-systems` `validate_graph` karşılığı). Boş liste = sorun yok.
 * id benzersiz; kanal bilinir; konuşmacı ve tetik dolu; `then` hedefleri var; yalnız `then` ile ulaşılan satır bir
 * yerden hedeflenir (ulaşılamayan düğüm yok); koşul alanı bilinir; etiket kanalın söz varlığında; `once` + `cd`
 * birlikte yok (biri yeter); metin kanal sınırında.
 */
export const MAX_LEN: Record<string, number> = {
  bark: 120,
  npc: 140,
  bossLead: 120,
  bossIntro: 140,
  hub: 220,
  cut: 400,
  ui: 400,
};

/**
 * Kanal etiket söz varlığı. bark: speech-ctx (gün, saat, durum, ad alanlı + `bare`: düşman tipi, ruh hali id'si);
 * npc: muhabbet ad alanları.
 */
export function tagKnown(ch: string, tag: string, bare: ReadonlySet<string>): boolean {
  const t = tag.startsWith('!') ? tag.slice(1) : tag;
  if (ch === 'npc') return validTagExpr(t);
  const ns = t.indexOf(':');
  if (ns > 0) return (CTX_NS as readonly string[]).includes(t.slice(0, ns)) && t.length > ns + 1;
  return (
    (DAY_TAGS as readonly string[]).includes(t) ||
    (TIME_TAGS as readonly string[]).includes(t) ||
    (STATE_TAGS as readonly string[]).includes(t) ||
    bare.has(t)
  );
}

export function validateLines(lines: readonly Line[], bare: ReadonlySet<string> = new Set()): string[] {
  const out: string[] = [],
    ids = new Set<string>(),
    targeted = new Set<string>();
  for (const l of lines) {
    if (ids.has(l.id)) out.push(`${l.id}: id tekrar`);
    ids.add(l.id);
    for (const t of l.then ?? []) targeted.add(t);
  }
  for (const l of lines) {
    const p = (m: string) => out.push(`${l.id}: ${m}`);
    if (!(CHANNELS as readonly string[]).includes(l.ch)) p(`bilinmeyen kanal ${l.ch}`);
    if (!l.who) p('konuşmacı yok');
    if (!l.on) p('tetik yok');
    if (!l.text.trim()) p('metin boş');
    if (l.text.length > (MAX_LEN[l.ch] ?? 120)) p(`metin uzun (${l.text.length} > ${MAX_LEN[l.ch]})`);
    for (const t of l.then ?? []) if (!ids.has(t)) p(`then hedefi yok: ${t}`);
    if (l.on === 'then' && !targeted.has(l.id)) p('ulaşılamaz: hiçbir satırın then’i değil');
    if (l.once && l.cd !== undefined) p('once ve cd birlikte');
    for (const k of Object.keys(l.when ?? {}))
      if (!(COND_KEYS as readonly string[]).includes(k)) p(`bilinmeyen koşul ${k}`);
    for (const t of l.when?.tags ?? []) if (!tagKnown(l.ch, t, bare)) p(`bilinmeyen etiket ${t}`);
  }
  return out;
}
