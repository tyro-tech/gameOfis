import { describe, expect, it } from 'vitest';
import { readTime } from './speech';
import {
  Encounter,
  INTRO_REPLY_MAX,
  TRAITS,
  VS,
  vsPlan,
  vsShort,
  vsTypeMs,
  type EncIntent,
} from './encounter';
import VS_LINES from '../data/vs-lines.json';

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

describe('encounter: VS girişi zamanlaması (F2A; boss sözü + kahraman cevabı)', () => {
  const line = 'Menüyü ben yazarım. Sırayı da.';
  it('çizelge sırası (F5M): şimşek → boss girişi → hareket → boss lafı → kahraman → cevap → VS; hedef 2,5 sn', () => {
    const p = vsPlan(line, 'Ben kuyrukta beklemem.');
    const seq = [p.boltAt, p.bossAt, p.bossPose, p.sayAt, p.heroAt!, p.replyAt, p.stampAt!];
    expect(seq.every((v, i) => i === 0 || v > seq[i - 1])).toBe(true);
    expect(p.stampAt!).toBeLessThanOrEqual(p.holdMs);
    expect(p.heroAt! - p.sayAt).toBeGreaterThanOrEqual(VS.sayMin); // boss lafı yazılmadan kahraman gelmez
    expect(VS.full).toBe(2500);
    expect(VS.boltMs).toBeLessThanOrEqual(150); // şimşek 0,15 sn'de çakar
  });
  it('cevapsız kartta da kahraman girer ve VS damgası iner (cevap yok, replyAt 0)', () => {
    const p = vsPlan(line);
    expect(p.heroAt).not.toBeNull();
    expect(p.stampAt).toBe(p.heroAt! + VS.heroInMs + VS.stampAfter);
    expect(p.stampAt! + 500).toBeLessThanOrEqual(p.holdMs);
  });
  it('tek laf: boss sözü D1 normuyla okunur (READ.boss payı); 2,5 sn sığmazsa uzar', () => {
    const p = vsPlan(line);
    expect(p.replyAt).toBe(0);
    expect(p.holdMs).toBe(
      Math.max(VS.full - VS.outMs, VS.sayAt + Math.round(readTime(line, true) * 1000), p.stampAt! + 500),
    );
    expect(p.fits).toBe(false); // readTime tabanı 2,5 sn + boss payı: tek laf bile 2,5 sn'ye sığmaz
    expect(vsPlan(line, '   ').replyAt).toBe(0);
  });
  it('cevap balonu kahraman girişinden replyAfter sonra; kart iki laf da okunana dek açık (READ normu)', () => {
    const reply = 'Ben kuyrukta beklemem, kuyruk beni bekler.',
      p = vsPlan(line, reply);
    expect(p.replyAt).toBe(p.heroAt! + VS.replyAfter);
    // F6V: cevap tam yazıldıktan sonra kendi okuma süresi kadar
    expect(p.replyRead).toBe(
      p.replyAt + vsTypeMs(reply, VS.replyTypeMs) + Math.round(readTime(reply) * 1000),
    );
    expect(p.holdMs).toBe(p.replyRead);
    expect(p.holdMs).toBeGreaterThan(VS.sayAt + readTime(line, true) * 1000 - 1);
  });
  it('F6P: boss lafı bitince kahraman ≤ 250 ms içinde girer, balonu hemen yazılır (Cenk: "pınar çok geç çıkıyor")', () => {
    const L = VS_LINES as Record<string, Record<string, { boss: string; hero: string }>>,
      pairs = Object.values(L).flatMap((b) => Object.values(b));
    expect(pairs.length).toBeGreaterThan(20);
    for (const { boss, hero } of [...pairs, { boss: line, hero: '' }, { boss: 'Dur!', hero: 'Peki.' }]) {
      const p = vsPlan(boss, hero),
        typed = p.sayAt + vsTypeMs(boss); // boss lafının daktilosu bitti
      expect(p.sayEnd).toBe(Math.max(typed, p.sayAt + VS.sayMin));
      // ölü boşluk yok: kahraman, boss lafı bitince ≤ 250 ms içinde girer
      expect(p.heroAt! - p.sayEnd).toBeGreaterThanOrEqual(0);
      expect(p.heroAt! - p.sayEnd).toBeLessThanOrEqual(250);
      if (boss.length >= 20) expect(p.heroAt! - typed).toBeLessThanOrEqual(250); // gerçek satırlarda daktilodan da
      // her laf kendi uzunluğuna göre okunur: tam yazılı ≥ 1,2 sn ve READ normu kadar, kart kapanmadan
      expect(p.holdMs - typed).toBeGreaterThanOrEqual(1200);
      expect(p.holdMs - p.sayAt).toBeGreaterThanOrEqual(Math.round(readTime(boss, true) * 1000));
      if (hero) {
        // cevap balonu kahraman yerine otururken çarpar ve yazılmaya başlar
        expect(p.replyAt - p.heroAt!).toBeLessThanOrEqual(VS.heroInMs);
        expect(p.holdMs - (p.replyAt + vsTypeMs(hero, VS.replyTypeMs))).toBeGreaterThanOrEqual(1200);
        expect(p.holdMs - p.replyAt).toBeGreaterThanOrEqual(Math.round(readTime(hero) * 1000));
        // F6V: tam yazıldıktan SONRA okuma süresi kadar; ne süre ne dokunuş ne tuş bundan önce kapatır
        const typedR = p.replyAt + vsTypeMs(hero, VS.replyTypeMs);
        expect(p.replyRead - typedR).toBeGreaterThanOrEqual(Math.round(readTime(hero) * 1000));
        expect(p.holdMs).toBeGreaterThanOrEqual(p.replyRead);
        expect(p.arm).toBeGreaterThanOrEqual(p.replyRead);
        expect(p.keyArm).toBeGreaterThanOrEqual(p.replyRead);
      } else expect(p.replyRead).toBe(0);
    }
  });
  it('F6P: Hayro Şef × Pınar ve Bedo × Pınar: kahraman eskisinden ≥ 0,85 sn erken (ölü boşluk 1,1–1,4 sn → 0,24 sn)', () => {
    const L = VS_LINES as Record<string, Record<string, { boss: string; hero: string }>>;
    for (const [k, oldHero] of [
      ['kuyruk', 2730],
      ['bedo', 2484],
    ] as const) {
      const { boss, hero } = L[k].pinar,
        p = vsPlan(boss, hero);
      expect(p.heroAt!).toBeLessThanOrEqual(oldHero - 850);
      expect(p.heroAt! - (p.sayAt + vsTypeMs(boss))).toBeLessThanOrEqual(250);
    }
  });
  it('daktilo süresi vurguyu saymaz, harf başı 12–26 ms', () => {
    expect(vsTypeMs('')).toBe(0);
    expect(vsTypeMs('ab')).toBe(VS.typeLead + 2 * VS.typeMax);
    expect(vsTypeMs('x'.repeat(100))).toBe(VS.typeLead + 100 * VS.typeMin);
  });
  it('dokunuş geçişi VS damgasından ve cevap okunduktan sonra açılır (F5O; F6V: Pınar sözü okunmadan kesiliyordu)', () => {
    for (const r of ['', 'Ben kuyrukta beklemem.', 'Ben kuyrukta beklemem, kuyruk beni bekler.']) {
      const p = vsPlan(line, r);
      expect(p.arm).toBe(Math.max(p.stampAt! + VS.armAfterStamp, p.replyRead));
      expect(p.arm).toBeGreaterThan(Math.max(p.heroAt!, p.replyAt, p.stampAt!));
      expect(p.arm).toBeLessThanOrEqual(p.holdMs);
      // PC tuşu bilinçli basış: cevapsız kartta erken açılır, cevaplıda cevap okunduktan sonra
      expect(p.keyArm).toBe(r ? Math.max(VS.arm, p.replyRead) : VS.arm);
      expect(p.keyArm).toBeGreaterThanOrEqual(400);
    }
    // cevapsız kartta dokunuş geçişi kart kendiliğinden kapanmadan açılır
    expect(vsPlan(line).arm).toBeLessThan(vsPlan(line).holdMs);
  });
  it('tavan sonlu (INTRO_REPLY_MAX < 10 sn)', () => {
    const long = 'Kotalar belli: yüzde on üstün, yüzde yetmiş ortalama, yüzde yirmi yolcu, itiraz yok.';
    expect(vsPlan(long.repeat(9), long.repeat(9)).holdMs).toBeLessThanOrEqual(INTRO_REPLY_MAX);
    expect(INTRO_REPLY_MAX).toBeLessThan(10_000);
  });
  it('kısa sürüm cevaplı (F6V): kahraman girince tam metinle cevap verir; kart cevap okunana dek açık, VS yok', () => {
    const reply = 'Okdir. Yarım porsiyon, yarım mesai.',
      p = vsPlan(line, reply, true);
    expect(p.short).toBe(true);
    expect(p.stampAt).toBeNull();
    expect(p.replyAt).toBe(VS.s.heroAt + VS.s.replyAfter);
    expect(p.replyAt).toBeGreaterThanOrEqual(p.heroAt! + VS.s.heroInMs); // büst yerine oturdu
    expect(p.replyRead).toBe(p.replyAt + Math.round(readTime(reply) * 1000)); // daktilo yok: çarpınca tam metin
    expect(p.holdMs).toBe(p.replyRead);
    expect(p.arm).toBeGreaterThanOrEqual(p.replyRead);
    expect(p.keyArm).toBeGreaterThanOrEqual(p.replyRead);
    // tam sürümden yine kısa (şimşek, daktilo, hareket, damga yok)
    expect(p.holdMs).toBeLessThan(vsPlan(line, reply).holdMs);
  });
  it('kısa sürüm cevapsız: çıkış dahil ≤ 1,2 sn, boss girişi + tek laf; kahraman sessiz girer, VS yok, erken dokunuş', () => {
    const p = vsPlan(line, '', true);
    expect(p.short).toBe(true);
    expect(p.replyAt).toBe(0);
    expect(p.replyRead).toBe(0);
    // F5O: alt yarı boş kalmasın; kahraman boss lafından sonra girer, çıkıştan önce yerine oturur
    expect(p.heroAt).toBe(VS.s.heroAt);
    expect(p.heroAt!).toBeGreaterThan(p.sayAt);
    expect(p.heroAt! + VS.s.heroInMs).toBeLessThan(p.holdMs);
    expect(p.stampAt).toBeNull();
    expect(p.holdMs + p.outMs).toBeLessThanOrEqual(1200);
    expect(p.bossAt).toBeLessThanOrEqual(p.sayAt);
    expect(p.sayAt).toBeLessThan(p.holdMs);
    expect(p.arm).toBeLessThan(p.holdMs);
    expect(p.arm).toBeGreaterThanOrEqual(400); // ilk 0,4 sn geçiş kapalı
  });
  it("kısa sürüm koşulu: aynı boss'la 2. karşılaşmadan sonra (0, 1 → tam; 2+ → kısa); bozuk sayı tam", () => {
    expect([0, 1, 2, 3, 9].map(vsShort)).toEqual([false, false, true, true, true]);
    expect(vsShort(NaN)).toBe(false);
    expect(vsShort(Infinity)).toBe(false);
  });
});
