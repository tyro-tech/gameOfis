import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOSS_ATK, ED, EVOS, PERSONA, WD } from '../data';
import { Audio } from './audio';
import { SOUNDS, Sound, SoundMix, toNotes, weaponCue, type CueDef } from './sound';
import { BELL_WAIT, GONG_HOLD, ShiftGong, gongOn } from './opening-bell';

const M = SOUNDS.mix;
const all: [string, CueDef][] = [
  ...Object.entries(SOUNDS.weapons),
  ...Object.entries(SOUNDS.bosses),
  ...Object.entries(SOUNDS.events),
  ['gong', SOUNDS.gong],
  ['hit', SOUNDS.hit],
  ['pick', SOUNDS.pick],
];

afterEach(() => vi.restoreAllMocks());

describe('ses verisi (sounds.json)', () => {
  // Sunum Lazeri: Survivor'dan çıktı, Hikâye'de kendi ışın sesi (laser.wav) kaldı
  it('her silahın ve evriminin sesi var', () => {
    for (const id of Object.keys(WD))
      if (id !== 'lazer' && WD[id].base !== 'lazer') expect(weaponCue(id), id).not.toBeNull();
    for (const e of EVOS) if (e.w !== 'lazer') expect(weaponCue(e.to)?.key, e.to).toBe(e.w);
  });
  it('her karakterin ana silahının ve her bossun kendi sesi var, hiçbiri ötekinin aynısı değil', () => {
    for (const p of Object.values(PERSONA)) expect(SOUNDS.weapons[p.start], p.start).toBeTruthy();
    for (const t of Object.keys(BOSS_ATK.bosses)) if (ED[t]?.boss) expect(SOUNDS.bosses[t], t).toBeTruthy();
    const seen = new Set(all.map(([, d]) => JSON.stringify(d.n)));
    expect(seen.size).toBe(all.length);
  });
  it('notalar geçerli: süre, duyulur aralık, düzey; silah sesi kısa', () => {
    for (const [k, d] of all)
      for (const n of toNotes(d.n)) {
        expect(n.d, k).toBeGreaterThan(0);
        expect(n.v * d.g, k).toBeLessThan(n.type === 'noise' ? 1.3 : 1); // süzülmüş gürültünün tepesi kazancının altında
        for (const f of [n.f, n.f2 ?? n.f]) {
          expect(f, k).toBeGreaterThan(38);
          expect(f, k).toBeLessThan(9000);
        }
        if (SOUNDS.weapons[k]) expect((n.at ?? 0) + n.d, k).toBeLessThanOrEqual(0.45);
      }
  });
});

describe('SoundMix: kaos olmasın', () => {
  it('kendi silahın önde, öteki kısık', () => {
    const m = new SoundMix();
    expect(m.weapon('latte', true, 1)).toBe(M.own);
    expect(m.weapon('atas', false, 1)).toBe(M.other);
  });
  it('aynı ses sık tekrar etmez; `every` daha uzunsa o geçerli', () => {
    const m = new SoundMix();
    m.weapon('atas', false, 1);
    expect(m.weapon('atas', false, 1 + M.otherGap / 2)).toBe(0);
    expect(m.weapon('atas', false, 1 + M.otherGap + 0.01)).toBeGreaterThan(0);
    m.weapon('cay', false, 5, 1.6);
    expect(m.weapon('cay', false, 6, 1.6)).toBe(0);
  });
  it('aynı anda en çok `voices` öteki silah; kendi silahın hep duyulur', () => {
    const m = new SoundMix(),
      got = ['atas', 'cay', 'kase', 'kart', 'excel', 'post'].map((k) => m.weapon(k, false, 2));
    expect(got.filter(Boolean)).toHaveLength(M.voices);
    expect(m.weapon('latte', true, 2)).toBe(M.own);
    expect(m.weapon('excel', false, 2 + M.voiceWin + 0.01)).toBeGreaterThan(0);
  });
  it('boss uyarısında silah, isabet ve puan geri çekilir, sonra döner', () => {
    const m = new SoundMix();
    m.hush(10);
    expect(m.weapon('latte', true, 10.1)).toBeCloseTo(M.own * M.hushK);
    expect(m.hit(10.1)).toBeCloseTo(M.hitGain * M.hushK);
    expect(m.pick(10.1)).toBeCloseTo(M.pickGain * M.hushK);
    expect(m.weapon('latte', true, 10 + M.hush + 0.1)).toBe(M.own);
  });
  it('en kalabalık saniyede bile ses sayısı sınırlı (220 düşman, 5 silah)', () => {
    const m = new SoundMix();
    let n = 0;
    for (let i = 0; i < 60; i++) {
      const t = 3 + i / 60;
      for (const k of ['atas', 'cay', 'kase', 'kart']) n += +!!m.weapon(k, false, t);
      n += +!!m.weapon('latte', true, t);
      for (let h = 0; h < 20; h++) n += +!!m.hit(t) + +!!m.pick(t);
    }
    expect(n).toBeLessThanOrEqual(35);
  });
});

describe('Sound (çalma)', () => {
  it('ses kapalı ya da bağlam uykuda (clock null): sayılmaz, düğüm kurulmaz', () => {
    vi.spyOn(Audio, 'clock').mockReturnValue(null);
    const desk = vi.spyOn(Audio, 'desk');
    Sound.weapon('latte', 'pinar');
    Sound.event('warn');
    Sound.boss('mute');
    expect(Sound.gong()).toBe(false);
    expect(desk).not.toHaveBeenCalled();
  });
  it('sessiz kipte (desk null) kural işler, sayılır, düğüm kurulmaz', () => {
    vi.spyOn(Audio, 'clock').mockReturnValue(500);
    vi.spyOn(Audio, 'desk').mockReturnValue(null);
    const was = Audio.played['w:faks'] ?? 0;
    Sound.weapon('telgraf', 'mahmut'); // evrim temel silahın sesiyle
    expect(Audio.played['w:faks']).toBe(was + 1);
  });
});

describe('gongOn', () => {
  const g = { mode: 'story', manual: false, silent: false, muted: false };
  it('yalnız Hikâye, 09:00’dan başlayan sesli gün', () => {
    expect(gongOn(g)).toBe(true);
    for (const o of [
      { mode: 'survivor' },
      { mode: 'tutorial' },
      { resume: true },
      { manual: true },
      { silent: true },
      { muted: true },
    ])
      expect(gongOn({ ...g, ...o })).toBe(false);
  });
});

describe('ShiftGong: müzik gongu bekler', () => {
  it('bir kez çalar; müzik ses saatiyle GONG_HOLD sonra girer (kare sayısı ve süresi fark etmez)', () => {
    let t = 100;
    vi.spyOn(Audio, 'clock').mockImplementation(() => t);
    const gong = vi.spyOn(Sound, 'gong').mockReturnValue(true),
      g = new ShiftGong();
    expect(g.tick(0.016)).toBe(true);
    t += GONG_HOLD - 0.1;
    expect(g.tick(0.016)).toBe(true); // yavaş telefon: iki kare arasında saniyeler geçse de
    t += 0.2;
    expect(g.tick(0.016)).toBe(false);
    expect(g.tick(0.016)).toBe(false);
    expect(gong).toHaveBeenCalledTimes(1);
  });
  it('ses açılamıyorsa müziği en çok BELL_WAIT bekletir', () => {
    vi.spyOn(Audio, 'clock').mockReturnValue(null);
    const g = new ShiftGong();
    expect(g.tick(BELL_WAIT / 2)).toBe(true);
    expect(g.tick(BELL_WAIT)).toBe(false);
  });
  it('gong çalarken ses kapatılırsa beklemez', () => {
    let t: number | null = 5;
    vi.spyOn(Audio, 'clock').mockImplementation(() => t);
    vi.spyOn(Sound, 'gong').mockReturnValue(true);
    const g = new ShiftGong();
    g.tick(0.016);
    t = null;
    expect(g.tick(0.016)).toBe(false);
  });
});
