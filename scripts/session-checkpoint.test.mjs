import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildContext, checkpointPath, safeId } from './session-checkpoint.mjs';

test('session id dosya adına güvenli', () => {
  assert.equal(safeId('ab-12_c/../x'), 'ab-12_cx');
  assert.equal(checkpointPath('s1'), '.claude/checkpoints/s1.md');
});

test('açılışta yalnız dosya yolunu söyler', () => {
  const t = buildContext({ source: 'startup', id: 's1', content: 'eski içerik' });
  assert.match(t, /\.claude\/checkpoints\/s1\.md/);
  assert.doesNotMatch(t, /eski içerik/);
});

test('compact sonrası içeriği yaşıyla basar', () => {
  const t = buildContext({ source: 'compact', id: 's1', content: 'Hedef: X', ageHours: 2 });
  assert.match(t, /2 sa önce/);
  assert.match(t, /Hedef: X/);
  assert.doesNotMatch(t, /ESKİ/);
});

test('eski checkpoint işaretlenir, uzun içerik kesilir', () => {
  const t = buildContext({ source: 'compact', id: 's1', content: 'a'.repeat(7000), ageHours: 30 });
  assert.match(t, /ESKİ/);
  assert.match(t, /kesildi/);
});

test('checkpoint yoksa söyler', () => {
  assert.match(buildContext({ source: 'compact', id: 's1', content: null }), /checkpoint'i yok/);
});
