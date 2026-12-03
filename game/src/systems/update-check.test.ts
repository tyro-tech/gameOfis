import { describe, expect, it } from 'vitest';
import { checksEnabled, ctxOf, isNewer, parseBuild, shouldShow, type SceneState } from './update-check';
import UPD from '../data/update.json';

const b = (id: string, time: string) => ({ id, sha: id.split('.')[0], time });
const local = b('aaa.2026-12-03T10:00:00.000Z', '2026-12-03T10:00:00.000Z');
const prod = { prod: true, native: false };

describe('sürüm karşılaştırma', () => {
  it('yeni kimlik + ileri zaman → yeni', () => {
    expect(isNewer(local, b('bbb.x', '2026-12-03T11:00:00.000Z'))).toBe(true);
  });
  it('aynı kimlik → yeni değil', () => {
    expect(isNewer(local, { ...local })).toBe(false);
  });
  it('geri zaman (CDN eski kopya, geri alınmış yayın) → sorma', () => {
    expect(isNewer(local, b('old.x', '2026-12-02T10:00:00.000Z'))).toBe(false);
  });
  it('yanıt yok / bozuk → yeni değil', () => {
    expect(isNewer(local, null)).toBe(false);
    expect(parseBuild(null)).toBeNull();
    expect(parseBuild('x')).toBeNull();
    expect(parseBuild({ id: 'a' })).toBeNull();
    expect(parseBuild({ id: '', time: '2026-12-03T10:00:00Z' })).toBeNull();
    expect(parseBuild({ id: 'a', time: 'dün' })).toBeNull();
    expect(parseBuild({ id: 'a.b', sha: 'a', time: '2026-12-03T10:00:00Z' })).toEqual({
      id: 'a.b',
      sha: 'a',
      time: '2026-12-03T10:00:00Z',
    });
  });
  it('yerel paket zamanı bozuksa sorma (NaN koruması)', () => {
    expect(isNewer(b('x', 'yok'), b('y', '2026-12-03T11:00:00.000Z'))).toBe(false);
  });
});

describe('kontrol açık mı', () => {
  it('test ve sessiz kipte kapalı (ağ isteği yok)', () => {
    expect(checksEnabled('?test', prod)).toBe(false);
    expect(checksEnabled('?silent', prod)).toBe(false);
    expect(checksEnabled('?test&seed=3', prod)).toBe(false);
  });
  it('headless yalnız ?updtest ile açar', () => {
    expect(checksEnabled('?test&updtest', prod)).toBe(true);
  });
  it('üretim web: açık; geliştirme ve uygulama: kapalı', () => {
    expect(checksEnabled('', prod)).toBe(true);
    expect(checksEnabled('', { prod: false, native: false })).toBe(false);
    expect(checksEnabled('', { prod: true, native: true })).toBe(false);
  });
});

describe('güvenli an', () => {
  const s = (o: Partial<SceneState>): SceneState => ({
    title: false,
    game: false,
    other: false,
    paused: false,
    overShown: false,
    ...o,
  });
  it('başlık, mola, tutanak güvenli', () => {
    expect(ctxOf(s({ title: true }))).toBe('title');
    expect(ctxOf(s({ game: true, paused: true }))).toBe('pause');
    expect(ctxOf(s({ game: true, overShown: true }))).toBe('over');
  });
  it('mesai, ara sahne, açılış, gündem: bekle', () => {
    expect(ctxOf(s({ game: true }))).toBe('busy');
    expect(ctxOf(s({ game: true, other: true, overShown: true }))).toBe('busy'); // akşam ara sahnesi
    expect(ctxOf(s({ title: true, other: true }))).toBe('busy'); // başlıktan açılan dükkân/sicil/kapak
    expect(ctxOf(s({}))).toBe('busy'); // Boot
  });
  it('mesai içinde algılanan sürüm bekler, molada çıkar', () => {
    const p = b('new.x', '2026-12-03T11:00:00.000Z');
    expect(shouldShow(p, null, ctxOf(s({ game: true })))).toBe(false);
    expect(shouldShow(p, null, ctxOf(s({ game: true, paused: true })))).toBe(true);
  });
  it('kapatılan sürüm bir daha sorulmaz; daha yenisi sorulur', () => {
    const p = b('new.x', '2026-12-03T11:00:00.000Z');
    expect(shouldShow(p, 'new.x', 'title')).toBe(false);
    expect(shouldShow(b('newer.y', '2026-12-03T12:00:00.000Z'), 'new.x', 'title')).toBe(true);
    expect(shouldShow(null, null, 'title')).toBe(false);
  });
});

describe('veri', () => {
  it('aralıklar pozitif, etiketler kısa', () => {
    expect(UPD.checkMin).toBeGreaterThan(0);
    expect(UPD.focusGapSec).toBeGreaterThan(0);
    expect(UPD.text.title.length).toBeLessThanOrEqual(24);
    expect(UPD.text.refresh.length).toBeLessThanOrEqual(10);
  });
});
