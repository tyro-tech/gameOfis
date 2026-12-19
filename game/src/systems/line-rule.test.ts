import { afterEach, describe, expect, it } from 'vitest';
import MODES_ from '../data/modes.json';
import { PERSONA } from '../data';
import { lineOk, lineRuleOf, loseText, wordHit, type LineRule } from './line-rule';
import { MODE_IDS, validateModes } from './mode';
import { ALL_LINES, BOOK, lineOn, setLineRule } from './lines/book';
import type { Line } from './lines/types';

/** Satır kapısı (Cenk 2026-12-19: "survivor hikâyeden bağımsız olmalı"): saf veri, Phaser yok. */
const IV = lineRuleOf({ mode: 'survivor', iv: true })!;
const kept = ALL_LINES.filter((l) => lineOk(l, IV));
const has = (pre: string) => kept.filter((l) => l.group === pre || l.group.startsWith(`${pre}.`));

afterEach(() => setLineRule(null));

describe('line-rule: kural moddan (modes.json lines)', () => {
  it("yalnız Mülakat Günü run'ında; diğer modlar ve takvimli Survivor kuralsız", () => {
    expect(IV).toBeTruthy();
    expect(lineRuleOf({ mode: 'survivor', iv: false })).toBeNull();
    for (const m of MODE_IDS) if (m !== 'survivor') expect(lineRuleOf({ mode: m, iv: true })).toBeNull();
    expect(lineRuleOf(null)).toBeNull();
  });
  it('mod verisi doğrulanır (lines alanı lineRules anahtarı)', () => {
    expect(validateModes(MODES_, Object.keys(PERSONA))).toEqual([]);
  });
});

describe('line-rule: Mülakat havuzlarında hikâyeye bağlı satır yok', () => {
  const R = IV as Required<LineRule>;
  it('callback, ara sahne, seçim, çay ocağı ve Murat fitne grupları boş', () => {
    for (const g of ['dialog.callback', 'dialog.murat_fitne', 'mid', 'choice', 'hub', 'b1'])
      expect(has(g)).toEqual([]);
  });
  it('gün/hafta/deneme/ilişki/Gün Defteri koşullu satır yok', () => {
    const bad = kept.filter((l) => l.when && R.cond.some((k) => l.when![k] !== undefined));
    expect(bad.map((l) => l.id)).toEqual([]);
  });
  it('gün etiketi isteyen satır yok (olumsuz etiket `!cum` serbest)', () => {
    const dayTag = (t: string) =>
      !t.startsWith('!') && R.tags.some((x) => (x.endsWith(':') ? t.startsWith(x) : t === x));
    expect(kept.filter((l) => l.when?.tags?.some(dayTag)).map((l) => l.id)).toEqual([]);
  });
  it('metninde gün/hafta/kovulma atfı olan satır yok', () => {
    expect(kept.filter((l) => wordHit(l.text, R)).map((l) => l.id)).toEqual([]);
  });
  it('genel persona sesi kalır: her personada QUIP ve REPLY, düşman SAY var', () => {
    for (const p of Object.keys(PERSONA)) {
      expect(has(`quip.${p}`).length, `quip.${p}`).toBeGreaterThan(20);
      expect(has(`reply.${p}`).length, `reply.${p}`).toBeGreaterThan(10);
    }
    expect(kept.filter((l) => l.group.startsWith('say.')).length).toBeGreaterThan(100);
  });
  it('sözcük kuralı istisnaları: dünya, pazarlık, pazarlama sayılmaz; kesme işaretli gün sayılır', () => {
    expect(wordHit('Dünyanın en uzun toplantısı', R)).toBe(false);
    expect(wordHit('Pazarlık payı yok, pazarlama onayladı', R)).toBe(false);
    expect(wordHit("Cuma'ya kadar bakarız", R)).toBe(true);
    expect(wordHit('Yarına kalsın', R)).toBe(true);
    expect(wordHit('Kovuldun.', R)).toBe(true);
  });
});

describe('line-rule: satır defteri (book.setLineRule)', () => {
  it('kural yokken bütün satırlar (bugünkü defter)', () => {
    setLineRule(null);
    expect(BOOK.id.size).toBe(new Set(ALL_LINES.map((l) => l.id)).size);
    expect(ALL_LINES.every((l) => lineOn(l))).toBe(true);
  });
  it('Mülakat kuralıyla defter yalnız kapıdan geçenler; kapı kalkınca geri döner', () => {
    const full = BOOK;
    setLineRule(IV);
    const cb = ALL_LINES.find((l: Line) => l.group.startsWith('dialog.callback'))!;
    expect(cb).toBeTruthy();
    expect(BOOK.id.has(cb.id)).toBe(false);
    expect(lineOn(cb)).toBe(false);
    expect(BOOK.id.size).toBe(new Set(kept.map((l) => l.id)).size);
    setLineRule(null);
    expect(BOOK).toBe(full);
  });
});

describe('line-rule: kovulma metni', () => {
  it('Mülakat: fesih/kapanış yok, gün atıflı ölüm sebebi boş, genel olan kalır', () => {
    expect(loseText('zombie', IV)).toBe(''); // "Pazartesi sendromu"
    expect(loseText('can', IV)).toBe(''); // "Ertesi gün: Fesih"
    expect(loseText('mail', IV)).toMatch(/Reply-all/);
    expect(loseText('mail', null)).toMatch(/Reply-all/);
  });
});
