import { describe, expect, it } from 'vitest';
import { lineId } from './gen';
import { INTRO_MAX, INTRO_MIN, INTRO_TYPE_AT, READ, introHoldMs, readTime } from './speech';
import {
  Encounter,
  INTRO_REPLY_MAX,
  TRAITS,
  introPlan,
  isBossKind,
  pickedLine,
  type EncIntent,
} from './encounter';

const ks = (it: readonly EncIntent[]) => it.map((i) => ('src' in i ? `${i.k}:${i.src}` : i.k));
const tune = { T: 60, release: 5, timed: true };

describe('encounter: aşama makinesi (bugünkü akışın modeli)', () => {
  it('bayraklar kapalı (lider yok): intro → fight → reward → resume → done; kilit yok', () => {
    const e = new Encounter('kuyruk');
    expect(ks(e.begin())).toEqual(['intro']);
    expect(e.phase).toBe('fight');
    expect(e.holds.size).toBe(0);
    expect(ks(e.step(1000))).toEqual([]); // lider yokken süre/öfke yok
    expect(ks(e.end('reward'))).toEqual(['reward']);
    expect(e.trail).toEqual(['intro', 'fight', 'reward', 'resume', 'done']);
    expect(e.ended).toBe(true);
  });

  it('çekilme: leave (ödülsüz), bir kez', () => {
    const e = new Encounter('can');
    e.begin();
    expect(ks(e.end('leave'))).toEqual(['leave']);
    expect(ks(e.end('reward'))).toEqual([]);
    expect(ks(e.end('leave'))).toEqual([]);
    expect(e.phase).toBe('done');
  });

  it('Son Dakika Müdürü (clockHold trait): girişte m55 kilidi, devrilince/çekilince kalkar', () => {
    expect(TRAITS.m55).toContain('clockHold');
    const e = new Encounter('m55');
    expect(ks(e.begin())).toEqual(['intro', 'lock:m55']);
    expect([...e.holds]).toEqual(['m55']);
    expect(ks(e.end('leave'))).toEqual(['leave', 'unlock:m55']);
    expect(e.holds.size).toBe(0);
    expect(e.trail).toEqual(['intro', 'lock', 'fight', 'leave', 'resume', 'done']);
  });

  it('begin bir kez', () => {
    const e = new Encounter('gm');
    e.begin();
    expect(e.begin()).toEqual([]);
  });

  it('boss lider: lock → retinue → fight; süre dolunca rage; release sonra kilit kalkar, boss öfkeli dövüşür', () => {
    const e = new Encounter('can');
    e.begin();
    expect(ks(e.leadStart(tune))).toEqual(['lock:lead', 'retinue']);
    expect(e.phase).toBe('fight');
    expect(ks(e.leadStart(tune))).toEqual([]); // zaten lider
    expect(ks(e.step(59))).toEqual([]);
    expect(ks(e.step(1))).toEqual(['rage']);
    expect(e.phase).toBe('rage');
    expect(e.holds.has('lead')).toBe(true);
    expect(ks(e.step(4.9))).toEqual([]);
    expect(ks(e.step(0.2))).toEqual(['unlock:lead']);
    expect(e.holds.size).toBe(0);
    expect(ks(e.step(100))).toEqual([]);
    expect(ks(e.end('reward'))).toEqual(['reward']);
    expect(e.trail).toEqual([
      'intro',
      'fight',
      'lock',
      'retinue',
      'fight',
      'rage',
      'reward',
      'resume',
      'done',
    ]);
  });

  it('lider boss devrilince kilit lider çekirdeği bitirene dek (resume) kalır: eski bir adım gecikmesi', () => {
    const e = new Encounter('kuyruk');
    e.begin();
    e.leadStart(tune);
    expect(ks(e.end('reward'))).toEqual(['reward']);
    expect(e.holds.has('lead')).toBe(true);
    expect(e.phase).toBe('reward');
    expect(ks(e.step(1000))).toEqual([]); // bitmiş karşılaşmada süre işlemez
    expect(ks(e.resume())).toEqual(['unlock:lead']);
    expect(e.phase).toBe('done');
    expect(ks(e.resume())).toEqual([]);
  });

  it('süresiz lider (Fazla Mesai, m55): öfke yok, kilit boss gidene dek', () => {
    const e = new Encounter('gm');
    e.begin();
    e.leadStart({ T: 60, release: 5, timed: false });
    expect(ks(e.step(1e6))).toEqual([]);
    expect(e.holds.has('lead')).toBe(true);
    e.end('leave');
    expect(ks(e.resume())).toEqual(['unlock:lead']);
  });

  it('girişsiz gelen boss da lider olabilir; bitmiş karşılaşma lider olmaz', () => {
    const e = new Encounter('bedo');
    expect(ks(e.leadStart(tune))).toEqual(['lock:lead', 'retinue']);
    expect(e.begin()).toEqual([]);
    const d = new Encounter('bedo');
    d.begin();
    d.end('leave');
    expect(d.leadStart(tune)).toEqual([]);
    expect(d.lead).toBe(null);
  });

  it('bozuk dt (NaN/0/negatif) süreyi ilerletmez', () => {
    const e = new Encounter('can');
    e.begin();
    e.leadStart({ T: 1, release: 1, timed: true });
    for (const dt of [NaN, 0, -5]) expect(e.step(dt)).toEqual([]);
    expect(e.lead!.left).toBe(1);
  });

  it('determinizm: aynı girdi dizisi aynı niyet dizisi', () => {
    const run = () => {
      const e = new Encounter('can'),
        out: string[] = [...ks(e.begin()), ...ks(e.leadStart(tune))];
      for (let i = 0; i < 2000; i++) out.push(...ks(e.step(1 / 30)));
      out.push(...ks(e.end('reward')), ...ks(e.resume()));
      return out;
    };
    expect(run()).toEqual(run());
    expect(run()).toEqual(['intro', 'lock:lead', 'retinue', 'rage', 'unlock:lead', 'reward']);
  });
});

describe('encounter: giriş kartı zamanlaması (boss sözü + kahraman cevabı)', () => {
  const line = 'Bugün kuru fasulye var!',
    tip = 'Kuyruğu kes, şefi vur.';
  it('cevap yoksa bugünkü süre', () => {
    expect(introPlan(line, '', tip)).toEqual({ replyAt: 0, holdMs: introHoldMs(line, tip), fits: true });
    expect(introPlan(line, '   ', tip).replyAt).toBe(0);
  });
  it('cevap, boss balonunun okuma süresinin READ.answer payında gelir; kart cevap okunana dek açık', () => {
    const reply = 'Gelsin bakalım. Otuz yıl gördüm.',
      p = introPlan(line, reply, tip);
    expect(p.replyAt).toBe(INTRO_TYPE_AT + Math.round(READ.answer * readTime(line, true) * 1000));
    expect(p.holdMs).toBe(Math.max(introHoldMs(line, tip), p.replyAt + Math.round(readTime(reply) * 1000)));
    expect(p.fits).toBe(true);
    expect(p.holdMs).toBeLessThanOrEqual(INTRO_MAX);
  });
  it('sığmazsa READ normuyla uzar; tavan sonlu (INTRO_REPLY_MAX)', () => {
    const long = 'Kotalar belli: yüzde on üstün, yüzde yetmiş ortalama, yüzde yirmi yolcu, itiraz yok.',
      p = introPlan(long, 'Bu çan eğrisi benim boynumu eğiyor, haberiniz olsun efendim.', tip);
    expect(p.fits).toBe(false);
    expect(p.holdMs).toBeGreaterThan(INTRO_MAX);
    expect(p.holdMs).toBeLessThanOrEqual(INTRO_REPLY_MAX);
    expect(INTRO_REPLY_MAX).toBeLessThan(10_000);
    expect(introPlan(long.repeat(9), long.repeat(9), tip).holdMs).toBe(INTRO_REPLY_MAX);
  });
  it('en az bugünkü taban (3,8 sn)', () => {
    expect(introPlan('', 'Tamam.', '').holdMs).toBeGreaterThanOrEqual(INTRO_MIN);
  });
});

describe('encounter: kartta kahraman cevabı (seçilen satırı bul)', () => {
  const pool = {
    boss: ['Gelsin bakalım.', 'Toplantı mı? Yine mi?'],
    'boss@kuyruk': ['Öğle arası: 45 dk. Kuyruk: 50 dk.'],
    bossdown: ['Bitti.'],
    first: ['Günaydın.'],
  };
  it('boss türleri: boss ve boss@… (bossdown değil)', () => {
    expect(isBossKind('boss')).toBe(true);
    expect(isBossKind('boss@kuyruk')).toBe(true);
    expect(isBossKind('bossdown')).toBe(false);
  });
  it('geçmişin başı değiştiyse ve boss havuzundaysa metin', () => {
    const t = 'Öğle arası: 45 dk. Kuyruk: 50 dk.';
    expect(pickedLine(pool, 'x', lineId(t), lineId)).toBe(t);
    expect(pickedLine(pool, undefined, lineId('Gelsin bakalım.'), lineId)).toBe('Gelsin bakalım.');
  });
  it('değişmediyse, boss dışı satırsa ya da havuz yoksa null (cevap sahada eskisi gibi)', () => {
    const id = lineId('Gelsin bakalım.');
    expect(pickedLine(pool, id, id, lineId)).toBe(null);
    expect(pickedLine(pool, 'x', lineId('Bitti.'), lineId)).toBe(null);
    expect(pickedLine(pool, 'x', lineId('Günaydın.'), lineId)).toBe(null);
    expect(pickedLine(undefined, 'x', id, lineId)).toBe(null);
    expect(pickedLine(pool, 'x', undefined, lineId)).toBe(null);
  });
});
