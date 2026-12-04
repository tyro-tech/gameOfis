// Satır kimlik defteri (data/lines/ids.json). Kırmızıysa: `npm run game:lines-ids` defteri günceller (metin düzeltmesi
// aynı id'de kalır, yeni satır sona eklenir, silinen `null` olur); sonra bu test yeşil olmalı.
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { legacyLineId, lineId, lineIdOf } from '../gen';
import { adaptRaw } from './adapt';
import { REGISTRY, assignIds, registryProblems, updateRegistry, type RawLine } from './ids';

const raw = adaptRaw(undefined, true).raw;
const FILE = new URL('../../data/lines/ids.json', import.meta.url);

if (process.env.LINES_IDS === 'write') {
  const next = updateRegistry(raw, REGISTRY);
  const rows = Object.entries(next).map(([g, L]) => `  ${JSON.stringify(g)}: ${JSON.stringify(L)}`);
  writeFileSync(FILE, `{\n${rows.join(',\n')}\n}\n`);
  Object.assign(REGISTRY, next);
}

describe('kimlik defteri', () => {
  it('her satırın kalıcı id’si var, sahipsiz kayıt yok', () => {
    expect(registryProblems(raw), 'npm run game:lines-ids').toEqual([]);
  });
  it('id benzersiz, biçim grup.sıra', () => {
    const L = assignIds(raw);
    expect(new Set(L.map((l) => l.id)).size).toBe(L.length);
    for (const l of L)
      expect(l.id).toMatch(new RegExp(`^${l.group.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.\\d+$`));
  });
  it('eski id → yeni id: gen.lineId kalıcı id döner, defterde olmayan metin eski özet kalır', () => {
    const l = assignIds(raw).find((x) => x.group === 'quip.pinar.hurt')!;
    expect(lineId(l.text)).toBe(l.id);
    expect(lineIdOf(legacyLineId(l.text))).toBe(l.id);
    expect(lineId('defterde olmayan bir metin')).toBe(legacyLineId('defterde olmayan bir metin'));
  });
});

describe('defter güncelleme (saf)', () => {
  const R = (group: string, text: string): RawLine => ({ group, ch: 'bark', who: 'pinar', on: 'x', text });
  const h = legacyLineId;
  it('metin düzeltmesi: id korunur', () => {
    const reg = { g: [h('a'), h('b'), h('c')] },
      next = updateRegistry([R('g', 'a'), R('g', 'B!'), R('g', 'c')], reg);
    expect(next.g).toEqual([h('a'), h('B!'), h('c')]);
    expect(assignIds([R('g', 'B!')], next)[0].id).toBe('g.2');
  });
  it('yeni satır sona eklenir, silinen null olur, id yeniden kullanılmaz', () => {
    const reg = { g: [h('a'), h('b')] };
    expect(updateRegistry([R('g', 'a'), R('g', 'b'), R('g', 'yeni')], reg).g).toEqual([
      h('a'),
      h('b'),
      h('yeni'),
    ]);
    const del = updateRegistry([R('g', 'a')], reg);
    expect(del.g).toEqual([h('a'), null]);
    expect(
      assignIds([R('g', 'a'), R('g', 'd')], updateRegistry([R('g', 'a'), R('g', 'd'), R('g', 'e')], del)).map(
        (l) => l.id,
      ),
    ).toEqual(['g.1', 'g.3']);
  });
  it('aynı grupta aynı metin iki kez: iki ayrı id', () => {
    const reg = updateRegistry([R('g', 'a'), R('g', 'a')], {});
    expect(assignIds([R('g', 'a'), R('g', 'a')], reg).map((l) => l.id)).toEqual(['g.1', 'g.2']);
  });
  it('sorun listesi: defterde yok / satırı yok / grubu yok', () => {
    const p = registryProblems([R('g', 'a'), R('g', 'z')], { g: [h('a'), h('b')], eski: [h('q')] });
    expect(p).toEqual([`g: defterde yok (${h('z')})`, `g.2: satırı yok (${h('b')})`, 'eski.1: grubu yok']);
  });
});
