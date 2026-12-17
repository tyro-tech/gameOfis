import { describe, expect, it } from 'vitest';
import { BAL } from './balance';
import {
  BossHush,
  HUSH_GAP,
  KEEP_DO,
  bossUp,
  eventKind,
  hushed,
  hushVerdict,
  keepsEvent,
  keepsNotice,
  noticeKind,
  type HushNow,
} from './boss-hush';
import { NOTICE_BUSY_MS } from '../ui/notice-strip';

const CALM = BAL.pace.card.bossCalm ?? 0;
const FAR = 1e9; // hiç boss düşmedi
// gerçek saat: varsayılan çok ileri (çıkış payı engellemez); pay testleri kendi saatini verir
const now = (bossOn: boolean, since = FAR, busy = false, at = FAR): HushNow => ({
  bossOn,
  since,
  busy,
  now: at,
});

describe('boss-hush (T21)', () => {
  it('sakin payı T40 ile aynı sayı (5 sn)', () => {
    expect(CALM).toBe(5);
  });

  it('bossUp: ölü ve segment sayılmaz, boş liste boss yok', () => {
    expect(bossUp([])).toBe(false);
    expect(bossUp([{ dead: true }, { seg: true }])).toBe(false);
    expect(bossUp([{ dead: true }, { dead: false }])).toBe(true);
  });

  it('tür: boss ve gün sonu ertelenmez; ilerleme/ekonomi/hikâye kalıcı; tehlike ve süs anlık; boss bayraklı kart boss akışı', () => {
    expect(eventKind({ do: 'boss' })).toBe('pass');
    expect(eventKind({ do: 'boss', mid: 'x' })).toBe('pass'); // ara sahneli boss da ertelenmez
    expect(eventKind({ do: 'iv' })).toBe('pass'); // Mülakat Günü imza olayı: sabit saat (ADR 0022)
    expect(eventKind({ do: 'elite' })).toBe('pass');
    expect(eventKind({ do: 'end' })).toBe('pass');
    for (const d of ['hediye', 'onay', 'murat', 'cut']) expect(eventKind({ do: d })).toBe('keep');
    for (const d of ['banner', 'ring', 'storm']) expect(eventKind({ do: d })).toBe('event');
    // açık alan: kodla eklenen FISILTI / YENİ / BUGÜNÜN KURALI kartı; ara sahneli olay
    expect(eventKind({ do: 'banner', keep: true })).toBe('keep');
    expect(eventKind({ do: 'banner', mid: 'm1' })).toBe('keep');
    expect(keepsEvent({ do: 'ring', keep: false })).toBe(false);
    expect([...KEEP_DO].sort()).toEqual(['cut', 'hediye', 'murat', 'onay']);
    expect(noticeKind({ boss: true })).toBe('bossFlow');
    expect(noticeKind({})).toBe('notice');
  });

  // matris: boss var/yok × olay geldi × boss öldü × sakin payı
  it.each([
    // [ad, bossOn, since, beklenen anlık olay kararı, kart kararı, boss akışı kararı]
    ['boss yok, hiç boss olmadı', false, FAR, 'run', 'run', 'run'],
    ['boss sahada', true, FAR, 'hold', 'hold', 'drop'],
    ['boss sahada, öncekinin sakin payı da sürüyor', true, 1, 'hold', 'hold', 'drop'],
    ['boss az önce öldü (0 sn)', false, 0, 'hold', 'hold', 'run'],
    ['boss öldü, sakin payının sonu', false, CALM - 0.01, 'hold', 'hold', 'run'],
    ['boss öldü, sakin payı bitti', false, CALM, 'run', 'run', 'run'],
  ] as const)('%s', (_ad, bossOn, since, ev, no, bf) => {
    const s = { bossOn, since };
    expect(hushVerdict('event', s)).toBe(ev);
    expect(hushVerdict('keep', s)).toBe(ev === 'hold' ? 'queue' : 'run'); // kalıcı: tutulmaz, sıraya girer
    expect(hushVerdict('notice', s)).toBe(no);
    expect(hushVerdict('bossFlow', s)).toBe(bf);
    expect(hushVerdict('pass', s)).toBe('run');
    expect(hushed(s)).toBe(ev === 'hold');
  });

  it('since NaN ya da negatif: sakin pay yok sayılır (donma yok)', () => {
    expect(hushVerdict('event', { bossOn: false, since: NaN })).toBe('run');
    expect(hushVerdict('event', { bossOn: false, since: -3 })).toBe('run');
  });

  it('tek yuva: boss sırasında gelenlerden yalnız en yenisi kalır, gerisi düşer', () => {
    const h = new BossHush<string, string>();
    h.hold({ k: 'event', v: 'ring' });
    h.hold({ k: 'notice', v: 'REPLY-ALL' });
    h.hold({ k: 'event', v: 'storm' });
    expect(h.dropped).toBe(2);
    expect(h.held).toEqual({ k: 'event', v: 'storm' });
  });

  it('akış: boss sahada → tutulur; ölüm + sakin pay → bekler; pay bitti ama ekran açık → bekler; sonra bir kez çıkar', () => {
    const h = new BossHush<string, string>();
    h.hold({ k: 'notice', v: 'REPLY-ALL' });
    expect(h.release(now(true))).toBeNull(); // boss sahada
    expect(h.release(now(false, 0))).toBeNull(); // az önce öldü
    expect(h.release(now(false, CALM - 0.1))).toBeNull(); // sakin pay sürüyor
    expect(h.release(now(false, CALM + 1, true))).toBeNull(); // terfi ekranı açık
    expect(h.release(now(false, CALM + 1))).toEqual({ k: 'notice', v: 'REPLY-ALL' });
    expect(h.held).toBeNull();
    expect(h.release(now(false, CALM + 2))).toBeNull(); // bir kez
  });

  it('boss yokken boş yuva hiçbir şey bırakmaz; clear yuvayı boşaltır', () => {
    const h = new BossHush<string, string>();
    expect(h.release(now(false))).toBeNull();
    h.hold({ k: 'event', v: 'onay' });
    h.clear();
    expect(h.release(now(false))).toBeNull();
  });

  it('ikinci boss sakin payında gelirse bekleyen yine tutulur', () => {
    const h = new BossHush<string, string>();
    h.hold({ k: 'event', v: 'murat' });
    expect(h.release(now(true, 2))).toBeNull();
    expect(h.held?.v).toBe('murat');
  });

  it('kalıcılar düşmez: boss sırasında gelen Murat, hediye, FISILTI sırayla (FIFO), her seferinde bir tane çıkar', () => {
    const h = new BossHush<string, string>(2);
    h.queue({ k: 'event', v: 'murat' });
    h.hold({ k: 'event', v: 'ring' });
    h.queue({ k: 'event', v: 'hediye' });
    h.hold({ k: 'event', v: 'storm' }); // ring düşer
    h.queue({ k: 'event', v: 'FISILTI' });
    expect(h.dropped).toBe(1);
    expect(h.size).toBe(4);
    expect(h.pending.map((x) => x.v)).toEqual(['murat', 'hediye', 'storm', 'FISILTI']); // varış sırası
    expect(h.release(now(true, FAR, false, 100))).toBeNull(); // boss sahada
    expect(h.release(now(false, CALM - 1, false, 100))).toBeNull(); // sakin pay
    expect(h.release(now(false, CALM, true, 100))).toBeNull(); // ekran açık (ör. Murat'ın ara sahnesi)
    expect(h.release(now(false, CALM, false, 100))?.v).toBe('murat');
    expect(h.release(now(false, CALM + 1, false, 101))).toBeNull(); // pay: 2 sn
    expect(h.release(now(false, CALM + 2, false, 102))?.v).toBe('hediye');
    expect(h.release(now(false, CALM + 4, false, 104))?.v).toBe('storm');
    expect(h.release(now(false, CALM + 6, false, 106))?.v).toBe('FISILTI');
    expect(h.size).toBe(0);
    expect(h.release(now(false, CALM + 9, false, 109))).toBeNull();
  });

  it('bekleyen varken kapı açık olsa da yeni olay öne geçmez: kalıcı sıraya, anlık yuvaya', () => {
    const h = new BossHush<string, string>();
    h.queue({ k: 'event', v: 'murat' });
    const open = { bossOn: false, since: FAR };
    expect(h.verdict('keep', open)).toBe('queue');
    expect(h.verdict('event', open)).toBe('hold');
    expect(h.verdict('notice', open)).toBe('hold');
    expect(h.verdict('pass', open)).toBe('run');
    h.clear();
    expect(h.verdict('keep', open)).toBe('run');
    expect(h.verdict('event', open)).toBe('run');
  });

  it('iki çıkış arası pay bildirim şeridinin tutma süresi; saat NaN ise pay atlanır (donma yok)', () => {
    expect(HUSH_GAP).toBe(NOTICE_BUSY_MS / 1000);
    const h = new BossHush<string, string>();
    h.queue({ k: 'event', v: 'a' });
    h.queue({ k: 'event', v: 'b' });
    expect(h.release(now(false, FAR, false, NaN))?.v).toBe('a');
    expect(h.release(now(false, FAR, false, NaN))?.v).toBe('b');
  });

  it('ikinci boss gelince sıra bekler, kaybolmaz', () => {
    const h = new BossHush<string, string>(1);
    h.queue({ k: 'event', v: 'murat' });
    h.queue({ k: 'event', v: 'onay' });
    expect(h.release(now(false, CALM, false, 10))?.v).toBe('murat');
    expect(h.release(now(true, FAR, false, 20))).toBeNull(); // yeni boss
    expect(h.release(now(false, 1, false, 30))).toBeNull(); // onun sakin payı
    expect(h.release(now(false, CALM, false, 31))?.v).toBe('onay');
  });
  it('T22: EVRİM bildirimi (keep) ilerleme olayıdır: boss sırasında düşmez, sonra gelen anlık kart onu silmez, FIFO çıkar', () => {
    type N = { title: string; keep?: boolean; boss?: boolean };
    const evo: N = { title: 'EVRİM: Semaver', keep: true },
      a: N = { title: 'REPLY-ALL' },
      b: N = { title: 'DEPARTMAN GRUBU' };
    expect(keepsNotice(evo)).toBe(true);
    expect(keepsNotice(a)).toBe(false);
    expect(keepsNotice(null)).toBe(false);
    // kapı kararı aynı (kart şimdi çıkmaz); ayrım bekletmede
    expect(hushVerdict(noticeKind(evo), now(true))).toBe('hold');
    const h = new BossHush<string, N>();
    h.hold({ k: 'notice', v: a });
    h.hold({ k: 'notice', v: evo }); // boss sırasında terfi → evrim kartı
    h.hold({ k: 'notice', v: b }); // anlık: a düşer, evrim düşmez
    expect(h.dropped).toBe(1);
    expect(h.size).toBe(2);
    expect(h.held).toEqual({ k: 'notice', v: b });
    expect(h.release(now(true))).toBeNull(); // boss ayakta
    expect(h.release(now(false, CALM - 0.1))).toBeNull(); // sakin pay
    expect(h.release(now(false, CALM + 1, false, 100))).toEqual({ k: 'notice', v: evo }); // önce gelen önce
    expect(h.release(now(false, CALM + 1, false, 100 + HUSH_GAP))).toEqual({ k: 'notice', v: b });
    expect(h.size).toBe(0);
  });

  it('T22: iki evrim kartı üst üste de düşmez; clear ikisini de boşaltır', () => {
    const h = new BossHush<string, { title: string; keep?: boolean }>();
    h.hold({ k: 'notice', v: { title: 'EVRİM: A', keep: true } });
    h.hold({ k: 'notice', v: { title: 'EVRİM: B', keep: true } });
    expect(h.dropped).toBe(0);
    expect(h.pending.map((x) => (x.v as { title: string }).title)).toEqual(['EVRİM: A', 'EVRİM: B']);
    h.clear();
    expect(h.size).toBe(0);
  });
});
