import { describe, expect, it, vi } from 'vitest';
vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));
vi.mock('../platform/screen', () => ({ shakeCss: vi.fn() }));
vi.mock('../platform/haptics', () => ({ Haptic: { heavy: vi.fn(), light: vi.fn() } }));
import { BOSS_ATK, BOSSC, BOSSQ, ED, EVENTS, OVERTIME, PERSONA, QUIP, SAY, SURVIVOR } from '../data';
import { attacksOf, validateAttacks } from './boss-attacks';
import { bossHpW } from './balance';
import { HINT_IDS, hintText } from './hints';
import { bossAtkTips, introTips, INTRO_TIP_MAX } from './intro-tips';
import { ivBossOrder } from './interview';
import { vsPair, vsSay } from './vs-lines';
import { zoneSlow } from './bosses';

/**
 * T31 Mute Bey (Cenk 2026-12-19): Survivor'da öğle boss'u Hayro Şef yerine `mute`. Hikâye ve Fazla Mesai'de Hayro
 * aynen kalır. Metin yalnız onaylı dosyadan (approvals/2026-12-19-mute-bey.md, CEO ikinci göz).
 */
describe('T31 Mute Bey: Survivor havuzu', () => {
  it('havuzda kuyruk yerine mute; sıra ve saatler aynı', () => {
    expect(SURVIVOR.bosses.pool).toEqual(['mute', 'can', 'bedo', 'gm', 'm55']);
    expect(SURVIVOR.bosses.at).toEqual(['11:00', '13:00', '14:45', '16:15']);
    for (let seed = 1; seed <= 40; seed++) {
      const { order, final } = ivBossOrder(seed);
      expect([...order, final]).not.toContain('kuyruk');
      expect([...order, final]).toContain('mute');
    }
  });

  it('Hikâye ve Fazla Mesai Mute Bey çağırmaz (Hayro aynen)', () => {
    const story = EVENTS.filter((e) => e.do === 'boss').map((e) => e.type);
    expect(story).toContain('kuyruk');
    expect(story).not.toContain('mute');
    expect(JSON.stringify(OVERTIME)).not.toMatch(/"mute"/);
  });
});

describe('T31 Mute Bey: veri bütünlüğü', () => {
  it('ad, renk; can, hız ve can ağırlığı Hayro ile eşit', () => {
    const m = ED.mute,
      k = ED.kuyruk;
    expect(m.boss).toBe(1);
    expect(m.name).toBe('MUTE BEY');
    expect(m.spr).toBe('mute');
    expect([m.hp, m.spd]).toEqual([k.hp, k.spd]);
    expect(bossHpW('mute')).toBe(bossHpW('kuyruk'));
    expect(BOSSC.mute).toBe('#5be37d');
  });

  it('saldırılar: davet (alan), paylaş (bant), sessize (yavaşlatan alan) + 5 sn maiyet invite', () => {
    const list = attacksOf(BOSS_ATK, 'mute'),
      by = (id: string) => list.find((d) => d.id === id)!;
    expect(by('davet').shape).toBe('zone');
    expect(by('paylas').shape).toBe('band');
    expect(by('sessize').shape).toBe('zone');
    expect(by('sessize').slow).toEqual([0.6, 2]);
    const m = BOSS_ATK.minions!.mute;
    expect(m.every).toBe(5);
    expect(m.type).toBe('invite');
    expect(ED.invite && !ED.invite.boss).toBe(true);
    // doğrulayıcı (kaçılabilirlik, uyarı ≥ teleMin, alanlar): Mute dahil temiz
    const bosses = Object.keys(ED).filter((k) => (ED[k] as { boss?: number }).boss);
    const bad = validateAttacks(BOSS_ATK, { spd: 42, bosses, enemies: Object.keys(ED) });
    expect(bad.filter((b) => b.startsWith('mute'))).toEqual([]);
  });

  it('bossq: 6 saha satırı, yenilince, ilk satır, ipucu; atk bağırışı her saldırının bark anahtarında', () => {
    const q = BOSSQ.mute as (typeof BOSSQ)[string] & { death: string; atk: Record<string, string> };
    expect(q.lines).toHaveLength(6);
    expect(q.death).toBe('Bağlantım koptu. Davet tekrarlanıyor.');
    expect(q.first).toBe('Herkes geldiyse başlayalım. Yemekli.');
    expect(q.tip).toBe('Davetten kaç, paylaşımdan çık. Susmaz.');
    for (const d of attacksOf(BOSS_ATK, 'mute')) if (d.bark) expect(q.atk[d.bark], d.id).toBeTruthy();
  });

  it('VS: 11 personanın hepsi çiftli (2026-12-22); çifti olmayan persona yedeğe düşer', () => {
    for (const p of Object.keys(PERSONA)) expect(vsPair('mute', p), p).not.toBeNull();
    expect(vsPair('mute', 'pinar')).toEqual({
      boss: 'Kameranız açık. Latte de görünüyor.',
      hero: "Latte story'de. Siz değilsiniz.",
    });
    expect(vsPair('mute', 'yok')).toBeNull();
    expect(vsSay('mute', 'yok', { line: 'L', reply: 'R' })).toEqual({
      line: 'L',
      reply: 'R',
      src: 'fallback',
    });
  });

  it('quip boss@mute 4 personada, maiyet lafları 3 satır', () => {
    for (const p of ['pinar', 'mahmut', 'ibo', 'serkan'] as const)
      expect(QUIP[p]['boss@mute'], p).toHaveLength(1);
    expect(QUIP.mahmut['boss@mute']).toEqual(['Ben söylemiştim: yemekte toplantı olmaz.']);
    expect(SAY.invite).toHaveLength(3);
  });
});

describe('T31 Mute Bey: ipuçları', () => {
  const IDS = ['muteDavet', 'mutePaylas', 'muteSessize'] as const;
  it("HINT_IDS'te ve onaylı metni var; saldırıların tip alanı bunlar", () => {
    for (const id of IDS) {
      expect(HINT_IDS).toContain(id);
      expect(hintText(id), id).toBeTruthy();
    }
    expect(hintText('muteSessize')).toBe('Halka seni sessize alır. Yavaşlarsın.');
    expect(bossAtkTips('mute')).toEqual([...IDS]);
  });
  it('giriş kartına en çok 2, görülen atlanır', () => {
    expect(introTips({ type: 'mute', mod: false })).toHaveLength(INTRO_TIP_MAX);
    expect(introTips({ type: 'mute', mod: false, seen: ['muteDavet'] })).toEqual([
      'mutePaylas',
      'muteSessize',
    ]);
  });
});

describe('T31 zoneSlow (sessize)', () => {
  const g = () => ({ atkSlowT: 0, atkSlowK: 1, ultiShield: 0, pickGrace: 0 });
  it('yavaşlatır; üst üste binmez (en güçlü çarpan, en uzun süre)', () => {
    const s = g();
    zoneSlow(s, [0.6, 2]);
    expect([s.atkSlowK, s.atkSlowT]).toEqual([0.6, 2]);
    zoneSlow(s, [0.8, 3]);
    expect([s.atkSlowK, s.atkSlowT]).toEqual([0.6, 3]);
  });
  it('dokunulmazken ve geçersiz değerde işlemez', () => {
    const s = { ...g(), ultiShield: 1 };
    zoneSlow(s, [0.6, 2]);
    expect(s.atkSlowT).toBe(0);
    const t = g();
    zoneSlow(t, [Number.NaN, 2]);
    zoneSlow(t, [0.5, -1]);
    zoneSlow(t, [1.5, 2]);
    expect([t.atkSlowK, t.atkSlowT]).toEqual([1, 0]);
  });
});
